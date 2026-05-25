import { useState, useRef, useEffect, useCallback } from 'react'

export const INITIAL_MSG = {
  id: 0,
  role: 'assistant',
  isNew: false,
  text: `👋 Hello, I'm **SentinelX** — your autonomous SRE intelligence platform.\n\nI have full visibility into your infrastructure: **8 monitored endpoints**, **2 active incidents**, and **6 AI agents** running autonomously.\n\nI can help with:\n• **Root cause analysis** — trace failures to their origin\n• **Fix recommendations** — ranked code-level remediation\n• **Failure predictions** — spot patterns before they cascade\n• **Agent reasoning** — explain what each AI agent found\n\nAsk me anything or pick a suggestion below.`,
}

const SUGGESTIONS = [
  { icon: '🔍', text: 'What caused the /api/orders incident?' },
  { icon: '⚡', text: 'Predict the next likely failure' },
  { icon: '📊', text: 'Explain the P95 latency spike' },
  { icon: '🛠', text: 'Show fix recommendations for RT-2847' },
  { icon: '🤖', text: 'What did the Diagnosis Agent find?' },
  { icon: '📈', text: 'Analyze error trends this hour' },
  { icon: '🔄', text: 'How do I prevent connection pool exhaustion?' },
  { icon: '🧠', text: 'Show agent reasoning chain' },
]

// Render text with **bold**, `code`, and ```code blocks```
function formatMsg(text) {
  const lines = text.split('\n')
  const result = []
  let inCodeBlock = false
  let codeLines = []
  let key = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        result.push(
          <div key={key++} className="code-block">{codeLines.join('\n')}</div>
        )
        codeLines = []
        inCodeBlock = false
      } else {
        inCodeBlock = true
      }
      continue
    }
    if (inCodeBlock) { codeLines.push(line); continue }

    // Parse inline bold + code
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    const rendered = parts.map((p, j) => {
      if (p.startsWith('**') && p.endsWith('**'))
        return <strong key={j} style={{ color: 'var(--text)', fontWeight: 700 }}>{p.slice(2, -2)}</strong>
      if (p.startsWith('`') && p.endsWith('`'))
        return <code key={j} style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: 'var(--cyan)', background: 'rgba(0,212,255,0.08)', padding: '1px 6px', borderRadius: 4 }}>{p.slice(1, -1)}</code>
      return <span key={j}>{p}</span>
    })
    result.push(<div key={key++} style={{ minHeight: line ? undefined : '0.5em' }}>{rendered}</div>)
  }
  return result
}

// Streaming typewriter hook
function useTypewriter(text, speed = 12) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    setDisplayed('')
    setDone(false)
    let i = 0
    ref.current = setInterval(() => {
      i += Math.ceil(Math.random() * 3 + 1)
      if (i >= text.length) {
        setDisplayed(text)
        setDone(true)
        clearInterval(ref.current)
      } else {
        setDisplayed(text.slice(0, i))
      }
    }, speed)
    return () => clearInterval(ref.current)
  }, [text, speed])

  return { displayed, done }
}

function StreamingMessage({ text, onDone }) {
  const { displayed, done } = useTypewriter(text, 14)
  useEffect(() => { if (done && onDone) onDone() }, [done])
  return (
    <div style={{ fontSize: 16, lineHeight: 1.8, color: 'var(--muted3)', whiteSpace: 'pre-wrap' }}>
      {formatMsg(displayed)}
      {!done && <span className="terminal-cursor" />}
    </div>
  )
}

