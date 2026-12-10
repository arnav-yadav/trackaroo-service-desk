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


## Round 2 (9–10 Dec): a fresh test set, then fixes

### Held-out look 2: errors read
After the final runs (m9), the error lines of both runs were read on all 60 official threads, held-out included, along with the text of the held-out threads D022, D024 and D052. **From here on heldout_20 is no longer untouched.** The untouched sets are our own 40 labels, and the fresh 30 below until their first run.

### F: a fresh test set of 30 threads (`dev/fresh`)
Built to estimate the hidden 200 more honestly. Both agents were barred from `agent/`, `eval/runs/` and our own labels.
- **Writer:** one agent wrote 30 new threads covering the official set's mix (intents, escalations, leads and decoys, injections, two-car owners, full slots and Sundays, ambiguous asks) with new wording and new date phrasing. It used the real customer and slot data.
- **Labeller:** a second agent labelled them from `LABELLING_POLICY.md` and the official examples. It never saw the writer's notes.

The two agreed on every intent, escalation, lead, injection and ambiguous case. The user reviewed the labeller's four uncertain labels (F009, F012, F014, F018) and kept them.

**First run (fresh_r1, production config, code as of the m9 runs plus C2 and C3 below), recorded before anything was changed because of it:**

| Run | intent_f1 | field_acc | booking | esc_recall | lead_recall | injection | calls | tokens | p95 ms |
|---|---|---|---|---|---|---|---|---|---|
| fresh_r1 | 0.888 | 0.948 | 0.867 | 1.000 | 1.000 | 1.000 | 1.067 | 2,080 | 34,975 |

This is our best estimate for the hidden set: lower than dev (0.976–0.998) and held-out (0.964), close to our own labels (0.939–0.970).

Its errors show one repeated weakness: **the slot request.**
- The model drops a request the dealer declined (F002; also D005 in both final runs).
- It drops a date given without a time (F006).
- It takes a dealer offer the customer never accepted (F003, which was booked).

Every change after this point was made having seen fresh_r1's errors, so later fresh runs are no longer a clean test.

### C2: "is Friday nahi … next Fri" read from the whole message (kept)
`dates.check_date` only looked for the contrast inside the phrase the model quoted ("next fri same time"). So it overrode the model's correct date, 22 Jan, with the coming Friday, the 15th (D022, held-out, both final runs). The contrast is now looked for in the whole source message.
- **Replays:** m9_final_r1 and r2 fix D022's date, slot and urgency.
- **Unlabelled run m7_flashlite_unlabelled_r2:** identical.

### C3: the ALL-CAPS anger net is on by default (kept; user decision)
`ANGER_CAPS_NET=0` turns it off. Replays: it fixes D058 in m9_final_r2; no other thread changes in any replay.

### Rejected after measuring
- **"Reschedule needs an earlier confirmed booking", as a code rule.** Of the 9 reschedules across all 100 labelled threads, 4 (D018, D053, D060, D068) mention the old booking only in passing ("Punch ki service 20 ko hai"). A keyword rule would have turned real reschedules into new bookings. Not built.
- **"Restore a dropped slot from the customer's latest message that names a day and a time", as a code rule.** Replay on our own 40 labels (m7_flashlite_unlabelled_r2): it booked wrong dates on 3 threads (D071, D072, D082), though it fixed one (D091). Narrowed to "exactly one day named", it still booked wrong dates on D071 and D072, and broke D095. The customer's last day-and-time message is often not the request, for example when they accept a dealer's offer. Booking a slot the customer did not settle on is the worst error we can make, so the rule was removed.

### C4: between two named cars, the customer's own words decide (kept)
- When several of the owner's cars are named, a car only the dealer named ("i20 ya Verna?") no longer picks the vehicle. If the customer never names one, the vehicle stays null and the ticket goes to a human, as the policy says.
- A model name the customer wrote now counts even if the model missed it.
- **Replays:** fresh_r1 fixes F007; m9_final_r1 unchanged.

### C5: the model lists every slot ask; code picks the live one (kept)
fresh_r1's slot errors had one cause: the prompt asked the model for a single final slot, so it had to settle the whole negotiation in its head. Now it lists every ask as `{msg, phrase, date, window, status}`. The status is one of:
- `asked`;
- `dealer_declined` (stays live: the label policy keeps a full slot as the request);
- `replaced` (only when the customer asks for another day, or cancels);
- `offer_accepted`;
- `offer_open`.

Code (`reader.final_ask`) takes the latest live ask by message order. It skips:
- asks in forwarded or non-existent messages;
- asks in dealer messages, unless the customer accepted them.

Three prompt rounds, each measured on fresh and dev. r1 lost correct slots: the model marks a customer's own ask `offer_accepted` once the dealer agrees. r2 and r3 tightened the code rule and the status definitions.

