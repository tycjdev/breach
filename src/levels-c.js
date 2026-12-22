/* Lessons 8 to 13, plus library content */
"use strict";

/* ===================== 8. Insecure design ===================== */
const CART0 = () => [{ item: "Ethiopia Yirgacheffe", price: 14, qty: 2 }, { item: "Brazil Santos", price: 12, qty: 1 }];
function cartServer(ctx, lines, coupons) {
  // returns { lines, coupons, total, errors }
  const errors = [];
  let ls = lines.map((l) => ({ ...l, qty: Math.trunc(Number(l.qty) || 0) }));
  if (ctx.fixed("rules")) ls = ls.filter((l) => { if (l.qty < 1 || l.qty > 20) { errors.push(`${l.item}: quantity must be 1 to 20.`); return false; } return true; });
  let cs = coupons.slice();
  if (ctx.fixed("once") && cs.length > 1) { errors.push("WELCOME5 can only be used once per customer."); cs = cs.slice(0, 1); }
  const sub = ls.reduce((a, l) => a + l.price * l.qty, 0);
  let total = sub - 5 * cs.length;
  if (ctx.fixed("rules") && total < 0) total = 0;
  return { lines: ls, coupons: cs, sub, total, errors };
}
LESSONS.push({
  id: "coupons", n: 8, group: "rules", code: "A06:2025", risk: "Insecure Design",
  title: "The coupon that never ends", sub: "Flaws in the plan, not the code",
  intro: ["Marketing asked for a welcome coupon: <b>WELCOME5</b>, $5 off. The developer built exactly what was asked. Nobody asked how it could be abused.", "Some holes aren't bugs. The code does what it was designed to do. The design is the problem."],
  terms: [["Insecure design", "A weakness in the plan itself: a missing rule, limit or check that nobody thought of."], ["Business logic", "The shop's rules: prices, discounts, limits, who can do what."], ["Threat modelling", "Sitting down before you build and asking “how could someone misuse this?”"]],
  job: "Get the shop to owe Mallory money. Then add the rules the design forgot.",
  how: `<ol><li>Apply <b>WELCOME5</b>. Then apply it again. And again.</li><li>Or set a quantity to a negative number, like <code>-3</code>.</li><li>Press <b>Place order</b>.</li></ol>`,
  hints: ["Does anything stop the same coupon twice? Or a quantity below one?", "Type -3 as the Brazil quantity, apply WELCOME5 three times, then place the order."],
  start: "<p>Mallory has two bags of Ethiopia and one of Brazil in her cart. She has a welcome coupon. She wonders what “welcome” means to the shop.</p>",
  stats: [{ k: "total", label: "Order total", v: "$40.00" }, { k: "used", label: "Coupons applied", v: "0" }, { k: "lost", label: "Money lost this weekend", v: "$0" }, { k: "orders", label: "Orders placed", v: "0" }],
  init(ctx) { Object.assign(ctx.state, { lines: CART0(), coupons: [], code: "WELCOME5", result: null, lost: 0, orders: 0, msgs: [] }); },
  tabs: [
    { id: "cart", label: "Cart", render(el, ctx) {
      const s = ctx.state, r = cartServer(ctx, s.lines, s.coupons);
      ctx.stat("total", money(r.total), r.total < 0 ? "red" : ""); ctx.stat("used", String(r.coupons.length), r.coupons.length > 1 ? "red" : "");
      browserWin(el, ctx, { url: () => SHOP + "/cart", nav: () => {}, go: () => `${shopHead("Mallory")}<h2>Your cart</h2><table><tr><th>Item</th><th>Price</th><th style="width:110px">Quantity</th><th>Line</th></tr>${s.lines.map((l, i) => `<tr><td>${esc(l.item)}</td><td>${money(l.price)}</td><td><input type="number" data-i="${i}" class="qty mono" value="${esc(l.qty)}" style="width:80px;border:1px solid #d1d5db;border-radius:6px;padding:4px 6px"></td><td class="${l.qty < 0 ? "cracked" : ""}">${money(l.price * l.qty)}</td></tr>`).join("")}
        ${r.coupons.map(() => `<tr><td>WELCOME5</td><td></td><td></td><td>−$5.00</td></tr>`).join("")}<tr><th colspan="3">Total</th><th class="${r.total < 0 ? "cracked" : ""}">${money(r.total)}</th></tr></table>
        ${r.errors.length ? `<div class="card" style="background:var(--green-soft)">${r.errors.map(esc).join("<br>")}</div>` : ""}
        <div style="display:flex;gap:8px;margin-top:10px;align-items:center"><input id="cc" class="mono" value="${esc(s.code)}" style="border:1px solid #d1d5db;border-radius:8px;padding:7px 10px;width:140px"><button class="btn btn-line btn-sm" id="apply">Apply coupon</button><span class="sp" style="flex:1"></span><button class="btn btn-b btn-sm" id="place">Place order</button></div>
        ${s.result ? `<div class="card ${s.result.bad ? "leak" : ""}" style="margin-top:10px">${s.result.html}</div>` : ""}`,
        after(w) {
          $$(".qty", w).forEach((q) => (q.onchange = () => { s.lines[+q.dataset.i].qty = Number(q.value); ctx.render(); }));
          $("#apply", w).onclick = () => { const c = $("#cc", w).value.trim().toUpperCase(); s.code = c; if (c !== "WELCOME5") { ctx.log("Unknown coupon.", "info"); return; } s.coupons.push(c); ctx.log(`WELCOME5 applied (${s.coupons.length}×).`, s.coupons.length > 1 ? "mal" : "info"); ctx.render(); };
          $("#place", w).onclick = () => placeCart(ctx);
        } });
    } },
    { id: "design", label: "The design doc", render(el, ctx) {
      el.innerHTML = `<div class="panel"><h4>Feature: welcome coupon</h4><p class="sub">Written in March. Everything here was built exactly as described.</p>
        <div class="req">WHAT: A coupon WELCOME5 gives $5 off.\nWHO: New customers.\nWHERE: Coupon box in the cart.\nDONE WHEN: Typing WELCOME5 takes $5 off the total.${ctx.fixed("rules") || ctx.fixed("once") || ctx.fixed("threat") ? `\n\n<b>ABUSE CASES (added)</b>${ctx.fixed("once") ? "\n- Same coupon twice → one use per customer, checked on the server." : ""}${ctx.fixed("rules") ? "\n- Odd quantities → 1 to 20 only. Total never below $0." : ""}${ctx.fixed("threat") ? "\n- Fake new accounts → coupon needs a first order with a card the shop hasn't seen." : ""}` : ""}</div>
        <p class="small muted" style="margin:10px 0 0">Notice what's missing: how many times? Per person or per order? What if the total goes below zero? What counts as “new”?</p></div>`;
    } },
  ],
  fixes: [
    { id: "rules", kind: "fix", title: "Write the shop's rules down and enforce them on the server", desc: "Quantity 1 to 20; a total can never go below zero.", why: "These rules were always true for the business. They just never made it into the design, so the code never checked them." },
    { id: "once", kind: "fix", title: "Tie each coupon to a customer: one use each, checked on the server", why: "The coupon now means what marketing meant: once, per person." },
    { id: "threat", kind: "fix", title: "Threat-model new features: ask “how could someone abuse this?” before building", why: "That's how you'd catch the next trick, throwaway accounts, before it costs money. The answer here: the coupon needs a first order with a card the shop hasn't seen." },
    { id: "limits", kind: "extra", title: "Limit how fast one account can try coupon codes", why: "Stops bots guessing codes. Useful, but it doesn't fix rules that were never there." },
    { id: "html", kind: "bad", title: "Add min=\"1\" to the quantity box in the page", why: "That's a check in the browser. Mallory edits the request, as in lesson 0." },
    { id: "support", kind: "bad", title: "Refund mistakes when customers report them", why: "Mallory won't report it. You find out from the accounts at the end of the month." },
  ],
  async demo(ctx) { const s = ctx.state; s.lines[1].qty = -3; ctx.render(); await ctx.sleep(700); for (let i = 0; i < 3; i++) { s.coupons.push("WELCOME5"); ctx.render(); await ctx.sleep(400); } placeCart(ctx); },
  async replay(ctx) {
    const s = ctx.state;
    s.lines = CART0(); s.lines[1].qty = -3; s.coupons = []; let r = cartServer(ctx, s.lines, s.coupons); ctx.render();
    await ctx.attempt("Quantity −3 on Brazil Santos", r.total >= 0 && !r.lines.some((l) => l.qty < 0), "“quantity must be 1 to 20”.", `the total drops to ${money(r.total)}.`);
    s.lines = CART0(); s.coupons = ["WELCOME5", "WELCOME5", "WELCOME5", "WELCOME5", "WELCOME5"]; r = cartServer(ctx, s.lines, s.coupons); ctx.render();
    await ctx.attempt("WELCOME5 applied five times", r.coupons.length <= 1, "only the first one counts.", `$${5 * r.coupons.length} off a $40 order.`);
    await ctx.attempt("40 throwaway accounts, WELCOME5 on each", ctx.fixed("threat"), "each one needs a card the shop hasn't seen.", "$200 off, one email address at a time.");
    s.coupons = [];
  },
  won: "<p>The coupon now does what the business meant, not just what was written down. And the design doc has a new section: abuse cases.</p>",
  remember: ["Some holes are in the plan, not the code. Fixing code won't find them; thinking about abuse will.", "For every feature, ask: how many times, by whom, and what if the numbers are weird?", "Write the business rules down and enforce them on the server."],
  real: "Coupon and loyalty abuse is a whole industry: bots that create accounts, stack discounts and resell points. Retailers routinely report losses from promotions that worked exactly as designed.",
  quiz: { q: "Why can't code review alone catch insecure design?", options: ["Because reviewers are too slow", "Because the code may do exactly what the design says; the missing rule was never written", "Because design flaws only happen in old code"], answer: 1, why: "If nobody decided “one coupon per customer”, the code is correct and the shop still loses money. Threat modelling catches it." },
});
function placeCart(ctx) {
  const s = ctx.state, r = cartServer(ctx, s.lines, s.coupons);
  s.orders++; ctx.stat("orders", String(s.orders));
  const abusive = r.total < 0 || r.coupons.length > 1 || r.lines.some((l) => l.qty < 0);
  if (abusive) {
    s.lost += Math.round((40 - r.total) * 120); ctx.stat("lost", "$" + fmt(s.lost), "red");
    s.result = { bad: true, html: r.total < 0 ? `<b>Order placed.</b> Total ${money(r.total)}: the shop refunds <b>${money(-r.total)}</b> to Mallory's card.` : `<b>Order placed</b> for ${money(r.total)}, with ${r.coupons.length} coupons.` };
    ctx.log(`Order placed with total ${money(r.total)}. A bot repeats this all weekend.`, "bad");
    ctx.render();
    ctx.breached(`<p><b>The shop paid Mallory to take its coffee.</b> Nothing crashed and no code was “broken”. The coupon worked as written, and a negative quantity is just a number.</p><p>Open <b>The design doc</b>. The rules Mallory used were never written down, so nobody built them.</p>`);
  } else { s.result = { bad: false, html: `Order placed: ${money(r.total)}.` }; ctx.log(`Order placed for ${money(r.total)}.`, "info"); ctx.render(); }
}

