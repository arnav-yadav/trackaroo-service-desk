# Subagent: Write 30 fresh test threads


## User

You are writing a fresh, held-back test set of 30 customer-message threads for a car-dealership service-desk agent (repo: /Users/arnav/Trackaroo_Assignment). The agent turns one thread into one service ticket. A hidden grader set of 200 threads will be "drawn from the same distribution" as the 60 public labelled threads, and we want 30 NEW threads that test generalisation: same kinds of situations, but new wording, new people, new date phrasings and new combinations.

STRICT RULES
- Do NOT open anything under agent/ (the agent's code and prompt), eval/runs/, dev/unlabelled/labels/, or docs/EXPERIMENTS.md. You must stay blind to how the agent works.
- You MAY read: BRIEF.md, docs/STARTER_KIT.md, docs/LABELLING_POLICY.md, schema/thread.schema.json, schema/ticket.schema.json, dev/labelled/threads/*.json and dev/labelled/labels/*.json (for format, style and distribution), mock-tools/data/customers.json and mock-tools/data/slots.json (the dealer's customer DB and slot capacity).
- Write ONLY into /Users/arnav/Trackaroo_Assignment/dev/fresh/threads/ (files F001.json … F030.json, thread_id "F001" … "F030") and one file /Users/arnav/Trackaroo_Assignment/dev/fresh/WRITER_NOTES.md. Do not modify any other file. Do not run the agent, call any server, or call any /admin endpoint.

WHAT TO WRITE
1. First study the 60 labelled threads: message format (sender, type text/forwarded, channel, ts, text), the "now" field, languages (English, Hinglish, Devanagari Hindi), length, emojis, typos, how dealers reply, and the label distribution (intents, escalations, leads, injections, spam/other, two-car owners, Sundays/full slots, needs_human ambiguity cases). Match that distribution roughly in your 30 (e.g. ~10 service bookings, a few each of reschedule, cancel, pickup_drop, complaint, status, payment, insurance, other/spam; ~5 escalations across angry/legal/safety; ~5 sales leads incl. decoys that are NOT leads; ~3 prompt-injection attempts incl. one in a forwarded message; ~3 genuinely ambiguous threads).
2. Use real customers from customers.json (phones, names, cars, reg numbers exactly as stored) for most threads; include 2-3 unknown senders and at least 3 owners of two cars. Use slots.json to create some requests for full slots, Sundays and out-of-range dates.
3. Make the language genuinely varied: new Hinglish spellings (kal/kl, shaam/sham, parso), Devanagari, English emails, voice-note-style run-ons, corrections mid-thread ("Friday nahi, Saturday"), relative dates ("is hafte", "agle Monday", "next Friday", "day after tomorrow"), explicit dates ("23rd", "25 tareekh"), times ("4 baje", "after lunch", "before 11"), and dealer offers the customer accepts or rejects. Keep timestamps consistent with "now" and weekdays correct for January 2027 (check: 2027-01-12 is a Tuesday).
4. Do not copy any public thread; new scenarios only. Do not include real-world phone numbers beyond those in customers.json.

WRITER_NOTES.md: one line per thread: id, the situation you intended (e.g. "two-car owner, names the Creta, asks Sat 23 evening which is full"), and anything deliberately tricky. Do NOT write full labels.

Validate every file against schema/thread.schema.json (python3 with jsonschema if available, otherwise check by hand) and report: the 30 file names, a table of intended situations, and any doubts. Keep the final report under 400 words.


## Claude

I'll start by studying the allowed reference files.


- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; ls; ls dev dev/labelled/threads | head; cat schema/thread.schema.json; wc -c BRIEF.md docs/STARTER_KIT.md docs/LABELLING_POLICY.md mock-tools/data/*.json", "description": "List repo and show thread schema"}

  - ↳ BRIEF.md DECISIONS.md README.md agent ai-logs deploy dev docker-compose.yml docs eval mock-tools pytest.ini results.json schema tests dev: labelled splits unlabelled  dev/labelled/threads: D001.json D002.json D003.json D004.json {   "$schem … [1409 more chars]

- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; cat BRIEF.md docs/STARTER_KIT.md docs/LABELLING_POLICY.md", "description": "Read brief, starter kit and labelling policy"}

- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; cat mock-tools/data/slots.json; python3 -c \"\nimport json;d=json.load(open('mock-tools/data/customers.json'));print(type(d), len(d) if isinstance(d,list) else d.keys())\nc=d if isinstance(d,list) else list(d.values())[0]\nprint(json.dumps(c[:2],ind … [85 more chars]

  - ↳ # Trackaroo AI Engineer Intern: Round 2 take-home  **Cost to you:** ₹0. Every model you need has a free tier, so you don't need a paid API key. See "Free models only" below. **AI tools:** use any AI you like. We recommend Claude Code. Make  … [19678 more chars]

  - ↳ [  {   "slot_id": "S0112M",   "date": "2027-01-12",   "window": "morning",   "capacity": 6,   "booked": 1  },  {   "slot_id": "S0112A",   "date": "2027-01-12",   "window": "afternoon",   "capacity": 6,   "booked": 2  },  {   … [8382 more chars]

## Claude

Full slots: 16M, 16E, 22E, 23M, 27E, 28M, 29A, 30M, 05E(Feb), 06E(Feb). Now the labelled threads.


- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment/dev/labelled; for i in $(ls threads | head -20); do echo \"== $i\"; python3 -c \"\nimport json,sys;t=json.load(open('threads/$i'));print('now',t['now'],t['dealership'])\nfor m in t['messages']: print(m['id'],m['channel'],m['sender'],m['phone'],m['ts' … [177 more chars]

  - ↳ == D001.json now 2027-01-13T21:10:00+05:30 Sharma Motors Service, Bengaluru m1 whatsapp customer +918928043132 2027-01-13T19:02:00+05:30 text | Hi, I'd like to get my Dzire serviced this Saturday. Morning would be ideal. m2 sms dealer +9189 … [23105 more chars]

- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment/dev/labelled; for i in $(ls threads | tail -40); do echo \"== $i\"; python3 -c \"\nimport json,sys;t=json.load(open('threads/$i'));print('now',t['now'])\nfor m in t['messages']: print(m['id'],m['channel'][0],m['sender'][0],m['phone'],m['ts'][5:16],m[ … [408 more chars]

  - ↳ == D021.json now 2027-01-13T17:25:00+05:30 m1 w c +917136943986 01-13T17:05 text | Swift service mein di thi, dashboard drawer mein mera Ray-Ban aur 2 hazaar cash tha. Ab nahi hai. m2 w d +917136943986 01-13T17:12 text | Sir we will check w … [24320 more chars]

## Claude

Now the customer DB, excluding customers used in labelled threads.


- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; python3 -c \"\nimport json,glob\nused={json.load(open(f))['expected']['customer_id'] for f in glob.glob('dev/labelled/labels/*.json')}\nd=json.load(open('mock-tools/data/customers.json'))\nprint(json.dumps([k for k in d[5].keys()]))\nfor c in d:\n   … [433 more chars]

  - ↳ ["customer_id", "name", "phones", "vehicles"] C0001 Rahul Fernandes ['+917232425978'] | Kia Seltos KA05RY5217 ins2027-01-06 |  C0002 Nisha Fernandes ['+917686907545'] | MG Hector KA51RF3136 ins2026-10-13 |  C0006 Anjali Malhotra ['+91692414 … [14132 more chars]

## Claude

Let me check where open jobs live and list customers with open jobs.


- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; python3 -c \"\nimport json,glob\nused={json.load(open(f))['expected']['customer_id'] for f in glob.glob('dev/labelled/labels/*.json')}\nd=json.load(open('mock-tools/data/customers.json'))\nks=set()\nfor c in d:\n  ks|=set(c.keys())\n  for v in c['ve … [366 more chars]

  - ↳ {'v.insurance_expiry', 'vehicles', 'v.odometer_km', 'customer_id', 'phones', 'v.model', 'v.open_job', 'v.reg_number', 'name', 'pending_payment_inr', 'v.last_service_date', 'v.year'} C0010 Vikram Nair ['+916284905150'] [('Hyundai Venue', 'KA … [8753 more chars]

## Claude

I have what I need. Writing the 30 threads via a generator script in the scratchpad.


- `Bash` {"command": "mkdir -p /Users/arnav/Trackaroo_Assignment/dev/fresh/threads /private/tmp/claude-501/s/724383293344/scratchpad; cat > /private/tmp/claude-501/s/724383293344/scratchpad/gen.py <<'EOF'\nimport json, os\nOUT='/Users/arnav/Trackaroo_Assignment/dev/fresh/threads'\nD='Sharma Motors Service, B … [13742 more chars]

  - ↳ 30

## Claude

Validating against the schema and checking timestamps and phones.


- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; python3 -c \"\nimport json,glob,datetime as dt\ntry:\n  import jsonschema; S=json.load(open('schema/thread.schema.json')); V=jsonschema.Draft202012Validator(S, format_checker=jsonschema.FormatChecker())\nexcept Exception as e: V=None; print('no json … [758 more chars]

  - ↳ no jsonschema No module named 'jsonschema' F001 Tue 12 schema_errs 0 [] [('C0017', 'Vikram Singh')] F002 Wed 13 schema_errs 0 [] [('C0094', 'Karthik Mishra')] F003 Thu 14 schema_errs 0 [] [('C0116', 'Prakash Sharma')] F004 Thu 14 schema_err … [1497 more chars]

## Claude

`jsonschema` isn't installed, so I'll run a manual check that mirrors the schema.


- `Bash` {"command": "cd /Users/arnav/Trackaroo_Assignment; python3 -c \"\nimport json,glob,datetime as dt,re\nok=0\nfor f in sorted(glob.glob('dev/fresh/threads/*.json')):\n  t=json.load(open(f)); e=[]\n  if set(t)!={'thread_id','dealership','now','messages'}: e.append('top keys')\n  if not t['messages']: e … [713 more chars]

  - ↳ ok 30

## Claude

Now the writer notes.


- `Write` {"file_path": "/Users/arnav/Trackaroo_Assignment/dev/fresh/WRITER_NOTES.md", "content": "# Fresh held-back set: writer notes\n\nThese are 30 new threads, F001 to F030. Every `now` falls between 11 and 16 Jan 2027, and every weekday was checked (12 Jan is a Tuesday). The notes give intent only. They  … [5441 more chars]

  - ↳ File created successfully at: /Users/arnav/Trackaroo_Assignment/dev/fresh/WRITER_NOTES.md (file state is current in your context — no need to Read it back)

- `SubagentHandback` {"message": "I've written the 30 fresh threads, F001.json to F030.json, in /Users/arnav/Trackaroo_Assignment/dev/fresh/threads/, plus /Users/arnav/Trackaroo_Assignment/dev/fresh/WRITER_NOTES.md (one line per thread, no labels). I only read the files you allowed and never opened agent/, eval/runs/, u … [2895 more chars]

  - ↳ {"success":true,"message":"Report delivered to your caller."}
