"""
Sample data generators — used for demo mode and as fallbacks
when OpenAI API key is not configured.
"""

import random
import uuid
from datetime import datetime, timezone, timedelta
from typing import List

from models.schemas import (
    LogEntry, AnomalyReport, DiagnosisResult,
    RecommendationResult, Recommendation,
)


def generate_normal_logs(endpoint: str, count: int = 100) -> List[dict]:
    logs = []
    base = datetime.now(timezone.utc) - timedelta(seconds=count * 2)
    for i in range(count):
        logs.append({
            "timestamp": (base + timedelta(seconds=i * 2)).isoformat(),
            "level": "INFO",
            "endpoint": endpoint,
            "status_code": random.choice([200, 200, 200, 201, 204]),
            "latency_ms": random.randint(80, 200),
            "message": f"Request completed on {endpoint}",
            "request_id": f"req_{uuid.uuid4().hex[:8]}",
        })
    return logs


def generate_failure_logs(endpoint: str, failure_type: str, count: int = 150) -> List[dict]:
    logs = []
    base = datetime.now(timezone.utc) - timedelta(seconds=count * 2)

    for i in range(count):
        ts = (base + timedelta(seconds=i * 2)).isoformat()
        is_failure_window = i > count // 2

        if not is_failure_window:
            logs.append({
                "timestamp": ts,
                "level": "INFO",
                "endpoint": endpoint,
                "status_code": 200,
                "latency_ms": random.randint(80, 180),
                "message": f"Request completed on {endpoint}",
                "request_id": f"req_{uuid.uuid4().hex[:8]}",
            })
        else:
            if failure_type == "5xx_burst":
                status = random.choice([500, 502, 503, 503, 503])
                latency = random.randint(900, 2500)
                msg = f"Service error on {endpoint}: upstream connection pool exhausted"
            elif failure_type == "latency_spike":
                status = random.choice([200, 200, 504])
                latency = random.randint(1500, 5000)
                msg = f"Slow query detected on {endpoint}: db query took {latency}ms"
            else:  # timeout
                status = random.choice([504, 408, 503])
                latency = random.randint(5000, 30000)
                msg = f"Request timeout on {endpoint} after {latency}ms"

            level = "ERROR" if status >= 500 else "WARN"
            logs.append({
                "timestamp": ts,
                "level": level,
                "endpoint": endpoint,
                "status_code": status,
                "latency_ms": latency,
                "message": msg,
                "request_id": f"req_{uuid.uuid4().hex[:8]}",
            })

    return logs


def make_sample_anomaly(endpoint: str, failure_type: str) -> AnomalyReport:
    if failure_type == "5xx_burst":
        error_rate = random.uniform(18, 28)
        p95 = random.randint(900, 2000)
    elif failure_type == "latency_spike":
        error_rate = random.uniform(2, 8)
        p95 = random.randint(1800, 5000)
    else:
        error_rate = random.uniform(10, 20)
        p95 = random.randint(5000, 30000)

    return AnomalyReport(
        endpoint=endpoint,
        error_rate=round(error_rate, 2),
        p95_latency_ms=p95,
        anomaly_type=failure_type,
        detected_at=datetime.now(timezone.utc),
        log_window=[],
    )


def make_sample_diagnosis(anomaly: AnomalyReport) -> DiagnosisResult:
    causes = {
        "5xx_burst": (
            "Database connection pool exhausted due to missing index on orders_table.customer_id, "
            "causing full table scans averaging 4.2s per query.",
            ["Missing DB index", "High concurrent traffic", "No circuit breaker"],
            [anomaly.endpoint, "db-primary", "orders-service"],
            [
                f"Error rate {anomaly.error_rate:.1f}% far exceeds 5% threshold",
                f"P95 latency {anomaly.p95_latency_ms}ms exceeds 300ms threshold",
                "All errors concentrated on single endpoint",
                "DB slow query log shows orders_table full scan",
            ],
        ),
        "latency_spike": (
            "Upstream payment gateway experiencing high response times, causing cascading "
            "latency across dependent services.",
            ["Upstream gateway degraded", "No timeout configured", "Missing cache layer"],
            [anomaly.endpoint, "payment-gateway", "redis-cache"],
            [
                f"P95 latency {anomaly.p95_latency_ms}ms — 10x above baseline",
                "Payment gateway health check returning 200 but with 4s response time",
                "No caching layer between API and gateway",
            ],
        ),
        "timeout": (
            "Service-to-service timeout due to network partition between api-gateway and orders-service.",
            ["Network partition", "No retry logic", "Missing health checks"],
            [anomaly.endpoint, "api-gateway", "orders-service"],
            [
                "All timeouts started at same timestamp (14:32:07)",
                "Network packet loss detected between zones",
                "No circuit breaker to fail fast",
            ],
        ),
    }

    root, factors, services, evidence = causes.get(
        anomaly.anomaly_type,
        causes["5xx_burst"]
    )

    return DiagnosisResult(
        root_cause=root,
        contributing_factors=factors,
        affected_services=services,
        confidence=0.88,
        evidence=evidence,
    )


def make_sample_recommendations() -> RecommendationResult:
    return RecommendationResult(
        immediate_fixes=[
            Recommendation(
                priority=1,
                action="Add missing database index",
                description="Create index on orders_table.customer_id to eliminate full table scans",
                estimated_impact="95% reduction in query time (from 4.2s → ~50ms)",
                code_snippet="CREATE INDEX CONCURRENTLY idx_orders_customer_id ON orders(customer_id);",
            ),
            Recommendation(
                priority=2,
                action="Increase DB connection pool size",
                description="Raise max connections from 100 to 200 in database config",
                estimated_impact="Handles 2x concurrent load without queuing",
                code_snippet="# config/database.yaml\npool:\n  max_connections: 200\n  timeout: 30s",
            ),
            Recommendation(
                priority=3,
                action="Add circuit breaker",
                description="Wrap /api/orders DB calls with circuit breaker (failure_threshold=5, recovery=30s)",
                estimated_impact="Prevents cascade failures, fails fast to protect other services",
                code_snippet=(
                    "from circuitbreaker import circuit\n\n"
                    "@circuit(failure_threshold=5, recovery_timeout=30)\n"
                    "def get_orders(customer_id):\n"
                    "    return db.query(Orders).filter_by(customer_id=customer_id).all()"
                ),
            ),
        ],
        rollback_option="Revert orders-service from v2.4.1 → v2.3.9: `kubectl rollout undo deployment/orders-service`",
        retry_strategy="Exponential backoff: 3 retries, wait=2^n seconds, max=30s, jitter=±1s",
    )
