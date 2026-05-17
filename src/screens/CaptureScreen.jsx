import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Camera, Mic, MicOff, Check, ChevronLeft, RefreshCw, Edit2, Sparkles } from 'lucide-react'
import { analyzeProduct, transcribeDarija, blobToBase64, sleep, hasRealKey } from '../services/gemini'
import { enhanceProductImage, canEnhance } from '../services/imageEnhancer'
import { useLang } from '../contexts/LangContext'

// ── Main controller ───────────────────────────────────────────────────────────
export default function CaptureScreen({ onClose }) {
  const { t, lang } = useLang()

  const PROC_STEPS = [
    { emoji: '🔍', labelKey: 'capture.proc.image' },
    { emoji: '🎙️', labelKey: 'capture.proc.darija' },
    { emoji: '✨', labelKey: 'capture.proc.sheet' },
    { emoji: '💰', labelKey: 'capture.proc.price' },
  ]
  const PROC_DURATIONS = [1200, 1500, 1800, 900]

  const [step, setStep]             = useState('intro')
  const [photo, setPhoto]           = useState(null)
  const [enhancing, setEnhancing]   = useState(false)
  const [enhancedPhoto, setEnhancedPhoto] = useState(null)
  const [audio, setAudio]           = useState(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recSeconds, setRecSeconds]   = useState(0)
  const [waveHeights, setWaveHeights] = useState(Array(20).fill(5))
  const [liveFinal, setLiveFinal]         = useState('')
  const [liveInterim, setLiveInterim]     = useState('')
  const [speechStatus, setSpeechStatus]   = useState('idle')
  const [whisperLoading, setWhisperLoading] = useState(false)
  const [whisperText, setWhisperText]     = useState('')
  const [procIdx, setProcIdx]     = useState(0)
  const [doneProc, setDoneProc]   = useState([])
  const [aiResult, setAiResult]   = useState(null)
  const [editName, setEditName]       = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [price, setPrice]             = useState(150)
  const [descLang, setDescLang]   = useState('FR')
  const [error, setError]         = useState(null)
  const [nameEditing, setNameEditing] = useState(false)

  const fileInputRef   = useRef(null)
  const recorderRef    = useRef(null)
  const chunksRef      = useRef([])
  const timerRef       = useRef(null)
  const waveRafRef     = useRef(null)
  const waveIntRef     = useRef(null)
  const audioCtxRef    = useRef(null)
  const analyserRef    = useRef(null)
  const streamRef      = useRef(null)
  const cameraStreamRef = useRef(null)
  const speechRef      = useRef(null)
  const speechFrRef    = useRef(null)
  const audioBlobRef   = useRef(null)   // raw blob for Whisper auto-transcription
  const transcriptRef  = useRef('')
  const finalAccumRef  = useRef('')
  const keepSpeechRef  = useRef(false)  // guards onend restart after intentional stop

  useEffect(() => () => { stopEverything() }, [])

  const stopEverything = () => {
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop()
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (waveRafRef.current) cancelAnimationFrame(waveRafRef.current)
    if (waveIntRef.current) { clearInterval(waveIntRef.current); waveIntRef.current = null }
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null }
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    if (cameraStreamRef.current) { cameraStreamRef.current.getTracks().forEach(t => t.stop()); cameraStreamRef.current = null }
    try { speechRef.current?.stop()   } catch {}; speechRef.current   = null
    try { speechFrRef.current?.stop() } catch {}; speechFrRef.current = null
    analyserRef.current = null
  }

  const triggerEnhancement = (photoData) => {
    if (!canEnhance()) return
    setEnhancing(true)
    setEnhancedPhoto(null)
    enhanceProductImage(photoData.base64, photoData.mimeType).then(result => {
      setEnhancing(false)
      if (result) setEnhancedPhoto(result)
    })
  }

  const handleCameraCapture = (photoData) => {
    setPhoto(photoData)
    setEnhancedPhoto(null)
    setStep('photo-preview')
    triggerEnhancement(photoData)
  }

  const onPhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target.result
      const photoData = { dataUrl, base64: dataUrl.split(',')[1], mimeType: file.type || 'image/jpeg' }
      setPhoto(photoData)
      setEnhancedPhoto(null)
      setStep('photo-preview')
      triggerEnhancement(photoData)
    }
    reader.readAsDataURL(file)
  }

  const startWaveform = async (stream) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 64
      const src = ctx.createMediaStreamSource(stream)
      src.connect(analyser)
      audioCtxRef.current = ctx
      analyserRef.current = analyser

      const draw = () => {
        if (!analyserRef.current) return
        const buf = new Uint8Array(analyserRef.current.frequencyBinCount)
        analyserRef.current.getByteFrequencyData(buf)
        const h = Array.from({ length: 20 }, (_, i) => {
          const v = buf[Math.floor(i * buf.length / 20)]
          return Math.max(4, (v / 255) * 36)
        })
        setWaveHeights(h)
        waveRafRef.current = requestAnimationFrame(draw)
      }
      waveRafRef.current = requestAnimationFrame(draw)
    } catch {
      waveIntRef.current = setInterval(() => {
        setWaveHeights(Array.from({ length: 20 }, () => 4 + Math.random() * 32))
      }, 80)
    }
  }

  const stopWaveform = () => {
    if (waveRafRef.current) cancelAnimationFrame(waveRafRef.current)
    if (waveIntRef.current) { clearInterval(waveIntRef.current); waveIntRef.current = null }
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null }
    analyserRef.current = null
    setWaveHeights(Array(20).fill(4))
  }

  const startRecording = async () => {
    setError(null)
    transcriptRef.current = ''
    finalAccumRef.current = ''
    keepSpeechRef.current = true
    setLiveFinal('')
    setLiveInterim('')
    setSpeechStatus('idle')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      streamRef.current = stream
      await startWaveform(stream)

      // Web Speech: best-effort only — Google ASR doesn't support Darija well.
      // Real transcription happens via Whisper after recording stops.
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition
      setSpeechStatus(SR ? 'active' : 'unsupported')
      if (SR) {
        const r = new SR()
        r.lang = 'fr-FR'   // French catches the many French loanwords in Darija
        r.continuous = true
        r.interimResults = true
        r.onresult = (event) => {
          let interim = ''
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) finalAccumRef.current += event.results[i][0].transcript + ' '
            else interim += event.results[i][0].transcript
          }
          const fin = finalAccumRef.current.trim()
          transcriptRef.current = fin || interim.trim()
          setLiveFinal(fin)
          setLiveInterim(interim.trim())
        }
        r.onerror = () => {}
        r.onend   = () => { if (keepSpeechRef.current) { try { r.start() } catch {} } }
        try { r.start() } catch {}
        speechRef.current = r
      }

      chunksRef.current = []
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : undefined

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {})
      recorderRef.current = recorder

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      recorder.onstop = async () => {
        stopWaveform()
        stream.getTracks().forEach(t => t.stop())
        await sleep(300)
        const finalMime = recorder.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: finalMime })
        audioBlobRef.current = blob
        const base64 = await blobToBase64(blob)
        const webSpeechText = transcriptRef.current
        setLiveFinal(''); setLiveInterim('')
        transcriptRef.current = ''; finalAccumRef.current = ''
        setAudio({ base64, mimeType: finalMime, seconds: recSeconds, transcript: webSpeechText })
        setStep('voice-done')

        // Auto-transcribe with Gemini (understands Darija natively)
        if (hasRealKey() && blob.size > 500) {
          setWhisperLoading(true)
          setWhisperText('')
          transcribeDarija(base64, finalMime).then(text => {
            setWhisperLoading(false)
            if (text) {
              setWhisperText(text)
              setAudio(prev => prev ? { ...prev, transcript: text } : prev)
            }
          })
        }
      }

      recorder.start(250)
      setIsRecording(true)
      setRecSeconds(0)
      setStep('recording')

      let secs = 0
      timerRef.current = setInterval(() => {
        secs++
        setRecSeconds(secs)
        if (secs >= 90) stopRecording()
      }, 1000)
    } catch (err) {
      setError((lang === 'ar' ? 'الميكروفون غير متاح: ' : 'Microphone non accessible : ') + err.message)
    }
  }

  const stopRecording = useCallback(() => {
    keepSpeechRef.current = false
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop()
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    try { speechRef.current?.stop();   speechRef.current   = null } catch {}
    try { speechFrRef.current?.stop(); speechFrRef.current = null } catch {}
    setLiveInterim('')
    setIsRecording(false)
  }, [])

  const startAnalysis = async () => {
    setStep('processing')
    setProcIdx(0)
    setDoneProc([])
    setError(null)

    const animSteps = async () => {
      for (let i = 0; i < PROC_STEPS.length; i++) {
        setProcIdx(i)
        await sleep(PROC_DURATIONS[i])
        setDoneProc(p => [...p, i])
      }
    }

    try {
      const [, result] = await Promise.all([
        animSteps(),
        analyzeProduct({
          imageBase64:  photo?.base64,
          imageMimeType: photo?.mimeType,
          audioBase64:  audio?.base64,
          audioMimeType: audio?.mimeType,
        }),
      ])

      setAiResult(result)
      setEditName(result.productName)
      setEditCategory(result.category)
      setPrice(result.suggestedPrice)
      await sleep(250)
      setStep('result')
    } catch (err) {
      setError((lang === 'ar' ? 'خطأ في الذكاء الاصطناعي: ' : 'Erreur IA : ') + err.message)
      setStep('intro')
    }
  }

  const fmtSeconds = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div style={{ height: '100%', background: 'var(--bg-deep)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={onPhotoChange} style={{ display: 'none' }} />

      {/* Error banner */}
      {error && (
        <div style={{ position: 'absolute', top: '60px', left: '20px', right: '20px', zIndex: 9, background: 'rgba(224,85,85,0.12)', border: '1px solid rgba(224,85,85,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', fontFamily: "'Inter', sans-serif", fontSize: '13px', color: '#E05555' }}>
          {error}
        </div>
      )}

      {step === 'intro'        && <IntroStep       onCamera={() => setStep('camera')} onFileInput={() => fileInputRef.current?.click()} onClose={onClose} hasKey={hasRealKey()} procSteps={PROC_STEPS} />}
      {step === 'camera'       && <CameraStep      cameraStreamRef={cameraStreamRef} onCapture={handleCameraCapture} onClose={() => setStep('intro')} onFallback={() => { setStep('intro'); setTimeout(() => fileInputRef.current?.click(), 50) }} />}
      {step === 'photo-preview' && photo && <PhotoPreviewStep photo={photo} enhancedPhoto={enhancedPhoto} enhancing={enhancing} onContinue={() => { if (enhancedPhoto) setPhoto(enhancedPhoto); setStep('voice') }} onRetake={() => { setEnhancedPhoto(null); setStep('camera') }} />}
      {step === 'voice'        && <VoiceStep       photo={photo} onRecord={startRecording} onBack={() => setStep('photo-preview')} />}
      {step === 'recording'    && <RecordingStep   waveHeights={waveHeights} seconds={recSeconds} onStop={stopRecording} photo={photo} fmtSeconds={fmtSeconds} liveFinal={liveFinal} liveInterim={liveInterim} speechStatus={speechStatus} />}
      {step === 'voice-done'   && audio && <VoiceDoneStep audio={audio} seconds={audio.seconds} onAnalyze={startAnalysis} onRerecord={() => { setAudio(null); setWhisperText(''); startRecording() }} onBack={() => setStep('voice')} fmtSeconds={fmtSeconds} whisperLoading={whisperLoading} whisperText={whisperText} />}
      {step === 'processing'   && <ProcessingStep  procIdx={procIdx} doneProc={doneProc} photo={photo} procSteps={PROC_STEPS} />}
      {step === 'result'       && aiResult && <ResultStep aiResult={aiResult} editName={editName} setEditName={setEditName} editCategory={editCategory} setEditCategory={setEditCategory} descLang={descLang} setDescLang={setDescLang} photo={photo} nameEditing={nameEditing} setNameEditing={setNameEditing} onContinue={() => setStep('price')} onBack={() => setStep(audio ? 'voice-done' : photo ? 'photo-preview' : 'intro')} />}
      {step === 'price'        && aiResult && <PriceStep   aiResult={aiResult} price={price} setPrice={setPrice} onConfirm={() => setStep('done')} onBack={() => setStep('result')} />}
      {step === 'done'         && aiResult && <DoneStep     aiResult={aiResult} photo={photo} price={price} editName={editName} editCategory={editCategory} onClose={onClose} />}
    </div>
  )
}

