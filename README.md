# SENTINEL/AI — API Failure Detection & Debugging Agent

A multi-agent system that monitors API logs, detects anomalies, diagnoses root causes, and alerts developers — before users complain.

---

## Architecture

```
API Logs → Monitoring Agent → Diagnosis Agent → Recommendation Agent → Communication Agent
               (CrewAI)           (CrewAI)            (CrewAI)               (CrewAI)
                  ↓                   ↓                    ↓                     ↓
           Anomaly Report      Root Cause           Fix Strategies       Discord Alert
                                                                        + Incident Report
```

**Tech Stack**
| Layer     | Tech                          |
|-----------|-------------------------------|
| Backend   | FastAPI + Python               |
| AI        | CrewAI + OpenAI GPT-4o        |
| Frontend  | React + Tailwind + Recharts   |
| Alerts    | Discord Webhook               |

---

## Quick Start

### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — optionally add OPENAI_API_KEY and DISCORD_WEBHOOK_URL

# Start server
python main.py
# → API available at http://localhost:8000
# → Swagger docs at http://localhost:8000/docs
```

### 2. Frontend

```bash
cd frontend

npm install
npm run dev
# → Dashboard at http://localhost:5173
```

---

## Configuration

Edit `backend/.env`:

```env
# Leave empty for demo mode (fully functional, no API key needed)
OPENAI_API_KEY=sk-your-key-here

# Optional — get from Discord Server Settings → Integrations → Webhooks
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN
```

---

## Demo Mode (No API Key Needed)

The app works **without an OpenAI key**. All agents fall back to intelligent rule-based detection:

- **Monitoring Agent** → threshold-based anomaly detection (error rate > 5%, P95 > 300ms)
- **Diagnosis Agent** → pattern-matched root cause by failure type
- **Recommendation Agent** → fix templates matched to root cause keywords
- **Communication Agent** → auto-generates plain-language summary

Set `OPENAI_API_KEY=` (empty) in `.env` and the full pipeline runs end-to-end.

---

## How It Works

### Agent Pipeline (triggered by ⚡ Inject Failure)

1. **Monitoring Agent** — scans log window, computes error rate & P95 latency, detects anomaly type
2. **Diagnosis Agent** — correlates failures, identifies root cause and affected services
3. **Recommendation Agent** — generates ranked fixes with code snippets, rollback option
4. **Communication Agent** — sends Discord embed alert + plain-language stakeholder summary

The frontend shows live progress via SSE (Server-Sent Events) as each agent completes.

---

## API Endpoints

```
GET  /                             Health check
GET  /docs                         Swagger UI

GET  /api/logs/stream              SSE stream of live log entries
GET  /api/logs/recent              Last N log entries
GET  /api/logs/metrics             Current error rate, latency, RPS

GET  /api/agents/status            Current state of all 4 agents
GET  /api/agents/run/stream        SSE stream — runs full pipeline, pushes progress

GET  /api/incidents/               List all incidents
GET  /api/incidents/{id}           Get incident by ID
PATCH /api/incidents/{id}/resolve  Mark incident resolved

POST /api/webhooks/discord/test    Test Discord webhook connection
```

---

## Demo Tips

- Click **⚡ Inject Failure** and pick a failure type to watch all 4 agents run live
- Try all 3 failure types — each gives different root causes and fixes:
  - `5xx_burst` → upstream/cascade failure with circuit breaker recommendation
  - `latency_spike` → database slow query with index fix + pool increase
  - `timeout` → network partition with retry and health check recommendations
- The **Log Stream** panel shows each agent's reasoning in real time
- The **Analysis** tab shows the incident summary after the pipeline completes
- The **Alerts** tab previews the Discord embed that was sent

---

## Project Structure

```
sentinel/
├── backend/
│   ├── main.py                 FastAPI app entry point (loads .env on startup)
│   ├── requirements.txt
│   ├── .env.example
│   ├── sample_data.py          Demo data + fallbacks
│   ├── agents/
│   │   ├── monitoring.py       Monitoring Agent (rule-based + CrewAI)
│   │   ├── diagnosis.py        Diagnosis Agent  (rule-based + CrewAI)
│   │   ├── recommendation.py   Recommendation Agent (templates + CrewAI)
│   │   └── communication.py    Communication Agent + Discord sender
│   ├── tools/
│   │   ├── log_parser.py       Log analysis utilities
│   │   └── discord_notifier.py Discord webhook helper
│   ├── models/
│   │   └── schemas.py          Pydantic models
│   └── routers/
│       ├── agents.py           Pipeline orchestration + SSE stream
│       ├── incidents.py        CRUD for incidents
│       ├── logs.py             Log streaming + metrics
│       └── webhooks.py         Discord test endpoint
├── frontend/
│   └── src/
│       ├── App.jsx             Root component
│       ├── hooks/
│       │   └── useAgentPipeline.js   Pipeline state + SSE
│       ├── utils/
│       │   └── api.js                Axios + EventSource client
│       └── components/
│           ├── Topbar.jsx            Failure injection controls
│           ├── Sidebar.jsx           Agent status + live stats
│           ├── KpiRow.jsx            KPI cards (real incident data)
│           ├── MetricsChart.jsx      Live error rate + latency chart
│           ├── IncidentsTable.jsx    Incident list with resolve button
│           └── RightPanel.jsx        Logs / Analysis / Alerts tabs
└── sample_logs/
    └── api_logs.json           Sample failure log data
```
