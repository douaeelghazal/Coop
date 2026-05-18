import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useLang } from '../contexts/LangContext'

const REGIONS = ['Haut Atlas', 'Souss', 'Rif', 'Moyen Atlas', 'Marrakech', 'Draa']

export default function AuthScreen({ mode, onSuccess, onBack }) {
  const { login, registerCoop, registerClient } = useAuth()
  const { t, lang } = useLang()
  const [tab, setTab] = useState('login')     // 'login' | 'register'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // login fields
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')

  // coop register fields
  const [coopName, setCoopName]   = useState('')
  const [repName, setRepName]     = useState('')
  const [region, setRegion]       = useState('')
  const [phone, setPhone]         = useState('')

  // client register fields
  const [fullName, setFullName] = useState('')
  const [city, setCity]         = useState('')

  const isCoop  = mode === 'coop'
  const isAdmin = mode === 'admin'
  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"
  const accent = isAdmin ? '#9B6B9B' : isCoop ? '#D4692A' : '#5B8DEF'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (tab === 'login') {
        const user = await login(email, password)
        onSuccess(user)
      } else if (isCoop) {
        const user = await registerCoop({ email, password, cooperativeName: coopName, representativeName: repName, region, phone })
        onSuccess(user)
      } else {
        const user = await registerClient({ email, password, fullName, phone, city })
        onSuccess(user)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      background: 'var(--bg-deep)',
      minHeight: '100%',
      display: 'flex', flexDirection: 'column',
      padding: '0 0 40px',
    }}>

      {/* Header */}
      <div style={{
        padding: '52px 24px 24px',
        background: `linear-gradient(to bottom, ${isCoop ? 'rgba(212,105,42,0.07)' : 'rgba(91,141,239,0.07)'} 0%, transparent 100%)`,
      }}>
        <button
          onClick={onBack}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: '13px',
            fontFamily: bodyFont, marginBottom: '20px',
            display: 'flex', alignItems: 'center', gap: '6px', padding: 0,
          }}
        >
          ← {t('auth.back')}
        </button>

        <div style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 700, fontSize: '28px',
          color: accent,
          marginBottom: '4px',
        }}>
          {isAdmin ? 'Administration' : isCoop ? t('auth.coop.welcome') : t('auth.client.welcome')}
        </div>
        <div style={{
          fontFamily: bodyFont,
          fontWeight: 300, fontSize: '14px',
          color: 'var(--text-secondary)',
        }}>
          {isAdmin ? 'Accès réservé aux administrateurs.' : isCoop ? t('auth.coop.tagline') : t('auth.client.tagline')}
        </div>
      </div>

      {/* Tabs — admin sees login only */}
      {!isAdmin && (
        <div style={{ display: 'flex', margin: '0 24px 24px', borderRadius: 'var(--radius-full)', background: 'var(--bg-surface)', padding: '4px', gap: '4px' }}>
          {['login', 'register'].map(tKey => (
            <button
              key={tKey}
              onClick={() => { setTab(tKey); setError('') }}
              style={{
                flex: 1, padding: '10px', border: 'none', cursor: 'pointer',
                borderRadius: 'var(--radius-full)',
                background: tab === tKey ? accent : 'transparent',
                color: tab === tKey ? '#fff' : 'var(--text-muted)',
                fontFamily: bodyFont, fontWeight: 600, fontSize: '14px',
                transition: 'all 200ms ease',
              }}
            >
              {tKey === 'login' ? t('auth.tab.login') : t('auth.tab.register')}
            </button>
          ))}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ padding: '0 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

        {/* ── Register fields ── */}
        {tab === 'register' && isCoop && !isAdmin && (
          <>
            <Field label={t('auth.coop.coopName')} value={coopName} onChange={setCoopName} placeholder="Ex: Coopérative Amal" required bodyFont={bodyFont} accent={accent} />
            <Field label={t('auth.coop.repName')} value={repName} onChange={setRepName} placeholder="Ex: Fatima Zahra" required bodyFont={bodyFont} accent={accent} />
            <SelectField label={t('auth.coop.region')} value={region} onChange={setRegion} options={REGIONS} required bodyFont={bodyFont} accent={accent} />
            <Field label={t('auth.phone')} value={phone} onChange={setPhone} placeholder="+212 6XX XXX XXX" type="tel" bodyFont={bodyFont} accent={accent} />
          </>
        )}

        {tab === 'register' && !isCoop && !isAdmin && (
          <>
            <Field label={t('auth.client.fullName')} value={fullName} onChange={setFullName} placeholder="Ex: Youssef Amrani" required bodyFont={bodyFont} accent={accent} />
            <Field label={t('auth.phone')} value={phone} onChange={setPhone} placeholder="+212 6XX XXX XXX" type="tel" bodyFont={bodyFont} accent={accent} />
            <Field label={t('auth.client.city')} value={city} onChange={setCity} placeholder="Ex: Casablanca" bodyFont={bodyFont} accent={accent} />
          </>
        )}

        {/* ── Always: email + password ── */}
        <Field label={t('auth.email')} value={email} onChange={setEmail} placeholder="votre@email.com" type="email" required bodyFont={bodyFont} accent={accent} />
        <Field label={t('auth.password')} value={password} onChange={setPassword} placeholder="Min. 6 caractères" type="password" required bodyFont={bodyFont} accent={accent} />

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(220,60,60,0.1)',
            border: '1px solid rgba(220,60,60,0.3)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            fontFamily: bodyFont, fontSize: '13px',
            color: '#E05555',
          }}>
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: '6px',
            height: '50px',
            background: loading ? 'var(--bg-surface)' : `linear-gradient(135deg, ${accent} 0%, ${isCoop ? '#C05A22' : '#4A7DE0'} 100%)`,
            color: '#fff',
            border: 'none', borderRadius: 'var(--radius-full)',
            fontFamily: bodyFont, fontWeight: 700, fontSize: '16px',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 200ms ease',
          }}
        >
          {loading
            ? t('auth.loading')
            : tab === 'login' ? t('auth.submit.login') : t('auth.submit.register')}
        </button>
      </form>
    </div>
  )
}

