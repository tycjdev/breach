/* Breach engine: router, pages, lesson runtime. Everything is simulated in this page. */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleepRaw = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Number(n).toLocaleString("en-US");
const money = (n) => (n < 0 ? "−$" : "$") + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const LESSONS = []; // filled by levels.js
const GROUPS = [
  { id: "start", title: "Before you start", sub: "What a website is, and the one rule behind most attacks" },
  { id: "who", title: "Who can see what", sub: "A01 Broken access control, including server-side request forgery" },
  { id: "setup", title: "Settings and parts", sub: "A02 Security misconfiguration and A03 software supply chain failures" },
  { id: "secrets", title: "Secrets and input", sub: "A04 Cryptographic failures and A05 injection" },
  { id: "rules", title: "Rules and logins", sub: "A06 Insecure design and A07 authentication failures" },
  { id: "trust", title: "Trust, watch, recover", sub: "A08 integrity, A09 logging and alerting, A10 exceptional conditions" },
  { id: "final", title: "Opening day", sub: "Ten incidents, no hints. Name the risk and the fix" },
];

/* ---------- progress ---------- */
const STORE = "breach.progress.v1";
const progress = (() => {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch (e) { p = {}; }
  return {
    solved: (id) => !!p[id],
    mark(id) { p[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(p)); } catch (e) {} },
    count() { return LESSONS.filter((l) => p[l.id]).length; },
    reset() { p = {}; try { localStorage.removeItem(STORE); } catch (e) {} },
  };
})();

/* ---------- small renderers ---------- */
const LOGO = `<svg viewBox="0 0 28 24" aria-hidden="true"><rect x="1" y="1" width="16" height="5.5" rx="2.6" fill="#4f6ef7"/><rect x="1" y="9.25" width="8" height="5.5" rx="2.6" fill="#9db0fb"/><rect x="12" y="9.25" width="9" height="5.5" rx="2.6" fill="#9db0fb"/><rect x="1" y="17.5" width="26" height="5.5" rx="2.6" fill="#f4b740"/></svg>`;
const TYCJ = `<a class="tycj" href="https://tycj.dev" title="Made by TYCJ, open tycj.dev" aria-label="Made by TYCJ, open tycj.dev"><span>T</span><span>Y</span><span>C</span><span>J</span></a>`;

function header(active, extra = "") {
  return `<header class="top">
    <a class="brand" href="#/" aria-label="Breach, course map">${LOGO}<span>Breach</span></a>
    <nav class="nav" aria-label="Main">
      <a href="#/" class="${active === "course" ? "on" : ""}">Course</a>
      <a href="#/library" class="${active === "library" ? "on" : ""}">Library</a>
    </nav>
    <div class="top-right">${extra}${TYCJ}</div>
  </header>`;
}
function footer() {
  return `<footer class="foot"><div class="foot-in"><span>Breach · made by <a href="https://tycj.dev" style="margin:0">TYCJ</a> · Tech, explained simply</span>
  <span><a href="https://tycj.dev">tycj.dev</a><a href="https://www.youtube.com/@tycjdev">YouTube</a><a href="https://tycj.dev/overload/">Overload</a><a href="#/library/words">Dictionary</a></span></div></footer>`;
}

/* code highlighting with diff lines: "+ " added, "- " removed, "! " hot (the line that matters), "  " context */
const KW = /\b(const|let|var|function|return|if|else|try|catch|throw|await|async|new|for|of|in|true|false|null|SELECT|FROM|WHERE|AND|OR|UNION|INSERT|UPDATE|LIKE|import|from|export)\b/g;
function hl(line) {
  let out = "", i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === "/" && line[i + 1] === "/") { out += `<span class="c">${esc(line.slice(i))}</span>`; break; }
    if (ch === "#" && /^\s*$/.test(line.slice(0, i))) { out += `<span class="c">${esc(line.slice(i))}</span>`; break; }
    if (ch === "'" || ch === '"' || ch === "`") {
      let j = i + 1; while (j < line.length && line[j] !== ch) j++;
      out += `<span class="s">${esc(line.slice(i, j + 1))}</span>`; i = j + 1; continue;
    }
    let j = i; while (j < line.length && !"/'\"`#".includes(line[j])) j++;
    if (j === i) j = i + 1;
    out += esc(line.slice(i, j)).replace(KW, '<span class="k">$1</span>');
    i = j;
  }
  return out;
}
function codeView(src, mode) {
  // mode: "before" shows the vulnerable version, "after" shows a diff of the fix
  const lines = src.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  let html = "";
  for (const raw of lines) {
    const tag = raw.slice(0, 2), body = raw.slice(2);
    if (mode === "before") {
      if (tag === "+ ") continue;
      html += `<span class="ln ${tag === "! " || tag === "- " ? "hot" : ""}">${hl(body)}</span>`;
    } else {
      const cls = tag === "+ " ? "add" : tag === "- " ? "del" : "ctx";
      html += `<span class="ln ${cls}">${hl(body)}</span>`;
    }
  }
  return `<pre class="code">${html}</pre>`;
}

