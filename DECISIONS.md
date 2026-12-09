# Decisions

*10 Dec. Headline in `results.json`: held-out 20, the worse of two final runs. Field accuracy is 98.6% and intent F1 0.969. We read the held-out errors after the 9 Dec runs, so expect lower on unseen threads: a fresh 30-thread set scored 94.8% before any fixes. Full log: `docs/EXPERIMENTS.md`. Security: `docs/SECURITY.md`.*

## Design
**One structured LLM call per thread** extracts facts and verbatim quotes. It never sees the database. Code decides everything that acts or is scored as policy:
- identity and vehicle;
- urgency;
- booking;
- escalation priority;
- needs_human.

For the slot, the model lists every ask with its status, and code picks the latest live one. A date is booked only if our own date rules find it in a message that was not forwarded. Every path ends with exactly one idempotent ticket.

## Model
| Model (free tier) | Field acc | Intent F1 | Tokens | p95 | Verdict |
|---|---|---|---|---|---|
| **gemini-3.5-flash-lite** | 0.993 / 0.976 | 0.973 / 0.981 | 2,025 | 12–16 s | **Primary** |
| gpt-oss-120b (Groq) | 0.973 | 0.845 | 2,465 | 23 s | Fallback; 200K tokens/day is too few for 200 threads |
| gemma-4-31b-it, gemini-3.8-flash | n/a | n/a | n/a | >25 s | Dropped: timeouts |

The model was chosen by dev_40 runs. We fixed the rule before the runs: the best dev accuracy among models whose free quota covers twice the hidden run. The confidence intervals on 40 threads are wide, so we only claim flash-lite is clearly better on intent. The prompt was refined on flash-lite's errors, which may favour it.

## Failures
- **Rate limits.**
  - Requests are paced per model (`LLM_RPM`).
  - A per-minute 429 is waited out only if the wait fits the thread's budget.
  - A per-day 429 opens a circuit breaker.
- **Timeouts.** Each attempt is capped at 25 s. A hung model moves on to the fallback. The last model gets one retry if a full attempt still fits the budget. Timed-out calls count as LLM calls.
- **Fallback.** The fallback model goes first, then rules-only extraction. A rules-only ticket is flagged `degraded` and still filed.
- **Tools.** Calls retry with backoff until a per-thread deadline, with one Idempotency-Key per thread. A 409 or 404 retries without a slot under the same key. A ticket the DMS never confirms goes to a human and is never shown as booked. Identical requests in flight at once share one run.
- **Chaos test.** We ran it with 50% tool failures and the rules-only reader, to test the tool path on its own. All 60 threads produced exactly one valid ticket (p95 25 s).

## Keyword nets
Nets only add escalations on top of the model; they never remove one.

They fire only on unmistakable phrases: "consumer court", "legal notice", "FIR darj", "see you in court", "sue", "kanooni karwai", "dhuan", "brakes fail". Words with an everyday meaning are left to the model, whatever their capitals:
- "fir" means "phir" (again);
- a food court;
- "आगे" (ahead).

ALL-CAPS shouting counts as anger only when the model also reads frustration, so a polite caps-lock SMS doesn't escalate.

## Tried and dropped
- **Few-shot examples from dev:** they cost tokens and risk leaking dev answers into the score.
- **RAG or a vector DB:** the tools are the source of truth.
- **Code rules for reschedules and dropped slots:** measured, they broke real reschedules and booked wrong dates.

## Where it still fails
- **Borderline judgements vary between runs:** mood (frustrated vs neutral), reschedule vs booking, status vs complaint.
- **Few escalation positives.** With so few, escalation recall is only loosely bounded.
- **Booking depends on intent.** A thread the model mislabels loses its booking; this fails closed against injection.
- **Injected messages.** A slot request inside an injected message goes to a human. An injection can still mislabel intent or mood, but it can never trigger an action.