// ── TopBar shared component ────────────────────────────────────────────────────
function TopBar({ onBack, onClose, title }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '52px 20px 16px', flexShrink: 0 }}>
      {onBack && (
        <button onClick={onBack} style={iconBtnStyle}>
          <ChevronLeft size={20} color="var(--text-secondary)" />
        </button>
      )}
      {!onBack && onClose && (
        <button onClick={onClose} style={iconBtnStyle}>
          <X size={18} color="var(--text-secondary)" />
        </button>
      )}
      {title && (
        <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '16px', color: 'var(--text-primary)', flex: 1 }}>
          {title}
        </span>
      )}
      {onBack && onClose && (
        <button onClick={onClose} style={{ ...iconBtnStyle, marginLeft: 'auto' }}>
          <X size={16} color="var(--text-faint)" />
        </button>
      )}
    </div>
  )
}

// ── Step: Intro ───────────────────────────────────────────────────────────────
function IntroStep({ onCamera, onFileInput, onClose, hasKey }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <TopBar onClose={onClose} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 24px 40px', justifyContent: 'center' }}>

        {/* IA badge */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '28px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--accent-secondary-muted)', border: '1px solid rgba(232,169,74,0.2)', borderRadius: 'var(--radius-full)', padding: '6px 16px' }}>
            <span style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--accent-secondary)', letterSpacing: lang === 'ar' ? 0 : '0.05em', textTransform: lang === 'ar' ? 'none' : 'uppercase' }}>
              {t('capture.intro.badge')}{!hasKey ? t('capture.intro.demo') : ''}
            </span>
          </div>
        </div>

        <h1 style={{ fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif", fontWeight: 700, fontSize: '30px', color: 'var(--text-primary)', textAlign: 'center', lineHeight: 1.25, marginBottom: '10px' }}>
          {t('capture.intro.title1')}<br />{t('capture.intro.title2')}
        </h1>
        <p style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '15px', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.6, marginBottom: '36px' }}>
          {t('capture.intro.subtitle')}
        </p>

        {/* Two mandatory steps */}
        <div style={{ display: 'flex', alignItems: 'stretch', gap: '10px', marginBottom: '36px' }}>
          <div style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', padding: '20px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'linear-gradient(135deg, #D4692A, #C05A22)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px' }}>📷</div>
            <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '10px', color: 'var(--accent-secondary)', letterSpacing: lang === 'ar' ? 0 : '0.08em', textTransform: lang === 'ar' ? 'none' : 'uppercase' }}>
              {t('capture.step1')}
            </div>
            <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)', textAlign: 'center' }}>{t('capture.photo.label')}</div>
            <div style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
              {t('capture.photo.desc')}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-faint)', fontSize: '20px', flexShrink: 0, paddingBottom: '8px' }}>→</div>

          <div style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', padding: '20px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--accent-secondary-muted)', border: '1px solid rgba(232,169,74,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px' }}>🎙️</div>
            <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '10px', color: 'var(--accent-secondary)', letterSpacing: lang === 'ar' ? 0 : '0.08em', textTransform: lang === 'ar' ? 'none' : 'uppercase' }}>
              {t('capture.step2')}
            </div>
            <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)', textAlign: 'center' }}>{t('capture.voice.label')}</div>
            <div style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
              {t('capture.voice.desc')}
            </div>
          </div>
        </div>

        <button onClick={onCamera} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', width: '100%', padding: '22px', background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)', borderRadius: 'var(--radius-xl)', border: 'none', boxShadow: 'var(--shadow-accent)', cursor: 'pointer', marginBottom: '12px', transition: 'all 200ms ease', fontFamily: bodyFont, fontWeight: 700, fontSize: '18px', color: 'white' }}>
          <Camera size={24} color="white" />
          {t('capture.openCamera')}
        </button>

        <button onClick={onFileInput} style={{ width: '100%', padding: '13px', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-full)', cursor: 'pointer', fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px', transition: 'all 200ms ease' }}>
          {t('capture.gallery')}
        </button>

        <p style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '12px', color: 'var(--text-faint)', textAlign: 'center' }}>
          {t('capture.noText')}
        </p>
      </div>
    </div>
  )
}

