import { useState, useEffect } from 'react'
import { testDiscord } from '../utils/api'

const FAILURE_TYPES = [
  { value: '5xx_burst',     label: '5xx Burst',     icon: '💥', color: 'var(--red)'    },
  { value: 'latency_spike', label: 'Latency Spike', icon: '📈', color: 'var(--amber)'  },
  { value: 'timeout',       label: 'Timeout',       icon: '⏱',  color: 'var(--purple)' },
]

const ENDPOINTS = ['/api/orders', '/api/payments', '/api/auth', '/api/users', '/api/analytics', '/api/search']

function Clock() {
  const [t, setT] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const hh = String(t.getHours()).padStart(2, '0')
  const mm = String(t.getMinutes()).padStart(2, '0')
  const ss = String(t.getSeconds()).padStart(2, '0')
  return (
    <span style={{
      fontFamily: 'JetBrains Mono, monospace', fontSize: 15, color: 'var(--text)',
      background: 'var(--bg3)', border: '1px solid var(--border)',
      padding: '5px 12px', borderRadius: 7, letterSpacing: '0.05em',
    }}>
      {hh}<span style={{ color: 'var(--muted)', animation: 'blink 1s step-end infinite' }}>:</span>{mm}<span style={{ color: 'var(--muted)', animation: 'blink 1s step-end infinite' }}>:</span>{ss}
    </span>
  )
}

// Health indicator bar for all endpoints
function HealthBar({ running }) {
  const segments = [
    { id: 'auth',      ok: true,          label: 'auth' },
    { id: 'users',     ok: true,          label: 'users' },
    { id: 'orders',    ok: !running,      label: 'orders' },
    { id: 'products',  ok: true,          label: 'products' },
    { id: 'payments',  ok: !running,      label: 'payments' },
    { id: 'analytics', ok: true,          label: 'analytics' },
    { id: 'search',    ok: true,          label: 'search' },
    { id: 'notif',     ok: true,          label: 'notif' },
  ]
  return (
    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
      {segments.map(s => (
        <div key={s.id} title={`/${s.label}`} style={{
          width: 28, height: 4, borderRadius: 2,
          background: s.ok ? 'var(--green2)' : 'var(--red)',
          opacity: s.ok ? 0.6 : 1,
          transition: 'all 0.4s',
          boxShadow: !s.ok ? '0 0 6px var(--red)' : 'none',
        }} />
      ))}
    </div>
  )
}

