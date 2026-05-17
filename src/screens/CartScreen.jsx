import { useState } from 'react'
import { ChevronLeft, Minus, Plus, Trash2, ShoppingCart, Check } from 'lucide-react'
import { useLang } from '../contexts/LangContext'
import { useCart } from '../contexts/CartContext'

export default function CartScreen({ onBack }) {
  const { lang } = useLang()
  const { cart, updateQty, removeFromCart, total, clearCart } = useCart()
  const bodyFont = lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Inter', sans-serif"
  const [ordered, setOrdered] = useState(false)

  const handleOrder = () => { clearCart(); setOrdered(true) }

  if (ordered) return <OrderConfirm lang={lang} bodyFont={bodyFont} onBack={onBack} />

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: cart.length > 0 ? '110px' : '40px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '52px 24px 20px' }}>
        <button onClick={onBack} style={iconBtn}>
          <ChevronLeft size={20} color="var(--text-secondary)" />
        </button>
        <h1 style={{ fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'var(--text-primary)', flex: 1 }}>
          {lang === 'ar' ? 'سلة التسوق' : 'Mon panier'}
        </h1>
        {cart.length > 0 && (
          <button onClick={clearCart} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-faint)' }}>
            {lang === 'ar' ? 'مسح الكل' : 'Vider'}
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        /* Empty state */
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', gap: '18px' }}>
          <div style={{ width: '88px', height: '88px', borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '40px' }}>🛒</div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif", fontWeight: 600, fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>
              {lang === 'ar' ? 'سلتك فارغة' : 'Panier vide'}
            </p>
            <p style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              {lang === 'ar' ? 'أضف منتجات من السوق لتبدأ' : 'Ajoutez des produits depuis le marché'}
            </p>
          </div>
          <button onClick={onBack} style={{ padding: '13px 32px', background: 'linear-gradient(135deg, #D4692A, #C05A22)', border: 'none', borderRadius: 'var(--radius-full)', fontFamily: bodyFont, fontWeight: 600, fontSize: '14px', color: 'white', cursor: 'pointer', boxShadow: 'var(--shadow-accent)' }}>
            {lang === 'ar' ? 'تصفح السوق' : 'Explorer le marché'}
          </button>
        </div>
      ) : (
        <div style={{ padding: '0 24px' }}>

          {/* Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
            {cart.map(item => (
              <CartItem key={item.id} item={item} lang={lang} bodyFont={bodyFont}
                onQty={q => updateQty(item.id, q)}
                onRemove={() => removeFromCart(item.id)}
              />
            ))}
          </div>

          {/* Free delivery banner */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', background: total >= 300 ? 'rgba(76,175,122,0.08)' : 'rgba(232,169,74,0.06)', border: `1px solid ${total >= 300 ? 'rgba(76,175,122,0.2)' : 'rgba(232,169,74,0.15)'}`, borderRadius: 'var(--radius-lg)', marginBottom: '16px' }}>
            <span style={{ fontSize: '18px' }}>🚚</span>
            <span style={{ fontFamily: bodyFont, fontSize: '12px', color: total >= 300 ? 'var(--success)' : 'var(--accent-secondary)', lineHeight: 1.5 }}>
              {total >= 300
                ? (lang === 'ar' ? '✓ توصيل مجاني مفعّل' : '✓ Livraison gratuite activée')
                : (lang === 'ar' ? `أضف ${300 - total} DH للحصول على توصيل مجاني` : `Ajoutez ${300 - total} DH pour la livraison gratuite`)
              }
            </span>
          </div>

          {/* Summary */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xl)', padding: '20px', marginBottom: '16px' }}>
            <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '11px', color: 'var(--text-muted)', textTransform: lang === 'ar' ? 'none' : 'uppercase', letterSpacing: lang === 'ar' ? 0 : '0.06em', marginBottom: '14px' }}>
              {lang === 'ar' ? 'ملخص الطلب' : 'Récapitulatif'}
            </div>
            {cart.map(item => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-secondary)' }}>{item.name} × {item.qty}</span>
                <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{item.price * item.qty} DH</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-secondary)' }}>
                {lang === 'ar' ? 'التوصيل' : 'Livraison'}
              </span>
              <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '13px', color: total >= 300 ? 'var(--success)' : 'var(--text-primary)' }}>
                {total >= 300 ? (lang === 'ar' ? 'مجاني' : 'Gratuit') : '30 DH'}
              </span>
            </div>
            <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '12px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontFamily: bodyFont, fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>Total</span>
              <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '26px', color: 'var(--accent-secondary)' }}>
                {total >= 300 ? total : total + 30} DH
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Fixed checkout CTA */}
      {cart.length > 0 && (
        <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: '430px', padding: '16px 24px', paddingBottom: 'calc(16px + env(safe-area-inset-bottom))', background: 'var(--bg-deep)', borderTop: '1px solid var(--border-subtle)', zIndex: 100 }}>
          <button onClick={handleOrder} style={{ width: '100%', padding: '18px', background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)', border: 'none', borderRadius: 'var(--radius-full)', fontFamily: bodyFont, fontWeight: 700, fontSize: '16px', color: 'white', cursor: 'pointer', boxShadow: 'var(--shadow-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <ShoppingCart size={20} />
            {lang === 'ar' ? `تأكيد الطلب — ${total >= 300 ? total : total + 30} DH` : `Commander — ${total >= 300 ? total : total + 30} DH`}
          </button>
        </div>
      )}
    </div>
  )
}

