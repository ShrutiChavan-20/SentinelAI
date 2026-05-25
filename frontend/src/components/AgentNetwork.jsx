import { useState } from 'react'

const AGENT_CONFIG = [
  {
    id: 'monitoring',
    icon: '◉',
    name: 'Monitoring Agent',
    desc: 'Anomaly Detection',
    idleMsg: 'Scanning 8 endpoints every 30s',
    runMsg:  'Scanning log window for anomalies…',
    doneMsg: 'Anomaly confirmed · Error rate 8.7%',
    timing:  '2.1s',
    conf:    94,
    actions: ['Attached to log stream', 'Computing P95 baselines', 'Threshold: error_rate > 5%'],
  },
  {
    id: 'diagnosis',
    icon: '⬡',
    name: 'Diagnosis Agent',
    desc: 'Root Cause Analysis',
    idleMsg: 'Awaiting anomaly reports',
    runMsg:  'Analyzing logs via ELK correlation…',
    doneMsg: 'Root cause: DB connection pool exhaustion',
    timing:  '4.3s',
    conf:    91,
    actions: ['Pulled 847 log lines', 'Correlated across 8 endpoints', 'Identified: db-replica-02'],
  },
  {
    id: 'recommendation',
    icon: '◈',
    name: 'Recommendation Agent',
    desc: 'Fix Generation',
    idleMsg: 'Ready to generate fixes',
    runMsg:  'Generating ranked fix strategies…',
    doneMsg: 'Fix strategies generated · P0/P1/P2',
    timing:  '1.8s',
    conf:    96,
    actions: ['Matched pattern: missing index', 'Generated SQL remediation', 'Ranked 3 fixes by impact'],
  },
  {
    id: 'communication',
    icon: '◆',
    name: 'Communication Agent',
    desc: 'Alert Dispatch',
    idleMsg: 'Ready to dispatch alerts',
    runMsg:  'Sending alert to #incidents channel…',
    doneMsg: 'Alert dispatched · Incident created',
    timing:  '0.4s',
    conf:    100,
    actions: ['Discord embed formatted', 'Webhook sent to #incidents', 'Incident INC-001 created'],
  },
]

const EXTRA_AGENTS = [
  {
    id: 'selfheal',
    icon: '⚙',
    name: 'Self-Healing Agent',
    desc: 'Auto Remediation',
    status: 'standby',
    message: 'Awaiting approval: pgBouncer restart',
    timing:  null,
    conf:    null,
    actions: ['Remediation queued', 'Awaiting operator approval'],
  },
  {
    id: 'memory',
    icon: '◎',
    name: 'Memory Agent',
    desc: 'Knowledge Store',
    status: 'active',
    message: 'Indexed 3 new incidents in ChromaDB',
    timing:  null,
    conf:    null,
    actions: ['ChromaDB synced', '3 new vectors indexed', 'Similarity search ready'],
  },
]

const STATUS_MAP = {
  idle:    { label: 'active',     dotClass: 'agent-dot-active'     },
  running: { label: 'processing', dotClass: 'agent-dot-processing' },
  done:    { label: 'active',     dotClass: 'agent-dot-active'     },
  error:   { label: 'error',      dotClass: 'agent-dot-error'      },
  active:  { label: 'active',     dotClass: 'agent-dot-active'     },
  standby: { label: 'standby',    dotClass: 'agent-dot-standby'    },
}

const BADGE_COLORS = {
  active:     { bg: 'rgba(16,185,129,0.06)',  color: 'var(--green)', border: 'rgba(16,185,129,0.18)' },
  processing: { bg: 'rgba(245,158,11,0.06)',  color: 'var(--amber)', border: 'rgba(245,158,11,0.18)' },
  standby:    { bg: 'rgba(148,163,184,0.06)',   color: 'var(--muted2)',border: 'rgba(148,163,184,0.18)'  },
  error:      { bg: 'rgba(239,68,68,0.06)',  color: 'var(--red)',   border: 'rgba(239,68,68,0.18)'  },
}

