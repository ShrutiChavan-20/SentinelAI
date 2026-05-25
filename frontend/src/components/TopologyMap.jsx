import { useEffect, useState, useRef, useCallback } from 'react'

// ── Static topology data ──────────────────────────────────────────────────────
const GATEWAY = { id: 'gateway', x: 90, y: 310, label: 'API Gateway', sub: 'gateway-prod · 843 rps', color: 'var(--cyan)' }

const ENDPOINTS = [
  { id: 'auth',      x: 310, y: 70,  label: '/auth',      desc: 'Authentication', ms: 88,  rps: 210, ok: true,  errRate: 0.1, backend: 'db'    },
  { id: 'users',     x: 310, y: 150, label: '/users',      desc: 'User Service',   ms: 112, rps: 180, ok: true,  errRate: 0.2, backend: 'db'    },
  { id: 'orders',    x: 310, y: 230, label: '/orders',     desc: 'Order Service',  ms: 407, rps: 143, ok: true,  errRate: 2.1, backend: 'db'    },
  { id: 'products',  x: 310, y: 310, label: '/products',   desc: 'Catalog',        ms: 319, rps: 97,  ok: true,  errRate: 0.5, backend: 'redis' },
  { id: 'payments',  x: 310, y: 390, label: '/payments',   desc: 'Payment Service',ms: 242, rps: 62,  ok: false, errRate: 8.7, backend: 'redis' },
  { id: 'analytics', x: 310, y: 470, label: '/analytics',  desc: 'Analytics',      ms: 671, rps: 40,  ok: true,  errRate: 1.2, backend: 'pg'   },
  { id: 'search',    x: 310, y: 540, label: '/search',     desc: 'Search Service', ms: 65,  rps: 312, ok: true,  errRate: 0.0, backend: 'redis' },
  { id: 'notif',     x: 310, y: 610, label: '/notif',      desc: 'Notifications',  ms: 200, rps: 88,  ok: true,  errRate: 0.3, backend: 'db'   },
]

const BACKENDS = [
  { id: 'db',    x: 570, y: 160, label: 'PostgreSQL',      sub: 'db-replica-02',     detail: 'Connection pool at 98% capacity. Slow queries detected.', color: 'var(--red)', warn: true,  health: 22 },
  { id: 'redis', x: 570, y: 340, label: 'Redis Cache',     sub: 'redis-cache-prod',  detail: 'Cache hit rate degraded to 57.2%. Some keys evicted.', color: 'var(--amber)', warn: false, health: 78 },
  { id: 'pg',    x: 570, y: 500, label: 'Analytics DB',    sub: 'pg-cluster-prod',   detail: 'Slow query detected — missing index on analytics table.', color: 'var(--purple)', warn: true,  health: 55 },
]

const CONNECTIONS = [
  { from: 'auth',      to: 'db',    ok: true  },
  { from: 'users',     to: 'db',    ok: true  },
  { from: 'orders',    to: 'db',    ok: true  },
  { from: 'products',  to: 'redis', ok: true  },
  { from: 'payments',  to: 'redis', ok: false },
  { from: 'analytics', to: 'pg',   ok: true   },
  { from: 'search',    to: 'redis', ok: true  },
  { from: 'notif',     to: 'db',    ok: true  },
]

const EP_COLORS = ['var(--cyan)', 'var(--green)', 'var(--amber)', 'var(--red)', 'var(--purple)', 'var(--pink)', 'var(--blue)', 'var(--cyan)']

// Animated packet dot
function Packet({ x1, y1, x2, y2, color, delay = 0, duration = 1800 }) {
  const [pos, setPos]   = useState(0)
  const [alive, setAlive] = useState(false)
  useEffect(() => {
    const start = () => {
      setPos(0); setAlive(true)
      const t0 = performance.now()
      const tick = () => {
        const p = Math.min((performance.now() - t0) / duration, 1)
        setPos(p)
        if (p < 1) requestAnimationFrame(tick)
        else { setAlive(false); setTimeout(start, 400 + Math.random() * 1000) }
      }
      requestAnimationFrame(tick)
    }
    const id = setTimeout(start, delay)
    return () => clearTimeout(id)
  }, [delay, duration])
  if (!alive) return null
  const cx = x1 + (x2 - x1) * pos
  const cy = y1 + (y2 - y1) * pos
  return (
    <g>
      <circle cx={cx} cy={cy} r={4}   fill={color} opacity={0.95} />
      <circle cx={cx} cy={cy} r={8}   fill={color} opacity={0.15} />
    </g>
  )
}

