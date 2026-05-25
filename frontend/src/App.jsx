import { useEffect, useState, useCallback, useRef } from 'react'
import Topbar        from './components/Topbar.jsx'
import Sidebar       from './components/Sidebar.jsx'
import KpiRow        from './components/KpiRow.jsx'
import MetricsChart  from './components/MetricsChart.jsx'
import ErrorHeatmap  from './components/ErrorHeatmap.jsx'
import TopologyMap   from './components/TopologyMap.jsx'
import IncidentsTable from './components/IncidentsTable.jsx'
import AgentNetwork  from './components/AgentNetwork.jsx'
import SreConsole    from './components/SreConsole.jsx'
import AiAssistant, { INITIAL_MSG } from './components/AiAssistant.jsx'
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx'
import SelfHealing from './components/SelfHealing.jsx'
import { useAgentPipeline } from './hooks/useAgentPipeline.js'
import LandingPage from './components/LandingPage.jsx'

// ── Toast notification system ────────────────────────────────────────────────
function ToastContainer({ toasts, onDismiss }) {
  return (
    <div style={{
      position: 'fixed', bottom: 20, right: 20,
      zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8,
      pointerEvents: 'none',
    }}>
      {toasts.map(t => (
        <div
          key={t.id}
          style={{
            background: t.type === 'error' ? 'rgba(255,61,90,0.15)' : t.type === 'warn' ? 'rgba(255,179,0,0.12)' : 'rgba(0,212,255,0.1)',
            border: `1px solid ${t.type === 'error' ? 'rgba(255,61,90,0.35)' : t.type === 'warn' ? 'rgba(255,179,0,0.3)' : 'rgba(0,212,255,0.25)'}`,
            borderRadius: 10, padding: '12px 16px',
            display: 'flex', alignItems: 'flex-start', gap: 10,
            backdropFilter: 'blur(12px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            animation: 'toast-in 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
            minWidth: 280, maxWidth: 380,
            pointerEvents: 'all',
          }}
        >
          <span style={{ fontSize: 18, flexShrink: 0 }}>{t.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>{t.title}</div>
            <div style={{ fontSize: 13, color: 'var(--muted2)' }}>{t.body}</div>
          </div>
          <button onClick={() => onDismiss(t.id)} style={{
            background: 'none', border: 'none', color: 'var(--muted)',
            cursor: 'pointer', fontSize: 18, padding: 0, flexShrink: 0, lineHeight: 1,
          }}>×</button>
        </div>
      ))}
    </div>
  )
}

// ── Grid view for topology tab ───────────────────────────────────────────────
function EndpointGrid({ running }) {
  const endpoints = [
    { id: 'auth',      label: '/api/auth',      ms: 88,  rps: 210, ok: true,  errRate: 0.1, backend: 'db-replica-02'    },
    { id: 'users',     label: '/api/users',      ms: 112, rps: 180, ok: true,  errRate: 0.2, backend: 'db-replica-02'    },
    { id: 'orders',    label: '/api/orders',     ms: 407, rps: 143, ok: !running, errRate: running ? 8.7 : 2.1, backend: 'db-replica-02' },
    { id: 'products',  label: '/api/products',   ms: 319, rps: 97,  ok: true,  errRate: 0.5, backend: 'redis-cache-prod' },
    { id: 'payments',  label: '/api/payments',   ms: 242, rps: 62,  ok: !running, errRate: running ? 12.3 : 8.7, backend: 'redis-cache-prod' },
    { id: 'analytics', label: '/api/analytics',  ms: 671, rps: 40,  ok: true,  errRate: 1.2, backend: 'pg-cluster-prod'  },
    { id: 'search',    label: '/api/search',     ms: 65,  rps: 312, ok: true,  errRate: 0.0, backend: 'redis-cache-prod' },
    { id: 'notif',     label: '/api/notif',      ms: 200, rps: 88,  ok: true,  errRate: 0.3, backend: 'db-replica-02'    },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, padding: 14 }}>
      {endpoints.map(ep => {
        const color = ep.ok ? (ep.ms > 400 ? 'var(--amber)' : 'var(--green)') : 'var(--red)'
        return (
          <div key={ep.id} className="card-hover" style={{
            background: ep.ok ? 'var(--bg3)' : 'rgba(255,61,90,0.06)',
            border: `1px solid ${ep.ok ? 'var(--border)' : 'rgba(255,61,90,0.3)'}`,
            borderRadius: 8, padding: '12px 14px',
            boxShadow: !ep.ok ? '0 0 16px rgba(255,61,90,0.1)' : 'none',
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color, fontFamily: 'JetBrains Mono, monospace', marginBottom: 6 }}>{ep.label}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Row label="P95"     val={`${ep.ms}ms`}    color={ep.ms > 400 ? 'var(--amber)' : 'var(--text2)'} />
              <Row label="RPS"     val={`${ep.rps}`}     color="var(--cyan)" />
              <Row label="Errors"  val={`${ep.errRate}%`} color={ep.errRate > 5 ? 'var(--red)' : 'var(--green)'} />
              <Row label="Backend" val={ep.backend.split('-')[0]} color="var(--muted2)" />
            </div>
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}`, animation: !ep.ok ? 'blink 0.8s step-end infinite' : 'none' }} />
              <span style={{ fontSize: 12, color, fontWeight: 600 }}>{ep.ok ? (ep.ms > 400 ? 'Degraded' : 'Healthy') : 'Error'}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Row({ label, val, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>{label}</span>
      <span style={{ fontSize: 12, color, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>{val}</span>
    </div>
  )
}

// ── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const {
    agents, logs, incidents, metrics, running, activeIncident,
    runPipeline, reset, refreshMetrics, refreshIncidents, addLog,
  } = useAgentPipeline()

  const [viewMode, setViewMode] = useState('landing') // 'landing' | 'app'
  const [activeTab, setActiveTab]     = useState('dashboard')
  const [topoView, setTopoView]       = useState('topology')   // 'topology' | 'grid'
  const [toasts, setToasts]           = useState([])
  const [pageKey, setPageKey]         = useState(0)
  const [chatMessages, setChatMessages] = useState([INITIAL_MSG])
  const [healingState, setHealingState] = useState({
    mode: 'autonomous',
    active: false,
    scaleProgress: 0,
    replicas: 3,
    pods: ['orders-pod-1', 'orders-pod-2', 'orders-pod-3'],
    services: {
      auth: 'nominal',
      users: 'nominal',
      orders: 'nominal',
      payments: 'nominal',
      analytics: 'nominal',
    },
    rollback: {
      current: 'v2.4.1',
      target: 'v2.4.0',
      status: 'stable',
      progress: 0,
    },
    runbooks: [
      { id: 1, name: 'Flush pg-bouncer connection pool locks', done: false },
      { id: 2, name: 'Hot-deploy DB SQL index correction', done: false },
      { id: 3, name: 'Purge payments redis cache namespace', done: false },
      { id: 4, name: 'Verify microservice health check probe', done: false },
    ],
  })
  const selfHealingTimers             = useRef([])
  const prevRunning                   = useRef(false)

  const addToast = useCallback((toast) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, ...toast }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Boot logs
  useEffect(() => {
    const msgs = [
      ['ok',    '[system] SentinelX v2.0 booted — 6 agents initialized'],
      ['agent', '[MONITORING] Attached to log stream — scanning 8 endpoints'],
      ['info',  '[monitor] /api/auth → 200 · 88ms'],
      ['info',  '[monitor] /api/users → 200 · 112ms'],
      ['warn',  '[monitor] /api/payments → 200 · 298ms (elevated)'],
      ['info',  '[monitor] /api/orders → 200 · 134ms'],
      ['ok',    '[system] Baseline established. Monitoring active.'],
      ['info',  '[memory] ChromaDB: 3 previous incidents loaded'],
    ]
    msgs.forEach(([type, msg], i) => {
      setTimeout(() => addLog(type, msg), i * 350)
    })
    refreshMetrics()
    refreshIncidents()
  }, [])

  // Poll metrics
  useEffect(() => {
    const id = setInterval(() => refreshMetrics(), 10000)
    return () => clearInterval(id)
  }, [])

  // Handle Self-Healing Automation Sequence
  useEffect(() => {
    if (running) {
      // Clear any pending timers first before triggering a new sequence
      selfHealingTimers.current.forEach(clearTimeout)

      setHealingState(prev => ({
        ...prev,
        active: true,
        services: {
          auth: 'nominal',
          users: 'nominal',
          orders: 'unhealthy',
          payments: 'degraded',
          analytics: 'nominal',
        },
        rollback: {
          current: 'v2.4.1',
          target: 'v2.4.0',
          status: 'triggered',
          progress: 10,
        },
        runbooks: prev.runbooks.map(r => ({ ...r, done: false })),
        scaleProgress: 10,
        replicas: 3,
      }))
      addLog('warn', '[HEALER] Monitoring anomaly triggered. Autonomous self-healing sequence active.')

      // T+2.5s: Scale out pods
      const t1 = setTimeout(() => {
        setHealingState(prev => ({
          ...prev,
          replicas: 6,
          scaleProgress: 100,
          pods: [...prev.pods, 'orders-pod-4', 'orders-pod-5', 'orders-pod-6'],
          runbooks: prev.runbooks.map((r, i) => i === 0 || i === 1 ? { ...r, done: true } : r),
        }))
        addLog('agent', '[HEALER] Kubernetes Auto-Scaler triggered: Scaling orders-service replica tier 3 -> 6 nodes...')
        addLog('ok', '[HEALER] Applied hot SQL index idx_orders_customer_id on pg-prod-cluster (duration: 0.8s)')
      }, 2500)

      // T+5.5s: Canary Rollback & Cache flusher
      const t2 = setTimeout(() => {
        setHealingState(prev => ({
          ...prev,
          rollback: {
            ...prev.rollback,
            status: 'rolling_back',
            progress: 50,
          },
          runbooks: prev.runbooks.map((r, i) => i === 2 ? { ...r, done: true } : r),
        }))
        addLog('agent', '[HEALER] Canary rollback initialized: Terminating v2.4.1 (Faulty) -> Promoting stable v2.4.0...')
        addLog('ok', '[HEALER] Purged stale Redis connection locks (212 instances evicted).')
      }, 5500)

      // T+8.5s: Reboot container and SLA normal recovery
      const t3 = setTimeout(() => {
        setHealingState(prev => ({
          ...prev,
          services: {
            auth: 'nominal',
            users: 'nominal',
            orders: 'nominal',
            payments: 'nominal',
            analytics: 'nominal',
          },
          rollback: {
            ...prev.rollback,
            status: 'complete',
            progress: 100,
          },
          runbooks: prev.runbooks.map(r => ({ ...r, done: true })),
        }))
        addLog('ok', '[HEALER] Rollback complete. Stable v2.4.0 routed to 100% orders traffic.')
        addLog('ok', '[HEALER] Microservice health probes returned 200 OK. Autonomous self-healing sequence COMPLETE.')
      }, 8500)

      selfHealingTimers.current = [t1, t2, t3]
    }
  }, [running])

  // Toast on incident trigger
  useEffect(() => {
    if (running && !prevRunning.current) {
      addToast({
        type: 'error',
        icon: '⚡',
        title: 'Incident Triggered',
        body: 'AI pipeline activated — 4 agents analyzing root cause…',
      })
    }
    if (!running && prevRunning.current) {
      addToast({
        type: 'ok',
        icon: '✓',
        title: 'Analysis Complete',
        body: 'Root cause identified. Check AI Agents tab for details.',
      })
    }
    prevRunning.current = running
  }, [running])

  // Keyboard shortcuts: 1-6 to switch tabs
  useEffect(() => {
    if (activeTab === 'assistant') return // Ignore global shortcuts when chatting in the assistant tab to prevent conflicts!
    const tabs = ['dashboard', 'incidents', 'agents', 'assistant', 'analytics', 'healing']
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const n = parseInt(e.key)
      if (n >= 1 && n <= 6) {
        setActiveTab(tabs[n - 1])
        setPageKey(k => k + 1)
      }
      if (e.key === ' ' && !running) {
        e.preventDefault()
        runPipeline('/api/orders', '5xx_burst')
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [running, runPipeline, activeTab])

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    setPageKey(k => k + 1)
  }

  // ── Dashboard View ─────────────────────────────────────────────────────────
  const dashboardView = (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: 10, height: '100%', overflow: 'hidden' }}>
      {/* Left column */}
      <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <KpiRow metrics={metrics} incidents={incidents} running={running} />

        {/* Side-by-Side Row — Vertically Taller & Long Topology (500px) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {/* Topology Panel (vertically long) */}
          <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid var(--border)', background: 'var(--bg3)', flexShrink: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--cyan)' }}>System Topology Map</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {['topology', 'grid'].map(v => (
                  <button key={v} onClick={() => setTopoView(v)} style={{
                    fontSize: 11, padding: '3px 10px', borderRadius: 4,
                    background: topoView === v ? 'rgba(0,212,255,0.1)' : 'transparent',
                    border: topoView === v ? '1px solid rgba(0,212,255,0.3)' : '1px solid var(--border)',
                    color: topoView === v ? 'var(--cyan)' : 'var(--muted)',
                    cursor: 'pointer', fontFamily: 'JetBrains Mono, monospace',
                    textTransform: 'capitalize', transition: 'all 0.15s',
                  }}>{v}</button>
                ))}
              </div>
            </div>
            <div style={{ height: 500, overflow: 'hidden' }}>
              {topoView === 'topology' ? (
                <TopologyMap running={running} />
              ) : (
                <div style={{ height: '100%', overflowY: 'auto' }}>
                  <EndpointGrid running={running} />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Stacked charts */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <MetricsChart spike={running} />
            <ErrorHeatmap running={running} />
          </div>
        </div>

        {/* Incidents */}
        <IncidentsTable incidents={incidents} onRefresh={refreshIncidents} />
      </div>

      {/* Right column — SRE Console */}
      <div style={{ borderLeft: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <SreConsole logs={logs} />
      </div>
    </div>
  )

  const agentsView = (
    <div style={{ overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
      <AgentNetwork agents={agents} activeIncident={activeIncident} />
      <div style={{ flex: 1, minHeight: 200 }}>
        <SreConsole logs={logs} />
      </div>
    </div>
  )

  const incidentsView = (
    <div style={{ overflowY: 'auto', padding: '16px', height: '100%' }}>
      <KpiRow metrics={metrics} incidents={incidents} running={running} />
      <IncidentsTable incidents={incidents} onRefresh={refreshIncidents} />
    </div>
  )

  const analyticsView = (
    <div style={{ overflowY: 'auto', padding: '16px', height: '100%' }}>
      <AnalyticsDashboard running={running} metrics={metrics} incidents={incidents} />
    </div>
  )

  const renderPage = () => {
    const pages = {
      dashboard: dashboardView,
      agents:    agentsView,
      incidents: incidentsView,
      analytics: analyticsView,
      healing: (
        <div style={{ overflowY: 'auto', padding: '16px', height: '100%' }}>
          <SelfHealing running={running} state={healingState} setState={setHealingState} />
        </div>
      ),
      assistant: (
        <div style={{ height: '100%', overflow: 'hidden' }}>
          <AiAssistant
            agents={agents}
            incidents={incidents}
            metrics={metrics}
            activeIncident={activeIncident}
            messages={chatMessages}
            setMessages={setChatMessages}
          />
        </div>
      ),
    }
    return pages[activeTab] || dashboardView
  }

  if (viewMode === 'landing') {
    return <LandingPage onLaunchDashboard={() => setViewMode('app')} />
  }

  return (
    <div style={{ display: 'grid', gridTemplateRows: '64px 1fr', height: '100vh', overflow: 'hidden', position: 'relative' }}>
      {/* Ambient background glows */}
      <div style={{
        position: 'fixed', top: '15%', left: '25%', width: 450, height: 450,
        background: 'rgba(0, 240, 255, 0.04)', borderRadius: '50%',
        filter: 'blur(100px)', pointerEvents: 'none', zIndex: -2,
        animation: 'spin-slow 25s linear infinite',
      }} />
      <div style={{
        position: 'fixed', bottom: '20%', right: '15%', width: 500, height: 500,
        background: 'rgba(189, 0, 255, 0.03)', borderRadius: '50%',
        filter: 'blur(120px)', pointerEvents: 'none', zIndex: -2,
        animation: 'spin-reverse 30s linear infinite',
      }} />
      <Topbar
        running={running}
        onInject={(ep, ft) => { runPipeline(ep, ft) }}
        onBackToLanding={() => setViewMode('landing')}
        onReset={() => {
          selfHealingTimers.current.forEach(clearTimeout)
          selfHealingTimers.current = []
          reset()
          refreshIncidents()
          setHealingState({
            mode: 'autonomous',
            active: false,
            scaleProgress: 0,
            replicas: 3,
            pods: ['orders-pod-1', 'orders-pod-2', 'orders-pod-3'],
            services: {
              auth: 'nominal',
              users: 'nominal',
              orders: 'nominal',
              payments: 'nominal',
              analytics: 'nominal',
            },
            rollback: {
              current: 'v2.4.1',
              target: 'v2.4.0',
              status: 'stable',
              progress: 0,
            },
            runbooks: [
              { id: 1, name: 'Flush pg-bouncer connection pool locks', done: false },
              { id: 2, name: 'Hot-deploy DB SQL index correction', done: false },
              { id: 3, name: 'Purge payments redis cache namespace', done: false },
              { id: 4, name: 'Verify microservice health check probe', done: false },
            ],
          })
        }}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', overflow: 'hidden', height: '100%' }}>
        <Sidebar
          agents={agents}
          metrics={metrics}
          incidents={incidents}
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />
        <main
          key={pageKey}
          className="page-enter"
          style={{
            overflow: 'hidden',
            padding: activeTab === 'assistant' ? 0 : 12,
          }}
        >
          {renderPage()}
        </main>
      </div>

      {/* Global toast notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Keyboard shortcuts hint */}
      <div style={{
        position: 'fixed', bottom: 14, left: '50%', transform: 'translateX(-50%)',
        fontSize: 12, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace',
        background: 'rgba(7,8,13,0.7)', border: '1px solid var(--border)',
        borderRadius: 6, padding: '4px 14px', backdropFilter: 'blur(8px)',
        pointerEvents: 'none', opacity: 0.7,
      }}>
        1–5 switch tabs · Space trigger incident
      </div>
    </div>
  )
}