/* ---------- router ---------- */
let homeTimer = null;
function route() {
  clearInterval(homeTimer);
  if (RT) RT.dead = true;
  const h = location.hash || "#/";
  const app = $("#app");
  window.scrollTo(0, 0);
  let m;
  if ((m = h.match(/^#\/lesson\/([\w-]+)/))) {
    const L = LESSONS.find((l) => l.id === m[1]);
    if (L) return openLesson(L);
  }
  if (h.startsWith("#/library")) { app.innerHTML = header("library") + libraryPage(h) + footer(); document.title = "Library · Breach"; return; }
  app.innerHTML = header("course") + homePage() + footer();
  document.title = "Breach · Learn how websites get hacked, by fixing one";
  startFeed();
}
window.addEventListener("hashchange", route);

/* ---------- home ---------- */
function homePage() {
  const total = LESSONS.filter((l) => !l.deep).length, done = progress.count();
  let groups = "";
  for (const g of GROUPS) {
    const ls = LESSONS.filter((l) => l.group === g.id);
    if (!ls.length) continue;
    const solved = ls.filter((l) => progress.solved(l.id)).length;
    groups += `<section class="group" aria-label="${esc(g.title)}"><div><h2>${esc(g.title)}</h2><p class="gsub">${esc(g.sub)}</p><p class="gcount">${solved} of ${ls.length} solved</p></div>
      <ul class="lessons">${ls.map((l) => `<li class="${progress.solved(l.id) ? "done" : ""}"><a href="#/lesson/${l.id}"><span class="num">${progress.solved(l.id) ? "✓" : l.n}</span><span><b>${esc(l.title)}</b><small>${l.code ? `<span class="owasp">${esc(l.code)}</span>` : ""}${esc(l.sub)}</small></span></a></li>`).join("")}</ul></section>`;
  }
  const first = LESSONS.find((l) => !progress.solved(l.id)) || LESSONS[0];
  return `<main>
  <section class="hero"><div class="hero-in">
    <div>
      <span class="kicker">&gt;_ Runs in your browser · no sign-up</span>
      <h1>Run a shop. Get hacked. <em>Patch the hole.</em></h1>
      <p class="lead">Learn how websites really get broken into, and how to stop it. ${total} short lessons that cover the whole OWASP Top 10, the industry's list of the most common ways web apps get hacked, plus a hands-on deep dive into your browser's developer tools. No code and no sign-up.</p>
      <div class="cta"><a class="btn btn-y" href="#/lesson/${first.id}">${done ? "Continue: lesson " + first.n : "Start lesson 0"} <span aria-hidden="true">→</span></a><a class="btn btn-ghost" href="#/library">Read the Top 10</a></div>
    </div>
    <figure style="margin:0"><div class="hero-fig">
      <div class="feed-head"><div class="dots"><i></i><i></i><i></i></div><div class="urlbar" style="flex:1;margin:0 12px">🔒 beanthere.example</div><span class="pill red" id="feedState">Under attack</span></div>
      <div class="feed" id="feed" aria-live="off"></div>
    </div><figcaption class="hero-cap">A pretend coffee shop that gets attacked all day. You're its developer.</figcaption></figure>
  </div></section>
  <section class="intro-strip" aria-label="How each lesson works">
    <div><span class="n">01 · BREAK</span><b>Watch the attack land</b><p>Be the attacker for a minute. Change a number in the address bar, type something odd into a box, and see what leaks.</p></div>
    <div><span class="n">02 · PATCH</span><b>Choose the fix</b><p>Pick from real fixes and popular non-fixes. Then replay the attack, plus the tricks attackers use next.</p></div>
    <div><span class="n">03 · REMEMBER</span><b>Keep the lesson</b><p>A short summary, where it happened for real, and one question to check you've got it.</p></div>
  </section>
  <div class="map">${groups}
    <section class="group" aria-label="Real tools"><div><h2>Real tools</h2><p class="gsub">What professionals use next, for sites you own or have permission to test</p></div>
      <ul class="lessons"><li><a href="#/library/tools"><span class="num">🔧</span><span><b>Scanners and practice targets</b><small>ZAP, Burp Suite, npm audit, Dependabot and OWASP Juice Shop</small></span></a></li></ul></section></div>
  <div class="note">
    <p><b>Everything here is pretend.</b> The shop, the attacker and every request live inside this page. Nothing is sent anywhere, and nothing here works against a real website.</p>
    <p>Only test websites you own, or ones you have written permission to test. Trying these tricks on someone else's site is illegal in most countries. ${done ? `Your progress (${done} of ${LESSONS.length}) is saved in this browser only. <button class="btn btn-line btn-sm" onclick="if(confirm('Forget your progress in this browser?')){progress.reset();route()}">Reset progress</button>` : "Your progress is saved in this browser only."}</p>
  </div></main>`;
}
const FEED = [
  ["Mallory", "GET /orders/1041", "bad", "someone else's order"],
  ["Bot 17", "POST /login  ×4,000", "bad", "password guessing"],
  ["Mallory", "search: ' UNION SELECT email…", "bad", "injection"],
  ["Mallory", "cookie role=admin", "bad", "edited cookie"],
  ["Mallory", "GET /orders/1041", "good", "404, not yours"],
  ["Bot 17", "POST /login  ×4,000", "good", "slowed, code needed"],
  ["Mallory", "search: ' UNION SELECT email…", "good", "treated as text"],
  ["Mallory", "cookie role=admin", "good", "signature check failed"],
];
function startFeed() {
  const feed = $("#feed"); if (!feed) return;
  let i = 0;
  const step = () => {
    const f = FEED[i % FEED.length];
    if (i % FEED.length === 0) feed.innerHTML = "";
    const row = document.createElement("div");
    row.className = "row " + f[2];
    row.innerHTML = `<span class="who">${esc(f[0])}</span><span>${esc(f[1])}</span><span class="tag">${f[2] === "bad" ? "⚠ " : "✓ "}${esc(f[3])}</span>`;
    feed.appendChild(row);
    const st = $("#feedState");
    if (st) { const patched = i % FEED.length >= 4; st.textContent = patched ? "Patched" : "Under attack"; st.className = "pill " + (patched ? "green" : "red"); }
    i++;
  };
  step(); step();
  homeTimer = setInterval(step, 1300);
}

/* ---------- library ---------- */
function libraryPage(h) {
  const tab = h.includes("/words") ? "words" : h.includes("/safe") ? "safe" : h.includes("/tools") ? "tools" : "top10";
  let body = "";
  if (tab === "top10") {
    body = `<div class="risks">${RISKS.map((r) => `<article class="risk"><h3><span class="rk">${r.code}</span>${esc(r.name)}</h3>
      <p>${r.what}</p><p><b>How it looks:</b> ${r.looks}</p><p><b>How to stop it:</b> ${r.stop}</p>
      <p class="small muted">Lessons: ${r.lessons.map((id) => { const l = LESSONS.find((x) => x.id === id); return l ? `<a href="#/lesson/${l.id}">${l.n}. ${esc(l.title)}</a>` : ""; }).join(", ")}</p></article>`).join("")}</div>
      <p class="small muted" style="margin-top:30px">Based on the <a href="https://owasp.org/Top10/2025/">OWASP Top 10:2025</a>, published by the OWASP Foundation. Explanations here are simplified on purpose.</p>`;
  } else if (tab === "words") {
    const map = new Map();
    for (const l of LESSONS) for (const [t, d] of l.terms || []) if (!map.has(t)) map.set(t, d);
    for (const [t, d] of EXTRA_WORDS) if (!map.has(t)) map.set(t, d);
    const list = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    body = `<div class="words">${list.map(([t, d]) => `<div><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join("")}</div>`;
  } else if (tab === "tools") {
    body = TOOLS_PAGE;
  } else {
    body = SAFE_PAGE;
  }
  return `<main class="lib"><h1>Library</h1><nav class="subnav"><a href="#/library" class="${tab === "top10" ? "on" : ""}">The Top 10</a><a href="#/library/words" class="${tab === "words" ? "on" : ""}">Dictionary</a><a href="#/library/tools" class="${tab === "tools" ? "on" : ""}">Real tools</a><a href="#/library/safe" class="${tab === "safe" ? "on" : ""}">Practise safely</a></nav>${body}</main>`;
}

/* ---------- lesson runtime ---------- */
let RT = null;
const GOALS = ["See the attack land", "Choose your fixes", "Replay: every attack bounces off", "Answer the check question"];

function makeCtx() {
  const rt = RT;
  const alive = () => RT === rt && !rt.dead;
  const ctx = {
    get state() { return rt.state; },
    get phase() { return rt.phase; },
    get replaying() { return rt.replaying; },
    fixed: (id) => !!(rt.applied && rt.applied.has(id)),
    sleep: async (ms) => { await sleepRaw(ms / rt.speed); if (!alive()) throw new Error("left"); },
    log(text, kind = "info") {
      rt.logs.push([text, kind]);
      const ul = $("#log"); if (!ul || !alive()) return;
      const li = document.createElement("li"); li.className = kind; li.innerHTML = `<i></i><span>${text}</span>`;
      ul.appendChild(li); li.scrollIntoView({ block: "nearest" });
    },
    say(html) { rt.say = html; const el = $("#say"); if (el && alive()) el.innerHTML = html; },
    stat(k, v, cls = "") { rt.stats[k] = [v, cls]; const el = $(`#st-${k}`); if (el && alive()) { el.textContent = v; el.className = cls; } },
    render() { if (alive()) renderStage(); },
    tab(id) { rt.tab = id; if (alive()) { renderToolbar(); renderStage(); } },
    banner(text, kind = "bad") {
      const st = $("#stage"); if (!st || !alive()) return;
      $$(".banner", st).forEach((b) => b.remove());
      const b = document.createElement("div"); b.className = "banner " + kind; b.innerHTML = text; st.appendChild(b);
      setTimeout(() => b.remove(), 3200);
      if (kind === "bad") { const c = $(".center"); c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); }
    },
    breached(why) {
      if (rt.phase !== "attack" || !alive()) return;
      rt.goals[0] = true;
      if (rt.L.practiceOnly) { rt.goals[1] = rt.goals[2] = true; ctx.banner("✓ Practice done", "good"); if (why) ctx.say(why); rt.phase = "learn"; setTimeout(() => { if (alive()) { renderLeft(); renderToolbar(); showPhase(); } }, 400); return; }
      ctx.banner("⚠ Breached", "bad");
      if (why) ctx.say(why);
      rt.phase = "patch";
      setTimeout(() => { if (alive()) { renderLeft(); renderToolbar(); showPhase(); } }, 400);
    },
    async attempt(label, blocked, detailBlocked, detailLanded) {
      rt.attempts.push({ label, blocked });
      ctx.log(`<b>${label}</b>: ${blocked ? detailBlocked : detailLanded}`, blocked ? "good" : "bad");
      await ctx.sleep(blocked ? 700 : 900);
    },
    sideEffect(text) { rt.harm.push(text); ctx.log(text, "bad"); },
  };
  return ctx;
}

