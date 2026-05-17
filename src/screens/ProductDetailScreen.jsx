import { useState } from 'react'
import { ChevronLeft, Share2, Heart, CheckCircle, Minus, Plus, Star, ShoppingCart, Check } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { useCart } from '../contexts/CartContext'

const LANGS = ['FR', 'AR', 'EN']

const DESC = {
  FR: `Un miel rare et pur, récolté à la main dans les ruches sauvages des hauteurs de l'Atlas. Saveur florale intense, légèrement boisée, idéale pour les thés et les pâtisseries traditionnelles.`,
  AR: `عسل نادر وصافٍ، يُجمع يدويًا من خلايا النحل البرية في مرتفعات الأطلس. طعمه زهري مكثف مع لمسة خشبية خفيفة، مثالي للشاي والحلويات التقليدية.`,
  EN: `A rare and pure honey, hand-harvested from wild hives in the heights of the Atlas mountains. Intense floral flavor with a slightly woody note, ideal for teas and traditional pastries.`,
}

const REVIEWS = [
  {
    id: 1,
    name: 'Fatima Zahra',
    date: '12 jan 2024',
    stars: 5,
    text: 'Produit exceptionnel ! Goût authentique, on sent vraiment le terroir marocain. Livraison rapide et emballage soigné.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
  },
  {
    id: 2,
    name: 'Mohammed A.',
    date: '8 jan 2024',
    stars: 4,
    text: 'Excellent miel, très pur. Je recommande vivement. Légèrement plus épais que prévu mais c\'est signe de qualité.',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
  },
]

const FALLBACK = {
  id: 0,
  name: 'Miel de Thym Pur',
  image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&q=80',
  coop: 'Coopérative Aït Benhaddou',
  region: 'Souss · Haut Atlas',
  price: 150,
  oldPrice: 180,
  badge: 'bio',
  category: 'Miel',
}

