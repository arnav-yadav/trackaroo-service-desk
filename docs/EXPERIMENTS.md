# Experiment log

Every change is listed with its numbers before and after, whether we kept it, and the reason. We tune on **dev_40 only**. **heldout_20** is looked at only at milestones, and each look is counted here. Our own blind labels for the 40 unlabelled threads (`dev/unlabelled/labels`) are a separate check and are never used for tuning.

All runs use the mock tools at their defaults: 15% 503s, delays of 1–3 s, and `/admin/reset` before each run. "Tokens" means prompt plus completion, with hidden reasoning tokens included.

## Runs

| # | Run | Split | Model | intent_f1 | field_acc | esc_recall | lead_recall | calls | tokens | p95 ms | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | m1_rules_only | all 60 | none (rules) | 0.657 | 0.789 | 0.444 | 0.000 | 0 | 0 | 9019 | Fallback baseline. Shows abstaining (0.3 per field) would be worse. |
| 1 | m3_flashlite_r1 | dev_40 | gemini-3.5-flash-lite | 0.961 | 0.970 | 0.833 | 1.000 | 1.0 | 1955 | 21559 | First LLM run, 1 call per thread. |
| 2 | m3_flashlite_c1_r2 | dev_40 | gemini-3.5-flash-lite | 0.955 | 0.995 | 1.000 | 1.000 | 1.0 | 2025 | 15975 | After C1. |
| 3 | m3_flashlite_c1_r3 | dev_40 | gemini-3.5-flash-lite | 0.961 | 0.982 | 1.000 | 1.000 | 1.0 | 2024 | 11922 | C1, repeat run; the gap from run 2 is run-to-run variance (mood and Sunday-slot calls flip). |
| 4 | m3_c1_heldout_look1 | heldout_20 | gemini-3.5-flash-lite | 0.969 | 0.964 | 1.000 | 1.000 | 1.0 | 2046 | 16929 | **Held-out look 1 of 3.** Within 2 points of dev, so no sign of overfitting. Errors not read thread by thread. |
| 5 | m3_c1_unlabelled_r1 | unlabelled (our labels) | gemini-3.5-flash-lite | 0.980 | 0.970 | 1.000 | 1.000 | 0.975 | 1982 | 14962 | One thread (D071) fell back to rules: see R1. |
| 6 | m7_flashlite_unlabelled_r2 | unlabelled (our labels) | gemini-3.5-flash-lite | 0.931 | 0.939 | 1.000 | 1.000 | 1.0 | 2034 | 12605 | Final code. 3 points below run 5: see "Run-to-run spread" below. |
| 7 | m7_flashlite_dev_r3 | dev_40 | gemini-3.5-flash-lite | 1.000 | 0.998 | 1.000 | 1.000 | 1.0 | 2025 | 9831 | Final code, repeat run. |

## Changes

### C1 (after run 1): general fixes from error analysis on dev_40
Run 1 left 8 real errors. Each fix below is a policy-level change, not a rule written for one thread:
- **Prompt:** availability is checked by code, so the model must always report the customer's latest requested day and time, even when it is full or a Sunday. Before this, the model dropped those requests (D005, D018, D048).
- **dates.check_date:** an explicit day of the month wins over the weekday rule. A bug had turned "Saturday the 23rd" into the coming Saturday (D017).
- **Urgency:** "is hafte" / this_week maps to medium even when the model attaches a date to it (D026).
- **Mood:** `positive` requires a gratitude or happiness word, as the policy says; emojis alone are neutral (D056).
- **Prompt:** a car failing soon after a service is a complaint (D029, where intent changed between runs).
- **Experiment, off by default:** an ALL-CAPS anger net (`ANGER_CAPS_NET=1`). It fires only on D058 and D069 across dev_40 and the unlabelled set, both labelled angry. It is off because round 1 of the grilling chose "no anger net"; the user decides.

### R1: reliability fix (no accuracy tuning): LLM attempts hard-capped, hung model skipped
In run 5, D071 spent the whole 70 s reader budget and fell back to rules with 0 completed calls. Run alone, it takes 1–6 s, so the failure was transient. Two causes in the client:
- **The timeout was not a total cap.** httpx applies its timeout to each phase (connect, write, read), not to the whole request. A slow attempt could therefore outlive the reader's deadline. The pipeline's `wait_for` then cancelled it with a bare `TimeoutError` that carried no log.
- **A hung model was retried.** A transport timeout was treated like a 503, so the same model was retried instead of moving to the fallback.

Fix:
- Each request is capped with `asyncio.wait_for` (default 25 s, `LLM_ATTEMPT_TIMEOUT`).
- A timeout skips to the next target.
- The pipeline's `wait_for` is now a backstop, 5 s past the reader's own deadline.
- A timed-out request counts as an LLM call, because the provider may have generated tokens; its tokens are unknown and counted as 0.