// Pipeline flow SVG between the 4 main agents
function PipelineFlow({ agents }) {
  const steps = AGENT_CONFIG.map(cfg => {
    const state = agents[cfg.id] || { status: 'idle' }
    return { id: cfg.id, status: state.status }
  })
  const W = 600, H = 44

  return (
    <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', marginBottom: 16, overflow: 'visible' }}>
      {steps.map((s, i) => {
        const cx = 40 + i * 175
        const isRunning = s.status === 'running'
        const isDone    = s.status === 'done'
        const color = isRunning ? 'var(--amber)' : isDone ? 'var(--green)' : 'var(--border3)'
        const textColor = isRunning ? 'var(--amber)' : isDone ? 'var(--green)' : 'var(--muted)'
        const label = ['Monitor', 'Diagnose', 'Recommend', 'Communicate'][i]

        return (
          <g key={s.id}>
            {/* Connector line */}
            {i < steps.length - 1 && (
              <line
                x1={cx + 28} y1={H / 2}
                x2={cx + 147} y2={H / 2}
                stroke={isDone ? 'var(--green)' : 'var(--border)'}
                strokeWidth={isDone ? 2 : 1}
                strokeDasharray={isDone ? 'none' : '4 4'}
                style={isRunning ? { animation: 'flow-dash 0.5s linear infinite' } : {}}
                strokeOpacity={0.8}
              />
            )}
            {/* Node circle */}
            {isRunning && (
              <circle cx={cx} cy={H / 2} r={20} fill="none"
                stroke="var(--amber)" strokeWidth={1} strokeOpacity={0.3}
                style={{ animation: 'pulse-ring 1.5s ease-out infinite' }} />
            )}
            <circle cx={cx} cy={H / 2} r={14}
              fill={isRunning ? 'rgba(245,158,11,0.06)' : isDone ? 'rgba(16,185,129,0.06)' : 'var(--bg2)'}
              stroke={color} strokeWidth={1.5} />
            <text x={cx} y={H / 2 + 4} textAnchor="middle" fontSize={10}
              fill={color} fontFamily="JetBrains Mono, monospace" fontWeight="700">
              {isDone ? '✓' : isRunning ? '⟳' : (i + 1)}
            </text>
            {/* Step label */}
            <text x={cx} y={H - 4} textAnchor="middle" fontSize={11}
              fill={textColor} fontFamily="JetBrains Mono, monospace">{label}</text>
          </g>
        )
      })}
    </svg>
  )
}

