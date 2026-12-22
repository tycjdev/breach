/* Coach: one instruction at a time, the next control glowing, a tip beside it. */
"use strict";
const gval = (sel) => { const e = $(sel); return e ? e.value : null; };
const breached = () => RT && RT.phase !== "attack";
const GUIDES = {
  basics: [
    { tab: "shop", target: "#add", text: "Press <b>Add to bag</b>.", after: "Your browser sent the server a request, and the price was inside it.", done: (c) => !!c.state.sent },
    { tab: "tools", target: "#fPrice", text: "This is that request. Change the <b>price</b> to <b>0.01</b>.", fill: "0.01", done: (c) => Number(c.state.price) < 14 || breached() },
    { tab: "tools", target: "#resend", text: "Press <b>Send again</b> to send your edited request.", done: breached },
  ],
  orders: [
    { tab: "shop", target: ".addr input", text: "In the address bar, change <b>1042</b> at the end to <b>1041</b>.", fill: SHOP + "/orders/1041", done: () => /\/orders\/(?!1042\s*$)\d+\s*$/.test(gval(".addr input") || "") || breached() },
    { tab: "shop", target: ".addr button", text: "Press <b>Go</b> to open that address.", done: breached },
  ],
  fetcher: [
    { tab: "shop", target: '.chip[data-l="http://localhost:8080/admin"]', text: "Click this link. It points at the shop's own staff panel, inside its private network.", after: "The internal link is in the photo box.", done: (c) => /localhost|127\.|169\.254|10\.0\.0/.test(c.state.link) || breached() },
    { tab: "shop", target: "#fetch", text: "Press <b>Fetch preview</b>. The shop's server will fetch it for you.", done: breached },
  ],
  settings: [
    { tab: "scan", target: "#scanBtn", text: "Press <b>Run scan</b>.", done: (c) => c.state.scanning || breached() },
    { wait: true, text: "Watch the scanner. Each red line is an open door.", done: breached },
  ],
  package: [
    { tab: "deps", target: "#dep", text: "Press <b>Deploy tonight's build</b>.", done: (c) => c.state.running || c.state.deployed || breached() },
    { wait: true, text: "Watch the build pick up the new version, then the checkout page.", done: breached },
  ],
  passwords: [
    { tab: "file", target: ".deps", text: "This is the stolen file. Look at Priya and Ana: the <b>same</b> password entry means the same password.", read: true },
    { tab: "crack", target: "#crk", text: "Press <b>Guess for 24 hours</b>.", done: (c) => c.state.running || breached() },
    { wait: true, text: "Watch the passwords fall.", done: breached },
  ],
  injection: [
    { tab: "login", target: `.chip[data-e="admin@beanthere.example'--"]`, text: "Click this example. It puts the owner's email, a quote mark and two dashes in the Email box.", done: (c) => /'\s*--/.test(c.state.email) || breached() },
    { tab: "login", target: "#qpv", text: "Look at the query. <b>Red</b> is your text acting as code. <b>Grey</b> is switched off, and that's the password check.", read: true },
    { tab: "login", target: "#go", text: "Press <b>Sign in</b>.", done: breached },
  ],
  reviews: [
    { tab: "product", target: '.chip[data-r^="<img"]', text: "Click this example review. It hides code inside a picture tag.", done: (c) => /onerror/i.test(c.state.draft) || breached() },
    { tab: "product", target: "#post", text: "Press <b>Post review</b>.", after: "Mallory's review is saved on the product page.", done: (c) => c.state.reviews.length > 3 || breached() },
    { tab: "product", target: "#priya", text: "Press <b>Priya opens the page</b> to see it from her side.", done: breached },
  ],
  coupons: [
    { tab: "cart", target: "#apply", text: (c) => `Press <b>Apply coupon</b>. Keep pressing: ${Math.min(c.state.coupons.length, 3)} of 3 times.`, done: (c) => c.state.coupons.length >= 3 || breached() },
    { tab: "cart", target: "#place", text: "Press <b>Place order</b>.", done: breached },
  ],
  logins: [
    { tab: "forgot", target: "#fs", text: "Press <b>Send reset link</b>. The box already has Priya's email.", after: "The page said it sent a link, so Priya has an account.", done: (c) => c.state.forgot != null || breached() },
    { tab: "forgot", target: '.chip[data-e="nobody@mail.example"]', text: "Now click this email. It has no account.", done: (c) => gval("#fe") === "nobody@mail.example" || c.state.forgot === "nobody@mail.example" || breached() },
    { tab: "forgot", target: "#fs", text: "Press <b>Send reset link</b> again, and compare the two answers.", after: "Two different answers: Mallory can sort her list into customers and strangers.", done: (c) => c.state.forgot === "nobody@mail.example" || breached() },
    { tab: "bot", target: "#go", text: "Now the real attack. Press <b>Start</b>.", done: (c) => c.state.running || breached() },
    { wait: true, text: "Watch accounts open, one leaked password at a time.", done: breached },
  ],
  cookie: [
    { tab: "tools", target: "#cj", text: "In this box, change <b>\"customer\"</b> to <b>\"admin\"</b>.", fill: (v) => v.replace('"customer"', '"admin"'), done: (c) => /"role"\s*:\s*"admin"/.test(gval("#cj") || "") || /"admin"/.test(c.state.json) || breached() },
    { tab: "tools", target: "#save", text: "Press <b>Save cookie</b>.", after: "Mallory's browser now holds a cookie that says she's an admin.", done: (c) => /"admin"/.test(c.state.json) || breached() },
    { tab: "shop", target: '.chip[data-u="/admin"]', text: "Click <b>/admin</b> to open the staff page.", done: breached },
  ],
  alerts: [
    { tab: "time", target: "#play", text: "Press <b>Play the three weeks</b>.", done: (c) => c.state.running || breached() },
    { wait: true, text: "Watch the timeline. Red days are attacks nobody noticed.", done: breached },
  ],
  failopen: [
    { tab: "checkout", target: "#bank", text: "In this box, choose <b>No answer (times out)</b>. Mallory's card makes the bank do that.", fill: "timeout", done: (c) => gval("#bank") === "timeout" || c.state.bank === "timeout" || breached() },
    { tab: "checkout", target: "#pay", text: "Press <b>Pay $14.00</b>.", done: breached },
  ],
  "opening-day": [
    { tab: "inc", target: () => { const i = RT.state.ans.findIndex((a) => a.r == null || a.f == null); return i < 0 ? null : `[data-inc="${i}"]`; },
      text: () => { const i = RT.state.ans.findIndex((a) => a.r == null || a.f == null); if (i < 0) return "All ten answered."; const a = RT.state.ans[i]; return `Incident ${i + 1} of 10: ${a.r == null ? "first pick the <b>risk</b>" : "now pick the <b>best fix</b>"}.`; },
      done: () => RT.state.ans.every((a) => a.r != null && a.f != null) },
  ],
};

/* ---- one current instruction, as { key, text, sel, btn, act, wait, stage } ---- */
function coachNow() {
  const L = RT.L, ctx = RT.ctx;
  const fx = (v) => (typeof v === "function" ? v(ctx) : v);
  if (RT.phase === "attack" || L.final) {
    const G = L.guide || [];
    while (RT.gi < G.length) {
      const g = G[RT.gi];
      let done = false;
      try { done = RT.readDone.has(RT.gi) || (!g.read && !!(g.done && g.done(ctx))); } catch (e) { done = false; }
      if (!done) break;
      if (g.after) RT.after = g.after;
      RT.gi++;
    }
    if (L.practiceOnly && RT.gi >= G.length && RT.phase === "attack") { RT.ctx.breached(L.doneSay); return null; }
    if (L.final && RT.gi >= G.length) {
      const pass = RT.goals[3];
      return { key: "final-done" + pass, text: pass ? "Course complete. Scroll down for your result." : "All answered, but under 16. Press <b>Start over</b> on the left to try again.", sel: pass ? ".cert" : "#restart", stage: 4, wait: true };
    }
    const gi = Math.min(RT.gi, G.length - 1), g = G[gi];
    if (!g) return null;
    const tabLabel = (id) => (L.tabs.find((t) => t.id === id) || {}).label;
    if (g.tab && RT.tab !== g.tab && !g.wait) return { key: `tab-${g.tab}-${gi}`, text: `Open the <b>${esc(tabLabel(g.tab))}</b> tab.`, tip: "Open this tab", sel: `#ctoolbar [data-tab="${g.tab}"]`, btn: "Do it for me", stage: 1, n: gi + 1, of: G.length, act: (el) => el.click() };
    const sel = fx(g.target);
    return { key: `g-${gi}-${sel}`, text: fx(g.text), how: fx(g.how), dt: g.dt, sel, stage: 1, n: gi + 1, of: G.length, wait: g.wait, quiet: g.devtools && !g.read, btn: g.wait ? null : g.read ? "Done, next" : g.devtools ? "Skip this step" : "Do it for me",
      act: (el) => {
        if (g.read || g.devtools) { RT.readDone.add(gi); return; }
        if (!el) return;
        if (g.fill !== undefined && el.matches("input,textarea,select")) { el.value = typeof g.fill === "function" ? g.fill(el.value) : g.fill; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
        else el.click();
      } };
  }
  if (RT.phase === "patch") {
    const key = [...RT.sel].sort().join(",");
    if (RT.replaying) return { key: "replaying", text: "Mallory is trying again. Watch the log: <b>green</b> lines were blocked, <b>red</b> ones got through.", sel: "#log", stage: 3, wait: true };
    if (RT.verdicts && key === RT.appliedKey) return { key: "failed-" + key, text: "Something still got through. Read the coloured note under each pick, change your ticks, then press <b>Apply</b> again.", tip: "Read the notes, change your ticks", sel: "#fixes", stage: 2, btn: "Tick the right fixes for me", act: () => { RT.sel = new Set(RT.L.fixes.filter((f) => f.kind === "fix").map((f) => f.id)); renderLeft(); } };
    if (!RT.sel.size) return { key: "pick", text: "Now fix the shop. In the list of fixes, <b>tick</b> every change you'd make. You can tick more than one.", tip: "Tick the fixes you'd make", sel: "#fixes", stage: 2, btn: "Show me the list", act: (el) => el && el.scrollIntoView({ block: "start", behavior: "smooth" }) };
    return { key: "apply-" + key, text: "When you're happy with your ticks, press <b>Apply fixes and replay the attack</b>.", sel: "#applyBtn", stage: 2, btn: "Do it for me", act: (el) => el && el.click() };
  }
  if (!RT.goals[3]) return { key: "quiz", text: "It worked. Read <b>What to remember</b>, then answer the question underneath.", tip: "Answer this question", sel: "#quiz", stage: 4, btn: "Show me the question", act: (el) => el && el.scrollIntoView({ block: "center", behavior: "smooth" }) };
  const next = LESSONS[LESSONS.indexOf(RT.L) + 1];
  return next ? { key: "next", text: "Lesson solved. Press <b>Next lesson</b> when you're ready.", sel: ".lnav .btn-b", stage: 4, btn: "Go to the next lesson", act: (el) => el && el.click() } : { key: "end", text: "Lesson solved.", stage: 4, wait: true };
}

const STAGES = ["Break it", "Patch it", "Replay", "Check yourself"];
const DT_TABS = ["Elements", "Console", "Sources", "Network", "Performance", "Memory", "Application"];
function coachTick() {
  if (!RT || RT.dead) return;
  const bar = $("#coach"); if (!bar) return;
  const c = coachNow(); if (!c) return;
  const stage = RT.L.final ? null : c.stage;
  const practice = RT.L.practiceOnly, sLabel = practice ? `Step ${stage === 4 ? 2 : 1} of 2 · ${stage === 4 ? "Check yourself" : "Practise"}` : stage ? `Step ${stage} of 4 · ${STAGES[stage - 1]}` : "Final review";
  const after = RT.after && Date.now() - (RT.afterAt || 0) < 6000 ? RT.after : null;
  if (RT.after && !RT.afterAt) RT.afterAt = Date.now();
  const html = `<div class="coach-top"><span class="coach-stage">${sLabel}</span>${c.n ? `<span class="coach-sub">${c.n} of ${c.of}</span>` : ""}</div>
    ${after ? `<div class="coach-after">✓ ${after}</div>` : ""}
    <div class="coach-main"><span class="coach-text">${c.wait ? '<span class="coach-spin"></span>' : '<span class="coach-arrow">→</span>'}${c.text}</span>${c.btn ? `<button class="coach-go ${c.quiet ? "quiet" : ""}" id="coachGo">${c.btn}</button>` : ""}</div>
    ${c.how ? `<div class="coach-how">${c.how}</div>` : ""}
    ${c.dt ? `<div class="dt" aria-hidden="true">${DT_TABS.map((t) => `<span class="${t === c.dt ? "hl" : ""}">${t}</span>`).join("")}</div>` : ""}`;
  if (html !== RT.coachHTML) {
    RT.coachHTML = html; bar.innerHTML = html;
    const b = $("#coachGo", bar); if (b) b.onclick = () => { RT.after = null; c.act(c.sel ? $(c.sel) : null); setTimeout(coachTick, 30); };
    renderToolbarStage(stage, sLabel);
    updateGuideList();
  }
  if (!after && RT.after) { RT.after = null; RT.afterAt = 0; }
  // highlight
  const el = c.sel ? $(c.sel) : null;
  $$(".coach-on").forEach((x) => { if (x !== el) x.classList.remove("coach-on"); });
  document.body.classList.toggle("coaching", !!el && !c.wait);
  if (el) {
    el.classList.add("coach-on");
    if (RT.coachKey !== c.key) { RT.coachKey = c.key; const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 10) el.scrollIntoView({ block: r.height > innerHeight * 0.6 ? "start" : "center", behavior: "smooth" }); }
  }
  placeTip(el, c.tip || stripHTML(c.text), c.wait);
}
const stripHTML = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
function placeTip(el, text, hide) {
  let tip = $("#coachTip");
  if (!tip) { tip = document.createElement("div"); tip.id = "coachTip"; tip.className = "coach-tip"; tip.innerHTML = "<span></span><i></i>"; document.body.appendChild(tip); }
  if (!el || hide || !RT || RT.dead) { tip.style.opacity = 0; return; }
  const r = el.getBoundingClientRect();
  if (r.bottom < 62 || r.top > innerHeight || r.width === 0 || r.height > 200) { tip.style.opacity = 0; return; }
  const span = tip.firstChild; if (span.textContent !== text) span.textContent = text;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const below = r.bottom + h + 16 < innerHeight;
  const top = below ? r.bottom + 12 : Math.max(66, r.top - h - 12);
  const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
  tip.style.top = top + "px"; tip.style.left = left + "px"; tip.style.opacity = 1;
  const ax = Math.min(Math.max(14, r.left + r.width / 2 - left - 6), w - 26);
  const arrow = tip.lastChild; arrow.style.left = ax + "px"; arrow.style.top = below ? "-6px" : ""; arrow.style.bottom = below ? "" : "-6px";
}
function updateGuideList() {
  const ol = $("#gsteps"); if (!ol || !RT) return;
  $$("li", ol).forEach((li) => { const i = +li.dataset.gi; li.className = i < RT.gi ? "done" : i === RT.gi ? "cur" : ""; });
  const g = (RT.L.guide || [])[RT.gi], li = $(`li[data-gi="${RT.gi}"]`, ol);
  if (g && li && typeof g.text === "function") li.innerHTML = g.text(RT.ctx);
}
function renderToolbarStage(stage, label) {
  const p = $("#stagePill"); if (!p) return;
  p.className = "phase-pill " + (!stage ? "p-learn" : RT.L.practiceOnly && stage === 1 ? "p-patch" : ["p-attack", "p-patch", "p-patch", "p-learn"][stage - 1]);
  p.textContent = label;
}
setInterval(coachTick, 200);
addEventListener("scroll", () => coachTick(), true);
addEventListener("resize", () => coachTick());
for (const L of LESSONS) L.guide = L.guide || GUIDES[L.id];
