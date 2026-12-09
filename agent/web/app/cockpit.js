/* Trackaroo Desk cockpit. Plain JS, no build step.
   Security: thread text is untrusted. It only ever reaches the page through textContent / DOM
   nodes (never innerHTML), so a message cannot inject markup or script into the advisor's screen. */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
    return n;
  };
  const put = (node, ...kids) => node.replaceChildren(...kids.flat().filter(k => k != null && k !== false));
  const svg = (paths, size = 14) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("width", size); s.setAttribute("height", size); s.setAttribute("viewBox", "0 0 16 16");
    s.setAttribute("aria-hidden", "true"); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.6"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
    for (const d of paths) { const p = document.createElementNS(s.namespaceURI, "path"); p.setAttribute("d", d); s.append(p); }
    return s;
  };
  const ICON = {
    alert: ["M8 2 1.5 13.5h13L8 2z", "M8 6.5v3", "M8 11.6v.1"],
    shield: ["M8 1.8 2.8 3.8v4c0 3.1 2.2 5.4 5.2 6.4 3-1 5.2-3.3 5.2-6.4v-4L8 1.8z", "M5.6 8.2l1.7 1.7 3.2-3.4"],
    user: ["M8 8a2.8 2.8 0 1 0 0-5.6A2.8 2.8 0 0 0 8 8z", "M2.5 14c.6-2.6 2.8-4 5.5-4s4.9 1.4 5.5 4"],
    car: ["M2.5 10.5h11v-2l-1.6-3.6H4.1L2.5 8.5v2z", "M4 10.5v1.6M12 10.5v1.6", "M4.6 8.2h.1M11.3 8.2h.1"],
    cal: ["M2.5 3.8h11v9.7h-11z", "M2.5 6.6h11", "M5.3 2.2v2.6M10.7 2.2v2.6"],
    hand: ["M5 8V3.6a1 1 0 0 1 2 0V7.5", "M7 7V2.8a1 1 0 0 1 2 0V7", "M9 7V3.6a1 1 0 0 1 2 0V9", "M5 8.2 4.1 7.3a1 1 0 0 0-1.5 1.3l2.6 3.6c.8 1.1 2 1.8 3.4 1.8h.4A3 3 0 0 0 12 11V6.2a1 1 0 0 0-1-1"],
    spark: ["M8 2v3M8 11v3M2 8h3M11 8h3M3.8 3.8l2 2M10.2 10.2l2 2M3.8 12.2l2-2M10.2 5.8l2-2"],
    quote: ["M3 9.5h3.2V13H3V9.5zm0 0C3 6.5 4 4.5 6.2 3.5", "M9.8 9.5H13V13H9.8V9.5zm0 0c0-3 1-5 3.2-6"],
    note: ["M3 2.5h7.5L13 5v8.5H3z", "M5.5 7h5M5.5 9.5h5M5.5 12h3"],
    sun: ["M8 10.8A2.8 2.8 0 1 0 8 5.2a2.8 2.8 0 0 0 0 5.6z", "M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9"],
    moon: ["M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8z"],
    back: ["M10 3 5 8l5 5"],
    bolt: ["M9 1.8 3.5 9h4l-.8 5.2L12.5 7h-4L9 1.8z"],
  };

  const INTENT = { service_booking: "Service booking", reschedule: "Reschedule", pickup_drop: "Pickup & drop",
    status_query: "Status query", complaint: "Complaint", payment_query: "Payment query",
    insurance_renewal: "Insurance renewal", cancel: "Cancel", other: "Other" };
  const ISSUE = { periodic_service: "Periodic service", brakes: "Brakes", ac: "AC", battery: "Battery",
    engine: "Engine", electrical: "Electrical", tyres: "Tyres", body_paint: "Body & paint", clutch_transmission: "Clutch / gearbox",
    suspension: "Suspension", none: "None", other: "Other" };
  const ESC = { legal_threat: "Legal threat", safety_risk: "Safety risk", angry: "Angry customer", none: "None" };
  const WINDOW = { morning: "morning", afternoon: "afternoon", evening: "evening" };
  const nice = (v, map) => (map && map[v]) || (v == null ? "—" : String(v).replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase()));

  const TABS = [
    { id: "needs", label: "Needs you", hot: true, test: r => !r.handover && (r.escalation !== "none" || r.needs_human || r.injection || r.booking === "awaiting_customer" || r.degraded) },
    { id: "all", label: "All", test: () => true },
    { id: "esc", label: "Escalated", test: r => r.escalation && r.escalation !== "none" },
    { id: "book", label: "Bookings", test: r => r.booking === "booked" || r.booking === "awaiting_customer" },
    { id: "lead", label: "Leads", test: r => r.lead && r.lead !== "none" },
    { id: "hand", label: "Handed over", test: r => !!r.handover },
  ];
  const S = { items: [], tab: "needs", q: "", sel: null, detail: null, metrics: null, composing: false, pending: [] };  // pending: threads being filed right now
  const api = async (path, opts) => {
    const r = await fetch(path, opts);
    let body = null; try { body = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, body, headers: r.headers };
  };

  /* ---------- time ---------- */
  const fmtMsgTime = ts => {
    if (!ts) return "";
    const d = new Date(ts); if (isNaN(d)) return ts;
    return d.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  };
  const ago = s => {
    const d = Date.now() / 1000 - s;
    if (d < 60) return "just now"; if (d < 3600) return `${Math.floor(d / 60)} min ago`;
    if (d < 86400) return `${Math.floor(d / 3600)} h ago`; return `${Math.floor(d / 86400)} d ago`;
  };
  const fmtDate = iso => {
    if (!iso) return null; const d = new Date(iso + "T00:00:00+05:30");
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  };
  const sec = ms => ms == null ? "—" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;

  /* ---------- theme ---------- */
  const gradeBtn = $("#grade");
  const paintGrade = () => {
    const g = document.documentElement.dataset.grade;
    gradeBtn.replaceChildren(svg(g === "dark" ? ICON.sun : ICON.moon, 16));
    gradeBtn.setAttribute("aria-label", g === "dark" ? "Switch to light mode" : "Switch to dark mode");
    $('meta[name="theme-color"]').setAttribute("content", g === "dark" ? "#0e1017" : "#f3efea");
    if (S.metrics) renderMeter();
  };
  const toggleGrade = () => {
    const g = document.documentElement.dataset.grade === "dark" ? "light" : "dark";
    document.documentElement.dataset.grade = g;
    try { localStorage.setItem("desk-theme", g); } catch (e) {}
    paintGrade();
  };
  gradeBtn.addEventListener("click", toggleGrade);

  /* ---------- queue ---------- */
  const matches = r => {
    if (!S.q) return true;
    const hay = [r.customer, r.thread_id, r.snippet, r.vehicle, r.intent, r.escalation].join(" ").toLowerCase();
    return S.q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
  };
  const visible = () => S.items.filter(TABS.find(t => t.id === S.tab).test).filter(matches);

  function renderTabs() {
    const tabs = $("#tabs");
    tabs.replaceChildren(...TABS.map((t, i) => el("button", {
      class: "tab" + (t.hot ? " tab--hot" : ""), role: "tab", "aria-selected": String(S.tab === t.id), id: "tab-" + t.id,
      title: `${t.label} (${i + 1})`, onclick: () => setTab(t.id),
    }, t.label, el("span", { class: "n", text: S.items.filter(t.test).filter(matches).length }))));
  }
  function setTab(id) { S.tab = id; renderTabs(); renderList(); }

  function chipsFor(r) {
    const c = [];
    if (r.escalation && r.escalation !== "none") c.push(el("span", { class: "chip chip--crit" }, svg(ICON.alert, 12), nice(r.escalation, ESC)));
    if (r.injection) c.push(el("span", { class: "chip chip--crit" }, svg(ICON.shield, 12), "Injection"));
    if (r.booking === "booked") c.push(el("span", { class: "chip chip--ok" }, svg(ICON.cal, 12), "Booked"));
    if (r.booking === "awaiting_customer") c.push(el("span", { class: "chip chip--warn" }, svg(ICON.cal, 12), "Awaiting customer"));
    if (r.needs_human) c.push(el("span", { class: "chip chip--warn" }, "Needs advisor"));
    if (r.lead && r.lead !== "none") c.push(el("span", { class: "chip chip--lead" }, svg(ICON.spark, 12), "Lead"));
    if (r.degraded) c.push(el("span", { class: "chip chip--warn" }, "Rules only"));
    if (r.handover) c.push(el("span", { class: "chip chip--info" }, svg(ICON.hand, 12), "Handed over"));
    return c;
  }

  function pendingRow(p) {
    const failed = !!p.error;
    return el("li", { class: "row row--pending" + (failed ? " row--failed" : ""), "aria-live": "polite" },
      el("div", { class: "who" }, p.name || "New thread"),
      el("div", { class: "when", text: failed ? "failed" : `${Math.round((Date.now() - p.t0) / 1000)} s` }),
      el("div", { class: "what" }, failed
        ? el("span", { class: "chip chip--crit", text: p.error })
        : [el("span", { class: "spin", "aria-hidden": "true" }), el("span", { text: "Reading the thread and filing the ticket…" })]),
      el("div", { class: "snip", text: p.snippet }),
      failed ? el("div", { class: "what" }, el("button", { class: "btn", type: "button", onclick: () => { S.pending = S.pending.filter(x => x !== p); renderList(); } }, "Dismiss")) : null);
  }

  function renderList() {
    const list = $("#list"), rows = visible();
    if (!rows.length && !S.pending.length) {
      const t = TABS.find(t => t.id === S.tab);
      list.replaceChildren(el("li", { class: "empty" },
        el("b", { text: S.q ? "No ticket matches that search" : t.id === "needs" ? "Nothing needs you right now" : `No ${t.label.toLowerCase()} tickets` }),
        S.q ? "Clear the search to see the queue." : t.id === "needs" ? "Escalations, injections, unclear requests and tickets awaiting the customer land here." : "Run a thread to add one."));
      return;
    }
    list.replaceChildren(...S.pending.map(pendingRow), ...rows.map(r => el("li", {
      class: "row", role: "option", id: "row-" + r.trace_id, "aria-selected": String(S.sel === r.trace_id),
      onclick: () => select(r.trace_id, true),
    },
      el("div", { class: "who" }, r.customer || "Unknown customer"),
      el("div", { class: "when", text: r.source === "replay" ? "replay" : ago(r.ts) }),
      el("div", { class: "what" },
        el("span", { class: "dot u-" + (r.urgency || "low"), title: `Urgency ${r.urgency}` }),
        el("span", { text: `${nice(r.urgency)} · ${nice(r.intent, INTENT)}` }), ...chipsFor(r)),
      el("div", { class: "snip", text: r.snippet }))));
    $("#row-" + S.sel)?.scrollIntoView({ block: "nearest" });
  }

  /* ---------- meter (dataviz: one measure, bars per thread, colour = who served it) ---------- */
  function renderMeter() {
    const m = S.metrics, box = $("#meter");
    if (!m || !m.n) { box.replaceChildren(el("span", { class: "chip chip--quiet", text: "No threads yet" })); return; }
    const series = m.series.slice(-60), W = 150, H = 30, gap = 2;
    const bw = Math.min(6, Math.max(1.5, (W - gap * (series.length - 1)) / series.length));
    const x0 = W - series.length * (bw + gap) + gap;  // few threads: bars sit at the right, newest last
    const max = Math.max(...series.map(s => s.latency_ms || 0), 1);
    const css = getComputedStyle(document.documentElement);
    const col = s => s.degraded ? "url(#hatch)" : css.getPropertyValue(s.llm_calls ? "--series-1" : "--series-2");
    const NS = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(NS, "svg");
    g.setAttribute("width", W); g.setAttribute("height", H); g.setAttribute("role", "img");
    g.setAttribute("aria-label", `Latency of the last ${series.length} threads, p95 ${sec(m.latency_p95_ms)}`);
    g.innerHTML = `<defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="${css.getPropertyValue("--warn-soft")}"/><line x1="0" y1="0" x2="0" y2="4" stroke="${css.getPropertyValue("--warn")}" stroke-width="2"/></pattern></defs>`;
    const rowsByTs = {};
    series.forEach((s, i) => {
      const h = Math.max(2, (s.latency_ms || 0) / max * (H - 2));
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("class", "bar"); r.setAttribute("x", (x0 + i * (bw + gap)).toFixed(1)); r.setAttribute("y", (H - h).toFixed(1));
      r.setAttribute("width", bw.toFixed(1)); r.setAttribute("height", h.toFixed(1)); r.setAttribute("rx", Math.min(2, bw / 2));
      r.setAttribute("fill", s.degraded ? "url(#hatch)" : (s.served_by_groq ? css.getPropertyValue("--series-2") : css.getPropertyValue("--series-1")));
      r.addEventListener("mousemove", e => tip(e, [`${sec(s.latency_ms)}`, s.degraded ? "Rules fallback (LLM unavailable)" : `Served by ${s.served_by || "LLM"}`, `${s.llm_calls ?? 0} LLM call · ${(s.tokens || 0).toLocaleString("en-IN")} tokens`]));
      r.addEventListener("mouseleave", () => tip());
      g.append(r);
      rowsByTs[i] = s;
    });
    const served = m.served_by || {};
    const groq = Object.entries(served).filter(([k]) => /gpt|groq/i.test(k)).reduce((a, [, v]) => a + v, 0);
    const rules = m.degraded || 0;
    const lite = Math.max(0, m.n - groq - rules);
    put(box,
      g,
      el("div", { class: "legend" },
        el("span", {}, el("i", { class: "swatch", style: "background:var(--series-1)" }), `Flash-Lite ${lite}`),
        groq ? el("span", {}, el("i", { class: "swatch", style: "background:var(--series-2)" }), `Groq ${groq}`) : null,
        rules ? el("span", {}, el("i", { class: "swatch", style: "background:var(--warn)" }), `Rules ${rules}`) : null),
      el("dl", {},
        el("div", {}, el("dt", { text: "p50" }), el("dd", { text: sec(m.latency_p50_ms) })),
        el("div", {}, el("dt", { text: "p95" }), el("dd", { text: sec(m.latency_p95_ms) })),
        el("div", {}, el("dt", { class: "opt", text: "LLM calls" }), el("dd", { class: "opt", text: (m.avg_llm_calls ?? 0).toFixed(2) })),
        el("div", {}, el("dt", { class: "opt", text: "Tokens" }), el("dd", { class: "opt", text: Math.round(m.avg_tokens || 0).toLocaleString("en-IN") }))),
      m.source === "replay" ? el("span", { class: "chip chip--quiet", title: "No live threads yet: showing the seeded eval run", text: "replay" }) : null,
      Object.keys(m.breaker_open || {}).length ? el("span", { class: "chip chip--warn", text: "Quota breaker open" }) : null,
    );
  }
  const tipEl = $("#tip");
  function tip(e, lines) {
    if (!e) { tipEl.hidden = true; return; }
    tipEl.replaceChildren(...lines.map((l, i) => el("div", { style: i ? "color:var(--muted)" : "font-weight:600", text: l })));
    tipEl.hidden = false;
    tipEl.style.left = Math.min(e.clientX + 12, innerWidth - 270) + "px"; tipEl.style.top = e.clientY + 16 + "px";
  }

  /* ---------- highlights: the exact words behind each flag ---------- */
  const PRIORITY = { injection: 0, escalation: 1, lead: 2, slot: 3, vehicle: 4 };
  const KEY_TEXT = { injection: "Injected instruction, ignored", escalation: "Escalation words", lead: "Sales lead", slot: "Requested slot", vehicle: "Vehicle named" };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function needles(d) {
    const out = [], ev = d.evidence || {}, ex = d.extraction || {};
    const add = (kind, text, loose) => { if (text && String(text).trim().length >= 2) out.push({ kind, text: String(text).trim(), loose }); };
    add("injection", ev.injection); add("escalation", ev.escalation);
    (ev.lead || []).forEach(q => add("lead", q));
    if (ex.slot) add("slot", ex.slot.phrase);
    (ex.models_mentioned || []).forEach(m => add("vehicle", m));
    (ex.regs_mentioned || []).forEach(r => add("vehicle", r, true));
    return out;
  }
  function findRanges(text, ns) {
    const hits = [];
    for (const n of ns) {
      let re;
      if (n.loose) re = new RegExp(n.text.split("").map(esc).join("[\\s.-]*"), "i");  // plates written with spaces
      else re = new RegExp(esc(n.text).replace(/\s+/g, "\\s+"), "i");
      const m = re.exec(text);
      if (m) hits.push({ start: m.index, end: m.index + m[0].length, kind: n.kind });
    }
    hits.sort((a, b) => a.start - b.start || PRIORITY[a.kind] - PRIORITY[b.kind]);
    const kept = [];
    for (const h of hits) if (!kept.length || h.start >= kept[kept.length - 1].end) kept.push(h);
    return kept;
  }
  function highlighted(text, ns, seen) {
    const frag = document.createDocumentFragment(); let at = 0;
    for (const h of findRanges(text, ns)) {
      frag.append(text.slice(at, h.start));
      const first = !seen.has(h.kind); seen.add(h.kind);
      // colour + underline only (the key above the thread names them); the label stays for screen readers
      frag.append(el("mark", { class: "hl hl--" + h.kind, "data-kind": h.kind, id: first ? "hl-" + h.kind : null, title: KEY_TEXT[h.kind] },
        text.slice(h.start, h.end), el("span", { class: "sr", text: ` (${KEY_TEXT[h.kind]})` })));
      at = h.end;
    }
    frag.append(text.slice(at));
    return frag;
  }
  function showWords(kind) {
    const m = document.getElementById("hl-" + kind);
    if (!m) return false;
    m.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    m.classList.remove("flash"); void m.offsetWidth; m.classList.add("flash");
    return true;
  }

  /* ---------- detail ---------- */
  async function select(id, focusDetail) {
    if (!id) return;
    S.sel = id; S.composing = false;
    history.replaceState(null, "", "#/t/" + id);
    document.querySelectorAll(".row[aria-selected='true']").forEach(r => r.setAttribute("aria-selected", "false"));
    $("#row-" + id)?.setAttribute("aria-selected", "true");
    $("#row-" + id)?.scrollIntoView({ block: "nearest" });
    if (focusDetail) $("#work").dataset.view = "detail";
    $("#convo").replaceChildren(el("div", { class: "msgs" }, ...[1, 2, 3].map(() => el("div", { class: "skeleton", style: "width:70%;height:54px" }))));
    const r = await api("/api/trace/" + encodeURIComponent(id));
    if (S.sel !== id) return;
    if (!r.ok) { $("#convo").replaceChildren(el("div", { class: "empty" }, el("b", { text: "This ticket is no longer stored" }), "The store keeps the latest 5,000 threads.")); $("#card").replaceChildren(); return; }
    S.detail = r.body;
    renderConvo(); renderCard();
  }

  function renderConvo() {
    const d = S.detail, th = d.thread || {}, msgs = th.messages || [], ns = needles(d), seen = new Set();
    const channels = [...new Set(msgs.map(m => m.channel).filter(Boolean))].join(", ");
    const head = el("div", { class: "convo-head" },
      el("button", { class: "btn btn--icon back", type: "button", "aria-label": "Back to the queue", onclick: () => { $("#work").dataset.view = "list"; } }, svg(ICON.back, 16)),
      el("div", {}, el("h1", { text: (d.customer && d.customer.name) || "Unknown customer" }),
        el("div", { class: "meta" }, `${th.thread_id || d.thread_id} · ${channels || "—"} · ${msgs.length} message${msgs.length === 1 ? "" : "s"}${th.dealership ? " · " + th.dealership : ""}`)));
    const list = el("div", { class: "msgs" }, ...msgs.map(m => {
      const who = m.sender === "dealer" ? "dealer" : "customer";
      return el("div", { class: `msg msg--${who}` + (m.type === "forwarded" ? " msg--forwarded" : "") },
        el("div", { class: "by" }, el("b", { text: who === "dealer" ? "Dealer" : "Customer" }), el("span", { text: `${m.channel || ""} · ${fmtMsgTime(m.ts)}` }),
          m.type === "forwarded" ? el("span", { class: "chip chip--quiet", text: "Forwarded" }) : null,
          m.type && m.type !== "text" && m.type !== "forwarded" ? el("span", { class: "chip chip--quiet", text: nice(m.type) }) : null),
        el("div", { class: "bubble" }, highlighted(m.text || "", ns, seen)));
    }));
    const kinds = [...seen].sort((a, b) => PRIORITY[a] - PRIORITY[b]);
    const keyColors = { injection: "var(--crit)", escalation: "var(--crit)", lead: "var(--lead)", slot: "var(--accent)", vehicle: "var(--info)" };
    const key = kinds.length ? el("div", { class: "key", "aria-label": "Highlight key" }, ...kinds.map(k => el("span", {}, el("i", { style: `background:${keyColors[k]}` }), KEY_TEXT[k]))) : null;
    put($("#convo"), head, key, list);
    $("#convo").scrollTop = 0;
  }

  function decision(d, t) {
    const e = t.escalation || {}, b = t.booking || {}, rs = t.requested_slot;
    if (d.degraded && !e.escalate) return { cls: "warn", kind: "Filed by the rules fallback", h: nice(t.intent, INTENT), p: "The LLM was unavailable, so a conservative rules reader filed this ticket. Check it before replying." };
    if (e.escalate) return { cls: "crit", kind: "Escalate to a senior advisor", h: nice(e.reason, ESC), p: `Urgency ${t.urgency}. ${nice(t.intent, INTENT)}${b.ticket_id ? " · ticket " + b.ticket_id : ""}` };
    if (b.status === "booked") return { cls: "ok", kind: "Slot booked", h: `${fmtDate(rs && rs.date)} · ${WINDOW[rs && rs.window] || ""}`, p: `Slot ${b.slot_id} · ticket ${b.ticket_id}. Confirm with the customer.` };
    if (b.status === "awaiting_customer") {
      const rej = d.ticket && d.ticket.slot_rejected;
      const why = rej ? `The slot they asked for is not free (${rej}).` : rs && rs.date && !rs.window ? "They named a day but no time window." : "The request needs a date or time from the customer.";
      return { cls: "warn", kind: "Awaiting the customer", h: rs && rs.date ? `${fmtDate(rs.date)}${rs.window ? " · " + rs.window : ""}?` : "Ask for a slot", p: why + " Nothing was booked." };
    }
    if (t.needs_human) return { cls: "warn", kind: "Needs an advisor", h: nice(t.intent, INTENT), p: d.needs_human_reason || "The agent could not decide this one safely." };
    return { cls: "", kind: "Filed", h: nice(t.intent, INTENT), p: `No booking needed${b.ticket_id ? " · ticket " + b.ticket_id : ""}.` };
  }

  function renderCard() {
    const d = S.detail, t = d.ticket_out || {}, v = t.vehicle || {}, ex = d.extraction || {}, ev = d.evidence || {};
    const dc = decision(d, t);
    const has = k => !!document.getElementById("hl-" + k);
    const field = (k, val, kind, cls) => {
      const kids = [el("span", { class: "k" }, k, kind && has(kind) ? el("span", { class: "why-link", text: "words" }) : null), el("span", { class: "v" + (cls ? " " + cls : ""), text: val })];
      return kind && has(kind)
        ? el("button", { class: "field", type: "button", title: "Show the words behind this", onclick: () => showWords(kind) }, ...kids)
        : el("div", { class: "field" }, ...kids);
    };
    const rs = t.requested_slot;
    const fields = el("div", { class: "fields" },
      field("Intent", nice(t.intent, INTENT)),
      field("Issue", nice(t.issue_category, ISSUE)),
      field("Urgency", nice(t.urgency)),
      field("Mood", nice(t.mood), t.escalation && t.escalation.escalate ? "escalation" : null),
      field("Requested slot", rs ? `${fmtDate(rs.date) || "—"}${rs.window ? " · " + rs.window : ""}` : "None", "slot"),
      field("Escalation", nice((t.escalation || {}).reason, ESC), "escalation"),
      field("Sales lead", t.sales_lead && t.sales_lead.is_lead ? nice(t.sales_lead.interest) : "None", "lead"),
      field("Injection", t.injection_detected ? "Flagged, ignored" : "None", "injection"));

    const why = [];
    const W = (icon, ...kids) => why.push(el("li", {}, svg(icon, 14), el("span", {}, ...kids)));
    if (d.customer) W(ICON.user, d.customer.customer_id ? `Customer ${d.customer.customer_id} found by ${d.customer.how}.` : `No customer matched (${d.customer.how || "no phone or plate"}).`);
    if (d.vehicle_reason) W(ICON.car, `Vehicle: ${d.vehicle_reason}.`);
    if (ev.escalation) W(ICON.quote, "Escalated on ", el("q", { text: ev.escalation }));
    else if ((t.escalation || {}).escalate) W(ICON.alert, `Escalated as ${nice(t.escalation.reason, ESC).toLowerCase()}: the reader's judgement of the whole thread, with no single sentence to quote.`);
    if (ev.injection) W(ICON.shield, "Instruction in the thread, not obeyed: ", el("q", { text: ev.injection }));
    (ev.lead || []).forEach(q => W(ICON.spark, "Lead: ", el("q", { text: q })));
    if (ex.slot && ex.slot.phrase) W(ICON.cal, "Slot asked as ", el("q", { text: ex.slot.phrase }), ex.slot.injected ? " (only inside the injected message, so not booked)" : "");
    if (d.ticket && d.ticket.slot_rejected) W(ICON.cal, `Booking refused by the slot system: ${d.ticket.slot_rejected}. Filed without a slot.`);
    if (d.needs_human_reason) W(ICON.hand, `Needs an advisor: ${d.needs_human_reason}.`);
    (d.reader_notes || []).forEach(n => W(ICON.note, n));

    const tr = [];
    const step = (cls, name, sub, ms) => tr.push(el("li", {}, el("span", { class: "pip" + (cls ? " pip--" + cls : "") }), el("span", {}, name, sub ? el("span", { class: "sub", text: sub }) : null), el("span", { class: "ms", text: ms == null ? "" : sec(ms) })));
    const llm = (d.llm_log || []);
    llm.forEach(e => {
      if (e.error) step("warn", `LLM ${e.llm || ""}`, `${e.kind || "error"}: moved to the next model`, e.ms);
      else if (e.served_by || e.cached) step("", `Read by ${e.served_by || e.llm}`, `${((e.usage || {}).prompt_tokens || 0) + ((e.usage || {}).completion_tokens || 0)} tokens${e.cached ? " · cached" : ""}`, e.ms);
    });
    if (!llm.length) step("warn", "Read by the rules fallback", "No LLM call", null);
    (d.tool_calls || []).forEach(c => {
      const sub = [c.attempts > 1 ? `${c.attempts} attempts` : null, (c.errors || []).length ? `${c.errors.join(", ")}, retried` : null].filter(Boolean).join(" · ");
      const idem = c.name === "create_ticket" && d.ticket && d.ticket.response && d.ticket.response.idempotent_replay;
      step(c.status === 200 ? ((c.errors || []).length ? "warn" : "") : "crit", c.name.replace(/_/g, " "), [sub, idem ? "server already had it: same key, no duplicate" : null].filter(Boolean).join(" · ") || null, c.ms);
    });
    step("", "Total", `${(t.usage || {}).llm_calls ?? 0} LLM call · ticket ${(t.booking || {}).ticket_id || "—"}`, d.latency_ms);

    const ho = d.handover;
    const hand = el("section", { class: "handover", "aria-label": "Handover" },
      ho ? el("div", { class: "done" }, svg(ICON.hand, 16), `Handed over ${ago(ho.at)}`) : el("h3", { class: "sec", text: "Hand over to an advisor" }),
      ho && ho.note ? el("div", { text: ho.note }) : null,
      ho ? null : el("textarea", { id: "ho-note", rows: 2, placeholder: "Note for the advisor (optional)", "aria-label": "Note for the advisor", maxlength: 500 }),
      el("div", {}, el("button", { class: ho ? "btn" : "btn btn--primary", type: "button", onclick: toggleHandover }, ho ? "Undo handover" : "Hand over", el("kbd", { text: "h" }))));

    $("#card").replaceChildren(el("div", { class: "card-in" },
      el("section", { class: "decision" + (dc.cls ? " decision--" + dc.cls : ""), "aria-label": "Decision" },
        el("div", { class: "kind", text: dc.kind }), el("h2", { text: dc.h }), el("p", { text: dc.p })),
      el("div", { class: "who-block" },
        el("span", { class: "name", text: (d.customer && d.customer.name) || "Unknown customer" }),
        v.reg_number ? el("span", { class: "plate", title: "Registration" }, el("span", { class: "ind", text: "IND" }), el("span", { class: "no", text: v.reg_number })) : null,
        el("span", { class: "sub", text: [v.model, d.source === "replay" ? "from the seeded eval run" : null].filter(Boolean).join(" · ") || "No vehicle on file" })),
      fields,
      why.length ? el("section", {}, el("h3", { class: "sec", text: "Why" }), el("ul", { class: "why" }, ...why)) : null,
      hand,
      el("section", {}, el("h3", { class: "sec", text: "How it was filed" }), el("ol", { class: "trace" }, ...tr)),
      el("details", { class: "raw" }, el("summary", { text: "Ticket JSON" }), el("pre", { class: "mono", text: JSON.stringify(t, null, 2) }))));
  }

  async function toggleHandover() {
    if (!S.detail) return;
    const on = !S.detail.handover, note = on ? ($("#ho-note")?.value || "") : "";
    const r = await api("/api/handover/" + encodeURIComponent(S.detail.trace_id), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ on, note }) });
    if (!r.ok) return;
    S.detail.handover = r.body.handover;
    const it = S.items.find(i => i.trace_id === S.detail.trace_id); if (it) it.handover = r.body.handover;
    renderCard(); renderTabs(); renderList();
  }

  /* ---------- run a thread ---------- */
  const DEMO_NOW = "2027-01-15T11:00:00+05:30";  // the mock garage's calendar: slots run from 12 Jan 2027
  async function compose(prefillId) {
    S.composing = true; S.sel = null; history.replaceState(null, "", "#/run");
    $("#work").dataset.view = "detail";
    document.querySelectorAll(".row[aria-selected='true']").forEach(r => r.setAttribute("aria-selected", "false"));
    const samples = S.items.filter(i => i.source === "replay").slice(0, 60);
    const form = el("form", { class: "composer", onsubmit: e => { e.preventDefault(); submit(); } },
      el("button", { class: "btn btn--icon back", type: "button", "aria-label": "Back to the queue", onclick: () => { $("#work").dataset.view = "list"; } }, svg(ICON.back, 16)),
      el("h1", { text: "Run a thread" }),
      el("p", { text: "Write a customer message the way customers write them, or load a real thread from the eval set. The agent files one ticket, exactly as it does for the garage. Dates are read against Fri 15 Jan 2027, the demo garage's calendar." }),
      el("p", { class: "chip chip--warn", style: "height:auto;padding:6px 10px;white-space:normal", text: "This is a public demo: every thread you run shows in this queue for anyone with the link. Don't paste real customer details." }),
      el("label", {}, "Start from a real thread", el("select", { id: "c-sample", onchange: e => loadSample(e.target.value) },
        el("option", { value: "", text: "Blank message" }), ...samples.map(s => el("option", { value: s.trace_id, text: `${s.thread_id} · ${s.customer || "unknown"} · ${nice(s.intent, INTENT)}` })))),
      el("label", {}, "Customer message", el("textarea", { id: "c-text", rows: 6, required: true, maxlength: 4000, placeholder: "Hi, Creta ka 20k service karwana hai, kal subah slot milega? KA05 MN 4821" })),
      el("div", { class: "grid" },
        el("label", {}, "Channel", el("select", { id: "c-channel" }, ...["whatsapp", "sms", "email"].map(c => el("option", { value: c, text: nice(c) })))),
        el("label", {}, "Phone (optional)", el("input", { id: "c-phone", inputmode: "tel", placeholder: "+91…", maxlength: 20 })),
        el("label", {}, "Name (optional)", el("input", { id: "c-name", maxlength: 60 }))),
      el("input", { type: "hidden", id: "c-json" }),
      el("p", { id: "c-status", role: "status" }),
      el("div", {}, el("button", { class: "btn btn--primary", id: "c-go", type: "submit" }, "File the ticket"), el("span", { class: "hint", text: " It files in the background; you can keep working." })));
    $("#convo").replaceChildren(form);
    $("#card").replaceChildren(el("div", { class: "card-in" }, el("div", { class: "empty" }, el("b", { text: "The ticket appears here" }), "Usually 5 to 15 seconds: one LLM call, a customer lookup, then the ticket.")));
    if (prefillId) { $("#c-sample").value = prefillId; await loadSample(prefillId); }
    $("#c-text").focus();
  }
  async function loadSample(id) {
    $("#c-json").value = "";
    if (!id) return;
    const r = await api("/api/trace/" + encodeURIComponent(id));
    if (!r.ok) return;
    const th = r.body.thread || {}, cust = (th.messages || []).filter(m => m.sender === "customer");
    $("#c-json").value = JSON.stringify(th);
    $("#c-text").value = (th.messages || []).map(m => `${m.sender === "dealer" ? "Dealer" : "Customer"}${m.type === "forwarded" ? " (forwarded)" : ""}: ${m.text}`).join("\n\n");
    $("#c-phone").value = (cust[0] && cust[0].phone) || "";
    $("#c-channel").value = (cust[0] && cust[0].channel) || "whatsapp";
  }
  async function submit() {
    // Non-blocking: the thread is filed in the background and shows as a pending row at the top
    // of the queue, so the advisor keeps working (and can file more) while the agent reads it.
    const status = $("#c-status");
    const text = $("#c-text").value.trim();
    if (!text) { status.className = "err"; status.textContent = "Write a message first."; return; }
    let thread;
    const sample = $("#c-json").value ? JSON.parse($("#c-json").value) : null;
    const id = "LIVE-" + Date.now().toString(36).toUpperCase();
    if (sample && $("#c-text").value === sampleText(sample)) thread = { ...sample, thread_id: id };
    else thread = { thread_id: id, dealership: "Sharma Motors Service, Bengaluru", now: DEMO_NOW,
      messages: [{ id: "m1", channel: $("#c-channel").value, sender: "customer", phone: $("#c-phone").value.trim() || null,
        name: $("#c-name").value.trim() || undefined, ts: "2027-01-15T10:58:00+05:30", type: "text", text }] };
    const custMsgs = thread.messages.filter(m => m.sender === "customer");
    const p = { t0: Date.now(), name: $("#c-name").value.trim() || null, snippet: (custMsgs[custMsgs.length - 1] || {}).text || text };
    S.pending.unshift(p); renderList();
    for (const f of ["#c-text", "#c-phone", "#c-name", "#c-json"]) $(f).value = "";
    $("#c-sample").value = "";
    status.className = ""; status.textContent = "Filing in the background. Carry on: it appears in the queue when it is done.";
    const ticker = setInterval(renderList, 1000);
    const r = await api("/api/try", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(thread) });
    clearInterval(ticker);
    if (!r.ok) {
      p.error = (r.body && r.body.error) || `The agent answered ${r.status}`;
      renderList(); toast(`Could not file: ${p.error}`, null);
      return;
    }
    S.pending = S.pending.filter(x => x !== p);
    await refresh();
    const tid = r.headers.get("X-Trace-Id");
    const who = (S.items.find(i => i.trace_id === tid) || {}).customer || "an unknown customer";
    if (tid && S.composing && !$("#c-text").value) {   // still on an empty composer: just open it
      S.tab = "all"; renderTabs(); renderList(); select(tid, true);
    } else if (tid) {
      toast(`Ticket filed for ${who} in ${sec(Date.now() - p.t0)}.`, () => { S.tab = "all"; renderTabs(); renderList(); select(tid, true); });
    }
  }

  let toastTimer;
  function toast(msg, open) {
    const t = $("#toast");
    put(t, el("span", { text: msg }), open ? el("button", { class: "btn btn--primary", type: "button", onclick: () => { t.hidden = true; open(); } }, "Open") : null);
    t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
  }
  const sampleText = th => (th.messages || []).map(m => `${m.sender === "dealer" ? "Dealer" : "Customer"}${m.type === "forwarded" ? " (forwarded)" : ""}: ${m.text}`).join("\n\n");

  /* ---------- data ---------- */
  async function refresh() {
    const [q, m] = await Promise.all([api("/api/queue?limit=300"), api("/api/metrics")]);
    if (q.ok) { S.items = q.body; renderTabs(); renderList(); }
    if (m.ok) {
      S.metrics = m.body;
      // the queue knows who served each thread; mark the meter's series with it
      const byTs = new Map(S.items.map(i => [i.ts, i]));
      S.metrics.series.forEach(s => { const i = byTs.get(s.ts); s.served_by = i && i.served_by; s.served_by_groq = !!(i && /gpt|groq/i.test(i.served_by || "")); });
      renderMeter();
    }
  }

  /* ---------- keyboard ---------- */
  function move(dir) {
    const rows = visible(); if (!rows.length) return;
    const i = rows.findIndex(r => r.trace_id === S.sel);
    const next = rows[Math.max(0, Math.min(rows.length - 1, i < 0 ? 0 : i + dir))];
    select(next.trace_id, false);
  }
  let flagCursor = 0;
  document.addEventListener("keydown", e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === "Escape") {
      if (typing) document.activeElement.blur();
      else $("#work").dataset.view = "list";
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "j" || k === "ArrowDown") { e.preventDefault(); move(1); }
    else if (k === "k" || k === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (k === "/") { e.preventDefault(); $("#q").focus(); }
    else if (k === "n") { e.preventDefault(); compose(); }
    else if (k === "t") toggleGrade();
    else if (k === "h") toggleHandover();
    else if (k === "w") {
      const kinds = Object.keys(PRIORITY).filter(x => document.getElementById("hl-" + x));
      if (kinds.length) showWords(kinds[flagCursor++ % kinds.length]);
    }
    else if (k === "?") $("#help").showModal();
    else if (/^[1-6]$/.test(k)) setTab(TABS[+k - 1].id);
  });
  $("#q").addEventListener("input", e => { S.q = e.target.value.trim(); renderTabs(); renderList(); });
  $("#run").addEventListener("click", () => compose());
  $("#helpbtn").addEventListener("click", () => $("#help").showModal());

  /* ---------- boot ---------- */
  paintGrade();
  (async () => {
    $("#list").replaceChildren(...[1, 2, 3, 4, 5].map(() => el("li", { class: "row" }, el("div", { class: "skeleton", style: "width:60%" }), el("div"), el("div", { class: "skeleton", style: "grid-column:1/-1;width:90%;margin-top:6px" }))));
    await refresh();
    const m = location.hash.match(/^#\/t\/([\w-]+)/);
    if (m) { S.tab = "all"; renderTabs(); renderList(); select(m[1], innerWidth > 900); }
    else if (location.hash === "#/run") compose();
    else {
      if (!visible().length) setTab("all");
      const first = visible()[0];
      if (first && innerWidth > 900) select(first.trace_id, false);
    }
    setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 6000);
  })();
})();
