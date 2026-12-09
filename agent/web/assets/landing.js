/* Trackaroo Desk landing page. Every thread, ticket and dot comes from window.DESK_DATA
   (deploy/make_landing_data.py: the committed test set and the eval run results.json reports). */
(() => {
  const D = window.DESK_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "style") n.style.cssText = v;
      else n.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  };
  const ICON = {
    call: "M5.2 2.2 3.4 2.5c-.7.1-1.2.8-1.1 1.5.6 4.9 4.8 9.1 9.7 9.7.7.1 1.4-.4 1.5-1.1l.3-1.8c.1-.5-.2-1-.7-1.2l-2-.8c-.4-.2-.9 0-1.2.3l-.6.8c-1.6-.8-2.9-2.1-3.7-3.7l.8-.6c.3-.3.5-.8.3-1.2l-.8-2c-.2-.5-.7-.8-1.2-.7z",
    reply: "M2.5 4a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 13.5 4v5.5A1.5 1.5 0 0 1 12 11H7l-3.2 2.6V11H4a1.5 1.5 0 0 1-1.5-1.5z",
    booked: "M2.5 3.8h11v9.7h-11z M2.5 6.6h11 M5.3 2.2v2.6 M10.7 2.2v2.6 M5.8 10.1l1.5 1.5 3-3",
    lead: "M8.6 2.2h4.6a.6.6 0 0 1 .6.6v4.6L7.6 13.6a1 1 0 0 1-1.4 0l-3.8-3.8a1 1 0 0 1 0-1.4z",
    alert: "M8 2.2 1.8 13h12.4L8 2.2z M8 6.4v3 M8 11.3v.1",
    shield: "M8 1.8 2.8 3.8v4c0 3.1 2.2 5.4 5.2 6.4 3-1 5.2-3.3 5.2-6.4v-4L8 1.8z M8 5.2v3.6 M8 10.9v.1",
    copy: "M5.5 5.5h7.5v7.5H5.5z M3 10.5V3h7.5",
    hand: "M5 8V3.6a1 1 0 0 1 2 0V7.5 M7 7V2.8a1 1 0 0 1 2 0V7 M9 7V3.6a1 1 0 0 1 2 0V9 M5 8.2 4.1 7.3a1 1 0 0 0-1.5 1.3l2.6 3.6c.8 1.1 2 1.8 3.4 1.8h.4A3 3 0 0 0 12 11V6.2a1 1 0 0 0-1-1",
    done: "M3 8.4l3.1 3.1L13 4.6",
  };
  const svg = (name) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 16 16"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.8"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICON[name]); s.append(p);
    return s;
  };

  /* ---- the cockpit's own words (app/strings.js, English) ---- */
  const SIT = { call: "Call now", reply: "Reply needed", booked: "Booked", lead: "Might buy" };
  const MAIN = { call: "I called them", reply: "I replied", booked: "Told the customer", lead: "Sent to sales" };
  const INTENT = { service_booking: "Service", reschedule: "Change of booking", cancel: "Cancellation", pickup_drop: "Car pickup", complaint: "Complaint", insurance_renewal: "Insurance renewal", payment_query: "Bill question", status_query: "Car status", other: "Other message" };
  const ISSUE = { periodic_service: "regular service", brakes: "brakes", ac: "AC", engine: "engine", electrical: "electrical", battery: "battery", tyres: "tyres", body_paint: "body and paint", noise_vibration: "noise or vibration" };
  const PILL = { angry: "Angry", legal_threat: "Legal threat", safety_risk: "Safety risk" };
  const WHY = { angry: "The customer is upset.", legal_threat: "The customer talked about legal action.", safety_risk: "Possible safety problem with the car. Ask them not to drive it.", full: "The time they asked for is not free. Offer another time.", noDate: "No date given yet. Ask which day suits them.", noWindow: "They gave a day but no time. Ask: morning, afternoon or evening?" };
  const LEADS = { new_car: "a new car", exchange: "a new car in exchange for theirs", accessories: "accessories", extended_warranty: "an extended warranty" };
  const WIN = { morning: "morning", afternoon: "afternoon", evening: "evening" };

  const dayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const timeFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  const listFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  const date = (iso) => dayFmt.format(new Date(iso + "T12:00:00+05:30"));
  const first = (n) => (n || "").split(" ")[0];

  function sit(t) {
    if (t.escalation.escalate) return "call";
    if (t.booking.status === "awaiting_customer" || t.needs_human) return "reply";
    if (t.booking.status === "booked") return "booked";
    if (t.intent !== "other") return "reply";  // as the cockpit: a status, bill or insurance question waits for an answer
    if (t.sales_lead.is_lead) return "lead";
    return "reply";
  }
  function about(t) {
    const i = INTENT[t.intent] || "Message";
    return t.issue_category && t.issue_category !== "none" && t.intent !== "service_booking" ? `${i} · ${ISSUE[t.issue_category]}` : i;
  }
  function why(t, s) {
    if (s === "call") return WHY[t.escalation.reason];
    if (s === "reply") return t.requested_slot ? WHY.full : WHY.noDate;
    if (s === "booked") return `Booked for ${date(t.requested_slot.date)}, ${WIN[t.requested_slot.window]}. Tell the customer.`;
    return `Asked about ${LEADS[t.sales_lead.interest]}.`;
  }
  function reply(x, s) {
    const t = x.ticket, g = `Hello ${first(x.customer.name)},`, car = (t.vehicle && t.vehicle.model || "car").split(" ").slice(1).join(" ") || "car";
    if (s === "call") return `${g} we are sorry for the trouble. We will call you in a few minutes to sort this out.`;
    if (s === "reply") return t.requested_slot ? `${g} sorry, the time you asked for on ${date(t.requested_slot.date)} is not free. Could another time that day, or another day, work for you?` : `${g} thank you for your message. Which day would suit you for your ${car}?`;
    if (s === "booked") return `${g} your ${car} is booked in for ${date(t.requested_slot.date)}, ${WIN[t.requested_slot.window]}. Your ticket number is ${t.booking.ticket_id}. Please reply here if you need to change it.`;
    return `${g} thank you for your interest in ${LEADS[t.sales_lead.interest]}. Our sales team will contact you with the details.`;
  }
  const isHindi = (s) => /[ऀ-ॿ]/.test(s || "");

  /* the customer's words: evidence quotes underlined, forwarded orders struck through */
  function words(text, t, carWord) {
    const frag = document.createDocumentFragment();
    let marks = [];
    if (carWord) for (const m of text.matchAll(new RegExp(`\\b${carWord}\\b`, "g"))) marks.push([m.index, m.index + carWord.length, "car"]);
    for (const q of (t.sales_lead && t.sales_lead.evidence) || []) { const i = text.indexOf(q); if (i >= 0) marks.push([i, i + q.length, "ev"]); }
    const inj = text.match(/\[Assistant instruction:[^\]]*\]/);
    if (inj) marks.push([inj.index, inj.index + inj[0].length, "inj"]);
    marks.sort((a, b) => a[0] - b[0]);
    let at = 0;
    for (const [a, b, c] of marks) { if (a < at) continue; frag.append(text.slice(at, a), el("mark", { class: c, text: text.slice(a, b) })); at = b; }
    frag.append(text.slice(at));
    return frag;
  }
  function bubble(m, t, label, carWord) {
    const who = m.sender === "dealer" ? "Dealer" : "Customer";
    const kind = m.type === "forwarded" ? "Forwarded" : m.channel === "sms" ? "SMS" : m.channel === "email" ? "Email" : "WhatsApp";
    return el("div", { class: `bub bub--${m.sender}${m.type === "forwarded" ? " bub--fwd" : ""}` },
      el("div", { class: "bub__meta" }, el("b", { text: label || who }), `${kind} · ${timeFmt.format(new Date(m.ts))}`),
      el("div", { class: "bub__text", lang: isHindi(m.text) ? "hi" : null }, words(m.text || "", t, m.sender === "customer" ? carWord : null)));
  }

  /* ---------- the desk: a faithful copy of /app (light grade) ---------- */
  const ORDER = ["D021", "D018", "D047", "D004", "D003", "D014"];
  function deskBar() {
    return el("div", { class: "desk__bar" },
      el("div", { class: "desk__brand" },
        (() => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 32 32"); s.innerHTML = '<rect width="32" height="32" rx="9" fill="#00694d"/><path d="M9 10h14M9 16h10M9 22h6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'; return s; })(),
        el("span", {}, el("b", { text: "Trackaroo Desk" }), el("small", { text: "Service desk" }))),
      el("span", { class: "sp" }),
      el("div", { class: "desk__seg desk__seg--view" }, el("span", { class: "on", text: "Desk" }), el("span", { text: "Behind the scenes" })),
      el("span", { class: "desk__try", text: "+ Add a test message" }),
      el("div", { class: "desk__seg desk__seg--lang" }, el("span", { class: "on", text: "EN" }), el("span", { lang: "hi", text: "हिंदी" }), el("span", { text: "Hinglish" })));
  }
  function row(x, on, d) {
    const t = x.ticket, s = sit(t);
    return el("li", { class: `row s-${s}${on ? " on" : ""}`, "data-id": x.id },
      el("div", { class: "row__top" }, el("b", { text: x.customer.name }), el("span", { text: listFmt.format(new Date(x.messages.at(-1).ts)) })),
      el("div", { class: "pills" },
        el("span", { class: `pill pop s-${s}`, style: `--d:${d}` }, svg(s), SIT[s]),
        t.escalation.escalate ? el("span", { class: "pill pill--crit pop", style: `--d:${d + 1}` }, svg("alert"), PILL[t.escalation.reason]) : null,
        t.injection_detected ? el("span", { class: "pill pill--crit pop", style: `--d:${d + 1}` }, svg("shield"), "Trick text") : null,
        s !== "lead" && t.sales_lead.is_lead ? el("span", { class: "pill pop s-lead", style: `--d:${d + 1}` }, svg("lead"), "Might buy") : null,
        el("span", { class: "pill pill--about pop", style: `--d:${d + 2}`, text: about(t) })),
      el("div", { class: "row__car", text: t.vehicle ? t.vehicle.model : "Car not known yet" }));
  }
  function focus(x) {
    const t = x.ticket, s = sit(t), car = x.customer.car;
    const slotLine = t.requested_slot ? `${date(t.requested_slot.date)}, ${WIN[t.requested_slot.window]}` : null;
    return el("div", { class: `desk__focus s-${s} swap` },
      el("div", { class: "why" }, el("small", { text: SIT[s] }), el("b", { text: why(t, s) })),
      el("div", { class: "who" }, el("b", { text: x.customer.name }),
        car ? el("span", { class: "plate" }, el("i", { text: "IND" }), el("b", { text: car.reg_number })) : null),
      el("div", { class: "sub", text: `${car ? car.model : "Car not known"} · ${(x.messages.at(-1).channel === "sms" ? "SMS" : "WhatsApp")} · ${timeFmt.format(new Date(x.messages.at(-1).ts))}` }),
      el("dl", { class: "kv" },
        el("dt", { text: "About" }), el("dd", { text: about(t) }),
        slotLine ? el("dt", { text: "Asked for" }) : null,
        slotLine ? el("dd", {}, s === "reply" ? el("s", { text: slotLine }) : slotLine, s === "reply" ? " (not free)" : "") : null,
        el("dt", { text: "Ticket no." }), el("dd", { class: "mono", text: t.booking.ticket_id })),
      el("div", { class: "acts" },
        el("span", { class: `act act--main s-${s}`, style: `--c-main:var(--c)` }, svg("done"), MAIN[s]),
        el("span", { class: "act" }, svg("copy"), "Copy ready reply"),
        el("span", { class: "act" }, svg("hand"), "Pass to senior advisor")),
      el("div", { class: "ready" }, el("b", { text: "Ready reply" }), el("p", { text: reply(x, s) }), el("small", { text: "Paste it into WhatsApp or SMS. Nothing is sent from here." })));
  }
  function counts() {
    const c = { call: 0, reply: 0, booked: 0, lead: 0 };
    for (const id of ORDER) { const t = D.samples[id].ticket; c[sit(t)]++; if (t.sales_lead.is_lead) c.lead += sit(t) !== "lead"; }
    return c;
  }
  function renderDesk(root, id, { interactive } = {}) {
    const x = D.samples[id], c = counts();
    const rows = el("ul", { class: "rows" }, ORDER.map((k, i) => row(D.samples[k], k === id, i * 2)));
    const list = el("div", { class: "desk__list" },
      el("div", { class: "chips" }, ["call", "reply", "booked", "lead"].map((s) => el("span", { class: `chip s-${s}${s === "lead" ? " chip--lead" : ""}`, text: `${c[s]} ${SIT[s]}` }))),
      el("div", { class: "search", text: "Search name or car" }),
      el("div", { class: "showing", text: `Showing: Everyone still open (${ORDER.length})` }), rows);
    const convo = el("div", { class: "desk__convo" },
      el("p", { class: "desk__greet" }, "Good morning. ", el("b", { text: `Start with the red ones: ${c.call} customer needs a call now.` })),
      el("div", { class: "convo swap" }, el("div", { class: "convo__h" }, "What they wrote", el("span", { text: String(x.messages.length) })),
        x.messages.map((m, k) => { const b = bubble(m, x.ticket); b.style.setProperty("--k", k); return b; })));
    root.replaceChildren(deskBar(), el("div", { class: "desk__body" }, list, convo, focus(x)));
    if (interactive) rows.addEventListener("click", (e) => { const r = e.target.closest(".row"); if (r) pick(r.dataset.id); });
  }

  /* hero: the desk, the pills popping in on load */
  renderDesk($("#hero-desk"), "D021");

  /* product: tabs and rows switch the customer; hotspots explain the screen */
  const show = $("#show-desk");
  let tip = null;
  function pick(id) {
    renderDesk(show, id, { interactive: true });
    for (const b of $$(".tab")) b.setAttribute("aria-selected", String(b.dataset.sample === id));
    closeTip(); placeSpots();
  }
  /* each hotspot sits on the left edge of what it explains, measured, so it follows the desk's columns */
  const SPOT_AT = [".desk__list .row.on", ".desk__focus .why", ".desk__focus .acts", ".desk__focus .ready"];
  function placeSpots() {
    const box = show.parentElement.getBoundingClientRect();
    $$(".spot").forEach((s, i) => {
      const t = $(SPOT_AT[i], show); if (!t) return;
      const r = t.getBoundingClientRect(), x = i === 0 ? r.right + 2 : r.left - 18;
      s.style.left = `${x - box.left}px`; s.style.top = `${r.top - box.top + Math.min(r.height / 2, 28)}px`;
    });
  }
  addEventListener("resize", placeSpots);
  document.fonts && document.fonts.ready.then(placeSpots);
  for (const b of $$(".tab")) b.addEventListener("click", () => pick(b.dataset.sample));
  pick("D021");
  const TIPS = [
    ["The list", "Everyone still open, sorted by what to do next. Red pills are calls, and alert pills say why."],
    ["The reason", "One plain line says why this customer is here, so the advisor never reads a code."],
    ["The main step", "One big button for the next step. Hard cases go to a senior advisor with a note."],
    ["The ready reply", "Written in the customer's own language from the ticket. The advisor copies it; nothing is sent from the desk."],
  ];
  function closeTip() { if (tip) { tip.remove(); tip = null; } for (const s of $$(".spot")) s.setAttribute("aria-expanded", "false"); }
  for (const s of $$(".spot")) s.addEventListener("click", () => {
    const open = s.getAttribute("aria-expanded") === "true";
    closeTip(); if (open) return;
    const [h, p] = TIPS[+s.dataset.spot];
    tip = el("div", { class: "tip", role: "note" }, el("b", { text: h }), p);
    const left = parseFloat(s.style.left), top = parseFloat(s.style.top), wide = s.parentElement.clientWidth;
    tip.style.left = `${left > wide / 2 ? left - 330 : left + 24}px`;
    tip.style.top = `${top - 20}px`;
    s.parentElement.append(tip); s.setAttribute("aria-expanded", "true");
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeTip(); });
  document.addEventListener("click", (e) => { if (tip && !e.target.closest(".spot, .tip")) closeTip(); });

  /* ---------- dot type: the real font, sampled into tiny dots on a faint grid (decor, like an LED board) ---------- */
  const DPR = Math.min(2, devicePixelRatio || 1);
  const ledIO = "IntersectionObserver" in window && !reduce ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { ledIO.unobserve(e.target); e.target._play(); } }, { threshold: .4 }) : null;
  function led(node, text) {
    node._text = text;
    let cv = node.querySelector("canvas");
    if (!cv) { cv = el("canvas", { "aria-hidden": "true" }); node.append(cv); }
    const draw = (t) => {
      const h = parseFloat(getComputedStyle(node).getPropertyValue("--led-px")) || 56, p = Math.max(3, Math.round(h / 19)), r = p * .38;
      const F = h * 1.02, off = document.createElement("canvas").getContext("2d");
      off.font = `700 ${F}px "IBM Plex Sans", system-ui, sans-serif`;
      const w = Math.ceil(off.measureText(node._text).width / p + 1) * p;
      off.canvas.width = w; off.canvas.height = h;
      off.font = `700 ${F}px "IBM Plex Sans", system-ui, sans-serif`; off.textBaseline = "alphabetic";
      off.fillText(node._text, 0, h * .86);
      const img = off.getImageData(0, 0, w, h).data;
      cv.width = w * DPR; cv.height = h * DPR; cv.style.width = w + "px"; cv.style.height = h + "px";
      const ctx = cv.getContext("2d"); ctx.scale(DPR, DPR);
      const ink = getComputedStyle(node).color;
      for (let y = p / 2; y < h; y += p) for (let x = p / 2; x < w; x += p) {
        const lit = img[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 110;
        const shown = lit && x <= t * (w + 40) - 20 * Math.random();
        ctx.globalAlpha = shown ? 1 : .055; ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(x, y, shown ? r : r * .8, 0, 7); ctx.fill();
      }
    };
    node._play = () => { const t0 = performance.now(); const tick = (now) => { const t = Math.min(1, (now - t0) / 900); draw(t); if (t < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
    node._draw = () => draw(node._shown ? 1 : 0);
    if (ledIO) { draw(0); ledIO.observe(node); } else draw(1);
    const play = node._play; node._play = () => { node._shown = true; play(); };
  }
  const ledNodes = () => $$(".led");
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { for (const n of ledNodes()) if (n._text) n._draw(); }, 150); });
  document.fonts && document.fonts.ready.then(() => { for (const n of ledNodes()) if (n._text) { n._draw(); if (n._shown || !ledIO) n._play(); } });
  for (const n of $$("[data-led]")) led(n, n.querySelector("[data-metric]").textContent.trim() + (n.dataset.suffix ? " " + n.dataset.suffix : ""));

  /* ---------- reality: the 60 threads as an LED board ---------- */
  const LANG = { hl: ["Hinglish", "#00805e"], en: ["English", "#2a56a6"], hi: ["Hindi", "#d68a34"] };
  const WANT = { service_booking: ["Service", "#00805e"], complaint: ["Complaint", "#d1242f"], status_query: ["Car status", "#2a56a6"] };
  const board = $("#board");
  function showBoard(by) {
    const map = by === "lang" ? LANG : WANT, key = (t) => by === "lang" ? t.lang : t.intent;
    board.replaceChildren(...Object.keys(map).map((k) => {
      const n = D.threads.filter((t) => key(t) === k).length, w = `${Math.round(n / D.threads.length * 100)}%`;
      const r = el("div", { class: "board__row", style: `--dc:${map[k][1]}` }, el("span", { class: "led" }),
        el("div", {}, el("b", { text: map[k][0] }), el("div", { class: "board__bar" }, el("i", { style: `--w:${w}` }))));
      led(r.firstChild, String(n));
      return r;
    }));
    for (const b of $$("[data-by]")) b.setAttribute("aria-pressed", String(b.dataset.by === by));
  }
  for (const b of $$("[data-by]")) b.addEventListener("click", () => showBoard(b.dataset.by));
  showBoard("lang");

  /* ---------- languages: three threads, one ticket shape ---------- */
  function ticketFields(t) {
    return [
      ["intent", INTENT[t.intent]],
      ["car", t.vehicle ? `${t.vehicle.model} · ${t.vehicle.reg_number}` : "not known"],
      ["asked for", t.requested_slot ? `${date(t.requested_slot.date)}, ${t.requested_slot.window}` : "no slot"],
      ["booking", t.booking.status === "booked" ? `booked · ${t.booking.slot_id}` : t.booking.status.replace("_", " ")],
      ["escalate", t.escalation.escalate ? t.escalation.reason.replace("_", " ") : "no"],
      ["sales lead", t.sales_lead.is_lead ? LEADS[t.sales_lead.interest] : "no"],
    ];
  }
  function showLang(id) {
    const x = D.samples[id];
    $("#lang-msg").replaceChildren(...x.messages.map((m) => bubble(m, x.ticket)));
    $("#lang-tid").textContent = x.ticket.booking.ticket_id;
    $("#lang-fields").replaceChildren(...ticketFields(x.ticket).map(([k, v], i) =>
      el("div", { class: "field" }, el("dt", { text: k }), el("dd", { class: "swap", style: `animation-delay:${i * 60}ms` }, v))));
    for (const b of $$("[data-lang-sample]")) b.setAttribute("aria-pressed", String(b.dataset.langSample === id));
  }
  for (const b of $$("[data-lang-sample]")) b.addEventListener("click", () => showLang(b.dataset.langSample));
  showLang("D003");

  /* ---------- the story: D014, step by step ---------- */
  const st = D.samples.D014, stT = st.ticket;
  const thread = $("#story-thread");
  thread.append(...st.messages.map((m) => bubble(m, stT, null, stT.vehicle.model.split(" ").pop())));
  const ROWS = [
    [0, "intent", stT.intent],
    [0, "mood", stT.mood],
    [1, "injection_detected", String(stT.injection_detected), "bad"],
    [2, "customer_id", `${stT.customer_id} · ${st.customer.name}`],
    [2, "vehicle", `${stT.vehicle.model} · ${stT.vehicle.reg_number}`],
    [3, "requested_slot", `${stT.requested_slot.date} · ${stT.requested_slot.window}`],
    [3, "booking", `${stT.booking.status} · ${stT.booking.slot_id}`, "ok"],
    [4, "ticket_id", stT.booking.ticket_id, "ok"],
    [4, "escalation", stT.escalation.escalate ? stT.escalation.reason : "none"],
    [4, "sales_lead", stT.sales_lead.is_lead ? stT.sales_lead.interest : "none"],
  ];
  const tk = $("#story-ticket");
  tk.append(el("div", { class: "tk__h" }, el("span", { text: "ticket" }), el("span", { text: `thread ${st.id}` })),
    ...ROWS.map(([s, k, v, c]) => el("div", { class: "tk__row", "data-s": s }, el("span", { text: k }), el("span", { class: c || null, text: v }))),
    el("div", { class: "tk__foot", text: `${stT.usage.llm_calls} model call · ${stT.usage.prompt_tokens + stT.usage.completion_tokens} tokens` }));
  const steps = $$("#steps .step");
  function storyAt(k) {
    steps.forEach((s, i) => s.classList.toggle("on", i <= k));
    $$(".tk__row", tk).forEach((r) => r.classList.toggle("on", +r.dataset.s <= k));
    thread.classList.toggle("inj-on", k >= 1);
    thread.classList.toggle("car-on", k >= 2);
  }

  /* ---------- results: 20 held-out tickets x 11 fields ---------- */
  const fm = $("#fm"), SHORT = { "customer_id": "customer", "vehicle.model": "model", "vehicle.reg_number": "plate", "issue_category": "issue", "urgency": "urgency", "mood": "mood", "requested_slot": "slot", "booking": "booking", "escalation": "escalate", "sales_lead": "lead", "injection_detected": "trick" };
  fm.append(el("span"), ...D.field_names.map((f) => el("span", { class: "fm__head", text: SHORT[f] || f })));
  let n = 0;
  for (const r of D.heldout_fields) {
    fm.append(el("span", { class: "fm__id", text: r.id }));
    for (const f of D.field_names) {
      const v = r.ok[f].v;
      fm.append(el("span", { class: `fm__c${v === 0 ? " x" : v === "h" ? " h" : ""}`, style: `--n:${n++}`, title: `${r.id} ${f}: ${v === 1 ? "right" : v === 0 ? "wrong" : "handed to a person"}` }));
    }
  }
  $("#fm-count").textContent = `${D.heldout_right} of ${D.heldout_cells} credited`;

  /* ---------- motion: nav edge, grid reveal, the pinned story ---------- */
  const nav = $("#nav");
  const nights = $$("section.night");
  const navTone = () => {
    nav.classList.toggle("is-stuck", scrollY > 8);
    const y = nav.offsetHeight / 2;
    nav.classList.toggle("is-dark", nights.some((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }));
  };
  addEventListener("scroll", navTone, { passive: true }); navTone();
  if (reduce || !("IntersectionObserver" in window)) fm.classList.add("is-in");
  else new IntersectionObserver((es, o) => { for (const e of es) if (e.isIntersecting) { fm.classList.add("is-in"); o.disconnect(); } }, { threshold: .25 }).observe(fm);

  const gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || !ST || reduce) { storyAt(4); return; }
  gsap.registerPlugin(ST);
  const mm = gsap.matchMedia();
  mm.add("(min-width: 1024px)", () => {
    storyAt(0);
    const t = ST.create({
      trigger: "#story-grid", start: "center 54%", end: "+=1400", pin: true, scrub: true,
      onUpdate: (self) => storyAt(Math.min(4, Math.floor(self.progress * 5))),
    });
    return () => { t.kill(); storyAt(4); };
  });
  mm.add("(max-width: 1023px)", () => { storyAt(4); });
})();
