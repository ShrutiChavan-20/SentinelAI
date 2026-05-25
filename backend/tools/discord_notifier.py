"""
Discord webhook notifier — standalone utility (also used by communication agent).
"""

import httpx
import os
from typing import Optional


async def send_discord_message(content: str, webhook_url: Optional[str] = None) -> bool:
    url = webhook_url or os.environ.get("DISCORD_WEBHOOK_URL", "")
    if not url:
        print("[discord] DISCORD_WEBHOOK_URL not set — skipping notification")
        return False
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(url, json={"content": content}, timeout=10)
            return resp.status_code in (200, 204)
    except Exception as e:
        print(f"[discord] Error sending message: {e}")
        return False


async def send_discord_embed(embed: dict, webhook_url: Optional[str] = None) -> bool:
    url = webhook_url or os.environ.get("DISCORD_WEBHOOK_URL", "")
    if not url:
        return False
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(url, json=embed, timeout=10)
            return resp.status_code in (200, 204)
    except Exception as e:
        print(f"[discord] Error sending embed: {e}")
        return False
