import { useState } from 'react'
import { resolveIncident } from '../utils/api'

const SEV_STYLE = {
  critical: { bg: 'rgba(255,0,85,0.08)',   color: 'var(--red)',   border: 'rgba(255,0,85,0.22)'  },
  high:     { bg: 'rgba(255,214,0,0.08)',   color: 'var(--amber)', border: 'rgba(255,214,0,0.22)'  },
  medium:   { bg: 'rgba(0,229,255,0.08)',   color: 'var(--blue)',  border: 'rgba(0,229,255,0.22)' },
  low:      { bg: 'rgba(57,255,20,0.08)',   color: 'var(--green)', border: 'rgba(57,255,20,0.22)'  },
}

const STATUS_STYLE = {
  active:     { color: 'var(--red)',    dot: 'var(--red)',   label: 'Active'     },
  diagnosing: { color: 'var(--amber)',  dot: 'var(--amber)', label: 'Diagnosing' },
  monitoring: { color: 'var(--blue)',   dot: 'var(--blue)',  label: 'Monitoring' },
  resolved:   { color: 'var(--green)',  dot: 'var(--green)', label: 'Resolved'   },
}

function timeAgo(ts) {
  if (!ts) return 'just now'
  const d = Math.floor((Date.now() - new Date(ts)) / 1000)
  if (d < 60)   return `${d}s ago`
  if (d < 3600) return `${Math.floor(d / 60)}m ago`
  return `${Math.floor(d / 3600)}h ago`
}

const DEMO_INCIDENTS = [
  {
    incident_id: 'INC-DEMO1', endpoint: '/api/orders',
    severity: 'critical', status: 'active',
    created_at: null,
    summary: 'SQL connection pool exhausted on db-replica-02',
  },
  {
    incident_id: 'INC-DEMO2', endpoint: '/api/payments',
    severity: 'high', status: 'diagnosing',
    created_at: new Date(Date.now() - 120000).toISOString(),
    summary: 'High latency detected — P95 >600ms',
  },
]

export default function IncidentsTable({ incidents, onRefresh }) {
  const [hoveredIncId, setHoveredIncId] = useState(null)
  const rows = incidents.length > 0 ? incidents : DEMO_INCIDENTS
  const openCount = rows.filter(i => i.status !== 'resolved').length

  const handleResolve = async (id) => {
    if (id.startsWith('INC-DEMO')) return
    try { await resolveIncident(id); onRefresh() } catch {}
  }

  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '14px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.12em',
          textTransform: 'uppercase', color: 'var(--cyan)' }}>▪ Active Incidents & Events</span>
        <button style={{ fontSize: 10, padding: '3px 10px', borderRadius: 4,
          background: 'var(--bg3)', border: '1px solid var(--border2)',
          color: 'var(--muted2)', cursor: 'pointer',
          fontFamily: 'JetBrains Mono, monospace', transition: 'all 0.15s' }}>
          View History
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map(inc => {
          const sev = SEV_STYLE[inc.severity] || SEV_STYLE.medium
          const st  = STATUS_STYLE[inc.status] || STATUS_STYLE.active
          const isDemo = inc.incident_id.startsWith('INC-DEMO')
          const isHovered = hoveredIncId === inc.incident_id
          const glow = inc.severity === 'critical' ? 'var(--glow-red)' : inc.severity === 'high' ? 'var(--glow-amber)' : 'var(--glow-cyan)'

          return (
            <div 
              key={inc.incident_id} 
              className="animate-in" 
              style={{
                background: 'var(--bg3)', 
                border: `1px solid ${isHovered ? sev.color : 'var(--border)'}`,
                borderRadius: 8, 
                padding: '12px 14px',
                borderLeft: `4px solid ${sev.color}`,
                boxShadow: isHovered ? glow : (inc.status !== 'resolved' && inc.severity === 'critical' ? '0 0 10px rgba(255,0,85,0.06)' : 'none'),
                transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
                transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              onMouseEnter={() => setHoveredIncId(inc.incident_id)}
              onMouseLeave={() => setHoveredIncId(null)}
            >
              <div style={{ display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ display: 'inline-block', padding: '2px 8px',
                    borderRadius: 4, fontSize: 10, fontWeight: 800,
                    fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em',
                    background: sev.bg, color: sev.color, border: `1px solid ${sev.border}` }}>
                    {(inc.severity || '').toUpperCase()}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace' }}>
                    {inc.incident_id} <span style={{ color: 'var(--muted)' }}>·</span> {inc.endpoint}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5,
                    fontSize: 12, color: st.color, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%',
                      background: st.dot, display: 'inline-block', boxShadow: `0 0 6px ${st.dot}`,
                      animation: inc.status !== 'resolved' ? 'blink 0.8s step-end infinite' : 'none' }} />
                    {st.label.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{timeAgo(inc.created_at)}</span>
                </div>
              </div>

              {inc.summary && (
                <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 8, fontFamily: 'Inter, sans-serif', paddingLeft: 4 }}>
                  {inc.summary}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', marginTop: 2 }}>
                {/* AI confidence bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                  <div style={{ flex: 1, height: 4, background: 'var(--bg4)',
                    borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: '94%', height: '100%',
                      background: 'linear-gradient(90deg, var(--cyan), var(--blue))',
                      borderRadius: 2, boxShadow: '0 0 8px var(--cyan)' }} />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--muted2)',
                    fontFamily: 'JetBrains Mono, monospace', flexShrink: 0 }}>
                    AI conf: 94%
                  </span>
                </div>

                {!isDemo && inc.status !== 'resolved' && (
                  <button onClick={() => handleResolve(inc.incident_id)} style={{
                    marginLeft: 12, fontSize: 10, padding: '3px 10px', borderRadius: 4,
                    background: 'var(--bg4)', border: '1px solid var(--border2)',
                    color: 'var(--text)', cursor: 'pointer',
                    fontFamily: 'JetBrains Mono, monospace', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--green)'; e.currentTarget.style.color = 'var(--green)' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.color = 'var(--text)' }}>
                    RESOLVE
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