// ── Step: Camera live ─────────────────────────────────────────────────────────
function CameraStep({ cameraStreamRef, onCapture, onClose, onFallback }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"

  const videoRef  = useRef(null)
  const canvasRef = useRef(null)
  const [ready, setReady]   = useState(false)
  const [error, setError]   = useState(null)
  const [flash, setFlash]   = useState(false)
  const [facingMode, setFacingMode] = useState('environment')

  useEffect(() => {
    startCamera(facingMode)
    return () => stopCamera()
  }, [facingMode])

  const startCamera = async (mode) => {
    stopCamera()
    setReady(false)
    setError(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(lang === 'ar'
        ? "هذا المتصفح لا يدعم الوصول إلى الكاميرا. استخدم Chrome أو Safari."
        : "Ce navigateur ne supporte pas l'accès à la caméra. Utilisez Chrome ou Safari."
      )
      return
    }

    let stream = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      } catch (err) {
        const msg = err.name === 'NotAllowedError'
          ? (lang === 'ar'
            ? "تم رفض الوصول. سمح بالكاميرا في إعدادات المتصفح ثم أعد المحاولة."
            : "Accès refusé. Autorisez la caméra dans les paramètres du navigateur puis réessayez.")
          : (lang === 'ar' ? `الكاميرا غير متاحة: ${err.message}` : `Caméra indisponible : ${err.message}`)
        setError(msg)
        return
      }
    }

    cameraStreamRef.current = stream
    if (videoRef.current) {
      videoRef.current.srcObject = stream
      videoRef.current.onloadedmetadata = () => setReady(true)
    }
  }

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach(t => t.stop())
      cameraStreamRef.current = null
    }
  }

  const takePhoto = () => {
    if (!videoRef.current || !canvasRef.current || !ready) return
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
    const video  = videoRef.current
    const canvas = canvasRef.current
    canvas.width  = video.videoWidth  || 1280
    canvas.height = video.videoHeight || 720
    canvas.getContext('2d').drawImage(video, 0, 0)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
    stopCamera()
    onCapture({ dataUrl, base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' })
  }

  return (
    <div style={{ flex: 1, position: 'relative', background: '#000', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <video ref={videoRef} autoPlay playsInline muted style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: ready ? 1 : 0, transition: 'opacity 400ms ease' }} />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      {flash && <div style={{ position: 'absolute', inset: 0, background: 'white', opacity: 0.75, zIndex: 20, pointerEvents: 'none' }} />}

      {!ready && !error && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(255,255,255,0.2)', borderTop: '3px solid var(--accent-secondary)', animation: 'spin 0.8s linear infinite' }} />
          <span style={{ fontFamily: bodyFont, fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>
            {t('capture.cameraLoading')}
          </span>
        </div>
      )}

      {error && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', gap: '14px' }}>
          <span style={{ fontSize: '48px' }}>📷</span>
          <p style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'rgba(255,255,255,0.75)', textAlign: 'center', lineHeight: 1.6 }}>{error}</p>
          <button onClick={() => startCamera(facingMode)} style={{ ...btnPrimary, maxWidth: '260px', background: 'linear-gradient(135deg, #D4692A, #C05A22)' }}>
            {t('capture.cameraRetry')}
          </button>
          <button onClick={onFallback} style={{ ...btnSecondary, maxWidth: '260px', color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}>
            {t('capture.gallery')}
          </button>
        </div>
      )}

      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '52px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10, background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 100%)' }}>
        <button onClick={() => { stopCamera(); onClose() }} style={iconBtnStyle}><X size={18} color="white" /></button>
        <button onClick={() => setFacingMode(m => m === 'environment' ? 'user' : 'environment')} style={iconBtnStyle}>
          <RefreshCw size={18} color="white" />
        </button>
      </div>

      {ready && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
          {[
            { top: '18%', left: '10%',  borderTop: '3px solid white', borderLeft: '3px solid white', borderTopLeftRadius: '4px' },
            { top: '18%', right: '10%', borderTop: '3px solid white', borderRight: '3px solid white', borderTopRightRadius: '4px' },
            { bottom: '28%', left: '10%',  borderBottom: '3px solid white', borderLeft: '3px solid white', borderBottomLeftRadius: '4px' },
            { bottom: '28%', right: '10%', borderBottom: '3px solid white', borderRight: '3px solid white', borderBottomRightRadius: '4px' },
          ].map((style, i) => (
            <div key={i} style={{ position: 'absolute', width: '28px', height: '28px', ...style, opacity: 0.7 }} />
          ))}
        </div>
      )}

      {ready && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '32px 24px 48px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 100%)', zIndex: 10 }}>
          <button onClick={takePhoto} style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'white', border: '5px solid rgba(255,255,255,0.35)', outline: '2px solid rgba(255,255,255,0.6)', cursor: 'pointer', boxShadow: '0 4px 24px rgba(0,0,0,0.4)', transition: 'transform 120ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            onTouchStart={e => e.currentTarget.style.transform = 'scale(0.92)'}
            onTouchEnd={e => { e.currentTarget.style.transform = 'scale(1)'; takePhoto() }}
          >
            <div style={{ width: '58px', height: '58px', borderRadius: '50%', background: 'white', border: '2px solid rgba(0,0,0,0.08)' }} />
          </button>
        </div>
      )}
    </div>
  )
}