/* ── Reusable field components ── */
function Field({ label, value, onChange, placeholder, type = 'text', required = false, bodyFont, accent }) {
  const [focused, setFocused] = useState(false)
  return (
    <div>
      <label style={{
        display: 'block', fontFamily: bodyFont,
        fontWeight: 500, fontSize: '13px',
        color: 'var(--text-secondary)', marginBottom: '6px',
      }}>{label}{required && <span style={{ color: accent }}> *</span>}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%', height: '46px',
          background: 'var(--bg-surface)',
          border: `1.5px solid ${focused ? accent : 'var(--border-subtle)'}`,
          borderRadius: 'var(--radius-md)',
          padding: '0 14px',
          fontFamily: bodyFont, fontSize: '14px',
          color: 'var(--text-primary)',
          outline: 'none', boxSizing: 'border-box',
          transition: 'border-color 200ms ease',
        }}
      />
    </div>
  )
}

function SelectField({ label, value, onChange, options, required = false, bodyFont, accent }) {
  const [focused, setFocused] = useState(false)
  return (
    <div>
      <label style={{
        display: 'block', fontFamily: bodyFont,
        fontWeight: 500, fontSize: '13px',
        color: 'var(--text-secondary)', marginBottom: '6px',
      }}>{label}{required && <span style={{ color: accent }}> *</span>}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%', height: '46px',
          background: 'var(--bg-surface)',
          border: `1.5px solid ${focused ? accent : 'var(--border-subtle)'}`,
          borderRadius: 'var(--radius-md)',
          padding: '0 14px',
          fontFamily: bodyFont, fontSize: '14px',
          color: value ? 'var(--text-primary)' : 'var(--text-muted)',
          outline: 'none', boxSizing: 'border-box',
          cursor: 'pointer',
          transition: 'border-color 200ms ease',
        }}
      >
        <option value="" disabled>Sélectionner une région...</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}