function openLesson(L) {
  const tip = $("#coachTip"); if (tip) tip.style.opacity = 0;
  RT = { L, phase: "attack", goals: [false, false, false, false], sel: new Set(), applied: null, state: {}, tab: L.tabs[0].id, logs: [], stats: {}, replaying: false, attempts: [], harm: [], hints: 0, speed: 1, say: L.start || "", verdicts: false, quiz: null, dead: false, gi: 0, readDone: new Set(), after: null, coachHTML: "", appliedKey: "" };
  RT.ctx = makeCtx();
  document.title = `${L.title} · Breach`;
  const idx = LESSONS.indexOf(L);
  const mainCount = LESSONS.filter((l) => !l.deep).length - 1, deepCount = LESSONS.filter((l) => l.deep).length;
  $("#app").innerHTML = header("course", `<span class="lcount">${L.deep ? `Deep dive ${L.n} of ${deepCount}` : `Lesson ${L.n} of ${mainCount}`}</span>`) + `
  <div class="lesson-wrap">
    <aside class="lpanel" id="lpanel" aria-label="Lesson"></aside>
    <section class="center" aria-label="Simulation"><div class="ctoolbar" id="ctoolbar"></div><div class="coach" id="coach" aria-live="polite"></div><div class="stage" id="stage"></div>
      <div class="stats" id="stats">${(L.stats || []).map((s) => `<div><small>${esc(s.label)}</small><b id="st-${s.k}">${s.v ?? "–"}</b></div>`).join("")}</div></section>
    <aside class="rpanel" aria-label="What's happening"><h2>What’s happening</h2><div class="say" id="say"></div><h3 style="font-size:15px;margin:18px 0 4px">Log</h3><ul class="log" id="log"></ul></aside>
  </div>`;
  if (!(L.stats || []).length) $("#stats").remove();
  try { L.init && L.init(RT.ctx); } catch (e) { console.error(e); }
  RT.ctx.say(RT.say);
  renderLeft(); renderToolbar(); renderStage();
  RT._idx = idx;
}

