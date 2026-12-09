# Decisions

*10 Dec. Final numbers: `results.json` (held-out 20, worse of two final runs: field accuracy 98.6%, intent F1 0.969; held-out errors were read after the 9 Dec runs, so expect lower on unseen threads: 94.8% on a fresh 30-thread set before fixes). Tables below are from dev_40 unless marked. Full log: `docs/EXPERIMENTS.md`. Security: `docs/SECURITY.md`.*

## Design in one line
Rules first, LLM second: **one structured LLM call per thread** extracts facts and verbatim quotes. It never sees the database. Code then decides everything that acts or is scored as policy: identity, vehicle, urgency, booking, escalation priority and needs_human. For the slot, the model lists every ask with its status (asked, declined by the dealer, replaced, offer accepted or open), and code picks the latest live one; a date is booked only if our own date rules find it in a non-forwarded message. Exactly one idempotent ticket per thread, on every path.

## Models: which and why
| Model (free tier) | Field acc | Intent F1 | Tokens/thread | p95 | Verdict |
|---|---|---|---|---|---|
| **gemini-3.5-flash-lite** (reasoning minimal) | 0.993 / 0.976 (2 runs) | 0.973 / 0.981 | 2,025 | 12–16 s | **Primary** |
| gpt-oss-120b on Groq (reasoning low) | 0.973 | 0.845 | 2,465 | 23 s (paced) | Fallback: 200K tokens/day ≈ 81 threads, too few for a 200-thread run |
| gemma-4-31b-it | n/a | n/a | n/a | >25 s per call | Dropped: 39/40 calls timed out; one diagnostic call took 39 s and failed validation |
| gemini-3.8-flash | n/a | n/a | n/a | 48 s for 1 token | Not viable at 03:40 IST (peak US load) |

The pick follows a rule fixed before the runs: the best dev accuracy among models whose free quota covers twice the hidden run. Bootstrap CIs on 40 threads are wide (flash-lite field acc [0.936, 0.998]), so we claim "clearly better on intent", not "better on everything". The prompt was refined on flash-lite's dev errors, which may favour it.

## Rate limits and failures
- **Pacing.** Requests are paced per model (`LLM_RPM`). The process runs one worker, so the pacing is global.
- **429s.** A per-minute 429 is waited out only if the wait fits the thread's budget. A per-day 429 opens a circuit breaker that sends one probe at reset. 429s are counted separately from LLM calls.
- **Timeouts.** Each attempt is hard-capped at 25 s. A hung model is skipped, not retried. Timed-out calls count as LLM calls, because tokens may have been spent.
- **Fallback.** Fallback model, then rules-only extraction. The ticket is flagged `degraded` and still filed.
- **Tools.** Tool calls retry with backoff and jitter until a per-thread deadline. One Idempotency-Key per thread. A 409 or 404 retries without a slot under the same key. The server's response is the truth.
- **Chaos result.** With 50% tool failures, all 60 threads produced exactly one valid ticket (p95 25 s).

## Tried and dropped
- **Gemma and 3.8-flash as models:** latency, above.
- **Few-shot examples from dev:** dropped. They cost tokens and risk leaking dev answers into the score.
- **RAG or a vector DB:** dropped; the tools are the source of truth.
- **The first input checks:** rejected some threads the schema allows. Code review caught it; now aligned with the schema.

## Where it still fails
- **Borderline judgements vary between runs:** mood frustrated vs neutral, status vs complaint, an occasional dropped Sunday request. Two runs of the same config differ by about 1.7 field-accuracy points.
- **Escalation misses happen.** In the first final runs, flash-lite missed D058 (an angry customer writing in capitals) about 1 run in 4. An ALL-CAPS anger net is now **on by default** (`ANGER_CAPS_NET=0` turns it off). It fires on 2 of 80 labelled threads, both truly angry. With so few positives, the true miss rate is only loosely bounded, so the legal, safety and caps keyword nets stay as a backstop.
- **Booking depends on intent.** A slot is booked only for booking intents, so a model that mislabels the intent loses the booking. This is a deliberate fail-closed choice against injection.
- **A slot request inside an injected message** goes to a human instead of being booked.
- **Model-controlled labels.** An injection can still mislabel a thread's intent or mood; it can never trigger an action.
