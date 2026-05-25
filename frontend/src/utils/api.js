import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const getMetrics    = ()             => api.get('/logs/metrics')
export const getRecentLogs = (spike=false)  => api.get(`/logs/recent?spike=${spike}`)
export const listIncidents = ()             => api.get('/incidents/')
export const getIncident   = (id)           => api.get(`/incidents/${id}`)
export const resolveIncident = (id)         => api.patch(`/incidents/${id}/resolve`)
export const getAgentStatus  = ()           => api.get('/agents/status')
export const testDiscord     = ()           => api.post('/webhooks/discord/test')

export function streamPipeline(endpoint, failureType, onEvent) {
  const url = `/api/agents/run/stream?endpoint=${encodeURIComponent(endpoint)}&failure_type=${failureType}`
  const es = new EventSource(url)

  const events = ['agent_start', 'agent_done', 'agent_error', 'pipeline_complete']
  events.forEach(evt => {
    es.addEventListener(evt, (e) => onEvent(evt, JSON.parse(e.data)))
  })

  es.onerror = () => es.close()
  return () => es.close()
}

export default api
