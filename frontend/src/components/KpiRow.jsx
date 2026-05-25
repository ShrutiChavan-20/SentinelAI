import { useEffect, useState } from 'react'

// Mini sparkline SVG
function Sparkline({ values, color, width = 56, height = 22 }) {
  if (!values || values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values) || 1
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width
    const y = height - ((v - min) / (max - min + 0.001)) * (height - 2) - 1
    return `${x},${y}`
  }).join(' ')
  const fillPts = `0,${height} ${pts} ${width},${height}`
  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={fillPts} fill={`url(#sg-${color.replace('#','')})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

// Animated count-up
function CountUp({ target, duration = 800 }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    const isNum = typeof target === 'number'
    if (!isNum) { setVal(target); return }
    let start = null
    const tick = (ts) => {
      if (!start) start = ts
      const p = Math.min((ts - start) / duration, 1)
      setVal(Math.round(p * target))
      if (p < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [target, duration])
  return <>{val}</>
}

export default function KpiRow({ metrics, incidents, running }) {
  const [hoveredCard, setHoveredCard] = useState(null)
  const open     = incidents.filter(i => i.status !== 'resolved').length
  const critical = incidents.filter(i => i.severity === 'critical' && i.status !== 'resolved').length
  const degraded = incidents.filter(i => i.severity === 'high'     && i.status !== 'resolved').length
  const mttr     = metrics ? Math.round(metrics.p95_latency_ms / 24) : 35

  // Generate sparkline data
  const [sparkData] = useState({
    healthy:  Array.from({ length: 10 }, (_, i) => 6 + Math.sin(i * 0.8) * 1.5),
    degraded: Array.from({ length: 10 }, (_, i) => 2 + Math.sin(i * 1.2) * 1),
    critical: Array.from({ length: 10 }, (_, i) => 1 + (i > 7 ? 1 : 0) + Math.random() * 0.5),
    mttr:     Array.from({ length: 10 }, (_, i) => 30 + Math.sin(i * 0.6) * 8),
  })

  const cards = [
    {
      value:     open || (running ? 3 : 0),
      numValue:  open || (running ? 3 : 0),
      label:     'HEALTHY',
      sub:       'services nominal',
      trend:     '↑ 2 resolved',
      trendUp:   true,
      accent:    'var(--cyan)',
      spark:     sparkData.healthy,
      sparkColor:'var(--cyan)',
    },
    {
      value:     degraded || (running ? 2 : 0),
      numValue:  degraded || (running ? 2 : 0),
      label:     'DEGRADED',
      sub:       'high latency',
      trend:     '↑ 1 new',
      trendUp:   false,
      accent:    'var(--amber)',
      spark:     sparkData.degraded,
      sparkColor:'var(--amber)',
    },
    {
      value:     critical || (running ? 1 : 0),
      numValue:  critical || (running ? 1 : 0),
      label:     'CRITICAL',
      sub:       'immediate action',
      trend:     running ? '⚡ Active now' : '— none',
      trendUp:   false,
      accent:    'var(--red)',
      spark:     sparkData.critical,
      sparkColor:'var(--red)',
      pulse:     running,
    },
    {
      value:     `${mttr}s`,
      numValue:  mttr,
      label:     'AVG MTTR',
      sub:       '↓ 94% vs manual',
      trend:     '↓ -8s this week',
      trendUp:   true,
      accent:    'var(--green)',
      spark:     sparkData.mttr,
      sparkColor:'var(--green)',
      isMttr:    true,
    },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 12 }}>
      {cards.map(c => {
        const isHovered = hoveredCard === c.label
        const shadowGlow = c.label === 'CRITICAL' ? 'var(--glow-red)' : c.label === 'DEGRADED' ? 'var(--glow-amber)' : c.label === 'HEALTHY' ? 'var(--glow-cyan)' : 'var(--glow-green)'
        return (
          <div
            key={c.label}
            style={{
              background: 'var(--bg2)',
              border: `1px solid ${isHovered ? c.accent : 'var(--border)'}`,
              borderLeft: `4px solid ${c.accent}`,
              borderRadius: 8,
              padding: '16px 18px',
              position: 'relative',
              overflow: 'hidden',
              animation: c.pulse ? 'border-pulse-red 2s ease-in-out infinite' : 'none',
              boxShadow: isHovered ? shadowGlow : (c.pulse ? 'var(--glow-red)' : 'none'),
              transform: isHovered ? 'translateY(-3px) scale(1.008)' : 'translateY(0) scale(1)',
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
              cursor: 'default',
            }}
            onMouseEnter={() => setHoveredCard(c.label)}
            onMouseLeave={() => setHoveredCard(null)}
          >
            {/* Label */}
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', color: isHovered ? c.accent : 'var(--muted)', textTransform: 'uppercase', marginBottom: 8, fontFamily: 'JetBrains Mono, monospace', transition: 'color 0.2s' }}>
              {c.label}
            </div>

            {/* Value + sparkline */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 36, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, lineHeight: 1, color: '#ffffff', textShadow: isHovered ? `0 0 10px ${c.accent}` : 'none', transition: 'text-shadow 0.2s' }}>
                {c.isMttr ? (
                  <><CountUp target={c.numValue} />s</>
                ) : (
                  <CountUp target={c.numValue} />
                )}
              </div>
              <div style={{ marginBottom: 2 }}>
                <Sparkline values={c.spark} color={c.accent} />
              </div>
            </div>

            {/* Sub + trend */}
            <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--muted2)' }}>{c.sub}</span>
              <span style={{ fontSize: 12, color: c.trendUp ? 'var(--green)' : 'var(--red)', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
                {c.trend}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
