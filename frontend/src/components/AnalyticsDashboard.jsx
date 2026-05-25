import { useState, useMemo, useEffect } from 'react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, BarChart, Bar, Cell
} from 'recharts'
import MetricsChart from './MetricsChart.jsx'
import ErrorHeatmap from './ErrorHeatmap.jsx'

// Helper for generating custom throughput data
function generateThroughputData(spike = false) {
  const times = ['19:20', '19:24', '19:28', '19:32', '19:36', '19:40', '19:44', '19:48', '19:52']
  return times.map((t, idx) => {
    const isRecent = idx >= times.length - 2
    return {
      time: t,
      auth: +(Math.random() * 40 + 180).toFixed(0),
      orders: spike && isRecent ? +(Math.random() * 100 + 40).toFixed(0) : +(Math.random() * 50 + 130).toFixed(0),
      payments: spike && isRecent ? +(Math.random() * 20 + 10).toFixed(0) : +(Math.random() * 30 + 50).toFixed(0),
      analytics: +(Math.random() * 15 + 25).toFixed(0),
    }
  })
}

// Telemetry KPI Card subcomponent
function TelemetryCard({ title, val, max, unit, desc, progress, color, glow }) {
  return (
    <div style={{
      background: 'var(--bg2)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '16px 20px',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.2s',
    }} className="card-hover">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{title}</span>
        <span style={{
          fontSize: 12, padding: '2px 8px', borderRadius: 4,
          background: `rgba(${glow}, 0.1)`, color, border: `1px solid rgba(${glow}, 0.25)`,
          fontFamily: 'JetBrains Mono, monospace', fontWeight: 600
        }}>NOMINAL</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 8 }}>
        <span style={{ fontSize: 32, fontWeight: 800, color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>{val}</span>
        <span style={{ fontSize: 14, color: 'var(--muted2)', fontWeight: 600 }}>{unit}</span>
      </div>
      {progress !== undefined && (
        <div style={{ width: '100%', height: 4, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden', marginBottom: 8 }}>
          <div style={{
            width: `${(progress / max) * 100}%`,
            height: '100%',
            background: color,
            borderRadius: 2,
            transition: 'width 0.8s ease'
          }} />
        </div>
      )}
      <div style={{ fontSize: 12, color: 'var(--muted2)', fontFamily: 'Inter, sans-serif' }}>{desc}</div>
    </div>
  )
}

export default function AnalyticsDashboard({ running, metrics, incidents }) {
  const [timeframe, setTimeframe] = useState('1h')
  const [sqlSpike, setSqlSpike] = useState(false)
  const throughputData = useMemo(() => generateThroughputData(running), [running])

  // Trigger SQL slow queries when pipeline is running
  useEffect(() => {
    if (running) {
      setSqlSpike(true)
    } else {
      setSqlSpike(false)
    }
  }, [running])

  // Simulated Database query log
  const slowQueries = [
    {
      id: 1,
      query: 'SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC',
      duration: sqlSpike ? '4,210 ms' : '88 ms',
      status: sqlSpike ? 'CRITICAL' : 'OPTIMIZED',
      color: sqlSpike ? 'var(--red)' : 'var(--green)',
      bg: sqlSpike ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.06)',
      notes: sqlSpike ? 'Missing index on orders(customer_id) • Full Table Scan' : 'Uses idx_orders_customer_id'
    },
    {
      id: 2,
      query: 'UPDATE payments SET status = $1 WHERE transaction_id = $2',
      duration: sqlSpike ? '1,842 ms' : '45 ms',
      status: sqlSpike ? 'WARNING' : 'OPTIMIZED',
      color: sqlSpike ? 'var(--amber)' : 'var(--green)',
      bg: sqlSpike ? 'rgba(245,158,11,0.06)' : 'rgba(16,185,129,0.06)',
      notes: sqlSpike ? 'Lock Wait Timeout • Row locked by concurrent write' : 'Primary index lookup'
    },
    {
      id: 3,
      query: 'SELECT SUM(amount) FROM order_items JOIN products ON products.id = order_items.product_id',
      duration: '671 ms',
      status: 'SLOW_WARN',
      color: 'var(--amber)',
      bg: 'rgba(245,158,11,0.06)',
      notes: 'Unindexed JOIN on products • Cache bypass'
    },
    {
      id: 4,
      query: 'SELECT session_data FROM auth_sessions WHERE token = $1',
      duration: '8 ms',
      status: 'OPTIMIZED',
      color: 'var(--green)',
      bg: 'rgba(16,185,129,0.06)',
      notes: 'Hits memory indexes (In-memory cached)'
    }
  ]

  // Endpoint SLA metrics list
  const endpointSlas = [
    { name: '/api/auth',     sla: '99.98%', rps: '210 rps', latency: '88ms',  status: 'Nominal',  color: 'var(--green)' },
    { name: '/api/orders',   sla: running ? '89.43%' : '99.85%', rps: '143 rps', latency: running ? '407ms' : '134ms', status: running ? 'Breached' : 'Nominal', color: running ? 'var(--red)' : 'var(--green)' },
    { name: '/api/payments', sla: running ? '82.11%' : '98.92%', rps: '62 rps',  latency: running ? '242ms' : '298ms', status: running ? 'Breached' : 'Nominal', color: running ? 'var(--red)' : 'var(--green)' },
    { name: '/api/users',    sla: '99.92%', rps: '180 rps', latency: '112ms', status: 'Nominal',  color: 'var(--green)' },
    { name: '/api/analytics',sla: '97.80%', rps: '40 rps',  latency: '671ms', status: 'Degraded', color: 'var(--amber)' },
    { name: '/api/search',   sla: '99.95%', rps: '312 rps', latency: '65ms',  status: 'Nominal',  color: 'var(--green)' }
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 24 }}>
      
      {/* ── Filter / Controller bar ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 18px', background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: 10, flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Telemetry & Analytics Panel</span>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)',
            padding: '2px 10px', borderRadius: 6
          }}>
            <div className="live-dot" style={{ width: 6, height: 6 }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)', fontFamily: 'JetBrains Mono, monospace' }}>INGESTION LIVE</span>
          </div>
        </div>
        
        {/* Timeframe picker */}
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg3)', padding: 3, borderRadius: 6, border: '1px solid var(--border)' }}>
          {[
            { id: '1h',  label: '1H' },
            { id: '6h',  label: '6H' },
            { id: '24h', label: '24H' },
            { id: '7d',  label: '7D' },
          ].map(tf => (
            <button
              key={tf.id}
              onClick={() => setTimeframe(tf.id)}
              style={{
                background: timeframe === tf.id ? 'rgba(14,165,233,0.1)' : 'transparent',
                border: timeframe === tf.id ? '1px solid rgba(14,165,233,0.2)' : '1px solid transparent',
                color: timeframe === tf.id ? 'var(--cyan)' : 'var(--muted2)',
                fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 4,
                cursor: 'pointer', fontFamily: 'JetBrains Mono, monospace',
                transition: 'all 0.15s'
              }}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Top Charts (Side by Side Grid) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <MetricsChart spike={running} />
        <ErrorHeatmap running={running} />
      </div>

      {/* ── Telemetry KPI Core Metrics ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <TelemetryCard
          title="Cluster Hardware Load"
          val={running ? '84' : '47'}
          max={100}
          unit="%"
          desc="Distributed worker load on AWS k8s prod tier"
          progress={running ? 84 : 47}
          color={running ? 'var(--amber)' : 'var(--green)'}
          glow={running ? '255,179,0' : '0,255,157'}
        />
        <TelemetryCard
          title="Redis Cache Hit Ratio"
          val="94.2"
          max={100}
          unit="%"
          desc="Cache hits for orders/search/products read endpoints"
          progress={94.2}
          color="var(--cyan)"
          glow="0,212,255"
        />
        <TelemetryCard
          title="DB Connection Pools"
          val={running ? '196' : '38'}
          max={200}
          unit="/ 200"
          desc="Active pg-bouncer transactional pools allocated"
          progress={running ? 196 : 38}
          color={running ? 'var(--red)' : 'var(--cyan)'}
          glow={running ? '255,61,90' : '0,212,255'}
        />
      </div>

      {/* ── Enhanced Bottom Grid (Slow SQL Queries & SLA Breakdown) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 12 }}>
        
        {/* Left Column: Database Slow Query Analyzer */}
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)' }}>Database Slow Query Analyzer</span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>Real-time slow query transaction logs matching pg-stat-activity</span>
            </div>
            <span style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', color: 'var(--muted)', background: 'var(--bg3)', padding: '3px 8px', borderRadius: 4, border: '1px solid var(--border)' }}>
              Target: pg-prod-cluster
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowX: 'auto' }}>
            {slowQueries.map(q => (
              <div key={q.id} style={{
                background: 'var(--bg3)', border: '1px solid var(--border2)',
                borderRadius: 8, padding: '12px 14px', position: 'relative'
              }}>
                {/* Query Header info */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{
                    fontSize: 11, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace',
                    background: q.bg, color: q.color, padding: '2px 8px', borderRadius: 4,
                    border: `1px solid rgba(${q.color === 'var(--red)' ? '255,61,90' : q.color === 'var(--amber)' ? '255,179,0' : '0,255,157'}, 0.2)`
                  }}>{q.status}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: q.color }}>
                    Duration: {q.duration}
                  </span>
                </div>
                
                {/* Query code block */}
                <pre style={{
                  background: 'var(--bg)', border: '1px solid var(--border)',
                  borderRadius: 6, padding: '8px 10px', fontSize: 13, color: 'var(--text2)',
                  fontFamily: 'JetBrains Mono, monospace', overflowX: 'auto', marginBottom: 6,
                  whiteSpace: 'pre-wrap', wordBreak: 'break-all'
                }}>{q.query}</pre>
                
                {/* Diagnostic notes */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11, color: 'var(--amber)' }}>🔍 Diagnosis:</span>
                  <span style={{ fontSize: 12, color: 'var(--muted3)', fontFamily: 'Inter, sans-serif' }}>{q.notes}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Endpoint SLA & Performance Grid */}
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)' }}>Endpoint SLA & SLA Breakdown</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Compliance to target 99.9% uptime and &lt; 300ms SLA</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {endpointSlas.map(ep => (
              <div key={ep.name} style={{
                background: 'var(--bg3)', border: '1px solid var(--border2)',
                borderRadius: 8, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                transition: 'all 0.15s'
              }} className="card-hover">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text)' }}>{ep.name}</span>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{ep.rps}</span>
                    <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>•</span>
                    <span style={{ fontSize: 11, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace' }}>P95: {ep.latency}</span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: ep.color }}>{ep.sla}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: ep.color }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: ep.color }}>{ep.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  )
}
