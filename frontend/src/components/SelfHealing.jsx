import { useState } from 'react'

function ServiceCard({ name, status, onRestart }) {
  const getStatusColor = () => {
    if (status === 'nominal') return 'var(--green)'
    if (status === 'degraded') return 'var(--amber)'
    return 'var(--red)'
  }

  const getStatusText = () => {
    if (status === 'nominal') return '● Healthy'
    if (status === 'degraded') return '⚠️ Degraded'
    return '💥 Unhealthy'
  }

  return (
    <div style={{
      background: 'var(--bg3)', border: '1px solid var(--border2)',
      borderRadius: 8, padding: '12px 14px', display: 'flex',
      justifyContent: 'space-between', alignItems: 'center',
      transition: 'all 0.15s'
    }} className="card-hover">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text)' }}>
          {name}-service
        </span>
        <span style={{ fontSize: 12, color: getStatusColor(), fontWeight: 600 }}>{getStatusText()}</span>
      </div>
      <button
        onClick={onRestart}
        style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid var(--border)',
          borderRadius: 6,
          color: 'var(--muted2)',
          fontSize: 11,
          fontWeight: 700,
          padding: '4px 10px',
          cursor: 'pointer',
          fontFamily: 'JetBrains Mono, monospace',
          transition: 'all 0.15s'
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--cyan)'; e.currentTarget.style.color = 'var(--cyan)'; e.currentTarget.style.background = 'rgba(0,212,255,0.06)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--muted2)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
      >
        ⚡ Reboot Pod
      </button>
    </div>
  )
}

