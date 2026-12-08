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