function AgentCard({ cfg, state }) {
  const [expanded, setExpanded] = useState(false)
  const st  = STATUS_MAP[state.status]  || STATUS_MAP.idle
  const bc  = BADGE_COLORS[st.label]   || BADGE_COLORS.active
  const isRunning = state.status === 'running'
  const isDone    = state.status === 'done'

  let message = cfg.idleMsg
  if (isRunning)            message = cfg.runMsg
  else if (isDone)          message = state.message || cfg.doneMsg
  else if (state.status === 'error') message = 'Error — using rule-based fallback'

  return (
    <div
      style={{
        background: isRunning ? 'rgba(245,158,11,0.03)' : 'var(--bg3)',
        border: `1px solid ${isRunning ? 'rgba(245,158,11,0.25)' : isDone ? 'rgba(16,185,129,0.18)' : 'var(--border)'}`,
        borderRadius: 10, padding: '14px 16px',
        display: 'flex', flexDirection: 'column', gap: 8,
        transition: 'all 0.3s',
        boxShadow: 'none',
        cursor: 'pointer',
      }}
      onClick={() => setExpanded(e => !e)}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            fontSize: 19, color: isRunning ? 'var(--amber)' : isDone ? 'var(--green)' : 'var(--cyan)',
            animation: isRunning ? 'spin-slow 2s linear infinite' : 'none',
            display: 'inline-block',
          }}>{cfg.icon}</span>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{cfg.name}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{cfg.desc}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {cfg.timing && isDone && (
            <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{cfg.timing}</span>
          )}
          <span style={{
            fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
            padding: '3px 8px', borderRadius: 4, fontWeight: 600, letterSpacing: '0.05em',
            background: bc.bg, color: bc.color, border: `1px solid ${bc.border}`,
          }}>
            {st.label}
            {isRunning && <span className="blink" style={{ marginLeft: 4 }}>●</span>}
          </span>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{expanded ? '▴' : '▾'}</span>
        </div>
      </div>

      {/* Message */}
      <div style={{ fontSize: 14, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace' }}>{message}</div>

      {/* Confidence bar */}
      {cfg.conf && (isDone || isRunning) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ flex: 1, height: 3, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              width: `${isRunning ? 50 : cfg.conf}%`, height: '100%',
              background: isRunning ? 'var(--amber)' : 'var(--cyan)',
              borderRadius: 2, transition: 'width 0.6s ease',
            }} />
          </div>
          <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace', flexShrink: 0 }}>
            {isRunning ? '…' : `${cfg.conf}%`}
          </span>
        </div>
      )}

      {/* Expanded actions list */}
      {expanded && cfg.actions && (
        <div className="animate-in" style={{ borderTop: '1px solid var(--border)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {cfg.actions.map((a, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace' }}>
              <span style={{ color: isDone ? 'var(--green)' : isRunning && i === 1 ? 'var(--amber)' : 'var(--muted)', fontSize: 13 }}>
                {isDone ? '✓' : isRunning && i <= 1 ? '⟳' : '○'}
              </span>
              {a}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function AgentNetwork({ agents, activeIncident }) {
  const allMainAgents = AGENT_CONFIG.map(cfg => {
    const state = agents[cfg.id] || { status: 'idle', message: '' }
    return { cfg, state }
  })

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', letterSpacing: '0.02em' }}>AI Agent Network</div>
          <div style={{ fontSize: 13, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>
            6 agents · Multi-agent CrewAI orchestration · Click cards to expand
          </div>
        </div>
        <div style={{
          fontSize: 12, fontFamily: 'JetBrains Mono, monospace',
          padding: '4px 10px', borderRadius: 6,
          background: 'rgba(14,165,233,0.06)', border: '1px solid rgba(14,165,233,0.18)',
          color: 'var(--cyan)',
        }}>
          {Object.values(agents).filter(a => a.status === 'running').length > 0 ? '⟳ Pipeline Active' : '● Standby'}
        </div>
      </div>

      {/* Pipeline flow visualization */}
      <PipelineFlow agents={agents} />

      {/* Main 4 agents — 2x2 grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
        {allMainAgents.map(({ cfg, state }) => (
          <AgentCard key={cfg.id} cfg={cfg} state={state} />
        ))}
      </div>

      {/* Extra agents row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        {EXTRA_AGENTS.map(a => {
          const bc = BADGE_COLORS[a.status === 'active' ? 'active' : 'standby']
          return (
            <div key={a.id} style={{
              background: 'var(--bg3)', border: '1px solid var(--border)',
              borderRadius: 10, padding: '12px 14px',
              display: 'flex', flexDirection: 'column', gap: 6,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 17, color: 'var(--muted2)' }}>{a.icon}</span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text2)' }}>{a.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{a.desc}</div>
                  </div>
                </div>
                <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 4, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600, background: bc.bg, color: bc.color, border: `1px solid ${bc.border}` }}>{a.status}</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{a.message}</div>
            </div>
          )
        })}
      </div>

      {/* Reasoning chain */}
      <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 12 }}>
          Reasoning Chain — Last Diagnosis
        </div>
        {activeIncident ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { color: 'var(--cyan)',   icon: '→', label: 'Incident',  val: activeIncident.incident_id },
              { color: 'var(--amber)',  icon: '→', label: 'Severity',  val: (activeIncident.severity || '').toUpperCase() },
              { color: 'var(--purple)', icon: '→', label: 'Endpoint',  val: activeIncident.endpoint || '/api/orders' },
              { color: 'var(--green)',  icon: '→', label: 'Summary',   val: activeIncident.summary },
            ].filter(r => r.val).map((r, i) => (
              <div key={i} className="animate-in" style={{
                fontSize: 14, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace',
                lineHeight: 1.6, display: 'flex', gap: 8,
              }}>
                <span style={{ color: r.color, flexShrink: 0 }}>{r.icon}</span>
                <span style={{ color: 'var(--muted)' }}>{r.label}:</span>
                <span style={{ color: r.color, fontWeight: 600 }}>{r.val}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center', padding: '20px 0', fontFamily: 'JetBrains Mono, monospace' }}>
            ○ Run a diagnosis to see the AI reasoning chain
          </div>
        )}
      </div>
    </div>
  )
}
