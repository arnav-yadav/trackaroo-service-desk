# Design directions: pick one

Each mockup shows the same real content: dev thread D025, its real ticket and trace from run `m4_flashlite_r1`, and the real dev_40 numbers. Only the look changes. "Jobcard" is a working name; the product name is still your call. Screenshots are in `shots/`, taken at 1440 px wide; open the `.html` files to see them live.

| | A · Night yard | B · Charcoal & sage | C · Day desk |
|---|---|---|---|
| Source | Trackaroo's own landing palette (from `../BRAND_RESEARCH.md`) | The design skill's first dealt palette for AI products | Trackaroo's light "day" panels plus its deep mint |
| Ground / accent | navy #0e1017 / mint #56c9a2, peach for warnings | charcoal #1c1c1c / sage #8fa68e, sand for warnings | warm fog #f3efea / deep mint #00694d, amber for warnings |
| Type | Wix Madefor Display + Text, JetBrains Mono | Familjen Grotesk, IBM Plex Mono | Manrope, JetBrains Mono |
| Shape | 18 px cards, pill buttons, soft glow | 6 px, square-ish, flat | 14 px, pill buttons, the ticket drawn as a paper job card |
| Landing hero | headline beside a live thread → ticket | very large headline with a 5-step pipeline strip (Read, Check, Look up, Decide, File) | headline beside the job card |
| Feel | closest to Trackaroo; reads as "built for them" | calm, editorial, neutral | daylight workshop; easiest to read for long sessions |

All three share the cockpit layout: thread list, then the conversation with injected and evidence spans highlighted, then the ticket and a step-by-step trace. You can choose a direction and still change the layout separately.

**My recommendation: A.** The brief scores the cockpit and landing on "bold and polished", and A is the closest to the client's own visual language without using their name or logo. It keeps one accent colour, and the evidence highlighting works well on dark. C is the strongest fallback if you want light mode; it could also be added as a light theme of A.

Nothing in `agent/web` gets built until you pick. The full design gate (5 widths, copy lint, accessibility, performance) runs on the real pages in M7.
