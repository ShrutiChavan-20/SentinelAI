import { useState, useCallback, useRef } from 'react'
import { streamPipeline, getMetrics, listIncidents } from '../utils/api'

const INITIAL_AGENTS = {
  monitoring:     { status: 'idle', message: 'Watching logs…'  },
  diagnosis:      { status: 'idle', message: 'Idle'            },
  recommendation: { status: 'idle', message: 'Idle'            },
  communication:  { status: 'idle', message: 'Idle'            },
}

export function useAgentPipeline() {
  const [agents, setAgents]         = useState(INITIAL_AGENTS)
  const [logs, setLogs]             = useState([])
  const [incidents, setIncidents]   = useState([])
  const [metrics, setMetrics]       = useState(null)
  const [running, setRunning]       = useState(false)
  const [activeIncident, setActive] = useState(null)
  const closeRef = useRef(null)

  const addLog = useCallback((type, msg) => {
    setLogs(prev => {
      const entry = { id: Date.now() + Math.random(), type, msg, ts: new Date().toLocaleTimeString() }
      return [...prev.slice(-199), entry]
    })
  }, [])

  const setAgent = useCallback((name, status, message) => {
    setAgents(prev => ({ ...prev, [name]: { status, message } }))
  }, [])

  const runPipeline = useCallback(async (endpoint = '/api/orders', failureType = '5xx_burst') => {
    if (running) return
    setRunning(true)
    setAgents(INITIAL_AGENTS)
    addLog('system', `Pipeline triggered → ${endpoint} (${failureType})`)

    closeRef.current = streamPipeline(endpoint, failureType, (event, data) => {
      if (event === 'agent_start') {
        setAgent(data.agent, 'running', data.message)
        addLog('agent', `[${data.agent.toUpperCase()}] ${data.message}`)
      }
      if (event === 'agent_done') {
        setAgent(data.agent, 'done', '✓ Done')
        if (data.agent === 'monitoring' && data.result) {
          addLog('warn', `[MONITORING] anomaly=${data.result.anomaly_type} err=${data.result.error_rate}% p95=${data.result.p95_latency_ms}ms`)
        }
        if (data.agent === 'diagnosis' && data.result) {
          addLog('info', `[DIAGNOSIS] root_cause: ${data.result.root_cause}`)
          addLog('info', `[DIAGNOSIS] confidence: ${(data.result.confidence * 100).toFixed(0)}%`)
        }
        if (data.agent === 'recommendation' && data.result) {
          addLog('ok', `[RECOMMENDATION] ${data.result.fix_count} fixes generated`)
          addLog('ok', `[RECOMMENDATION] top fix: ${data.result.top_fix}`)
        }
        if (data.agent === 'communication') {
          addLog('ok', '[COMMUNICATION] Discord alert sent ✓')
        }
      }
      if (event === 'agent_error') {
        setAgent(data.agent, 'error', 'Error — using fallback')
        addLog('error', `[${data.agent.toUpperCase()}] ${data.error} — using sample data fallback`)
      }
      if (event === 'pipeline_complete') {
        setRunning(false)
        setActive(data)
        addLog('ok', `Pipeline complete → incident ${data.incident_id} (${data.severity.toUpperCase()})`)
        listIncidents().then(r => setIncidents(r.data)).catch(() => {})
      }
    })
  }, [running, addLog, setAgent])

  const reset = useCallback(() => {
    if (closeRef.current) closeRef.current()
    setRunning(false)
    setAgents(INITIAL_AGENTS)
    setActive(null)
    addLog('system', 'Dashboard reset. All agents nominal.')
  }, [addLog])

  const refreshMetrics = useCallback(async (spike = false) => {
    try {
      const r = await getMetrics()
      setMetrics(r.data)
    } catch {}
  }, [])

  const refreshIncidents = useCallback(async () => {
    try {
      const r = await listIncidents()
      setIncidents(r.data)
    } catch {}
  }, [])

  return {
    agents, logs, incidents, metrics, running,
    activeIncident, runPipeline, reset,
    refreshMetrics, refreshIncidents, addLog,
  }
}