// ── Step: Photo preview ────────────────────────────────────────────────────────
function PhotoPreviewStep({ photo, enhancedPhoto, enhancing, onContinue, onRetake }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const [showEnhanced, setShowEnhanced] = useState(false)
  const displayPhoto = showEnhanced && enhancedPhoto ? enhancedPhoto : photo

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', height: '52%', minHeight: '260px', flexShrink: 0 }}>
        <img src={displayPhoto.dataUrl} alt="Produit" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'opacity 400ms ease' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, #0F0D0A 0%, transparent 50%)' }} />

        {/* Enhancement status badge */}
        <div style={{ position: 'absolute', top: '52px', left: '20px' }}>
          {enhancing ? (
            <div style={{ background: 'rgba(232,169,74,0.9)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-full)', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', border: '2px solid white', borderTop: '2px solid transparent', animation: 'spin 0.7s linear infinite' }} />
              <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '12px', color: 'white' }}>
                ✦ Amélioration IA…
              </span>
            </div>
          ) : enhancedPhoto ? (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button onClick={() => setShowEnhanced(false)} style={{ background: showEnhanced ? 'rgba(0,0,0,0.5)' : 'rgba(76,175,122,0.9)', backdropFilter: 'blur(8px)', border: 'none', borderRadius: 'var(--radius-full)', padding: '6px 12px', fontFamily: bodyFont, fontWeight: 600, fontSize: '11px', color: 'white', cursor: 'pointer' }}>
                Original
              </button>
              <button onClick={() => setShowEnhanced(true)} style={{ background: showEnhanced ? 'rgba(212,105,42,0.95)' : 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)', border: 'none', borderRadius: 'var(--radius-full)', padding: '6px 12px', fontFamily: bodyFont, fontWeight: 600, fontSize: '11px', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                ✦ IA Enhanced
              </button>
            </div>
          ) : (
            <div style={{ background: 'rgba(76,175,122,0.9)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-full)', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Check size={13} color="white" />
              <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '12px', color: 'white' }}>{t('capture.step1Check')}</span>
            </div>
          )}
        </div>

        <button onClick={onRetake} style={{ position: 'absolute', top: '52px', right: '20px', ...iconBtnStyle }}>
          <RefreshCw size={18} color="white" />
        </button>

        {/* Enhanced label overlay */}
        {showEnhanced && enhancedPhoto && (
          <div style={{ position: 'absolute', bottom: '16px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(212,105,42,0.85)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-full)', padding: '4px 14px', fontFamily: bodyFont, fontSize: '11px', fontWeight: 600, color: 'white', whiteSpace: 'nowrap' }}>
            ✦ Image améliorée par NVIDIA FLUX — utilisée pour la boutique
          </div>
        )}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-secondary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', flexShrink: 0 }}>🎙️</div>
          <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '11px', color: 'var(--accent-secondary)', letterSpacing: lang === 'ar' ? 0 : '0.07em', textTransform: lang === 'ar' ? 'none' : 'uppercase' }}>{t('capture.step2Now')}</div>
        </div>
        <div style={{ fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'var(--text-primary)', marginBottom: '10px' }}>
          {t('capture.describeProduct')}
        </div>
        <p style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.7, flex: 1 }}>
          {t('capture.speakDesc')}
        </p>
        <div style={{ marginTop: 'auto' }}>
          <button onClick={onContinue} style={{ ...btnPrimary, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '20px' }}>
            <Mic size={20} />
            {t('capture.recordVoice')}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Step: Voice ready ─────────────────────────────────────────────────────────
