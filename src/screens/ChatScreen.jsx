import { useState, useRef, useEffect } from 'react'
import { ChevronLeft, Phone, Video, Mic, MicOff, Send, Play } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { transcribeWithWhisper, hasHFToken } from '../services/whisper'

const WAVE_HEIGHTS = [6, 10, 14, 8, 18, 12, 20, 8, 16, 6, 14, 18, 10, 12, 6, 20, 14, 8, 6, 16]

const INIT_MESSAGES = [
  { id: 1, type: 'client', text: 'Bonjour, ce miel est-il adapté pour les enfants ?', time: '14:22' },
  { id: 2, type: 'ai-indicator', textKey: 'chat.aiToDarija' },
  { id: 3, type: 'voice', duration: '0:08', time: '14:23' },
  { id: 4, type: 'ai-indicator', textKey: 'chat.aiToFrench' },
  { id: 5, type: 'coop-translated', text: 'Oui, notre miel est 100% naturel, sans additifs ni conservateurs. Il est parfaitement adapté pour les enfants de plus de 12 mois.', time: '14:23' },
  { id: 6, type: 'client', text: 'Parfait ! Je vais en commander 2 pots. Vous pouvez livrer à Casablanca ?', time: '14:25' },
]

let nextId = 20

export default function ChatScreen({ mode = 'client' }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"

  const SMART_REPLIES = [
    { key: 'chat.reply.shipped' },
    { key: 'chat.reply.available' },
    { key: 'chat.reply.outOfStock' },
    { key: 'chat.reply.delay' },
    { key: 'chat.reply.price' },
  ]

  const [messages, setMessages] = useState(INIT_MESSAGES)
  const [inputText, setInputText] = useState('')
  const [coopRecording, setCoopRecording] = useState(false)
  const [recSeconds, setRecSeconds] = useState(0)
  const [waveHeights, setWaveHeights] = useState(Array(16).fill(4))
  const [darijaTranscript, setDarijaTranscript] = useState('')
  const scrollRef = useRef(null)

  // Recording refs — avoid stale closures via refs for mutable values
  const recorderRef   = useRef(null)
  const chunksRef     = useRef([])
  const streamRef     = useRef(null)
  const timerRef      = useRef(null)
  const speechRef     = useRef(null)
  const audioCtxRef   = useRef(null)
  const analyserRef   = useRef(null)
  const waveRafRef    = useRef(null)
  const transcriptRef = useRef('')
  const recSecsRef    = useRef(0)

  useEffect(() => () => stopEverything(), [])

  const stopEverything = () => {
    if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop()
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (waveRafRef.current) cancelAnimationFrame(waveRafRef.current)
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    try { speechRef.current?.stop() } catch {}
    speechRef.current = null
    analyserRef.current = null
  }

  const startWaveform = async (stream) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 64
      ctx.createMediaStreamSource(stream).connect(analyser)
      audioCtxRef.current = ctx
      analyserRef.current = analyser
      const draw = () => {
        if (!analyserRef.current) return
        const buf = new Uint8Array(analyserRef.current.frequencyBinCount)
        analyserRef.current.getByteFrequencyData(buf)
        setWaveHeights(Array.from({ length: 16 }, (_, i) => Math.max(3, (buf[Math.floor(i * buf.length / 16)] / 255) * 28)))
        waveRafRef.current = requestAnimationFrame(draw)
      }
      waveRafRef.current = requestAnimationFrame(draw)
    } catch {
      // fallback: no waveform
    }
  }

  const stopWaveform = () => {
    if (waveRafRef.current) cancelAnimationFrame(waveRafRef.current)
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null }
    analyserRef.current = null
    setWaveHeights(Array(16).fill(4))
  }

  const startCoopRecording = async () => {
    transcriptRef.current = ''
    recSecsRef.current = 0
    setDarijaTranscript('')
    setRecSeconds(0)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      streamRef.current = stream
      await startWaveform(stream)

      chunksRef.current = []
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : undefined
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {})
      recorderRef.current = recorder
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      recorder.start(250)

      // Web Speech API — real-time Darija transcription
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SR) {
        const startSpeech = (lang) => {
          const recognition = new SR()
          recognition.lang = lang
          recognition.continuous = true
          recognition.interimResults = true
          recognition.onresult = (event) => {
            const text = Array.from(event.results).map(r => r[0].transcript).join(' ').trim()
            if (text) {
              transcriptRef.current = text
              setDarijaTranscript(text)
            }
          }
          recognition.onerror = (e) => {
            // ar-MA unsupported → retry with generic ar
            if (e.error === 'language-not-supported' && lang !== 'ar') {
              try { recognition.stop() } catch {}
              speechRef.current = startSpeech('ar')
            }
          }
          try { recognition.start() } catch {}
          return recognition
        }
        speechRef.current = startSpeech('ar-MA')
      }

      setCoopRecording(true)
      timerRef.current = setInterval(() => {
        recSecsRef.current++
        setRecSeconds(recSecsRef.current)
      }, 1000)
    } catch {
      // Microphone denied — fall back to simulated
      setCoopRecording(true)
    }
  }

  const stopCoopRecording = () => {
    setCoopRecording(false)
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }

    const finalize = (blob) => {
      stopWaveform()
      if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }

      const seconds = recSecsRef.current
      const mins = Math.floor(seconds / 60)
      const duration = seconds > 0 ? `${mins}:${String(seconds % 60).padStart(2, '0')}` : '0:05'
      // Read transcript AFTER Web Speech has had time to deliver its final result
      const webSpeechText = transcriptRef.current || null
      const useWhisper = hasHFToken() && blob && blob.size > 500

      const msgId = nextId++
      setMessages(p => [...p, {
        id: msgId, type: 'voice', duration, time: fmtTime(),
        transcript: webSpeechText,
        transcribing: useWhisper && !webSpeechText,
      }])
      setDarijaTranscript('')

      if (useWhisper) {
        transcribeWithWhisper(blob).then(hfText => {
          // Prefer Whisper result; fall back to Web Speech if Whisper returns nothing
          setMessages(p => p.map(m =>
            m.id === msgId ? { ...m, transcript: hfText || webSpeechText, transcribing: false } : m
          ))
        })
      }

      setTimeout(() => setMessages(p => [...p, { id: nextId++, type: 'ai-indicator', textKey: 'chat.aiToFrench' }]), 800)
      setTimeout(() => setMessages(p => [...p, {
        id: nextId++, type: 'coop-translated',
        text: 'Oui, nous livrons à Casablanca en 3–5 jours ouvrés. Les frais de port sont offerts pour toute commande supérieure à 200 DH.',
        time: fmtTime(),
      }]), 2200)
    }

    // Stop speech recognition, wait 400ms for its final onresult to fire, then stop recorder
    try { speechRef.current?.stop(); speechRef.current = null } catch {}

    const doFinalize = () => {
      if (recorderRef.current?.state !== 'inactive') {
        recorderRef.current.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorderRef.current?.mimeType || 'audio/webm' })
          finalize(blob)
        }
        recorderRef.current.stop()
      } else {
        finalize(null)
      }
    }

    // 400ms grace period lets Web Speech deliver its final transcript before we read it
    setTimeout(doFinalize, 400)
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }

  const sendMessage = () => {
    if (!inputText.trim()) return
    const text = inputText.trim()
    setInputText('')

    const newMsg = { id: nextId++, type: 'client', text, time: fmtTime() }
    setMessages(p => [...p, newMsg])

    setTimeout(() => {
      setMessages(p => [...p, { id: nextId++, type: 'ai-indicator', textKey: 'chat.aiToDarija' }])
    }, 1000)

    setTimeout(() => {
      setMessages(p => [...p, { id: nextId++, type: 'voice', duration: '0:05', time: fmtTime() }])
    }, 2200)

    setTimeout(() => {
      setMessages(p => [...p, { id: nextId++, type: 'ai-indicator', textKey: 'chat.aiToFrench' }])
    }, 3200)

    setTimeout(() => {
      setMessages(p => [...p, {
        id: nextId++, type: 'coop-translated',
        text: 'Oui, nous livrons à Casablanca en 3–5 jours ouvrés. Les frais de port sont offerts pour toute commande supérieure à 200 DH.',
        time: fmtTime(),
      }])
    }, 4400)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div style={{ background: 'var(--bg-deep)', height: '100%', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ── */}
      <div style={{ padding: '52px 20px 14px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-surface)', flexShrink: 0 }}>
        <button style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '4px' }}>
          <ChevronLeft size={22} color="var(--text-secondary)" />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
          {mode === 'coop' ? <ClientAvatar /> : <CoopAvatar />}
          <div>
            <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)' }}>
              {mode === 'coop' ? t('chat.clientLabel') : 'Coopérative Aït Benhaddou'}
            </div>
            <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '12px', color: 'var(--text-muted)' }}>
              {mode === 'coop' ? t('chat.writesFrench') : t('chat.respondsDarija')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Phone size={20} color="var(--text-muted)" style={{ cursor: 'pointer' }} />
          <Video size={20} color="var(--text-muted)" style={{ cursor: 'pointer' }} />
        </div>
      </div>

      {/* ── Messages area ── */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '160px' }}>
        {messages.map((msg) => (
          <MessageItem key={msg.id} msg={msg} />
        ))}
      </div>

      {/* ── Smart replies ── */}
      <div style={{ position: 'absolute', bottom: mode === 'coop' ? '116px' : '80px', left: 0, right: 0, zIndex: 90 }}>
        <div className="scroll-x" style={{ padding: '8px 20px', gap: '8px', background: 'linear-gradient(to right, var(--bg-deep) 0%, transparent 100%)' }}>
          {SMART_REPLIES.map(r => (
            <button
              key={r.key}
              onClick={() => mode === 'coop'
                ? setMessages(p => [...p, { id: nextId++, type: 'voice', duration: '0:03', time: fmtTime() }])
                : setInputText(t(r.key))
              }
              style={{ flexShrink: 0, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-full)', padding: '10px 16px', fontFamily: bodyFont, fontWeight: 500, fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 200ms ease' }}
            >{t(r.key)}</button>
          ))}
        </div>
      </div>

      {/* ── Input bar COOP ── */}
      {mode === 'coop' && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px 24px 24px', paddingBottom: 'calc(12px + env(safe-area-inset-bottom))', background: 'rgba(28,24,19,0.95)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', zIndex: 80 }}>

          {/* Live waveform + transcript preview while recording */}
          {coopRecording && (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '28px' }}>
                {waveHeights.map((h, i) => (
                  <div key={i} style={{ width: '3px', height: `${h}px`, borderRadius: '2px', background: `hsl(${20 + i * 3}, 75%, 55%)`, transition: 'height 60ms ease' }} />
                ))}
              </div>
              {darijaTranscript ? (
                <div dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 400, fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5, maxWidth: '90%' }}>
                  {darijaTranscript}
                </div>
              ) : (
                <div style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontSize: '12px', color: 'var(--text-faint)', direction: 'rtl' }}>
                  {t('chat.recording')}
                </div>
              )}
            </div>
          )}

          <button
            onMouseDown={startCoopRecording}
            onMouseUp={stopCoopRecording}
            onTouchStart={startCoopRecording}
            onTouchEnd={stopCoopRecording}
            style={{ width: '72px', height: '72px', borderRadius: '50%', background: coopRecording ? 'linear-gradient(135deg, #E8A94A, #D4692A)' : 'linear-gradient(135deg, #D4692A, #E8A94A)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: coopRecording ? '0 0 0 12px rgba(212,105,42,0.2), var(--shadow-accent)' : 'var(--shadow-accent)', transform: coopRecording ? 'scale(1.1)' : 'scale(1)', transition: 'all 150ms ease', animation: coopRecording ? 'none' : 'micPulse 2.5s ease infinite', flexShrink: 0 }}
          >
            {coopRecording ? <MicOff size={32} color="white" /> : <Mic size={32} color="white" />}
          </button>

          <span style={{ fontFamily: bodyFont, fontWeight: coopRecording ? 500 : 300, fontSize: '12px', color: coopRecording ? '#E8A94A' : 'var(--text-faint)', transition: 'color 150ms ease' }}>
            {coopRecording
              ? `${String(Math.floor(recSeconds / 60)).padStart(1, '0')}:${String(recSeconds % 60).padStart(2, '0')}`
              : t('chat.holdToSpeak')}
          </span>
        </div>
      )}

      {/* ── Input bar CLIENT ── */}
      {mode !== 'coop' && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px 16px', paddingBottom: 'calc(12px + env(safe-area-inset-bottom))', background: 'rgba(28,24,19,0.95)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '10px', zIndex: 80 }}>
          <button style={{ width: '50px', height: '50px', flexShrink: 0, borderRadius: '50%', background: 'linear-gradient(135deg, #D4692A, #E8A94A)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--shadow-accent)', transition: 'transform 150ms ease' }}>
            <Mic size={20} color="white" />
          </button>

          <input
            type="text"
            placeholder={t('chat.writePlaceholder')}
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={handleKey}
            style={{ flex: 1, height: '44px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-full)', padding: '0 16px', fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-primary)', outline: 'none', transition: 'border-color 200ms ease' }}
          />

          <button
            onClick={sendMessage}
            style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '50%', background: inputText.trim() ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 200ms ease, transform 150ms ease' }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            <Send size={17} color={inputText.trim() ? 'white' : 'var(--text-faint)'} />
          </button>
        </div>
      )}
    </div>
  )
}

