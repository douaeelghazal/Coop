import { useState, useEffect, useRef } from 'react'
import { X, Volume2 } from 'lucide-react'
import { useLang } from '../contexts/LangContext'

export default function OrderNotificationScreen({ order, onConfirm, onDismiss }) {
  const { t, lang } = useLang()
  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"
  const [imgLoaded, setImgLoaded] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const synthRef = useRef(null)

  const arabicText = `طلب جديد! ${order.productName}، وحدة واحدة. الربح: ${order.amount}. جهزي الطلبية.`

  useEffect(() => {
    // Small delay so page renders first
    const t = setTimeout(() => {
      if ('speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(arabicText)
        utter.lang = 'ar'
        utter.rate = 0.88
        utter.pitch = 1.05
        // Try to pick an Arabic voice
        const voices = speechSynthesis.getVoices()
        const arabic = voices.find(v => v.lang.startsWith('ar')) || voices.find(v => v.lang.includes('ar'))
        if (arabic) utter.voice = arabic
        synthRef.current = utter
        speechSynthesis.speak(utter)
      }
    }, 400)

    return () => {
      clearTimeout(t)
      speechSynthesis?.cancel()
    }
  }, [arabicText])

  // Reload voices on first interaction (Chrome needs gesture)
  useEffect(() => {
    if ('speechSynthesis' in window) {
      speechSynthesis.onvoiceschanged = () => {}
      speechSynthesis.getVoices()
    }
  }, [])

  const handleConfirm = () => {
    setConfirmed(true)
    speechSynthesis?.cancel()
    setTimeout(onConfirm, 600)
  }

  const replayVoice = () => {
    speechSynthesis?.cancel()
    const utter = new SpeechSynthesisUtterance(arabicText)
    utter.lang = 'ar'
    utter.rate = 0.88
    speechSynthesis.speak(utter)
  }

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 500,
      background: 'var(--bg-deep)',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>

      {/* Hero product image */}
      <div style={{ position: 'relative', height: '42%', minHeight: '200px', flexShrink: 0 }}>
        <img
          src={order.imageUrl}
          alt={order.productName}
          loading="eager"
          onLoad={() => setImgLoaded(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: imgLoaded ? 1 : 0, transition: 'opacity 300ms ease' }}
        />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(15,13,10,0.6) 0%, #0F0D0A 100%)' }} />

        {/* Dismiss button */}
        <button
          onClick={() => { speechSynthesis?.cancel(); onDismiss() }}
          style={{
            position: 'absolute', top: '52px', right: '20px',
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} color="white" />
        </button>

        {/* Replay voice */}
        <button
          onClick={replayVoice}
          style={{
            position: 'absolute', top: '52px', left: '20px',
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'rgba(232,169,74,0.2)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(232,169,74,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Volume2 size={18} color="var(--accent-secondary)" />
        </button>
      </div>

      {/* Content area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '28px 24px 40px', alignItems: 'center' }}>

        {/* Arabic header */}
        <div dir="rtl" style={{
          fontFamily: "'Noto Sans Arabic', sans-serif",
          fontWeight: 700, fontSize: '28px',
          color: 'var(--accent-secondary)',
          textAlign: 'center', marginBottom: '16px',
          lineHeight: 1.3,
        }}>
          {t('order.new')}
        </div>

        {/* Product name */}
        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 600, fontSize: '20px',
          color: 'var(--text-primary)',
          textAlign: 'center', marginBottom: '6px',
        }}>
          {order.productName}
        </div>

        {/* Quantity */}
        <div style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 400, fontSize: '14px',
          color: 'var(--text-muted)',
          textAlign: 'center', marginBottom: '20px',
        }}>
          {order.quantity || 1} {t('order.unit')} · {order.ref || 'CMD-2024'}
        </div>

        {/* Revenue */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'var(--text-faint)', marginBottom: '4px', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.05em' }}>
            {t('order.gain')}
          </div>
          <div style={{
            fontFamily: "'Playfair Display', serif",
            fontWeight: 700, fontSize: '48px',
            color: 'var(--success)', lineHeight: 1,
          }}>
            {order.amount}
          </div>
        </div>

        {/* Darija reminder */}
        <div dir="rtl" style={{
          fontFamily: "'Noto Sans Arabic', sans-serif",
          fontWeight: 400, fontSize: '15px',
          color: 'var(--text-secondary)', textAlign: 'center',
          marginBottom: '24px', lineHeight: 1.6,
        }}>
          {t('order.prepare.desc')}
        </div>

        {/* BIG GREEN BUTTON */}
        <button
          onMouseDown={() => setPressed(true)}
          onMouseUp={() => setPressed(false)}
          onTouchStart={() => setPressed(true)}
          onTouchEnd={() => setPressed(false)}
          onClick={handleConfirm}
          disabled={confirmed}
          style={{
            width: '100%',
            height: '80px',
            borderRadius: 'var(--radius-xl)',
            background: confirmed ? 'var(--success)' : 'linear-gradient(135deg, #3aad6b, #4CAF7A)',
            border: 'none',
            cursor: confirmed ? 'default' : 'pointer',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            fontSize: '18px',
            color: 'white',
            letterSpacing: '0.01em',
            transition: 'all 200ms ease',
            transform: pressed ? 'scale(0.97)' : 'scale(1)',
            animation: confirmed ? 'none' : 'confirmPulse 1.8s ease-in-out infinite',
            boxShadow: '0 0 0 0 rgba(76,175,122,0.5), 0 8px 24px rgba(76,175,122,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
          }}
        >
          <span style={{ fontSize: '24px' }}>✓</span>
          {confirmed ? t('order.confirmed') : t('order.prepare')}
        </button>

        <p style={{
          fontFamily: bodyFont, fontWeight: 300, fontSize: '11px',
          color: 'var(--text-faint)', textAlign: 'center', marginTop: '12px',
        }}>
          {t('order.pressConfirm')}
        </p>
      </div>
    </div>
  )
}