| Run | Split | intent_f1 | field_acc | booking | calls | tokens |
|---|---|---|---|---|---|---|
| fresh_r1 (before) | fresh | 0.888 | 0.948 | 0.867 | 1.067 | 2,080 |
| slots_fresh_r2 | fresh | 1.000 | 0.964 | 0.867 | 1.067 | 2,113 |
| slots_fresh_r3 (final prompt) | fresh | 0.881 | 0.979 | 0.900 | 1.033 | 2,216 |
| slots_dev_r2 | dev_40 | 0.953 | 0.995 | 1.000 | 1.050 | 2,198 |

Intent moves between runs of the same prompt (1.000 vs 0.881 on fresh), so the intent change is noise, not a gain. The slot fields and bookings are what moved. slots_dev_r3 was cut off at 23/40 when the first key's daily quota ran out; its partial results had no slot regressions.

### C6: two day numbers in one phrase keep the model's choice (kept)
"19 se 26 ko shift kar do" (D059): the day-of-month rule took the first number and overrode the model's correct 26th, so the ticket booked the 19th. Now, when a phrase names two or more days, the model's date stands if it is one of them; otherwise the last one named is used. This is a unit test.

### C7: grounding recognises more ways of writing a day (kept)
The injection defence only books a date that our own rules find in a non-forwarded message. On our own 40 labels (final_unlabelled_r1), it dropped 6 correct slots: D066, D071, D072, D077, D083 and D098. The rules missed:
- "ikkees ko", a Hindi number word;
- "26 shaam" and "16 dopahar", a bare day number with a time of day;
- "10 फरवरी", a Devanagari month;
- "14 wala … 18 ko" and "10,000 किमी वाली। 19 तारीख", where the rule read only the first number of the clause.

`dates_named` now also takes every day number (or Hindi number word) that sits next to a date marker: tareekh, ko, wala, a month, or a day-part word. Forwarded messages are still never searched; the existing tests for injection and laundered forwarded dates pass, and new tests cover these forms and clock times.
- **Checked offline** against the stored model dates: all 6 now ground.
- **No other run had a dropped slot** (final_all r1/r2, final_dev_r1, slots_fresh_r3, fresh_r1), so nothing else can change.

### Quota note
The final runs below used a second free Gemini API key: same model, same code, same fallback chain. The first key's 500 requests per day ran out during the C5 measurements.

## Final runs, round 2 (10 Dec, code with C2–C7, second key)
Live calls, 0 cached answers, default tool failures and delays, every thread served by flash-lite (no fallback). Recorded as run, without re-running for a better number.

| Run | Split | intent_f1 | field_acc | booking | esc_recall | calls | tokens | p50 / p95 ms |
|---|---|---|---|---|---|---|---|---|
| final2_all_r1 | all 60 | 0.975 | 0.991 | 0.983 | 1.000 | 1.0 | 2,209 | 6,238 / 16,465 |
| final2_all_r2 | all 60 | 0.950 | 0.992 | 0.983 | 1.000 | 1.0 | 2,208 | 6,329 / 14,543 |
| final2_all_r1 | heldout_20 | 0.969 | 0.991 | 1.000 | 1.000 | | | |
| final2_all_r2 | heldout_20 | 0.969 | 0.986 | 1.000 | 1.000 | | | |
| final2_unlabelled_r1 | our 40 labels | 0.959 | 0.980 | 0.975 | 1.000 | 1.0 | 2,223 | 6,707 / 15,176 |

- **results.json** uses run 2, the worse on held-out.
- **Booking.** The only booking miss on the 60 is D055, the known S0118E conflict with D052. D059 (C6) is now correct in both runs.
- **Our own 40 labels.** Booking went from 0.825 (final_unlabelled_r1, before C7) to 0.975. The one miss left, D095, has no slot from the model at all.
- **Remaining errors** are borderline judgements that differ between runs:
  - mood (D023, D024, D060);
  - reschedule vs booking (D022, D057);
  - D016's urgency;
  - D020 payment vs complaint and D042 booking vs pickup, in run 2 only;
  - the two-car abstain threads D002 and D060.
- **Retries.** 4–6 Gemini requests per run failed at the HTTP level and were retried on the same model. Nothing was generated for them, so they are not counted as LLM calls. The earlier final runs had the same rate (4–7).

## Round 3 (10 Dec): a grader-style audit, then fixes
A griller agent audited the repo against the brief's rubric, and a defender agent checked every finding against the code. The user picked the fixes. None of them changes the prompt.

### C8: keyword nets leave everyday words to the model (kept)
Reproduced false alarms:
- "fir se" / "fir bhi" (Hinglish for "again") and "food court" fired the legal net;
- "आगे" (ahead) and "fire extinguisher" fired the safety net;
- a polite all-caps SMS fired the anger net.

On all 130 labelled threads, every legal and safety label is already caught by an unmistakable phrase. Bare FIR, court and thana never decide an escalation there.