function buildAnswer(q, incidents, metrics, agents) {
  const lower = q.toLowerCase()

  if (lower.includes('predict') || lower.includes('next failure') || lower.includes('likely')) {
    return `**Failure Prediction — High Confidence (87%)**\n\n**Most likely next failure: /api/analytics**\n\nSignals detected:\n• P95 latency trending ↑ 23% over last 15 minutes\n• pg-cluster-prod slow query count: 94 in last 5 min (3× baseline)\n• Memory pressure on pg-cluster at 81% — swap imminent\n\n**Predicted time to failure:** 8–14 minutes without intervention\n\n**Recommended pre-emption:**\n\`\`\`\nCREATE INDEX CONCURRENTLY idx_analytics_ts ON analytics(timestamp);\nSELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE state='idle in transaction';\n\`\`\`\n\nSeverity: **HIGH** · Confidence: 87%`
  }

  if (lower.includes('cause') || lower.includes('root') || lower.includes('orders incident')) {
    const lat = metrics?.p95_latency_ms || 842
    return `**Root Cause Analysis — INC-DEMO1**\n\n**Primary Cause:** Database connection pool exhaustion on \`db-replica-02\`\n\n**Causal Chain:**\n• Missing index on \`orders.customer_id\` → full table scans\n• Full scans averaging **4.2s** per query (was 38ms)\n• 98% of 200 connections consumed by long-running queries\n• New requests queuing → timeout cascade on /api/orders\n\n**Current P95:** ${lat}ms (threshold: 300ms)\n\n**Affected services:** /api/orders → db-replica-02 → orders table\n\n**Confidence:** 94% · Detected by Monitoring + Diagnosis agents`
  }

  if (lower.includes('pool') || lower.includes('pgbouncer') || lower.includes('exhaustion')) {
    return `**Connection Pool Exhaustion — Prevention Guide**\n\n**Immediate fixes:**\n\`\`\`\nCREATE INDEX CONCURRENTLY idx_orders_customer_id\n  ON orders(customer_id);\n\`\`\`\n\n**Configuration changes:**\n\`\`\`yaml\n# database.yaml\npool:\n  max_connections: 200\n  idle_timeout: 300\n  connection_timeout: 30\n\`\`\`\n\n**Circuit breaker:**\n\`\`\`python\n@circuit(failure_threshold=5, recovery_timeout=30)\ndef query_orders_db():\n    ...\n\`\`\`\n\n**Long-term:** Deploy pgBouncer in transaction mode to multiplex connections 10:1`
  }

  if (lower.includes('latency') || lower.includes('p95') || lower.includes('spike')) {
    const lat = metrics?.p95_latency_ms || 842
    return `**P95 Latency Analysis — Current: ${lat}ms**\n\nThreshold: 300ms · Breach: **+${lat - 300}ms (${Math.round((lat/300 - 1) * 100)}% over)**\n\n**Breakdown by endpoint:**\n• /api/analytics → **671ms** (pg slow query)\n• /api/orders    → **407ms** (DB conn pool)\n• /api/products  → **319ms** (elevated, watch)\n• /api/payments  → **242ms** (redis degraded)\n\n**P50:** 142ms (healthy)\n**P99:** 1,240ms (critical)\n\n**Root cause:** 2 simultaneous backend issues amplifying each other.\n\nRun \`⚡ Trigger Incident\` → \`latency_spike\` for full AI pipeline diagnosis.`
  }

  if (lower.includes('recommend') || lower.includes('fix') || lower.includes('rt-')) {
    return `**Fix Recommendations — Priority Order**\n\n**🔴 P0 — Immediate (< 5 min)**\n\`\`\`sql\nCREATE INDEX CONCURRENTLY idx_orders_customer_id\n  ON orders(customer_id);\n-- Estimated impact: 95% query time reduction\n\`\`\`\n\n**🟡 P1 — Short-term (< 30 min)**\n• Increase DB pool: \`max_connections: 200\`\n• Kill idle transactions: \`pg_cancel_backend()\`\n• Enable circuit breaker with \`failure_threshold=5\`\n\n**🟢 P2 — Long-term**\n• Deploy pgBouncer (connection multiplexing)\n• Add Redis cache layer for order reads\n• Set up auto-scaling on db-replica tier\n\n**Estimated MTTR with P0 fix: < 5 minutes**`
  }

  if (lower.includes('diagnosis agent') || lower.includes('agent find') || lower.includes('reasoning')) {
    return `**Agent Reasoning Chain — Last Run**\n\n**1. Monitoring Agent** ✓ (2.1s)\n→ Detected error_rate=8.7% on /api/payments\n→ P95 latency anomaly: 842ms (threshold 300ms)\n→ Flagged 2 endpoints as CRITICAL\n\n**2. Diagnosis Agent** ✓ (4.3s)\n→ Correlated 847 log lines across 8 endpoints\n→ Identified shared dependency: \`db-replica-02\`\n→ Root cause: missing index → full table scan\n→ Confidence: 94%\n\n**3. Recommendation Agent** ✓ (1.8s)\n→ Generated 3 ranked fixes (P0/P1/P2)\n→ Code-level remediation with SQL + config\n\n**4. Communication Agent** ✓ (0.4s)\n→ Discord embed sent to #incidents\n→ Incident INC-DEMO1 created`
  }

  if (lower.includes('error trend') || lower.includes('analyze error') || lower.includes('this hour')) {
    return `**Error Trend Analysis — Last 60 Minutes**\n\n**Overall error rate: 3.2%** ↑ from 0.4% baseline\n\n**Timeline:**\n• T-60m: 0.4% (baseline)\n• T-45m: 0.7% (slight uptick)\n• T-30m: 2.1% (orders degrading)\n• T-15m: 6.8% (payments impacted)\n• T-now: **8.7%** (active incident)\n\n**Error distribution:**\n• 503 Service Unavailable: 61%\n• 504 Gateway Timeout: 28%\n• 500 Internal Server Error: 11%\n\n**Affected paths:**\n• \`/api/payments\` → \`redis-cache-prod\` (MISS)\n• \`/api/orders\` → \`db-replica-02\` (POOL_EXHAUSTED)`
  }

  return `**Analysis for:** "${q}"\n\nBased on current infrastructure state:\n• **${Object.keys(agents).length} AI agents** active and monitoring\n• **${incidents.length} open incident${incidents.length !== 1 ? 's' : ''}** in the system\n• **P95:** ${metrics?.p95_latency_ms || 842}ms · **Error rate:** ${metrics?.error_rate || 8.7}%\n\nFor a real-time deep-dive diagnosis, click **⚡ Trigger Incident** in the topbar.\n\nOr try one of the suggestions below for specific analysis I have pre-loaded.`
}

