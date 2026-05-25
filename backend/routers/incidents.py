from fastapi import APIRouter, HTTPException
from typing import List
from datetime import datetime

from models.schemas import IncidentReport, IncidentStatus
from routers.agents import incidents_store

router = APIRouter()


@router.get("/", response_model=List[IncidentReport])
async def list_incidents():
    return list(incidents_store.values())


@router.get("/{incident_id}", response_model=IncidentReport)
async def get_incident(incident_id: str):
    inc = incidents_store.get(incident_id)
    if not inc:
        raise HTTPException(404, f"Incident {incident_id} not found")
    return inc


@router.patch("/{incident_id}/resolve")
async def resolve_incident(incident_id: str):
    inc = incidents_store.get(incident_id)
    if not inc:
        raise HTTPException(404, f"Incident {incident_id} not found")
    inc.status = IncidentStatus.RESOLVED
    inc.resolved_at = datetime.utcnow()
    incidents_store[incident_id] = inc
    return {"status": "resolved", "incident_id": incident_id}


@router.delete("/{incident_id}")
async def delete_incident(incident_id: str):
    if incident_id not in incidents_store:
        raise HTTPException(404, f"Incident {incident_id} not found")
    del incidents_store[incident_id]
    return {"status": "deleted"}
