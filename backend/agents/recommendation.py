"""
Recommendation Agent
Generates fix recommendations, rollback options, and retry strategies.
Falls back to pattern-matched fixes when no API key is configured.
"""

try:
    from crewai import Agent, Task, Crew
    from crewai_tools import BaseTool
    from langchain_openai import ChatOpenAI
    _CREWAI_AVAILABLE = True
except ImportError:
    _CREWAI_AVAILABLE = False
    BaseTool = object
from typing import List
import asyncio
import json
import os

from models.schemas import AnomalyReport, DiagnosisResult, RecommendationResult, Recommendation


if _CREWAI_AVAILABLE:
    class FixGeneratorTool(BaseTool):
        name: str = "generate_fixes"
        description: str = (
            "Given a root cause and diagnosis, generates ranked fix recommendations "
            "with code snippets where applicable."
        )

        def _run(self, diagnosis_json: str) -> str:
            try:
                data = json.loads(diagnosis_json)
            except Exception:
                return json.dumps({"fixes": []})

            root_cause = data.get("root_cause", "").lower()
            fixes = []

            if "index" in root_cause or "slow query" in root_cause or "database" in root_cause:
                fixes.append({
                    "priority": 1,
                    "action": "Add missing database index",
                    "description": "Create index on the column causing full table scans",
                    "estimated_impact": "95% reduction in query time",
                    "code_snippet": "CREATE INDEX CONCURRENTLY idx_orders_customer_id ON orders(customer_id);",
                })
                fixes.append({
                    "priority": 2,
                    "action": "Increase connection pool size",
                    "description": "Raise the max DB connections from 100 to 200 in config",
                    "estimated_impact": "Handles 2x concurrent requests without queuing",
                    "code_snippet": "# config/database.yaml\npool:\n  max_connections: 200\n  min_connections: 10\n  timeout: 30s",
                })

            if "timeout" in root_cause or "upstream" in root_cause or "cascade" in root_cause or "network" in root_cause:
                fixes.append({
                    "priority": 1,
                    "action": "Add circuit breaker",
                    "description": "Wrap upstream calls with a circuit breaker pattern",
                    "estimated_impact": "Prevents cascade failures, fails fast",
                    "code_snippet": (
                        "from circuitbreaker import circuit\n\n"
                        "@circuit(failure_threshold=5, recovery_timeout=30)\n"
                        "def call_upstream_service(payload):\n"
                        "    return requests.post(UPSTREAM_URL, json=payload, timeout=5)"
                    ),
                })

            if "retry" in root_cause or "transient" in root_cause:
                fixes.append({
                    "priority": 2,
                    "action": "Implement exponential backoff retry",
                    "description": "Add retry logic with jitter for transient failures",
                    "estimated_impact": "Resolves ~80% of transient errors automatically",
                    "code_snippet": (
                        "from tenacity import retry, stop_after_attempt, wait_exponential\n\n"
                        "@retry(stop=stop_after_attempt(3),\n"
                        "       wait=wait_exponential(multiplier=1, min=1, max=10))\n"
                        "def resilient_call():\n"
                        "    return api_client.get('/api/orders')"
                    ),
                })

            # Always include a monitoring fix
            fixes.append({
                "priority": len(fixes) + 1,
                "action": "Add health check endpoint",
                "description": "Expose /health with DB connectivity and dependency checks",
                "estimated_impact": "Enables faster detection of future incidents",
                "code_snippet": (
                    "@app.get('/health')\nasync def health():\n"
                    "    db_ok = await check_db_connection()\n"
                    "    return {'status': 'ok' if db_ok else 'degraded', 'db': db_ok}"
                ),
            })

            return json.dumps({"fixes": fixes})


def _rule_based_recommendations(diagnosis: DiagnosisResult, anomaly: AnomalyReport) -> RecommendationResult:
    """Pattern-matched fixes as fallback."""
    tool = FixGeneratorTool()
    raw = tool._run(json.dumps({
        "root_cause": diagnosis.root_cause,
        "contributing_factors": diagnosis.contributing_factors,
        "anomaly_type": anomaly.anomaly_type,
    }))
    data = json.loads(raw)

    fixes = [
        Recommendation(
            priority=f.get("priority", i + 1),
            action=f.get("action", ""),
            description=f.get("description", ""),
            estimated_impact=f.get("estimated_impact", ""),
            code_snippet=f.get("code_snippet"),
        )
        for i, f in enumerate(data.get("fixes", []))
    ]

    if not fixes:
        fixes = [Recommendation(
            priority=1,
            action="Investigate and resolve root cause",
            description=diagnosis.root_cause,
            estimated_impact="Resolves primary failure",
            code_snippet=None,
        )]

    return RecommendationResult(
        immediate_fixes=fixes,
        rollback_option="Revert to last known good deployment",
        retry_strategy="Exponential backoff with 3 retries, max 30s wait",
    )


async def run_recommendation_agent(
    diagnosis: DiagnosisResult, anomaly: AnomalyReport
) -> RecommendationResult:
    """Run the recommendation agent and return a RecommendationResult."""
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if not api_key or api_key.startswith("sk-your"):
        return _rule_based_recommendations(diagnosis, anomaly)

    if not _CREWAI_AVAILABLE:
        return _rule_based_recommendations(diagnosis, anomaly)

    try:
        llm = ChatOpenAI(model="gpt-4o", api_key=api_key, temperature=0.2)

        agent = Agent(
            role="Reliability Engineering Fix Strategist",
            goal=(
                "Generate precise, actionable remediation steps for API failures, "
                "ranked by impact and implementation speed."
            ),
            backstory=(
                "You are a principal SRE who has resolved hundreds of production incidents. "
                "You know every pattern: connection pool exhaustion, cascade failures, "
                "missing indexes, bad deploys. You generate battle-tested fixes immediately."
            ),
            tools=[FixGeneratorTool()],
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        diagnosis_json = json.dumps({
            "root_cause": diagnosis.root_cause,
            "contributing_factors": diagnosis.contributing_factors,
            "affected_services": diagnosis.affected_services,
            "anomaly_type": anomaly.anomaly_type,
        })

        task = Task(
            description=(
                f"Based on this diagnosis, generate fix recommendations:\n"
                f"{diagnosis_json}\n\n"
                f"Use the generate_fixes tool, then provide:\n"
                f"1. Ranked immediate fixes (with code snippets)\n"
                f"2. A rollback option if the issue is deploy-related\n"
                f"3. A retry strategy for transient failures\n"
                f"Be specific with commands, config keys, and code."
            ),
            expected_output=(
                "A JSON object with: immediate_fixes (list of fix objects with priority, action, "
                "description, estimated_impact, code_snippet), rollback_option (str or null), "
                "retry_strategy (str or null)."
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

        fixes = [
            Recommendation(
                priority=f.get("priority", i + 1),
                action=f.get("action", ""),
                description=f.get("description", ""),
                estimated_impact=f.get("estimated_impact", ""),
                code_snippet=f.get("code_snippet"),
            )
            for i, f in enumerate(data.get("immediate_fixes", []))
        ]

        return RecommendationResult(
            immediate_fixes=fixes,
            rollback_option=data.get("rollback_option"),
            retry_strategy=data.get("retry_strategy"),
        )

    except Exception:
        return _rule_based_recommendations(diagnosis, anomaly)
