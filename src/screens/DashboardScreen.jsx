import { useState, useEffect, useRef } from 'react'
import { Bell, Camera, Mic, Check, LogOut } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { useAuth } from '../contexts/AuthContext'

const ORDERS = [
  { id: 1, img: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=100&q=80', name: 'Miel de Thym Pur', ref: 'CMD-2024-001 · 14 jan', amount: '300 DH', status: 'pending' },
  { id: 2, img: 'https://images.unsplash.com/photo-1611070614512-1014d90a4a96?w=100&q=80', name: "Huile d'Argan Vierge", ref: 'CMD-2024-002 · 13 jan', amount: '440 DH', status: 'active' },
  { id: 3, img: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=100&q=80', name: 'Couscous Artisanal', ref: 'CMD-2024-003 · 12 jan', amount: '160 DH', status: 'delivered' },
]

const MY_PRODUCTS = [
  { id: 1, img: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=200&q=80', name: 'Miel Thym', price: '150 DH' },
  { id: 2, img: 'https://images.unsplash.com/photo-1611070614512-1014d90a4a96?w=200&q=80', name: 'Huile Argan', price: '220 DH' },
  { id: 3, img: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=200&q=80', name: 'Couscous', price: '80 DH' },
]

function useCountUp(target, duration = 800) {
  const [val, setVal] = useState(0)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const isFloat = !Number.isInteger(target)
    let start = null
    const step = (ts) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setVal(isFloat ? parseFloat((eased * target).toFixed(1)) : Math.floor(eased * target))
      if (progress < 1) requestAnimationFrame(step)
      else setVal(target)
    }
    requestAnimationFrame(step)
  }, [target, duration])

  return val
}

export default function DashboardScreen({ onShowNotification, onCapture, onSwitchMode }) {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"
  const coopName = user?.cooperativeName || user?.representativeName || 'Ma Coopérative'

  const STATS = [
    { labelKey: 'dash.stats.orders',   value: 12, suffix: '', subKey: 'dash.stats.ordersToday' },
    { labelKey: 'dash.stats.revenue',  value: 4200, suffix: ' DH', subKey: 'dash.stats.revenueVs' },
    { labelKey: 'dash.stats.products', value: 8, suffix: '', subKey: 'dash.stats.outOfStock' },
    { labelKey: 'dash.stats.rating',   value: 4.8, suffix: ' ★', subKey: 'dash.stats.reviews' },
  ]

  const [orders, setOrders] = useState(ORDERS)
  const [notifDot] = useState(true)

  const confirmOrder = (id) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status: 'active', flash: true } : o))
    setTimeout(() => {
      setOrders(prev => prev.map(o => o.id === id ? { ...o, flash: false } : o))
    }, 700)
  }

  const demoNotification = () => {
    const order = ORDERS[0]
    onShowNotification?.({
      productName: order.name,
      quantity: 1,
      amount: order.amount,
      imageUrl: order.img.replace('w=100', 'w=800'),
      ref: order.ref,
    })
  }

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: '32px' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '52px 24px 0' }}>
        <div>
          <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-muted)', marginBottom: '4px' }}>
            {t('dash.greeting')}
          </div>
          <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '18px', color: 'var(--text-primary)' }}>
            {coopName}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
          <button
            onClick={demoNotification}
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-full)', padding: '6px 12px', fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--accent-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', transition: 'all 200ms ease' }}
          >
            🔔 Demo
          </button>
          {onSwitchMode && (
            <button
              onClick={onSwitchMode}
              title="Déconnexion"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-full)', padding: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <LogOut size={14} color="var(--text-muted)" />
            </button>
          )}
          <div style={{ position: 'relative', cursor: 'pointer' }}>
            <Bell size={22} color="var(--text-secondary)" />
            {notifDot && (
              <div style={{ position: 'absolute', top: '-3px', right: '-3px', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--error)', border: '2px solid var(--bg-deep)' }} />
            )}
          </div>
        </div>
      </div>

      {/* ── Stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', padding: '20px 24px' }}>
        {STATS.map((stat, i) => (
          <StatCard key={i} stat={stat} delay={i * 100} />
        ))}
      </div>

      {/* ── Add Product CTA ── */}
      <div style={{ padding: '0 24px' }}>
        <div style={{
          borderRadius: 'var(--radius-xl)',
          background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 60%, #1C1813 100%)',
          padding: '24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          overflow: 'hidden', position: 'relative',
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '10px', letterSpacing: lang === 'ar' ? 0 : '0.08em', textTransform: lang === 'ar' ? 'none' : 'uppercase', color: 'rgba(255,255,255,0.6)', marginBottom: '8px' }}>
              {t('dash.newProduct.tag')}
            </div>
            <div style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'white', marginBottom: '6px' }}>
              {t('dash.newProduct.title')}
            </div>
            <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'rgba(255,255,255,0.7)', lineHeight: 1.5, marginBottom: '18px', whiteSpace: 'pre-line' }}>
              {t('dash.newProduct.desc')}
            </div>
            <button
              onClick={onCapture}
              style={{ background: 'white', color: 'var(--accent-primary)', fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', borderRadius: 'var(--radius-full)', padding: '10px 20px', border: 'none', cursor: 'pointer', transition: 'all 200ms ease' }}
            >
              {t('dash.newProduct.start')}
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center', opacity: 0.9, marginLeft: '16px' }}>
            <Camera size={40} color="white" />
            <Mic size={30} color="white" />
          </div>
        </div>
      </div>

      {/* ── Recent orders ── */}
      <div style={{ padding: '28px 24px 0' }}>
        <h2 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 500, fontSize: '18px', color: 'var(--text-primary)', marginBottom: '12px' }}>
          {t('dash.recentOrders')}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {orders.map(order => (
            <OrderRow key={order.id} order={order} onConfirm={() => confirmOrder(order.id)} />
          ))}
        </div>
      </div>

      {/* ── My products ── */}
      <div style={{ padding: '28px 0 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 24px', marginBottom: '14px' }}>
          <h2 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 500, fontSize: '18px', color: 'var(--text-primary)' }}>
            {t('dash.myProducts')}
          </h2>
          <button className="btn-ghost" style={{ fontSize: '13px' }}>{t('dash.manage')}</button>
        </div>
        <div className="scroll-x" style={{ paddingLeft: '24px', gap: '12px' }}>
          {MY_PRODUCTS.map(p => (
            <MiniProductCard key={p.id} product={p} />
          ))}
          <div style={{ minWidth: '24px', flexShrink: 0 }} />
        </div>
      </div>
    </div>
  )
}