/* ── Individual message renderer ── */
function MessageItem({ msg }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"

  if (msg.type === 'ai-indicator') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-full)', padding: '4px 14px', fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--accent-secondary)', animation: 'messagePop 200ms ease both' }}>
          {msg.textKey ? t(msg.textKey) : msg.text}
        </div>
      </div>
    )
  }

  if (msg.type === 'client') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', animation: 'slideRight 250ms ease both' }}>
        <div style={{ background: 'linear-gradient(135deg, #D4692A, #C05A22)', borderRadius: '18px 18px 4px 18px', padding: '12px 16px', maxWidth: '78%' }}>
          <p style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '14px', color: 'white', lineHeight: 1.5 }}>{msg.text}</p>
        </div>
        <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '11px', color: 'var(--text-faint)', marginTop: '4px' }}>{msg.time}</span>
      </div>
    )
  }

  if (msg.type === 'voice') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', animation: 'slideLeft 250ms ease both' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '18px 18px 18px 4px', padding: '12px 16px', maxWidth: '82%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button style={{ width: '36px', height: '36px', flexShrink: 0, borderRadius: '50%', background: 'var(--accent-primary)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <Play size={14} color="white" fill="white" />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flex: 1 }}>
              {WAVE_HEIGHTS.map((h, i) => (
                <div key={i} style={{ width: '3px', height: `${h}px`, borderRadius: '2px', background: 'var(--accent-primary)', opacity: 0.7 + (i % 3) * 0.1 }} />
              ))}
            </div>
            <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: '12px', color: 'var(--text-muted)', flexShrink: 0 }}>{msg.duration}</span>
          </div>
          <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '11px', color: 'var(--text-faint)', marginTop: '6px' }}>
            {t('chat.vocalNote')}
          </div>
          {/* Darija transcript — live from Web Speech or Whisper */}
          {(msg.transcript || msg.transcribing) && (
            <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
              {msg.transcribing && !msg.transcript && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: "'Inter', sans-serif", fontSize: '11px', color: 'var(--accent-secondary)' }}>
                  <div style={{ display: 'flex', gap: '3px' }}>
                    {[0,1,2].map(d => (
                      <div key={d} style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--accent-secondary)', animation: `dotPulse 1.2s ease ${d * 0.2}s infinite` }} />
                    ))}
                  </div>
                  {t('chat.transcribing')}
                </div>
              )}
              {msg.transcript && (
                <div dir="rtl" style={{ fontFamily: "'Noto Sans Arabic', sans-serif", fontWeight: 400, fontSize: '14px', color: 'var(--text-primary)', lineHeight: 1.7, textAlign: 'right' }}>
                  {msg.transcript}
                </div>
              )}
            </div>
          )}
        </div>
        <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '11px', color: 'var(--text-faint)', marginTop: '4px' }}>{msg.time}</span>
      </div>
    )
  }

  if (msg.type === 'coop-translated') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', animation: 'slideLeft 250ms ease both' }}>
        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: '18px 18px 18px 4px', padding: '12px 16px', maxWidth: '85%' }}>
          <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '10px', color: 'var(--accent-secondary)', marginBottom: '8px', letterSpacing: '0.02em' }}>
            {t('chat.aiTranslated')}
          </div>
          <p style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{msg.text}</p>
        </div>
        <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '11px', color: 'var(--text-faint)', marginTop: '4px' }}>{msg.time}</span>
      </div>
    )
  }

  return null
}

function ClientAvatar() {
  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #D4692A, #E8A94A)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', border: '2px solid var(--border-default)' }}>👤</div>
      <div style={{ position: 'absolute', bottom: 0, right: 0, width: '10px', height: '10px', borderRadius: '50%', background: 'var(--success)', border: '2px solid var(--bg-surface)' }} />
    </div>
  )
}

function CoopAvatar() {
  const [loaded, setLoaded] = useState(false)
  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <img src="https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=100&q=80" alt="Coopérative" loading="lazy" onLoad={() => setLoaded(true)}
        style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-secondary)', opacity: loaded ? 1 : 0, transition: 'opacity 300ms ease' }} />
      <div style={{ position: 'absolute', bottom: '0', right: '0', width: '10px', height: '10px', borderRadius: '50%', background: 'var(--success)', border: '2px solid var(--bg-surface)' }} />
    </div>
  )
}

function fmtTime() {
  const now = new Date()
  return `${now.getHours()}:${String(now.getMinutes()).padStart(2,'0')}`
}