export default function ProductDetailScreen({ product, onBack }) {
  const { t, lang } = useLang()
  const { addToCart } = useCart()
  const p = product || FALLBACK
  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"
  const [descLang, setDescLang] = useState('FR')
  const [qty, setQty] = useState(1)
  const [fav, setFav] = useState(false)
  const [favAnim, setFavAnim] = useState(false)
  const [imgLoaded, setImgLoaded] = useState(false)
  const [avatarLoaded, setAvatarLoaded] = useState(false)
  const [cartAdded, setCartAdded] = useState(false)

  const toggleFav = () => {
    setFavAnim(true)
    setTimeout(() => setFavAnim(false), 300)
    setFav(prev => !prev)
  }

  const handleAddCart = () => {
    addToCart(p, qty)
    setCartAdded(true)
    setTimeout(() => setCartAdded(false), 1800)
  }

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: '100px' }}>

      {/* ── Hero image ── */}
      <div style={{
        position: 'relative',
        height: 'min(55vw, 280px)',
        minHeight: '220px',
      }}>
        <img
          src={p.image}
          alt={p.name}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            opacity: imgLoaded ? 1 : 0, transition: 'opacity 350ms ease',
          }}
        />

        {/* Bottom gradient */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to top, #0F0D0A 0%, transparent 50%)',
        }} />

        {/* Back button */}
        <button
          onClick={onBack}
          style={{
            position: 'absolute', top: '52px', left: '20px',
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(10px)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', transition: 'background 200ms ease',
          }}
        >
          <ChevronLeft size={20} color="white" />
        </button>

        {/* Share */}
        <button
          style={{
            position: 'absolute', top: '52px', right: '20px',
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(10px)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Share2 size={18} color="white" />
        </button>

        {/* Heart */}
        <button
          onClick={toggleFav}
          style={{
            position: 'absolute', top: '100px', right: '20px',
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(10px)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            transform: favAnim ? 'scale(1.3)' : 'scale(1)',
            transition: 'transform 150ms ease',
          }}
        >
          <Heart size={18} fill={fav ? '#E05555' : 'none'} color={fav ? '#E05555' : 'white'} />
        </button>
      </div>

      {/* ── Content ── */}
      <div style={{ padding: '0 24px' }}>

        {/* Cooperative row */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '12px',
          marginTop: '-8px', position: 'relative', zIndex: 10,
          marginBottom: '20px',
        }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <img
              src="https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=100&q=80"
              alt="Coopérative"
              loading="lazy"
              onLoad={() => setAvatarLoaded(true)}
              style={{
                width: '44px', height: '44px', borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid var(--accent-secondary)',
                opacity: avatarLoaded ? 1 : 0,
                transition: 'opacity 300ms ease',
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600, fontSize: '14px',
                color: 'var(--text-primary)',
              }}>{p.coop}</span>
              <CheckCircle size={14} color="var(--accent-secondary)" fill="var(--accent-secondary-muted)" />
            </div>
            <div style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 400, fontSize: '12px',
              color: 'var(--text-muted)',
            }}>📍 {p.region}</div>
          </div>
          <button className="btn-ghost" style={{ fontSize: '13px', flexShrink: 0 }}>
            {t('product.viewShop')}
          </button>
        </div>

        {/* Product title */}
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 600, fontSize: '26px',
          color: 'var(--text-primary)', lineHeight: 1.25,
          marginBottom: '12px',
        }}>{p.name}</h1>

        {/* Badges row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <span className="badge badge-bio">Bio</span>
          <span className="badge badge-region">Haute Atlas</span>
          <span className="badge badge-region">Récolte 2024</span>
        </div>

        {/* AI badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '6px',
          background: 'var(--accent-secondary-muted)',
          border: '1px solid rgba(232,169,74,0.2)',
          borderRadius: 'var(--radius-full)',
          padding: '4px 12px', marginBottom: '20px',
        }}>
          <span style={{
            fontFamily: bodyFont,
            fontWeight: 500, fontSize: '11px',
            color: 'var(--accent-secondary)', letterSpacing: '0.02em',
          }}>{t('product.aiDesc')}</span>
        </div>

        {/* Description language toggle */}
        <div style={{
          display: 'flex', gap: '8px', marginBottom: '16px',
        }}>
          {LANGS.map(l => (
            <button
              key={l}
              onClick={() => setDescLang(l)}
              style={{
                background: descLang === l ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                border: `1px solid ${descLang === l ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-full)',
                padding: '6px 16px',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 500, fontSize: '13px',
                color: descLang === l ? 'white' : 'var(--text-muted)',
                cursor: 'pointer', transition: 'all 200ms ease',
              }}
            >{l}</button>
          ))}
        </div>

        {/* Description */}
        <p
          dir={descLang === 'AR' ? 'rtl' : 'ltr'}
          style={{
            fontFamily: descLang === 'AR' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif",
            fontWeight: 400, fontSize: '14px',
            color: 'var(--text-secondary)', lineHeight: 1.7,
            marginBottom: '24px',
            textAlign: descLang === 'AR' ? 'right' : 'left',
            transition: 'all 200ms ease',
          }}
        >{DESC[descLang]}</p>

        {/* Price section */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '6px',
          }}>
            <span style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700, fontSize: '24px',
              color: 'var(--text-primary)',
            }}>{p.price} DH</span>
            {p.oldPrice && <span style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 400, fontSize: '16px',
              color: 'var(--text-faint)', textDecoration: 'line-through',
            }}>{p.oldPrice} DH</span>}
            <span style={{
              background: 'var(--success-muted)',
              color: 'var(--success)',
              border: '1px solid rgba(76,175,122,0.2)',
              borderRadius: 'var(--radius-full)',
              padding: '2px 8px',
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600, fontSize: '11px',
            }}>–17%</span>
          </div>
          <div style={{
            fontFamily: bodyFont,
            fontWeight: 400, fontSize: '12px',
            color: 'var(--text-muted)',
          }}>{t('product.pricing')}</div>
        </div>

        {/* Quantity selector */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: '24px', marginBottom: '16px',
        }}>
          <button
            onClick={() => setQty(q => Math.max(1, q - 1))}
            style={{
              width: '40px', height: '40px', borderRadius: '50%',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'all 200ms ease',
            }}
          >
            <Minus size={16} color="var(--text-secondary)" />
          </button>
          <span style={{
            fontFamily: "'Playfair Display', serif",
            fontWeight: 600, fontSize: '20px',
            color: 'var(--text-primary)', minWidth: '32px', textAlign: 'center',
          }}>{qty}</span>
          <button
            onClick={() => setQty(q => q + 1)}
            style={{
              width: '40px', height: '40px', borderRadius: '50%',
              background: 'var(--accent-primary)',
              border: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'all 200ms ease',
              boxShadow: '0 4px 12px rgba(212,105,42,0.3)',
            }}
          >
            <Plus size={16} color="white" />
          </button>
        </div>

        {/* Stock indicator */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{
            height: '4px', borderRadius: 'var(--radius-full)',
            background: 'var(--bg-elevated)',
            marginBottom: '8px', overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', width: '70%',
              background: 'var(--accent-secondary)',
              borderRadius: 'var(--radius-full)',
              transition: 'width 600ms ease',
            }} />
          </div>
          <div style={{
            fontFamily: bodyFont,
            fontWeight: 400, fontSize: '12px',
            color: 'var(--text-muted)',
          }}>{t('product.stock')}</div>
        </div>

        {/* Reviews */}
        <div style={{ marginBottom: '28px' }}>
          <h2 style={{
            fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif",
            fontWeight: 500, fontSize: '18px',
            color: 'var(--text-primary)', marginBottom: '14px',
          }}>{t('product.reviews')}</h2>

          <div style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '16px',
          }}>
            <span style={{
              fontFamily: "'Playfair Display', serif",
              fontWeight: 700, fontSize: '28px',
              color: 'var(--accent-secondary)',
            }}>4.8</span>
            <div>
              <div style={{ display: 'flex', gap: '2px', marginBottom: '4px' }}>
                {[1,2,3,4,5].map(s => (
                  <Star key={s} size={16} fill="var(--accent-secondary)" color="var(--accent-secondary)" />
                ))}
              </div>
              <span style={{
                fontFamily: bodyFont,
                fontWeight: 400, fontSize: '13px',
                color: 'var(--text-muted)',
              }}>{t('product.reviewCount')}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {REVIEWS.map(r => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>
        </div>
      </div>

      {/* ── Fixed bottom CTA ── */}
      <div style={{
        position: 'fixed',
        bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: '430px',
        padding: '16px 24px',
        paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
        background: 'var(--bg-deep)',
        borderTop: '1px solid var(--border-subtle)',
        display: 'flex', gap: '12px',
        zIndex: 100,
      }}>
        <button
          onClick={handleAddCart}
          style={{ flex: 1, padding: '14px 20px', fontSize: '14px', fontFamily: bodyFont, background: cartAdded ? 'var(--success)' : 'transparent', color: cartAdded ? 'white' : 'var(--text-primary)', border: `1.5px solid ${cartAdded ? 'var(--success)' : 'var(--border-strong)'}`, borderRadius: 'var(--radius-full)', cursor: 'pointer', transition: 'all 250ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontWeight: 600 }}
        >
          {cartAdded ? <><Check size={15} />{lang === 'ar' ? 'أُضيف!' : 'Ajouté !'}</> : <><ShoppingCart size={15} />{t('product.addCart')}</>}
        </button>
        <button
          onClick={() => { addToCart(p, qty) }}
          className="btn-primary"
          style={{ flex: 1, padding: '14px 20px', fontSize: '14px', boxShadow: 'var(--shadow-accent)', fontFamily: bodyFont }}
        >
          {t('product.buy')}
        </button>
      </div>
    </div>
  )
}

function ReviewCard({ review }) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-lg)',
      padding: '14px',
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '8px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src={review.avatar}
            alt={review.name}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            style={{
              width: '36px', height: '36px', borderRadius: '50%',
              objectFit: 'cover',
              opacity: loaded ? 1 : 0,
              transition: 'opacity 300ms ease',
            }}
          />
          <span style={{
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600, fontSize: '13px',
            color: 'var(--text-primary)',
          }}>{review.name}</span>
        </div>
        <span style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 400, fontSize: '11px',
          color: 'var(--text-faint)',
        }}>{review.date}</span>
      </div>
      <div style={{ display: 'flex', gap: '2px', marginBottom: '8px' }}>
        {[1,2,3,4,5].map(s => (
          <Star
            key={s}
            size={11}
            fill={s <= review.stars ? 'var(--accent-secondary)' : 'none'}
            color="var(--accent-secondary)"
          />
        ))}
      </div>
      <p style={{
        fontFamily: "'Inter', sans-serif",
        fontWeight: 400, fontSize: '13px',
        color: 'var(--text-secondary)', lineHeight: 1.6,
      }}>{review.text}</p>
    </div>
  )
}
