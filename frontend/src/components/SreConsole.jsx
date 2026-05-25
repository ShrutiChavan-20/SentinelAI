import { useRef, useEffect, useState } from 'react'

const TYPE_CONFIG = {
  system: { color: 'var(--muted2)',  badge: 'SYS',   badgeBg: 'rgba(148,163,184,0.1)', badgeColor: 'var(--muted2)' },
  agent:  { color: 'var(--purple)',  badge: 'AGENT',  badgeBg: 'rgba(139,92,246,0.1)', badgeColor: 'var(--purple)' },
  info:   { color: 'var(--blue)',    badge: 'INFO',   badgeBg: 'rgba(59,130,246,0.1)', badgeColor: 'var(--blue)'   },
  warn:   { color: 'var(--amber)',   badge: 'WARN',   badgeBg: 'rgba(245,158,11,0.1)',  badgeColor: 'var(--amber)'  },
  error:  { color: 'var(--red)',     badge: 'ERROR',  badgeBg: 'rgba(239,68,68,0.12)',  badgeColor: 'var(--red)'    },
  ok:     { color: 'var(--green)',   badge: 'OK',     badgeBg: 'rgba(16,185,129,0.1)', badgeColor: 'var(--green)'  },
}

function LogLine({ entry }) {
  const [copied, setCopied] = useState(false)
  const [hovered, setHovered] = useState(false)
  const cfg = TYPE_CONFIG[entry.type] || TYPE_CONFIG.info

  const handleCopy = () => {
    navigator.clipboard.writeText(`${entry.ts} ${entry.msg}`).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div
      style={{
        fontSize: 13, lineHeight: 1.6, display: 'flex', alignItems: 'flex-start', gap: 8,
        padding: '3px 0', position: 'relative',
        background: hovered ? 'rgba(255,255,255,0.02)' : 'transparent',
        borderRadius: 4, transition: 'background 0.1s',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Timestamp */}
      <span style={{ color: 'var(--muted)',          fontFamily: 'JetBrains Mono, monospace', fontSize: 11, flexShrink: 0, minWidth: 64, paddingTop: 2 }}>
        {entry.ts}
      </span>

      {/* Badge */}
      <span style={{
        fontSize: 10, fontWeight: 700, letterSpacing: '0.06em',
        padding: '1px 5px', borderRadius: 3, flexShrink: 0,
        background: cfg.badgeBg, color: cfg.badgeColor,
        fontFamily: 'JetBrains Mono, monospace',
        marginTop: 2, height: 16, lineHeight: '13px',
      }}>{cfg.badge}</span>

      {/* Message */}
      <span style={{ color: 'var(--text2)', flex: 1, wordBreak: 'break-word', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, paddingTop: 1 }}>
        {entry.msg}
      </span>

      {/* Copy button on hover */}
      {hovered && (
        <button onClick={handleCopy} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: copied ? 'var(--green)' : 'var(--muted)',
          fontSize: 13, padding: '0 4px', flexShrink: 0,
          transition: 'color 0.15s',
        }}>{copied ? '✓' : '⎘'}</button>
      )}
    </div>
  )
}

export default function SreConsole({ logs }) {
  const bottomRef = useRef(null)
  const [filter, setFilter]     = useState('')
  const [paused, setPaused]     = useState(false)
  const [cleared, setCleared]   = useState(false)

  useEffect(() => {
    if (!paused) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs, paused])

  const displayLogs = (cleared ? [] : logs)
    .filter(e => !filter || e.msg.toLowerCase().includes(filter.toLowerCase()) || e.type.includes(filter.toLowerCase()))
    .slice()
    .reverse()
  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 10, overflow: 'hidden',
      display: 'flex', flexDirection: 'column', height: '100%',
      boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', borderBottom: '1px solid var(--border)',
        background: 'var(--bg3)', alignItems: 'center',
        padding: '0 14px', gap: 10, height: 40, flexShrink: 0,
      }}>
        <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--cyan)', letterSpacing: '0.12em', textTransform: 'uppercase', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>⬢</span> SRE Live Console
        </span>
        <span style={{
          fontSize: 10, fontWeight: 700, color: 'var(--green)', letterSpacing: '0.08em',
          background: 'rgba(57,255,20,0.06)', border: '1px solid rgba(57,255,20,0.22)',
          borderRadius: 4, padding: '2px 8px', whiteSpace: 'nowrap',
          boxShadow: '0 0 8px rgba(57,255,20,0.2)',
          display: 'flex', alignItems: 'center', gap: 4
        }}>
          <span className="live-dot" style={{ width: 6, height: 6 }} /> LIVE
        </span>

        {/* Search filter */}
        <input
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder="tail -f | grep…"
          style={{
            flex: 1, background: 'var(--bg4)', border: '1px solid var(--border2)',
            borderRadius: 5, color: 'var(--text)', padding: '3px 10px',
            fontSize: 12, fontFamily: 'JetBrains Mono, monospace', outline: 'none',
            minWidth: 0,
            boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)',
            transition: 'border-color 0.2s',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--cyan)'}
          onBlur={e => e.target.style.borderColor = 'var(--border2)'}
        />

        {/* Log count */}
        <span style={{ fontSize: 11, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap' }}>
          {displayLogs.length} L
        </span>

        {/* Pause */}
        <button onClick={() => setPaused(p => !p)} style={{
          background: paused ? 'rgba(255,214,0,0.1)' : 'transparent',
          border: `1px solid ${paused ? 'var(--amber)' : 'var(--border)'}`,
          borderRadius: 4, color: paused ? 'var(--amber)' : 'var(--muted2)',
          padding: '2px 8px', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap',
          fontFamily: 'JetBrains Mono, monospace',
          transition: 'all 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = paused ? 'var(--amber)' : 'var(--cyan)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = paused ? 'var(--amber)' : 'var(--border)' }}
        >{paused ? '▶ Resume' : '⏸ Pause'}</button>

        {/* Clear */}
        <button onClick={() => setCleared(true)} style={{
          background: 'transparent', border: '1px solid var(--border)',
          borderRadius: 4, color: 'var(--muted2)',
          padding: '2px 8px', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap',
          fontFamily: 'JetBrains Mono, monospace',
          transition: 'all 0.15s',
        }} 
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--red)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)' }}
        title="Clear console">✕ Clear</button>
      </div>

      {/* Terminal prompt helper */}
      <div style={{
        fontFamily: 'JetBrains Mono, monospace', padding: '6px 14px',
        background: 'var(--bg)', borderBottom: '1px solid var(--border)',
        fontSize: 11, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', userSelect: 'none',
      }}>
        <span>operator@sentinelx-edge-01:~$ tail -f /var/log/telemetry.stream</span>
        <span className="terminal-cursor" style={{ color: 'var(--cyan)' }}>tty/1</span>
      </div>

      {/* Log stream with CRT overlay */}
      <div className="terminal-screen" style={{
        flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden',
        background: '#04060a', position: 'relative',
      }}>
        <div style={{
          flex: 1, overflowY: 'auto', padding: '8px 14px',
          display: 'flex', flexDirection: 'column',
        }}>
          {displayLogs.length === 0 ? (
            <div style={{ color: 'var(--muted)', fontSize: 13, padding: '10px 0', fontFamily: 'JetBrains Mono, monospace' }}>
              {filter ? `No records found matching "${filter}"` : cleared ? 'Session history cleared by operator.' : 'Awaiting streaming socket telemetry…'}
            </div>
          ) : (
            displayLogs.map(entry => <LogLine key={entry.id} entry={entry} />)
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  )
}
