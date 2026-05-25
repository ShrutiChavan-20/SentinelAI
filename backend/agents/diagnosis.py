"""
Diagnosis Agent
Reads logs, correlates failures, identifies root cause using OpenAI.
Falls back to pattern-matched diagnosis when no API key is configured.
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
from typing import List
import asyncio
import json
import os

from models.schemas import AnomalyReport, DiagnosisResult
from tools.log_parser import group_errors_by_type, extract_slow_queries, find_dependency_failures


if _CREWAI_AVAILABLE:
    class CorrelationTool(BaseTool):
        name: str = "correlate_failures"
        description: str = (
            "Given a JSON log window and anomaly details, correlates failures across time, "
            "identifies patterns, and extracts evidence for root cause analysis."
        )

        def _run(self, input_json: str) -> str:
            try:
                data = json.loads(input_json)
            except Exception:
                return json.dumps({"error": "invalid JSON input"})

            logs = data.get("logs", [])
            anomaly_type = data.get("anomaly_type", "")

            error_groups = group_errors_by_type(logs)
            slow_queries = extract_slow_queries(logs)
            dep_failures = find_dependency_failures(logs)

            timeline = []
            for log in sorted(logs, key=lambda x: x.get("timestamp", ""))[:5]:
                if log.get("status_code", 200) >= 400:
                    timeline.append({
                        "time": log.get("timestamp"),
                        "endpoint": log.get("endpoint"),
                        "status": log.get("status_code"),
                        "latency": log.get("latency_ms"),
                        "message": log.get("message", ""),
                    })

            return json.dumps({
                "error_groups": error_groups,
                "slow_queries": slow_queries,
                "dependency_failures": dep_failures,
                "first_failure_timeline": timeline,
                "pattern_summary": (
                    f"Found {len(error_groups)} error types, "
                    f"{len(slow_queries)} slow queries, "
                    f"{len(dep_failures)} dependency issues."
                ),
            })


def _rule_based_diagnosis(anomaly: AnomalyReport) -> DiagnosisResult:
    """Pattern-matched fallback when no LLM is available."""
    if anomaly.anomaly_type == "latency_spike":
        root_cause = "Database slow query causing connection pool exhaustion"
        factors = ["Missing database index", "High concurrent traffic", "No query cache"]
        services = [anomaly.endpoint, "database", "connection-pool"]
        evidence = [
            f"P95 latency {anomaly.p95_latency_ms}ms far exceeds 300ms threshold",
            "Latency degradation without proportional error spike suggests DB bottleneck",
        ]
    elif anomaly.anomaly_type == "5xx_burst":
        root_cause = "Upstream service failure triggering cascade of 5xx responses"
        factors = ["No circuit breaker", "High traffic load", "Missing retry logic"]
        services = [anomaly.endpoint, "upstream-service", "downstream-consumers"]
        evidence = [
            f"Error rate {anomaly.error_rate:.1f}% far above 5% threshold",
            "5xx burst pattern indicates upstream dependency failure",
        ]
    else:  # timeout
        root_cause = "Network partition or service-to-service timeout"
        factors = ["No timeout configuration", "Network instability", "Missing health checks"]
        services = [anomaly.endpoint, "api-gateway", "network-layer"]
        evidence = [
            f"P95 latency {anomaly.p95_latency_ms}ms suggests complete request hangs",
            "Timeout pattern consistent with network or service unavailability",
        ]

    return DiagnosisResult(
        root_cause=root_cause,
        contributing_factors=factors,
        affected_services=services,
        confidence=0.82,
        evidence=evidence,
    )


async def run_diagnosis_agent(anomaly: AnomalyReport, logs: List[dict]) -> DiagnosisResult:
    """Run the diagnosis agent and return a DiagnosisResult."""
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if not api_key or api_key.startswith("sk-your"):
        return _rule_based_diagnosis(anomaly)

    if not _CREWAI_AVAILABLE:
        return _rule_based_diagnosis(anomaly)

    try:
        llm = ChatOpenAI(model="gpt-4o", api_key=api_key, temperature=0.1)

        agent = Agent(
            role="Root Cause Analysis Engineer",
            goal=(
                "Identify the precise root cause of API failures by correlating log patterns, "
                "dependency failures, and database issues."
            ),
            backstory=(
                "You are a senior backend engineer who specializes in post-mortem analysis. "
                "You can trace cascading failures through distributed systems and pinpoint "
                "the original trigger within minutes."
            ),
            tools=[CorrelationTool()],
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        anomaly_summary = {
            "endpoint": anomaly.endpoint,
            "anomaly_type": anomaly.anomaly_type,
            "error_rate": anomaly.error_rate,
            "p95_latency_ms": anomaly.p95_latency_ms,
        }
        input_json = json.dumps({"logs": logs[:100], "anomaly_type": anomaly.anomaly_type})

        task = Task(
            description=(
                f"An anomaly has been detected:\n{json.dumps(anomaly_summary, indent=2)}\n\n"
                f"Use the correlate_failures tool with this input:\n{input_json}\n\n"
                f"Then determine:\n"
                f"1. What is the root cause?\n"
                f"2. What are the contributing factors?\n"
                f"3. Which services are affected?\n"
                f"4. How confident are you (0.0 to 1.0)?\n"
                f"5. What evidence supports your conclusion?"
            ),
            expected_output=(
                "A JSON object with: root_cause (str), contributing_factors (list of str), "
                "affected_services (list of str), confidence (float 0-1), evidence (list of str)."
            ),
            agent=agent,
        )

        crew = Crew(agents=[agent], tasks=[task], verbose=False)
        result = await asyncio.get_event_loop().run_in_executor(None, crew.kickoff)

        raw = str(result).strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        data = json.loads(raw)

        return DiagnosisResult(
            root_cause=data.get("root_cause", "Unknown"),
            contributing_factors=data.get("contributing_factors", []),
            affected_services=data.get("affected_services", []),
            confidence=float(data.get("confidence", 0.8)),
            evidence=data.get("evidence", []),
        )

    except Exception:
        return _rule_based_diagnosis(anomaly)
