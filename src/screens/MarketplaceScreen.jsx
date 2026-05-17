import { useState, useMemo } from 'react'
import { Search, Mic, ShoppingCart, Heart, Users, TrendingUp, MapPin, Check } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { useCart } from '../contexts/CartContext'

// ── B2C products ─────────────────────────────────────────────────────────────
const ALL_PRODUCTS = [
  { id: 1, image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&q=80', coop: 'COOPÉRATIVE AMAL', name: 'Miel de Thym', region: 'Haut Atlas', price: 150, badge: 'new', category: 'Miel', stock: null },
  { id: 2, image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400&q=80', coop: 'COOPÉRATIVE TILILA', name: "Huile d'Argan", region: 'Souss', price: 220, badge: 'bio', category: 'Argan', stock: null },
  { id: 3, image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=80', coop: 'COOPÉRATIVE IZRI', name: 'Couscous Artisanal', region: 'Moyen Atlas', price: 80, badge: null, category: 'Céréales', stock: null },
  { id: 4, image: 'https://images.unsplash.com/photo-1540914124281-342587941389?w=400&q=80', coop: 'COOPÉRATIVE ATLAS', name: "Mélange d'Herbes", region: 'Rif', price: 60, badge: 'stock', stock: '3 restants', category: 'Herbes' },
  { id: 5, image: 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?w=400&q=80', coop: 'COOPÉRATIVE ZOUINA', name: 'Panier Tissé', region: 'Marrakech', price: 340, badge: null, category: 'Artisanat', stock: null },
  { id: 6, image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80', coop: 'COOPÉRATIVE AMLOU', name: 'Amlou Bio', region: 'Souss', price: 95, badge: 'bio', category: 'Céréales', stock: null },
]

// Internal filter keys — must match category values in ALL_PRODUCTS and gemini prompt
const FILTER_KEYS = ['all', 'Miel', 'Argan', 'Herbes', 'Céréales', 'Artisanat', 'Cosmétique', 'Textile', 'bio']

// ── B2B wholesale products ────────────────────────────────────────────────────
const B2B_PRODUCTS = [
  { id: 'b1', image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=80', name: 'Couscous Berbère Premium', coopCount: 3, pricePerKg: 28, moqKg: 50, maxKg: 600, region: 'Moyen Atlas', label: 'Certifié artisanal', availableKg: 480, category: 'Céréales' },
  { id: 'b2', image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&q=80', name: 'Miel de Thym en Gros', coopCount: 2, pricePerKg: 185, moqKg: 20, maxKg: 150, region: 'Haut Atlas', label: 'Bio certifié', availableKg: 120, category: 'Miel' },
  { id: 'b3', image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400&q=80', name: "Huile d'Argan Pure", coopCount: 4, pricePerKg: 380, moqKg: 10, maxKg: 80, region: 'Souss', label: 'Label terroir', availableKg: 65, category: 'Argan' },
]

// AI aggregation display data
const AGGREGATION = {
  product: 'Couscous Berbère Premium',
  demand: 400,
  coops: [
    { name: 'Coopérative IZRI', pct: 50, kg: 240 },
    { name: 'Coopérative ATLAS', pct: 30, kg: 144 },
    { name: 'Coopérative AMAL', pct: 20, kg: 96 },
  ],
}

// B2B product type keys (French, used as data keys)
const B2B_PRODUCT_TYPE_KEYS = ['Céréales', 'Miel', 'Argan', 'Herbes', 'Artisanat', 'Cosmétique', 'Textile']
// B2B region i18n keys
const B2B_REGION_KEYS = [
  { key: 'region.all', value: 'Tout le Maroc' },
  { key: 'region.moyenAtlas', value: 'Moyen Atlas' },
  { key: 'region.hautAtlas', value: 'Haut Atlas' },
  { key: 'region.souss', value: 'Souss' },
  { key: 'region.rif', value: 'Rif' },
  { key: 'region.marrakech', value: 'Marrakech' },
]

// ── Main component ────────────────────────────────────────────────────────────
export default function MarketplaceScreen({ onProductClick }) {
  const { t, lang } = useLang()
  const { addToCart, count: cartCount } = useCart()
  const [mode, setMode] = useState('b2c')
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [favs, setFavs] = useState({})

  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"

  const toggleFav = (id, e) => { e.stopPropagation(); setFavs(p => ({ ...p, [id]: !p[id] })) }

  const filtered = useMemo(() => ALL_PRODUCTS.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.coop.toLowerCase().includes(search.toLowerCase())
    const matchFilter = activeFilter === 'all'
      || p.category === activeFilter
      || (activeFilter === 'bio' && p.badge === 'bio')
    return matchSearch && matchFilter
  }), [search, activeFilter])

  const filterLabel = (key) => {
    if (key === 'all') return t('market.filter.all')
    if (key === 'bio') return t('market.filter.bio')
    return t(`cat.${key}`)
  }

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: '24px' }}>

      {/* ── Top bar ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '52px 24px 0' }}>
        <h1 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 600, fontSize: '24px', color: 'var(--text-primary)' }}>
          {t('market.title')}
        </h1>
        <div style={{ position: 'relative' }}>
          <ShoppingCart size={22} color="var(--text-secondary)" style={{ cursor: 'pointer' }} />
          {cartCount > 0 && (
            <div style={{ position: 'absolute', top: '-6px', right: '-6px', width: '16px', height: '16px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '9px', color: 'white' }}>{cartCount}</div>
          )}
        </div>
      </div>

      {/* ── B2C / B2B Toggle ── */}
      <div style={{ display: 'flex', gap: '10px', padding: '16px 24px 0' }}>
        <button
          onClick={() => setMode('b2c')}
          style={{
            flex: 1, padding: '16px 10px',
            background: mode === 'b2c' ? 'linear-gradient(135deg, #D4692A, #C05A22)' : 'var(--bg-card)',
            border: `1.5px solid ${mode === 'b2c' ? 'var(--accent-primary)' : 'var(--border-default)'}`,
            borderRadius: 'var(--radius-xl)', cursor: 'pointer',
            transition: 'all 220ms ease',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
            boxShadow: mode === 'b2c' ? 'var(--shadow-accent)' : 'none',
          }}
        >
          <span style={{ fontSize: '22px' }}>🛍️</span>
          <span style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '13px', color: mode === 'b2c' ? 'white' : 'var(--text-primary)' }}>{t('market.b2c.label')}</span>
          <span style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '10px', color: mode === 'b2c' ? 'rgba(255,255,255,0.75)' : 'var(--text-faint)', whiteSpace: 'nowrap' }}>{t('market.b2c.sub')}</span>
        </button>

        <button
          onClick={() => setMode('b2b')}
          style={{
            flex: 1, padding: '16px 10px',
            background: mode === 'b2b' ? 'linear-gradient(135deg, #8B4513, #5C2E0A)' : 'var(--bg-card)',
            border: `1.5px solid ${mode === 'b2b' ? 'var(--accent-secondary)' : 'var(--border-default)'}`,
            borderRadius: 'var(--radius-xl)', cursor: 'pointer',
            transition: 'all 220ms ease',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
            boxShadow: mode === 'b2b' ? '0 8px 24px rgba(139,69,19,0.35)' : 'none',
          }}
        >
          <span style={{ fontSize: '22px' }}>🏭</span>
          <span style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '13px', color: mode === 'b2b' ? 'var(--accent-secondary)' : 'var(--text-primary)' }}>{t('market.b2b.label')}</span>
          <span style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '10px', color: mode === 'b2b' ? 'rgba(232,169,74,0.75)' : 'var(--text-faint)', whiteSpace: 'nowrap' }}>{t('market.b2b.sub')}</span>
        </button>
      </div>

      {mode === 'b2c' ? (
        <>
          {/* B2C context */}
          <div style={{ margin: '14px 24px 0', padding: '10px 14px', background: 'rgba(212,105,42,0.06)', border: '1px solid rgba(212,105,42,0.12)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px' }}>🧺</span>
            <span style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {t('market.context')}
            </span>
          </div>

          {/* Search */}
          <div style={{ margin: '12px 24px', height: '48px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', gap: '10px', padding: '0 18px' }}>
            <Search size={18} color="var(--text-faint)" style={{ flexShrink: 0 }} />
            <input
              type="text" placeholder={t('market.search')}
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-primary)' }}
            />
            <Mic size={18} color="var(--accent-primary)" style={{ flexShrink: 0, cursor: 'pointer' }} />
          </div>

          {/* Filter chips */}
          <div className="scroll-x" style={{ padding: '0 24px', gap: '8px' }}>
            {FILTER_KEYS.map(f => (
              <button key={f} onClick={() => setActiveFilter(f)} style={{
                flexShrink: 0,
                background: activeFilter === f ? 'var(--accent-primary)' : 'var(--bg-card)',
                border: `1px solid ${activeFilter === f ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-full)', padding: '8px 16px',
                fontFamily: bodyFont, fontWeight: 500, fontSize: '13px',
                color: activeFilter === f ? 'white' : 'var(--text-secondary)',
                cursor: 'pointer', transition: 'all 200ms ease', whiteSpace: 'nowrap',
              }}>{filterLabel(f)}</button>
            ))}
          </div>

          <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'var(--text-muted)', padding: '12px 24px' }}>
            {filtered.length} {lang === 'ar' ? 'منتج' : `produit${filtered.length !== 1 ? 's' : ''}`}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', padding: '0 24px' }}>
            {filtered.map(p => (
              <GridProductCard key={p.id} product={p} isFav={!!favs[p.id]} onFav={e => toggleFav(p.id, e)} onClick={() => onProductClick(p)} onAddCart={() => addToCart(p)} />
            ))}
          </div>

          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '48px 24px', fontFamily: bodyFont, fontWeight: 400, fontSize: '14px', color: 'var(--text-faint)' }}>
              {lang === 'ar' ? `لا توجد منتجات لـ "${search}"` : `Aucun produit pour "${search}"`}
            </div>
          )}
        </>
      ) : (
        <B2BSection />
      )}
    </div>
  )
}

// ── B2B section ───────────────────────────────────────────────────────────────
function B2BSection() {
  const { t, lang } = useLang()
  const arabicFont = "'Noto Sans Arabic', sans-serif"
  const bodyFont = lang === 'ar' ? arabicFont : "'Inter', sans-serif"

  const [productType, setProductType] = useState('Céréales')
  const [volume, setVolume] = useState(200)
  const [region, setRegion] = useState('region.all')
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [deadline, setDeadline] = useState('')
  const [notes, setNotes] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [quoteRef] = useState('B2B-' + Math.random().toString(36).slice(2, 8).toUpperCase())

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <h2 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'var(--text-primary)' }}>
            {t('market.b2b.title')}
          </h2>
          <span className="badge badge-new">B2B</span>
        </div>
        <p style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          {t('market.b2b.desc')}
        </p>
      </div>

      {/* Bulk product cards */}
      <div style={{ padding: '20px 0 0' }}>
        <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '11px', color: 'var(--text-muted)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.05em', padding: '0 24px', marginBottom: '12px' }}>
          {t('market.b2b.groupOffers')}
        </div>
        <div className="scroll-x" style={{ paddingLeft: '24px', gap: '14px' }}>
          {B2B_PRODUCTS.map(p => <B2BProductCard key={p.id} product={p} />)}
          <div style={{ minWidth: '24px', flexShrink: 0 }} />
        </div>
      </div>

      {/* AI Aggregation visualization */}
      <div style={{ padding: '24px 24px 0' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-secondary-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={14} color="var(--accent-secondary)" />
            </div>
            <div>
              <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>
                {t('market.b2b.aiGroup')}
              </div>
              <div style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '11px', color: 'var(--text-faint)' }}>
                {AGGREGATION.product}
              </div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <span className="badge badge-bio">{t('market.b2b.active')}</span>
            </div>
          </div>

          <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            {lang === 'ar'
              ? `الطلب: ${AGGREGATION.demand} كغ · ${AGGREGATION.coops.length} تعاونيات مختارة`
              : `Demande : ${AGGREGATION.demand} kg · ${AGGREGATION.coops.length} coopératives sélectionnées`
            }
          </div>

          {AGGREGATION.coops.map(c => (
            <div key={c.name} style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '12px', color: 'var(--text-secondary)' }}>{c.name}</span>
                <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '12px', color: 'var(--accent-secondary)' }}>{c.kg} kg · {c.pct}%</span>
              </div>
              <div style={{ height: '6px', borderRadius: '3px', background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${c.pct}%`, background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))', borderRadius: '3px', transition: 'width 600ms ease' }} />
              </div>
            </div>
          ))}

          <div style={{ marginTop: '14px', fontFamily: bodyFont, fontWeight: 300, fontSize: '11px', color: 'var(--text-faint)', lineHeight: 1.6 }}>
            {t('market.b2b.aiNote')}
          </div>
        </div>
      </div>

      {/* Demand form */}
      <div style={{ padding: '24px 24px 0' }}>
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '22px' }}>
          <h3 style={{ fontFamily: lang === 'ar' ? arabicFont : "'Playfair Display', serif", fontWeight: 600, fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {t('market.b2b.submitTitle')}
          </h3>
          <p style={{ fontFamily: bodyFont, fontWeight: 300, fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
            {t('market.b2b.submitDesc')}
          </p>

          {/* Product type */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.04em' }}>
              {t('market.b2b.productType')}
            </div>
            <div className="scroll-x" style={{ gap: '8px' }}>
              {B2B_PRODUCT_TYPE_KEYS.map(key => (
                <button key={key} onClick={() => setProductType(key)} style={{
                  flexShrink: 0, padding: '7px 14px',
                  background: productType === key ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                  border: `1px solid ${productType === key ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                  borderRadius: 'var(--radius-full)',
                  fontFamily: bodyFont, fontWeight: 500, fontSize: '12px',
                  color: productType === key ? 'white' : 'var(--text-secondary)',
                  cursor: 'pointer', transition: 'all 200ms ease', whiteSpace: 'nowrap',
                }}>{t(`cat.${key}`)}</button>
              ))}
            </div>
          </div>

          {/* Volume slider */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '12px', color: 'var(--text-muted)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.04em' }}>{t('market.b2b.volume')}</span>
              <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: '16px', color: 'var(--accent-secondary)' }}>{volume} kg</span>
            </div>
            <input
              type="range" min={10} max={1000} step={10}
              value={volume} onChange={e => setVolume(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer', height: '4px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
              <span style={{ fontFamily: bodyFont, fontSize: '11px', color: 'var(--text-faint)' }}>10 kg</span>
              <span style={{ fontFamily: bodyFont, fontSize: '11px', color: 'var(--text-faint)' }}>1 000 kg</span>
            </div>
          </div>

          {/* Region */}
          <div style={{ marginBottom: '22px' }}>
            <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.04em' }}>
              {t('market.b2b.region')}
            </div>
            <div className="scroll-x" style={{ gap: '8px' }}>
              {B2B_REGION_KEYS.map(r => (
                <button key={r.key} onClick={() => setRegion(r.key)} style={{
                  flexShrink: 0, padding: '7px 14px',
                  background: region === r.key ? 'var(--bg-elevated)' : 'transparent',
                  border: `1px solid ${region === r.key ? 'var(--accent-secondary)' : 'var(--border-default)'}`,
                  borderRadius: 'var(--radius-full)',
                  fontFamily: bodyFont, fontWeight: 500, fontSize: '12px',
                  color: region === r.key ? 'var(--accent-secondary)' : 'var(--text-muted)',
                  cursor: 'pointer', transition: 'all 200ms ease', whiteSpace: 'nowrap',
                }}>{t(r.key)}</button>
              ))}
            </div>
          </div>

          {/* Contact fields */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{ fontFamily: bodyFont, fontWeight: 500, fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.04em' }}>
              {lang === 'ar' ? 'معلومات التواصل' : 'Vos coordonnées'}
            </div>
            <input
              value={contactName} onChange={e => setContactName(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم / الشركة' : 'Nom / Entreprise'}
              style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', fontFamily: bodyFont, fontSize: '14px', color: 'var(--text-primary)', outline: 'none', marginBottom: '8px', boxSizing: 'border-box' }}
            />
            <input
              value={contactPhone} onChange={e => setContactPhone(e.target.value)}
              placeholder={lang === 'ar' ? 'الهاتف / واتساب' : 'Téléphone / WhatsApp'}
              type="tel"
              style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', fontFamily: bodyFont, fontSize: '14px', color: 'var(--text-primary)', outline: 'none', marginBottom: '8px', boxSizing: 'border-box' }}
            />
            <input
              value={deadline} onChange={e => setDeadline(e.target.value)}
              placeholder={lang === 'ar' ? 'تاريخ التسليم المرغوب (اختياري)' : 'Date de livraison souhaitée (optionnel)'}
              type="date"
              style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', fontFamily: bodyFont, fontSize: '14px', color: deadline ? 'var(--text-primary)' : 'var(--text-faint)', outline: 'none', marginBottom: '8px', boxSizing: 'border-box' }}
            />
            <textarea
              value={notes} onChange={e => setNotes(e.target.value)}
              placeholder={lang === 'ar' ? 'ملاحظات إضافية (مواصفات، شهادات، شروط دفع…)' : 'Remarques (cahier des charges, certifications, conditions de paiement…)'}
              rows={3}
              style={{ width: '100%', padding: '11px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-primary)', outline: 'none', resize: 'none', boxSizing: 'border-box', lineHeight: 1.6 }}
            />
          </div>

          {submitted ? (
            <div style={{ background: 'var(--success-muted)', border: '1px solid rgba(76,175,122,0.3)', borderRadius: 'var(--radius-xl)', padding: '20px', textAlign: 'center' }}>
              <div style={{ fontSize: '32px', marginBottom: '10px' }}>✅</div>
              <div style={{ fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif", fontWeight: 600, fontSize: '17px', color: 'var(--success)', marginBottom: '8px' }}>
                {lang === 'ar' ? 'تم إرسال طلب عرض السعر!' : 'Demande de devis envoyée !'}
              </div>
              <div style={{ fontFamily: bodyFont, fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '12px' }}>
                {lang === 'ar'
                  ? 'سيتصل بك فريقنا خلال 48 ساعة بعرض سعر مفصّل من التعاونيات المحددة.'
                  : 'Notre équipe vous contactera sous 48h avec un devis détaillé des coopératives sélectionnées.'}
              </div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: '10px 16px', display: 'inline-block' }}>
                <div style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
                  {lang === 'ar' ? 'مرجع الطلب' : 'Référence devis'}
                </div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '18px', color: 'var(--accent-secondary)' }}>{quoteRef}</div>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setSubmitted(true)}
              disabled={!contactName || !contactPhone}
              style={{ width: '100%', padding: '15px', background: contactName && contactPhone ? 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)' : 'var(--bg-elevated)', color: contactName && contactPhone ? 'white' : 'var(--text-faint)', border: 'none', borderRadius: 'var(--radius-full)', fontFamily: bodyFont, fontWeight: 600, fontSize: '15px', cursor: contactName && contactPhone ? 'pointer' : 'not-allowed', boxShadow: contactName && contactPhone ? 'var(--shadow-accent)' : 'none', transition: 'all 200ms ease' }}
            >
              {lang === 'ar'
                ? `طلب عرض سعر — ${volume} كغ من ${t(`cat.${productType}`)}`
                : `Demander un devis — ${volume} kg de ${productType}`
              }
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── B2B product card ──────────────────────────────────────────────────────────
function B2BProductCard({ product }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const [loaded, setLoaded] = useState(false)
  const [hov, setHov] = useState(false)
  const pctAvail = Math.round((product.availableKg / product.maxKg) * 100)

  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ width: '220px', flexShrink: 0, background: hov ? 'var(--bg-card-hover)' : 'var(--bg-card)', border: `1px solid ${hov ? 'var(--border-default)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-lg)', overflow: 'hidden', transform: hov ? 'translateY(-2px)' : 'none', transition: 'all 200ms ease' }}
    >
      <div style={{ position: 'relative', height: '120px' }}>
        <img src={product.image} alt={product.name} loading="lazy" onLoad={() => setLoaded(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: loaded ? 1 : 0, transition: 'opacity 350ms ease' }} />
        <div style={{ position: 'absolute', top: '8px', left: '8px' }}>
          <span className="badge badge-new" style={{ fontSize: '9px', padding: '3px 7px' }}>{t('market.b2b.wholesale')}</span>
        </div>
      </div>
      <div style={{ padding: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
          <Users size={11} color="var(--text-faint)" />
          <span style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '10px', color: 'var(--text-faint)' }}>
            {lang === 'ar' ? `${product.coopCount} تعاونيات` : `${product.coopCount} coopératives`}
          </span>
        </div>
        <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.3 }}>{product.name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
          <MapPin size={10} color="var(--text-faint)" />
          <span style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)' }}>{product.region}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
          <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '16px', color: 'var(--accent-secondary)' }}>{product.pricePerKg} DH/kg</span>
          <span style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)' }}>
            {lang === 'ar' ? `الحد الأدنى ${product.moqKg} كغ` : `min ${product.moqKg} kg`}
          </span>
        </div>
        <div style={{ height: '3px', borderRadius: '2px', background: 'var(--bg-elevated)', marginBottom: '4px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${pctAvail}%`, background: 'var(--accent-secondary)', borderRadius: '2px' }} />
        </div>
        <div style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)', marginBottom: '10px' }}>
          {lang === 'ar' ? `${product.availableKg} كغ متاح` : `${product.availableKg} kg disponibles`}
        </div>
        <button style={{ width: '100%', height: '30px', background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)', color: 'white', border: 'none', borderRadius: 'var(--radius-full)', fontFamily: bodyFont, fontWeight: 600, fontSize: '11px', cursor: 'pointer' }}>
          {t('market.b2b.submitOffer')}
        </button>
      </div>
    </div>
  )
}

// ── B2C grid card ──────────────────────────────────────────────────────────
function GridProductCard({ product, isFav, onFav, onClick, onAddCart }) {
  const { t, lang } = useLang()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const [loaded, setLoaded] = useState(false)
  const [hov, setHov] = useState(false)
  const [favAnim, setFavAnim] = useState(false)
  const [added, setAdded] = useState(false)

  const handleFav = (e) => { setFavAnim(true); setTimeout(() => setFavAnim(false), 300); onFav(e) }
  const handleAddCart = (e) => {
    e.stopPropagation()
    onAddCart()
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  const badgeLabel = () => {
    if (!product.badge) return null
    if (product.badge === 'new') return lang === 'ar' ? 'جديد' : 'Nouveau'
    if (product.badge === 'bio') return 'Bio'
    if (product.badge === 'stock') return lang === 'ar' ? '3 متبقية' : '3 restants'
    return null
  }

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ background: hov ? 'var(--bg-card-hover)' : 'var(--bg-card)', border: `1px solid ${hov ? 'var(--border-default)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', overflow: 'hidden', cursor: 'pointer', transform: hov ? 'translateY(-2px)' : 'none', transition: 'all 200ms ease' }}
    >
      <div style={{ position: 'relative', height: '160px' }}>
        <img src={product.image} alt={product.name} loading="lazy" onLoad={() => setLoaded(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: loaded ? 1 : 0, transition: 'opacity 350ms ease' }} />
        {product.badge && (
          <div style={{ position: 'absolute', top: '8px', left: '8px' }}>
            <span className={`badge badge-${product.badge === 'new' ? 'new' : product.badge === 'bio' ? 'bio' : 'stock'}`}>{badgeLabel()}</span>
          </div>
        )}
        <button onClick={handleFav} style={{ position: 'absolute', top: '8px', right: '8px', width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transform: favAnim ? 'scale(1.35)' : 'scale(1)', transition: 'transform 150ms ease' }}>
          <Heart size={13} fill={isFav ? '#E05555' : 'none'} color={isFav ? '#E05555' : 'white'} />
        </button>
      </div>
      <div style={{ padding: '12px' }}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: '10px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-faint)', marginBottom: '2px' }}>{product.coop}</div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.3 }}>{product.name}</div>
        <div style={{ fontFamily: bodyFont, fontWeight: 400, fontSize: '11px', color: 'var(--text-faint)', marginBottom: '10px' }}>📍 {product.region}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>{product.price} DH</span>
          {product.stock && <span className="badge badge-stock" style={{ fontSize: '9px', padding: '3px 7px' }}>{product.stock}</span>}
        </div>
        <button onClick={handleAddCart} style={{ width: '100%', height: '34px', background: added ? 'var(--success)' : 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)', color: 'white', fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', borderRadius: 'var(--radius-full)', border: 'none', cursor: 'pointer', transition: 'all 250ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          {added ? <><Check size={13} />{lang === 'ar' ? 'تمت الإضافة' : 'Ajouté !'}</> : t('market.addCart')}
        </button>
      </div>
    </div>
  )
}