// Mini sparkline
function Sparkline({ values, color, width = 72, height = 22 }) {
  if (!values || values.length < 2) return null
  const mn = Math.min(...values), mx = Math.max(...values) || 1
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width
    const y = height - ((v - mn) / (mx - mn + 1)) * (height - 2) - 1
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.8}
        strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
    </svg>
  )
}

// Node detail popup
function NodeDetail({ node, type, ms, history, onClose }) {
  const color = type === 'backend' ? node.color : (node.ok ? EP_COLORS[ENDPOINTS.indexOf(node) % EP_COLORS.length] : 'var(--red)')
  return (
    <div className="animate-in" style={{
      position: 'absolute', top: 12, right: 12, zIndex: 20,
      background: 'rgba(10,12,22,0.97)', border: `1px solid ${color}40`,
      borderRadius: 12, padding: '16px 18px', minWidth: 260, maxWidth: 310,
      boxShadow: `0 0 0 1px ${color}20, 0 16px 48px rgba(0,0,0,0.6)`,
      backdropFilter: 'blur(16px)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color, fontFamily: 'JetBrains Mono, monospace' }}>
            {type === 'backend' ? node.label : node.label}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted2)', marginTop: 2 }}>
            {type === 'backend' ? node.sub : node.desc}
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 20, padding: 0, lineHeight: 1, marginTop: -2 }}>×</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {type === 'endpoint' && <>
          <StatRow label="Latency (P95)"  val={`${ms}ms`}             color={ms > 400 ? 'var(--amber)' : 'var(--green)'} />
          <StatRow label="Req / sec"      val={`${node.rps} rps`}     color="var(--text2)" />
          <StatRow label="Error rate"     val={`${node.errRate}%`}    color={node.errRate > 5 ? 'var(--red)' : 'var(--green)'} />
          <StatRow label="Status"         val={node.ok ? '✓ Healthy' : '⚠ Degraded'} color={node.ok ? 'var(--green)' : 'var(--red)'} />
        </>}
        {type === 'backend' && <>
          <StatRow label="Health"   val={`${node.health}%`} color={node.health < 40 ? 'var(--red)' : node.health < 65 ? 'var(--amber)' : 'var(--green)'} />
          <StatRow label="Status"   val={node.warn ? '⚠ Degraded' : '✓ Healthy'} color={node.warn ? 'var(--amber)' : 'var(--green)'} />
        </>}
        {type === 'gateway' && <>
          <StatRow label="Traffic" val="843 rps"  color="var(--cyan)" />
          <StatRow label="Status"  val="✓ Active" color="var(--green)" />
        </>}
      </div>

      {/* What this means */}
      {type === 'backend' && (
        <div style={{ marginTop: 12, padding: '8px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 6, fontSize: 13, color: 'var(--muted2)', lineHeight: 1.6 }}>
          {node.detail}
        </div>
      )}

      {/* Health bar (backends) */}
      {type === 'backend' && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12, color: 'var(--muted)' }}>
            <span>Health</span><span style={{ color: node.color }}>{node.health}%</span>
          </div>
          <div style={{ height: 6, background: 'var(--bg4)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ width: `${node.health}%`, height: '100%', background: `linear-gradient(90deg, ${node.color}, ${node.color}88)`, borderRadius: 3, transition: 'width 0.5s' }} />
          </div>
        </div>
      )}

      {/* Sparkline (endpoints) */}
      {type === 'endpoint' && history && (
        <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6, fontFamily: 'JetBrains Mono, monospace' }}>LATENCY TREND (last 12 polls)</div>
          <Sparkline values={history} color={node.ok ? color : 'var(--red)'} width={224} height={32} />
        </div>
      )}
    </div>
  )
}