function VoiceStep({ photo, onRecord, onBack }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <TopBar onBack={onBack} title="" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px 40px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '32px' }}>
          <div style={{ width: '28px', height: '6px', borderRadius: '3px', background: 'var(--success)' }} />
          <div style={{ width: '28px', height: '6px', borderRadius: '3px', background: 'var(--accent-secondary)' }} />
        </div>

        {photo && (
          <img src={photo.dataUrl} alt="" style={{ width: '72px', height: '72px', borderRadius: 'var(--radius-md)', objectFit: 'cover', marginBottom: '24px', border: '2px solid var(--success)', boxShadow: '0 0 0 4px rgba(76,175,122,0.15)' }} />
        )}

        <div style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 700, fontSize: '30px', color: 'var(--text-primary)', direction: 'rtl', textAlign: 'center', marginBottom: '6px' }}>
          تحدث الآن
        </div>
        <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '16px', color: 'var(--text-primary)', textAlign: 'center', marginBottom: '10px' }}>
          {t('capture.speak')}
        </div>
        <p style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '44px', lineHeight: 1.7, maxWidth: '280px', whiteSpace: 'pre-line' }}>
          {t('capture.speakHint')}
        </p>

        <button onClick={onRecord} style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'linear-gradient(135deg, #D4692A, #E8A94A)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 0 rgba(212,105,42,0.4), var(--shadow-accent)', animation: 'micPulse 2s ease infinite', marginBottom: '20px' }}>
          <Mic size={42} color="white" />
        </button>

        <p style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-muted)', textAlign: 'center' }}>
          {t('capture.pressToSpeak')}
        </p>
      </div>
    </div>
  )
}

// ── Step: Recording ───────────────────────────────────────────────────────────
function RecordingStep({ waveHeights, seconds, onStop, photo, fmtSeconds, liveFinal, liveInterim, speechStatus }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const hasText = liveFinal || liveInterim

  const statusHint = () => {
    if (speechStatus === 'unsupported') return { text: 'Utilisez Chrome pour la transcription en direct', color: 'var(--text-faint)' }
    if (speechStatus?.startsWith('error:not-allowed')) return { text: 'Accès micro refusé pour la transcription', color: '#E05555' }
    if (speechStatus?.startsWith('error:network')) return { text: 'Connexion requise pour la transcription', color: '#E05555' }
    if (speechStatus?.startsWith('error:')) return { text: speechStatus.replace('error:', '⚠ '), color: '#E05555' }
    if (speechStatus === 'active' && !hasText) return { text: '🎙 Enregistrement en cours — transcription Darija après l\'arrêt', color: 'var(--text-faint)' }
    return null
  }
  const hint = statusHint()

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '40px', color: 'var(--error)', marginBottom: '20px', letterSpacing: '-1px' }}>
        {fmtSeconds(seconds)}
      </div>
      {photo && (
        <img src={photo.dataUrl} alt="" style={{ width: '56px', height: '56px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', marginBottom: '16px', opacity: 0.6 }} />
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '48px', marginBottom: '16px' }}>
        {waveHeights.map((h, i) => (
          <div key={i} style={{ width: '4px', height: `${h}px`, borderRadius: '2px', background: `hsl(${15 + i * 2}, 70%, 55%)`, transition: 'height 60ms ease' }} />
        ))}
      </div>

      {/* Live transcript box */}
      <div style={{ width: '100%', maxWidth: '320px', minHeight: '84px', marginBottom: '24px', background: 'var(--bg-card)', border: `1px solid ${hasText ? 'rgba(212,105,42,0.4)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'border-color 300ms ease' }}>
        {hasText ? (
          <p dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 400, fontSize: '16px', lineHeight: 1.7, textAlign: 'right', margin: 0, color: 'var(--text-primary)', wordBreak: 'break-word', width: '100%' }}>
            <span>{liveFinal}{liveFinal && liveInterim ? ' ' : ''}</span>
            {liveInterim && <span style={{ color: 'var(--accent-secondary)', opacity: 0.9 }}>{liveInterim}</span>}
            <span style={{ display: 'inline-block', width: '2px', height: '15px', background: 'var(--accent-primary)', borderRadius: '1px', marginInlineStart: '3px', verticalAlign: 'middle', animation: 'blink 1s step-end infinite' }} />
          </p>
        ) : hint ? (
          <p style={{ fontFamily: bodyFont, fontSize: '13px', color: hint.color, textAlign: 'center', margin: 0, lineHeight: 1.5 }}>{hint.text}</p>
        ) : (
          <p dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 400, fontSize: '15px', color: 'var(--text-faint)', textAlign: 'center', margin: 0 }}>
            {t('chat.recording')}
          </p>
        )}
      </div>

      <button onClick={onStop} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-elevated)', border: '2px solid var(--error)', borderRadius: 'var(--radius-full)', padding: '14px 32px', cursor: 'pointer', fontFamily: bodyFont, fontWeight: 600, fontSize: '15px', color: 'var(--error)' }}>
        <MicOff size={18} />
        {t('capture.stop')}
      </button>
    </div>
  )
}

// ── Step: Voice done ──────────────────────────────────────────────────────────
function VoiceDoneStep({ audio, seconds, onAnalyze, onRerecord, onBack, fmtSeconds, whisperLoading, whisperText }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const WAVE = [6, 10, 14, 8, 18, 12, 20, 8, 16, 6, 14, 18, 10, 12, 6, 20, 14, 8, 6, 16]
  const transcript = whisperText || audio.transcript

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <TopBar onBack={onBack} title={t('capture.vocalNote')} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>

        {/* Audio waveform card */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', padding: '20px 24px', width: '100%', maxWidth: '340px', display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Mic size={22} color="white" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginBottom: '6px' }}>
              {WAVE.map((h, i) => <div key={i} style={{ width: '3px', height: `${h}px`, borderRadius: '2px', background: 'var(--accent-primary)', opacity: 0.6 + (i % 3) * 0.13 }} />)}
            </div>
            <div style={{ fontFamily: bodyFont, fontSize: '12px', color: 'var(--text-muted)' }}>
              {t('capture.vocalNote')} · {fmtSeconds(seconds)}
            </div>
          </div>
        </div>

        {/* Whisper transcription — loading or result */}
        <div style={{ width: '100%', maxWidth: '340px', background: 'var(--bg-card)', border: `1px solid ${transcript ? 'rgba(212,105,42,0.35)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-lg)', padding: '14px 16px', marginBottom: '24px', minHeight: '72px', display: 'flex', flexDirection: 'column', justifyContent: 'center', transition: 'border-color 400ms ease' }}>
          {whisperLoading && !transcript && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '4px' }}>
                {[0,1,2].map(d => (
                  <div key={d} style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--accent-secondary)', animation: `dotPulse 1.2s ease ${d * 0.2}s infinite` }} />
                ))}
              </div>
              <span style={{ fontFamily: bodyFont, fontSize: '12px', color: 'var(--accent-secondary)' }}>
                Gemini transcrit votre Darija…
              </span>
            </div>
          )}
          {transcript ? (
            <>
              <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '10px', color: 'var(--accent-secondary)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '8px' }}>
                {t('capture.darijaTranscript')}
              </div>
              <p dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 400, fontSize: '15px', color: 'var(--text-primary)', textAlign: 'right', lineHeight: 1.6, margin: 0 }}>
                {transcript}
              </p>
            </>
          ) : !whisperLoading ? (
            <p style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-faint)', textAlign: 'center', margin: 0 }}>
              {t('capture.analyzeDesc')}
            </p>
          ) : null}
        </div>

        <button onClick={onAnalyze} style={{ ...btnPrimary, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sparkles size={18} />
          {t('capture.analyze')}
        </button>
        <button onClick={onRerecord} style={btnSecondary}>{t('capture.rerecord')}</button>
      </div>
    </div>
  )
}

