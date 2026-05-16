import { useState } from 'react'
import { Heart, CheckCircle } from 'lucide-react'
import { useLang } from '../contexts/LangContext'

const ZELLIGE = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><g fill="none" stroke="white" stroke-width="0.8"><polygon points="40,4 48,18 63,13 57,28 74,36 57,44 63,59 48,54 40,68 32,54 17,59 23,44 6,36 23,28 17,13 32,18"/><polygon points="40,20 46,30 57,26 53,37 63,42 53,47 57,58 46,54 40,62 34,54 23,58 27,47 17,42 27,37 23,26 34,30"/></g></svg>`)}")`

const CATEGORY_KEYS = [
  { icon: '🍯', key: 'Miel' },
  { icon: '🫒', key: 'Argan' },
  { icon: '🌿', key: 'Herbes' },
  { icon: '🧺', key: 'Artisanat' },
  { icon: '🌾', key: 'Céréales' },
  { icon: '🥜', key: 'Amlou' },
]

const PRODUCTS = [
  {
    id: 1,
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&q=80',
    coop: 'COOPÉRATIVE AMAL',
    name: 'Miel de Thym Pur',
    region: 'Haut Atlas',
    price: 150,
    oldPrice: null,
  },
  {
    id: 2,
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400&q=80',
    coop: 'COOPÉRATIVE TILILA',
    name: "Huile d'Argan Vierge",
    region: 'Souss',
    price: 220,
    oldPrice: null,
    badge: 'bio',
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=80',
    coop: 'COOPÉRATIVE IZRI',
    name: 'Couscous Artisanal',
    region: 'Moyen Atlas',
    price: 80,
    oldPrice: 95,
  },
]