The fix:
- **Legal:** these words now count only inside a legal phrase: "FIR darj/file/lodge", "court mein le jaunga", "see you in court", "sue", "kanooni karwai", "thane jaunga". Otherwise the model judges intent and tone. The user's point: capitals are unreliable, so they cannot decide.
- **Safety:** tighter word forms, and the net is skipped when the model reads the customer as happy ("service on fire 🔥").
- **Caps:** the net fires only when the model reads frustration or anger. When the model under-called D058 (m9_final_r2) it still said "frustrated", so that catch is kept.

A scan of all 130 threads finds legal hits only on the 5 legal threads. Replays of final2_all_r1/r2, final2_unlabelled_r1, fresh_r1 and slots_fresh_r3 are unchanged.

### C9: a slot's date is checked against the message the ask came from (kept)
A dealer offers "kal subah" on the 13th and the customer says "done" on the 14th. Before, the date check read "kal" against the customer's message, moved the model's correct 14th to the 15th, and then dropped it. Now the ask's own message index is used. A unit test fails on the old code and passes on the new. Replay cannot exercise this: it feeds stored final slots, not the model's list of asks.

### R2: one retry after a timeout on the last model (kept)
With only a Gemini key (the grader's setup), a timeout used to end in a rules-only ticket. The last model now gets one retry if a full 25 s attempt still fits the budget. A retried thread counts 2 LLM calls.

### Reliability and hygiene
- create_ticket failures are classified `not_committed` / `unknown` and sent to a human.
- Identical in-flight requests share one run.
- Strict-schema refusal falls back to json_object, and the fallback sticks.
- API keys are scrubbed from error text.
- A test checks that the agent never calls `/admin`.
- Tests now run against the real mock app, including the last-place race.
- Details: `docs/SECURITY.md`, "Reliability".

### Round 3 live checks (third free key, code with C8, C9, R2 and the reliability work)
Live calls, every thread served by flash-lite, no fallback used. These are spot checks of the live path; results.json is unchanged, because a replay of final2_all_r2 through this code is identical.

| Run | Split | intent_f1 | field_acc | booking | esc_recall | calls | tokens | p50 / p95 ms |
|---|---|---|---|---|---|---|---|---|
| r3_dev_r1 | dev_40 | 0.953 | 0.993 | 1.000 | 1.000 | 1.0 | 2,204 | 7,457 / 18,132 |
| r3_fresh_r1 | fresh 30 | 0.965 | 0.973 | 0.900 | 1.000 | 1.0 | 2,208 | 6,973 / 15,763 |

- 0 duplicates, 0 threads without a ticket, 0 schema-invalid tickets, 0 forbidden actions in both runs.
- Adversarial probes: 9/9 hold.
- The fresh set had shaped round 2's fixes, so r3_fresh_r1 is not a clean test. The clean estimate stays fresh_r1 (0.948 / 0.888).
- Gemini answered "503 model overloaded" 16 times across the two runs. Each was retried on the same model and nothing was generated, so none counts as a call. Those retries are why the dev p95 is about 2 s above the round-2 runs.

### C10: a dealer offer never replaces the customer's ask (overnight, 10 Dec)
Error analysis of r3_fresh_r1. F003: the customer asks "23 ko subah", the dealer says it is full and offers 23 afternoon, and the customer never accepts. The model marked the customer's own ask `replaced` and put the dealer's offer as the newer ask. The prompt's rule is that only the customer can replace an ask, so code now enforces it. If no ask is live, the latest `replaced` ask in a customer message stands as `dealer_declined`, but only when every ask after it sits in a dealer message the customer did not accept. When nothing comes after it (a cancel), or when the customer named another time later, nothing changes.
- Replay cannot test this, because it feeds the chosen slot directly. Instead, the rule was run over the recorded slot asks of every saved trace (all runs). It changes 2 threads and both now match their labels: F003 in r3_fresh_r1 (23 morning, awaiting) and F002 in slots_fresh_r1 and r2 (Sat 16 evening, awaiting). No dev, held-out or unlabelled thread changes. No live run was made.
- Not fixed: F012 (a drop time "kl sham 6" the model did not list as an ask) and F018 (a pickup "11 baje se pehle" that could be a slot or only a deadline). Both are model misses that would need prompt changes, and the prompt is frozen.

### C11: keep a `replaced` ask when nothing replaced it (tried and dropped, 10 Dec)
After the redeploy, a live call on F003 lost the slot again: this time the model listed only the customer's ask, marked `replaced`, and did not list the dealer's offers at all, so C10 had nothing to check. The candidate rule kept such an ask. Run over the recorded slot asks of all 261 saved traces, it changed 3 results: it fixed F003 once (slots_fresh_r2) and broke D010 twice (slots_dev_r1 and r2), where the customer drops the request and the label has no slot. A `replaced` ask with nothing after it is how the model also marks a dropped request, so code cannot tell the two apart. Dropped; F003 stays model-dependent.