// ── Step: Processing ──────────────────────────────────────────────────────────
function ProcessingStep({ procIdx, doneProc, photo, procSteps }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const pct = Math.round((doneProc.length / procSteps.length) * 100)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '24px', color: 'var(--accent-secondary)', marginBottom: '4px' }}>Tiziri</div>
      <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--text-muted)', letterSpacing: lang === 'ar' ? 0 : '0.06em', textTransform: lang === 'ar' ? 'none' : 'uppercase', marginBottom: '32px' }}>
        {t('capture.aiProcessing')}
      </div>

      {photo && (
        <img src={photo.dataUrl} alt="" style={{ width: '80px', height: '80px', borderRadius: 'var(--radius-md)', objectFit: 'cover', marginBottom: '32px', boxShadow: 'var(--shadow-card)', border: '2px solid var(--border-default)' }} />
      )}

      <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
        {procSteps.map((s, i) => {
          const done = doneProc.includes(i)
          const active = procIdx === i && !done
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', opacity: i > procIdx && !done ? 0.35 : 1, transition: 'opacity 300ms ease' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0, background: done ? 'var(--success-muted)' : active ? 'var(--accent-secondary-muted)' : 'var(--bg-elevated)', border: `1px solid ${done ? 'rgba(76,175,122,0.3)' : active ? 'rgba(232,169,74,0.3)' : 'var(--border-subtle)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 300ms ease' }}>
                {done ? <Check size={16} color="var(--success)" /> : <span style={{ fontSize: '16px' }}>{s.emoji}</span>}
              </div>
              <span style={{ fontFamily: bodyFont, fontWeight: active ? 500 : 400, fontSize: '14px', color: done ? 'var(--success)' : active ? 'var(--text-primary)' : 'var(--text-faint)', transition: 'color 300ms ease' }}>
                {t(s.labelKey)}
              </span>
              {active && (
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '3px' }}>
                  {[0,1,2].map(d => (
                    <div key={d} style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--accent-secondary)', animation: `dotPulse 1.2s ease ${d * 0.2}s infinite` }} />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div style={{ width: '100%', maxWidth: '320px', height: '4px', borderRadius: '2px', background: 'var(--bg-elevated)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, borderRadius: '2px', background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))', transition: 'width 400ms ease' }} />
      </div>
      <div style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '11px', color: 'var(--text-faint)', marginTop: '8px' }}>{pct}%</div>
    </div>
  )
}

const CATEGORIES = ['Miel', 'Argan', 'Herbes', 'Céréales', 'Artisanat', 'Cosmétique', 'Textile', 'Amlou']

const CAT_EMOJI = { Miel: '🍯', Argan: '🫒', Herbes: '🌿', Céréales: '🌾', Artisanat: '🧺', Cosmétique: '✨', Textile: '🧵', Amlou: '🥜' }

