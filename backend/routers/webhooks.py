from fastapi import APIRouter, HTTPException
import httpx
import os

router = APIRouter()


@router.post("/discord/test")
async def test_discord():
    url = os.environ.get("DISCORD_WEBHOOK_URL", "").strip()
    if not url or "YOUR_WEBHOOK" in url:
        raise HTTPException(400, "DISCORD_WEBHOOK_URL not configured in .env")
    payload = {
        "username": "SENTINEL/AI",
        "embeds": [{
            "title": "✅ Webhook Test",
            "description": "SENTINEL/AI is connected and ready to send incident alerts.",
            "color": 3066993,
            "footer": {"text": "SENTINEL/AI • API Failure Detection Agent"},
        }]
    }
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(url, json=payload, timeout=10)
        return {"status": "sent" if resp.status_code in (200, 204) else "error", "http": resp.status_code}
    except Exception as e:
        raise HTTPException(500, f"Discord request failed: {e}")