/* ===================== 9. Authentication failures ===================== */
function stuffing(ctx) {
  const base = 1180;
  let t = base * (ctx.fixed("rate") ? 0.12 : 1) * (ctx.fixed("mfa") ? 0.02 : 1) * (ctx.fixed("leakcheck") ? 0.1 : 1);
  return Math.round(t);
}
LESSONS.push({
  id: "logins", n: 9, group: "rules", code: "A07:2025", risk: "Authentication Failures",
  title: "100,000 stolen passwords", sub: "Credential stuffing and weak logins",
  intro: ["Another website was breached last year. Its list of emails and passwords is for sale. Many people use the same password everywhere.", "Mallory doesn't need to crack anything. She just tries each pair on Bean There's sign-in page. It's called credential stuffing."],
  terms: [["Credential stuffing", "Trying email and password pairs leaked from one site on another, by the thousand."], ["Two-step sign-in", "Also called MFA: a second proof, like a code or a passkey, on top of the password."], ["Rate limiting", "Slowing down or refusing someone who tries too often."], ["Account enumeration", "Finding out which emails have accounts, from the site's own messages."]],
  job: "Run the leaked list against the sign-in page. Then make stolen passwords nearly worthless here.",
  how: `<ol><li>On <b>Forgot password</b>, try two emails and compare the answers.</li><li>On <b>Mallory's bot</b>, press <b>Start</b>.</li></ol>`,
  hints: ["The sign-in page lets the same computer try as many times as it likes, as fast as it likes.", "Open Mallory's bot and press Start."],
  start: "<p>Mallory bought a list of 100,000 email and password pairs, leaked from a fitness app last year. About 3,000 of those emails also shop at Bean There.</p>",
  stats: [{ k: "tried", label: "Pairs tried", v: "0" }, { k: "taken", label: "Accounts taken over", v: "0" }, { k: "locked", label: "Real customers locked out", v: "0" }, { k: "time", label: "Time", v: "0 min" }],
  init(ctx) { Object.assign(ctx.state, { term: [], running: false, forgot: null, femail: "priya@mail.example" }); },
  tabs: [
    { id: "bot", label: "Mallory's bot", render(el, ctx) {
      const s = ctx.state;
      el.innerHTML = `<div class="panel"><h4>stuff.py · 100,000 leaked pairs</h4><p class="sub">Spread across 2,000 rented home internet connections, so it looks like ordinary customers.</p>${termHTML(s.term.length ? s.term : [["d", "$ python stuff.py leaked-fitness.txt https://beanthere.example/signin   (press Start)"]])}
        <button class="btn btn-r btn-sm" id="go" style="margin-top:10px" ${s.running ? "disabled" : ""}>${s.running ? "Running…" : "Start"}</button></div>`;
      $("#go", el).onclick = () => runStuff(ctx, false);
    } },
    { id: "forgot", label: "Forgot password", render(el, ctx) {
      const s = ctx.state, same = ctx.fixed("samemsg");
      const known = (e) => /^(priya|marco|ana|joy|lee|sam)@mail\.example$/i.test(e.trim());
      const msg = s.forgot == null ? "" : same ? "If that email has an account, we've sent a link to reset the password." : known(s.forgot) ? "We've sent a reset link to that address." : "<b>No account with that email.</b>";
      browserWin(el, ctx, { url: () => SHOP + "/forgot", nav: () => {}, go: () => `${shopHead("")}<h2>Forgot your password?</h2><div class="field"><label>Email</label><input id="fe" class="mono" value="${esc(s.femail)}"></div><div>${["priya@mail.example", "nobody@mail.example"].map((x) => `<button class="chip code" data-e="${x}">${x}</button>`).join("")}</div><button class="btn btn-b btn-sm" id="fs" style="margin-top:8px">Send reset link</button>${msg ? `<div class="card" style="margin-top:10px">${msg}</div>` : ""}`,
        after(w) { $$(".chip", w).forEach((c) => (c.onclick = () => ($("#fe", w).value = c.dataset.e))); $("#fs", w).onclick = () => { s.femail = $("#fe", w).value; s.forgot = s.femail; ctx.log(same ? "Same answer either way." : known(s.forgot) ? `Mallory learned that ${esc(s.forgot)} has an account.` : "Mallory learned that address has no account.", same ? "good" : "mal"); ctx.render(); }; } });
      el.insertAdjacentHTML("beforeend", `<div class="panel"><h4>Two different answers</h4><p class="sub" style="margin:0">If the page answers differently for real and unknown emails, Mallory can trim her list to just your customers first. Fewer tries, less noise.</p></div>`);
    } },
  ],
  fixes: [
    { id: "rate", kind: "fix", title: "Slow down repeated failures, per account and per network, and flag bot-like traffic", why: "Each failed try makes the next one wait longer. Bots spread over many connections still get through slowly, which is why it works best with two-step sign-in." },
    { id: "mfa", kind: "fix", title: "Offer two-step sign-in (a code or passkey) and ask everyone to turn it on", why: "A stolen password alone no longer opens the account. This is the biggest single win against stuffing." },
    { id: "leakcheck", kind: "extra", title: "Check passwords against known leaks; ask for a reset when they match", why: "Most stuffed passwords are, by definition, already leaked. Catching them removes much of the risk." },
    { id: "samemsg", kind: "fix", title: "Give the same answer whether or not an email has an account", why: "Mallory can't sort her list into “customers” and “not customers” any more." },
    { id: "complex", kind: "bad", title: "Require a capital letter, a number and a symbol", why: "“Password1!” passes. And it doesn't matter how complex a password is if it was leaked from another site." },
    { id: "lockout", kind: "harm", title: "Lock an account for good after 3 wrong passwords", why: "Mallory's bot tries every email, so thousands of real customers get locked out. Attackers use this on purpose." },
  ],
  async demo(ctx) { await runStuff(ctx, false); },
  async replay(ctx) {
    await runStuff(ctx, true);
    const taken = stuffing(ctx);
    await ctx.attempt("100,000 leaked pairs", taken < 10, `only ${taken} accounts opened, and those owners get an alert.`, `${fmt(taken)} accounts taken over.`);
    await ctx.attempt("10,000 guesses against Priya's account", ctx.fixed("rate") || ctx.fixed("mfa"), ctx.fixed("mfa") ? "even a right guess needs her code." : "after a few tries, each guess waits minutes.", "guessed in an hour: sunshine1.");
    await ctx.attempt("Sort the list using “Forgot password”", ctx.fixed("samemsg"), "the page answers the same way for everyone.", "the page says which emails are customers.");
    if (ctx.fixed("lockout")) ctx.sideEffect("2,950 real customers are locked out of their accounts this morning. Support is flooded.");
  },
  won: "<p>The leaked list is now mostly useless here. Passwords alone don't open accounts, bots are slowed to a crawl, and the site no longer tells Mallory who shops with you.</p>",
  remember: ["Assume your customers' passwords have leaked somewhere. Build so a password alone isn't enough.", "Two-step sign-in (codes, passkeys) stops most account takeovers.", "Slow down repeated failures instead of locking accounts for good, and don't reveal which emails exist."],
  real: "Credential stuffing is constant. In 2023 the genetics company 23andMe said attackers logged into about 14,000 accounts with reused passwords, and through a sharing feature reached data on millions more.",
  quiz: { q: "Which does most to stop credential stuffing?", options: ["Longer password rules", "Two-step sign-in plus slowing down repeated failures", "Locking accounts forever after 3 tries"], answer: 1, why: "The passwords are already leaked, so rules about their shape don't help. A second step and rate limits do, without locking real people out." },
});
async function runStuff(ctx, replay) {
  const s = ctx.state; if (s.running) return;
  s.running = true; s.term = [["d", "$ python stuff.py leaked-fitness.txt https://beanthere.example/signin"]];
  if (!replay) ctx.tab("bot");
  const total = stuffing(ctx), lock = ctx.fixed("lockout");
  const steps = 6;
  for (let i = 1; i <= steps; i++) {
    const tried = Math.round(100000 * i / steps), taken = Math.round(total * i / steps);
    s.term.push([taken ? "r" : "g", `${fmt(tried).padStart(7)} tried   ${fmt(taken).padStart(5)} opened${ctx.fixed("rate") ? "   (slowed)" : ""}${ctx.fixed("mfa") ? "   (code asked)" : ""}`]);
    ctx.stat("tried", fmt(tried)); ctx.stat("taken", fmt(taken), taken ? "red" : "green"); ctx.stat("time", (ctx.fixed("rate") ? i * 140 : i * 6) + " min");
    if (lock) ctx.stat("locked", fmt(Math.round(2950 * i / steps)), "red");
    ctx.render(); await ctx.sleep(replay ? 250 : 420);
  }
  s.term.push([total ? "y" : "g", `done: ${fmt(total)} accounts opened`]);
  s.running = false; ctx.render();
  if (!replay) {
    ctx.log(`Bot finished: <b>${fmt(total)} customer accounts</b> opened with leaked passwords.`, "bad");
    ctx.breached(`<p><b>${fmt(total)} accounts taken over, and Mallory never cracked a thing.</b> These customers used the same password on the fitness app. The shop let one bot try 100,000 times and asked for nothing but a password.</p><p>Each account has a saved address and order history, and can buy coffee with the customer's saved card.</p>`);
  }
}