// ── Step: Result ──────────────────────────────────────────────────────────────
function ResultStep({ aiResult, editName, setEditName, editCategory, setEditCategory, descLang, setDescLang, photo, nameEditing, setNameEditing, onContinue, onBack }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const desc = descLang === 'FR' ? aiResult.descriptionFR : descLang === 'AR' ? aiResult.descriptionAR : aiResult.descriptionEN
  const [pickingCat, setPickingCat] = useState(false)

  return (
    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
      <TopBar onBack={onBack} title={t('capture.aiResult')} />

      {photo && (
        <div style={{ position: 'relative', height: '200px', flexShrink: 0 }}>
          <img src={photo.dataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, #0F0D0A 0%, transparent 60%)' }} />
          <div style={{ position: 'absolute', bottom: '16px', left: '20px' }}>
            <div style={{ background: 'rgba(76,175,122,0.15)', border: '1px solid rgba(76,175,122,0.3)', borderRadius: 'var(--radius-full)', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Check size={11} color="var(--success)" />
              <span style={{ fontFamily: bodyFont, fontSize: '11px', color: 'var(--success)', fontWeight: 500 }}>{t('capture.analyzed')}</span>
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: '20px 24px 40px' }}>
        {/* Editable product name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          {nameEditing
            ? <input autoFocus value={editName} onChange={e => setEditName(e.target.value)} onBlur={() => setNameEditing(false)}
                style={{ flex: 1, background: 'var(--bg-elevated)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', padding: '8px 12px', fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: '20px', color: 'var(--text-primary)', outline: 'none' }} />
            : <h2 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'var(--text-primary)', flex: 1, lineHeight: 1.3 }}>{editName}</h2>
          }
          <button onClick={() => setNameEditing(true)} style={{ ...iconBtnStyle, flexShrink: 0 }}>
            <Edit2 size={15} color="var(--text-muted)" />
          </button>
        </div>

        {/* Category picker */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--text-faint)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.05em', marginBottom: '8px' }}>
            {lang === 'ar' ? 'الفئة' : 'Catégorie'} · {lang === 'ar' ? 'اضغط للتغيير' : 'Appuyer pour modifier'}
          </div>
          {!pickingCat ? (
            <button onClick={() => setPickingCat(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-full)', padding: '7px 14px', cursor: 'pointer', fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', color: 'white' }}>
              <span>{CAT_EMOJI[editCategory] || '📦'}</span>
              <span>{t(`cat.${editCategory}`) || editCategory}</span>
              <Edit2 size={11} color="rgba(255,255,255,0.8)" />
            </button>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => { setEditCategory(c); setPickingCat(false) }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: c === editCategory ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: `1px solid ${c === editCategory ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-full)', padding: '7px 14px', cursor: 'pointer', fontFamily: bodyFont, fontWeight: c === editCategory ? 600 : 400, fontSize: '13px', color: c === editCategory ? 'white' : 'var(--text-secondary)', transition: 'all 150ms ease' }}>
                  <span>{CAT_EMOJI[c]}</span>
                  <span>{t(`cat.${c}`) || c}</span>
                  {c === editCategory && <Check size={11} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Region + organic badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          <span className="badge badge-region">📍 {aiResult.region}</span>
          {aiResult.isOrganic && <span className="badge badge-bio">🌿 Bio</span>}
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {['FR','AR','EN'].map(l => (
            <button key={l} onClick={() => setDescLang(l)} style={{ background: descLang === l ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: `1px solid ${descLang === l ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-full)', padding: '6px 16px', fontFamily: bodyFont, fontWeight: 500, fontSize: '13px', color: descLang === l ? 'white' : 'var(--text-muted)', cursor: 'pointer', transition: 'all 200ms ease' }}>{l}</button>
          ))}
        </div>

        <p dir={descLang === 'AR' ? 'rtl' : 'ltr'} style={{ fontFamily: descLang === 'AR' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif", fontWeight: 400, fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '20px', textAlign: descLang === 'AR' ? 'right' : 'left' }}>
          {desc}
        </p>

        {aiResult.darijaTranscript && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '16px', marginBottom: '24px' }}>
            <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--accent-secondary)', marginBottom: '8px', letterSpacing: lang === 'ar' ? 0 : '0.04em', textTransform: lang === 'ar' ? 'none' : 'uppercase' }}>
              {t('capture.darijaTranscript')}
            </div>
            <p dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 400, fontSize: '15px', color: 'var(--text-primary)', textAlign: 'right', marginBottom: '8px', lineHeight: 1.6 }}>
              {aiResult.darijaTranscript}
            </p>
            {aiResult.darijaTranslation && (
              <p style={{ fontFamily: "'Inter', sans-serif", fontWeight: 300, fontSize: '12px', color: 'var(--text-faint)', lineHeight: 1.6 }}>
                → {aiResult.darijaTranslation}
              </p>
            )}
          </div>
        )}

        <button onClick={onContinue} style={{ ...btnPrimary }}>{t('capture.continue')}</button>
      </div>
    </div>
  )
}

// ── Step: Price ───────────────────────────────────────────────────────────────
function PriceStep({ aiResult, price, setPrice, onConfirm, onBack }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <TopBar onBack={onBack} title={t('capture.price.title')} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 24px 40px', justifyContent: 'center', alignItems: 'center' }}>

        <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '12px', color: 'var(--text-muted)', letterSpacing: lang === 'ar' ? 0 : '0.05em', textTransform: lang === 'ar' ? 'none' : 'uppercase', marginBottom: '16px' }}>
          {t('capture.price.ai')}
        </div>

        <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '56px', color: 'var(--accent-secondary)', lineHeight: 1, marginBottom: '8px' }}>
          {price}
        </div>
        <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '16px', color: 'var(--text-muted)', marginBottom: '24px' }}>
          DH / {aiResult.priceUnit || (lang === 'ar' ? 'وحدة' : 'unité')}
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '16px', width: '100%', maxWidth: '340px', marginBottom: '32px', fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7, textAlign: 'center' }}>
          {aiResult.priceReasoning}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '28px', marginBottom: '40px' }}>
          <button onClick={() => setPrice(p => Math.max(10, p - 5))} style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '22px', color: 'var(--text-secondary)' }}>−</button>
          <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'var(--text-primary)', minWidth: '60px', textAlign: 'center' }}>{price} DH</div>
          <button onClick={() => setPrice(p => p + 5)} style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-primary)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '22px', color: 'white', boxShadow: '0 4px 12px rgba(212,105,42,0.3)' }}>+</button>
        </div>

        <button onClick={onConfirm} style={{ ...btnPrimary, maxWidth: '340px' }}>{t('capture.price.confirm')}</button>
        <p style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '11px', color: 'var(--text-faint)', textAlign: 'center', marginTop: '12px' }}>
          {t('capture.price.note')}
        </p>
      </div>
    </div>
  )
}

