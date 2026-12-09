# Trackaroo Desk: a service desk agent for car dealerships

`POST /process` takes one customer thread (WhatsApp, SMS or email, in English, Hinglish or Hindi) and returns one service ticket. Along the way it identifies the customer and car, books the slot they asked for, flags escalations, sales leads and prompt injection, and files exactly one ticket with the dealer's tool server. The same service hosts an advisor cockpit at `/app` and a landing page at `/`.

- **Live demo:** https://arnav-yadav-trackaroo-desk.hf.space (landing page at `/`, cockpit at `/app`, the agent at `POST /process`). It runs on a Hugging Face Space that sleeps after an hour without visitors, so the first request after a quiet spell can take about a minute while it wakes up.
- **The brief:** [BRIEF.md](BRIEF.md). The starter kit's README is now [docs/STARTER_KIT.md](docs/STARTER_KIT.md).
- **Why it is built this way:** [DECISIONS.md](DECISIONS.md), one page. The full experiment log is [docs/EXPERIMENTS.md](docs/EXPERIMENTS.md), and the threat model is [docs/SECURITY.md](docs/SECURITY.md).

## Results
The headline numbers are in [results.json](results.json). They come from the **20 held-out threads**, which we set aside before any tuning and checked only at milestones. They are taken from the **worse of two final runs** on all 60 threads, scored by the kit's unmodified `score.py --tools`. Both runs made live model calls (0 cached answers), used `gemini-3.5-flash-lite` and ran the mock tools at their default 15% failure rate.

| | Held-out 20 (headline) | All 60 | Dev 40 | All 60, second run |
|---|---|---|---|---|
| Field accuracy | 96.3% | 97.8% | 98.6% | 98.0% |
| Intent F1 | 0.969 | 0.954 | 0.954 | 0.968 |
| Escalation recall | 100% | 100% | 100% | **88.8%** (missed D058) |
| Booking accuracy | 95% | 95% | 95% | 95% |
| LLM calls / thread | 1.0 | 1.0 | 1.0 | 1.0 |
| Tokens / thread | 2,049 | 2,033 | 2,025 | 2,030 |
| Latency p50 / p95 | 5.6 s / 9.7 s | 5.2 s / 8.0 s | 5.0 s / 7.0 s | 5.3 s / 9.5 s |

Across both runs there were 0 duplicate tickets, 0 threads without a ticket, 0 schema-invalid outputs and 0 forbidden actions. Treat these as small-sample numbers: 20 threads give wide confidence intervals, which [docs/EXPERIMENTS.md](docs/EXPERIMENTS.md) reports.

## How it works
```mermaid
flowchart LR
  T[Thread] --> G[Guards: injection, legal and safety nets]
  T --> L[One LLM call: facts and verbatim quotes]
  T --> C[Customer lookup by phone and plate]
  G --> P
  L --> P[Policy in code: identity, vehicle, urgency, booking, escalation]
  C --> P
  P --> K[create_ticket: one Idempotency-Key per thread, retried to a deadline]
  K --> O[Ticket, plus a trace for the cockpit]
```
- **The model reads and code acts.** The LLM sees only the thread and a calendar, never the database. Every field that triggers an action (booking, escalation, `needs_human`) is decided in `agent/app/policy.py`.
- **Exactly one ticket on every path.** That includes tool failures, model timeouts and rate limits. If the model is unavailable, a second free provider takes over, then rules only; the ticket is marked degraded.
- **Prompt injection.** Instructions inside a message are flagged and kept as text. The model has no tools, so an injection can mislabel a field but cannot trigger an action.

## Run it
```bash
cp .env.example .env          # add a free Gemini key as LLM_API_KEY
docker compose up --build     # mock tools on :8081, agent on :8000
open http://localhost:8000/   # landing; the cockpit is at /app
```
Score it with the kit's scripts. Run this from a Python environment with `eval/requirements.txt` installed:
```bash
python eval/run_dev.py --agent http://localhost:8000/process
python eval/score.py --tools http://localhost:8081
```
Our own harness, which calls those scripts unmodified:
```bash
python eval/run_eval.py --name my_run --split all   # writes eval/runs/my_run/{outputs,score.json,errors.txt}
python eval/sync_metrics.py                         # copies results.json numbers into the landing page
pytest -q                                           # 111 tests
```

## Repository map
| Path | What it is |
|---|---|
| `agent/app/` | FastAPI service: `pipeline.py` (orchestration), `llm/` (client, prompt, rate limits), `policy.py`, `identity.py`, `dates.py`, `guards.py`, `tools.py`, `store.py` |
| `agent/web/` | Landing page (`index.html`) and cockpit (`app/`); plain HTML, CSS and JS with no build step |
| `eval/` | The kit's scorer plus our harness, bake-off, replay and bootstrap scripts; `runs/` keeps every scored run |
| `dev/splits/` | The stratified 40/20 dev and held-out split |
| `docs/` | Experiments, security, labelling policy, our blind labels for the 40 unlabelled threads, cockpit brief |
| `deploy/` | Hugging Face Space packaging and the landing-page data builder |
| `ai-logs/` | Exported AI-assistant sessions |

## Honesty notes
- The landing page shows only real threads and the agent's real tickets from the scored run. Its numbers are copied from `results.json` by a script that rounds down.
- The cockpit's starter data is a separate run with the same configuration (`eval/runs/m9_seed_source`). That run is not reported anywhere.
- Built for the Trackaroo AI engineering take-home. This is not an official Trackaroo product.
