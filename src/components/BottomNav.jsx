import { Home, LayoutGrid, Camera, ShoppingCart, User } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { useCart } from '../contexts/CartContext'

const COOP_NAV = [
  { id: 'dashboard', Icon: Home,         labelKey: 'nav.home' },
  { id: 'fab',       Icon: null,         labelKey: null },
  { id: 'chat',      Icon: ShoppingCart, labelKey: 'nav.market' },
]

const CLIENT_NAV = [
  { id: 'home',    Icon: Home,         labelKey: 'nav.home' },
  { id: 'market',  Icon: LayoutGrid,   labelKey: 'nav.market' },
  { id: 'cart',    Icon: ShoppingCart, labelKey: 'nav.cart' },
  { id: 'profile', Icon: User,         labelKey: 'nav.profile' },
]

export default function BottomNav({ active, onNavigate, onFAB, mode }) {
  const { t, lang } = useLang()
  const { count } = useCart()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const NAV = mode === 'coop' ? COOP_NAV : CLIENT_NAV

  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: '72px',
      background: 'rgba(28,24,19,0.93)',
      backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      borderTop: '1px solid var(--border-subtle)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-around',
      paddingBottom: 'env(safe-area-inset-bottom)', zIndex: 200,
    }}>
      {NAV.map(({ id, Icon, labelKey }) => {

        // Camera FAB (coop only)
        if (id === 'fab') {
          return (
            <button key="fab" onClick={onFAB} style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'linear-gradient(135deg, #D4692A, #E8A94A)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-accent)', transform: 'translateY(-12px)', cursor: 'pointer', transition: 'transform 150ms ease, box-shadow 150ms ease', flexShrink: 0 }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-14px) scale(1.06)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(-12px) scale(1)' }}
            >
              <Camera size={28} color="white" />
            </button>
          )
        }

        const isActive = active === id
        const showBadge = id === 'cart' && count > 0

        return (
          <button key={id} onClick={() => onNavigate(id)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', background: 'none', border: 'none', cursor: 'pointer', padding: '8px 0', transition: 'opacity 150ms ease', position: 'relative' }}>
            <div style={{ position: 'relative' }}>
              <Icon size={22} color={isActive ? 'var(--accent-primary)' : 'var(--text-faint)'} strokeWidth={isActive ? 2 : 1.5} />
              {showBadge && (
                <div style={{ position: 'absolute', top: '-6px', right: '-8px', minWidth: '16px', height: '16px', borderRadius: '8px', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '9px', color: 'white', padding: '0 3px' }}>
                  {count > 99 ? '99+' : count}
                </div>
              )}
            </div>
            <span style={{ fontFamily: bodyFont, fontWeight: isActive ? 500 : 400, fontSize: '11px', color: isActive ? 'var(--accent-primary)' : 'var(--text-faint)', transition: 'color 150ms ease' }}>
              {t(labelKey)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
