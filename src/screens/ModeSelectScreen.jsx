import { useState } from 'react'
import { useLang } from '../contexts/LangContext'

export default function ModeSelectScreen({ onSelectMode, onAdminAccess }) {
  const { t, lang, cycleLang } = useLang()
  const [coopHov, setCoopHov] = useState(false)
  const [clientHov, setClientHov] = useState(false)

  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"

  return (
    <div style={{
      background: 'var(--bg-deep)',
      minHeight: '100%',
      display: 'flex', flexDirection: 'column',
    }}>

      {/* Header */}
      <div style={{
        textAlign: 'center',
        padding: '72px 32px 32px',
        background: 'linear-gradient(to bottom, rgba(212,105,42,0.07) 0%, transparent 100%)',
        flexShrink: 0,
        position: 'relative',
      }}>
        {/* Language toggle — cycles FR → AR → EN → FR */}
        <button
          onClick={cycleLang}
          style={{
            position: 'absolute', top: '24px', right: '24px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600, fontSize: '13px',
            color: 'var(--accent-secondary)',
            cursor: 'pointer',
            transition: 'all 200ms ease',
          }}
        >
          {t('lang.switch')}
        </button>

        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 700, fontSize: '44px',
          color: 'var(--accent-secondary)',
          letterSpacing: '-1px', marginBottom: '8px',
        }}>SawtCoop</div>
        <div style={{
          fontFamily: bodyFont,
          fontWeight: 400, fontSize: '13px',
          color: 'var(--text-muted)',
          letterSpacing: lang === 'ar' ? 0 : '0.08em',
          textTransform: lang === 'ar' ? 'none' : 'uppercase',
        }}>{t('mode.tagline')}</div>
      </div>

      {/* Two mode cards */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        padding: '12px 22px 52px', gap: '14px', justifyContent: 'center',
      }}>

        {/* ═══ COOPERATIVE CARD ═══ */}
        <button
          onClick={() => onSelectMode('coop')}
          onMouseEnter={() => setCoopHov(true)}
          onMouseLeave={() => setCoopHov(false)}
          style={{
            background: coopHov
              ? 'linear-gradient(135deg, #3A2010 0%, #241508 100%)'
              : 'linear-gradient(135deg, #2A1810 0%, #1C1208 100%)',
            border: `2px solid ${coopHov ? '#D4692A' : 'rgba(212,105,42,0.45)'}`,
            borderRadius: 'var(--radius-xl)',
            padding: '30px 24px',
            cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px',
            boxShadow: coopHov
              ? '0 12px 40px rgba(212,105,42,0.28)'
              : '0 4px 20px rgba(212,105,42,0.12)',
            transform: coopHov ? 'translateY(-3px)' : 'translateY(0)',
            transition: 'all 200ms ease',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '56px', lineHeight: 1 }}>🌿</div>

          <div style={{
            fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif",
            fontWeight: 600, fontSize: '24px',
            color: 'var(--text-primary)',
          }}>{t('mode.coop.title')}</div>

          <div style={{
            fontFamily: bodyFont,
            fontWeight: 600, fontSize: '12px',
            color: 'var(--accent-primary)',
            textTransform: lang === 'ar' ? 'none' : 'uppercase',
            letterSpacing: lang === 'ar' ? 0 : '0.07em',
          }}>{t('mode.coop.subtitle')}</div>

          <div style={{
            fontFamily: bodyFont,
            fontWeight: 300, fontSize: '14px',
            color: 'var(--text-secondary)', lineHeight: 1.7,
            maxWidth: '260px', whiteSpace: 'pre-line',
          }}>
            {t('mode.coop.desc')}
          </div>

          {/* Feature pills — translated */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '4px' }}>
            {['mode.coop.pill1', 'mode.coop.pill2', 'mode.coop.pill3'].map(key => (
              <span key={key} style={{
                background: 'rgba(232,169,74,0.1)',
                border: '1px solid rgba(232,169,74,0.2)',
                borderRadius: 'var(--radius-full)',
                padding: '5px 12px',
                fontFamily: bodyFont, fontWeight: 500, fontSize: '12px',
                color: 'var(--accent-secondary)',
              }}>{t(key)}</span>
            ))}
          </div>
        </button>

        {/* ═══ CLIENT CARD ═══ */}
        <button
          onClick={() => onSelectMode('client')}
          onMouseEnter={() => setClientHov(true)}
          onMouseLeave={() => setClientHov(false)}
          style={{
            background: clientHov ? 'var(--bg-card-hover)' : 'var(--bg-card)',
            border: `1px solid ${clientHov ? 'var(--border-default)' : 'var(--border-subtle)'}`,
            borderRadius: 'var(--radius-xl)',
            padding: '30px 24px',
            cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px',
            transform: clientHov ? 'translateY(-3px)' : 'translateY(0)',
            transition: 'all 200ms ease',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '56px', lineHeight: 1 }}>🛍️</div>

          <div style={{
            fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif",
            fontWeight: 600, fontSize: '24px',
            color: 'var(--text-primary)',
          }}>{t('mode.client.title')}</div>

          <div style={{
            fontFamily: bodyFont,
            fontWeight: 600, fontSize: '12px',
            color: 'var(--text-muted)',
            textTransform: lang === 'ar' ? 'none' : 'uppercase',
            letterSpacing: lang === 'ar' ? 0 : '0.07em',
          }}>{t('mode.client.subtitle')}</div>

          <div style={{
            fontFamily: bodyFont,
            fontWeight: 300, fontSize: '14px',
            color: 'var(--text-secondary)', lineHeight: 1.7,
            maxWidth: '260px',
          }}>
            {t('mode.client.desc')}
          </div>
        </button>
      </div>

      {/* Admin access — subtle link at the bottom */}
      <div style={{ textAlign: 'center', paddingBottom: '32px' }}>
        <button
          onClick={onAdminAccess}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: "'Inter', sans-serif", fontSize: '12px',
            color: 'var(--text-faint)',
            letterSpacing: '0.04em',
          }}
        >
          Administration
        </button>
      </div>
    </div>
  )
}