function renderToolbar() {
  const L = RT.L, tb = $("#ctoolbar"); if (!tb) return;
  const tabs = L.tabs.filter((t) => !t.when || t.when(RT));
  if (!tabs.find((t) => t.id === RT.tab)) RT.tab = tabs[0].id;
  tb.innerHTML = `<div class="tabs" role="tablist">${tabs.map((t) => `<button role="tab" aria-selected="${t.id === RT.tab}" class="${t.id === RT.tab ? "on" : ""}" data-tab="${t.id}">${esc(t.label)}</button>`).join("")}</div><span class="sp"></span><span class="phase-pill" id="stagePill"></span>`;
  RT.coachHTML = "";
  $$("[data-tab]", tb).forEach((b) => (b.onclick = () => RT.ctx.tab(b.dataset.tab)));
}
function renderStage() {
  const st = $("#stage"); if (!st) return;
  const t = RT.L.tabs.find((x) => x.id === RT.tab) || RT.L.tabs[0];
  const keep = $$(".banner", st);
  st.innerHTML = "";
  const box = document.createElement("div"); st.appendChild(box);
  t.render(box, RT.ctx);
  keep.forEach((b) => st.appendChild(b));
  for (const [k, [v, cls]] of Object.entries(RT.stats)) { const el = $(`#st-${k}`); if (el) { el.textContent = v; el.className = cls; } }
}

