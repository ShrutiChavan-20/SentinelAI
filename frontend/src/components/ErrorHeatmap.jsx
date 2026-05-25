import { useMemo } from 'react'

const SERVICES = ['auth', 'payments', 'users', 'orders', 'products', 'notifications']
const HOURS = 48

function getColor(val) {
  if (val === 0) return 'var(--bg)'
  if (val < 0.03) return '#14532d'
  if (val < 0.08) return '#166534'
  if (val < 0.15) return '#854d0e'
  if (val < 0.30) return '#b45309'
  if (val < 0.50) return '#dc2626'
  return '#ef4444'
}

function generateHeatmap(running) {
  return SERVICES.map(svc => ({
    name: svc,
    cells: Array.from({ length: HOURS }, (_, i) => {
      const isRecent = i > HOURS - 8
      const isPayments = svc === 'payments'
      const isHighlight = isPayments && isRecent && running
      if (isHighlight) return 0.5 + Math.random() * 0.5
      if (isPayments && i > HOURS - 15) return 0.15 + Math.random() * 0.2
      if (svc === 'orders' && i > HOURS - 10 && running) return 0.08 + Math.random() * 0.12
      return Math.random() * 0.06
    }),
  }))
}

export default function ErrorHeatmap({ running }) {
  const data = useMemo(() => generateHeatmap(running), [running])

  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '14px 16px' }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em',
        textTransform: 'uppercase', color: 'var(--muted2)', marginBottom: 12 }}>
        Error Heatmap (48h)
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {data.map(row => (
          <div key={row.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, color: 'var(--muted)',
              fontFamily: 'JetBrains Mono, monospace',
              width: 80, flexShrink: 0 }}>{row.name}</span>
            <div style={{ display: 'flex', gap: 2, flex: 1 }}>
              {row.cells.map((val, i) => (
                <div key={i} style={{
                  flex: 1, height: 14, borderRadius: 2,
                  background: getColor(val),
                  transition: 'background 0.3s',
                  minWidth: 0,
                }} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10, justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 9, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>low</span>
        {['#14532d','#166534','#854d0e','#b45309','#dc2626','#ef4444'].map(c => (
          <div key={c} style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
        ))}
        <span style={{ fontSize: 9, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>high</span>
      </div>
    </div>
  )
}
