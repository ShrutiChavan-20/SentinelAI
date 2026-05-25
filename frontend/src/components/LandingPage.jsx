import { useState, useEffect } from 'react'

// Particle element for background
function FloatingParticle({ delay, duration, size, left, top }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  useEffect(() => {
    const interval = setInterval(() => {
      setOffset({
        x: (Math.random() - 0.5) * 60,
        y: (Math.random() - 0.5) * 60,
      })
    }, duration / 2)
    return () => clearInterval(interval)
  }, [duration])

  return (
    <div
      style={{
        position: 'absolute',
        left: `${left}%`,
        top: `${top}%`,
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--cyan)',
        opacity: 0.15,
        filter: 'blur(1px)',
        transform: `translate(${offset.x}px, ${offset.y}px)`,
        transition: `transform ${duration}ms ease-in-out`,
        pointerEvents: 'none',
      }}
    />
  )
}

// Bento Feature Card
function BentoCard({ title, desc, icon, accent, index }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="card-hover"
      style={{
        background: 'var(--bg3)',
        border: `1px solid ${hovered ? accent : 'var(--border)'}`,
        borderRadius: 12,
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        boxShadow: hovered ? `0 0 25px ${accent}25` : 'none',
        transform: hovered ? 'translateY(-4px)' : 'none',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: `fadeUp 0.4s ease forwards ${index * 0.1}s`,
        opacity: 0,
      }}
    >
      <div style={{
        width: 44,
        height: 44,
        borderRadius: 8,
        background: `${accent}15`,
        border: `1px solid ${accent}30`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 20,
        color: accent,
      }}>
        {icon}
      </div>
      <div>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 6, fontFamily: 'JetBrains Mono, monospace' }}>
          {title}
        </h3>
        <p style={{ fontSize: 13.5, color: 'var(--muted2)', lineHeight: 1.6 }}>
          {desc}
        </p>
      </div>
    </div>
  )
}

// Tech logo item
function TechLogo({ name, icon }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 20px',
        borderRadius: 8,
        background: 'rgba(255, 255, 255, 0.02)',
        border: `1px solid ${hovered ? 'var(--cyan)' : 'var(--border)'}`,
        color: hovered ? '#fff' : 'var(--muted)',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 13,
        fontWeight: 600,
        cursor: 'default',
        transition: 'all 0.2s',
      }}
    >
      <span style={{ fontSize: 16 }}>{icon}</span>
      <span>{name}</span>
    </div>
  )
}

// Pricing Card
function PriceCard({ tier, price, desc, features, accent, active, onAction }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: active ? 'var(--bg3)' : 'var(--bg2)',
        border: `1px solid ${hovered || active ? accent : 'var(--border)'}`,
        borderRadius: 16,
        padding: '32px 28px',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        boxShadow: hovered ? `0 0 35px ${accent}20` : 'none',
        transform: hovered ? 'translateY(-5px) scale(1.01)' : 'none',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {active && (
        <div style={{
          position: 'absolute',
          top: 12,
          right: 12,
          background: `rgba(${accent === 'var(--cyan)' ? '0,240,255' : '189,0,255'},0.12)`,
          border: `1px solid ${accent}`,
          color: accent,
          fontSize: 10,
          fontWeight: 800,
          padding: '3px 10px',
          borderRadius: 20,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          fontFamily: 'JetBrains Mono, monospace',
        }}>
          POPULAR CHOICE
        </div>
      )}
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', color: accent, textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', marginBottom: 8 }}>
          {tier}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontSize: 38, fontWeight: 800, color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>{price}</span>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>/ month</span>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--muted2)', marginTop: 8, lineHeight: 1.5 }}>
          {desc}
        </p>
      </div>

      <div style={{ height: 1, background: 'var(--border)' }} />

      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, padding: 0, margin: 0 }}>
        {features.map((f, i) => (
          <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--text2)' }}>
            <span style={{ color: accent, fontWeight: 700 }}>✓</span>
            {f}
          </li>
        ))}
      </ul>

      <button
        onClick={onAction}
        className="shimmer-btn"
        style={{
          marginTop: 'auto',
          padding: '12px',
          borderRadius: 8,
          border: active ? 'none' : `1px solid ${accent}`,
          background: active ? `linear-gradient(135deg, ${accent}, var(--purple))` : 'transparent',
          color: '#fff',
          fontSize: 14,
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: active ? `0 0 16px ${accent}30` : 'none',
          transition: 'all 0.2s',
          fontFamily: 'JetBrains Mono, monospace',
        }}
      >
        {price === 'Custom' ? 'Contact Operations' : 'Deploy Instant cluster'}
      </button>
    </div>
  )
}