/* ===================== 10. Integrity: the cookie ===================== */
const b64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/=+$/, "");
const unb64 = (s) => { try { return decodeURIComponent(escape(atob(s))); } catch (e) { return null; } };
const COOKIE0 = '{"user":"mallory","role":"customer","exp":"2026-12-22"}';
function sigOf(payload) { return fakeHex("secret-only-the-server-knows" + payload, 16); }
function readCookie(ctx) {
  const s = ctx.state, sign = ctx.fixed("sign");
  const payload = b64(s.json);
  if (sign && s.json !== COOKIE0 && !s.signedOk) return { bad: "The signature doesn't match. You've been signed out." };
  let data; try { data = JSON.parse(s.json); } catch (e) { return { bad: "Couldn't read the cookie." }; }
  if (ctx.fixed("serverrole") && data.role !== "customer" && data.user === "mallory") data = { ...data, role: "customer", note: "role looked up in the database" };
  return { data, payload };
}
LESSONS.push({
  id: "cookie", n: 10, group: "trust", code: "A08:2025", risk: "Software or Data Integrity Failures",
  title: "The cookie that says admin", sub: "Trusting data nobody checked",
  intro: ["When Mallory signs in, the shop gives her browser a cookie that says who she is: her name and her role, written in a format called Base64.", "Base64 looks scrambled, but it isn't secret or locked. Anyone can turn it back into text, change it, and turn it back again."],
  terms: [["Integrity", "Knowing that data or code hasn't been changed since someone you trust made it."], ["Base64", "A way to write any data using plain letters and digits. It's packaging, not protection."], ["Signature", "A short code made from the data plus a secret. Change one letter of the data and the signature no longer matches."]],
  job: "Make yourself an admin by editing your cookie. Then make the shop notice any change.",
  how: `<ol><li>Open <b>Mallory's dev tools</b>. The cookie is decoded for you.</li><li>Change <code>"customer"</code> to <code>"admin"</code> and press <b>Save cookie</b>.</li><li>In the <b>Shop</b> tab, go to <code>/admin</code>.</li></ol>`,
  hints: ["The server reads the role from the cookie. Who wrote the cookie last?", "Change customer to admin in the box, save, then visit /admin."],
  start: "<p>Mallory signs in and opens dev tools out of habit. The cookie called <code>session</code> is a long string of letters. She pastes it into a Base64 decoder.</p>",
  stats: [{ k: "role", label: "Role the shop sees", v: "customer" }, { k: "edits", label: "Cookie edits", v: "0" }, { k: "admin", label: "Staff pages opened", v: "0" }, { k: "sig", label: "Signature check", v: "none" }],
  init(ctx) { Object.assign(ctx.state, { json: COOKIE0, url: SHOP + "/account", edits: 0, admin: 0, signedOk: false }); },
  tabs: [
    { id: "tools", label: "Mallory's dev tools", render(el, ctx) {
      const s = ctx.state, sign = ctx.fixed("sign"), p = b64(s.json);
      const shown = ctx.fixed("b64twice") ? b64(p) : p;
      el.innerHTML = `<div class="panel"><h4>Application · Cookies · beanthere.example</h4><p class="sub">The raw value, then the same thing decoded.</p>
        <div class="cookie">session = <span class="p">${esc(shown)}</span>${sign ? `.<span class="sg">${s.json === COOKIE0 ? sigOf(b64(COOKIE0)) : sigOf(b64(COOKIE0))}</span>` : ""}</div>
        <div class="field" style="margin-top:12px"><label>Decoded${ctx.fixed("b64twice") ? " (twice)" : ""}</label><textarea id="cj" rows="3" class="mono" spellcheck="false">${esc(s.json)}</textarea></div>
        <div style="display:flex;gap:8px"><button class="btn btn-r btn-sm" id="save">Save cookie</button><button class="btn btn-line btn-sm" id="reset">Put it back</button></div>
        ${sign ? `<p class="small muted" style="margin:10px 0 0">The part after the dot is the signature. Mallory can change the data, but she can't make a matching signature without the server's secret.</p>` : `<p class="small muted" style="margin:10px 0 0">Nothing after the data. The server will believe whatever this says.</p>`}</div>`;
      $("#save", el).onclick = () => { s.json = $("#cj", el).value.trim(); s.signedOk = false; s.edits++; ctx.stat("edits", String(s.edits), "red"); ctx.log(`Mallory edited her cookie to <code>${esc(s.json)}</code>.`, "mal"); ctx.render(); };
      $("#reset", el).onclick = () => { s.json = COOKIE0; ctx.render(); };
    } },
    { id: "shop", label: "Shop", render(el, ctx) {
      const s = ctx.state;
      browserWin(el, ctx, { url: () => s.url, nav: (u) => { s.url = u; visitCookie(ctx); ctx.render(); }, go: (u) => {
        const r = readCookie(ctx);
        if (r.bad) return `${shopHead("")}<div class="card" style="background:var(--green-soft)">${esc(r.bad)}</div>`;
        const d = r.data;
        if (/\/admin\s*$/.test(u)) {
          if (d.role === "admin") return `${shopHead(d.user)}<h2>Staff tools</h2><div class="card leak"><table><tr><td>Refund any order</td><td><u>open</u></td></tr><tr><td>Export all customers</td><td><u>3,118 rows</u></td></tr><tr><td>Change prices</td><td><u>open</u></td></tr></table></div>`;
          return `${shopHead(d.user)}<h2>Staff only</h2><p class="muted">Your account can't open this page.${d.note ? " (" + esc(d.note) + ")" : ""}</p>`;
        }
        if (/\/account\s*$/.test(u)) return `${shopHead(d.user)}<h2>Account</h2><div class="card ${d.user !== "mallory" ? "leak" : ""}">Name: <b>${esc(d.user)}</b><br>Role: ${esc(d.role)}<br>${d.user === "priya" ? "Address: 14 Linden Ave · Saved card ending 1111" : "Address: 7 Quiet Lane"}</div>`;
        return `${shopHead(d.user)}<h2>Page not found</h2><p class="muted">Try <code>/account</code> or <code>/admin</code>.</p>`;
      } });
      el.insertAdjacentHTML("beforeend", `<div class="panel"><h4>Pages to try</h4><p class="sub" style="margin:0 0 6px">Or type them in the address bar.</p><button class="chip code" data-u="/account">/account</button><button class="chip code" data-u="/admin">/admin</button></div>`);
      $$(".panel .chip[data-u]", el).forEach((c) => (c.onclick = () => { s.url = SHOP + c.dataset.u; visitCookie(ctx); ctx.render(); }));
    } },
    { id: "code", label: "Server code", render(el, ctx) {
      el.innerHTML = `<div class="panel"><h4>Reading the session cookie</h4>${codeView(`
  function currentUser(req) {
-   return JSON.parse(base64decode(req.cookies.session))   // whatever the browser says
+   const [data, sig] = req.cookies.session.split('.')
+   const expected = hmacSha256(process.env.SESSION_SECRET, data)
+   if (!timingSafeEqual(sig, expected)) throw new SignedOut()  // changed? reject it
+   return JSON.parse(base64decode(data))
  }`, ctx.fixed("sign") ? "after" : "before")}<p class="small muted" style="margin:10px 0 0">Most web frameworks do this for you with “signed” or server-side sessions. The mistake is building your own and skipping the check.</p></div>`;
    } },
  ],
  fixes: [
    { id: "sign", kind: "fix", title: "Sign the cookie with a secret only the server knows, and reject any that don't match", desc: "Or keep the session on the server and give the browser just a random ID.", why: "Any change, even one letter, breaks the signature. The server can now trust that it wrote the cookie itself." },
    { id: "serverrole", kind: "extra", title: "Look up the role in the database on every staff request", why: "Stops the admin trick, and it's good practice. But the cookie still says who you are, so changing “mallory” to “priya” still works." },
    { id: "b64twice", kind: "bad", title: "Base64 the cookie twice", why: "Packaging inside packaging. Mallory decodes twice." },
    { id: "jskey", kind: "bad", title: "Encrypt the cookie with a key written in the page's JavaScript", why: "The page is on Mallory's computer, so the key is too." },
    { id: "updates", kind: "extra", title: "Also sign your software updates and build files, and check them before installing", why: "The same idea for code: only run what you can prove came from you. It's what A08 is mostly about in real companies." },
  ],
  async demo(ctx) { const s = ctx.state; ctx.tab("tools"); await ctx.sleep(500); s.json = '{"user":"mallory","role":"admin","exp":"2026-12-22"}'; s.edits++; ctx.stat("edits", "1", "red"); ctx.render(); await ctx.sleep(900); ctx.tab("shop"); s.url = SHOP + "/admin"; ctx.render(); await ctx.sleep(500); visitCookie(ctx); ctx.render(); },
  async replay(ctx) {
    const s = ctx.state; ctx.tab("shop");
    const tries = [["Role changed to admin", '{"user":"mallory","role":"admin","exp":"2026-12-22"}', "/admin", (d) => d.role === "admin"], ["User changed to priya", '{"user":"priya","role":"customer","exp":"2026-12-22"}', "/account", (d) => d.user === "priya"], ["Expiry pushed to 2030", '{"user":"mallory","role":"customer","exp":"2030-01-01"}', "/account", (d) => d.exp === "2030-01-01"]];
    for (const [label, json, path, worked] of tries) {
      s.json = json; s.signedOk = false; s.url = SHOP + path; const r = readCookie(ctx); ctx.render();
      const bad = !r.bad && worked(r.data);
      await ctx.attempt(label, !bad, r.bad ? "signature mismatch, signed out." : "the database says she's a customer.", path === "/admin" ? "staff tools opened." : label.includes("priya") ? "Priya's account, address and saved card." : "a cookie that never expires.");
    }
    s.json = COOKIE0;
  },
  won: "<p>The cookie is now sealed. Mallory can still read it, but any change breaks the seal and the shop signs her out.</p>",
  remember: ["Never trust data that came back from the browser unless you can prove it's unchanged: sign it, or keep it on the server.", "Encoding (Base64) is not encryption, and neither is a signature by itself secret: it only proves who wrote it.", "The same rule applies to code: verify signatures on updates, packages and build steps."],
  real: "In 2020, attackers tampered with SolarWinds' build system so its signed, official update carried a backdoor to about 18,000 customers. Integrity checks have to cover how software is built, not only how it's downloaded.",
  quiz: { q: "A cookie looks like random letters. Is it safe to trust its contents?", options: ["Yes, it's encrypted", "Only if it's signed and the server checks the signature", "Yes, if it uses Base64"], answer: 1, why: "Random-looking isn't protected. Only a signature checked by the server proves nobody changed it." },
});
function visitCookie(ctx) {
  const s = ctx.state, r = readCookie(ctx);
  ctx.stat("sig", ctx.fixed("sign") ? (r.bad ? "failed" : "ok") : "none", ctx.fixed("sign") ? "green" : "");
  if (r.bad) { ctx.log(`The shop rejected the edited cookie: ${esc(r.bad)}`, "good"); return; }
  ctx.stat("role", r.data.role, r.data.role === "admin" ? "red" : "");
  const u = s.url;
  if (/\/admin\s*$/.test(u) && r.data.role === "admin") {
    s.admin++; ctx.stat("admin", String(s.admin), "red");
    ctx.log("Mallory opened the staff tools: refunds, customer export, prices.", "bad");
    ctx.breached(`<p><b>Mallory is an admin because her cookie says so.</b> The server put her role in the cookie, then believed it every time it came back. It never checked that the cookie was still the one it wrote.</p><p>Try changing <code>"mallory"</code> to <code>"priya"</code> too.</p>`);
  } else if (/\/account\s*$/.test(u) && r.data.user !== "mallory") {
    ctx.log(`The shop thinks Mallory is ${esc(r.data.user)}.`, "bad");
    ctx.breached(`<p><b>Mallory is signed in as Priya</b> by typing her name into a cookie. The server trusted data that had been to the attacker's computer and back.</p>`);
  } else ctx.log(`Visited ${esc(u.replace(SHOP, ""))} as ${esc(r.data.user)} (${esc(r.data.role)}).`, "info");
}

