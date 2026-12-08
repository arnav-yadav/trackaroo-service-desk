"""HTTP surface. Thin: all logic is in pipeline.py.

POST /process never returns non-200 for a thread it can parse: a non-200 or a schema-invalid
body loses the whole thread in scoring, so failures degrade into a conservative ticket instead."""
import json
import os
from collections import OrderedDict
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Query, Request
from fastapi.responses import JSONResponse

from .llm.client import targets_from_env
from .llm.ratelimit import Breaker
from .llm.reader import LLMReader
from .pipeline import process, rules_reader
from .tools import ToolsClient

TRACES: "OrderedDict[str, dict]" = OrderedDict()  # recent traces for the cockpit (SQLite later)
MAX_TRACES = 500
MAX_BODY = 512_000  # bytes; real threads are < 10 KB. Bounds message count and text size too.


def thread_problem(thread) -> str | None:
    """Reject only what the pipeline cannot process. Anything the thread schema allows (any string
    thread_id, any number of messages) must still get a ticket: a 4xx loses the thread in scoring.
    Content stays untrusted data; the id is made header-safe in tools.idempotency_key."""
    if not isinstance(thread, dict):
        return "body must be a JSON object"
    if not isinstance(thread.get("thread_id"), str) or not thread["thread_id"]:
        return "thread_id must be a non-empty string"
    msgs = thread.get("messages")
    if not isinstance(msgs, list) or not msgs:
        return "messages must be a non-empty list"
    if not all(isinstance(m, dict) and isinstance(m.get("text"), str) for m in msgs):
        return "each message must be an object with a text string"
    return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(limits=httpx.Limits(max_connections=50))
    app.state.breaker = Breaker()
    targets = targets_from_env()
    app.state.reader = LLMReader(app.state.http, app.state.breaker, targets) if targets else rules_reader
    yield
    await app.state.http.aclose()


app = FastAPI(title="Service desk agent", lifespan=lifespan)


@app.get("/health")
async def health(request: Request):
    reader = request.app.state.reader
    return {"status": "ok", "reader": "llm" if isinstance(reader, LLMReader) else "rules-only",
            "targets": [t.name for t in getattr(reader, "targets", [])],
            "breaker_open": request.app.state.breaker.status(),
            "llm_cache": bool(os.getenv("LLM_CACHE_DIR"))}  # eval-only replay cache: must be false in production


@app.post("/process")
async def process_thread(request: Request):
    body = await request.body()
    if len(body) > MAX_BODY:
        return JSONResponse({"error": f"body over {MAX_BODY} bytes"}, status_code=413)
    try:
        thread = json.loads(body)
    except ValueError:
        return JSONResponse({"error": "body must be a JSON thread"}, status_code=400)
    if problem := thread_problem(thread):
        return JSONResponse({"error": problem}, status_code=422)
    tools = ToolsClient(os.getenv("MOCK_TOOLS_URL", "http://localhost:8081"), request.app.state.http)
    ticket, trace = await process(thread, tools, request.app.state.reader)
    TRACES[trace["trace_id"]] = trace
    while len(TRACES) > MAX_TRACES:
        TRACES.popitem(last=False)
    return JSONResponse(ticket, headers={"X-Trace-Id": trace["trace_id"]})


@app.get("/api/trace/{trace_id}")
async def get_trace(trace_id: str):
    t = TRACES.get(trace_id)
    return t if t else JSONResponse({"error": "not found"}, status_code=404)


@app.get("/api/traces")
async def list_traces(thread_id: str | None = None, limit: int = Query(50, ge=1, le=MAX_TRACES)):
    items = [t for t in reversed(TRACES.values()) if not thread_id or t.get("thread_id") == thread_id]
    return items[:limit]