/* ── Stat card with count-up ── */
function StatCard({ stat, delay }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const count = useCountUp(stat.value, 800)

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '18px', animation: `countUp 400ms ease ${delay}ms both` }}>
      <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', letterSpacing: lang === 'ar' ? 0 : '0.04em', textTransform: lang === 'ar' ? 'none' : 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
        {t(stat.labelKey)}
      </div>
      <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '28px', color: 'var(--accent-secondary)', lineHeight: 1, marginBottom: '6px' }}>
        {count}{stat.suffix}
      </div>
      <div style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '12px', color: 'var(--text-faint)' }}>
        {t(stat.subKey)}
      </div>
    </div>
  )
}

/* ── Order row ── */
function OrderRow({ order, onConfirm }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const [loaded, setLoaded] = useState(false)

  const statusConfig = {
    pending:   { labelKey: 'dash.status.pending',   bg: 'rgba(232,169,74,0.12)', color: '#E8A94A', border: 'rgba(232,169,74,0.2)' },
    active:    { labelKey: 'dash.status.active',    bg: 'rgba(212,105,42,0.12)', color: '#D4692A', border: 'rgba(212,105,42,0.2)' },
    delivered: { labelKey: 'dash.status.delivered', bg: 'rgba(76,175,122,0.12)', color: '#4CAF7A', border: 'rgba(76,175,122,0.2)' },
  }

  const cfg = statusConfig[order.status]

  return (
    <div style={{ background: order.flash ? 'rgba(76,175,122,0.15)' : 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px', transition: 'background 300ms ease' }}>
      <img src={order.img} alt={order.name} loading="lazy" onLoad={() => setLoaded(true)}
        style={{ width: '52px', height: '52px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', flexShrink: 0, opacity: loaded ? 1 : 0, transition: 'opacity 300ms ease' }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '2px' }}>{order.name}</div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>{order.ref}</div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '14px', color: 'var(--accent-secondary)' }}>{order.amount}</div>
      </div>

      {order.status === 'pending' ? (
        <button
          onClick={onConfirm}
          style={{ background: 'var(--success)', color: 'white', fontFamily: bodyFont, fontWeight: 600, fontSize: '12px', borderRadius: 'var(--radius-full)', padding: '8px 14px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0, whiteSpace: 'nowrap', transition: 'all 200ms ease' }}
        >
          <Check size={12} />
          {t('dash.confirm')}
        </button>
      ) : (
        <span style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, borderRadius: 'var(--radius-full)', padding: '5px 10px', fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', letterSpacing: '0.03em', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {t(cfg.labelKey)}
        </span>
      )}
    </div>
  )
}

/* ── Mini product card ── */
function MiniProductCard({ product }) {
  const [loaded, setLoaded] = useState(false)
  const [hov, setHov] = useState(false)

  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ width: '140px', flexShrink: 0, background: hov ? 'var(--bg-card-hover)' : 'var(--bg-card)', border: `1px solid ${hov ? 'var(--border-default)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-lg)', overflow: 'hidden', cursor: 'pointer', transform: hov ? 'translateY(-2px)' : 'none', transition: 'all 200ms ease' }}
    >
      <img src={product.img} alt={product.name} loading="lazy" onLoad={() => setLoaded(true)}
        style={{ width: '100%', height: '100px', objectFit: 'cover', opacity: loaded ? 1 : 0, transition: 'opacity 300ms ease' }}
      />
      <div style={{ padding: '10px' }}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '13px', color: 'var(--accent-secondary)' }}>{product.price}</div>
      </div>
    </div>
  )
}
