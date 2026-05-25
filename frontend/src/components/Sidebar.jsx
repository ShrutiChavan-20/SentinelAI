import { useEffect, useState } from 'react'

const NAV_ITEMS = [
  { id: 'dashboard', icon: '▦',  label: 'Dashboard',    shortcut: '1' },
  { id: 'incidents', icon: '⚠',  label: 'Incidents',    shortcut: '2', badge: 'red'  },
  { id: 'agents',    icon: '◈',  label: 'AI Agents',    shortcut: '3', badge: 'cyan' },
  { id: 'assistant', icon: '◉',  label: 'AI Assistant', shortcut: '4' },
  { id: 'analytics', icon: '▤',  label: 'Analytics',    shortcut: '5' },
  { id: 'healing',   icon: '🛡',  label: 'Self-Healing', shortcut: '6' },
]

function MiniBar({ val, max, color }) {
  return (
    <div style={{ flex: 1, height: 3, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
      <div style={{
        width: `${Math.min(100, (val / max) * 100)}%`,
        height: '100%',
        background: color,
        borderRadius: 2,
        transition: 'width 0.6s ease',
      }} />
    </div>
  )
}

function UptimeCounter() {
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setSecs(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const h = String(Math.floor(secs / 3600)).padStart(2, '0')
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0')
  const s = String(secs % 60).padStart(2, '0')
  return (
    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: 'var(--green)', letterSpacing: '0.06em' }}>
      {h}:{m}:{s}
    </div>
  )
}

export default function Sidebar({ agents, metrics, activeTab, onTabChange, incidents }) {
  const openCount  = incidents.filter(i => i.status !== 'resolved').length
  const agentCount = Object.values(agents).filter(a => a.status !== 'idle').length

  const getBadgeCount = (id) => {
    if (id === 'incidents') return openCount  > 0 ? openCount  : null
    if (id === 'agents')    return agentCount > 0 ? agentCount : null
    return null
  }

  const errRate  = metrics?.error_rate        || 0
  const p95      = metrics?.p95_latency_ms    || 0
  const rps      = metrics?.requests_per_second || 0

  return (
    <aside style={{ background: 'var(--bg2)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', width: 260, height: '100%', overflow: 'hidden' }}>

      {/* ── Nav items ── */}
      <nav style={{ padding: '10px 0', flex: 1 }}>
        {NAV_ITEMS.map(item => {
          const isActive = activeTab === item.id
          const badgeNum = getBadgeCount(item.id)
          return (
             <div
              key={item.id}
              onClick={() => onTabChange(item.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '11px 18px', cursor: 'pointer',
                background: isActive ? 'rgba(14,165,233,0.06)' : 'transparent',
                borderLeft: `2px solid ${isActive ? 'var(--cyan)' : 'transparent'}`,
                transition: 'all 0.18s ease',
                color: isActive ? 'var(--text)' : 'var(--muted2)',
                position: 'relative',
              }}
              onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.color = 'var(--text2)' }}}
              onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--muted2)' }}}
            >
              {/* Icon */}
              <span style={{
                fontSize: 19, width: 22, textAlign: 'center',
                color: isActive ? 'var(--cyan)' : 'var(--muted)',
                transition: 'color 0.18s',
                filter: 'none',
              }}>{item.icon}</span>

              {/* Label */}
              <span style={{ fontSize: 16, fontWeight: isActive ? 600 : 400, flex: 1, letterSpacing: '0.02em', transition: 'all 0.18s' }}>
                {item.label}
              </span>

              {/* Badge */}
              {badgeNum != null && (
                <span style={{
                  fontSize: 11, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace',
                  padding: '1px 6px', borderRadius: 10,
                  background: item.id === 'incidents' ? 'rgba(239,68,68,0.12)' : 'rgba(14,165,233,0.1)',
                  color: item.id === 'incidents' ? 'var(--red)' : 'var(--cyan)',
                  border: item.id === 'incidents' ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(14,165,233,0.18)',
                }}>{badgeNum}</span>
              )}

              {/* Shortcut hint */}
              <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace', opacity: isActive ? 0 : 0.5 }}>
                {item.shortcut}
              </span>
            </div>
          )
        })}
      </nav>

      {/* ── Divider ── */}
      <div style={{ height: 1, background: 'var(--border)', margin: '0 16px' }} />

      {/* ── Live metrics panel ── */}
      <div style={{ padding: '14px 16px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Live Metrics</span>
          <div className="live-dot" style={{ width: 6, height: 6 }} />
        </div>

        {[
          { label: 'Error rate',  val: `${errRate}%`,     raw: errRate,  max: 20,   warn: errRate > 5,   color: errRate > 5 ? 'var(--red)' : 'var(--green)' },
          { label: 'P95 latency', val: `${p95}ms`,        raw: p95,      max: 1000, warn: p95 > 300,      color: p95 > 300 ? 'var(--amber)' : 'var(--green)'  },
          { label: 'Req/sec',     val: `${rps}`,          raw: rps,      max: 1000, warn: false,           color: 'var(--cyan)'  },
        ].map(s => (
          <div key={s.label} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 13, color: 'var(--muted2)' }}>{s.label}</span>
              <span style={{ fontSize: 14, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', color: s.color }}>
                {s.val}
              </span>
            </div>
            <MiniBar val={s.raw} max={s.max} color={s.color} />
          </div>
        ))}

        {/* Endpoints */}
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', color: 'var(--muted)', textTransform: 'uppercase', marginTop: 14, marginBottom: 10 }}>
          Endpoints
        </div>
        {[
          { ep: '/api/auth',     ok: true  },
          { ep: '/api/orders',   ok: true  },
          { ep: '/api/users',    ok: true  },
          { ep: '/api/payments', ok: metrics?.error_rate > 5 ? false : true },
          { ep: '/api/search',   ok: true  },
          { ep: '/api/notif',    ok: true  },
        ].map(({ ep, ok }) => (
          <div key={ep} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <span style={{ fontSize: 12, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace' }}>{ep}</span>
            <div style={{
              width: 7, height: 7, borderRadius: '50%',
              background: ok ? 'var(--green)' : 'var(--red)',
              animation: !ok ? 'blink 0.8s step-end infinite' : 'none',
              flexShrink: 0,
            }} />
          </div>
        ))}
      </div>

      {/* ── Divider ── */}
      <div style={{ height: 1, background: 'var(--border)', margin: '0 16px' }} />

      {/* ── Uptime ── */}
      <div style={{ padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 13, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Uptime</div>
        <UptimeCounter />
      </div>

      {/* ── Version tag ── */}
      <div style={{ padding: '6px 16px 12px', fontSize: 12, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace', opacity: 0.5 }}>
        SENTINELX v2.0 · 8 endpoints
      </div>
    </aside>
  )
}
