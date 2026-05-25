from fastapi import APIRouter
from fastapi.responses import StreamingResponse
import asyncio
import json
import random
from datetime import datetime, timezone

router = APIRouter()

ENDPOINTS = ["/api/auth", "/api/orders", "/api/users", "/api/payments"]
NORMAL_STATUS = [200, 200, 200, 200, 200, 201, 204, 301, 304]
ERROR_STATUS = [400, 401, 403, 404, 429, 500, 502, 503, 504]


def make_log(spike: bool = False):
    endpoint = random.choice(ENDPOINTS)
    is_error = random.random() < (0.25 if spike else 0.03)
    status = random.choice(ERROR_STATUS) if is_error else random.choice(NORMAL_STATUS)
    latency = random.randint(800, 3000) if spike else random.randint(60, 250)
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "level": "ERROR" if is_error else ("WARN" if latency > 200 else "INFO"),
        "endpoint": endpoint,
        "status_code": status,
        "latency_ms": latency,
        "message": (
            f"Request to {endpoint} failed with {status}"
            if is_error
            else f"Request to {endpoint} completed in {latency}ms"
        ),
        "request_id": f"req_{random.randint(100000,999999)}",
    }


@router.get("/stream")
async def stream_logs(spike: bool = False):
    """SSE stream of live log entries."""
    async def generate():
        while True:
            log = make_log(spike)
            yield f"data: {json.dumps(log)}\n\n"
            await asyncio.sleep(random.uniform(0.3, 1.2))

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.get("/recent")
async def recent_logs(limit: int = 50, spike: bool = False):
    return [make_log(spike) for _ in range(limit)]


@router.get("/metrics")
async def metrics(spike: bool = False):
    logs = [make_log(spike) for _ in range(100)]
    errors = sum(1 for l in logs if l["status_code"] >= 400)
    latencies = sorted(l["latency_ms"] for l in logs)
    p95 = latencies[int(len(latencies) * 0.95)]
    return {
        "error_rate": round(errors / len(logs) * 100, 2),
        "p95_latency_ms": p95,
        "requests_per_second": round(random.uniform(700, 950), 1),
        "total_requests": len(logs),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