export default function SelfHealing({ running, state, setState }) {
  const [manualTrigger, setManualTrigger] = useState(false)

  const handleModeToggle = () => {
    setState(prev => ({
      ...prev,
      mode: prev.mode === 'autonomous' ? 'manual' : 'autonomous'
    }))
  }

  const forceRebootAll = () => {
    setManualTrigger(true)
    setTimeout(() => setManualTrigger(false), 2000)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 24 }}>
      
      {/* ── Control Header ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 18px', background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Autonomous Self-Healing Center</span>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: state.active ? 'rgba(14,165,233,0.06)' : 'rgba(100,116,139,0.06)',
            border: `1px solid ${state.active ? 'rgba(14,165,233,0.18)' : 'var(--border)'}`,
            padding: '2px 10px', borderRadius: 6
          }}>
            <div className={state.active ? 'live-dot' : ''} style={{
              width: 6, height: 6,
              borderRadius: '50%',
              background: state.active ? 'var(--cyan)' : 'var(--muted2)',
              boxShadow: 'none'
            }} />
            <span style={{
              fontSize: 12, fontWeight: 700,
              color: state.active ? 'var(--cyan)' : 'var(--muted2)',
              fontFamily: 'JetBrains Mono, monospace'
            }}>
              {state.active ? 'REMEDIATION_ACTIVE' : 'NOMINAL_IDLE'}
            </span>
          </div>
        </div>

        {/* Healing Mode Selector Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13, color: 'var(--muted2)', fontWeight: 600 }}>Healing Mode:</span>
          <button
            onClick={handleModeToggle}
            style={{
              background: state.mode === 'autonomous' ? 'rgba(14,165,233,0.06)' : 'var(--bg3)',
              border: `1px solid ${state.mode === 'autonomous' ? 'rgba(14,165,233,0.25)' : 'var(--border)'}`,
              borderRadius: 6,
              padding: '6px 14px',
              color: state.mode === 'autonomous' ? 'var(--cyan)' : 'var(--muted2)',
              fontSize: 13, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
              boxShadow: 'none',
              transition: 'all 0.15s'
            }}
          >
            <span>{state.mode === 'autonomous' ? '🛡️ Autonomous Mode' : '⚙️ Manual Approval'}</span>
          </button>
        </div>
      </div>

      {/* ── First Grid: Service Restarter & Checklists ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        
        {/* Module 1: Restart Unhealthy Services */}
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)' }}>Service Container Restarter</span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>Auto-healing hot reboots for unhealthy nodes</span>
            </div>
            <button
              onClick={forceRebootAll}
              disabled={manualTrigger}
              style={{
                background: manualTrigger ? 'rgba(0,255,157,0.1)' : 'var(--bg4)',
                border: `1px solid ${manualTrigger ? 'var(--green)' : 'var(--border2)'}`,
                color: manualTrigger ? 'var(--green)' : 'var(--text)',
                borderRadius: 6, padding: '4px 12px', fontSize: 12, fontWeight: 600,
                cursor: manualTrigger ? 'not-allowed' : 'pointer', transition: 'all 0.15s'
              }}
            >
              {manualTrigger ? '⚡ Rebooting All...' : 'Force Reboot Tier'}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(state.services).map(([name, status]) => (
              <ServiceCard
                key={name}
                name={name}
                status={status}
                onRestart={() => {
                  setState(prev => ({
                    ...prev,
                    services: { ...prev.services, [name]: 'nominal' }
                  }))
                }}
              />
            ))}
          </div>
        </div>

        {/* Module 3: SRE Automated Runbook Actions */}
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)' }}>Recovery Workbooks & Runbooks</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Automated runbook triggers matching incident signatures</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, justifyContent: 'center' }}>
            {state.runbooks.map(rb => (
              <div key={rb.id} style={{
                background: rb.done ? 'rgba(0,255,157,0.04)' : 'var(--bg3)',
                border: `1px solid ${rb.done ? 'rgba(0,255,157,0.2)' : 'var(--border2)'}`,
                borderRadius: 8, padding: '12px 14px', display: 'flex',
                alignItems: 'center', gap: 12, transition: 'all 0.3s'
              }}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  border: `2px solid ${rb.done ? 'var(--green)' : 'var(--muted)'}`,
                  background: rb.done ? 'var(--green)' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, color: '#fff', fontWeight: 800, transition: 'all 0.3s'
                }}>
                  {rb.done ? '✓' : ''}
                </div>
                <span style={{
                  fontSize: 13,
                  color: rb.done ? 'var(--text2)' : 'var(--muted3)',
                  textDecoration: rb.done ? 'line-through' : 'none',
                  fontFamily: 'Inter, sans-serif', fontWeight: rb.done ? 600 : 400
                }}>{rb.name}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ── Second Grid: Auto-Scaler & Deployment Rollbacks ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 12 }}>
        
        {/* Module 2: Auto-scaling Replicas Grid */}
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)' }}>Kubernetes Auto-Scaler (HPA)</span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>Horizontal Pod Auto-scaler dynamically scaling microservices</span>
            </div>
            <span style={{
              fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace',
              color: 'var(--cyan)', background: 'rgba(14,165,233,0.06)',
              padding: '3px 10px', borderRadius: 6, border: '1px solid rgba(14,165,233,0.18)'
            }}>
              Replicas: {state.replicas} / 6 Active
            </span>
          </div>

          {/* Graphical pod scaling grid */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10,
            background: 'var(--bg)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '24px 20px', alignItems: 'center', justifyContent: 'center'
          }}>
            {Array.from({ length: 6 }).map((_, i) => {
              const active = i < state.replicas
              const pulsing = active && i >= 3 && state.scaleProgress < 100
              return (
                <div key={i} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                  opacity: active ? 1 : 0.25, transition: 'opacity 0.5s ease'
                }}>
                  <div style={{
                    position: 'relative', width: 44, height: 44, borderRadius: 10,
                    background: active ? 'rgba(14,165,233,0.05)' : 'var(--bg3)',
                    border: `1px solid ${active ? 'var(--cyan)' : 'var(--border2)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 18, color: active ? 'var(--cyan)' : 'var(--muted2)',
                    boxShadow: 'none',
                    animation: pulsing ? 'blink 1.2s step-end infinite' : 'none'
                  }}>
                    ◈
                  </div>
                  <span style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', color: active ? 'var(--text2)' : 'var(--muted)' }}>
                    pod-orders-0{i+1}
                  </span>
                  <span style={{
                    fontSize: 9, fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 700, color: active ? 'var(--green)' : 'var(--muted)',
                    background: active ? 'rgba(16,185,129,0.06)' : 'transparent',
                    padding: active ? '1px 6px' : '0', borderRadius: 3
                  }}>
                    {active ? (pulsing ? 'SPAWNING' : 'RUNNING') : 'OFFLINE'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Module 4: Deployment Rollback visualization */}
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)' }}>Deployment Rollback System</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Canary deployment diagnostic rollbacks</span>
          </div>

          <div style={{
            background: 'var(--bg3)', border: '1px solid var(--border2)',
            borderRadius: 8, padding: '14px 16px', flex: 1, display: 'flex',
            flexDirection: 'column', justifyContent: 'space-between'
          }}>
            
            {/* Versions timeline */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              
              {/* Connector line */}
              <div style={{
                position: 'absolute', left: 40, right: 40, top: 18, height: 2,
                background: 'var(--border2)', zIndex: 1
              }} />
              {state.rollback.status === 'rolling_back' && (
                <div style={{
                  position: 'absolute', left: 40, width: '50%', top: 18, height: 2,
                  background: 'var(--amber)', zIndex: 2
                }} />
              )}
              {state.rollback.status === 'complete' && (
                <div style={{
                  position: 'absolute', left: 40, right: 40, top: 18, height: 2,
                  background: 'var(--green)', zIndex: 2
                }} />
              )}

              {/* Version Stable */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 5, gap: 4 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: state.rollback.status === 'complete' ? 'rgba(16,185,129,0.06)' : 'var(--bg2)',
                  border: `2px solid ${state.rollback.status === 'complete' ? 'var(--green)' : 'var(--border2)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, color: state.rollback.status === 'complete' ? 'var(--green)' : 'var(--muted2)',
                  fontWeight: 800
                }}>
                  {state.rollback.target}
                </div>
                <span style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', color: 'var(--muted2)' }}>Stable Canary</span>
              </div>

              {/* Active rollout Version */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 5, gap: 4 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: state.rollback.status === 'rolling_back' ? 'rgba(245,158,11,0.08)' : (state.rollback.status === 'complete' ? 'rgba(239,68,68,0.03)' : 'rgba(239,68,68,0.08)'),
                  border: `2px solid ${state.rollback.status === 'rolling_back' ? 'var(--amber)' : (state.rollback.status === 'complete' ? 'var(--border)' : 'var(--red)')}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, color: state.rollback.status === 'rolling_back' ? 'var(--amber)' : (state.rollback.status === 'complete' ? 'var(--muted)' : 'var(--red)'),
                  fontWeight: 800
                }}>
                  {state.rollback.current}
                </div>
                <span style={{
                  fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
                  color: state.rollback.status === 'complete' ? 'var(--muted)' : 'var(--red)'
                }}>{state.rollback.status === 'complete' ? 'Terminated' : 'Faulty Rollout'}</span>
              </div>

            </div>

            {/* Status bar */}
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted3)', marginBottom: 4 }}>
                <span>Rollback Status:</span>
                <span style={{
                  fontFamily: 'JetBrains Mono, monospace', fontWeight: 700,
                  color: state.rollback.status === 'complete' ? 'var(--green)' : (state.rollback.status === 'rolling_back' ? 'var(--amber)' : 'var(--muted3)')
                }}>
                  {state.rollback.status === 'complete' ? 'COMPLETED (100% Routed)' : (state.rollback.status === 'rolling_back' ? 'ROLLING BACK...' : 'IDLE')}
                </span>
              </div>
              <div style={{ width: '100%', height: 4, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{
                  width: `${state.rollback.progress}%`,
                  height: '100%',
                  background: state.rollback.status === 'complete' ? 'var(--green)' : 'var(--amber)',
                  boxShadow: 'none',
                  transition: 'width 0.5s ease'
                }} />
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  )
}
