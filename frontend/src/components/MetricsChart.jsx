import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, ComposedChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts'

function generatePoint(spike = false, t = new Date()) {
  const label = '-' + Math.floor((Date.now() - t) / 60000) + 'm'
  return {
    time: t.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
    payments:  spike ? +(Math.random() * 80 + 150).toFixed(0)  : +(Math.random() * 60 + 180).toFixed(0),
    analytics: spike ? +(Math.random() * 120 + 500).toFixed(0) : +(Math.random() * 100 + 520).toFixed(0),
    orders:    spike ? +(Math.random() * 60 + 400).toFixed(0)  : +(Math.random() * 60 + 380).toFixed(0),
  }
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg4)', border: '1px solid var(--border2)',
      borderRadius: 6, padding: '8px 12px', fontSize: 14 }}>
      <div style={{ color: 'var(--muted2)', marginBottom: 6,
        fontFamily: 'JetBrains Mono, monospace', fontSize: 13 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, marginBottom: 2,
          fontFamily: 'JetBrains Mono, monospace', fontSize: 13 }}>
          /{p.name}: <strong>{p.value}ms</strong>
        </div>
      ))}
    </div>
  )
}

const CustomLegend = ({ payload }) => (
  <div style={{ display: 'flex', gap: 16, justifyContent: 'flex-end',
    marginBottom: 4, fontSize: 13, fontFamily: 'JetBrains Mono, monospace' }}>
    {payload?.map(p => (
      <span key={p.value} style={{ color: p.color, display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{ display: 'inline-block', width: 20, height: 2, background: p.color,
          borderRadius: 1 }} />
        /{p.value}
      </span>
    ))}
  </div>
)

export default function MetricsChart({ spike = false }) {
  const [data, setData] = useState(() => {
    const now = Date.now()
    return Array.from({ length: 25 }, (_, i) =>
      generatePoint(false, new Date(now - (24 - i) * 60000))
    )
  })

  useEffect(() => {
    const id = setInterval(() => {
      setData(prev => [...prev.slice(-24), generatePoint(spike)])
    }, 2000)
    return () => clearInterval(id)
  }, [spike])

  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '14px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.1em',
          textTransform: 'uppercase', color: 'var(--muted2)' }}>Latency Trend (P95)</span>
        <span style={{
          fontSize: 12, padding: '3px 8px', borderRadius: 20,
          fontFamily: 'JetBrains Mono, monospace',
          background: spike ? 'rgba(255,61,90,0.12)' : 'rgba(0,255,157,0.08)',
          color: spike ? 'var(--red)' : 'var(--green)',
          border: spike ? '1px solid rgba(255,61,90,0.25)' : '1px solid rgba(0,255,157,0.2)',
        }}>
          {spike ? '⚠ Anomaly detected' : '● Normal'}
        </span>
      </div>

      <ResponsiveContainer width="100%" height={150}>
        <ComposedChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="time" tick={{ fill: '#4a5568', fontSize: 11,
            fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false} axisLine={false} interval={6} />
          <YAxis tick={{ fill: '#4a5568', fontSize: 11,
            fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false} axisLine={false}
            tickFormatter={v => `${v}ms`}
            domain={[0, spike ? 800 : 700]} />
          <Tooltip content={<CustomTooltip />} />
          <Legend content={<CustomLegend />} />
          <Line dataKey="payments"  stroke="var(--pink)" dot={false} strokeWidth={1.5}
            type="monotone" name="payments" />
          <Line dataKey="analytics" stroke="var(--amber)" dot={false} strokeWidth={1.5}
            type="monotone" name="analytics" />
          <Line dataKey="orders"    stroke="var(--cyan)" dot={false} strokeWidth={1.5}
            type="monotone" name="orders" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
