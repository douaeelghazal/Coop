import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

const REGION_COLORS = {
  'Haut Atlas': '#6B9E6B',
  'Souss':      '#D4692A',
  'Rif':        '#5B8DEF',
  'Moyen Atlas':'#9B6B9B',
  'Marrakech':  '#E8A94A',
  'Draa':       '#C05A22',
}

export default function AdminScreen({ onLogout }) {
  const { token } = useAuth()
  const [stats, setStats]   = useState(null)
  const [users, setUsers]   = useState([])
  const [filter, setFilter] = useState('all')  // 'all' | 'coop' | 'client'
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState('')

  useEffect(() => {
    async function load() {
      try {
        const headers = { Authorization: `Bearer ${token}` }
        const [sRes, uRes] = await Promise.all([
          fetch('/api/auth/admin/stats', { headers }),
          fetch('/api/auth/admin/users', { headers }),
        ])
        if (!sRes.ok || !uRes.ok) throw new Error('Accès refusé.')
        const [s, u] = await Promise.all([sRes.json(), uRes.json()])
        setStats(s)
        setUsers(u.users)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token])

  const shown = users.filter(u => filter === 'all' || u.type === filter)

  if (loading) return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'var(--text-muted)', fontFamily: "'Inter', sans-serif", fontSize: '14px' }}>Chargement...</div>
    </div>
  )

  if (error) return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ color: 'var(--error)', fontFamily: "'Inter', sans-serif", fontSize: '14px', textAlign: 'center' }}>{error}</div>
    </div>
  )

  return (
    <div style={{ background: 'var(--bg-deep)', minHeight: '100%', paddingBottom: '40px' }}>

      {/* ── Header ── */}
      <div style={{
        padding: '52px 24px 20px',
        background: 'linear-gradient(to bottom, rgba(91,141,239,0.08) 0%, transparent 100%)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
      }}>
        <div>
          <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#5B8DEF', marginBottom: '6px' }}>
            ADMINISTRATION
          </div>
          <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '26px', color: 'var(--text-primary)' }}>
            SawtCoop Admin
          </div>
        </div>
        <button
          onClick={onLogout}
          style={{
            background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-full)', padding: '8px 16px',
            fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 600,
            color: 'var(--error)', cursor: 'pointer',
          }}
        >
          Déconnexion
        </button>
      </div>

      {/* ── Stats cards ── */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', padding: '0 24px 24px' }}>
          {[
            { label: 'Total utilisateurs', value: stats.total,       color: '#5B8DEF' },
            { label: 'Coopératives',        value: stats.coops,       color: '#D4692A' },
            { label: 'Clients',             value: stats.clients,     color: '#4CAF7A' },
            { label: 'Cette semaine',       value: stats.newThisWeek, color: '#E8A94A' },
          ].map(s => (
            <div key={s.label} style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)', padding: '18px 16px',
            }}>
              <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '28px', color: s.color, marginBottom: '4px' }}>{s.value}</div>
              <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: '12px', color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Region breakdown ── */}
      {stats && Object.keys(stats.byRegion).length > 0 && (
        <div style={{ margin: '0 24px 24px' }}>
          <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Coopératives par région
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {Object.entries(stats.byRegion).map(([region, count]) => (
              <div key={region} style={{
                background: 'var(--bg-surface)', border: `1px solid ${REGION_COLORS[region] || 'var(--border-subtle)'}33`,
                borderRadius: 'var(--radius-full)', padding: '6px 14px',
                display: 'flex', gap: '8px', alignItems: 'center',
              }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: REGION_COLORS[region] || '#999', flexShrink: 0, display: 'inline-block' }} />
                <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '13px', color: 'var(--text-secondary)' }}>{region}</span>
                <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '13px', color: REGION_COLORS[region] || 'var(--text-primary)' }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Filter tabs ── */}
      <div style={{ display: 'flex', margin: '0 24px 16px', borderRadius: 'var(--radius-full)', background: 'var(--bg-surface)', padding: '4px', gap: '4px' }}>
        {[['all', 'Tous'], ['coop', 'Coopératives'], ['client', 'Clients']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            style={{
              flex: 1, padding: '9px 4px', border: 'none', cursor: 'pointer',
              borderRadius: 'var(--radius-full)',
              background: filter === key ? '#5B8DEF' : 'transparent',
              color: filter === key ? '#fff' : 'var(--text-muted)',
              fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '12px',
              transition: 'all 200ms ease',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── User list ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '0 24px' }}>
        {shown.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontFamily: "'Inter', sans-serif", fontSize: '14px' }}>
            Aucun utilisateur trouvé.
          </div>
        )}
        {shown.map(u => (
          <UserCard key={u.id} user={u} />
        ))}
      </div>
    </div>
  )
}

function UserCard({ user }) {
  const [open, setOpen] = useState(false)
  const isCoop   = user.type === 'coop'
  const p        = user.profile
  const accent   = isCoop ? '#D4692A' : '#5B8DEF'
  const joinDate = new Date(user.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div
      onClick={() => setOpen(o => !o)}
      style={{
        background: 'var(--bg-surface)', border: `1px solid ${open ? accent + '44' : 'var(--border-subtle)'}`,
        borderRadius: 'var(--radius-lg)', padding: '16px',
        cursor: 'pointer', transition: 'border-color 200ms ease',
      }}
    >
      {/* Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Avatar */}
        <div style={{
          width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0,
          background: isCoop ? 'rgba(212,105,42,0.15)' : 'rgba(91,141,239,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '18px',
        }}>
          {isCoop ? '🌿' : '🛍️'}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isCoop ? (p?.cooperativeName || '—') : (p?.fullName || '—')}
          </div>
          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {user.email}
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{
            display: 'inline-block', padding: '3px 10px', borderRadius: 'var(--radius-full)',
            background: isCoop ? 'rgba(212,105,42,0.12)' : 'rgba(91,141,239,0.12)',
            color: accent,
            fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: '11px',
            textTransform: 'uppercase', letterSpacing: '0.05em',
          }}>
            {isCoop ? 'Coop' : 'Client'}
          </div>
          <div style={{ fontFamily: "'Inter', sans-serif", fontSize: '11px', color: 'var(--text-faint)', marginTop: '4px' }}>
            {joinDate}
          </div>
        </div>
      </div>

      {/* Expanded detail */}
      {open && p && (
        <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {isCoop ? (
            <>
              <Detail label="Responsable" value={p.representativeName} />
              <Detail label="Région"      value={p.region}             accent={REGION_COLORS[p.region]} />
              <Detail label="Téléphone"   value={p.phone || '—'} />
            </>
          ) : (
            <>
              <Detail label="Ville"     value={p.city || '—'} />
              <Detail label="Téléphone" value={p.phone || '—'} />
            </>
          )}
          <Detail label="Inscrit le" value={new Date(user.createdAt).toLocaleString('fr-FR')} />
        </div>
      )}
    </div>
  )
}

function Detail({ label, value, accent }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', color: 'var(--text-faint)' }}>{label}</span>
      <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 500, color: accent || 'var(--text-secondary)' }}>{value}</span>
    </div>
  )
}
