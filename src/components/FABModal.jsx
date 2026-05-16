import { useState, useEffect } from 'react'
import { X, Camera, Mic } from 'lucide-react'

export default function FABModal({ onClose, onCapture }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true))
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const goCapture = () => {
    onClose()
    onCapture?.()
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'absolute', inset: 0,
        background: 'rgba(0,0,0,0.85)',
        backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        zIndex: 400,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: mounted ? 1 : 0, transition: 'opacity 200ms ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-xl)',
          padding: '32px 28px', width: '85vw', maxWidth: '360px',
          position: 'relative',
          transform: mounted ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
          transition: 'transform 250ms cubic-bezier(0.34,1.56,0.64,1)',
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: '16px', right: '16px',
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}
        >
          <X size={16} color="var(--text-muted)" />
        </button>

        <h2 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: '22px', color: 'var(--text-primary)', textAlign: 'center', marginBottom: '6px' }}>
          Ajouter un produit
        </h2>
        <p style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '14px', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '28px' }}>
          Photo + voix en Darija, l'IA fait le reste
        </p>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <OptionCard
            icon={<Camera size={32} color="var(--accent-primary)" />}
            label="Photo"
            desc="Prenez en photo votre produit"
            onClick={goCapture}
          />
          <OptionCard
            icon={<Mic size={32} color="var(--accent-secondary)" />}
            label="Voix"
            desc="Décrivez en Darija ou français"
            onClick={goCapture}
          />
        </div>

        <button
          onClick={goCapture}
          style={{
            width: '100%', padding: '14px',
            background: 'linear-gradient(135deg, #D4692A 0%, #C05A22 100%)',
            color: 'var(--text-primary)', border: 'none', borderRadius: 'var(--radius-full)',
            fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '15px',
            cursor: 'pointer', boxShadow: '0 4px 16px rgba(212,105,42,0.35)',
            transition: 'all 200ms ease',
          }}
        >
          Commencer
        </button>

        <p style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '12px', color: 'var(--text-faint)', textAlign: 'center', marginTop: '12px' }}>
          ou les deux à la fois
        </p>
      </div>
    </div>
  )
}

function OptionCard({ icon, label, desc, onClick }) {
  const [hov, setHov] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        flex: 1,
        background: hov ? 'var(--bg-card-hover)' : 'var(--bg-card)',
        border: `1px solid ${hov ? 'var(--border-default)' : 'var(--border-subtle)'}`,
        borderRadius: 'var(--radius-lg)', padding: '20px 16px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
        cursor: 'pointer', transition: 'all 200ms ease',
        transform: hov ? 'translateY(-2px)' : 'none',
      }}
    >
      {icon}
      <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{label}</span>
      <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 300, fontSize: '11px', color: 'var(--text-faint)', textAlign: 'center', lineHeight: 1.5 }}>{desc}</span>
    </div>
  )
}
