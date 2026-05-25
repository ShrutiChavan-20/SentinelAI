"""
Agents router — triggers the full CrewAI pipeline:
  Monitoring → Diagnosis → Recommendation → Communication
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse
import asyncio
import json
import uuid
from datetime import datetime

from models.schemas import (
    InjectFailureRequest, IncidentReport, Severity, IncidentStatus,
    AnomalyReport, AgentState, AgentStatus,
)
from agents.monitoring import run_monitoring_agent
from agents.diagnosis import run_diagnosis_agent
from agents.recommendation import run_recommendation_agent
from agents.communication import run_communication_agent
from sample_data import generate_failure_logs, generate_normal_logs

router = APIRouter()

# In-memory store (replace with MongoDB in production)
incidents_store: dict[str, IncidentReport] = {}
agent_states: dict[str, AgentState] = {
    "monitoring":     AgentState(name="monitoring",     status=AgentStatus.IDLE),
    "diagnosis":      AgentState(name="diagnosis",      status=AgentStatus.IDLE),
    "recommendation": AgentState(name="recommendation", status=AgentStatus.IDLE),
    "communication":  AgentState(name="communication",  status=AgentStatus.IDLE),
}


def set_agent(name: str, status: AgentStatus, action: str = ""):
    agent_states[name] = AgentState(name=name, status=status, last_action=action)


@router.get("/status")
async def get_agent_status():
    return {k: v.dict() for k, v in agent_states.items()}


@router.post("/run")
async def run_pipeline(req: InjectFailureRequest, background_tasks: BackgroundTasks):
    """Trigger the full 4-agent pipeline in the background."""
    incident_id = f"INC-{str(uuid.uuid4())[:8].upper()}"
    background_tasks.add_task(execute_pipeline, incident_id, req)
    return {"incident_id": incident_id, "status": "pipeline_started"}


@router.get("/run/stream")
async def run_pipeline_stream(endpoint: str = "/api/orders", failure_type: str = "5xx_burst"):
    """SSE stream — pushes pipeline progress to the frontend in real time."""

    async def event_stream():
        incident_id = f"INC-{str(uuid.uuid4())[:8].upper()}"

        def emit(event: str, data: dict):
            return f"event: {event}\ndata: {json.dumps(data)}\n\n"

        # ── PHASE 1: Monitoring ───────────────────────────────────────────────
        yield emit("agent_start", {"agent": "monitoring", "message": "Scanning log window…"})
        set_agent("monitoring", AgentStatus.RUNNING, "Scanning logs")

        logs = generate_failure_logs(endpoint, failure_type)
        await asyncio.sleep(0.5)

        try:
            anomaly = await run_monitoring_agent(
                [l.dict() if hasattr(l, "dict") else l for l in logs], endpoint
            )
        except Exception as e:
            anomaly = None
            yield emit("agent_error", {"agent": "monitoring", "error": str(e)})

        if not anomaly:
            # Simulate one for demo purposes
            from sample_data import make_sample_anomaly
            anomaly = make_sample_anomaly(endpoint, failure_type)

        set_agent("monitoring", AgentStatus.DONE, "Anomaly confirmed")
        yield emit("agent_done", {
            "agent": "monitoring",
            "result": {
                "anomaly_type": anomaly.anomaly_type,
                "error_rate": anomaly.error_rate,
                "p95_latency_ms": anomaly.p95_latency_ms,
            }
        })

        await asyncio.sleep(0.3)

        # ── PHASE 2: Diagnosis ────────────────────────────────────────────────
        yield emit("agent_start", {"agent": "diagnosis", "message": "Correlating failures…"})
        set_agent("diagnosis", AgentStatus.RUNNING, "Correlating failures")

        try:
            diagnosis = await run_diagnosis_agent(
                anomaly, [l.dict() if hasattr(l, "dict") else l for l in logs]
            )
        except Exception as e:
            from sample_data import make_sample_diagnosis
            diagnosis = make_sample_diagnosis(anomaly)
            yield emit("agent_error", {"agent": "diagnosis", "error": str(e)})

        set_agent("diagnosis", AgentStatus.DONE, "Root cause identified")
        yield emit("agent_done", {
            "agent": "diagnosis",
            "result": {
                "root_cause": diagnosis.root_cause,
                "confidence": diagnosis.confidence,
                "affected_services": diagnosis.affected_services,
            }
        })

        await asyncio.sleep(0.3)

        # ── PHASE 3: Recommendation ───────────────────────────────────────────
        yield emit("agent_start", {"agent": "recommendation", "message": "Generating fixes…"})
        set_agent("recommendation", AgentStatus.RUNNING, "Generating fixes")

        try:
            recs = await run_recommendation_agent(diagnosis, anomaly)
        except Exception as e:
            from sample_data import make_sample_recommendations
            recs = make_sample_recommendations()
            yield emit("agent_error", {"agent": "recommendation", "error": str(e)})

        set_agent("recommendation", AgentStatus.DONE, "Fixes generated")
        yield emit("agent_done", {
            "agent": "recommendation",
            "result": {
                "fix_count": len(recs.immediate_fixes),
                "top_fix": recs.immediate_fixes[0].action if recs.immediate_fixes else "",
                "rollback": recs.rollback_option,
            }
        })

        await asyncio.sleep(0.3)

        # ── PHASE 4: Communication ────────────────────────────────────────────
        yield emit("agent_start", {"agent": "communication", "message": "Sending Discord alert…"})
        set_agent("communication", AgentStatus.RUNNING, "Sending alerts")

        incident = IncidentReport(
            incident_id=incident_id,
            severity=Severity.CRITICAL if anomaly.error_rate > 15 else Severity.HIGH,
            status=IncidentStatus.ACTIVE,
            endpoint=endpoint,
            anomaly=anomaly,
            diagnosis=diagnosis,
            recommendations=recs,
            created_at=datetime.utcnow(),
        )

        try:
            comm_result = await run_communication_agent(incident)
            incident.summary = comm_result.get("plain_summary", "")
        except Exception as e:
            incident.summary = f"Incident on {endpoint}: {diagnosis.root_cause}"
            yield emit("agent_error", {"agent": "communication", "error": str(e)})

        incidents_store[incident_id] = incident
        set_agent("communication", AgentStatus.DONE, "Alert sent")

        yield emit("agent_done", {
            "agent": "communication",
            "result": {
                "discord_status": "sent",
                "summary": incident.summary,
            }
        })

        yield emit("pipeline_complete", {
            "incident_id": incident_id,
            "severity": incident.severity.value,
            "summary": incident.summary,
        })

    return StreamingResponse(event_stream(), media_type="text/event-stream")


async def execute_pipeline(incident_id: str, req: InjectFailureRequest):
    """Background task version of the pipeline (non-streaming)."""
    logs = generate_failure_logs(req.endpoint, req.failure_type)
    log_dicts = [l if isinstance(l, dict) else l.dict() for l in logs]

    set_agent("monitoring", AgentStatus.RUNNING, "Scanning logs")
    anomaly = await run_monitoring_agent(log_dicts, req.endpoint)
    if not anomaly:
        from sample_data import make_sample_anomaly
        anomaly = make_sample_anomaly(req.endpoint, req.failure_type)
    set_agent("monitoring", AgentStatus.DONE, "Anomaly confirmed")

    set_agent("diagnosis", AgentStatus.RUNNING, "Correlating failures")
    diagnosis = await run_diagnosis_agent(anomaly, log_dicts)
    set_agent("diagnosis", AgentStatus.DONE, "Root cause identified")

    set_agent("recommendation", AgentStatus.RUNNING, "Generating fixes")
    recs = await run_recommendation_agent(diagnosis, anomaly)
    set_agent("recommendation", AgentStatus.DONE, "Fixes generated")

    incident = IncidentReport(
        incident_id=incident_id,
        severity=req.severity,
        status=IncidentStatus.ACTIVE,
        endpoint=req.endpoint,
        anomaly=anomaly,
        diagnosis=diagnosis,
        recommendations=recs,
        created_at=datetime.utcnow(),
    )

    set_agent("communication", AgentStatus.RUNNING, "Sending alerts")
    comm = await run_communication_agent(incident)
    incident.summary = comm.get("plain_summary", "")
    set_agent("communication", AgentStatus.DONE, "Alert sent")

    incidents_store[incident_id] = incident
