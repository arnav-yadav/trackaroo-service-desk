# Trackaroo Desk: a service desk agent for car dealerships

`POST /process` takes one customer thread (WhatsApp or SMS, including voice-note transcripts and forwarded messages, in English, Hinglish or Hindi) and returns one service ticket. Along the way it identifies the customer and car, books the slot they asked for, flags escalations, sales leads and prompt injection, and files exactly one ticket with the dealer's tool server. The same service hosts an advisor cockpit at `/app` and a landing page at `/`.

- **Live demo:** https://arnav-yadav-trackaroo-desk.hf.space (landing page at `/`, cockpit at `/app`, the agent at `POST /process`). It runs on a Hugging Face Space that sleeps after an hour without visitors, so the first request after a quiet spell can take about a minute while it wakes up.
- **The brief:** [BRIEF.md](BRIEF.md). The starter kit's README is now [docs/STARTER_KIT.md](docs/STARTER_KIT.md).
- **Why it is built this way:** [DECISIONS.md](DECISIONS.md), one page. The full experiment log is [docs/EXPERIMENTS.md](docs/EXPERIMENTS.md), and the threat model is [docs/SECURITY.md](docs/SECURITY.md).

<p><img src="docs/demo.gif" width="377" alt="The cockpit's panel for one customer: the time they asked for is full, a ready reply in Hinglish types out, and the advisor copies it."></p>

One customer in the cockpit: what they need, and the reply ready to paste.

## Results
The headline numbers are in [results.json](results.json). They come from the **20 held-out threads**, which we set aside before any tuning. They are taken from the **worse of two final runs** on all 60 threads, scored by the kit's unmodified `score.py --tools`. Both runs made live model calls (0 cached answers), used `gemini-3.5-flash-lite` and ran the mock tools at their default 15% failure rate.

| | Held-out 20 (headline) | All 60 | Dev 40 | All 60, other run (run 1) |
|---|---|---|---|---|
| Field accuracy | 98.6% | 99.2% | 99.5% | 99.0% |
| Intent F1 | 0.969 | 0.949 | 0.948 | 0.975 |
| Escalation recall | 100% | 100% | 100% | 100% |
| Booking accuracy | 100% | 98.3% | 97.5% | 98.3% |
| LLM calls / thread | 1.0 | 1.0 | 1.0 | 1.0 |
| Tokens / thread | 2,229 | 2,208 | 2,197 | 2,209 |
| Latency p50 / p95 | 6.0 s / 14.0 s | 6.4 s / 14.6 s | 6.4 s / 14.6 s | 6.3 s / 16.5 s |

Across both runs there were 0 duplicate tickets, 0 threads without a ticket, 0 schema-invalid outputs and 0 forbidden actions. The one booking miss is D055, which cannot be booked while D052 holds the last place in its slot.

**Read these numbers as an upper bound.**
- **The held-out set is no longer blind.** After the first final runs on 9 Dec (held-out field accuracy 96.3%), we read its errors, and one later fix was prompted by a held-out thread.
- **New threads do worse.** On 30 fresh threads, written and labelled by separate agents ([dev/fresh/](dev/fresh/)), the first run, before any fix, got 94.8% field accuracy and intent F1 0.888. That is our best estimate for unseen threads.
- **Our own labels.** On the 40 threads we labelled ourselves, the final code gets 98.0% field accuracy and 97.5% booking accuracy.
- **Small samples.** 20 threads give wide confidence intervals.

[docs/EXPERIMENTS.md](docs/EXPERIMENTS.md) has the whole log. The final runs used a second free Gemini key (same model) after the first key's daily quota ran out.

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
docker compose up --build     # mock tools on :8081, agent on :8000 (Docker Compose 2.24 or newer)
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
pytest -q                                           # 171 tests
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
- The landing page shows only real threads and the agent's real tickets from the scored run. Its numbers are copied from `results.json` by a script that rounds against us: accuracy down, latency and tokens up.
- The cockpit's starter data comes from an earlier run on the 9 Dec code (`eval/runs/m9_seed_source`), before the round-2 fixes. That run is not reported anywhere.
- Built for the Trackaroo AI engineering take-home. This is not an official Trackaroo product.
