# Subagent: Explore mock tools and data


## User

Read-only research task. Do NOT write or create any files anywhere (no clones to disk, no temp files). Access the public GitHub repo PratyushMishra-2nd/Trackaroo_Starter_Kit in memory only, e.g.:
  gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/<path> -H 'Accept: application/vnd.github.raw'
or stream the tarball into python without saving it:
  curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '<read tarfile from sys.stdin.buffer in memory>'
(Avoid backslash-escaped quotes inside f-strings in python -c; Python rejects them.)

Context: we are building an agent that processes car-dealership customer message threads. It calls the mock tools (customer_lookup, slot_availability, create_ticket) and returns a ticket. Graders score booking, customer_id, vehicle model/reg, duplicates and threads_without_ticket.

YOUR FOCUS: the mock tool server and its data. Read mock-tools/app.py, mock-tools/tests/test_app.py, mock-tools/Dockerfile, mock-tools/data/customers.json and mock-tools/data/slots.json in full. Report:
1. Precise behaviour of every endpoint: params, normalisation of phone/reg, response shapes, status codes (200/400/404/409/503), the delay and failure injection, and how the 503 'before' vs 'after' commit modes interact with Idempotency-Key. Note the exact retry-safe strategy and any trap, e.g. a 409 not storing the key, or replays when the body differs.
2. Whether there are race conditions or state effects: slot capacity decrements during a run; what happens if two threads want the same last slot; what /admin/reset restores.
3. Data analysis using python in memory:
   - customers.json: count, fields (open_job, pending_payment_inr, insurance_expiry...), multi-phone and multi-vehicle customers, duplicate names, the set of canonical model names, reg number formats/states;
   - slots.json: date range, windows, capacity, which slots are full, Sundays.
