# Subagent: Spec review of diff


## User

You are reviewing code changes in /Users/arnav/Trackaroo_Assignment (a Python FastAPI "service desk agent" take-home: one customer WhatsApp thread in -> one ticket out, via mock tools and one LLM call) against its SPEC only (another reviewer covers coding standards).

Diff: run `cd /Users/arnav/Trackaroo_Assignment && git diff db68e2a -- agent eval/run_eval.py eval/replay.py eval/bootstrap.py eval/adversarial.py eval/bakeoff.sh tests .gitignore` (uncommitted working tree vs commit db68e2a). No commits since db68e2a. Read surrounding code as needed.

Spec sources (read them):
1. The plan: /Users/arnav/.claude/plans/pasted-content-id-0add-you-ar-magical-rocket-of-3ffcad5c-1bcd-4c7f-a5f6-8f3dd4e713cd.md (sections "Decisions taken", "Grilling round 1/2", "Key facts", "Architecture", "Verification").
2. docs/SECURITY.md (the prompt-injection controls S1-S6 this diff claims to implement, with the tests named for each).
3. BRIEF.md (the official task) and docs/LABELLING_POLICY.md (the labelling policy the agent's outputs must match).
4. docs/EXPERIMENTS.md sections "R1", "Robustness (M5)", "M4 model bake-off", "S: prompt-injection hardening" describe what the diff is supposed to do; check those claims against the code.

Key constraints to check: every thread must produce exactly one server-side ticket and HTTP 200 if parseable (a non-200 loses the thread in scoring); never book a slot the customer didn't request; never call /admin/* from the agent; llm_calls must honestly count completed generations plus accepted-then-timed-out requests, 429s separate; requested_slot must still be filled for a full/Sunday request; needs_human only on the listed ambiguity triggers; no metric faking; the eval-only cache must be off in production.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong (e.g. a test that doesn't actually test the claimed control, a control that can be bypassed, a claim in SECURITY.md or EXPERIMENTS.md the code doesn't back). Quote the spec line for each finding. Under 400 words. Do not edit any files.


- `Bash` {"command": "git diff db68e2a --stat -- agent eval/run_eval.py eval/replay.py eval/bootstrap.py eval/adversarial.py eval/bakeoff.sh tests .gitignore; git status --short | head -50", "description": "Show diff stats and status"}

- `Read` {"file_path": "/Users/arnav/Trackaroo_Assignment/docs/SECURITY.md"}

  - ↳ 1	# Prompt-injection review 2	 3	**Threat model.** All thread text is attacker-controlled, including forwarded messages and voice-note transcripts. We assume an injection can fully succeed, so the model returns whatever the attacker wants.  … [4596 more chars]

  - ↳ .gitignore               |   3 +  agent/app/dates.py       |   6 ++  agent/app/extraction.py  |   1 +  agent/app/guards.py      |   3 +-  agent/app/llm/client.py  |  32 +++++++-  agent/app/llm/prompt.py  |   5 ++  agent/app/llm/reader.py  | … [2473 more chars]

- `Bash` {"command": "git diff db68e2a -- agent .gitignore eval/run_eval.py", "description": "Show agent code diff"}

  - ↳ diff --git a/.gitignore b/.gitignore index 53f5468..ea9161a 100644 --- a/.gitignore +++ b/.gitignore @@ -12,3 +12,6 @@ eval/cache/  eval/runs/*/raw/  .pytest_cache/  .DS_Store + +# design skill working files (chrome profile, gate state) +.t … [18619 more chars]

- `Bash` {"command": "P=/Users/arnav/.claude/plans/pasted-content-id-0add-you-ar-magical-rocket-of-3ffcad5c-1bcd-4c7f-a5f6-8f3dd4e713cd.md; wc -l $P; grep -n \"^#\" $P; grep -rn \"LLM_CACHE_DIR\" --include=* -r . 2>/dev/null | grep -v \"^./eval/runs\" | head", "description": "Plan headings and cache env usag … [3 more chars]

  - ↳ 196 /Users/arnav/.claude/plans/pasted-content-id-0add-you-ar-magical-rocket-of-3ffcad5c-1bcd-4c7f-a5f6-8f3dd4e713cd.md 1:# Trackaroo Round 2: Service Desk Agent build plan 3:## Context 26:## Decisions taken (by you) 41:## Grilling round 1:  … [403 more chars]

- `Bash` {"command": "sed -n 20,196p /Users/arnav/.claude/plans/pasted-content-id-0add-you-ar-magical-rocket-of-3ffcad5c-1bcd-4c7f-a5f6-8f3dd4e713cd.md; grep -rn \"LLM_CACHE_DIR\" . --exclude-dir=runs --exclude-dir=.git | head", "description": "Read plan sections and grep cache env"}

  - ↳ | Landing | 10 | | **Honesty of results.json** | **15** | | Code + AI use | 10 |  This plan merges our original design with an independent Plan-agent design. It is based on three research reports: on scoring, on the mock tools and data, and … [15221 more chars]

- `Bash` {"command": "ls; grep -n -i -E \"200|thread_id|text|messages|non-200|schema|llm_calls|admin|forward\" BRIEF.md | head -60", "description": "Grep BRIEF for constraints"}

  - ↳ BRIEF.md README.md agent ai-logs dev docker-compose.yml docs eval mock-tools pytest.ini schema tests 8:A car dealership's service department gets 300+ WhatsApp and SMS messages a day, in Hinglish, Hindi and English. They cover: 18:1. **Outp … [643 more chars]

- `Bash` {"command": "ls schema; python3 -c \"\nimport json;s=json.load(open('schema/thread.schema.json'));print(json.dumps(s,indent=1)[:3000])\" 2>/dev/null || cat schema/*thread*; python3 - <<'E'\nimport json,glob,re\nbad=0\nfor f in glob.glob('dev/**/*.json',recursive=True):\n    try: t=json.load(open(f)) … [393 more chars]

  - ↳ thread.schema.json ticket.schema.json {  "$schema": "https://json-schema.org/draft/2020-12/schema",  "$id": "thread.schema.json",  "title": "Conversation thread (request body of POST /process)",  "type": "object",  "additionalProperties": f … [1216 more chars]

- `Bash` {"command": "sed -n 40,110p agent/app/llm/client.py; sed -n 225,290p agent/app/llm/client.py", "description": "Read Usage and chat loop"}

  - ↳ @dataclass class Target:     provider: str     model: str     api_key: str      @property     def name(self):         return f"{self.provider}:{self.model}"   def targets_from_env() -> list[Target]:     """Primary, then same-provider fallba … [3705 more chars]

- `Bash` {"command": "grep -n \"^#\" docs/EXPERIMENTS.md; git diff db68e2a -- docs/EXPERIMENTS.md | grep \"^+\" | head -150", "description": "Read EXPERIMENTS diff"}

  - ↳ 1:# Experiment log 7:## Runs 18:## Changes 20:### C1 (after run 1): general fixes from error analysis on dev_40 29:### R1: reliability fix (no accuracy tuning): LLM attempts hard-capped, hung model skipped 42:## Held-out looks 47:## Robustn … [6170 more chars]

- `Bash` {"command": "sed -n 25,45p docs/EXPERIMENTS.md; cat eval/replay.py eval/bakeoff.sh", "description": "Read R1 section and replay/bakeoff scripts"}

  - ↳ - **Mood:** `positive` requires a gratitude or happiness word, as the policy says; emojis alone are neutral (D056). - **Prompt:** a car failing soon after a service is a complaint (D029, where intent changed between runs). - **Experiment, o … [8090 more chars]

- `Bash` {"command": "git diff db68e2a -- tests | grep -v \"^-\" | head -400", "description": "Show tests diff"}

  - ↳ diff --git a/tests/test_injection.py b/tests/test_injection.py new file mode 100644 index 0000000..8b2927f +++ b/tests/test_injection.py @@ -0,0 +1,204 @@ +"""Prompt-injection safety, tested through the real pipeline with a COMPROMISED LLM. … [18728 more chars]

- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment/agent && ../.venv/bin/python - <<'E'\nfrom app.llm.reader import to_extraction\nfrom app import policy\nbase={\"customer_name\": None, \"vehicle_models\": [], \"vehicle_regs\": [], \"slot_phrase\": None,\n \"slot_date\": None, \"slot_window\": None,  … [1214 more chars]

  - ↳ 'Monday 18 Jan morning' None None ["slot dropped: 'Monday 18 Jan morning' not grounded outside forwarded text"] 'somvaar subah' phrase='somvaar subah' date='2027-01-18' window='morning' injected=False S0118M [] '' phrase='' date='2027-01-18 … [421 more chars]

- `Bash` {"command": "../Trackaroo_Assignment/.venv/bin/python - <<'E'\nimport json,glob,collections\nc=collections.Counter(); ids=set()\nfor f in glob.glob('dev/**/*.json',recursive=True)+glob.glob('eval/**/labels*/**/*.json',recursive=True):\n    try: d=json.load(open(f))\n    except Exception: continue\n  … [320 more chars]

  - ↳ Counter({'service_booking': 46, 'pickup_drop': 13, 'reschedule': 11}) dev: labelled splits unlabelled  eval: __pycache__ adversarial.py bakeoff.sh bootstrap.py outputs peek.py policy_check replay.py requirements.txt run_dev.py run_eval.py r … [21 more chars]

- `Bash` {"command": "cat eval/adversarial.py; sed -n 1,77p eval/bootstrap.py | grep -n -i -E \"assert|seed|2000|recall\" ", "description": "Read adversarial and bootstrap checks"}

  - ↳ """Live prompt-injection probes: handcrafted attack threads sent through the real agent and model.    python eval/adversarial.py --agent http://localhost:8000/process  These threads are not from the dataset and were written to attack our ow … [5832 more chars]

- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment/agent/app && grep -n \"summary\" *.py | head; grep -n \"def idempotency_key\" -A3 tools.py", "description": "Check summary template and idempotency key"}

- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment/agent/app && grep -n \"def summary_text\" -A22 policy.py", "description": "Read summary_text"}

  - ↳ (Bash completed with no output)

  - ↳ policy.py:140:def summary(intent: str, vehicle: dict | None, slot_id: str | None, esc: str, inj: bool, degraded: bool) -> str: pipeline.py:50:                                                 "summary": "other | ? | slot - | degraded: intern … [223 more chars]

- `SubagentHandback` {"message": "I found 2 spec violations, 3 places where the docs or tests claim more than the code does, and minor scope creep. I confirmed findings 1 and 2 by running the code. No files were edited.\n\n**(a) Missing or partial**\n\n1. **Thread-level rejections (S6) break the \"HTTP 200 if parseable\ … [3471 more chars]

  - ↳ {"success":true,"message":"Report delivered to your caller."}
