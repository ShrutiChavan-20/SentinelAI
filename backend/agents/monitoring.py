"""
Monitoring Agent
Watches API logs, detects anomalies and latency spikes.
Uses CrewAI + OpenAI to intelligently scan log windows.
Falls back to rule-based detection when no API key is configured.
"""

try:
    from crewai import Agent, Task, Crew
    from crewai_tools import BaseTool
    from langchain_openai import ChatOpenAI
    _CREWAI_AVAILABLE = True
except ImportError:
    _CREWAI_AVAILABLE = False
    BaseTool = object
from datetime import datetime
from typing import List, Optional
import asyncio
import json
import os

from models.schemas import LogEntry, AnomalyReport
from tools.log_parser import compute_error_rate, compute_p95_latency

# ── Thresholds ────────────────────────────────────────────────────────────────
ERROR_RATE_THRESHOLD = 5.0      # percent
LATENCY_THRESHOLD_MS = 300      # P95 ms
MIN_SAMPLES = 10                # minimum log entries before alerting


if _CREWAI_AVAILABLE:
    class LogScanTool(BaseTool):
        name: str = "log_scan"
        description: str = (
            "Scans the provided JSON log window and returns a summary of error rates, "
            "latency percentiles, status code distribution, and any anomalies found."
        )

        def _run(self, logs_json: str) -> str:
            try:
                logs = json.loads(logs_json)
            except Exception:
                return json.dumps({"status": "parse_error"})

            if len(logs) < MIN_SAMPLES:
                return json.dumps({"status": "insufficient_data", "count": len(logs)})

            error_rate = compute_error_rate(logs)
            p95 = compute_p95_latency(logs)
            status_dist = {}
            for log in logs:
                code = str(log.get("status_code", 0))
                status_dist[code] = status_dist.get(code, 0) + 1

            anomalies = []
            if error_rate > ERROR_RATE_THRESHOLD:
                anomalies.append(f"error_rate={error_rate:.1f}% exceeds threshold={ERROR_RATE_THRESHOLD}%")
            if p95 > LATENCY_THRESHOLD_MS:
                anomalies.append(f"p95_latency={p95}ms exceeds threshold={LATENCY_THRESHOLD_MS}ms")

            return json.dumps({
                "error_rate": error_rate,
                "p95_latency_ms": p95,
                "status_distribution": status_dist,
                "total_requests": len(logs),
                "anomalies": anomalies,
            })


def _rule_based_monitoring(logs: List[dict], endpoint: str) -> Optional[AnomalyReport]:
    """Fallback: detect anomalies purely from thresholds — no LLM needed."""
    error_rate = compute_error_rate(logs)
    p95 = compute_p95_latency(logs)

    if error_rate <= ERROR_RATE_THRESHOLD and p95 <= LATENCY_THRESHOLD_MS:
        return None

    if error_rate > ERROR_RATE_THRESHOLD:
        anomaly_type = "5xx_burst"
    elif p95 > LATENCY_THRESHOLD_MS * 5:
        anomaly_type = "timeout"
    else:
        anomaly_type = "latency_spike"

    log_entries = []
    for l in logs[:20]:
        try:
            ts = l.get("timestamp", "")
            if isinstance(ts, str):
                ts = datetime.fromisoformat(ts.replace("Z", "+00:00"))
            log_entries.append(LogEntry(
                timestamp=ts,
                level=l.get("level", "INFO"),
                endpoint=l.get("endpoint", endpoint),
                status_code=l.get("status_code", 200),
                latency_ms=l.get("latency_ms", 0),
                message=l.get("message", ""),
                request_id=l.get("request_id"),
            ))
        except Exception:
            continue

    return AnomalyReport(
        endpoint=endpoint,
        error_rate=error_rate,
        p95_latency_ms=p95,
        anomaly_type=anomaly_type,
        detected_at=datetime.utcnow(),
        log_window=log_entries,
    )


async def run_monitoring_agent(logs: List[dict], endpoint: str) -> Optional[AnomalyReport]:
    """
    Run the monitoring agent on a log window.
    Returns an AnomalyReport if an anomaly is detected, else None.
    Falls back to rule-based detection if no OpenAI key is configured.
    """
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if not api_key or api_key.startswith("sk-your"):
        # Demo / no-key mode: use rule-based detection
        return _rule_based_monitoring(logs, endpoint)

    if not _CREWAI_AVAILABLE:
        return _rule_based_monitoring(logs, endpoint)

    try:
        llm = ChatOpenAI(model="gpt-4o", api_key=api_key, temperature=0.1)

        agent = Agent(
            role="API Monitoring Specialist",
            goal=(
                "Continuously analyze API log streams to detect anomalies, latency spikes, "
                "and error bursts before users are impacted."
            ),
            backstory=(
                "You are an expert SRE with 10+ years experience monitoring distributed systems. "
                "You have a sharp eye for statistical anomalies and can distinguish genuine failures "
                "from normal noise in seconds."
            ),
            tools=[LogScanTool()],
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        logs_json = json.dumps(logs)
        task = Task(
            description=(
                f"Analyze the following API log window for endpoint '{endpoint}'. "
                f"Use the log_scan tool to compute metrics, then determine:\n"
                f"1. Is there an anomaly? What type (5xx_burst / latency_spike / timeout)?\n"
                f"2. When did the anomaly start?\n"
                f"3. How severe is it?\n\n"
                f"Log data (JSON):\n{logs_json}"
            ),
            expected_output=(
                "A JSON object with fields: anomaly_detected (bool), anomaly_type (str), "
                "error_rate (float), p95_latency_ms (int), started_at (ISO timestamp), "
                "severity (critical/high/medium/low), summary (str)."
            ),
            agent=agent,
        )

        crew = Crew(agents=[agent], tasks=[task], verbose=False)
        # Run blocking CrewAI in thread pool to avoid blocking the event loop
        result = await asyncio.get_event_loop().run_in_executor(None, crew.kickoff)

        raw = str(result).strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        data = json.loads(raw)

        if not data.get("anomaly_detected", False):
            return None

        log_entries = []
        for l in logs[:20]:
            try:
                ts = l.get("timestamp", "")
                if isinstance(ts, str):
                    ts = datetime.fromisoformat(ts.replace("Z", "+00:00"))
                log_entries.append(LogEntry(
                    timestamp=ts,
                    level=l.get("level", "INFO"),
                    endpoint=l.get("endpoint", endpoint),
                    status_code=l.get("status_code", 200),
                    latency_ms=l.get("latency_ms", 0),
                    message=l.get("message", ""),
                    request_id=l.get("request_id"),
                ))
            except Exception:
                continue

        return AnomalyReport(
            endpoint=endpoint,
            error_rate=data.get("error_rate", 0),
            p95_latency_ms=data.get("p95_latency_ms", 0),
            anomaly_type=data.get("anomaly_type", "unknown"),
            detected_at=datetime.utcnow(),
            log_window=log_entries,
        )

    except Exception:
        # Any LLM failure → fall back to rule-based
        return _rule_based_monitoring(logs, endpoint)
