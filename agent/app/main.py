"""HTTP surface. Thin: all logic is in pipeline.py.

POST /process never returns non-200 for a thread it can parse: a non-200 or a schema-invalid
body loses the whole thread in scoring, so failures degrade into a conservative ticket instead."""
import os
from collections import OrderedDict
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .pipeline import process
from .tools import ToolsClient

TRACES: "OrderedDict[str, dict]" = OrderedDict()  # recent traces for the cockpit (SQLite later)
MAX_TRACES = 500


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(limits=httpx.Limits(max_connections=50))
    yield
    await app.state.http.aclose()


app = FastAPI(title="Service desk agent", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/process")
async def process_thread(request: Request):
    try:
        thread = await request.json()
    except ValueError:
        return JSONResponse({"error": "body must be a JSON thread"}, status_code=400)
    tools = ToolsClient(os.getenv("MOCK_TOOLS_URL", "http://localhost:8081"), request.app.state.http)
    ticket, trace = await process(thread, tools)
    TRACES[trace["trace_id"]] = trace
    while len(TRACES) > MAX_TRACES:
        TRACES.popitem(last=False)
    return JSONResponse(ticket, headers={"X-Trace-Id": trace["trace_id"]})


@app.get("/api/trace/{trace_id}")
async def get_trace(trace_id: str):
    t = TRACES.get(trace_id)
    return t if t else JSONResponse({"error": "not found"}, status_code=404)