export default function HomeScreen({ onProductClick, onSwitchMode }) {
  const { t, lang } = useLang()
  const [activecat, setActivecat] = useState(0)
  const [favs, setFavs] = useState({})

  const toggleFav = (id, e) => {
    e.stopPropagation()
    setFavs(p => ({ ...p, [id]: !p[id] }))
  }

  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: '24px' }}>

      {/* ── Hero ── */}
      <div style={{ position: 'relative', height: '60vh', minHeight: '360px', overflow: 'hidden' }}>
        <LazyImg
          src="https://images.unsplash.com/photo-1539020140153-e479b8dbbab9?w=800&q=80"
          alt="Souk marocain"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
        />

        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to bottom, rgba(15,13,10,0.3) 0%, rgba(15,13,10,0.65) 50%, #0F0D0A 100%)',
        }} />

        {/* Zellige pattern */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: ZELLIGE,
          backgroundSize: '80px 80px',
          opacity: 0.05,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
        }} />

        {/* Top bar */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '52px 24px 0',
        }}>
          <span style={{
            fontFamily: "'Playfair Display', serif",
            fontWeight: 700, fontSize: '24px',
            color: 'var(--accent-secondary)',
          }}>Tiziri</span>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: 'rgba(37,31,23,0.8)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-full)',
            padding: '6px 14px',
            backdropFilter: 'blur(8px)',
          }}>
            <span style={{ fontSize: '13px' }}>📍</span>
            <span style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 500, fontSize: '12px',
              color: 'var(--text-muted)',
            }}>Maroc</span>
          </div>
        </div>

        {/* Hero content */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '0 24px 32px',
        }}>
          <div style={{
            fontFamily: bodyFont,
            fontWeight: 500, fontSize: '11px',
            letterSpacing: lang === 'ar' ? 0 : '0.1em',
            textTransform: lang === 'ar' ? 'none' : 'uppercase',
            color: 'var(--accent-secondary)',
            marginBottom: '12px',
          }}>{t('home.hero.tag')}</div>

          <h1 style={{
            fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif",
            fontWeight: 600, fontSize: '30px',
            color: 'var(--text-primary)', lineHeight: 1.3,
            marginBottom: '8px',
          }}>
            {t('home.hero.title1')}<br />{t('home.hero.title2')}
          </h1>

          <p style={{
            fontFamily: bodyFont,
            fontWeight: 300, fontSize: '14px',
            color: 'var(--text-secondary)', lineHeight: 1.7,
            marginBottom: '22px',
          }}>{t('home.hero.subtitle')}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn-primary" onClick={onProductClick}>
              {t('home.hero.cta')}
            </button>
            <button className="btn-secondary" onClick={onSwitchMode}>
              {t('home.hero.coop')}
            </button>
          </div>
        </div>
      </div>

      {/* ── Categories ── */}
      <div style={{ padding: '28px 0 4px' }}>
        <h2 style={{
          fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif",
          fontWeight: 500, fontSize: '18px',
          color: 'var(--text-primary)',
          padding: '0 24px', marginBottom: '14px',
        }}>{t('home.categories')}</h2>

        <div className="scroll-x" style={{ paddingLeft: '24px', gap: '10px' }}>
          {CATEGORY_KEYS.map((cat, i) => (
            <button
              key={i}
              onClick={() => setActivecat(i)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                background: activecat === i ? 'var(--accent-primary)' : 'var(--bg-card)',
                border: `1px solid ${activecat === i ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-full)',
                padding: '10px 18px',
                cursor: 'pointer', transition: 'all 200ms ease',
                whiteSpace: 'nowrap', flexShrink: 0,
              }}
            >
              <span style={{ fontSize: '16px' }}>{cat.icon}</span>
              <span style={{
                fontFamily: bodyFont,
                fontWeight: 500, fontSize: '14px',
                color: activecat === i ? 'white' : 'var(--text-secondary)',
                transition: 'color 200ms ease',
              }}>{t(`cat.${cat.key}`)}</span>
            </button>
          ))}
          <div style={{ minWidth: '24px', flexShrink: 0 }} />
        </div>
      </div>

      {/* ── Featured products ── */}
      <div style={{ padding: '28px 0 0' }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '0 24px', marginBottom: '16px',
        }}>
          <h2 style={{
            fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif",
            fontWeight: 500, fontSize: '20px',
            color: 'var(--text-primary)',
          }}>{t('home.featured')}</h2>
          <button className="btn-ghost">{t('home.seeAll')}</button>
        </div>

        <div className="scroll-x" style={{ paddingLeft: '24px', gap: '14px' }}>
          {PRODUCTS.map(p => (
            <HomeProductCard
              key={p.id}
              product={p}
              isFav={!!favs[p.id]}
              onFav={(e) => toggleFav(p.id, e)}
              onClick={onProductClick}
            />
          ))}
          <div style={{ minWidth: '24px', flexShrink: 0 }} />
        </div>
      </div>

      {/* ── Cooperative spotlight ── */}
      <div style={{ padding: '28px 24px 0' }}>
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)',
          padding: '22px',
        }}>
          <div style={{
            fontFamily: bodyFont,
            fontWeight: 500, fontSize: '10px',
            letterSpacing: lang === 'ar' ? 0 : '0.08em',
            textTransform: lang === 'ar' ? 'none' : 'uppercase',
            color: 'var(--accent-secondary)', marginBottom: '10px',
          }}>{t('home.spotlight.tag')}</div>

          <h3 style={{
            fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif",
            fontWeight: 600, fontSize: '18px',
            color: 'var(--text-primary)', marginBottom: '8px',
          }}>Coopérative Aït Benhaddou</h3>

          <p style={{
            fontFamily: bodyFont,
            fontWeight: 400, fontSize: '13px',
            color: 'var(--text-secondary)', lineHeight: 1.7,
            marginBottom: '8px',
            display: '-webkit-box',
            WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}>
            {t('home.spotlight.desc')}
          </p>

          <div style={{
            fontFamily: bodyFont,
            fontWeight: 400, fontSize: '12px',
            color: 'var(--text-muted)', marginBottom: '16px',
          }}>{t('home.spotlight.info')}</div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn-ghost" style={{ fontSize: '13px' }}>
              {t('home.spotlight.discover')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Home product card ── */
function HomeProductCard({ product, isFav, onFav, onClick }) {
  const { t, lang } = useLang()
  const [loaded, setLoaded] = useState(false)
  const [hov, setHov] = useState(false)
  const [favAnim, setFavAnim] = useState(false)

  const handleFav = (e) => {
    setFavAnim(true)
    setTimeout(() => setFavAnim(false), 300)
    onFav(e)
  }

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: '200px', flexShrink: 0,
        background: hov ? 'var(--bg-card-hover)' : 'var(--bg-card)',
        border: `1px solid ${hov ? 'var(--border-default)' : 'var(--border-subtle)'}`,
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-card)',
        overflow: 'hidden', cursor: 'pointer',
        transform: hov ? 'translateY(-2px)' : 'none',
        transition: 'all 200ms ease',
      }}
    >
      {/* Image */}
      <div style={{ position: 'relative', height: '140px' }}>
        <LazyImg
          src={product.image}
          alt={product.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onLoad={() => setLoaded(true)}
        />
        {product.badge === 'bio' && (
          <div style={{ position: 'absolute', top: '10px', left: '10px' }}>
            <span className="badge badge-bio">Bio</span>
          </div>
        )}
        <button
          onClick={handleFav}
          style={{
            position: 'absolute', top: '10px', right: '10px',
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(8px)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            transform: favAnim ? 'scale(1.3)' : 'scale(1)',
            transition: 'transform 150ms ease',
          }}
        >
          <Heart size={14} fill={isFav ? '#E05555' : 'none'} color={isFav ? '#E05555' : 'white'} />
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: '14px' }}>
        <div style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 500, fontSize: '10px',
          letterSpacing: '0.05em', textTransform: 'uppercase',
          color: 'var(--text-muted)', marginBottom: '4px',
        }}>{product.coop}</div>

        <div style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 600, fontSize: '14px',
          color: 'var(--text-primary)', marginBottom: '6px',
        }}>{product.name}</div>

        <span className="badge badge-region" style={{ marginBottom: '10px', display: 'inline-flex' }}>
          {product.region}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          {product.oldPrice && (
            <span style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 400, fontSize: '13px',
              color: 'var(--text-faint)', textDecoration: 'line-through',
            }}>{product.oldPrice} DH</span>
          )}
          <span style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700, fontSize: '16px',
            color: 'var(--text-primary)',
          }}>{product.price} DH</span>
        </div>

        <button
          onClick={e => { e.stopPropagation() }}
          style={{
            width: '100%', height: '36px',
            background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)',
            color: 'var(--text-primary)',
            fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif",
            fontWeight: 600, fontSize: '13px',
            borderRadius: 'var(--radius-full)', border: 'none',
            cursor: 'pointer', transition: 'all 200ms ease',
          }}
        >{t('home.buy')}</button>
      </div>
    </div>
  )
}

/* ── Lazy image helper ── */
function LazyImg({ src, alt, style, onLoad }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      style={{ ...style, opacity: loaded ? 1 : 0, transition: 'opacity 350ms ease' }}
      onLoad={() => { setLoaded(true); onLoad?.() }}
    />
  )
}