const VERDICT = { fix: "Fixes it", extra: "Good extra layer", bad: "Doesn't fix it", harm: "Causes new harm" };
function renderLeft() {
  const L = RT.L, el = $("#lpanel"); if (!el) return;
  const goals = (L.practiceOnly ? [[0, "Do the practice steps"], [3, "Answer the check question"]] : GOALS.map((g, i) => [i, g])).map(([i, g]) => {
    const now = !RT.goals[i] && (i === 0 ? RT.phase === "attack" : i < 3 ? RT.phase === "patch" : RT.phase === "learn");
    return `<li class="${RT.goals[i] ? "ok" : ""} ${now ? "now" : ""}"><span class="box"></span><span>${g}</span></li>`;
  }).join("");
  let phase = "";
  if (L.final) {
    const fg = ["Answer all ten incidents", "Score 16 out of 20 or more"].map((g, i) => `<li class="${RT.goals[3] ? "ok" : ""}"><span class="box"></span><span>${g}</span></li>`).join("");
    const idx0 = LESSONS.indexOf(L), prev0 = LESSONS[idx0 - 1];
    el.innerHTML = `<p class="lk">Lesson ${L.n} · Final review</p><h1>${esc(L.title)}</h1>${L.intro.map((p) => `<p>${p}</p>`).join("")}
      <div class="job"><b>Your job</b>${L.job}</div><div class="goals"><h3>Goals</h3><ul>${fg}</ul></div>
      <div class="howto" style="margin-top:14px">Each answer locks when you click it, so take a moment. The risks are listed in OWASP order, A01 to A10.</div>
      ${RT.goals[3] ? `<div class="solved">✓ Course complete</div>` : ""}
      <div class="lnav">${prev0 ? `<a class="btn btn-line btn-sm" href="#/lesson/${prev0.id}">← ${prev0.n}</a>` : ""}<button class="btn btn-line btn-sm" id="restart">Start over</button><span class="sp"></span><a class="btn btn-line btn-sm" href="#/">Course map</a></div>`;
    $("#restart").onclick = () => openLesson(L);
    return;
  }
  if (RT.phase === "attack") {
    const G = L.guide || [];
    phase = `<div class="howto"><b>${L.practiceOnly ? "Practise, one step at a time" : "Try it as the attacker, one step at a time"}</b><ol id="gsteps">${G.map((g, i) => `<li data-gi="${i}" class="${i < RT.gi ? "done" : i === RT.gi ? "cur" : ""}">${typeof g.text === "function" ? g.text(RT.ctx) : g.text}</li>`).join("")}</ol><p class="small muted" style="margin:6px 0 0">The dark bar above the shop always shows what to do next.</p></div>
      <div id="hintbox">${L.hints.slice(0, RT.hints).map((h) => `<div class="hint">${h}</div>`).join("")}</div>
      ${RT.hints < L.hints.length ? `<div style="margin-top:10px"><button class="btn btn-line btn-sm" id="hintBtn">Why does this work? Get a hint</button></div>` : ""}`;
  } else if (RT.phase === "patch") {
    phase = `<h3>Pick your fixes</h3><p class="small muted">Tick every change you'd make, then replay the attack. Some popular ideas don't work, and one or two make things worse.</p>
      <div id="fixes">${L.fixes.map((f) => fixCard(f, RT.verdicts)).join("")}</div>
      <button class="btn btn-b" id="applyBtn" style="margin-top:8px;width:100%;justify-content:center" ${RT.replaying || !RT.sel.size ? "disabled" : ""}>${RT.replaying ? "Replaying…" : "Apply fixes and replay the attack"}</button>`;
  } else {
    phase = `<div class="remember"><b>What to remember</b><ul>${L.remember.map((r) => `<li>${r}</li>`).join("")}</ul></div>
      ${L.real ? `<div class="real"><b>It really happened</b>${L.real}</div>` : ""}
      ${L.fixes.length ? `<details style="margin-top:12px"><summary class="small" style="cursor:pointer;font-weight:600">Every fix option, explained</summary>${L.fixes.map((f) => fixCard(f, true, true)).join("")}</details>` : ""}
      <div class="quiz" id="quiz"><div class="q">${L.quiz.q}</div>${L.quiz.options.map((o, i) => `<button class="opt ${RT.quiz != null && i === L.quiz.answer ? "right" : ""} ${RT.quiz === i && i !== L.quiz.answer ? "wrong" : ""}" data-i="${i}">${o}</button>`).join("")}
      ${RT.quiz != null ? `<div class="why">${RT.quiz === L.quiz.answer ? "<b>Right.</b> " : "<b>Not quite.</b> "}${L.quiz.why}</div>` : ""}</div>
      ${RT.goals[3] ? `<div class="solved">✓ Lesson solved</div>` : ""}`;
  }
  const idx = LESSONS.indexOf(L), prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  el.innerHTML = `<p class="lk">${L.deep ? "Deep dive" : "Lesson"} ${L.n} · ${L.code ? esc(L.code) + " " + esc(L.risk) : L.deep ? "Developer tools" : esc(GROUPS.find((g) => g.id === L.group).title)}</p>
    <h1>${esc(L.title)}</h1>${L.intro.map((p) => `<p>${p}</p>`).join("")}
    ${L.terms && L.terms.length ? `<dl class="terms">${L.terms.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>` : ""}
    <div class="job"><b>Your job</b>${L.job}</div>
    <div class="goals"><h3>Goals</h3><ul>${goals}</ul></div>
    <div class="phase">${phase}</div>
    <div class="lnav">${prev ? `<a class="btn btn-line btn-sm" href="#/lesson/${prev.id}">← ${prev.n}</a>` : ""}<button class="btn btn-line btn-sm" id="restart">Start over</button><span class="sp"></span>${next ? `<a class="btn ${RT.goals[3] ? "btn-b" : "btn-line"} btn-sm" href="#/lesson/${next.id}">${RT.goals[3] ? "Next lesson" : "Skip"} →</a>` : `<a class="btn btn-line btn-sm" href="#/">Course map</a>`}</div>`;
  const hb = $("#hintBtn"); if (hb) hb.onclick = () => { RT.hints++; renderLeft(); };
  RT.coachHTML = "";
  $$(".fix", el).forEach((f) => {
    const cb = $("input", f); if (!cb) return;
    cb.onchange = () => { cb.checked ? RT.sel.add(f.dataset.id) : RT.sel.delete(f.dataset.id); f.classList.toggle("sel", cb.checked); const ab = $("#applyBtn"); if (ab) ab.disabled = !RT.sel.size || RT.replaying; };
  });
  const ab = $("#applyBtn"); if (ab) ab.onclick = runReplay;
  $$("#quiz .opt", el).forEach((b) => (b.onclick = () => {
    if (RT.quiz === L.quiz.answer) return;
    RT.quiz = +b.dataset.i;
    if (RT.quiz === L.quiz.answer) { RT.goals[3] = true; progress.mark(L.id); RT.ctx.log("Lesson solved. Nice work.", "good"); }
    renderLeft();
  }));
  $("#restart").onclick = () => openLesson(L);
}
function fixCard(f, showVerdict, readonly) {
  const sel = RT.sel.has(f.id);
  const v = showVerdict && (sel || readonly || f.kind === "fix") ? `<div class="verdict v-${f.kind}"><strong>${VERDICT[f.kind]}${!sel && !readonly && f.kind === "fix" ? " · you didn't pick this" : ""}</strong>${f.why}</div>` : "";
  return `<label class="fix ${sel && !readonly ? "sel" : ""}" data-id="${f.id}">${readonly ? "" : `<input type="checkbox" ${sel ? "checked" : ""} ${RT.replaying ? "disabled" : ""}>`}<div><b>${f.title}</b>${f.desc ? `<span>${f.desc}</span>` : ""}${v}</div></label>`;
}

async function runReplay() {
  const L = RT.L, ctx = RT.ctx;
  RT.applied = new Set(RT.sel); RT.appliedKey = [...RT.sel].sort().join(","); RT.goals[1] = true; RT.replaying = true; RT.verdicts = false; RT.attempts = []; RT.harm = [];
  renderLeft();
  for (const st of L.stats || []) ctx.stat(st.k, st.v ?? "–");
  ctx.log(`<b>Fixes applied.</b> Mallory tries again${L.replayNote ? ", " + L.replayNote : ""}.`, "info");
  try { await L.replay(ctx); } catch (e) { if (e.message === "left") return; console.error(e); }
  if (RT.L !== L || RT.dead) return;
  RT.replaying = false; RT.verdicts = true;
  const landed = RT.attempts.filter((a) => !a.blocked);
  const pass = !landed.length && !RT.harm.length;
  if (pass) {
    RT.goals[2] = true; RT.phase = "learn";
    ctx.banner("✓ Every attack bounced off", "good");
    ctx.say((L.won || "") + `<p><b>Next:</b> read what to remember, then answer the question on the left.</p>`);
  } else {
    ctx.banner(landed.length ? "⚠ Still breached" : "⚠ Customers got hurt", "bad");
    const parts = [];
    if (landed.length) parts.push(`<p>${landed.length === 1 ? "One attack still got through" : landed.length + " attacks still got through"}: ${landed.map((a) => "<b>" + a.label + "</b>").join(", ")}.</p>`);
    if (RT.harm.length) parts.push(`<p>One of your changes hurt real customers. Look for the red note on the left.</p>`);
    parts.push(`<p>Each fix you picked now says what it did. Change your picks and replay.</p>`);
    ctx.say(parts.join(""));
  }
  renderLeft(); renderToolbar(); renderStage(); showPhase();
}
function showPhase() { const p = $(".phase"), lp = $("#lpanel"); if (p && lp && lp.scrollHeight > lp.clientHeight) lp.scrollTo({ top: Math.max(0, p.offsetTop - lp.offsetTop - 120), behavior: "smooth" }); }

/* ---------- reusable stage pieces ---------- */
function shopHead(user) {
  return `<div class="shop-head">☕ <b>Bean There</b><span>${user ? "Signed in as " + esc(user) : "Not signed in"}</span></div>`;
}
/* A fake browser window. cfg: { who, url, go(url) -> html string, after(el) } */
function browserWin(el, ctx, cfg) {
  const s = ctx.state;
  const url = cfg.url();
  const page = cfg.go(url);
  el.insertAdjacentHTML("beforeend", `<div class="win"><div class="win-bar"><div class="dots"><i></i><i></i><i></i></div><span class="who">${esc(cfg.who || "Mallory's browser")}</span>
    <form class="addr" autocomplete="off"><span class="lock">🔒</span><input aria-label="Address bar" spellcheck="false" value="${esc(url)}"><button type="submit">Go</button></form></div>
    <div class="win-body shop">${page}</div></div>`);
  const win = el.lastElementChild;
  $("form.addr", win).onsubmit = (e) => { e.preventDefault(); cfg.nav($("input", win).value.trim()); };
  cfg.after && cfg.after(win);
  return win;
}
