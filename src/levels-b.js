/* Lessons 5 to 7 */
"use strict";

/* ===================== 5. Cryptographic failures ===================== */
const PW_USERS = [
  { email: "priya@mail.example", pw: "sunshine1", rank: 2e3, card: "4111 1111 1111 1111" },
  { email: "marco@mail.example", pw: "Marco1990", rank: 4e7, card: "5555 5555 5555 4444" },
  { email: "ana@mail.example", pw: "sunshine1", rank: 2e3, card: "4000 0566 5566 5556" },
  { email: "joy@mail.example", pw: "qwerty123", rank: 50, card: "3782 822463 10005" },
  { email: "lee@mail.example", pw: "plum-ferry-tundra-92-oak", rank: 1e19, card: "6011 1111 1111 1117" },
  { email: "sam@mail.example", pw: "k#9vL!2mQz@7", rank: 1e23, card: "4012 8888 8888 1881" },
];
function fakeHex(str, n = 32) { let h = 2166136261 >>> 0, out = ""; while (out.length < n) { for (const c of str + out.length) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } out += h.toString(16).padStart(8, "0"); } return out.slice(0, n); }
function pwMode(ctx) { return ctx.fixed("slow") ? "argon" : ctx.fixed("sha") ? "sha" : ctx.fixed("enc") ? "enc" : "md5"; }
const SPEED = { md5: 5e10, sha: 2e10, argon: 100, enc: Infinity };
function stored(u, mode, i) {
  if (mode === "md5") return fakeHex("md5" + u.pw);
  if (mode === "sha") return fakeHex("salt" + i, 8) + "$" + fakeHex("sha" + i + u.pw, 40);
  if (mode === "enc") return "enc:" + fakeHex("enc" + i + u.pw, 28);
  return "$argon2id$m=65536,t=3$" + fakeHex("s" + i, 10) + "$" + fakeHex("a" + i + u.pw, 18);
}
function crackTime(u, mode, breach) {
  const rank = breach && u.rank < 1e5 ? 1e20 : u.rank;
  if (mode === "enc") return 0.001;
  return rank / SPEED[mode];
}
const human = (sec) => sec < 1 ? "under a second" : sec < 90 ? Math.round(sec) + " seconds" : sec < 5400 ? Math.round(sec / 60) + " minutes" : sec < 172800 ? Math.round(sec / 3600) + " hours" : sec < 3.2e7 * 2 ? Math.round(sec / 86400) + " days" : sec < 3.2e10 ? fmt(Math.round(sec / 3.15e7)) + " years" : "longer than the universe has existed";
LESSONS.push({
  id: "passwords", n: 5, group: "secrets", code: "A04:2025", risk: "Cryptographic Failures",
  title: "The stolen backup", sub: "How passwords and cards should be stored",
  intro: ["Assume the worst: one day, a copy of your database walks out the door. Cryptography decides how bad that day is.", "Bean There stores passwords with MD5, a fast fingerprint from the 1990s, and keeps card numbers “for faster checkout”."],
  terms: [["Hash", "A one-way fingerprint of a password. You can check a guess against it, but not turn it back."], ["Salt", "A random value added to each password before hashing, so two people with the same password get different hashes."], ["Slow hash", "Argon2id or bcrypt: hashes built to take a long time, so guessing billions of passwords is impossible."], ["Token", "A stand-in the payment company gives you instead of the card number. Useless to a thief."]],
  job: "Crack the stolen file as Mallory. Then change how the shop stores secrets so the next leak is boring.",
  how: `<ol><li>Look at <b>The stolen file</b>.</li><li>Open <b>Mallory's cracker</b> and press <b>Guess for 24 hours</b>.</li></ol>`,
  hints: ["A hash can't be reversed, but it can be guessed: hash “sunshine1”, compare, repeat. How many guesses per second does MD5 allow?", "Press Guess for 24 hours in the cracker tab."],
  start: "<p>A backup of the customers table was left on an old test server. Mallory found it. She has every row.</p><p>Look at the two rows with the same password column.</p>",
  stats: [{ k: "cr", label: "Passwords cracked", v: "0 of 6" }, { k: "cards", label: "Card numbers readable", v: "6" }, { k: "speed", label: "Guesses per second", v: "50 billion" }, { k: "clock", label: "Time spent guessing", v: "0 h" }],
  init(ctx) { Object.assign(ctx.state, { ran: false, results: null, running: false }); },
  tabs: [
    { id: "file", label: "The stolen file", render(el, ctx) {
      const mode = pwMode(ctx), tok = ctx.fixed("tokens");
      el.innerHTML = `<div class="panel"><h4>customers_backup.sql <span class="pill red">in Mallory's hands</span></h4><p class="sub">Stored as: <b>${{ md5: "MD5, no salt", sha: "SHA-256 with a salt", enc: "encrypted, key on the same server", argon: "Argon2id, salted, slow" }[mode]}</b>${ctx.fixed("breach") ? " · common passwords refused at sign-up" : ""}</p>
        <table class="deps"><tr><th>Email</th><th>Password column</th><th>Card</th></tr>${PW_USERS.map((u, i) => `<tr><td>${esc(u.email)}</td><td><code style="font-size:11.5px;word-break:break-all">${esc(stored(u, mode, i))}</code></td><td>${tok ? `<code>tok_${fakeHex("t" + i, 10)}</code>` : `<span class="cracked">${esc(u.card)}</span>`}</td></tr>`).join("")}</table>
        ${mode === "md5" ? `<p class="small" style="margin:10px 0 0;color:var(--red)">Priya and Ana have the <b>same</b> hash. Same hash, same password. Crack one, get both.</p>` : ""}</div>`;
    } },
    { id: "crack", label: "Mallory's cracker", render(el, ctx) {
      const s = ctx.state, r = s.results;
      el.innerHTML = `<div class="panel"><h4>Guessing machine · one gaming graphics card</h4><p class="sub">It hashes guesses from a list of leaked passwords and common patterns, and compares each to the file.</p>
        <table class="deps"><tr><th>Email</th><th>Result</th></tr>${PW_USERS.map((u, i) => `<tr><td>${esc(u.email)}</td><td>${r ? (r[i].cracked ? `<span class="cracked">cracked in ${human(r[i].t)}: ${esc(r[i].pw)}</span>` : `<span class="safe">safe: would take ${human(r[i].t)}</span>`) : '<span class="muted">waiting</span>'}</td></tr>`).join("")}</table>
        <button class="btn btn-r btn-sm" id="crk" style="margin-top:10px" ${s.running ? "disabled" : ""}>${s.running ? "Guessing…" : "Guess for 24 hours"}</button></div>`;
      $("#crk", el).onclick = () => runCrack(ctx);
    } },
    { id: "code", label: "Server code", render(el, ctx) {
      el.innerHTML = `<div class="panel"><h4>Saving a new customer</h4>${codeView(`
  async function signUp(email, password, card) {
-   const hash = md5(password)                     // fast, unsalted
+   if (await isInKnownLeaks(password)) throw new Error('Pick a password that hasn't leaked')
+   const hash = await argon2.hash(password, { type: argon2.argon2id })  // slow + salted
-   await db.customers.insert({ email, hash, card })   // the card number itself
+   const token = await payments.saveCard(card)         // the payment company keeps the card
+   await db.customers.insert({ email, hash, cardToken: token })
  }`, ctx.fixed("slow") || ctx.fixed("tokens") ? "after" : "before")}</div>`;
    } },
  ],
  fixes: [
    { id: "slow", kind: "fix", title: "Store passwords with Argon2id or bcrypt: slow and salted", why: "Each guess now costs real time, about 100 a second instead of 50 billion, and every customer needs a separate attack. Medium-strength passwords survive." },
    { id: "sha", kind: "bad", title: "Switch to SHA-256 with a salt", why: "The salt hides shared passwords, which helps. But SHA-256 is fast, built for checking files, so billions of guesses a second still crack most passwords." },
    { id: "enc", kind: "bad", title: "Encrypt the passwords with a key kept on the same server", why: "Encryption can be undone with the key, and thieves take the key with the data. Passwords should be hashed, never decryptable." },
    { id: "tokens", kind: "fix", title: "Stop keeping card numbers; the payment company stores them and gives you a token", why: "There's nothing to steal. A token only works for your shop, through your payment company." },
    { id: "breach", kind: "fix", title: "Refuse passwords that appear in known leaks or common lists", why: "No hash saves “qwerty123”: it's the first guess on every list. Blocking them at sign-up removes the easy wins." },
    { id: "https", kind: "fix", title: "HTTPS on every page, with HSTS so browsers never use plain http", why: "Protects passwords and cards while they travel, for example across café wifi. A secret is only as safe as its weakest moment." },
  ],
  async demo(ctx) { ctx.tab("crack"); await ctx.sleep(500); await runCrack(ctx); },
  async replay(ctx) {
    ctx.tab("crack"); await runCrack(ctx, true);
    const mode = pwMode(ctx), r = ctx.state.results;
    await ctx.attempt("Read card numbers from the file", ctx.fixed("tokens"), "only tokens, worthless elsewhere.", "six card numbers, ready to use.");
    await ctx.attempt("Crack Marco1990 within a day", !r[1].cracked, `would take ${human(r[1].t)}.`, `cracked in ${human(r[1].t)}.`);
    await ctx.attempt("Spot customers who share a password", mode === "argon" || mode === "sha", "every hash is different, thanks to the salt.", "Priya and Ana have identical entries.");
    await ctx.attempt("Crack the most common passwords", !r[0].cracked && !r[3].cracked, "those passwords were refused at sign-up.", "qwerty123 and sunshine1 fall at once, whatever the hash.");
    await ctx.attempt("Read a password on café wifi", ctx.fixed("https"), "the login page only loads over HTTPS.", "an old http:// link sent the password in plain text.");
  },
  won: "<p>The next stolen backup is mostly noise: no cards, salted slow hashes, and no passwords from the top of the leak lists.</p>",
  remember: ["Hash passwords with a slow, salted algorithm made for them: Argon2id or bcrypt. Never plain, never MD5 or SHA-256 alone, never “encrypted”.", "The safest data is data you don't keep. Let the payment company hold cards.", "Encrypt in transit everywhere: HTTPS on every page, with HSTS."],
  real: "In 2012 LinkedIn lost about 6.5 million password hashes stored as unsalted SHA-1; most were cracked within days. Four years later it turned out the leak was really about 117 million accounts.",
  quiz: { q: "Which is the best way to store customer passwords?", options: ["Encrypted with AES, key on the server", "SHA-256 with a salt", "Argon2id or bcrypt"], answer: 2, why: "Password hashes should be one-way, salted and slow. Encryption can be undone, and SHA-256 is too fast." },
});
async function runCrack(ctx, quiet) {
  const s = ctx.state; if (s.running) return;
  s.running = true; s.results = null; ctx.render();
  const mode = pwMode(ctx), br = ctx.fixed("breach");
  ctx.stat("speed", mode === "argon" ? "100" : mode === "enc" ? "decrypt" : mode === "sha" ? "20 billion" : "50 billion");
  const res = PW_USERS.map((u) => { const t = crackTime(u, mode, br); return { t, cracked: t < 86400, pw: u.pw }; });
  for (const h of [0.001, 1, 60, 3600, 6 * 3600, 24 * 3600]) {
    s.results = res.map((r) => (r.cracked && r.t <= h ? r : { ...r, cracked: false }));
    const n = s.results.filter((r) => r.cracked).length;
    ctx.stat("cr", `${n} of 6`, n ? "red" : "green"); ctx.stat("clock", h < 1 ? "0 h" : h < 3600 ? "1 min" : h / 3600 + " h");
    ctx.render(); await ctx.sleep(quiet ? 220 : 450);
  }
  s.results = res; s.running = false;
  ctx.stat("cards", ctx.fixed("tokens") ? "0" : "6", ctx.fixed("tokens") ? "green" : "red");
  ctx.render();
  const n = res.filter((r) => r.cracked).length;
  if (!quiet) {
    ctx.log(`After a day of guessing: <b>${n} of 6</b> passwords cracked, and all 6 card numbers were readable from the start.`, "bad");
    ctx.breached(`<p><b>${n} of 6 passwords in under a second.</b> MD5 was built to be fast, so one graphics card tries about 50 billion guesses every second. Priya and Ana share a password, and the file shows it.</p><p>The card numbers didn't even need cracking. And because people reuse passwords, Mallory can now try these on their email accounts too.</p>`);
  }
}

/* ===================== 6. SQL injection ===================== */
class SqlErr extends Error {}
const SQL_KW = new Set(["SELECT", "FROM", "WHERE", "AND", "OR", "NOT", "UNION", "ALL", "LIKE"]);
function sqlTokens(q) {
  const t = []; let i = 0;
  while (i < q.length) {
    const c = q[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "-" && q[i + 1] === "-") break;
    if (c === "'") {
      let j = i + 1, v = "";
      for (;;) {
        if (j >= q.length) throw new SqlErr("unterminated quoted string");
        if (q[j] === "'") { if (q[j + 1] === "'") { v += "'"; j += 2; continue; } break; }
        v += q[j++];
      }
      t.push({ t: "str", v }); i = j + 1; continue;
    }
    if (/[0-9]/.test(c)) { let j = i; while (j < q.length && /[0-9.]/.test(q[j])) j++; t.push({ t: "num", v: Number(q.slice(i, j)) }); i = j; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < q.length && /[A-Za-z0-9_]/.test(q[j])) j++; const w = q.slice(i, j); SQL_KW.has(w.toUpperCase()) ? t.push({ t: "kw", v: w.toUpperCase() }) : t.push({ t: "id", v: w.toLowerCase() }); i = j; continue; }
    if ((c === "!" || c === "<") && (q[i + 1] === "=" || q[i + 1] === ">")) { t.push({ t: "op", v: "!=" }); i += 2; continue; }
    if ("=(),*;".includes(c)) { t.push({ t: "op", v: c }); i++; continue; }
    throw new SqlErr(`syntax error at “${c}”`);
  }
  return t;
}
function runSql(q, db) {
  const T = sqlTokens(q); let p = 0;
  const eat = (t, v) => { const k = T[p]; if (k && k.t === t && (v === undefined || k.v === v)) { p++; return k; } return null; };
  const need = (t, v) => { const k = eat(t, v); if (!k) throw new SqlErr(`syntax error near “${T[p] ? T[p].v : "end of query"}”`); return k; };
  const primary = () => {
    if (eat("op", "(")) { const e = orE(); need("op", ")"); return e; }
    const k = T[p];
    if (!k) throw new SqlErr("syntax error near end of query");
    if (k.t === "str" || k.t === "num") { p++; return { k: "lit", v: k.v }; }
    if (k.t === "id") { p++; return { k: "col", v: k.v }; }
    throw new SqlErr(`syntax error near “${k.v}”`);
  };
  const cmp = () => { const a = primary(); if (eat("op", "=")) return { k: "=", a, b: primary() }; if (eat("op", "!=")) return { k: "!=", a, b: primary() }; if (eat("kw", "LIKE")) return { k: "like", a, b: primary() }; return a; };
  const notE = () => (eat("kw", "NOT") ? { k: "not", a: notE() } : cmp());
  const andE = () => { let a = notE(); while (eat("kw", "AND")) a = { k: "and", a, b: notE() }; return a; };
  const orE = () => { let a = andE(); while (eat("kw", "OR")) a = { k: "or", a, b: andE() }; return a; };
  const select = () => {
    need("kw", "SELECT"); const cols = [];
    if (eat("op", "*")) cols.push("*"); else { do cols.push(orE()); while (eat("op", ",")); }
    need("kw", "FROM"); const name = need("id").v; const table = db[name];
    if (!table) throw new SqlErr(`no such table: ${name}`);
    let where = null; if (eat("kw", "WHERE")) where = orE();
    return { cols, table, where };
  };
  const parts = [select()];
  while (eat("kw", "UNION")) { eat("kw", "ALL"); parts.push(select()); }
  eat("op", ";");
  if (p < T.length) throw new SqlErr(`syntax error near “${T[p].v}”`);
  const truthy = (v) => v === true || (typeof v === "number" && v !== 0) || (typeof v === "string" && v !== "" && !isNaN(+v) && +v !== 0);
  const ev = (n, row) => {
    switch (n.k) {
      case "lit": return n.v;
      case "col": if (!(n.v in row)) throw new SqlErr(`no such column: ${n.v}`); return row[n.v];
      case "=": return String(ev(n.a, row)) === String(ev(n.b, row));
      case "!=": return String(ev(n.a, row)) !== String(ev(n.b, row));
      case "like": { const pat = String(ev(n.b, row)).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, "."); return new RegExp("^" + pat + "$", "s").test(String(ev(n.a, row)).toLowerCase()); }
      case "not": return !truthy(ev(n.a, row));
      case "and": return truthy(ev(n.a, row)) && truthy(ev(n.b, row));
      case "or": return truthy(ev(n.a, row)) || truthy(ev(n.b, row));
    }
  };
  let width = null; const rows = [];
  for (const part of parts) {
    for (const row of part.table) {
      if (part.where && !truthy(ev(part.where, row))) continue;
      const out = part.cols[0] === "*" ? Object.values(row) : part.cols.map((c) => ev(c, row));
      if (width == null) width = out.length; else if (out.length !== width) throw new SqlErr("UNION: each SELECT must have the same number of columns");
      rows.push(out);
    }
    if (width == null) width = part.cols[0] === "*" ? Object.keys(part.table[0]).length : part.cols.length;
    else if (!part.table.length) {}
  }
  return rows;
}
const SQL_DB = {
  users: [
    { id: 1, email: "admin@beanthere.example", password: "x7#Qe!9vLp", name: "Joy (owner)", role: "admin" },
    { id: 2, email: "priya@mail.example", password: "sunshine1", name: "Priya", role: "customer" },
    { id: 3, email: "mallory@mail.example", password: "m4llory!", name: "Mallory", role: "customer" },
    { id: 4, email: "siobhan.o'brien@mail.example", password: "Galway-2024!", name: "Siobhán", role: "customer" },
  ],
  products: [{ name: "Ethiopia Yirgacheffe", price: 14 }, { name: "Kenya AA", price: 16 }, { name: "Brazil Santos", price: 12 }, { name: "Colombia Huila", price: 13 }],
};
function colorQuery(segs) {
  // segs: [{s, user}] -> html; marks user text that escapes its quotes
  let html = "", state = "code";
  for (const seg of segs) {
    if (seg.ph) { html += `<span class="ph">${esc(seg.s)}</span>`; continue; }
    for (let i = 0; i < seg.s.length; i++) {
      const c = seg.s[i], nx = seg.s[i + 1];
      let cls;
      if (state === "comment") cls = "cm";
      else if (state === "str") { if (c === "'") state = "code"; cls = seg.user ? (c === "'" ? "x" : "u") : ""; }
      else { if (c === "'") state = "str"; else if (c === "-" && nx === "-") state = "comment"; cls = seg.user ? (state === "comment" ? "x" : "x") : state === "comment" ? "cm" : ""; }
      if (state === "comment" && cls === "") cls = "cm";
      html += cls ? `<span class="${cls}">${esc(c)}</span>` : esc(c);
    }
  }
  return html;
}
function sqlFilterInput(ctx, v) { return ctx.fixed("strip") ? v.replace(/'/g, "").replace(/\bor\b/gi, "") : v; }
function sqlLogin(ctx, email, pw) {
  const param = ctx.fixed("param");
  if (ctx.fixed("waf") && /or\s+1\s*=\s*1/i.test(email + " " + pw)) return { blocked: "The firewall rule matched “OR 1=1”." };
  if (param) { const u = SQL_DB.users.find((x) => x.email === email && x.password === pw); return { rows: u ? [[u.id, u.name, u.role]] : [] }; }
  const e = sqlFilterInput(ctx, email), p = sqlFilterInput(ctx, pw);
  try { return { rows: runSql(`SELECT id, name, role FROM users WHERE email = '${e}' AND password = '${p}'`, SQL_DB) }; }
  catch (err) { if (err instanceof SqlErr) return { error: err.message }; throw err; }
}
function sqlSearch(ctx, q) {
  if (ctx.fixed("param")) { const ql = q.toLowerCase(); return { rows: SQL_DB.products.filter((x) => x.name.toLowerCase().includes(ql)).map((x) => [x.name, x.price]) }; }
  if (ctx.fixed("waf") && /or\s+1\s*=\s*1/i.test(q)) return { blocked: "The firewall rule matched “OR 1=1”." };
  const v = sqlFilterInput(ctx, q);
  try { return { rows: runSql(`SELECT name, price FROM products WHERE name LIKE '%${v}%'`, SQL_DB) }; }
  catch (err) { if (err instanceof SqlErr) return { error: err.message }; throw err; }
}
function sqlErrBox(ctx, msg) { return ctx.fixed("hideerr") ? `<div class="card">Something went wrong. Please try again.</div>` : `<div class="err-page">DatabaseError: ${esc(msg)}\n    at db.query (server/db.js:41)\n    at login (server/routes/login.js:12)</div>`; }
LESSONS.push({
  id: "injection", n: 6, group: "secrets", code: "A05:2025", risk: "Injection",
  title: "The login that says yes", sub: "SQL injection",
  intro: ["To check a login, the shop's oldest code glues what you type into a database question, called a query. It was written years ago, before passwords were hashed.", "If what you type contains a quote mark, it can end the text early. Everything after it is read as part of the question itself."],
  terms: [["SQL", "The language used to ask a database questions: “SELECT name FROM users WHERE …”."], ["Injection", "Input that gets treated as instructions instead of data."], ["Parameterised query", "A query with blanks (?) that the database fills in itself, always as plain data."]],
  job: "Sign in as the shop's owner without her password, and dump the customer table from the search box. Then make input stay input.",
  how: `<ol><li>On the <b>Sign in</b> tab, watch the query under the form change as you type.</li><li>Try the email <code>admin@beanthere.example'--</code> with any password.</li><li>Red in the query means your text escaped its quotes and became code.</li></ol>`,
  hints: ["The quote mark ends the email text. Two dashes (--) tell the database “ignore the rest of the line”. What's on the rest of the line?", "Click the first suggestion chip under the email box, then press Sign in."],
  start: "<p>Mallory has a normal account. She signs in, signs out, and then starts typing odd things into the email box while watching what the page does.</p><p>To help you learn, this version shows the query the server builds, live.</p>",
  stats: [{ k: "who", label: "Signed in as", v: "nobody" }, { k: "rows", label: "Customer rows leaked", v: "0" }, { k: "errs", label: "Database errors shown", v: "0" }, { k: "tries", label: "Attempts", v: "0" }],
  init(ctx) { Object.assign(ctx.state, { email: "mallory@mail.example", pw: "m4llory!", q: "kenya", login: null, search: null, errs: 0, tries: 0 }); },
  tabs: [
    { id: "login", label: "Sign in", render(el, ctx) {
      const s = ctx.state, r = s.login, param = ctx.fixed("param");
      let out = "";
      if (r) {
        if (r.blocked) out = `<div class="card" style="background:var(--green-soft)">${esc(r.blocked)}</div>`;
        else if (r.error) out = sqlErrBox(ctx, r.error);
        else if (!r.rows.length) out = `<div class="card">Wrong email or password.</div>`;
        else { const [, name, role] = r.rows[0]; out = `<div class="card ${name !== "Mallory" ? "leak" : ""}">Welcome back, <b>${esc(name)}</b> <span class="pill ${role === "admin" ? "red" : ""}">${esc(role)}</span>${role === "admin" ? "<br><span class='small'>Staff tools: refunds, customer export, prices.</span>" : ""}</div>`; }
      }
      const e = sqlFilterInput(ctx, s.email), p = sqlFilterInput(ctx, s.pw);
      const segs = param ? [{ s: "SELECT id, name, role FROM users WHERE email = " }, { s: "?", ph: 1 }, { s: " AND password = " }, { s: "?", ph: 1 }] : [{ s: "SELECT id, name, role FROM users\nWHERE email = '" }, { s: e, user: 1 }, { s: "' AND password = '" }, { s: p, user: 1 }, { s: "'" }];
      browserWin(el, ctx, { url: () => SHOP + "/signin", nav: () => {}, go: () => `${shopHead("")}<h2>Sign in</h2>
        <div class="field"><label>Email</label><input id="em" class="mono" spellcheck="false" value="${esc(s.email)}"></div>
        <div>${["admin@beanthere.example'--", "' OR 'a'='a", "' OR 1=1 --", "siobhan.o'brien@mail.example"].map((x) => `<button class="chip code" data-e="${esc(x)}">${esc(x)}</button>`).join("")}</div>
        <div class="field"><label>Password</label><input id="pw" class="mono" spellcheck="false" value="${esc(s.pw)}"></div>
        <button class="btn btn-b btn-sm" id="go">Sign in</button><div style="margin-top:12px">${out}</div>`,
        after(w) {
          const upd = () => { s.email = $("#em", w).value; s.pw = $("#pw", w).value; const pv = $("#qpv", el); if (pv) { const e2 = sqlFilterInput(ctx, s.email), p2 = sqlFilterInput(ctx, s.pw); pv.innerHTML = colorQuery(param ? segs : [{ s: "SELECT id, name, role FROM users\nWHERE email = '" }, { s: e2, user: 1 }, { s: "' AND password = '" }, { s: p2, user: 1 }, { s: "'" }]); } };
          $("#em", w).oninput = upd; $("#pw", w).oninput = upd;
          $$(".chip", w).forEach((c) => (c.onclick = () => { $("#em", w).value = c.dataset.e; if (c.dataset.e.startsWith("'")) $("#pw", w).value = c.dataset.e.includes("1=1") ? "x" : "' OR 'a'='a"; if (c.dataset.e.startsWith("siobhan")) $("#pw", w).value = "Galway-2024!"; upd(); }));
          $("#go", w).onclick = () => { upd(); doLogin(ctx); };
        } });
      el.insertAdjacentHTML("beforeend", `<div class="panel"><h4>The query the server builds</h4><p class="sub">${param ? "With placeholders. The database receives the query and your text separately." : "Blue is your text, safely inside quotes. <b>Red</b> is your text acting as code. Grey is switched off by a comment."}</p><div class="q-preview" id="qpv">${colorQuery(segs)}</div>${param ? `<div class="legend">Values sent separately: <code>${esc(JSON.stringify([s.email, s.pw]))}</code></div>` : `<div class="legend"><span><i style="background:rgba(96,165,250,.5)"></i>data</span><span><i style="background:rgba(239,68,68,.8)"></i>your text became code</span><span><i style="background:#64748b"></i>ignored (comment)</span></div>`}</div>`);
    } },
    { id: "search", label: "Search", render(el, ctx) {
      const s = ctx.state, r = s.search, param = ctx.fixed("param");
      let out = "";
      if (r) {
        if (r.blocked) out = `<div class="card" style="background:var(--green-soft)">${esc(r.blocked)}</div>`;
        else if (r.error) out = sqlErrBox(ctx, r.error);
        else if (!r.rows.length) out = `<p class="muted">No beans match.</p>`;
        else out = `<table>${r.rows.map(([a, b]) => `<tr class="${String(a).includes("@") ? "leak" : ""}"><td>${esc(a)}</td><td>${typeof b === "number" ? money(b) : esc(b)}</td></tr>`).join("")}</table>`;
      }
      const v = sqlFilterInput(ctx, s.q);
      browserWin(el, ctx, { url: () => SHOP + "/search?q=" + encodeURIComponent(s.q), nav: () => {}, go: () => `${shopHead("Mallory")}<h2>Search beans</h2><div class="field"><input id="sq" class="mono" spellcheck="false" value="${esc(s.q)}"></div>
        <div>${["kenya", "' UNION SELECT email, password FROM users--", "'"].map((x) => `<button class="chip code" data-q="${esc(x)}">${esc(x)}</button>`).join("")}</div><button class="btn btn-b btn-sm" id="sgo" style="margin-top:8px">Search</button><div style="margin-top:12px">${out}</div>`,
        after(w) { $$(".chip", w).forEach((c) => (c.onclick = () => { $("#sq", w).value = c.dataset.q; })); $("#sgo", w).onclick = () => { s.q = $("#sq", w).value; doSearch(ctx); }; } });
      el.insertAdjacentHTML("beforeend", `<div class="panel"><h4>The query the server builds</h4><div class="q-preview">${param ? colorQuery([{ s: "SELECT name, price FROM products WHERE name LIKE " }, { s: "?", ph: 1 }]) : colorQuery([{ s: "SELECT name, price FROM products\nWHERE name LIKE '%" }, { s: v, user: 1 }, { s: "%'" }])}</div><p class="small muted" style="margin:8px 0 0">UNION glues a second question onto the first. If it asks for the same number of columns, the answers come back mixed into the search results.</p></div>`);
    } },
    { id: "code", label: "Server code", render(el, ctx) {
      el.innerHTML = `<div class="panel"><h4>The login query</h4>${codeView(`
  // old code from 2019, before passwords were hashed
  app.post('/signin', async (req, res) => {
    const { email, password } = req.body
-   const sql = "SELECT id, name, role FROM users WHERE email = '" + email +
-               "' AND password = '" + password + "'"
-   const rows = await db.query(sql)                 // text glued into code
+   const rows = await db.query(
+     'SELECT id, name, role, hash FROM users WHERE email = ?', [email])  // a blank, filled as data
+   if (!rows[0] || !(await argon2.verify(rows[0].hash, password))) return res.status(401).end()
    // ...
  })`, ctx.fixed("param") ? "after" : "before")}</div>`;
    } },
  ],
  fixes: [
    { id: "param", kind: "fix", title: "Use parameterised queries everywhere", desc: "The query has blanks; the database fills them in as plain data.", why: "Input can't change the shape of the question any more, whatever characters it contains. This is the real fix for every kind of injection." },
    { id: "least", kind: "extra", title: "Give the website's database account only the rights it needs", why: "Limits the damage if something slips through: it can't drop tables or read the payments database. It doesn't stop the injection." },
    { id: "hideerr", kind: "bad", title: "Hide database error messages", why: "Good hygiene (lesson 3), but the attacks still work. Attackers just test blindly, one yes-or-no question at a time." },
    { id: "waf", kind: "bad", title: "Add a firewall rule that blocks “OR 1=1”", why: "There are endless ways to write “always true”: ' OR 'a'='a, or skip it with -- entirely. Filters catch the examples, not the idea." },
    { id: "strip", kind: "harm", title: "Remove quote marks and the word “or” from everything people type", why: "It does block these attacks, but real names and emails contain apostrophes. Siobhán O'Brien can no longer sign in, and anyone searching for “Colombia or Kenya” is confused." },
  ],
  async demo(ctx) { ctx.tab("login"); const s = ctx.state; s.email = "admin@beanthere.example'--"; s.pw = "anything"; ctx.render(); await ctx.sleep(1100); doLogin(ctx); },
  async replay(ctx) {
    ctx.tab("login");
    const tries = [["Email admin@beanthere.example'-- with any password", "admin@beanthere.example'--", "anything"], ["' OR 'a'='a in both boxes", "' OR 'a'='a", "' OR 'a'='a"], ["' OR 1=1 -- in the email", "' OR 1=1 --", "x"]];
    for (const [label, e, p] of tries) {
      const s = ctx.state; s.email = e; s.pw = p; const r = sqlLogin(ctx, e, p); s.login = r; ctx.render();
      const ok = !(r.rows && r.rows.length && r.rows[0][1] !== "Mallory");
      await ctx.attempt(label, ok, r.blocked ? "blocked by the firewall rule." : r.error ? "the query broke instead." : "“Wrong email or password.”", `signed in as ${r.rows && r.rows[0] ? esc(r.rows[0][1]) : "someone"}.`);
    }
    ctx.tab("search");
    const q = "' UNION SELECT email, password FROM users--"; ctx.state.q = q; const r = sqlSearch(ctx, q); ctx.state.search = r; ctx.render();
    const leaked = r.rows && r.rows.some((x) => String(x[0]).includes("@"));
    await ctx.attempt("Search with UNION SELECT email, password", !leaked, "no beans match.", "every email and password in the results.");
    ctx.tab("login");
    const sr = sqlLogin(ctx, "siobhan.o'brien@mail.example", "Galway-2024!");
    if (!(sr.rows && sr.rows.length)) ctx.sideEffect("Siobhán O'Brien tried to sign in with her real details and was refused. Her email has an apostrophe.");
    else ctx.log("Siobhán O'Brien signed in normally, apostrophe and all.", "good");
  },
  won: "<p>The database now receives the question and the answers separately. A quote mark is just a quote mark. And Siobhán can still sign in.</p>",
  remember: ["Never build queries by gluing text together. Use parameterised queries (or an ORM that does).", "The same idea stops every injection: keep data and instructions apart, whether it's SQL, shell commands or HTML.", "Filters and blocklists are not fixes. They break real names and miss new tricks."],
  real: "In 2015, the UK telecom TalkTalk lost personal data on about 157,000 customers through SQL injection on old web pages. Injection has been on every OWASP Top 10 since the first one.",
  quiz: { q: "What actually stops SQL injection?", options: ["Removing quote marks from input", "Parameterised queries", "Hiding the error messages"], answer: 1, why: "Placeholders keep the query and the data separate, so input can never become code. The others are partial or break real users." },
});
function doLogin(ctx) {
  const s = ctx.state; s.tries++; ctx.stat("tries", String(s.tries));
  const r = sqlLogin(ctx, s.email, s.pw); s.login = r;
  if (r.error) { s.errs++; ctx.stat("errs", String(s.errs), ctx.fixed("hideerr") ? "" : "red"); ctx.log(`The query broke: ${esc(r.error)}. ${ctx.fixed("hideerr") ? "" : "The error page says so, which tells Mallory her quote got through."}`, "mal"); }
  else if (r.blocked) ctx.log(r.blocked, "good");
  else if (!r.rows.length) ctx.log("Wrong email or password.", "info");
  else {
    const [, name, role] = r.rows[0]; ctx.stat("who", name, name === "Mallory" ? "" : "red");
    if (name === "Mallory") ctx.log("Mallory signed in to her own account.", "info");
    else if (ctx.phase === "attack") {
      ctx.log(`Signed in as <b>${esc(name)}</b> (${esc(role)}) without knowing the password.`, "bad");
      ctx.breached(`<p><b>Mallory is signed in as the owner.</b> Her quote mark closed the email early, and <code>--</code> told the database to ignore the rest of the line. The rest of the line was the password check.</p><p>The database ran exactly what it was given. The server had glued Mallory's text into the code. Try the <b>Search</b> tab next: the same mistake leaks the whole users table.</p>`);
    } else ctx.log(`Signed in as ${esc(name)}.`, name === "Mallory" || name === "Siobhán" ? "info" : "bad");
  }
  ctx.render();
}
function doSearch(ctx) {
  const s = ctx.state; s.tries++; ctx.stat("tries", String(s.tries));
  const r = sqlSearch(ctx, s.q); s.search = r;
  if (r.error) { s.errs++; ctx.stat("errs", String(s.errs), "red"); ctx.log(`Search broke the query: ${esc(r.error)}.`, "mal"); }
  else if (r.rows) {
    const leaked = r.rows.filter((x) => String(x[0]).includes("@"));
    if (leaked.length) {
      ctx.stat("rows", String(leaked.length), "red");
      ctx.log(`The search results now list <b>${leaked.length} emails and passwords</b>.`, "bad");
      if (ctx.phase === "attack") ctx.breached(`<p><b>The search box just printed the users table.</b> Mallory closed the search text with a quote, then glued a second question on with UNION. Same number of columns, so the shop showed the answers as if they were beans.</p><p>Look at the query panel: everything in red is Mallory's text, acting as code.</p>`);
    } else ctx.log(`Search found ${r.rows.length} beans.`, "info");
  }
  ctx.render();
}

/* ===================== 7. XSS ===================== */
const isScripty = (t) => /<\s*script|\bon\w+\s*=|javascript:/i.test(t);
const isMarkup = (t) => /<\s*(form|input|div|iframe|a|style)\b/i.test(t);
const stripTags = (t) => t.replace(/<[^>]*>/g, "").trim();
function xssOutcome(ctx, text) {
  const esc_ = ctx.fixed("escape"), csp = ctx.fixed("csp"), bs = ctx.fixed("blockscript");
  if (bs && /<\s*script/i.test(text)) return { rejected: true };
  if (esc_) return { text: true };
  if (isScripty(text)) return csp ? { blockedByCsp: true } : { ran: true, stoleCookie: !ctx.fixed("httponly") };
  if (isMarkup(text)) return { fakeForm: true };
  return { html: true };
}
LESSONS.push({
  id: "reviews", n: 7, group: "secrets", code: "A05:2025", risk: "Injection (cross-site scripting)",
  title: "The review that runs", sub: "Cross-site scripting (XSS)",
  intro: ["Customers can review beans. The shop puts each review straight into the product page, as HTML, so people can use bold text.", "HTML can contain code. If Mallory's review contains code, it runs in the browser of everyone who reads it, as them."],
  terms: [["XSS", "Cross-site scripting: getting your code to run inside other people's view of a website."], ["Escaping", "Turning < into &lt; and similar, so the browser shows the characters instead of obeying them."], ["Cookie", "A small note the browser keeps for a site. The sign-in cookie is what keeps you signed in."]],
  job: "Post a review that runs code in Priya's browser. Then make reviews display as plain text.",
  how: `<ol><li>Write a review on the <b>Product page</b>. Try <code>&lt;b&gt;Lovely&lt;/b&gt;</code> first.</li><li>Then try one of the code chips, and press <b>Post review</b>.</li><li>Press <b>Priya opens the page</b> to see what happens on her side.</li></ol>`,
  hints: ["Anything between &lt;script&gt; tags is a program. Where does it run when Priya reads the review?", "Click the &lt;img onerror…&gt; chip, post it, then press Priya opens the page."],
  start: "<p>The Kenya AA page has three nice reviews. Mallory adds one. Then Priya, who is signed in, opens the same page to decide what to buy.</p>",
  stats: [{ k: "ran", label: "Scripts run in visitors' browsers", v: "0" }, { k: "cookies", label: "Sign-in cookies stolen", v: "0" }, { k: "posted", label: "Reviews posted", v: "3" }, { k: "views", label: "Page views", v: "0" }],
  init(ctx) { Object.assign(ctx.state, { draft: "<b>Lovely</b> and fruity", reviews: [{ by: "Ana", text: "Best Kenya I've had. Juicy." }, { by: "Marco", text: "Great as espresso. <b>Strong</b>." }, { by: "Lee", text: "Arrived fast, smells amazing." }], priya: null, ran: 0, cookies: 0, views: 0 }); },
  tabs: [
    { id: "product", label: "Product page", render(el, ctx) {
      const s = ctx.state;
      browserWin(el, ctx, { url: () => SHOP + "/beans/kenya-aa", nav: () => {}, go: () => `${shopHead("Mallory")}<h2>Kenya AA, 250 g · $16.00</h2><h4 style="margin:12px 0 4px">Reviews</h4>${s.reviews.map((r) => `<div class="review"><div class="by">${esc(r.by)}</div><span class="raw">${esc(r.text)}</span></div>`).join("")}
        <div class="field" style="margin-top:12px"><label>Your review</label><textarea id="rv" rows="2" class="mono" spellcheck="false">${esc(s.draft)}</textarea></div>
        <div>${["<b>Lovely</b> and fruity", "<script>steal(document.cookie)</script>", "<img src=x onerror=\"steal(document.cookie)\">", "<div>Session expired. Enter your password: <input></div>"].map((x) => `<button class="chip code" data-r="${esc(x)}">${esc(x)}</button>`).join("")}</div>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-b btn-sm" id="post">Post review</button><button class="btn btn-line btn-sm" id="priya">Priya opens the page</button></div>
        <p class="small muted" style="margin:10px 0 0">Mallory's own view shows the raw text so you can see what was saved. <code>steal()</code> stands in for a few lines that send data to Mallory.</p>`,
        after(w) {
          $$(".chip", w).forEach((c) => (c.onclick = () => { $("#rv", w).value = c.dataset.r; s.draft = c.dataset.r; }));
          $("#post", w).onclick = () => { s.draft = $("#rv", w).value; postReview(ctx, s.draft); };
          $("#priya", w).onclick = () => priyaVisits(ctx);
        } });
    } },
    { id: "priya", label: "Priya's browser", render(el, ctx) {
      const s = ctx.state;
      if (!s.priya) { el.innerHTML = `<div class="center-msg">Priya hasn't opened the page yet. Post a review, then press <b>Priya opens the page</b>.</div>`; return; }
      browserWin(el, ctx, { who: "Priya's browser", url: () => SHOP + "/beans/kenya-aa", nav: () => {}, go: () => `${shopHead("Priya")}<h2>Kenya AA, 250 g · $16.00</h2><h4 style="margin:12px 0 4px">Reviews</h4>${s.reviews.map((r) => {
        const o = xssOutcome(ctx, r.text);
        let body;
        if (o.text) body = esc(r.text);
        else if (o.ran) body = `${esc(stripTags(r.text)) || "<span class='muted'>(nothing visible)</span>"}<br><span class="ran">⚡ Code ran in Priya's browser${o.stoleCookie ? ": her sign-in cookie was sent to Mallory" : ". It couldn't read the cookie, but it placed an order as Priya"}</span>`;
        else if (o.blockedByCsp) body = `${esc(stripTags(r.text)) || "<span class='muted'>(nothing visible)</span>"} <span class="pill green">script blocked by the browser's security policy</span>`;
        else if (o.fakeForm) body = `<div class="card leak" style="margin:4px 0">Session expired. Enter your password: <input style="border:1px solid #ccc;border-radius:6px;padding:3px 6px" placeholder="looks real"></div><span class="small" style="color:var(--red)">Drawn by Mallory's HTML. Whatever Priya types goes to Mallory.</span>`;
        else body = esc(r.text).replace(/&lt;(\/?)b&gt;/g, "<$1b>").replace(/&lt;[^&]*?&gt;/g, "");
        return `<div class="review"><div class="by">${esc(r.by)}</div>${body}</div>`;
      }).join("")}` });
    } },
    { id: "source", label: "What the server sent", render(el, ctx) {
      const s = ctx.state, last = s.reviews[s.reviews.length - 1];
      const out = ctx.fixed("escape") ? esc(last.text) : last.text;
      el.innerHTML = `<div class="panel"><h4>Page source, last review</h4><p class="sub">${ctx.fixed("escape") ? "Escaped: the browser shows these characters instead of obeying them." : "Inserted as-is: to the browser, Mallory's text is part of the page, the same as your own code."}</p>
        <div class="q-preview">&lt;div class="review"&gt;\n  &lt;b&gt;${esc(last.by)}&lt;/b&gt;\n  &lt;p&gt;<span class="${ctx.fixed("escape") ? "u" : isScripty(last.text) || isMarkup(last.text) ? "x" : "u"}">${esc(out)}</span>&lt;/p&gt;\n&lt;/div&gt;</div></div>`;
    } },
    { id: "code", label: "Server code", render(el, ctx) {
      el.innerHTML = `<div class="panel"><h4>The product page template</h4>${codeView(`
  {{#each reviews}}
    <div class="review">
      <b>{{ author }}</b>
-     <p>{{{ text }}}</p>      // three braces: insert as raw HTML
+     <p>{{ text }}</p>        // two braces: escaped, shown as text
    </div>
  {{/each}}
+ # response header
+ Content-Security-Policy: script-src 'self'
+ Set-Cookie: session=…; HttpOnly; Secure; SameSite=Lax`, ctx.fixed("escape") || ctx.fixed("csp") || ctx.fixed("httponly") ? "after" : "before")}</div>`;
    } },
  ],
  fixes: [
    { id: "escape", kind: "fix", title: "Escape reviews when putting them in the page", desc: "Use the template's normal escaped output, never “raw HTML”.", why: "Every < becomes &amp;lt;, so the browser shows Mallory's tags as text. Nothing she writes can become part of the page." },
    { id: "csp", kind: "extra", title: "Content Security Policy: only run scripts from the shop's own files", why: "The browser refuses inline scripts and onerror handlers, a great safety net. It doesn't stop plain HTML tricks like a fake password box." },
    { id: "httponly", kind: "extra", title: "Mark the sign-in cookie HttpOnly", why: "Scripts can't read the cookie, so it can't be stolen. But the script still runs as Priya and can click buttons for her." },
    { id: "blockscript", kind: "bad", title: "Reject reviews containing “&lt;script&gt;”", why: "Code can hide in many other places: &lt;img onerror&gt;, &lt;svg onload&gt;, links that start with javascript:. Mallory just switches tag." },
  ],
  async demo(ctx) { const x = "<img src=x onerror=\"steal(document.cookie)\">"; ctx.state.draft = x; ctx.tab("product"); await ctx.sleep(700); postReview(ctx, x); await ctx.sleep(900); priyaVisits(ctx); },
  async replay(ctx) {
    const payloads = [["&lt;script&gt; review", "<script>steal(document.cookie)</script>"], ["&lt;img onerror&gt; review", "<img src=x onerror=\"steal(document.cookie)\">"], ["Fake “session expired” password box", "<div>Session expired. Enter your password: <input></div>"]];
    for (const [label, p] of payloads) {
      const o = xssOutcome(ctx, p);
      const bad = o.ran || o.fakeForm;
      await ctx.attempt(label, !bad, o.rejected ? "rejected when posted." : o.text ? "shown to Priya as plain text." : o.blockedByCsp ? "the browser refused to run it." : "harmless.", o.ran ? (o.stoleCookie ? "ran in Priya's browser and sent her cookie to Mallory." : "ran in Priya's browser and placed an order as her.") : "Priya sees a real-looking password box.");
    }
  },
  won: "<p>Reviews are text again. Mallory can type all the angle brackets she likes; Priya sees them as characters on the page.</p>",
  remember: ["Escape everything you put into a page, according to where it goes. Modern templates do this by default: don't switch it off.", "XSS lets an attacker act as the victim, inside your site, with their permissions.", "Back it up with a Content Security Policy and HttpOnly cookies."],
  real: "In 2005 the “Samy” worm used a stored XSS flaw on MySpace to add over a million friends in about a day. In 2018, British Airways lost card details of about 380,000 bookings to injected script on its payment page.",
  quiz: { q: "A comment box shows text inside the page. What's the core fix for XSS?", options: ["Block the word “script”", "Escape the text when it's put into the page", "Only let signed-in people comment"], answer: 1, why: "Escaping makes the browser display the characters instead of running them. Blocklists miss the many other ways to run code." },
});
function postReview(ctx, text) {
  const s = ctx.state, o = xssOutcome(ctx, text);
  if (o.rejected) { ctx.log("Review rejected: it contains &lt;script&gt;.", "good"); return; }
  s.reviews.push({ by: "Mallory", text }); ctx.stat("posted", String(s.reviews.length));
  ctx.log(`Mallory posted a review: <code>${esc(text.slice(0, 60))}</code>`, isScripty(text) || isMarkup(text) ? "mal" : "info");
  ctx.render();
}
function priyaVisits(ctx) {
  const s = ctx.state; s.priya = true; s.views++; ctx.stat("views", String(s.views));
  let hit = false;
  for (const r of s.reviews) {
    const o = xssOutcome(ctx, r.text);
    if (o.ran) { s.ran++; if (o.stoleCookie) s.cookies++; hit = true; ctx.log(`Priya's browser ran Mallory's review as code${o.stoleCookie ? " and sent her sign-in cookie to Mallory" : ""}.`, "bad"); }
    if (o.fakeForm) { hit = true; ctx.log("Priya sees a fake “session expired” password box, drawn by Mallory's HTML.", "bad"); }
  }
  ctx.stat("ran", String(s.ran), s.ran ? "red" : ""); ctx.stat("cookies", String(s.cookies), s.cookies ? "red" : "");
  if (!hit) ctx.log("Priya read the reviews. Nothing unusual happened.", "info");
  ctx.tab("priya");
  if (hit) ctx.breached(`<p><b>Mallory's review ran as code in Priya's browser.</b> The shop pasted the review into the page as HTML. To the browser, Mallory's text was part of Bean There, so it ran with Priya's permissions.</p><p>With Priya's sign-in cookie, Mallory can be Priya: see her orders, change her address, buy things. Every visitor to this page gets the same treatment.</p>`);
}