4. Cross-reference with dev/labelled: for each labelled thread, does the phone in the messages resolve to the expected customer_id? Which threads need reg-based or name-based lookup (second phone, wife's number, unknown number)? Does the expected vehicle always come from the DB record, and how is the vehicle chosen when the customer owns two? Does the expected booking.slot_id match what slot_availability would say about the expected requested_slot on fresh state?
5. Practical recommendations for a robust tool client: timeouts, retry counts and the probability arithmetic at a 15% failure rate, the idempotency-key design, concurrency, and the latency budget under 120 s.
Be concrete and cite line numbers and thread IDs. Keep the report under ~1500 words.


- `Bash` {"command": "gh api 'repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/git/trees/main?recursive=1' --jq '.tree[] | \"\\(.type) \\(.size // \"\") \\(.path)\"'", "description": "List repository file tree"}

  - ↳ blob 59 .gitignore blob 5254 BRIEF.md blob 4731 README.md tree  dev tree  dev/labelled tree  dev/labelled/labels blob 942 dev/labelled/labels/D001.json blob 863 dev/labelled/labels/D002.json blob 864 dev/labelled/labels/D003.json blob 845 d … [6920 more chars]

- `Bash` {"command": "for f in mock-tools/app.py mock-tools/Dockerfile mock-tools/requirements.txt docker-compose.yml; do echo \"=== $f\"; gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/$f -H 'Accept: application/vnd.github.raw' | cat -n; done", "description": "Fetch mock tool server source a … [11 more chars]

- `Bash` {"command": "gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/mock-tools/tests/test_app.py -H 'Accept: application/vnd.github.raw' | cat -n", "description": "Fetch mock tool tests"}

  - ↳ === mock-tools/app.py      1	"""Trackaroo mock tool server. All state is in memory.      2	      3	Env: FAILURE_RATE (0.15), MIN_DELAY_MS (1000), MAX_DELAY_MS (3000), SEED (optional), PORT (8081).      4	"""      5	import asyncio      6	imp … [8762 more chars]

  - ↳ 1	import os      2	import sys      3	from pathlib import Path      4	      5	import pytest      6	from fastapi.testclient import TestClient      7	      8	sys.path.insert(0, str(Path(__file__).resolve().parents[1]))      9	import ap … [8066 more chars]

- `Bash` {"command": "curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '\nimport sys,tarfile,io,json\nt=tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode=\"r:gz\")\nF={m.name.split(\"/\",1)[1]:t.extractfile(m).read().decode() for … [494 more chars]

  - ↳ 240 {  "customer_id": "C0001",  "name": "Rahul Fernandes",  "phones": [   "+917232425978"  ],  "vehicles": [   {    "reg_number": "KA05RY5217",    "model": "Kia Seltos",    "year": 2018,    "last_service_date": "2026-09-26",    "odometer_km … [6942 more chars]

- `Bash` {"command": "curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '\nimport sys,tarfile,io,json,re,collections as co,datetime as dt\nt=tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode=\"r:gz\")\nF={m.name.split(\"/\",1)[1]: … [3074 more chars]

  - ↳ cust keys Counter({'customer_id': 240, 'name': 240, 'phones': 240, 'vehicles': 240, 'pending_payment_inr': 46}) veh keys Counter({'reg_number': 286, 'model': 286, 'year': 286, 'last_service_date': 286, 'odometer_km': 286, 'insurance_expiry' … [11977 more chars]

- `Bash` {"command": "curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '\nimport sys,tarfile,io,json,re,collections as co\nt=tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode=\"r:gz\")\nF={m.name.split(\"/\",1)[1]:t.extractfile(m … [462 more chars]

  - ↳ 64 [('C0009', 'TN09EM7462', {'job_id': 'J18444', 'status': 'awaiting_parts', 'estimate_inr': 37000}), ('C0010', 'MH12KB1943', {'job_id': 'J57587', 'status': 'awaiting_approval', 'estimate_inr': 11900}), ('C0012', 'KA51RJ7568', {'job_id': 'J … [6573 more chars]

- `Bash` {"command": "for f in eval/score.py eval/run_dev.py; do echo \"=== $f\"; gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/$f -H 'Accept: application/vnd.github.raw' | cat -n; done; gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/schema/ticket.schema.json -H 'Accept: appl … [146 more chars]

  - ↳ === eval/score.py      1	"""Score saved outputs against labels.      2	      3	Usage (from the kit root):      4	  python eval/score.py --outputs eval/outputs --labels dev/labelled/labels \      5	      --tools http://localhost:8081 [--json … [15832 more chars]

- `Bash` {"command": "gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/schema/ticket.schema.json -H 'Accept: application/vnd.github.raw' | sed -n 125,175p; gh api repos/PratyushMishra-2nd/Trackaroo_Starter_Kit/contents/BRIEF.md -H 'Accept: application/vnd.github.raw' | grep -n -i 'tool\\|ticket … [118 more chars]

  - ↳ "evening"           ]         }       }     },     "booking": {       "type": "object",       "additionalProperties": false,       "required": [         "status",         "slot_id",         "ticket_id"       ],       "propertie … [2570 more chars]

## Claude

Now the cross-reference simulation against labelled threads.


- `Bash` {"command": "curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '\nimport sys,tarfile,io,json,re,collections as co,copy\nt=tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode=\"r:gz\")\nF={m.name.split(\"/\",1)[1]:t.extractf … [2367 more chars]

  - ↳ D001 service_bo exp C0004 ph [('+918928043132', 'C0004')] regs []  inDB(1veh) Maruti Dzire KA51JX1253 | req {'date': '2027-01-16', 'window': 'afternoon'} -> booked S0116A S0116A fresh_rem=4 cum_rem=4 | abst False [] | ['english', 'slot_chan … [13640 more chars]

- `Bash` {"command": "curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '\nimport sys,tarfile,io,json,re\nt=tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode=\"r:gz\")\nF={m.name.split(\"/\",1)[1]:t.extractfile(m).read().decode()  … [835 more chars]

  - ↳ ## D008 C0029 [('Hyundai Verna', 'KA03JT8341', 'OJ'), ('Honda City', 'MH12SM5168', '')] | notes: Verna job J92109 in_progress. Needs it tomorrow = high. 'kal subah' is a deadline, not a slot request.    c +918710950601 voice_note_transcript … [7499 more chars]

- `Bash` {"command": "curl -sL https://codeload.github.com/PratyushMishra-2nd/Trackaroo_Starter_Kit/tar.gz/refs/heads/main | python3 -I -c '\nimport sys,tarfile,io,json,re\nt=tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()),mode=\"r:gz\")\nF={m.name.split(\"/\",1)[1]:t.extractfile(m).read().decode()  … [1242 more chars]

  - ↳ C0077 ['Ravi Patel'] Ravi Patel matches ['C0077'] ravi matches ['C0053 Ravi Sharma', 'C0077 Ravi Patel', 'C0129 Ravi Rao', 'C0163 Ravi Bhat', 'C0227 Ravi Mishra'] D061 [('+917671122805', 'C0034'), ('+918095512240', None)] [('KA05GW6387', 'C … [271 more chars]

## Claude

I've been through all five areas. Two findings matter most. First, two dev threads (D052, D055) both expect the last place in slot S0118E, and only one can get it in a normal run. Second, a create_ticket that returns 409 or 404 does not save its Idempotency-Key. Everything was read in memory only, from `app.py`, `tests/test_app.py`, `Dockerfile`, `docker-compose.yml`, both data files, all 60 labelled threads with their labels, the 40 unlabelled threads, and `eval/score.py` and `eval/run_dev.py`.

## 1. Endpoint behaviour (`mock-tools/app.py`)

**Shared delay and failure (L64-70).** Every tool call sleeps uniform(1000, 3000) ms first, then fails with 503 `{"error":"service_unavailable","reason":...}` 15% of the time. Failed calls still take the full delay. `/health`, `/admin/tickets` and `/admin/reset` never fail or sleep (test L162-167). The env vars are FAILURE_RATE, MIN_DELAY_MS, MAX_DELAY_MS and SEED, on port 8081 (L3, L21-27, compose L6-10). One shared random generator drives both the delays and the failure rolls.

**`GET /customer_lookup` (L82-104).** It checks `phone`, then `reg_number`, then `name`, and uses only the first one present.
- **Phone:** `norm_phone` (L58-61) removes spaces and hyphens and adds `+` if it's missing, nothing more. A 10-digit number like `98xxxxxxxx` becomes `+98…` and returns 404. A leading 0 also fails. Always send `+91XXXXXXXXXX`. On a match it returns the bare customer object, otherwise 404 `{"error":"not_found"}`.
- **Reg:** `norm_reg` (L54-55) removes whitespace and `-` and uppercases. Matches return the customer object, otherwise 404.
- **Name:** case-insensitive *substring* match, capped at the first 5 in customer_id order (L101). It always returns 200 `{"matches":[...]}`, which may be empty. Trap: "Arjun" matches 11 customers and gets cut to 5, and "Ravi" matches exactly 5.
- **No parameter:** 400.

**`GET /slot_availability?date=&window=` (L112-133).**
- A bad date gives 400 "date must be YYYY-MM-DD". A window other than lowercase `morning|afternoon|evening` gives 400.
- With `window`, it returns a **single object** `{slot_id,date,window,available,remaining}`. Without it, a **list** sorted M, A, E.
- No slots gives 404 `{"error":"no_slots","reason":"closed_sunday"}` on Sundays, otherwise `"out_of_range"`.
- It is read-only and reserves nothing, so a slot can fill between the check and create_ticket. create_ticket's 409 is the real answer.

**`POST /create_ticket` (L136-172), header `Idempotency-Key`.**
- The delay and failure roll happen first (L140). On a failure it picks "after" or "before" 50/50 (L145). Per attempt that works out to 7.5% "before", 7.5% "after" and 85% success. The header `X-Test-Force-Fail: before|after` forces a mode (L142).
- **"before"** (L146-147): returns 503 `failed_before_commit` and saves nothing.
- **Commit section (L149-172):** it contains no awaits, so it runs atomically.
  - If the key is already stored: on a failure roll it returns 503 `failed_after_commit` (L151-152), so **a replay can still return 503** and needs another retry. Otherwise it returns the stored `{ticket_id,slot_id,status}` plus `idempotent_replay: true`. **The body is ignored on replay**: a different slot, thread or summary under the same key gets back the original ticket.
  - An unknown `slot_id` gives 404 `{"error":"unknown_slot"}`. A full slot gives 409 `{"error":"slot_full"}`. Both return **before the key is stored** (L168), so the same key can be reused later for a different body.
  - On success it books one place (`booked += 1`) and creates `T%05d` with status `"booked"` if there's a slot_id, else `"open"`. It records thread_id, customer_id, intent, summary, escalate and created_at (L164-167). It saves `IDEM[key]` and then, in "after" mode, returns 503 `failed_after_commit` even though the ticket exists (L170-171).
- With no key, every retry makes a new ticket (test L121-125, L138-142).

**Retry-safe strategy.**
- Use **one key per thread, derived only from `thread_id`** (for example `"ticket:"+thread_id`). Don't hash the body: if the LLM output changes between retries, the key changes and you get a duplicate.
- Retry on 503, timeouts and connection errors with the **same key**.
- 409 and 404 are final, not retryable. On 409, send the ticket again with `slot_id: null` (booking `awaiting_customer`) under the **same key**. That's safe because nothing was stored.
- **Concurrent requests with the same key are safe.** The check-and-store at L150 and L168-169 runs atomically, so the first to commit wins and the other gets a replay.
- A client timeout shorter than about 3 s abandons requests that may still commit later, which is harmless with a fixed key.

**`/admin/reset` (L180-183 → `load_state` L40-48).** It reloads both JSON files (so booked counts return to their original values), clears TICKETS and IDEM, and resets the ticket counter so IDs **restart at T00001**. Keys used before a reset create new tickets (test L170-180).

## 2. State effects and races

- Slot places stay used across threads for the whole run. `run_dev.py` resets **once** at the start (L21-25) and then runs the threads **one after another** (L28).
- If two threads want the last place, exactly one gets 200 and the other gets 409. Nothing is held between `slot_availability` and `create_ticket`.
- **Unavoidable dev conflict:** D052 and D055 both expect `booked S0118E`. S0118E has 1 place left (capacity 3, booked 2). In one sequential run D052 takes it and D055 gets 409, so the best possible dev booking accuracy is 59/60.
- Other shared slots have room: S0114M (D032, D042, 3 left), S0118M (D003, D040, 5 left), S0119E (D004, D014, 3 left), S0121A (D012, D053, 2 left).
- If the unlabelled D061-D100 run on the same state without a reset, they use up places too.
- **Scorer:** `threads_without_ticket` counts *server-side* tickets by `thread_id` (score.py L167-171), and `duplicate_tickets` counts thread_ids with more than one ticket (L184-186). So **every** thread needs exactly one ticket, including spam/injection threads like D006 (use `slot_id: null` there; it forbids `any_booking`), and `thread_id` must be in the request body.

## 3. Data

**customers.json: 240 customers, 286 vehicles.**
- Customer fields are `customer_id, name, phones[], vehicles[]`, and 46 customers also have `pending_payment_inr` (1,200-24,600).
- Vehicle fields are `reg_number, model, year (2016-2026), last_service_date, odometer_km (5,099-139,681), insurance_expiry (2026-06-01 to 2027-06-27)`. 64 vehicles also have `open_job {job_id, status, estimate_inr}`, with status one of awaiting_parts, awaiting_approval, in_progress or ready_for_delivery. C0227 has open jobs on both cars.
- 37 customers have 2 phones (e.g. C0015, C0040, C0042, C0073, C0006). 46 have 2 vehicles. There are no duplicate phones or regs.
- **16 duplicate full names:** Rahul Fernandes (C0001/C0007), Priya Kulkarni (C0040/C0083), Deepa Iyer (C0169/C0219), Mary Reddy (C0078/C0139), Swati Patel, Anjali Malhotra, and others.
- **18 canonical models:** Honda City, Hyundai Creta, Hyundai Venue, Hyundai Verna, Hyundai i20, Kia Seltos, Kia Sonet, MG Hector, Mahindra Scorpio-N, Mahindra XUV700, Maruti Baleno, Maruti Brezza, Maruti Dzire, Maruti Swift, Tata Nexon, Tata Punch, Toyota Glanza, Toyota Innova Crysta.
- Every reg is `AA99AA9999`. States: KA 199, MH 34, AP 28, TN 25. Every phone is `+91` plus 10 digits.

**slots.json: 69 slots, 2027-01-12 (Tue) to 2027-02-06 (Sat).**
- 3 slots a day on Mon-Sat, none on Sundays (01-17, 01-24, 01-31). IDs look like `S{MMDD}{M|A|E}`.
- Capacity is 6 for morning and afternoon, 3 for evening.
- **Full at start:** S0116M, S0116E, S0122E, S0123M, S0127E, S0128M, S0129A, S0130M, S0205E, S0206E.
- **1 place left:** S0112E, S0114A, S0114E, S0118E, S0123A, S0125M, S0126M, S0201E, S0203E, S0204M, S0206A.

## 4. Labelled-thread cross-reference

**Phone resolution.** The first customer phone resolves to the expected customer_id in 54 of 57 threads with a customer. The other 3 (D006, D037, D050, all `+9190000…`) correctly expect `null`.
- **Second registered phone:** D044 (the customer writes only from C0015's 2nd number), D054, D055, D057 (both numbers appear).
- **Unknown extra number:** D026, "ye wife ka number hai" from `+919845012733`. It resolves through the first phone, through the reg MH12FZ2674, or through the name "Ravi Patel" (unique, C0077).
- **Unregistered sender:** D045, TS09EK4471 is not in the DB. Expected customer is `null`, but the vehicle is taken from the message text and the booking S0115E is still made.
- No labelled thread *needs* a name lookup. Among the unlabelled threads, D061 has an unknown 2nd phone (its reg resolves to C0034), D083 and D093 have unknown phone and unknown reg, and D089 and D092 have an unknown phone with no reg.
- Regs can appear spaced (`TN 09 ZK 5748`, D052) or spelled out in voice notes ("ke a five one ex wai six three seven four", D044). The LLM has to turn these into normal form.

**Vehicle.** When a customer is identified, the expected vehicle is always an exact DB record. It is `null/null` when ambiguous: D002, D039 (two cars, "which car are the dues for?"), D060. For two-car owners, the car named in the text decides: D009 Hector, D013 Punch ("Baleno nahi, Punch hi"), D014 Nexon, D025 Innova, D036 Scorpio-N (with reg), D040 Punch (made clear in a later message), D058 Dzire, D051 Glanza (written in Devanagari). In status threads the named car is also the one with the open_job (D008 Verna, D016 Innova, D043 Brezza, D051 Glanza).

**Booking against fresh state.**
- Every `booked` label points at a slot with at least 1 place left on fresh state.
- Every `awaiting_customer` label with a requested slot points at either:
  - a full slot: D017 S0123M, D038 S0116M, D048 S0129A;
  - or a Sunday that returns 404: D005 and D018, both 2027-01-17, where `requested_slot` keeps the Sunday date.
- D002 and D060 are `awaiting_customer` with no requested slot.
- When the booking isn't made, `slot_id` is `null`.

## 5. Tool-client recommendations

- **Per-request timeout:** 5-6 s (the server's maximum delay is 3 s). Use a short backoff of 0.2-0.5 s with jitter, because the failures are random rather than caused by load.
- **Retry arithmetic at 15%:** a call fails every attempt with probability 0.15ⁿ:

  | Attempts | Chance all fail |
  |---|---|
  | 3 | 0.34% |
  | 4 | 0.051% |
  | 5 | 0.0076% |
  | 6 | 0.0011% |

  With about 3 calls per thread over 100 threads, the chance that some thread runs out of retries is about 14% with 4 attempts, 2.3% with 5 and 0.34% with 6. Use 6 attempts, or better, retry until a deadline. Without a key, about 7.5% of tickets would be duplicated.
- **Idempotency key:** derive it from thread_id only and reuse it for the 409 fallback. Never create a ticket without a key, and keep retrying when a replay returns 503.
- **Concurrency:** run the phone lookup, the reg lookup and `slot_availability` in parallel. Lookups are read-only, so you can also fire two copies of the same GET and take the first 200: the chance both fail is 2.25%, and you get the faster of two 1-3 s delays. Call create_ticket last; parallel copies with the same key are also safe.
- **Latency:** the expected time per logical call is about 1.18 attempts × 2 s ≈ 2.4 s, so the tools take roughly 7-10 s per thread. The worst case is about 6 × 3 s plus backoff ≈ 20 s per call. Give the tools a total budget of about 60 s and the LLM the rest, with a hard stop around 100 s. If time runs out, still create a ticket with no slot so the thread isn't counted under `threads_without_ticket`.
- **Exact strings:** send windows in lowercase and dates in ISO format, handle both the single-object and list response shapes, and treat 404 `closed_sunday` as `awaiting_customer`.