/* ===================== 11. Logging and alerting ===================== */
const DAYS = [
  { d: 1, ev: "6,000 failed sign-ins on staff accounts", kind: "guess" },
  { d: 3, ev: "Joy's staff account signs in from a new country at 3 AM", kind: "login" },
  { d: 4, ev: "3,118 customer records exported", kind: "export" },
  { d: 9, ev: "New admin account “support2” created", kind: "admin" },
  { d: 10, ev: "Logs on the web server deleted", kind: "wipe" },
  { d: 21, ev: "Customers report scam emails that quote their orders", kind: "found" },
];
LESSONS.push({
  id: "alerts", n: 11, group: "trust", code: "A09:2025", risk: "Security Logging & Alerting Failures",
  title: "Nobody noticed", sub: "Logs that nobody reads",
  intro: ["Every attack so far was noisy, if anyone had been listening. Thousands of failed sign-ins. A staff login from a new country. A huge export.", "Bean There keeps a few logs, but nobody gets told when something odd happens. So the attack runs for three weeks."],
  terms: [["Log", "A record of what happened: who did what, when, and from where."], ["Alert", "A message that wakes a person up when the logs show something unusual."], ["Dwell time", "How long attackers are inside before anyone notices."]],
  job: "Replay three weeks of attack and count the days nobody noticed. Then make the shop notice on day one.",
  how: `<ol><li>Press <b>Play the three weeks</b>.</li><li>Watch the timeline. Red days are attack days nobody saw.</li></ol>`,
  hints: ["Look at day 1. Six thousand failed sign-ins. Who was told?", "Just press Play the three weeks."],
  start: "<p>This lesson is told from the shop's side. You'll watch what Mallory did over three weeks, and what the shop saw.</p>",
  stats: [{ k: "day", label: "Day", v: "0" }, { k: "unseen", label: "Attack days unnoticed", v: "0" }, { k: "records", label: "Customer records stolen", v: "0" }, { k: "how", label: "Found out from", v: "–" }],
  init(ctx) { Object.assign(ctx.state, { day: 0, played: false, running: false, rows: [] }); },
  tabs: [
    { id: "time", label: "Timeline", render(el, ctx) {
      const s = ctx.state;
      const bars = Array.from({ length: 21 }, (_, i) => { const day = i + 1, ev = DAYS.find((x) => x.d === day); const cls = !ev || day > s.day ? "" : s.rows.find((r) => r.d === day && r.seen) ? "seen" : "hit"; return `<div class="${cls} ${day === s.day ? "cur" : ""}" style="height:${ev ? 100 : 22}%" title="Day ${day}${ev ? ": " + esc(ev.ev) : ""}"></div>`; }).join("");
      el.innerHTML = `<div class="panel"><h4>Three weeks at Bean There</h4><p class="sub">Tall bars are attack days. Red: nobody noticed. Green: someone was alerted and acted.</p><div class="tl">${bars}</div><div class="tl-lab"><span>Day 1</span><span>Day 21</span></div>
        <table class="deps" style="margin-top:14px"><tr><th>Day</th><th>What Mallory did</th><th>What the shop saw</th></tr>${s.rows.map((r) => `<tr><td>${r.d}</td><td>${esc(r.ev)}</td><td class="${r.seen ? "safe" : "cracked"}">${esc(r.saw)}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">Press play.</td></tr>`}</table>
        <button class="btn btn-r btn-sm" id="play" style="margin-top:12px" ${s.running ? "disabled" : ""}>${s.running ? "Playing…" : "Play the three weeks"}</button></div>`;
      $("#play", el).onclick = () => playWeeks(ctx, false);
    } },
    { id: "logs", label: "What's in the logs", render(el, ctx) {
      const ev = ctx.fixed("logevents"), all = ctx.fixed("logall"), off = ctx.fixed("offsite");
      const lines = [["d", "2026-12-01 02:14:07 GET /beans/kenya-aa 200"], ["d", "2026-12-01 02:14:09 GET /cart 200"]];
      if (ev) lines.push(["y", 'sign-in FAILED user=joy@beanthere.example ip=203.0.113.9 country=?? count=1/6000'], ["y", 'admin EXPORT customers rows=3118 by=joy ip=203.0.113.9']);
      if (all) lines.push(["r", 'POST /signin body={"email":"priya@mail.example","password":"sunshine1"}'], ["r", 'POST /pay body={"card":"4111111111111111","cvc":"123"}']);
      el.innerHTML = `<div class="panel"><h4>access.log ${off ? '<span class="pill green">copied to a separate log service</span>' : '<span class="pill amber">only on the web server</span>'}</h4><p class="sub">${ev ? "Security events are recorded with who, what, when and where." : "Page views only. Failed sign-ins and staff actions aren't recorded at all."}</p>${termHTML(lines)}</div>`;
    } },
  ],
  fixes: [
    { id: "logevents", kind: "fix", title: "Record security events: sign-ins (good and failed), staff actions, data exports", desc: "Who, what, when and from where.", why: "You can't spot what you don't record. These few event types catch almost every attack in this course." },
    { id: "alerts", kind: "fix", title: "Alert a person on unusual events, and have someone ready to act", desc: "Floods of failures, new admins, big exports, new countries.", why: "Logs nobody reads are just storage. An alert on day 1 turns a three-week breach into a blocked attempt." },
    { id: "offsite", kind: "fix", title: "Send logs to a separate service that the web server can add to but never delete", why: "Attackers clean up after themselves. Logs kept somewhere else survive, so you can see what happened." },
    { id: "monthly", kind: "bad", title: "Read through the logs once a month", why: "Better than never, but Mallory works in days. By the time you read, the data is gone." },
    { id: "drills", kind: "extra", title: "Every quarter, run a pretend attack and check the alerts fire", why: "Alerts quietly break. A drill proves they work before you need them." },
    { id: "logall", kind: "harm", title: "Log every request in full, including passwords and card numbers", why: "Now your logs are a treasure chest. Anyone who can read logs, or steal them, gets every customer's secrets (lesson 5)." },
  ],
  async demo(ctx) { await playWeeks(ctx, false); },
  async replay(ctx) {
    await playWeeks(ctx, true);
    const caught = ctx.fixed("logevents") && ctx.fixed("alerts");
    await ctx.attempt("Day 1: 6,000 failed staff sign-ins", caught, "alert at 02:20; the network is blocked and Joy's password reset.", ctx.fixed("alerts") && !ctx.fixed("logevents") ? "nothing was recorded, so there was nothing to alert on." : "recorded, maybe, but nobody was told.");
    await ctx.attempt("Day 4: customer export", caught, "never happened. Mallory was locked out on day 1.", "3,118 records leave the shop.");
    await ctx.attempt("Day 10: Mallory deletes the logs", ctx.fixed("offsite"), "the copy on the log service is untouched.", "the evidence is gone.");
    if (ctx.fixed("logall")) ctx.sideEffect("The logs now contain 40,000 passwords and card numbers in plain text.");
  },
  won: "<p>Day 1, 02:20: an alert, a person, a blocked network. What took three weeks and 3,118 records before now ends in twenty minutes.</p>",
  remember: ["Log security events (sign-ins, failures, staff actions, exports) with who, when and where.", "Alerts turn logs into action. Make sure a person gets them and knows what to do.", "Keep logs where attackers can't delete them, and never log passwords, card numbers or session cookies."],
  real: "In the 2017 Equifax breach, attackers were inside for about 76 days. Investigators reported that a monitoring device had stopped inspecting traffic months earlier because of an expired certificate, and nobody noticed.",
  quiz: { q: "You log every failed sign-in, but nobody looks unless a customer complains. What's missing?", options: ["More detailed logs", "Alerts that tell a person in time, and someone to act on them", "Deleting old logs faster"], answer: 1, why: "Logs are only useful if they lead to action while it still matters." },
});
async function playWeeks(ctx, replay) {
  const s = ctx.state; if (s.running) return;
  s.running = true; s.rows = []; s.day = 0; ctx.tab("time");
  const ev = ctx.fixed("logevents"), al = ctx.fixed("alerts"), off = ctx.fixed("offsite"), mon = ctx.fixed("monthly");
  const caught = ev && al;
  let unseen = 0, records = 0;
  for (const x of DAYS) {
    if (caught && x.d > 1 && x.kind !== "found") continue;
    s.day = x.d;
    let saw, seen = false;
    if (x.kind === "found") { if (caught) break; saw = "Customers tell you. Now you start looking."; }
    else if (caught) { saw = "Alert at 02:20. Blocked within the hour."; seen = true; }
    else if (x.kind === "wipe") saw = off ? "Logs gone on the server, but the separate copy survives." : "Nothing. The evidence is gone.";
    else saw = ev ? "Recorded. Nobody was told." : "Nothing recorded.";
    if (!seen && x.kind !== "found") unseen++;
    if (x.kind === "export" && !caught) records = 3118;
    s.rows.push({ d: x.d, ev: x.ev, saw, seen });
    ctx.stat("day", String(x.d)); ctx.stat("unseen", String(unseen), unseen ? "red" : "green"); ctx.stat("records", fmt(records), records ? "red" : "green");
    ctx.render(); await ctx.sleep(replay ? 300 : 650);
  }
  ctx.stat("how", caught ? "your own alert" : "customers", caught ? "green" : "red");
  if (mon && !caught) ctx.log("The monthly log review is on day 30. Mallory finished on day 9.", "info");
  s.running = false; ctx.render();
  if (!replay) {
    ctx.log("Day 21: you found out from your customers.", "bad");
    ctx.breached(`<p><b>Three weeks, and you found out from customers.</b> Every step was loud: 6,000 failed sign-ins, a staff login from a new country at 3 AM, a 3,118-row export, a brand-new admin. Nothing told a person.</p><p>On day 10 Mallory deleted the logs, so now you can't even see what she took.</p>`);
  }
}

/* ===================== 12. Exceptional conditions ===================== */
LESSONS.push({
  id: "failopen", n: 12, group: "trust", code: "A10:2025", risk: "Mishandling of Exceptional Conditions",
  title: "When the bank doesn't answer", sub: "Failing open, half-done work and chatty errors",
  intro: ["Checkout asks the payment company to charge the card. Usually it answers in a second: approved or declined. Sometimes it doesn't answer at all, or answers nonsense.", "Someone wrote: “if the bank has a problem, don't annoy the customer.” So when anything goes wrong, the order counts as paid."],
  terms: [["Exception", "Something unexpected that stops the normal path: a timeout, a crash, a reply that makes no sense."], ["Fail open / fail closed", "When something breaks, do you allow the action (open) or refuse it (closed)? For money and access, closed."], ["Transaction", "A group of steps that either all happen or none do."]],
  job: "Get free coffee by making the bank slow. Then make the shop fail safely.",
  how: `<ol><li>Choose what the bank answers. Start with <b>Approved</b>, then <b>Declined</b>.</li><li>Now choose <b>No answer (times out)</b> and press <b>Pay</b>.</li></ol>`,
  hints: ["Mallory found a card that her bank always holds for review. The payment company takes 40 seconds; the shop gives up at 30.", "Pick “No answer (times out)” and press Pay."],
  start: "<p>The payment company is reliable, but not perfect. Mallory has noticed that one of her cards makes payments hang for a long time.</p>",
  stats: [{ k: "free", label: "Bags shipped unpaid", v: "0" }, { k: "stock", label: "Ethiopia in stock", v: "12" }, { k: "leaks", label: "Internal details shown", v: "0" }, { k: "paid", label: "Paid orders", v: "0" }],
  init(ctx) { Object.assign(ctx.state, { bank: "approved", result: null, free: 0, stock: 12, leaks: 0, paid: 0 }); },
  tabs: [
    { id: "checkout", label: "Checkout", render(el, ctx) {
      const s = ctx.state;
      browserWin(el, ctx, { url: () => SHOP + "/checkout", nav: () => {}, go: () => `${shopHead("Mallory")}<h2>Checkout · Ethiopia Yirgacheffe · $14.00</h2>
        <div class="field"><label>What will the bank answer? (simulation control)</label><select id="bank">${[["approved", "Approved"], ["declined", "Declined"], ["timeout", "No answer (times out)"], ["garbled", "A garbled reply"]].map(([v, t]) => `<option value="${v}" ${s.bank === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <button class="btn btn-b btn-sm" id="pay">Pay $14.00</button>${s.result ? `<div style="margin-top:12px">${s.result}</div>` : ""}`,
        after(w) { $("#bank", w).onchange = (e) => (s.bank = e.target.value); $("#pay", w).onclick = () => { s.bank = $("#bank", w).value; pay(ctx, s.bank); }; } });
    } },
    { id: "code", label: "Server code", render(el, ctx) {
      el.innerHTML = `<div class="panel"><h4>The checkout code</h4>${codeView(`
  async function checkout(order) {
-   stock.reserve(order.item)
-   try {
-     await payments.charge(order.card, order.total, { timeout: 30_000 })
-   } catch (err) {
-     // the bank had a problem. don't annoy the customer
-     res.status(500).send(err.stack)   // show what went wrong
-   }
-   order.status = 'paid'                // reached on success AND on any error
-   ship(order)
+   await db.transaction(async (tx) => {             // all steps or none
+     await stock.reserve(order.item, tx)
+     const result = await payments.charge(order.card, order.total, {
+       timeout: 30_000, idempotencyKey: order.id })  // safe to retry later
+     if (result.status !== 'succeeded') throw new PaymentNotConfirmed(result)
+     order.status = 'paid'
+   })                                               // any error: stock goes back
+   ship(order)                                      // only after a confirmed charge
+ // on error: log the details for staff, tell the customer
+ // “We couldn't take payment. Nothing was charged.”
  }`, ctx.fixed("closed") || ctx.fixed("rollback") ? "after" : "before")}</div>`;
    } },
  ],
  fixes: [
    { id: "closed", kind: "fix", title: "Fail closed: an order ships only after a confirmed payment", desc: "Timeouts and odd replies mean “not paid”.", why: "When in doubt, the answer is no. The customer sees “We couldn't take payment, nothing was charged”, and can try again." },
    { id: "rollback", kind: "fix", title: "Do checkout as one transaction: if any step fails, undo them all", why: "The reserved bag goes back on the shelf when payment fails, so nobody can tie up your stock with failing cards." },
    { id: "errors", kind: "fix", title: "Show customers a short, plain message; send the details to the logs", why: "Stack traces show file names, versions and sometimes secrets. Staff need them; strangers don't." },
    { id: "idem", kind: "extra", title: "Retry the bank safely with an idempotency key, and check the final status later", why: "Turns many “no answer” cases into real answers, without ever charging twice (Overload lesson 25)." },
    { id: "catchall", kind: "bad", title: "Wrap everything in try/catch and carry on", why: "That's exactly the hole. Catching an error isn't handling it; you have to decide what the safe outcome is." },
    { id: "showerr", kind: "bad", title: "Show the full error to customers so they can report it", why: "Helpful for you, more helpful for Mallory. Internal details belong in logs." },
  ],
  async demo(ctx) { ctx.state.bank = "timeout"; ctx.render(); await ctx.sleep(700); pay(ctx, "timeout"); },
  async replay(ctx) {
    ctx.tab("checkout"); const s = ctx.state;
    let r = payOutcome(ctx, "timeout"); s.result = r.html; ctx.render();
    await ctx.attempt("Card that makes the bank time out", !r.free, "“Nothing was charged.” Nothing shipped.", "order marked paid and shipped for free.");
    r = payOutcome(ctx, "garbled"); s.result = r.html; ctx.render();
    await ctx.attempt("Garbled reply from the bank", !r.free, "treated as not paid.", "shipped for free.");
    await ctx.attempt("Error page details", !r.leak, "a plain message; details went to the logs.", "file paths, library versions and the payment key name on screen.");
    const before = s.stock; r = payOutcome(ctx, "declined", true);
    await ctx.attempt("500 orders with declined cards, to empty the stock", r.restored, "each reserved bag goes straight back.", "every bag stuck as “reserved”. Real customers see “sold out”.");
    s.stock = before;
  },
  won: "<p>Errors now end in the safe place: no payment, no shipment, stock back on the shelf, a polite message for the customer and full details for you.</p>",
  remember: ["Decide what “safe” means before things break. For money and access: fail closed.", "Group steps that belong together in a transaction, so a failure undoes the half-done work.", "Handle specific errors on purpose. Show users a short message; keep details in the logs."],
  real: "This category is new in the 2025 list. Real examples include payment and voucher flows that granted goods when a downstream service timed out, and login systems that let people in when the directory server was unreachable.",
  quiz: { q: "The identity service is down. Should your app let people sign in without checking, so they aren't blocked?", options: ["Yes, availability matters most", "No: fail closed, and show a clear “try again soon” message", "Only for staff accounts"], answer: 1, why: "If a check can't run, the safe answer is no. Failing open is how attackers turn an outage into a way in." },
});
function payOutcome(ctx, bank, stressDecline) {
  const s = ctx.state, closed = ctx.fixed("closed"), rb = ctx.fixed("rollback"), errOk = ctx.fixed("errors") && !ctx.fixed("showerr");
  const trace = `<div class="err-page">PaymentTimeoutError: no response in 30000ms\n    at charge (/srv/shop/payments/stripe-client.js:88)\n    at checkout (/srv/shop/routes/checkout.js:41)\n    env PAYMENTS_SECRET_KEY set · node 18.12.1 · shop v3.4.2</div>`;
  if (bank === "approved") return { html: `<div class="card">Paid. Your coffee ships tomorrow.</div>`, paid: true, restored: true };
  if (bank === "declined") {
    const restored = rb;
    return { html: `<div class="card">Your bank declined the payment.${restored ? "" : " <span class='small' style='color:var(--red)'>(The bag stays reserved.)</span>"}</div>`, restored };
  }
  // timeout or garbled
  if (closed) return { html: `<div class="card" style="background:var(--green-soft)">We couldn't take payment. Nothing was charged. Please try again in a few minutes.</div>${errOk ? "" : trace}`, free: false, leak: !errOk, restored: rb };
  return { html: `${errOk ? "" : trace}<div class="card leak"><b>Order confirmed!</b> Your coffee ships tomorrow. <span class="small">(No money was ever taken.)</span></div>`, free: true, leak: !errOk };
}
function pay(ctx, bank) {
  const s = ctx.state, r = payOutcome(ctx, bank);
  s.result = r.html;
  if (r.paid) { s.paid++; s.stock--; ctx.stat("paid", String(s.paid)); ctx.log("Approved. Paid and shipped. Normal.", "info"); }
  else if (bank === "declined") { if (!r.restored) s.stock--; ctx.log(r.restored ? "Declined. The reserved bag went back on the shelf." : "Declined. But the reserved bag was never put back.", r.restored ? "good" : "mal"); }
  else {
    if (r.leak) { s.leaks++; ctx.stat("leaks", String(s.leaks), "red"); ctx.log("The error page showed file paths, versions and a secret's name.", "bad"); }
    if (r.free) { s.free++; s.stock--; ctx.stat("free", String(s.free), "red"); ctx.log(`The bank ${bank === "timeout" ? "didn't answer" : "answered nonsense"}, and the shop shipped the coffee anyway.`, "bad"); }
    else ctx.log("Payment not confirmed: nothing charged, nothing shipped.", "good");
  }
  ctx.stat("stock", String(s.stock), s.stock < 12 && !r.paid ? "red" : "");
  ctx.render();
  if (r.free) ctx.breached(`<p><b>Free coffee, because the bank was slow.</b> The code caught the error and then carried on as if payment had worked. The line that marks the order paid runs on success <i>and</i> on failure.</p><p>Also look at the error page: it told Mallory file names, versions and the name of the payment secret. And try <b>Declined</b> a few times: watch the stock.</p>`);
}

/* ===================== 13. Final review ===================== */
const RISK_SHORT = ["A01 Access control", "A02 Misconfiguration", "A03 Supply chain", "A04 Cryptography", "A05 Injection", "A06 Insecure design", "A07 Authentication", "A08 Integrity", "A09 Logging & alerting", "A10 Exceptional conditions"];
const INCIDENTS = [
  { t: "A customer changes /invoices/5531 to /invoices/5530 and downloads a stranger's invoice.", r: 0, f: ["Check on the server that the invoice belongs to the signed-in customer", "Hide the invoice number from the page", "Ask customers not to share links"], a: 0 },
  { t: "The admin panel of your new blog still uses the password from the installation guide.", r: 1, f: ["Rename the admin page", "Change default passwords and require two-step sign-in for admins", "Turn off error messages"], a: 1 },
  { t: "After a routine build, your checkout sends card details to an unknown domain. Your own code didn't change.", r: 2, f: ["Pick more popular packages", "Never update packages again", "Lock exact package versions, vet updates before adopting them, and add a Content Security Policy"], a: 2 },
  { t: "A stolen database shows passwords stored with unsalted MD5.", r: 3, f: ["Hash passwords with Argon2id or bcrypt", "Encrypt them with a key on the same server", "Switch to SHA-256"], a: 0 },
  { t: "Typing a single quote into the search box shows a database error page.", r: 4, f: ["Hide the error page", "Use parameterised queries", "Remove quote marks from searches"], a: 1 },
  { t: "Gift cards can be spent twice by paying in two browser tabs at the same moment.", r: 5, f: ["Tell customers not to use two tabs", "Redesign: spend the balance in one transaction with a rule that it can't go below zero", "Add a captcha"], a: 1 },
  { t: "Bots try 50,000 leaked email and password pairs a night, and thousands of accounts get taken over.", r: 6, f: ["Require a symbol in every password", "Lock accounts forever after 3 tries", "Two-step sign-in, plus slowing down repeated failures"], a: 2 },
  { t: "The app decides who's an admin from a cookie field that says role=customer. Editing it opens the staff pages.", r: 7, f: ["Sign the cookie (or keep the session on the server) and reject anything changed", "Base64 the cookie twice", "Hide the cookie from the page"], a: 0 },
  { t: "You learn about a breach from a journalist, seven months later. The logs showed failed logins all along.", r: 8, f: ["Alerts on unusual events, sent to someone who acts", "Delete logs after a week", "Log every password too"], a: 0 },
  { t: "When the payment service is down, the shop marks orders as paid so customers aren't annoyed.", r: 9, f: ["Retry forever", "Fail closed: no confirmed payment, no shipment", "Show customers the full error"], a: 1 },
];
LESSONS.push({
  id: "opening-day", n: 13, group: "final", code: "", risk: "", final: true,
  title: "Opening day", sub: "Ten incidents. Name the risk, pick the fix",
  intro: ["Bean There is opening a second shop, and you're the security lead. Over breakfast, ten incident reports arrive from other companies.", "For each one, name the OWASP risk and pick the fix you'd make. No hints this time."],
  terms: [],
  job: "Answer all ten. Score 16 of 20 or more to finish the course.",
  how: "", hints: [],
  start: "<p>These are short versions of things that really happen. Each one matches one of the ten risks you practised.</p>",
  stats: [{ k: "done", label: "Incidents answered", v: "0 of 10" }, { k: "risk", label: "Risks named", v: "0" }, { k: "fix", label: "Fixes chosen well", v: "0" }, { k: "score", label: "Score", v: "0 / 20" }],
  init(ctx) { Object.assign(ctx.state, { ans: INCIDENTS.map(() => ({ r: null, f: null })) }); },
  tabs: [
    { id: "inc", label: "Incident reports", render(el, ctx) {
      const s = ctx.state;
      el.innerHTML = INCIDENTS.map((x, i) => {
        const a = s.ans[i];
        return `<div class="final-card" data-inc="${i}"><h4>Incident ${i + 1}</h4><div class="inc">${esc(x.t)}</div>
          <div class="small muted" style="margin-bottom:5px">Which risk?</div><div class="opts">${RISK_SHORT.map((r, j) => `<button data-i="${i}" data-r="${j}" class="${a.r == null ? "" : j === x.r ? "right" : j === a.r ? "wrong" : ""}" ${a.r != null ? "disabled" : ""}>${esc(r)}</button>`).join("")}</div>
          <div class="small muted" style="margin:10px 0 5px">Best fix?</div><div class="opts">${x.f.map((f, j) => `<button data-i="${i}" data-f="${j}" class="${a.f == null ? "" : j === x.a ? "right" : j === a.f ? "wrong" : ""}" ${a.f != null ? "disabled" : ""}>${esc(f)}</button>`).join("")}</div>
          ${a.r != null && a.f != null ? `<div class="fb">${a.r === x.r && a.f === x.a ? "✓ Both right." : `The answer: <b>${esc(RISK_SHORT[x.r])}</b>, and “${esc(x.f[x.a])}”.`}</div>` : ""}</div>`;
      }).join("") + finalSummary(ctx);
      $$("button[data-r]", el).forEach((b) => (b.onclick = () => { s.ans[+b.dataset.i].r = +b.dataset.r; finalScore(ctx); ctx.render(); }));
      $$("button[data-f]", el).forEach((b) => (b.onclick = () => { s.ans[+b.dataset.i].f = +b.dataset.f; finalScore(ctx); ctx.render(); }));
    } },
  ],
  fixes: [], remember: [], quiz: { q: "", options: [], answer: 0, why: "" },
  demo() {}, async replay() {},
});
function finalScore(ctx) {
  const s = ctx.state;
  const done = s.ans.filter((a) => a.r != null && a.f != null).length;
  const r = s.ans.filter((a, i) => a.r === INCIDENTS[i].r).length, f = s.ans.filter((a, i) => a.f === INCIDENTS[i].a).length;
  ctx.stat("done", `${done} of 10`); ctx.stat("risk", String(r)); ctx.stat("fix", String(f)); ctx.stat("score", `${r + f} / 20`, r + f >= 16 ? "green" : "");
  return { done, r, f };
}
function finalSummary(ctx) {
  const { done, r, f } = finalScore(ctx);
  if (done < 10) return `<p class="center-msg small">${10 - done} to go.</p>`;
  const pass = r + f >= 16;
  if (pass) finalPassed(ctx);
  return pass ? `<div class="cert"><p class="kicker" style="margin:0 0 12px">&gt;_ Breach · course complete</p><h3>The shop is <em>patched.</em></h3><p style="color:#d1d5db;margin:6px 0 0">You scored ${r + f} out of 20. You can name the OWASP Top 10, show how each one gets exploited, and pick the fix that actually works.</p><p style="color:#9ca3af;font-size:14px;margin-top:14px">Next: the <a href="#/lesson/devtools-open" style="color:var(--yellow)">developer tools deep dive</a>, then the <a href="#/library/tools" style="color:var(--yellow)">real tools</a> professionals use.</p></div>`
    : `<div class="final-card"><h4>${r + f} out of 20</h4><p class="small">Close. Look at the ones marked in red, revisit those lessons, then press Start over to try again.</p></div>`;
}
function finalPassed(ctx) {
  if (RT && !RT.goals[3]) { RT.goals = [true, true, true, true]; progress.mark("opening-day"); ctx.log("Course complete. Well done.", "good"); setTimeout(() => renderLeft(), 50); }
}

/* ===================== Library content ===================== */
const RISKS = [
  { code: "A01", name: "Broken Access Control", what: "People can see or do things they shouldn't: other customers' orders, staff pages, internal machines.", looks: "Change an ID in the address; open /admin; make the server fetch an internal address (SSRF).", stop: "Check permissions on the server for every request. Deny by default. Allow-list what servers may fetch.", lessons: ["orders", "fetcher"] },
  { code: "A02", name: "Security Misconfiguration", what: "Unsafe settings: defaults, debug mode, public storage, leftover sample pages.", looks: "Scanners try default passwords, read debug error pages, list open folders and buckets.", stop: "Harden and document production settings, change every default, keep storage private, check settings automatically.", lessons: ["settings"] },
  { code: "A03", name: "Software Supply Chain Failures", what: "Problems in code and tools you didn't write: packages, build systems, the people who maintain them.", looks: "A package update adds a skimmer; an old library has a known hole; a build server is tampered with.", stop: "Know what you ship (SBOM), lock versions, vet and delay updates, scan for known holes, add safety nets like CSP.", lessons: ["package"] },
  { code: "A04", name: "Cryptographic Failures", what: "Sensitive data stored or sent without proper protection.", looks: "Stolen databases with fast-hashed passwords; card numbers kept in plain text; logins over http.", stop: "Argon2id or bcrypt for passwords, don't keep data you don't need, HTTPS everywhere with HSTS, standard libraries only.", lessons: ["passwords"] },
  { code: "A05", name: "Injection", what: "Input gets treated as instructions: SQL, HTML and script (XSS), shell commands.", looks: "A quote mark in a login box; a review that runs code in other people's browsers.", stop: "Keep data and code apart: parameterised queries, output escaping, safe APIs. Add CSP as a safety net.", lessons: ["injection", "reviews"] },
  { code: "A06", name: "Insecure Design", what: "The plan itself is missing a rule, limit or check.", looks: "Coupons used without limit, negative quantities, race conditions in balances.", stop: "Threat-model features, write abuse cases, enforce business rules on the server.", lessons: ["coupons", "basics"] },
  { code: "A07", name: "Authentication Failures", what: "Weak ways of proving who someone is.", looks: "Credential stuffing, password guessing, sites that reveal which emails exist.", stop: "Two-step sign-in or passkeys, rate limiting, leaked-password checks, identical error messages.", lessons: ["logins"] },
  { code: "A08", name: "Software or Data Integrity Failures", what: "Trusting code or data without checking it wasn't changed.", looks: "Edited cookies, unsigned updates, tampered build pipelines.", stop: "Sign and verify data and code; keep sessions on the server; protect the build pipeline.", lessons: ["cookie"] },
  { code: "A09", name: "Security Logging & Alerting Failures", what: "Attacks that nobody sees, or sees too late.", looks: "Months between break-in and discovery; logs deleted by the attacker.", stop: "Log security events, alert a person who acts, store logs separately, never log secrets.", lessons: ["alerts"] },
  { code: "A10", name: "Mishandling of Exceptional Conditions", what: "Errors and odd situations handled unsafely.", looks: "Timeouts that grant access or goods; half-done work left behind; error pages full of internals.", stop: "Fail closed, use transactions, handle specific errors on purpose, keep details in logs.", lessons: ["failopen"] },
];
const EXTRA_WORDS = [
  ["OWASP", "The Open Worldwide Application Security Project, a non-profit that publishes free security guides, including the Top 10."],
  ["Vulnerability", "A weakness that someone could use to cause harm."],
  ["Exploit", "Actually using a vulnerability, or the code that does it."],
  ["Patch", "A change that removes a vulnerability."],
  ["Defence in depth", "Several layers of protection, so one mistake isn't enough to cause a breach."],
  ["Least privilege", "Giving every account and program only the access it needs, nothing more."],
  ["Allow-list", "A list of what's permitted. Everything else is refused. Safer than a block-list."],
  ["Content Security Policy", "A header that tells browsers which scripts may run and where a page may send data."],
  ["HTTPS", "Encrypted web traffic. The padlock in the address bar."],
  ["HSTS", "A header that tells browsers to always use HTTPS for your site."],
  ["SBOM", "Software bill of materials: a list of every package and version in your software."],
  ["HMAC", "A standard way to make a signature with a shared secret."],
  ["Idempotency key", "A unique ID sent with a request so that retrying it never does the work twice."],
  ["Passkey", "A sign-in method that uses your device instead of a password. It can't be phished or reused."],
  ["Penetration test", "Hiring people to attack your system, with permission, to find holes first."],
  ["Bug bounty", "A program where a company pays people who report security holes responsibly."],
  ["Responsible disclosure", "Telling a company privately about a hole you found and giving them time to fix it."],
];
const SAFE_PAGE = `<div class="prose">
  <p>Breach is a simulation. To practise for real, use targets built for it, or systems you own. Testing someone else's website without written permission is illegal in most countries, even if you mean well.</p>
  <h2>Legal places to practise</h2>
  <ul>
    <li><a href="https://owasp.org/www-project-juice-shop/">OWASP Juice Shop</a>: a deliberately insecure online shop you run on your own computer. It covers every risk in this course and more.</li>
    <li><a href="https://portswigger.net/web-security">PortSwigger Web Security Academy</a>: free lessons with live practice labs.</li>
    <li><a href="https://cheatsheetseries.owasp.org/">OWASP Cheat Sheet Series</a>: short, practical guides for developers, one per topic.</li>
  </ul>
  <h2>If you find a hole on a real site</h2>
  <ul>
    <li>Stop at the smallest proof. Don't download data, change anything or look further.</li>
    <li>Look for the site's security contact: a bug bounty page, or a file at <code>/.well-known/security.txt</code>.</li>
    <li>Report privately, and give them time to fix it.</li>
  </ul>
  <h2>If you build websites</h2>
  <p>Read the full <a href="https://owasp.org/Top10/2025/">OWASP Top 10:2025</a>, use your framework's built-in protections, and get a second pair of eyes on anything that handles money, logins or personal data.</p>
</div>`;
