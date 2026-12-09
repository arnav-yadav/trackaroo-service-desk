# Cockpit redesign brief (draft for approval)

**Who uses it:** a service advisor at a dealership in a tier-2/tier-3 city, on a laptop, all day. They are not technical. A manager glances at it now and then.
**What it is for:** see today at a glance, then deal with one customer at a time. The next step is always obvious.
**Bar:** someone sitting down for the first time knows what to do within 10 seconds, without reading a manual.

## 1. Five situations, one look each

Every customer is in exactly one situation. A situation always shows its colour, its icon and its word together, never the colour alone. The order below is also the priority order.

| Situation | Look | When | Main button |
|---|---|---|---|
| **Call now** | red, phone | escalation (angry, legal threat, safety) | "I called them" |
| **Reply needed** | amber, chat bubble | the customer is waiting for an answer: a missing date or time, a full slot, a question about status, a bill or insurance, a cancellation, a complaint | "I replied" |
| **Booked** | green, calendar tick | a slot is booked | "Told the customer" |
| **Might buy** | blue, price tag | a sales lead, and nothing above applies | "Sent to sales" |
| **Done** | grey, tick | spam, not a customer, or the advisor has finished | "Open again" |

- A lead that sits inside a higher situation keeps a small "Might buy" tag.
- A suspicious message (a prompt injection) gets a small shield badge: "Odd instructions in this message were ignored". It never gets its own colour.

### Keeping it gentle for a first-time user ("not overwhelming")

- **The summary tiles are the legend.** Five big tiles at the top, each showing a count, an icon and a word ("2 · Call now"), so the meaning is learned by using it. Clicking a tile filters the list.
- **One-time welcome.** On the first visit, three small cards appear:
  1. "Red means call now."
  2. "Open a customer and press the big button."
  3. "Copy the ready reply."

  The welcome can be skipped, and "Show me around" brings it back from the Help (?) button.
- **One main button per customer.** At most two quiet secondary buttons sit beside it.
- **Every situation says why in one sentence,** for example "Upset about the bill and mentioned consumer court."
- **Empty states teach.** For example "All done for now. New messages appear here on their own."

## 2. Layout (laptop first: 1366×768)

The layout is familiar from WhatsApp Web: the list on the left and one customer on the right.

```
┌ Trackaroo Desk   "Good morning. 12 messages today, 2 need a call."  [EN|हिंदी|Hinglish] [☀/☾] [?] [Behind the scenes] [+ Try a message] ┐
│ [2 Call now] [4 Reply needed] [5 Booked] [1 Might buy] [3 Done]                                                                      │
├──────────────── list ────────────────┬──────────────────────────── one customer ────────────────────────────────────────────────────┤
│ ▍☎ Ramesh Gupta · Swift  · 5 min ago │  ☎ CALL NOW: Upset about the bill and mentioned consumer court.                                │
│   "Bill is wrong, I will go to court" │  Ramesh Gupta · Maruti Swift · [UP32 AB 1234]                                                  │
│ ▍💬 Sunita · Creta · 12 min ago       │  Wants: a refund on the brake job                                                              │
│ ...                                   │  [ I called them ]   Copy ready reply   Pass to senior advisor                                 │
│                                       │  ── Messages ── (customer text as written; the car and the date underlined)                    │
│                                       │                                                          [ Next customer → ]                  │
└───────────────────────────────────────┴────────────────────────────────────────────────────────────────────────────────────────────────┘
```

- Pressing the main button marks the customer done, shows an Undo toast, and moves to the next open customer in priority order.
- Below 900 px the view is single column: list, then the customer.

## 3. Words: three languages, no jargon

- **A switch:** English / हिंदी / Hinglish. It is remembered on the laptop. Every label, summary sentence, button and empty state comes from one string table.
- **Customer messages are always shown as written.**
- **Plain words replace codes.** Examples:
  - "Wants a service", "Asking where the car is", "Question about the bill", "Insurance renewal", "Wants pickup";
  - urgency becomes "Today", "This week" or "Later".
  - No intent codes, confidence values, tokens or "escalation" on the advisor's screen.
- **Summaries are built by code from the ticket,** not by the AI. That makes them free, the same every time, and reliable in all three languages. (The ticket's own `summary` stays technical for the grader.)
- **The ready reply** is a template for each situation and need, filled with the name, car, date, slot and ticket number.
  - By default it is in the customer's language: Devanagari script gives Hindi, Roman-script Hindi words give Hinglish, anything else gives English.
  - Small chips let the advisor change the language.
  - Copy to clipboard only. Nothing is sent anywhere.
- **The Hindi and Hinglish strings are reviewed by you** before release.

## 4. "Behind the scenes" tab (for the technical reader)

A separate tab in the same app holds:

- the live speed meter;
- the steps for each ticket (rules, AI call, retries, tool calls, quote checks);
- the raw ticket JSON;
- our test results.

The advisor never needs to open it. The "Try a message" composer stays in the top bar so the demo still works in one click. Filing a message never blocks the screen (already built).

## 5. Look

- **Light mode by default** (showroom daylight), with Night yard as the dark mode. Same tokens as today, so the landing and the cockpit match.
- **Background:** a soft blurred glow in two corners that drifts slowly (about 40 s a loop), plus a faint line drawing of a car and a spanner in the bottom-right corner at about 5% opacity, like Dr Aria's stethoscope.
  - Panels sit on solid surfaces, so no text ever sits on the effect.
  - There is no glow that follows the mouse (too busy for all-day use). Cards get only a soft hover glow.
  - With reduced motion, the background is still.
- **Type:** body 16 px, nothing under 14 px, and buttons at least 40 px tall. Urbanist, plus Noto Sans Devanagari for Hindi.
- **Contrast:** AA everywhere. The status colours are validated in both modes.

## 6. States

- the first visit (welcome);
- empty, everything done;
- loading;
- a message being read ("Reading the message…");
- can't reach the desk (retrying, plain words);
- demo limit reached ("Try again in 12 min");
- suspicious message;
- the backup mode was used (shown only behind the scenes).

## 7. Small backend additions

- `POST /api/status/{id}` with `open|done`, stored in SQLite with the trace, to support Done and Undo. "Pass to senior advisor" reuses the existing handover endpoint and note.
- No new AI calls. The `/process` contract is untouched.

## 8. Out of scope

Real WhatsApp or SMS sending (the demo phone numbers may belong to real people), logins, multiple users, and editing tickets.

## 9. How it gets built and checked

1. Build the cockpit.
2. A critique subagent (impeccable, read-only) reviews it.
3. A "first-time advisor" subagent walks through screenshots at 1366×768 in all 3 languages and both modes, and reports anything it could not understand without reading.
4. Fix, then reshoot the landing's cockpit screenshots.

The landing page ("can be crazy", but with plain words and a summary first) gets its own short planning round after this.