export default function Topbar({ running, onInject, onReset, onBackToLanding }) {
  const [endpoint, setEndpoint]     = useState('/api/orders')
  const [failureType, setFailure]   = useState('5xx_burst')
  const [discordOk, setDiscordOk]   = useState(false)
  const [epOpen, setEpOpen]         = useState(false)
  const activeFailure = FAILURE_TYPES.find(f => f.value === failureType)

  const handleDiscord = async () => {
    try { await testDiscord(); setDiscordOk(true); setTimeout(() => setDiscordOk(false), 3000) } catch {}
  }

  return (
    <header style={{
      background: 'var(--bg2)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      height: 64,
    }}>
      {/* Main topbar row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '260px 1fr auto',
        alignItems: 'center',
        flex: 1,
        paddingRight: 16,
      }}>
        {/* ── Logo ── */}
        <div 
          onClick={onBackToLanding}
          title="Back to Landing Page"
          style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', borderRight: '1px solid var(--border)', height: '100%', cursor: 'pointer' }}
        >
          <div style={{
            position: 'relative', width: 32, height: 32, flexShrink: 0,
          }}>
            <div style={{
              position: 'relative', width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, fontWeight: 800, color: '#fff', zIndex: 1,
            }}>⬡</div>
          </div>
          <div>
            <div style={{
              fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 17,
              letterSpacing: '0.04em', color: 'var(--text)', whiteSpace: 'nowrap',
              lineHeight: 1.2
            }}>
              SENTINEL<span style={{ color: 'var(--cyan)' }}>X</span>
            </div>
            <div style={{
              fontSize: 9.2, color: 'var(--muted)', letterSpacing: '0.01em',
              textTransform: 'uppercase', whiteSpace: 'nowrap', marginTop: 3,
              lineHeight: 1.1
            }}>
              Autonomous SRE Intelligence Platform
            </div>
          </div>
        </div>

        {/* ── Center controls ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', flexWrap: 'wrap' }}>

          {/* Endpoint picker */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setEpOpen(o => !o)}
              style={{
                background: 'var(--bg3)', border: '1px solid var(--border2)',
              borderRadius: 7, color: 'var(--text)',
              padding: '6px 12px', fontSize: 13, cursor: 'pointer',
              fontFamily: 'JetBrains Mono, monospace',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <span style={{ color: 'var(--cyan)' }}>↗</span>
            {endpoint}
            <span style={{ color: 'var(--muted)', fontSize: 11 }}>▾</span>
            </button>
            {epOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 100,
                background: 'var(--bg4)', border: '1px solid var(--border2)',
                borderRadius: 8, overflow: 'hidden',
                boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                minWidth: 160,
              }}>
                {ENDPOINTS.map(ep => (
                  <div key={ep} onClick={() => { setEndpoint(ep); setEpOpen(false) }} style={{
                    padding: '8px 14px', cursor: 'pointer', fontSize: 13,
                    fontFamily: 'JetBrains Mono, monospace',
                    color: ep === endpoint ? 'var(--cyan)' : 'var(--muted2)',
                    background: ep === endpoint ? 'rgba(0,212,255,0.08)' : 'transparent',
                    transition: 'all 0.1s',
                  }}
                  onMouseEnter={e => { if (ep !== endpoint) e.currentTarget.style.background = 'var(--bg5)' }}
                  onMouseLeave={e => { if (ep !== endpoint) e.currentTarget.style.background = 'transparent' }}
                  >{ep}</div>
                ))}
              </div>
            )}
          </div>

          {/* Failure type pills */}
          <div style={{ display: 'flex', gap: 6 }}>
            {FAILURE_TYPES.map(f => (
              <button
                key={f.value}
                onClick={() => setFailure(f.value)}
                style={{
                  padding: '7px 13px', borderRadius: 20, fontSize: 14, fontWeight: 600,
                  cursor: 'pointer', border: '1px solid',
                  background: failureType === f.value ? `rgba(${f.color === 'var(--red)' ? '255,61,90' : f.color === 'var(--amber)' ? '255,179,0' : '176,96,255'},0.15)` : 'transparent',
                  borderColor: failureType === f.value ? f.color : 'var(--border2)',
                  color: failureType === f.value ? f.color : 'var(--muted2)',
                  transition: 'all 0.15s',
                  display: 'flex', alignItems: 'center', gap: 5,
                }}
                onMouseEnter={e => { if (failureType !== f.value) { e.currentTarget.style.borderColor = f.color; e.currentTarget.style.color = f.color }}}
                onMouseLeave={e => { if (failureType !== f.value) { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.color = 'var(--muted2)' }}}
              >
                <span>{f.icon}</span>{f.label}
              </button>
            ))}
          </div>

          {/* Inject button */}
          <button
            onClick={() => onInject(endpoint, failureType)}
            disabled={running}
            style={{
              background: running ? 'rgba(239,68,68,0.1)' : 'var(--red)',
              color: running ? 'var(--red)' : '#fff',
              border: running ? '1px solid rgba(239,68,68,0.3)' : 'none',
              padding: '6px 16px', borderRadius: 6, fontSize: 13, fontWeight: 700,
              cursor: running ? 'not-allowed' : 'pointer',
              letterSpacing: '0.04em',
              boxShadow: 'none',
              transition: 'all 0.2s',
              animation: running ? 'glow-pulse-red 1.5s ease-in-out infinite' : 'none',
              display: 'flex', alignItems: 'center', gap: 7,
            }}
          >
            {running ? (
              <><span style={{ animation: 'spin-slow 1s linear infinite', display: 'inline-block' }}>⟳</span> Running…</>
            ) : (
              <>⚡ Trigger Incident</>
            )}
          </button>

          {/* Reset */}
          <button onClick={onReset} style={{
            background: 'var(--bg3)', color: 'var(--muted2)',
            border: '1px solid var(--border)', padding: '6px 14px',
            borderRadius: 6, fontSize: 13, cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--text)'; e.currentTarget.style.borderColor = 'var(--border2)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--muted2)'; e.currentTarget.style.borderColor = 'var(--border)' }}
          >↺ Reset</button>

          {/* Discord */}
          <button onClick={handleDiscord} style={{
            background: discordOk ? 'rgba(16,185,129,0.1)' : 'var(--bg3)',
            color: discordOk ? 'var(--green)' : 'var(--muted2)',
            border: `1px solid ${discordOk ? 'rgba(16,185,129,0.35)' : 'var(--border)'}`,
            padding: '6px 14px', borderRadius: 6, fontSize: 13, cursor: 'pointer',
            transition: 'all 0.2s',
          }}>
            {discordOk ? '✓ Alert Sent' : '🔔 Discord'}
          </button>
        </div>

        {/* ── Right side ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Clock />
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)', padding: '5px 12px', borderRadius: 7 }}>
            <div className="live-dot" />
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.1em' }}>LIVE</span>
          </div>
        </div>
      </div>

      {/* ── Health bar strip ── */}
      <div style={{ height: 4, display: 'flex', gap: 1, padding: '0 0' }}>
        {[
          { ok: true }, { ok: true }, { ok: !running }, { ok: true },
          { ok: !running }, { ok: true }, { ok: true }, { ok: true },
        ].map((s, i) => (
          <div key={i} style={{
            flex: 1, height: '100%',
            background: s.ok ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.7)',
            transition: 'all 0.5s',
            boxShadow: 'none',
          }} />
        ))}
      </div>
    </header>
  )
}
