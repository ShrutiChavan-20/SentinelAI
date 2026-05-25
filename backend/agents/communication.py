"""
Communication Agent
Sends Discord alerts, creates incident reports, explains issues in plain language.
Falls back to direct Discord send when no OpenAI key is configured.
"""

try:
    from crewai import Agent, Task, Crew
    from crewai_tools import BaseTool
    from langchain_openai import ChatOpenAI
    _CREWAI_AVAILABLE = True
except ImportError:
    _CREWAI_AVAILABLE = False
    BaseTool = object
import httpx
import asyncio
import json
import os
from datetime import datetime

from models.schemas import IncidentReport


SEVERITY_COLORS = {
    "critical": 15158332,   # red
    "high":     16744272,   # orange
    "medium":   3447003,    # blue
    "low":      3066993,    # green
}

SEVERITY_EMOJIS = {
    "critical": "🚨",
    "high":     "⚠️",
    "medium":   "🔔",
    "low":      "ℹ️",
}


if _CREWAI_AVAILABLE:
    class DiscordSenderTool(BaseTool):
        name: str = "send_discord_alert"
        description: str = "Sends a formatted Discord embed alert to the configured webhook URL."

        def _run(self, payload_json: str) -> str:
            payload = json.loads(payload_json)
            webhook_url = os.environ.get("DISCORD_WEBHOOK_URL", "").strip()
            if not webhook_url or "YOUR_WEBHOOK" in webhook_url:
                return json.dumps({"status": "skipped", "reason": "DISCORD_WEBHOOK_URL not configured"})

            try:
                resp = httpx.post(webhook_url, json=payload, timeout=10)
                return json.dumps({"status": "sent", "http_status": resp.status_code})
            except Exception as e:
                return json.dumps({"status": "error", "error": str(e)})


def build_discord_embed(incident: IncidentReport) -> dict:
    """Build a rich Discord embed payload."""
    sev = incident.severity.value
    emoji = SEVERITY_EMOJIS.get(sev, "🔔")
    color = SEVERITY_COLORS.get(sev, 3447003)

    fields = [
        {"name": "📍 Endpoint", "value": f"`{incident.endpoint}`", "inline": True},
        {"name": "🏷️ Severity", "value": sev.upper(), "inline": True},
        {"name": "⏰ Detected", "value": incident.created_at.strftime("%H:%M:%S UTC"), "inline": True},
    ]

    if incident.anomaly:
        fields.append({
            "name": "📊 Metrics",
            "value": (
                f"Error rate: **{incident.anomaly.error_rate:.1f}%**\n"
                f"P95 latency: **{incident.anomaly.p95_latency_ms}ms**"
            ),
            "inline": False,
        })

    if incident.diagnosis:
        fields.append({
            "name": "🔬 Root Cause",
            "value": incident.diagnosis.root_cause[:500],
            "inline": False,
        })

    if incident.recommendations and incident.recommendations.immediate_fixes:
        top_fix = incident.recommendations.immediate_fixes[0]
        fields.append({
            "name": "💡 Top Fix",
            "value": f"**{top_fix.action}**\n{top_fix.description}",
            "inline": False,
        })

        if top_fix.code_snippet:
            fields.append({
                "name": "📋 Command",
                "value": f"```\n{top_fix.code_snippet[:800]}\n```",
                "inline": False,
            })

    if incident.recommendations and incident.recommendations.rollback_option:
        fields.append({
            "name": "⏮️ Rollback",
            "value": incident.recommendations.rollback_option,
            "inline": False,
        })

    return {
        "username": "SENTINEL/AI",
        "embeds": [{
            "title": f"{emoji} Incident {incident.incident_id}",
            "description": incident.summary or f"API failure detected on `{incident.endpoint}`",
            "color": color,
            "fields": fields,
            "footer": {"text": "SENTINEL/AI • API Failure Detection Agent"},
            "timestamp": incident.created_at.isoformat(),
        }]
    }


def _build_plain_summary(incident: IncidentReport) -> str:
    diag = incident.diagnosis.root_cause if incident.diagnosis else "unknown cause"
    fix = ""
    if incident.recommendations and incident.recommendations.immediate_fixes:
        fix = f" Recommended action: {incident.recommendations.immediate_fixes[0].action}."
    return (
        f"Incident {incident.incident_id}: {incident.severity.value.upper()} failure detected on "
        f"{incident.endpoint}. Root cause: {diag}.{fix}"
    )


async def run_communication_agent(incident: IncidentReport) -> dict:
    """Send Discord alert and return plain language summary."""
    webhook_url = os.environ.get("DISCORD_WEBHOOK_URL", "").strip()

    # Always send Discord directly (belt-and-suspenders regardless of LLM)
    discord_status = "skipped"
    if webhook_url and "YOUR_WEBHOOK" not in webhook_url:
        try:
            embed = build_discord_embed(incident)
            async with httpx.AsyncClient() as client:
                resp = await client.post(webhook_url, json=embed, timeout=10)
            discord_status = "sent" if resp.status_code in (200, 204) else f"error:{resp.status_code}"
        except Exception as e:
            discord_status = f"error:{e}"

    api_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if not api_key or api_key.startswith("sk-your"):
        return {
            "discord_status": discord_status,
            "plain_summary": _build_plain_summary(incident),
            "embed_preview": build_discord_embed(incident),
        }

    if not _CREWAI_AVAILABLE:
        return {
            "discord_status": discord_status,
            "plain_summary": _build_plain_summary(incident),
            "embed_preview": build_discord_embed(incident),
        }

    try:
        llm = ChatOpenAI(model="gpt-4o", api_key=api_key, temperature=0.3)

        agent = Agent(
            role="Incident Communication Specialist",
            goal=(
                "Translate complex technical failures into clear, actionable alerts "
                "for developers and stakeholders."
            ),
            backstory=(
                "You are a technical writer and incident manager who bridges the gap between "
                "engineers and business stakeholders. You write clear, concise incident reports "
                "and send real-time alerts that give teams exactly what they need to act fast."
            ),
            tools=[DiscordSenderTool()],
            llm=llm,
            verbose=False,
            allow_delegation=False,
        )

        embed = build_discord_embed(incident)
        payload_json = json.dumps(embed)

        task = Task(
            description=(
                f"An incident has been fully diagnosed. Write a plain-language summary.\n\n"
                f"Incident ID: {incident.incident_id}\n"
                f"Endpoint: {incident.endpoint}\n"
                f"Severity: {incident.severity.value.upper()}\n"
                f"Root cause: {incident.diagnosis.root_cause if incident.diagnosis else 'Unknown'}\n\n"
                f"Write a 2-3 sentence plain English summary of the incident for non-technical stakeholders."
            ),
            expected_output="A JSON object with: plain_summary (str).",
            agent=agent,
        )

        crew = Crew(agents=[agent], tasks=[task], verbose=False)
        result = await asyncio.get_event_loop().run_in_executor(None, crew.kickoff)

        try:
            raw = str(result).strip()
            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            data = json.loads(raw)
            plain_summary = data.get("plain_summary", str(result))
        except Exception:
            plain_summary = str(result) if str(result) else _build_plain_summary(incident)

        return {
            "discord_status": discord_status,
            "plain_summary": plain_summary,
            "embed_preview": build_discord_embed(incident),
        }

    except Exception:
        return {
            "discord_status": discord_status,
            "plain_summary": _build_plain_summary(incident),
            "embed_preview": build_discord_embed(incident),
        }
