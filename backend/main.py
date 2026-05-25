"""
SENTINEL/AI — API Failure Detection & Debugging Agent
FastAPI backend with CrewAI multi-agent pipeline
"""

from dotenv import load_dotenv
load_dotenv()  # Must be called before any os.environ reads

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from routers import logs, incidents, agents, webhooks

app = FastAPI(
    title="SENTINEL/AI",
    description="API Failure Detection & Debugging Agent",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(logs.router,      prefix="/api/logs",      tags=["logs"])
app.include_router(incidents.router, prefix="/api/incidents",  tags=["incidents"])
app.include_router(agents.router,    prefix="/api/agents",     tags=["agents"])
app.include_router(webhooks.router,  prefix="/api/webhooks",   tags=["webhooks"])


@app.get("/")
async def root():
    return {"status": "ok", "service": "SENTINEL/AI", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