function StatRow({ label, val, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 13, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace' }}>{label}</span>
      <span style={{ fontSize: 14, color, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>{val}</span>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TopologyMap({ running }) {
  const [liveMs, setLiveMs] = useState(() => Object.fromEntries(ENDPOINTS.map(e => [e.id, e.ms])))
  const [history, setHistory] = useState(() => Object.fromEntries(ENDPOINTS.map(e => [e.id, [e.ms]])))
  const [selected, setSelected] = useState(null)
  const [selType, setSelType]   = useState(null)
  const [hovered, setHovered]   = useState(null)
  const [viewBox, setViewBox]   = useState({ x: 0, y: 0, scale: 1 })
  const dragging  = useRef(false)
  const dragStart = useRef({ mx: 0, my: 0, vx: 0, vy: 0 })

  // Live latency simulation
  useEffect(() => {
    const id = setInterval(() => {
      setLiveMs(prev => {
        const next = { ...prev }
        ENDPOINTS.forEach(ep => {
          const spike = running && (ep.id === 'orders' || ep.id === 'payments' || ep.id === 'analytics')
          const base  = spike ? ep.ms * 1.7 : ep.ms
          next[ep.id] = Math.max(10, Math.round(base + (Math.random() - 0.5) * (spike ? 100 : 25)))
        })
        setHistory(h => {
          const nh = { ...h }
          ENDPOINTS.forEach(ep => { nh[ep.id] = [...(h[ep.id] || []).slice(-11), next[ep.id]] })
          return nh
        })
        return next
      })
    }, 2000)
    return () => clearInterval(id)
  }, [running])

  // Zoom
  const handleWheel = useCallback(e => {
    e.preventDefault()
    setViewBox(prev => ({ ...prev, scale: Math.max(0.5, Math.min(3, prev.scale * (e.deltaY > 0 ? 1.1 : 0.9))) }))
  }, [])

  // Pan
  const handleMouseDown = useCallback(e => {
    if (['circle','text','rect'].includes(e.target.tagName)) return
    dragging.current = true
    dragStart.current = { mx: e.clientX, my: e.clientY, vx: viewBox.x, vy: viewBox.y }
  }, [viewBox])
  const handleMouseMove = useCallback(e => {
    if (!dragging.current) return
    setViewBox(prev => ({
      ...prev,
      x: dragStart.current.vx - (e.clientX - dragStart.current.mx) / prev.scale,
      y: dragStart.current.vy - (e.clientY - dragStart.current.my) / prev.scale,
    }))
  }, [])
  const handleMouseUp = useCallback(() => { dragging.current = false }, [])

  const handleSelect = (id, type) => {
    if (selected === id) { setSelected(null); setSelType(null) }
    else { setSelected(id); setSelType(type) }
  }

  const relatedIds = hovered ? new Set([
    hovered,
    ...CONNECTIONS.filter(c => c.from === hovered || c.to === hovered).flatMap(c => [c.from, c.to])
  ]) : null

  const W = 760, H = 700

  // Find selected node data
  const selEp = selType === 'endpoint' ? ENDPOINTS.find(e => e.id === selected) : null
  const selBe = selType === 'backend'  ? BACKENDS.find(b => b.id === selected)  : null
  const selGw = selType === 'gateway'

  return (
    <div
      style={{ position: 'relative', width: '100%', height: '100%', cursor: dragging.current ? 'grabbing' : 'default', userSelect: 'none' }}
      className="scanline"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* ── Beginner help banner & flow explanation ── */}
      <div style={{
        position: 'absolute', top: 12, left: 12, zIndex: 10,
        background: 'rgba(12, 16, 30, 0.95)', border: '1px solid rgba(0,212,255,0.3)',
        borderRadius: 10, padding: '12px 16px', maxWidth: '340px',
        display: 'flex', flexDirection: 'column', gap: 6,
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18, color: 'var(--cyan)' }}>ℹ</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace' }}>
            System Architecture Flow
          </span>
        </div>
        <p style={{ fontSize: 11, color: 'var(--muted2)', lineHeight: 1.5, margin: 0 }}>
          Traffic flows from <strong>left to right</strong>: enters at the <strong>Gateway</strong>, routes through independent <strong>Microservices</strong>, and persists in <strong>Data Stores</strong>.
        </p>
        <div style={{ fontSize: 10, color: 'var(--cyan)', fontFamily: 'JetBrains Mono, monospace', borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 4 }}>
          💡 Click nodes to inspect · Scroll to zoom · Drag to pan
        </div>
      </div>

      <svg
        width="100%" height="100%"
        viewBox={`${viewBox.x} ${viewBox.y} ${W / viewBox.scale} ${H / viewBox.scale}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ display: 'block' }}
        onWheel={handleWheel}
      >
        <defs>
        </defs>

        {/* ─── Zone background panels ─────────────────────────────────────────── */}
        {/* Gateway zone */}
        <rect x={14} y={40} width={155} height={540} rx={8}
          fill="var(--bg2)" fillOpacity={0.4} stroke="var(--border)" strokeWidth={1} />
        <text x={91} y={28} textAnchor="middle" fontSize={10} fontWeight="800"
          fill="var(--muted)" fontFamily="JetBrains Mono, monospace" letterSpacing="0.1em">1. INGRESS</text>

        {/* Services zone */}
        <rect x={215} y={40} width={200} height={600} rx={8}
          fill="var(--bg2)" fillOpacity={0.4} stroke="var(--border)" strokeWidth={1} />
        <text x={315} y={28} textAnchor="middle" fontSize={10} fontWeight="800"
          fill="var(--muted)" fontFamily="JetBrains Mono, monospace" letterSpacing="0.1em">2. MICROSERVICES</text>

        {/* Backends zone */}
        <rect x={460} y={40} width={260} height={600} rx={8}
          fill="var(--bg2)" fillOpacity={0.4} stroke="var(--border)" strokeWidth={1} />
        <text x={590} y={28} textAnchor="middle" fontSize={10} fontWeight="800"
          fill="var(--muted)" fontFamily="JetBrains Mono, monospace" letterSpacing="0.1em">3. DATA STORES</text>

        {/* ─── Gateway → Endpoint lines ──────────────────────────────────────── */}
        {ENDPOINTS.map((ep, i) => {
          const color  = EP_COLORS[i % EP_COLORS.length]
          const isHot  = running && (ep.id === 'payments' || ep.id === 'orders')
          const isDim  = hovered && !relatedIds?.has(ep.id)
          return (
            <g key={'gw-' + ep.id}>
              <line
                x1={GATEWAY.x + 16} y1={GATEWAY.y}
                x2={ep.x - 13}      y2={ep.y}
                stroke={isHot ? 'var(--red)' : color}
                strokeWidth={isHot ? 2 : 1.2}
                strokeOpacity={isDim ? 0.04 : isHot ? 0.8 : 0.25}
                strokeDasharray={isHot ? '6 3' : '3 7'}
                style={isHot ? { animation: 'flow-dash 0.5s linear infinite' } : {}}
              />
              {!isDim && [0, 1].map(j => (
                <Packet key={j}
                   x1={GATEWAY.x + 16} y1={GATEWAY.y}
                   x2={ep.x - 13}      y2={ep.y}
                  color={isHot ? 'var(--red)' : color}
                  delay={j * 1100 + i * 180}
                  duration={isHot ? 900 : 1500 + i * 60}
                />
              ))}
            </g>
          )
        })}

        {/* ─── Endpoint → Backend lines ──────────────────────────────────────── */}
        {CONNECTIONS.map(conn => {
          const ep = ENDPOINTS.find(e => e.id === conn.from)
          const be = BACKENDS.find(b => b.id === conn.to)
          if (!ep || !be) return null
          const isHot  = running && !conn.ok
          const isDim  = hovered && !relatedIds?.has(conn.from) && !relatedIds?.has(conn.to)
          const clr    = isHot ? 'var(--red)' : conn.ok ? 'var(--cyan)' : 'var(--amber)'
          return (
            <g key={conn.from + '-' + conn.to}>
              <line
                x1={ep.x + 46} y1={ep.y}
                x2={be.x - 18} y2={be.y}
                stroke={clr} strokeWidth={isHot ? 2 : 1.2}
                strokeOpacity={isDim ? 0.04 : isHot ? 0.85 : 0.25}
                strokeDasharray={isHot ? '5 3' : '2 7'}
                style={isHot ? { animation: 'flow-dash 0.4s linear infinite' } : {}}
              />
              {!isDim && (
                <Packet
                  x1={ep.x + 46} y1={ep.y}
                  x2={be.x - 18} y2={be.y}
                  color={clr}
                  delay={Math.random() * 1400}
                  duration={isHot ? 700 : 1200}
                />
              )}
            </g>
          )
        })}

        {/* ─── Gateway node ──────────────────────────────────────────────────── */}
        <g
          style={{ cursor: 'pointer' }}
          onClick={() => handleSelect('gateway', 'gateway')}
          onMouseEnter={() => setHovered('gateway')}
          onMouseLeave={() => setHovered(null)}
        >
          {/* Outer pulse ring */}
          <circle cx={GATEWAY.x} cy={GATEWAY.y} r={20} fill="rgba(14,165,233,0.1)" />
          <circle cx={GATEWAY.x} cy={GATEWAY.y} r={11}  fill="var(--cyan)" opacity={selected === 'gateway' ? 1 : 0.9}
            stroke={selected === 'gateway' ? '#fff' : 'none'} strokeWidth={2} />

          {/* Label */}
          <text x={GATEWAY.x} y={GATEWAY.y + 36} textAnchor="middle"
            fontSize={12} fill="var(--cyan)" fontFamily="JetBrains Mono, monospace" fontWeight="800">
            {GATEWAY.label}
          </text>
          <text x={GATEWAY.x} y={GATEWAY.y + 52} textAnchor="middle"
            fontSize={10} fill="var(--muted2)" fontFamily="JetBrains Mono, monospace">
            {GATEWAY.sub}
          </text>
          {/* "Entry point" hint */}
          <text x={GATEWAY.x} y={GATEWAY.y - 24} textAnchor="middle"
            fontSize={10} fill="var(--muted)" fontFamily="JetBrains Mono, monospace">
            ← traffic ingress
          </text>
        </g>

        {/* ─── Endpoint nodes ────────────────────────────────────────────────── */}
        {ENDPOINTS.map((ep, i) => {
          const color  = EP_COLORS[i % EP_COLORS.length]
          const ms     = liveMs[ep.id] || ep.ms
          const isErr  = !ep.ok && running
          const isSel  = selected === ep.id
          const isDim  = hovered && !relatedIds?.has(ep.id)
          const dotClr = isErr ? 'var(--red)' : color
          const latClr = ms > 500 ? 'var(--red)' : ms > 300 ? 'var(--amber)' : 'var(--green)'

          return (
            <g key={ep.id}
              style={{ cursor: 'pointer', opacity: isDim ? 0.15 : 1, transition: 'opacity 0.2s' }}
              onClick={() => handleSelect(ep.id, 'endpoint')}
              onMouseEnter={() => setHovered(ep.id)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Selection ring */}
              {isSel && <circle cx={ep.x} cy={ep.y} r={24} fill="none" stroke={dotClr} strokeWidth={2} strokeDasharray="4 3" strokeOpacity={0.7} />}
              {/* Backdrop */}
              <circle cx={ep.x} cy={ep.y} r={14} fill={dotClr} opacity={0.1} />
              {/* Dot */}
              <circle cx={ep.x} cy={ep.y} r={10} fill={dotClr} opacity={0.95}
                stroke={isSel ? '#fff' : 'none'} strokeWidth={1.5} />

              {/* Endpoint name — bigger, clear */}
              <text x={ep.x + 20} y={ep.y + 4}
                fontSize={13} fill={isErr ? 'var(--red)' : isSel ? 'var(--text)' : 'var(--text2)'}
                fontFamily="JetBrains Mono, monospace" fontWeight="700">
                {ep.label}
              </text>
              {/* Description */}
              <text x={ep.x + 20} y={ep.y + 20}
                fontSize={11} fill="var(--muted2)"
                fontFamily="Inter, sans-serif">
                {ep.desc}
              </text>
              {/* Latency badge */}
              <rect x={ep.x + 20} y={ep.y + 26} width={68} height={18} rx={3}
                fill={`${latClr}18`} stroke={`${latClr}40`} strokeWidth={1} />
              <text x={ep.x + 54} y={ep.y + 39} textAnchor="middle"
                fontSize={10} fill={latClr} fontFamily="JetBrains Mono, monospace" fontWeight="700">
                {ms}ms
              </text>
              {/* Error flash */}
              {isErr && (
                <circle cx={ep.x + 8} cy={ep.y - 8} r={4.5} fill="var(--red)"
                  style={{ animation: 'blink 0.8s step-end infinite' }} />
              )}
            </g>
          )
        })}

        {/* ─── Backend nodes ─────────────────────────────────────────────────── */}
        {BACKENDS.map(be => {
          const isSel  = selected === be.id
          const isDim  = hovered && !relatedIds?.has(be.id)
          const hclr   = be.health < 40 ? 'var(--red)' : be.health < 65 ? 'var(--amber)' : 'var(--green)'

          return (
            <g key={be.id}
              style={{ cursor: 'pointer', opacity: isDim ? 0.15 : 1, transition: 'opacity 0.2s' }}
              onClick={() => handleSelect(be.id, 'backend')}
              onMouseEnter={() => setHovered(be.id)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Pulse ring (degraded backends) */}
              {be.warn && (
                <circle cx={be.x} cy={be.y} r={28} fill="none" stroke={be.color}
                  strokeWidth={1} strokeOpacity={0.15}
                  style={{ animation: 'pulse-ring 2s ease-out infinite' }} />
              )}
              {isSel && <circle cx={be.x} cy={be.y} r={26} fill="none" stroke={be.color} strokeWidth={2} strokeDasharray="4 3" strokeOpacity={0.7} />}

              {/* Background halo */}
              <circle cx={be.x} cy={be.y} r={20} fill={be.color} opacity={0.1} />
              {/* Main circle */}
              <circle cx={be.x} cy={be.y} r={13} fill={be.color} opacity={0.9}
                stroke={isSel ? '#fff' : 'none'} strokeWidth={2} />

              {/* Warning indicator */}
              {be.warn && (
                <circle cx={be.x + 10} cy={be.y - 10} r={5} fill="var(--red)"
                  style={{ animation: 'blink 1s step-end infinite' }} />
              )}

              {/* Labels */}
              <text x={be.x + 24} y={be.y + 2}
                fontSize={14} fill={be.color}
                fontFamily="Inter, sans-serif" fontWeight="800">{be.label}</text>
              <text x={be.x + 24} y={be.y + 19}
                fontSize={11} fill="var(--muted2)"
                fontFamily="JetBrains Mono, monospace">{be.sub}</text>

              {/* Health bar */}
              <rect x={be.x + 24} y={be.y + 27} width={120} height={7} rx={3.5} fill="#151e30" />
              <rect x={be.x + 24} y={be.y + 27} width={be.health * 1.2} height={7} rx={3.5}
                fill={hclr} opacity={0.8} />
              <text x={be.x + 152} y={be.y + 34}
                fontSize={10} fill={hclr} fontFamily="JetBrains Mono, monospace" fontWeight="600">{be.health}%</text>
            </g>
          )
        })}

        {/* ─── Bottom legend ──────────────────────────────────────────────────── */}
        <g transform={`translate(16, ${H - 42})`}>
          {/* Section title */}
          <text x={0} y={0} fontSize={11} fill="var(--cyan)" fontFamily="JetBrains Mono, monospace" fontWeight="800" letterSpacing="0.08em">MAP LEGEND</text>

          {/* Healthy */}
          <circle cx={8}   cy={20} r={8}  fill="var(--cyan)" opacity={0.95} />
          <text x={22}  y={24} fontSize={12} fill="var(--muted2)" fontFamily="Inter, sans-serif" fontWeight="600">Healthy</text>

          {/* Degraded */}
          <circle cx={128} cy={20} r={8}  fill="var(--red)" opacity={0.95} />
          <text x={142} y={24} fontSize={12} fill="var(--muted2)" fontFamily="Inter, sans-serif" fontWeight="600">Degraded</text>

          {/* Warning */}
          <circle cx={258} cy={20} r={8}  fill="var(--amber)" opacity={0.95} />
          <text x={272} y={24} fontSize={12} fill="var(--muted2)" fontFamily="Inter, sans-serif" fontWeight="600">Warning</text>

          {/* Packet */}
          <circle cx={388} cy={20} r={6}  fill="var(--green)" opacity={0.95} />
          <text x={402} y={24} fontSize={12} fill="var(--muted2)" fontFamily="Inter, sans-serif" fontWeight="600">Active requests</text>

          {/* Controls hint */}
          <text x={552} y={24} fontSize={11} fill="var(--muted3)" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            [ scroll=zoom · drag=pan · click=inspect ]
          </text>
        </g>
      </svg>

      {/* ── Node detail panel ── */}
      {(selEp || selBe || selGw) && (
        <NodeDetail
          node={selEp || selBe || GATEWAY}
          type={selType}
          ms={selEp ? liveMs[selEp.id] : undefined}
          history={selEp ? history[selEp.id] : undefined}
          onClose={() => { setSelected(null); setSelType(null) }}
        />
      )}
    </div>
  )
}