function CartItem({ item, lang, bodyFont, onQty, onRemove }) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div style={{ display: 'flex', gap: '12px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '12px', alignItems: 'center' }}>
      <img src={item.image} alt={item.name} loading="lazy" onLoad={() => setLoaded(true)}
        style={{ width: '68px', height: '68px', borderRadius: 'var(--radius-md)', objectFit: 'cover', flexShrink: 0, opacity: loaded ? 1 : 0, transition: 'opacity 300ms ease', background: 'var(--bg-elevated)' }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: '10px', color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>{item.coop}</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button onClick={() => onQty(item.qty - 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <Minus size={12} color="var(--text-secondary)" />
            </button>
            <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)', minWidth: '18px', textAlign: 'center' }}>{item.qty}</span>
            <button onClick={() => onQty(item.qty + 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--accent-primary)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <Plus size={12} color="white" />
            </button>
          </div>
          <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '15px', color: 'var(--accent-secondary)' }}>{item.price * item.qty} DH</span>
        </div>
      </div>
      <button onClick={onRemove} style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(224,85,85,0.08)', border: '1px solid rgba(224,85,85,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
        <Trash2 size={14} color="#E05555" />
      </button>
    </div>
  )
}

function OrderConfirm({ lang, bodyFont, onBack }) {
  const ref = 'TZ-' + Math.random().toString(36).slice(2, 8).toUpperCase()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px', gap: '20px', minHeight: '100%' }}>
      <div style={{ width: '88px', height: '88px', borderRadius: '50%', background: 'var(--success-muted)', border: '2px solid var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeInUp 400ms ease' }}>
        <Check size={44} color="var(--success)" strokeWidth={2.5} />
      </div>
      <h2 style={{ fontFamily: lang === 'ar' ? "'Noto Sans Arabic', sans-serif" : "'Playfair Display', serif", fontWeight: 700, fontSize: '26px', color: 'var(--text-primary)', textAlign: 'center' }}>
        {lang === 'ar' ? 'تم تأكيد طلبك!' : 'Commande confirmée !'}
      </h2>
      <p style={{ fontFamily: bodyFont, fontSize: '14px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.7, maxWidth: '280px' }}>
        {lang === 'ar'
          ? 'سيتصل بك ممثل التعاونية خلال 24 ساعة لتأكيد التوصيل.'
          : 'Un représentant de la coopérative vous contactera sous 24h pour confirmer la livraison.'}
      </p>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: '16px 32px', textAlign: 'center' }}>
        <div style={{ fontFamily: bodyFont, fontSize: '10px', color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
          {lang === 'ar' ? 'رقم الطلب' : 'Référence commande'}
        </div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '22px', color: 'var(--accent-secondary)' }}>{ref}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '300px' }}>
        {[
          { emoji: '📞', fr: 'Appel de confirmation sous 24h', ar: 'مكالمة تأكيد خلال 24 ساعة' },
          { emoji: '📦', fr: 'Préparation & emballage artisanal', ar: 'تحضير وتغليف يدوي' },
          { emoji: '🚚', fr: 'Livraison à votre domicile', ar: 'التوصيل إلى منزلك' },
        ].map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)' }}>
            <span style={{ fontSize: '18px' }}>{s.emoji}</span>
            <span style={{ fontFamily: bodyFont, fontSize: '13px', color: 'var(--text-secondary)' }}>{lang === 'ar' ? s.ar : s.fr}</span>
          </div>
        ))}
      </div>
      <button onClick={onBack} style={{ padding: '14px 36px', background: 'linear-gradient(135deg, #D4692A, #C05A22)', border: 'none', borderRadius: 'var(--radius-full)', fontFamily: bodyFont, fontWeight: 600, fontSize: '15px', color: 'white', cursor: 'pointer', boxShadow: 'var(--shadow-accent)', marginTop: '8px' }}>
        {lang === 'ar' ? 'العودة إلى السوق' : 'Retour au marché'}
      </button>
    </div>
  )
}

const iconBtn = {
  width: '40px', height: '40px', borderRadius: '50%',
  background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', flexShrink: 0,
}
