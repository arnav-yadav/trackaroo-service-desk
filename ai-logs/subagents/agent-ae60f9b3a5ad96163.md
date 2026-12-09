# Subagent: Research Trackaroo brand material


## User

Research the company "Trackaroo" (an Indian startup; they are hiring an AI Engineer intern and their take-home is a car-dealership service-desk AI agent, so they likely build software for automotive dealerships / vehicle service, possibly vehicle tracking). I need their visual identity and product look to inspire UI mockups for a dashboard ("cockpit") and a landing page.

Find, using web search and fetching their public pages (website, LinkedIn company page, careers/job post, Product Hunt, Crunchbase, Instagram/Twitter descriptions, any app-store listing):
1. What the company does, its product names, target users, and tagline/voice (quote short phrases exactly, with URL).
2. Brand colours: exact hex values if you can find them (inspect the site's CSS / theme-color meta / logo SVG fills / Tailwind config in page source). Say which are primary, accent, background.
3. Typography: font families used on their site (from CSS/Google Fonts links).
4. Layout and visual style: light or dark, density, illustration vs photo, rounded vs sharp, any distinctive motifs (e.g. maps, routes, gauges). Describe their product UI screenshots if any exist.
5. Logo description (shape, wordmark style).

Be careful: there may be several unrelated companies named Trackaroo or similar; identify the right one (Indian, automotive/dealership/AI context) and say how confident you are. Do not guess hex values: mark anything inferred as inferred. Do not log in anywhere or submit forms.

Return a concise report (max ~400 words) with URLs for each fact, then a short "design cues to borrow" list of 5-8 bullets.


- `ToolSearch` {"query": "select:WebSearch,WebFetch"}

  - ↳ [image] [image]

- `WebSearch` {"query": "Trackaroo India startup", "mode": "standard"}

- `WebSearch` {"query": "Trackaroo AI engineer intern dealership", "mode": "standard"}

  - ↳ Web search results for query: "Trackaroo India startup"  Links: [{"title":"More from Motoring","url":"https://ftp.motoringworld.in/news/this-19-year-old-is-fixing-india-dealership-chaos-one-tap-at-a-time-brand/"},{"title":"More from Motorin … [2582 more chars]

  - ↳ Web search results for query: "Trackaroo AI engineer intern dealership"  Links: [{"title":"What’s Under the Hood","url":"https://simplify.jobs/p/9ad6ba80-1a96-425c-8a7c-9257ec932e84"},{"title":"AI Engineer Intern (Summer 2025)","url":"https … [3195 more chars]

- `WebFetch` {"url": "https://motoringworld.in/news/this-19-year-old-is-fixing-india-dealership-chaos-one-tap-at-a-time-brand/", "prompt": "Summarize everything about Trackaroo: what it does, founder, product names, features, users, website URL, taglines (quote exactly), any description of the app UI or screensh … [6 more chars]

- `WebSearch` {"query": "\"Trackaroo\" dealership", "mode": "standard"}

  - ↳ Web search results for query: ""Trackaroo" dealership"  Links: [{"title":"tracker.co.uk","url":"https://tracker.co.uk/business-solutions/dealerships/smartdealer"},{"title":"car dealership tracking gps tracking devices for bhph dealers","url … [3096 more chars]

  - ↳ **Trackaroo: summary from the Motoring World article (June 16, 2026, by Kurt Morris)**  **What it does:** Trackaroo is a platform for car dealerships. It aims to connect the systems and communication channels dealerships use day to day, suc … [2104 more chars]

## Claude

Let me try likely domains directly.


- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad && for d in trackaroo.com trackaroo.in trackaroo.ai www.trackaroo.com app.trackaroo.com trackaroo.co trackaroo.io; do echo \"== $d\"; curl -sL -m 15 -o \"$d.html\" -w \"%{http_code} %{url_effective} %{size_download}\\n\" \"https://$d\ … [61 more chars]

  - ↳ Exit code 6 == trackaroo.com 403 https://www.brandbucket.com/names/trackaroo 5012 == trackaroo.in 200 https://www.trackaroo.in/ 36451 == trackaroo.ai 000 https://trackaroo.ai/ 0 == www.trackaroo.com 403 https://www.brandbucket.com/names/tra … [153 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad && mkdir -p site && mv trackaroo.in.html site/ && head -c 6000 site/trackaroo.in.html; echo; grep -oE '(href|src)=\"[^\"]+\"' site/trackaroo.in.html | sort -u | head -60", "description": "Inspect trackaroo.in homepage source"}

  - ↳ <!doctype html> <html lang="en-IN">   <head>     <meta charset="UTF-8" />      <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />     <link rel="icon" type="image/png" href="/webapp.png" />     <link rel="apple-touch-icon" hr … [8140 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && grep -oiE '<meta name=\"theme-color\"[^>]*>' trackaroo.in.html; python3 -I -c \"\nimport re,sys,html\ns=open(sys.argv[1]).read()\ni=s.find('id=\\\"prerender\\\"')\nbody=s[i:]\nbody=re.sub(r'<style.*?</style>','',body,flags=re. … [271 more chars]

  - ↳ id="prerender"> Skip to content Trackaroo Journey Tally SanjAI Contact Login Request Demo Journey Tally SanjAI Contact Login Request Demo From booking to Tally, without re‑typing a rupee. Bookings, stockyard, PDI and delivery for car and tw … [6529 more chars]

## Claude

Now the CSS for colours and fonts.


- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && for f in index-DAX0nzS_.css LandingShell-BJbar-dB.css; do curl -s -m 20 -o \"$f\" \"https://www.trackaroo.in/assets/$f\"; wc -c $f; done; curl -s -o logo-512.png https://www.trackaroo.in/logo-512.png; curl -s -o webapp.png htt … [259 more chars]

  - ↳ 213308 index-DAX0nzS_.css    36012 LandingShell-BJbar-dB.css total 1232 drwxr-xr-x@  8 arnav  wheel     256 Dec  9 03:48 . drwx------@ 15 arnav  wheel     480 Dec  9 03:48 .. -rw-r--r--@  1 arnav  wheel   36012 Dec  9 03:48 LandingShell-BJb … [334 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && echo \"--- Landing vars\"; grep -oE -- '--[a-zA-Z0-9-]+:[^;}]+' LandingShell-BJbar-dB.css | sort -u | head -80; echo \"--- landing font-family\"; grep -oE 'font-family:[^;}]+' LandingShell-BJbar-dB.css | sort | uniq -c | sort  … [218 more chars]

  - ↳ --- Landing vars --color-accent-2: oklch(83% .095 62) --color-accent-deep: oklch(46% .1 168) --color-accent-hi: oklch(82% .11 168) --color-accent-ink: oklch(19% .04 168) --color-accent-soft: oklch(92% .04 168) --color-accent: oklch(76% .12  … [2470 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && echo \"--- app vars\"; grep -oE -- '--(color|brand|primary|accent|background|foreground|font|radius|sidebar|card|muted|border|ring|success|warning|danger|destructive)[a-zA-Z0-9-]*:[^;}]+' index-DAX0nzS_.css | sort | uniq | hea … [445 more chars]

  - ↳ --- app vars --- app font-family    2 font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,Liberation Mono,Courier New,monospace    2 font-family:Inter,system-ui,sans-serif    1 font-family:ui-serif,Georgia,Cambria,Times New Roman, … [473 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && grep -oE '\\.(bg|text|border|from|to|ring)-(primary|brand|[a-z]+-[0-9]{2,3})\\b' index-DAX0nzS_.css | sed 's/^\\.//' | sed -E 's/^(bg|text|border|from|to|ring)-//' | sort | uniq -c | sort -rn | head -30; echo ---; grep -oE '\\ … [276 more chars]

  - ↳ 13 blue-50   12 blue-500   11 gray-50   10 gray-200   10 blue-600    8 slate-50    8 slate-200    8 indigo-50    8 gray-900    8 emerald-500    8 blue-700    8 blue-100    7 emerald-600    7 amber-200    6 indigo-600    6 indigo-500    6 gr … [1512 more chars]

- `Bash` {"command": "mkdir -p /private/tmp/claude-501/s/724383293344/scripts && cat > /private/tmp/claude-501/s/724383293344/scripts/ok.py <<'EOF'\nimport math,sys\ndef oklch2hex(L,C,h):\n    a=C*math.cos(math.radians(h)); b=C*math.sin(math.radians(h))\n    l_=L+0.3963377774*a+0.2158037573*b\n    m_=L-0.105 … [917 more chars]

  - ↳ --color-accent-2 83% .095 62 #f4ba87 --color-accent-deep 46% .1 168 #00694d --color-accent-hi 82% .11 168 #75dbb6 --color-accent-ink 19% .04 168 #001910 --color-accent-soft 92% .04 168 #cceedf --color-accent 76% .12 168 #56c9a2 --color-card … [765 more chars]

- `Read` {"file_path": "/private/tmp/claude-501/s/724383293344/scratchpad/site/logo-512.png"}

  - ↳ [image]

- `Read` {"file_path": "/private/tmp/claude-501/s/724383293344/scratchpad/site/hero.jpg"}

  - ↳ [image]

- `Read` {"file_path": "/private/tmp/claude-501/s/724383293344/scratchpad/site/webapp.png"}

  - ↳ [image]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && python3 -I -c \"\nfrom PIL import Image\nim=Image.open('webapp.png').convert('RGBA'); w,h=im.size; print(w,h)\nfor (x,y) in [(30,120),(200,100),(60,200),(150,200),(112,250),(20,60),(190,60),(112,20)]:\n    if x<w and y<h: prin … [370 more chars]

  - ↳ Traceback (most recent call last):   File "<string>", line 2, in <module>     from PIL import Image ModuleNotFoundError: No module named 'PIL' LandingShell-BJbar-dB.css:body{overflow-x:clip} LandingShell-BJbar-dB.css:body{overflow-y:auto;pa … [375 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && grep -oE '\\.landing[a-zA-Z_-]*\\{[^}]{0,200}\\}' LandingShell-BJbar-dB.css | head -8; echo; grep -oE '[^}]{0,60}var\\(--color-paper\\)[^}]{0,60}' LandingShell-BJbar-dB.css | head -5; echo; grep -oE '[^}]{0,80}var\\(--color-we … [302 more chars]

  - ↳ .tk-root{color-scheme:dark;min-height:100svh;background:var(--color-paper);color:var(--color-ink);font-family:var(--font-body);font-si adius:var(--radius-inner);background:var(--color-ink);color:var(--color-paper) =true]{color:var(--color-i … [1357 more chars]

- `WebFetch` {"url": "https://www.linkedin.com/company/trackaroo/", "prompt": "Give the company tagline, About text (quote exactly), industry, size, HQ, founded, and any recent posts about hiring AI Engineer intern."}

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && curl -sL -m 15 https://www.trackaroo.in/solutions/car-dealers -o sol.html && python3 -I -c \"\nimport re,sys,html\ns=open(sys.argv[1]).read()\nprint(re.findall(r'<title>(.*?)</title>',s))\ni=s.find('id=\\\"prerender\\\"'); b=s … [319 more chars]

  - ↳ - **Tagline:** "All in one Dealership Management System" - **About:** "Trackaroo provides an all in one dealership management software" - **Industry:** Software Development - **Company size:** 2-10 employees (the page also shows "View all 6 … [359 more chars]

  - ↳ ['DMS for Car Dealers in India | Trackaroo'] id="prerender"> Skip to content Trackaroo Journey Tally SanjAI Contact Login Request Demo Journey Tally SanjAI Contact Login Request Demo Trackaroo Solutions For car dealers A dealer management s … [2021 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && grep -oE '<a[^>]*tk-nav-brand.{0,400}' trackaroo.in.html | head -c 600; echo; grep -oE 'class=\"tk-[a-z-]*(day|well|section)[a-z-]*\"' trackaroo.in.html | sort | uniq -c | head; grep -oE '\\.tk-section--[a-z]+\\{[^}]{0,160}' L … [169 more chars]

  - ↳ ugrep: error: error at position 354 bf])*tk-nav-brand(?:[^\n\x80-\xbf][\x80-\xbf]*){0,400}                          exceeds complexity limits___/       4 class="tk-section" .tk-section--page{padding-block:var(--space-2xl) .tk-section--tight … [531 more chars]

- `Bash` {"command": "cd /private/tmp/claude-501/s/724383293344/scratchpad/site && python3 -I -c \"\nimport re,sys\ns=open(sys.argv[1]).read()\ni=s.find('tk-nav-brand'); print(s[i-20:i+500])\nfor c in ['tk-pane','tk-stage','tk-well','day']:\n  print(c, len(re.findall(c,s)))\nprint(sorted(set(re.findall(r'cla … [119 more chars]

  - ↳ ><a href="/" class="tk-nav-brand" aria-label="Trackaroo"><img src="/webapp.png" alt="" width="30" height="36"/><span aria-hidden="true">Trackaroo</span></a><div class="tk-nav-links"><a href="#journey">Journey</a><a href="#tally">Tally</a><a … [1588 more chars]

- `SubagentHandback` {"message": "## Trackaroo brand research\n\n**Is this the right company? Yes, high confidence (about 95%).** Trackaroo's site is https://www.trackaroo.in. It is an Indian dealership management system (DMS) with an AI assistant, which matches your take-home. trackaroo.com is a different thing: it red … [4815 more chars]

  - ↳ {"success":true,"message":"Report delivered to your caller."}