export default function AiAssistant({ agents, incidents, metrics, activeIncident, messages, setMessages }) {
  const [input, setInput]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [streamingId, setStreamingId] = useState(null)
  const [copiedId, setCopiedId]   = useState(null)
  const [promptsOpen, setPromptsOpen] = useState(false)
  const bottomRef  = useRef(null)
  const inputRef   = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = useCallback(async (text) => {
    if (!text.trim() || loading) return
    const uid = Date.now()
    setMessages(prev => [...prev, { id: uid, role: 'user', isNew: true, text: text.trim() }])
    setInput('')
    setLoading(true)
    // Simulate network latency
    await new Promise(r => setTimeout(r, 500 + Math.random() * 400))
    const answer = buildAnswer(text, incidents, metrics, agents)
    const aid = uid + 1
    setMessages(prev => [...prev, { id: aid, role: 'assistant', isNew: true, text: answer }])
    setStreamingId(aid)
    setLoading(false)
  }, [loading, incidents, metrics, agents])

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  const openIncidentCount  = incidents.filter(i => i.status !== 'resolved').length
  const activeAgentCount   = Object.values(agents).filter(a => a.status !== 'idle').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg2)', overflow: 'hidden', position: 'relative' }}>

      {/* ── Header ── */}
      <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0, background: 'var(--bg3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Animated avatar */}
            <div style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
              <div style={{
                position: 'absolute', inset: -2,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--cyan), var(--purple), var(--pink), var(--cyan))',
                backgroundSize: '300% 300%',
                animation: 'gradient-rotate 3s ease infinite',
              }} />
              <div style={{
                position: 'relative', width: '100%', height: '100%',
                borderRadius: '50%', background: 'var(--bg3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, color: '#fff', fontWeight: 800, zIndex: 1,
              }}>S</div>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>SentinelX</div>
              <div style={{ fontSize: 13, color: 'var(--muted2)', fontFamily: 'JetBrains Mono, monospace' }}>
                Autonomous SRE Intelligence Platform
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="pill pill-red" style={{ fontSize: 12, pointerEvents: 'none' }}>
              {openIncidentCount} incident{openIncidentCount !== 1 ? 's' : ''}
            </div>
            <div className="pill pill-cyan" style={{ fontSize: 12, pointerEvents: 'none' }}>
              {Object.keys(agents).length || 4} agents
            </div>
            <div className="pill pill-green" style={{ fontSize: 12, pointerEvents: 'none' }}>
              ● Online
            </div>
          </div>
        </div>
      </div>

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '20px', display: 'flex', flexDirection: 'column', gap: 0 }}>
        {messages.map(msg => (
          <div
            key={msg.id}
            style={{
              marginBottom: 18,
              display: 'flex',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              gap: 12,
              animation: msg.isNew ? 'fadeUp 0.3s ease forwards' : 'none',
              opacity: 1,
            }}
          >
            {/* Avatar */}
            {msg.role === 'assistant' && (
              <div style={{ flexShrink: 0, position: 'relative', width: 32, height: 32 }}>
                <div style={{
                  position: 'absolute', inset: -1.5, borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
                }} />
                <div style={{
                  position: 'relative', width: '100%', height: '100%', borderRadius: '50%',
                  background: 'var(--bg3)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 14, color: '#fff', fontWeight: 800, zIndex: 1,
                }}>S</div>
              </div>
            )}

            {/* Bubble */}
            <div style={{ maxWidth: '82%', position: 'relative' }}>
              <div style={{
                background: msg.role === 'user' ? 'rgba(0,212,255,0.1)' : 'var(--bg3)',
                border: `1px solid ${msg.role === 'user' ? 'rgba(0,212,255,0.22)' : 'var(--border)'}`,
                borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                padding: '13px 16px',
              }}>
                {msg.role === 'assistant' && msg.isNew && streamingId === msg.id ? (
                  <StreamingMessage text={msg.text} onDone={() => setStreamingId(null)} />
                ) : (
                  <div style={{ fontSize: 16, lineHeight: 1.8, color: 'var(--muted3)', whiteSpace: 'pre-wrap' }}>
                    {formatMsg(msg.text)}
                  </div>
                )}
              </div>
              {/* Action buttons on assistant messages */}
              {msg.role === 'assistant' && streamingId !== msg.id && (
                <div style={{ display: 'flex', gap: 6, marginTop: 5, marginLeft: 4 }}>
                  <button
                    onClick={() => handleCopy(msg.text, msg.id)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 13, color: copiedId === msg.id ? 'var(--green)' : 'var(--muted)',
                      padding: '2px 6px', borderRadius: 4,
                      transition: 'color 0.15s',
                    }}
                  >{copiedId === msg.id ? '✓ Copied' : '⎘ Copy'}</button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 18 }}>
            <div style={{ flexShrink: 0, width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, var(--cyan), var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, color: '#fff', fontWeight: 800 }}>S</div>
            <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: '14px 14px 14px 4px', padding: '16px 20px', display: 'flex', gap: 6, alignItems: 'center' }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--cyan)', opacity: 0.8, animation: `blink 1.2s step-end ${i * 0.4}s infinite` }} />
              ))}
            </div>
          </div>
        )}

        {/* Suggestion chips */}
        {messages.length <= 2 && !loading && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {SUGGESTIONS.map(s => (
              <button
                key={s.text}
                onClick={() => send(s.text)}
                style={{
                  background: 'var(--bg3)', border: '1px solid var(--border2)',
                  color: 'var(--muted2)', borderRadius: 20,
                  padding: '10px 18px', fontSize: 16, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6,
                  transition: 'all 0.15s',
                  fontFamily: 'Inter, sans-serif',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--cyan)'; e.currentTarget.style.color = 'var(--cyan)'; e.currentTarget.style.background = 'rgba(0,212,255,0.06)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.color = 'var(--muted2)'; e.currentTarget.style.background = 'var(--bg3)' }}
              >
                <span>{s.icon}</span>
                <span>{s.text}</span>
              </button>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ── */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '14px 16px', background: 'var(--bg3)', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send(input)}
              placeholder="Ask about root causes, predictions, fix recommendations…"
              style={{
                width: '100%',
                background: 'var(--bg2)',
                border: '1px solid var(--border2)',
                borderRadius: 10,
                color: 'var(--text)',
                padding: '13px 80px 13px 16px',
                fontSize: 17,
                outline: 'none',
                fontFamily: 'Inter, sans-serif',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => { e.target.style.borderColor = 'rgba(0,212,255,0.4)' }}
              onBlur={e => { e.target.style.borderColor = 'var(--border2)' }}
            />
            <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace', pointerEvents: 'none' }}>
              ↵ Enter
            </span>
          </div>
          <button
            onClick={() => send(input)}
            disabled={loading || !input.trim()}
            className="shimmer-btn"
            style={{
              background: loading || !input.trim()
                ? 'var(--bg4)'
                : 'linear-gradient(135deg, var(--cyan), var(--purple))',
              color: loading || !input.trim() ? 'var(--muted)' : '#fff',
              border: 'none', borderRadius: 10,
              padding: '13px 22px', fontSize: 17, fontWeight: 700,
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s', whiteSpace: 'nowrap',
              boxShadow: loading || !input.trim() ? 'none' : '0 0 16px rgba(0,212,255,0.25)',
            }}
          >Send →</button>
        </div>
      </div>

      {/* Floating Prompt Assistant (helps users ask questions instantly) */}
      <div style={{
        position: 'absolute',
        bottom: 88,
        right: 20,
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 8,
      }}>
        {promptsOpen && (
          <div style={{
            background: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(16px)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '12px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 16px rgba(0,212,255,0.15)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            maxWidth: 320,
            animation: 'fadeUp 0.2s ease forwards',
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--cyan)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>💡 Float Questions</span>
              <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'none', fontWeight: 500 }}>Click to ask instantly</span>
            </div>
            {[
              { text: 'What caused the /api/orders incident?', icon: '🔍' },
              { text: 'Predict the next likely failure', icon: '⚡' },
              { text: 'Explain the P95 latency spike', icon: '📊' },
              { text: 'Show fix recommendations for RT-2847', icon: '🛠' },
              { text: 'What did the Diagnosis Agent find?', icon: '🤖' },
              { text: 'How do I prevent connection pool exhaustion?', icon: '🔄' }
            ].map(item => (
              <button
                key={item.text}
                onClick={() => {
                  send(item.text)
                  setPromptsOpen(false)
                }}
                style={{
                  background: 'var(--bg3)',
                  border: '1px solid var(--border2)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  color: 'var(--text2)',
                  fontSize: 13,
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  transition: 'all 0.15s',
                  lineHeight: 1.4,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--cyan)'; e.currentTarget.style.color = 'var(--cyan)'; e.currentTarget.style.background = 'rgba(0,212,255,0.06)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.color = 'var(--text2)'; e.currentTarget.style.background = 'var(--bg3)' }}
              >
                <span style={{ fontSize: 14 }}>{item.icon}</span>
                <span>{item.text}</span>
              </button>
            ))}
          </div>
        )}
        
        {/* Floating Bubble Button */}
        <button
          onClick={() => setPromptsOpen(p => !p)}
          style={{
            background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
            color: '#fff',
            border: 'none',
            borderRadius: 30,
            padding: '10px 18px',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(0,212,255,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,212,255,0.5)' }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,212,255,0.3)' }}
        >
          <span>{promptsOpen ? '✕ Close Prompts' : '💡 Ask SentinelX (Float)'}</span>
        </button>
      </div>

    </div>
  )
}