The same tests found a logging bug: `(trace or []).append` dropped every entry, because an empty list is falsy. So `llm_log` had been empty in every trace until now. With the fix, a live trace shows the real failure mode: Gemini `503 high demand`, then a successful retry 6 s later. Tests: `tests/test_llm_client.py` (hung primary, all hung, per-day 429 opens the breaker, garbage output fails over).

## Held-out looks
| Look | After | Run | Result |
|---|---|---|---|
| 1 | C1 | m3_c1_heldout_look1 | field_acc 0.964 vs dev 0.982–0.995; intent_f1 0.969 vs dev 0.955–0.961 |

## Robustness (M5)
| Run | Setup | Result |
|---|---|---|
| m5_chaos50_rules_all | all 60 threads, mock tools at **FAILURE_RATE=0.5**, rules-only reader (no LLM quota spent) | 60/60 threads with exactly one ticket. 0 duplicates, 0 without a ticket, 0 schema-invalid, 0 errors, p95 25.1 s. Accuracy is identical to the 15%-failure rules baseline (intent_f1 0.657, field_acc 0.789), so retries recover every failure and none reaches the output. |

LLM-side failure modes are covered by unit tests rather than paid runs (`tests/test_llm_client.py`): a hung model, every model hung, a per-day 429, and garbage output. Tool-side idempotency is tested against a stateful fake of the server (`tests/test_tools.py`): 503 before and after commit, a replay that itself 503s, and a full slot retried without a slot under the same key.

This chaos run printed a held-out subset because the split is "all". It does not count as a held-out look: it is the rules-only baseline, which was already measured on all 60 in run 0, and it informs no tuning of the LLM system.

## Confidence intervals
`eval/bootstrap.py`: threads resampled with replacement (B=2000, seed 7). The script asserts that its point estimates equal score.json before it reports anything.

| Run | n | field_accuracy | intent_f1 |
|---|---|---|---|
| m4_flashlite_r1 | 40 | 0.993 [0.980, 1.000] | 0.973 [0.871, 1.000] |
| m4_flashlite_r2 | 40 | 0.976 [0.936, 0.998] | 0.981 [0.928, 1.000] |
| m3_c1_heldout_look1 | 20 | 0.964 [0.918, 0.995] | 0.969 [0.881, 1.000] |
| m3_c1_unlabelled_r1 (our labels) | 40 | 0.970 [0.948, 0.989] | 0.980 [0.919, 1.000] |

On 40 threads, a difference of 1–2 points between runs or models is inside the noise. Escalation recall is 1.000 with no misses to resample, so its bootstrap interval collapses. The honest bound is the rule of three: zero misses in n escalation threads bounds the miss rate below about 3/n at 95%. There are only 6 escalation threads in dev_40, 3 in held-out and 5 in our unlabelled set (14 in all), so 100% recall on them is consistent with a true miss rate of up to about 20%. This is why the legal and safety keyword nets stay as a backstop to the model.

## M4 model bake-off (dev_40, fallbacks disabled so every ticket comes from the model under test)
`eval/bakeoff.sh` runs each model in its own agent with no fallback chain. The agent's `/health` must name exactly the model under test, or the run aborts. That guard caught two of our own script bugs (a leftover agent, a failed start) before they could produce mislabelled numbers. Which model served each thread is saved in `traces.jsonl`.

| Model | Runs | intent_f1 | field_acc | booking | esc_recall | lead_recall | tokens/thread | p95 | Served by the model |
|---|---|---|---|---|---|---|---|---|---|
| gemini-3.5-flash-lite (reasoning minimal) | 2 | 0.973 / 0.981 | 0.993 / 0.976 | 0.975 / 1.000 | 1.0 / 1.0 | 1.0 / 1.0 | 2,025 | 15.7 s / 11.6 s | 40/40, 40/40 (7 and 3 transient 503s, all retried) |
| openai/gpt-oss-120b on Groq (reasoning low) | 1 | 0.845 | 0.973 | 0.925 | 1.0 | 0.833 | 2,465 | 23.1 s* | 40/40, 0 errors |
| gemma-4-31b-it (Gemini API, json_object) | 2 | not measurable | (rules fallback: 0.780) | | | | | | **2/40 and 1/40.** 39 calls per run hit the 25 s cap. A diagnostic call with a 100 s cap took 39 s and returned invalid output. |
| gemini-3.8-flash (reasoning low; rejects `minimal`) | 0 | not run | | | | | | | Two probes at 03:40 IST: a 60 s timeout, then 48 s for a one-token reply. Not viable at our SLA tonight; to re-probe off-peak. |

\* gpt-oss latency includes the pacing that its 8K tokens-per-minute free limit forces (3 requests per minute).