export default function LandingPage({ onLaunchDashboard }) {
  const [counters, setCounters] = useState({ clusters: 0, mttr: 35, uptime: 99.9 })

  useEffect(() => {
    // Increment stats metrics counter animations
    const i1 = setInterval(() => {
      setCounters(prev => ({
        clusters: Math.min(2480, prev.clusters + 95),
        mttr: Math.max(12, prev.mttr - 1),
        uptime: Math.min(99.99, prev.uptime + 0.005),
      }))
    }, 45)
    return () => clearInterval(i1)
  }, [])

  return (
    <div style={{
      background: 'var(--bg)',
      color: 'var(--text)',
      minHeight: '100vh',
      overflowX: 'hidden',
      position: 'relative',
      fontFamily: 'Inter, sans-serif',
      paddingBottom: 60,
    }}>
      {/* Dynamic Background Grid Pattern */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `
          linear-gradient(rgba(0, 240, 255, 0.008) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0, 240, 255, 0.008) 1px, transparent 1px)
        `,
        backgroundSize: '32px 32px',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      {/* Floating neon background blur spots */}
      <div style={{
        position: 'absolute', top: '10%', left: '15%', width: 500, height: 500,
        background: 'rgba(0, 240, 255, 0.04)', borderRadius: '50%',
        filter: 'blur(110px)', pointerEvents: 'none', zIndex: -1,
      }} />
      <div style={{
        position: 'absolute', top: '40%', right: '10%', width: 600, height: 600,
        background: 'rgba(189, 0, 255, 0.03)', borderRadius: '50%',
        filter: 'blur(130px)', pointerEvents: 'none', zIndex: -1,
      }} />

      {/* Floating particles */}
      <FloatingParticle delay={0} duration={8000} size={5} left={10} top={20} />
      <FloatingParticle delay={1000} duration={10000} size={8} left={85} top={15} />
      <FloatingParticle delay={2000} duration={9000} size={6} left={50} top={45} />
      <FloatingParticle delay={1500} duration={11000} size={4} left={25} top={75} />
      <FloatingParticle delay={3000} duration={12000} size={7} left={75} top={80} />

      {/* ── 1. HEADER / NAVBAR ── */}
      <header style={{
        background: 'rgba(5, 7, 12, 0.65)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 40px', height: 70,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            position: 'relative', width: 32, height: 32,
            background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
            borderRadius: 8, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 16, fontWeight: 900, color: '#fff',
          }}>⬢</div>
          <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.04em', fontFamily: 'Syne, sans-serif' }}>
            SENTINEL<span style={{ color: 'var(--cyan)' }}>X</span>
          </span>
        </div>
      </header>

      {/* ── 2. HERO SECTION ── */}
      <section style={{
        maxWidth: 1200, margin: '80px auto 0', padding: '0 24px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
        position: 'relative', zIndex: 1,
      }}>
        <div
          className="animate-in"
          style={{
            background: 'rgba(0, 240, 255, 0.06)',
            border: '1px solid rgba(0, 240, 255, 0.22)',
            borderRadius: 20, padding: '6px 16px', fontSize: 12,
            fontFamily: 'JetBrains Mono, monospace', color: 'var(--cyan)',
            fontWeight: 700, letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 8,
            marginBottom: 24, boxShadow: '0 0 12px rgba(0,240,255,0.1)',
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--cyan)', boxShadow: '0 0 6px var(--cyan)', animation: 'blink 0.8s step-end infinite' }} />
          SENTINELX PLATFORM DEPLOYED V2.0 · 6 AUTONOMOUS AGENTS ACTIVE
        </div>

        <h1
          className="animate-in"
          style={{
            fontSize: '56px', fontWeight: 800, letterSpacing: '-0.02em',
            fontFamily: 'Syne, sans-serif', maxWidth: 840, lineHeight: 1.1,
            marginBottom: 20, color: '#fff',
          }}
        >
          Autonomous Incident Intelligence for{' '}
          <span className="shimmer-text">Modern APIs</span>
        </h1>

        <p
          className="animate-in"
          style={{
            fontSize: '18px', color: 'var(--muted2)', maxWidth: 640,
            lineHeight: 1.6, marginBottom: 36,
          }}
        >
           SentinelX AI intercepts database pool locks, API timeouts, and network lag — auto-tracing root causes and launching self-healing repairs before users complain.
        </p>

        <div
          className="animate-in"
          style={{ display: 'flex', gap: 14, marginBottom: 60 }}
        >
          <button
            onClick={onLaunchDashboard}
            className="shimmer-btn"
            style={{
              background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
              color: '#fff', border: 'none', padding: '16px 36px', borderRadius: 10,
              fontSize: 16, fontWeight: 700, cursor: 'pointer',
              boxShadow: '0 0 25px rgba(0,240,255,0.3)',
              display: 'flex', alignItems: 'center', gap: 8,
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'none'}
          >
            Launch Command Console <span style={{ fontSize: 18 }}>⚡</span>
          </button>
        </div>

      </section>

      {/* ── 3. FEATURE BENTO GRID SHOWCASE ── */}
      <section
        id="features"
        style={{
          maxWidth: 1200, margin: '80px auto 0', padding: '0 24px',
          position: 'relative', zIndex: 1,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 50 }}>
          <h2 style={{ fontSize: '38px', fontWeight: 800, letterSpacing: '-0.01em', fontFamily: 'Syne, sans-serif', color: '#fff', marginBottom: 12 }}>
            SRE Intelligence Bento
          </h2>
          <p style={{ fontSize: '15.5px', color: 'var(--muted2)', maxWidth: 520, margin: '0 auto' }}>
             Specialized microservice sub-agents collaborating synchronously to monitor, classify, and repair production cascades.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
          marginBottom: 80,
        }}>
          <BentoCard
            index={0}
            icon="🧠"
            accent="var(--cyan)"
            title="Instant Root Cause Trace"
            desc="Locates query indexes or locking pgBouncer pools within 840ms of failure triggering."
          />
          <BentoCard
            index={1}
            icon="🤖"
            accent="var(--purple)"
            title="Multi-Agent Collaboration"
            desc="Specialized sub-agents run together in sequence inside a CrewAI pipeline."
          />
          <BentoCard
            index={2}
            icon="🛡️"
            accent="var(--green)"
            title="Self-Healing Infrastructure"
            desc="Auto-triggers safe Kubernetes canary rollbacks and node capacity scaleups dynamically."
          />
          <BentoCard
            index={3}
            icon="📊"
            accent="var(--amber)"
            title="P95 Observability Sparks"
            desc="Monitors database HIT rates, latency drifts, and API performance ratios 24/7."
          />
          <BentoCard
            index={4}
            icon="🔮"
            accent="var(--pink)"
            title="Predictive Failure Alerts"
            desc="Spot transaction anomalies 15 minutes before they result in service breach cascade."
          />
          <BentoCard
            index={5}
            icon="💬"
            accent="var(--blue)"
            title="SRE Conversational Terminal"
            desc="Explain SQL index locks or query prevention playbooks in natural conversational style."
          />
        </div>
      </section>

      {/* ── 4. LIVE DASHBOARD PREVIEW SCREENSHOT MOCK ── */}
      <section
        id="preview"
        style={{
          maxWidth: 1240, margin: '80px auto 0', padding: '0 24px',
          textAlign: 'center', position: 'relative', zIndex: 1,
        }}
      >
        <div style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: '38px', fontWeight: 800, fontFamily: 'Syne, sans-serif', color: '#fff', marginBottom: 12 }}>
            Observations Command Deck
          </h2>
          <p style={{ fontSize: '16px', color: 'var(--muted2)', maxWidth: 540, margin: '0 auto' }}>
            Click launch below to deploy our fully functional interactive playground complete with active metrics graphs, SVG architecture topology nodes, and Live SRE console logs.
          </p>
        </div>

        {/* Live Mock Screen wrapped in neon glowing grid */}
        <div
          onClick={onLaunchDashboard}
          style={{
            background: 'var(--bg2)',
            border: '1px solid rgba(0, 240, 255, 0.18)',
            borderRadius: 16,
            padding: '12px',
            boxShadow: '0 25px 60px rgba(0,0,0,0.8), 0 0 35px rgba(0, 240, 255, 0.08)',
            cursor: 'pointer',
            overflow: 'hidden',
            position: 'relative',
            transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), border-color 0.3s',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.01)'; e.currentTarget.style.borderColor = 'rgba(0, 240, 255, 0.4)' }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'rgba(0, 240, 255, 0.18)' }}
        >
          {/* Glassmorphic Play Trigger Header Overlay */}
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(3, 5, 9, 0.4)',
            zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', gap: 14, backdropFilter: 'blur(3px)',
            transition: 'opacity 0.2s',
          }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 32, color: '#fff', boxShadow: '0 0 30px rgba(0,240,255,0.4)',
              animation: 'pulse-ring 2s ease-out infinite',
            }}>
              ⚡
            </div>
            <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.04em', fontFamily: 'JetBrains Mono, monospace', color: '#fff', textShadow: '0 0 10px rgba(0,240,255,0.5)' }}>
              LAUNCH INTERACTIVE TELEMETRY PLAYGROUND →
            </span>
          </div>

          <img
            src="file:///C:/Users/Admin/.gemini/antigravity/brain/015cbf70-8afa-4229-901b-67f3fd72af1b/sentinelx_ai_dashboard_mockup_1779637120211.png"
            alt="SentinelX AI observations platform live command dashboard console"
            style={{ width: '100%', borderRadius: 10, display: 'block', opacity: 0.85 }}
          />
        </div>
      </section>

      {/* ── 5. FUTURISTIC PRICING TIERS ── */}
      <section
        id="pricing"
        style={{
          maxWidth: 1200, margin: '110px auto 0', padding: '0 24px',
          position: 'relative', zIndex: 1,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 50 }}>
          <h2 style={{ fontSize: '38px', fontWeight: 800, fontFamily: 'Syne, sans-serif', color: '#fff', marginBottom: 12 }}>
            Observability Capacity Plans
          </h2>
          <p style={{ fontSize: '15.5px', color: 'var(--muted2)', maxWidth: 500, margin: '0 auto' }}>
            Scale database cluster monitoring instantly. Start free in demo mode, upgrade as nodes expand.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
        }}>
          <PriceCard
            tier="Starter"
            price="$0"
            desc="Deploy autonomous sub-agents in local demo simulation mode to evaluate playbooks."
            features={[
              'Rule-based diagnostic fallbacks',
              'FastAPI local telemetry streaming',
              'Visual architecture topology map',
              'Basic average MTTR estimations',
            ]}
            accent="var(--cyan)"
            active={false}
            onAction={onLaunchDashboard}
          />
          <PriceCard
            tier="SRE Pro"
            price="$249"
            desc="Complete CrewAI pipeline orchestration mapping real Production database queries."
            features={[
              'Autonomous OpenAI GPT-4o agent clusters',
              'Real Discord alert notifications dispatch',
              'Dynamic self-healing hot SQL corrections',
              'pgBouncer multiplex connection managers',
              'Predictive capacity alert streams',
            ]}
            accent="var(--purple)"
            active={true}
            onAction={onLaunchDashboard}
          />
          <PriceCard
            tier="Enterprise"
            price="Custom"
            desc="Highly isolated dedicated agent architectures engineered for high-throughput teams."
            features={[
              'Dedicated multi-region agent sandboxes',
              'Custom corporate fine-tuned models',
              'SLA recovery guarantees <60s',
              'Unlimited database replica monitors',
              '24/7 dedicated platform support',
            ]}
            accent="var(--green)"
            active={false}
            onAction={onLaunchDashboard}
          />
        </div>
      </section>

      {/* ── 6. LOGO PARTNERS TRUST SECTION ── */}
      <section
        id="testimonials"
        style={{
          maxWidth: 1200, margin: '110px auto 0', padding: '0 24px',
          textAlign: 'center', position: 'relative', zIndex: 1,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 24, fontFamily: 'JetBrains Mono, monospace' }}>
          INTEGRATES SEAMLESSLY WITH LEADING OBSERVABILITY PLATFORMS
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
          <TechLogo name="GitHub" icon="⬡" />
          <TechLogo name="Amazon Web Services" icon="▲" />
          <TechLogo name="Kubernetes" icon="☸" />
          <TechLogo name="Docker Cluster" icon="⎔" />
          <TechLogo name="Grafana Obs" icon="▤" />
          <TechLogo name="OpenAI Models" icon="🧠" />
        </div>
      </section>

      {/* ── 7. FOOTER ── */}
      <footer style={{
        maxWidth: 1200, margin: '120px auto 0', padding: '0 24px',
        borderTop: '1px solid var(--border)', paddingTop: 30,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        position: 'relative', zIndex: 1,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 24, height: 24, background: 'linear-gradient(135deg, var(--cyan), var(--purple))',
            borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 900, color: '#fff',
          }}>⬢</div>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.04em', fontFamily: 'Syne, sans-serif' }}>
            SentinelX AI Observability
          </span>
        </div>

        <div style={{ fontSize: 12.5, color: 'var(--muted)', fontFamily: 'JetBrains Mono, monospace' }}>
          © 2026 SENTINELX AI INC. · DEPLOYED AT EDGE TELEMETRY TTY/1
        </div>
      </footer>
    </div>
  )
}
