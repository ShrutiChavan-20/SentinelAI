from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class Severity(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class IncidentStatus(str, Enum):
    ACTIVE = "active"
    DIAGNOSING = "diagnosing"
    RESOLVED = "resolved"
    MONITORING = "monitoring"


class AgentStatus(str, Enum):
    IDLE = "idle"
    RUNNING = "running"
    DONE = "done"
    ERROR = "error"


class LogEntry(BaseModel):
    timestamp: datetime
    level: str  # INFO, WARN, ERROR
    endpoint: str
    status_code: int
    latency_ms: int
    message: str
    request_id: Optional[str] = None


class AnomalyReport(BaseModel):
    endpoint: str
    error_rate: float
    p95_latency_ms: int
    anomaly_type: str  # "5xx_burst", "latency_spike", "timeout"
    detected_at: datetime
    log_window: List[LogEntry]


class DiagnosisResult(BaseModel):
    root_cause: str
    contributing_factors: List[str]
    affected_services: List[str]
    confidence: float  # 0.0 – 1.0
    evidence: List[str]


class Recommendation(BaseModel):
    priority: int
    action: str
    description: str
    estimated_impact: str
    code_snippet: Optional[str] = None


class RecommendationResult(BaseModel):
    immediate_fixes: List[Recommendation]
    rollback_option: Optional[str] = None
    retry_strategy: Optional[str] = None


class IncidentReport(BaseModel):
    incident_id: str
    severity: Severity
    status: IncidentStatus
    endpoint: str
    anomaly: AnomalyReport
    diagnosis: Optional[DiagnosisResult] = None
    recommendations: Optional[RecommendationResult] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    summary: Optional[str] = None


class AgentState(BaseModel):
    name: str
    status: AgentStatus
    last_action: Optional[str] = None
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class InjectFailureRequest(BaseModel):
    endpoint: str = "/api/orders"
    failure_type: str = "5xx_burst"  # "5xx_burst", "latency_spike", "timeout"
    severity: Severity = Severity.CRITICAL


class DiscordAlertPayload(BaseModel):
    incident: IncidentReport
    webhook_url: str