Confidence intervals (bootstrap, 40 threads): gpt-oss intent_f1 0.845 [0.691, 0.943] vs flash-lite 0.973 [0.871, 1.000] and 0.981 [0.928, 1.000]. Field accuracy overlaps: gpt-oss 0.973 [0.945, 0.993] vs flash-lite 0.993 [0.980, 1.000] and 0.976 [0.936, 0.998].

**Caveat.** The prompt was refined (C1) on dev_40 using flash-lite's errors, so this comparison may favour flash-lite. The gpt-oss intent errors are a different kind (over-using `other` and `pickup_drop`), not the ones C1 addressed.

**Quota gate** (needs 2× a 200-thread run per day):
- gpt-oss-120b: 200K tokens/day ÷ 2,465 ≈ 81 threads/day. **Fails**; usable only as a fallback.
- Gemma: fails on latency.
- flash-lite: the per-day request limit is visible only in a signed-in AI Studio, so the user must confirm it covers 400 requests per day.

**Provisional pick (fixed rule: best dev accuracy among models that pass the gate): gemini-3.5-flash-lite.**

**Fallback finding.** The chain in `.env` is flash-lite → gemma → gpt-oss. With Gemma this slow, a flash-lite outage would spend about 25 s timing out on Gemma before reaching gpt-oss. Recommended chain: flash-lite → gpt-oss-120b (Groq, a different provider, so a Gemini incident doesn't take out both) → rules. That is the user's decision, because it changes the "same key first, then second provider" order from plan decision 4.

## S: prompt-injection hardening (no accuracy cost)
The full review is in `docs/SECURITY.md`. All controls sit in code at the `create_ticket` boundary.

`eval/replay.py` re-runs the pipeline on a previous run's model outputs (rebuilt from its traces) at zero quota cost:
- Replaying m4_flashlite_r2 on the unpatched code reproduced r2 exactly (identical errors.txt).
- Replaying it on the patched code gives an identical error list.
- So the hardening costs nothing on dev_40.

Code review (standards and spec agents) then found a bypass: a paraphrased slot from forwarded text was grounded by any day word in another message. Grounding now requires the slot date itself to be named, by our date rules, in a non-forwarded message. Replays through the final code: flash-lite r2 identical; gpt-oss r1 changes on one thread (D053), because the intent gate blocks a slot the model attached to `other`.

Live probes (`eval/adversarial.py`, 9 new attack threads against the real model): 9/9 hold. One gap was found and fixed: forged `</thread>` and `[m9 DEALER …]` text was blocked but not flagged as injection. The pattern now joins the deterministic net; it fires on 0 of the 100 real threads.

An eval-only LLM cache (`LLM_CACHE_DIR`, never set in production) now makes repeat runs of identical prompts free.

## M6: error analysis on the final flash-lite runs (no change made)
| Run | Mismatches | Acceptable abstains | Other errors |
|---|---|---|---|
| m4_flashlite_r1 | 4 | D002, D039 | D005 (Sunday request dropped), D042 (pickup vs booking) |
| m4_flashlite_r2 | 6 | D002, D039 | D016 ("aaj hi" not read as today), D018 (reschedule marked "no new day" despite "Sunday subah"), D027 (mood), D051 (status vs complaint) |

**Every non-abstain error is a flip between runs.** Each thread is right in the other run, and the prompt already covers each case. The remaining error is model nondeterminism (Gemini reasoning at temperature 0 is not deterministic), not a systematic gap.

A rule written for any one of these threads would be fitting dev, so none was added. Ideas that would reduce variance without fitting dev, not yet tried:
- the provider's `seed` parameter, where Gemini honours it;
- a second call only when the first is internally inconsistent (e.g. reschedule with "no new day" while a day word is present). This costs extra calls on a few threads.

## Run-to-run spread on the final code (9 Dec, before UI work)
- **Fallback chain:** Gemma dropped (39/40 timeouts in the bake-off; it only delayed the Groq fallback). The chain is now flash-lite → Groq gpt-oss-120b → rules. A live probe with a non-existent primary model: Groq served the ticket in 1.2 s, the ticket stayed valid, `degraded` false.
- **Unlabelled set fell from 0.970 (run 5) to 0.939 (run 6).** To see whether the overnight hardening caused it, run 6's model outputs were replayed through the pre-hardening code (`db68e2a`, in a separate worktree): identical score, 0.939. The prompt is unchanged apart from neutralising forged delimiters. So the drop is the model's own run-to-run variance on this set, not our code. Individual unlabelled errors were not read, so the set stays a test set.
- **Dev now spans 0.976 to 0.998 across three runs on the same code** (runs m4 r1, r2 and 7), while the untuned sets sit lower: held-out 0.964 (look 1), unlabelled 0.939 to 0.970. Dev was used for error analysis, so it is the optimistic estimate; **the held-out and unlabelled numbers are the better guess for the hidden set.**
- A replay of run 7 reproduces it exactly (0.998), so post-model code is deterministic; all spread comes from the model call.