// ── Step: Done ────────────────────────────────────────────────────────────────
function DoneStep({ aiResult, photo, price, editName, editCategory, onClose }) {
  const { t, lang } = useLang()
  const bodyFont  = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const [igCopied, setIgCopied] = useState(false)

  const pointsForts = aiResult.pointsForts || []
  const hashtags    = (aiResult.hashtags || []).join(' ')
  const titreAR     = aiResult.titreAR || ''
  const appelAction = aiResult.appelAction || ''

  const whatsappText = [
    `🌿 *${editName}*${titreAR ? ` | ${titreAR}` : ''}`,
    '',
    `_${aiResult.descriptionFR}_`,
    '',
    ...pointsForts.map(p => `✅ ${p}`),
    '',
    `💰 Prix : ${price} DH / ${aiResult.priceUnit || 'unité'}`,
    appelAction ? `📲 ${appelAction}` : '',
    '',
    hashtags,
  ].filter(l => l !== null).join('\n').trim()

  const igText = [
    `${editName}${titreAR ? ` | ${titreAR}` : ''}`,
    '',
    aiResult.descriptionFR,
    '',
    hashtags,
  ].join('\n').trim()

  const openWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank')
  }

  const copyInstagram = async () => {
    try {
      await navigator.clipboard.writeText(igText)
      setIgCopied(true)
      setTimeout(() => setIgCopied(false), 2000)
    } catch {}
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
      {/* Photo header */}
      <div style={{ position: 'relative', height: '240px', flexShrink: 0 }}>
        {photo
          ? <img src={photo.dataUrl} alt="Produit" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div style={{ width: '100%', height: '100%', background: 'var(--bg-elevated)' }} />
        }
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, #0F0D0A 0%, transparent 55%)' }} />
        <button onClick={onClose} style={{ position: 'absolute', top: '52px', right: '20px', ...iconBtnStyle }}>
          <X size={18} color="white" />
        </button>
        {/* Category + region badges */}
        <div style={{ position: 'absolute', bottom: '16px', left: '20px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <div style={{ background: 'rgba(76,175,122,0.9)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-full)', padding: '5px 14px' }}>
            <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '12px', color: 'white' }}>
              {CAT_EMOJI[editCategory] || '📦'} {editCategory || aiResult.category}
            </span>
          </div>
          {aiResult.isOrganic && (
            <div style={{ background: 'rgba(76,175,122,0.7)', backdropFilter: 'blur(8px)', borderRadius: 'var(--radius-full)', padding: '5px 12px' }}>
              <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '12px', color: 'white' }}>🌿 Bio</span>
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Bilingual titles */}
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '24px', color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: titreAR ? '6px' : 0 }}>
            {editName}
          </h1>
          {titreAR && (
            <p dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 500, fontSize: '18px', color: 'var(--text-secondary)', textAlign: 'right', margin: 0 }}>
              {titreAR}
            </p>
          )}
        </div>

        {/* Descriptions */}
        <p style={{ fontFamily: bodyFont, fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.75, margin: 0 }}>
          {aiResult.descriptionFR}
        </p>
        {aiResult.descriptionAR && (
          <p dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.75, textAlign: 'right', margin: 0 }}>
            {aiResult.descriptionAR}
          </p>
        )}

        {/* Points forts */}
        {pointsForts.length > 0 && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {pointsForts.map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: 'var(--success-muted)', border: '1px solid rgba(76,175,122,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                  <Check size={11} color="var(--success)" />
                </div>
                <span style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{p}</span>
              </div>
            ))}
          </div>
        )}

        {/* Price */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>💰</span>
          <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '28px', color: 'var(--accent-secondary)' }}>
            {price} DH
          </span>
          <span style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-muted)' }}>
            / {aiResult.priceUnit || 'unité'}
          </span>
        </div>

        {/* Call to action */}
        {appelAction && (
          <div style={{ background: 'linear-gradient(135deg, rgba(76,175,122,0.12), rgba(76,175,122,0.06))', border: '1px solid rgba(76,175,122,0.25)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', textAlign: 'center' }}>
            <p style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '14px', color: 'var(--success)', margin: 0, lineHeight: 1.5 }}>
              {appelAction}
            </p>
          </div>
        )}

        {/* Hashtags */}
        {hashtags && (
          <p style={{ fontFamily: bodyFont, fontSize: '12px', color: 'var(--text-faint)', fontStyle: 'italic', lineHeight: 1.7, margin: 0 }}>
            {hashtags}
          </p>
        )}

        {/* Divider */}
        <div style={{ height: '1px', background: 'var(--border-subtle)' }} />

        {/* Share section */}
        <div style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Partager
        </div>

        <button onClick={openWhatsApp} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', width: '100%', padding: '15px', background: '#25D366', border: 'none', borderRadius: 'var(--radius-full)', cursor: 'pointer', fontFamily: bodyFont, fontWeight: 600, fontSize: '14px', color: 'white', boxShadow: '0 4px 12px rgba(37,211,102,0.25)' }}>
          <span style={{ fontSize: '18px' }}>📱</span>
          Partager sur WhatsApp
        </button>

        <button onClick={copyInstagram} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', width: '100%', padding: '15px', background: igCopied ? 'var(--success-muted)' : 'var(--bg-elevated)', border: `1.5px solid ${igCopied ? 'var(--success)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-full)', cursor: 'pointer', fontFamily: bodyFont, fontWeight: 600, fontSize: '14px', color: igCopied ? 'var(--success)' : 'var(--text-primary)', transition: 'all 200ms ease' }}>
          {igCopied ? <Check size={16} /> : <span style={{ fontSize: '16px' }}>📸</span>}
          {igCopied ? 'Copié !' : 'Copier caption Instagram'}
        </button>

        <button onClick={onClose} style={{ ...btnSecondary }}>
          {t('capture.done.view')}
        </button>
      </div>
    </div>
  )
}

// ── Shared style tokens ───────────────────────────────────────────────────────
const iconBtnStyle = {
  width: '40px', height: '40px', borderRadius: '50%',
  background: 'rgba(37,31,23,0.7)', backdropFilter: 'blur(8px)',
  border: '1px solid var(--border-subtle)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', flexShrink: 0,
}

const btnPrimary = {
  width: '100%', padding: '16px 28px',
  background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)',
  color: 'var(--text-primary)', border: 'none', borderRadius: 'var(--radius-full)',
  fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '15px',
  cursor: 'pointer', boxShadow: '0 4px 16px rgba(212,105,42,0.35)',
  transition: 'all 200ms ease', letterSpacing: '0.02em',
  display: 'block',
}

const btnSecondary = {
  width: '100%', padding: '14px 28px',
  background: 'transparent', color: 'var(--text-primary)',
  border: '1.5px solid var(--border-strong)', borderRadius: 'var(--radius-full)',
  fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '15px',
  cursor: 'pointer', transition: 'all 200ms ease',
}
