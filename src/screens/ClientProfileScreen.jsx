import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { useAuth } from '../contexts/AuthContext'

const FAKE_ORDERS = [
  { id: 'CMD-2024-018', product: 'Miel de Thym Pur', coop: 'Coop. Amal', amount: '150 DH', statusKey: 'profile.status.delivered', date: '12 jan' },
  { id: 'CMD-2024-015', product: "Huile d'Argan Vierge", coop: 'Coop. Tilila', amount: '220 DH', statusKey: 'profile.status.active', date: '10 jan' },
  { id: 'CMD-2024-011', product: 'Couscous Artisanal', amount: '80 DH', coop: 'Coop. Izri', statusKey: 'profile.status.delivered', date: '7 jan' },
]

export default function ClientProfileScreen({ onSwitchMode }) {
  const { t, lang, cycleLang } = useLang()
  const { user } = useAuth()
  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"
  const displayName = user?.fullName || user?.email?.split('@')[0] || 'Client'

  const statusColor = {
    'profile.status.delivered': 'var(--success)',
    'profile.status.active': 'var(--accent-primary)',
  }

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: '32px' }}>

      {/* Header */}
      <div style={{ padding: '52px 24px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 600, fontSize: '24px', color: 'var(--text-primary)' }}>
            {t('profile.title')}
          </h1>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={cycleLang}
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-full)', padding: '6px 14px', fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', color: 'var(--accent-secondary)', cursor: 'pointer', transition: 'all 200ms ease' }}
            >
              {t('lang.switch')}
            </button>
            {onSwitchMode && (
              <button
                onClick={onSwitchMode}
                title="Déconnexion"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-full)', padding: '7px 10px', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}
              >
                <LogOut size={13} color="var(--text-muted)" />
                <span style={{ fontFamily: bodyFont, fontSize: '12px', color: 'var(--text-muted)' }}>Quitter</span>
              </button>
            )}
          </div>
        </div>

        {/* Avatar card */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, #D4692A, #E8A94A)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', flexShrink: 0 }}>👤</div>
          <div>
            <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '16px', color: 'var(--text-primary)', marginBottom: '4px' }}>{displayName}</div>
            <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'var(--text-muted)' }}>{t('profile.role')}</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '16px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '20px', color: 'var(--accent-secondary)' }}>3</div>
              <div style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.04em' }}>{t('profile.orders')}</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '20px', color: 'var(--accent-secondary)' }}>5</div>
              <div style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.04em' }}>{t('profile.favorites')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Orders */}
      <div style={{ padding: '0 24px' }}>
        <h2 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 500, fontSize: '18px', color: 'var(--text-primary)', marginBottom: '12px' }}>
          {t('profile.myOrders')}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px' }}>
          {FAKE_ORDERS.map(order => (
            <div key={order.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '18px' }}>📦</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '2px' }}>{order.product}</div>
                <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '12px', color: 'var(--text-faint)' }}>{order.coop} · {order.date}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '14px', color: 'var(--accent-secondary)', marginBottom: '4px' }}>{order.amount}</div>
                <span style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: statusColor[order.statusKey] || 'var(--text-muted)' }}>
                  {t(order.statusKey)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Switch to coop mode */}
        <div style={{ background: 'linear-gradient(135deg, rgba(42,24,16,0.8) 0%, rgba(28,18,8,0.8) 100%)', border: '1px solid rgba(212,105,42,0.25)', borderRadius: 'var(--radius-xl)', padding: '22px' }}>
          <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--accent-primary)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.06em', marginBottom: '8px' }}>
            {t('profile.coop.tag')}
          </div>
          <p style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '16px' }}>
            {t('profile.coop.desc')}
          </p>
          <button
            onClick={onSwitchMode}
            style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)', color: 'white', border: 'none', borderRadius: 'var(--radius-full)', fontFamily: bodyFont, fontWeight: 600, fontSize: '14px', cursor: 'pointer', transition: 'all 200ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {t('profile.coop.btn')}
          </button>
        </div>
      </div>
    </div>
  )
}
