/* Deep dive: the browser's own developer tools, used on Breach's own page. */
"use strict";
GROUPS.splice(GROUPS.length, 0, { id: "deep", title: "Deep dive: developer tools", sub: "Press F12 and look inside Breach itself: its page code, requests, cookies and console. Needs a computer" });

/* ---------- real things for DevTools to show ---------- */
const PX = { own: false };
const PX_COOKIE = "breach_practice";
const realFetch = window.fetch ? window.fetch.bind(window) : null;
if (realFetch) {
  window.fetch = function (input, init) {
    try {
      const url = new URL(typeof input === "string" ? input : input.url, location.href);
      if (url.searchParams.has("practice")) practiceRequest(url, PX.own);
    } catch (e) {}
    return realFetch(input, init);
  };
}
function pxURL(params) { const u = new URL(location.href); u.hash = ""; u.search = new URLSearchParams(params).toString(); return u.toString(); }
function pxSend(params) { PX.own = true; try { fetch(pxURL(params)).catch(() => {}); } finally { PX.own = false; } }
function pxOut(html) { const o = $("#pxOut"); if (o) o.insertAdjacentHTML("afterbegin", `<div class="card">${html}</div>`); }
function practiceRequest(url, own) {
  if (!RT || RT.dead || RT.L.id !== "devtools-network") return;
  const s = RT.state, price = parseFloat(url.searchParams.get("price"));
  if (own) { s.sent = (s.sent || 0) + 1; RT.ctx.log(`The page sent <code>?practice=cart … price=${esc(url.searchParams.get("price"))}</code>. Find it in the Network tab.`, "info"); return; }
  s.edited = true;
  RT.ctx.log(`A request arrived from the Console with <b>price=${esc(url.searchParams.get("price"))}</b>.`, isFinite(price) && price < 14 ? "mal" : "info");
  pxOut(isFinite(price) && price < 14 ? `<b>The pretend server got your edited request:</b> Ethiopia for ${money(price)}. The page never offered that price. You edited the request itself, exactly like Mallory in lesson 0.` : `The pretend server got a copied request with price ${esc(url.searchParams.get("price"))}.`);
}
const pxPath = () => location.pathname.replace(/[^/]*$/, "") || "/";
function setPxCookie(obj) { document.cookie = `${PX_COOKIE}=${btoa(JSON.stringify(obj)).replace(/=+$/, "")}; path=${pxPath()}; max-age=7200; SameSite=Lax`; }
function readPxCookie() { const m = document.cookie.match(new RegExp("(?:^|; )" + PX_COOKIE + "=([^;]*)")); return m ? decodeURIComponent(m[1]) : null; }
function decodePx() { const v = readPxCookie(); if (!v) return null; try { return JSON.parse(atob(v.replace(/"/g, ""))); } catch (e) { return { broken: true }; } }
const cookiesWork = () => location.protocol !== "file:";
window.breach = {
  hello() {
    console.log("%c👋 Hello from Breach.", "font:700 18px sans-serif;color:#2f5bea");
    console.log("You just ran code inside this page. That's what the Console does: it runs JavaScript with the same power as the page itself.");
    if (RT && RT.L.id === "devtools-open") { RT.state.hello = true; RT.ctx.log("You ran <code>breach.hello()</code> in the Console.", "good"); }
    return "Nice. Go back to the lesson.";
  },
  whoami() {
    const d = decodePx();
    if (d && !d.broken) console.table(d); else console.log("No practice cookie yet. Deep dive D4 makes one.");
    console.log("Raw cookies this page can read:", document.cookie || "(none)");
    if (RT && RT.L.id === "devtools-console") { RT.state.whoami = true; RT.ctx.log("You ran <code>breach.whoami()</code>: the Console read the page's cookie.", "good"); }
    return d || null;
  },
  help() { return "breach.hello() and breach.whoami() are used in the deep dive lessons."; },
};
try {
  console.log("%cStop and think.", "font:800 26px sans-serif;color:#dc2626");
  console.log("%cThis is your browser's developer console, a tool for developers. Breach uses it in its deep dive lessons. If anyone ever asks you to paste code here on another website, it's almost certainly a scam to take over your account.", "font:14px sans-serif;line-height:1.5");
} catch (e) {}

const fileNote = () => (cookiesWork() ? "" : `<div class="mobile-note" style="display:block">This page was opened as a file, so the browser blocks cookies and practice requests. Open Breach from its web address to do this lesson.</div>`);
const phoneNote = `<div class="mobile-note">Developer tools need a computer: phones and tablets don't have them. You can read along here and practise later on a laptop or desktop.</div>`;
const keysCard = `<div class="panel"><h4>Open developer tools</h4><div class="keys"><div><b>Windows, Linux:</b> <kbd>F12</kbd> or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>I</kbd></div><div><b>Mac:</b> <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd></div><div><b>Any computer:</b> right-click → <b>Inspect</b></div></div><p class="small muted" style="margin:0">These steps are written for Chrome and Edge. Firefox and Safari have the same tools with slightly different names. In Safari, first turn on <b>Show features for web developers</b> in Settings → Advanced.</p></div>`;
const practiceWin = (who, body) => `<div class="win"><div class="win-bar"><div class="dots"><i></i><i></i><i></i></div><span class="who">${who}</span><div class="addr"><span class="lock">🔒</span><input aria-label="Address" readonly value="${esc(location.host ? location.host + location.pathname : "this page")}"></div></div><div class="win-body shop">${shopHead("Mallory")}${body}</div></div>`;
const deepBase = { deep: true, practiceOnly: true, code: "", risk: "", fixes: [], hints: [], stats: [], how: "", demo() {}, async replay() {} };

/* ===================== D1 ===================== */
LESSONS.push({ ...deepBase,
  id: "devtools-open", n: "D1", group: "deep", title: "Open the toolbox", sub: "F12, the panels, and the Console",
  intro: ["Every desktop browser has developer tools built in. Developers use them all day, attackers use them too, and anyone who wants to understand websites should know them.", "Everything in this deep dive happens on Breach's own page. Practise here, on your own sites, or on sites made for practice, never on someone else's."],
  terms: [["Developer tools (DevTools)", "A panel built into the browser that shows the page's code, its requests, its stored data and its messages."], ["Inspect", "Right-click menu item that opens DevTools on the thing you clicked."], ["Console", "The DevTools tab that shows the page's messages and runs JavaScript you type."]],
  job: "Open DevTools, find your way around, and run one command inside this page.",
  start: "<p>No attacks here. This is a tour of the toolbox Mallory uses in every lesson.</p>",
  doneSay: "<p><b>You opened the toolbox and ran code inside the page.</b> That last part is worth remembering: the Console runs with the same power as the page itself.</p>",
  tabs: [{ id: "practice", label: "Practice page", render(el) {
    el.innerHTML = phoneNote + keysCard + `<div class="panel"><h4>The main tabs</h4><div class="dt"><span class="on">Elements</span><span>Console</span><span>Sources</span><span>Network</span><span>Performance</span><span>Memory</span><span>Application</span></div>
      <table class="deps" style="margin-top:10px"><tr><td><b>Elements</b></td><td>The page's code, live. Change it and the page changes, on your screen only. <a href="#/lesson/devtools-elements">D2</a></td></tr><tr><td><b>Network</b></td><td>Every request the page sends and what comes back. <a href="#/lesson/devtools-network">D3</a></td></tr><tr><td><b>Application</b></td><td>Cookies and storage the site keeps in your browser. <a href="#/lesson/devtools-application">D4</a></td></tr><tr><td><b>Console</b></td><td>Messages and errors, and a box that runs code. <a href="#/lesson/devtools-console">D5</a></td></tr></table></div>`;
  } }],
  guide: [
    { devtools: true, read: true, text: "Open developer tools: press <b>F12</b>.", how: "On a Mac press <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd>. Or right-click anywhere on this page and choose <b>Inspect</b>. A panel opens at the side or bottom of the window." },
    { devtools: true, read: true, dt: "Elements", text: "Find the row of tabs at the top of that panel.", how: "If some tabs are hidden, click <b>»</b> at the end of the row. You can move the panel with the <b>⋮</b> menu: side, bottom, or its own window." },
    { devtools: true, dt: "Console", text: "Click the <b>Console</b> tab. Type <code>breach.hello()</code> and press <kbd>Enter</kbd>.", how: "Type it by hand. You'll see a red “Stop and think” message from Breach first: that warning is there on purpose, and lesson D5 explains why.", done: (c) => c.state.hello },
    { devtools: true, read: true, text: "Optional: press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> (Mac: <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd>) to see this page as a phone would. Press it again to go back.", how: "That's the device toolbar. It's how developers check phone layouts on a computer." },
  ],
  remember: ["<kbd>F12</kbd> (Mac: <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd>) or right-click → Inspect opens DevTools in any desktop browser.", "DevTools doesn't break into anything. It shows what the website already sent to your computer, and lets you change your own copy.", "The Console runs code as the page. Never paste code that someone sends you."],
  real: "Scammers on social media tell people to paste code into the Console to “unlock” features. The code runs as the victim and takes over their account. It's called self-XSS, and it's why many big sites print a warning in the Console, as Breach does.",
  quiz: { q: "Someone says: paste this code into the Console on your bank's website to get a bonus. What is it?", options: ["A handy shortcut", "A scam: the code would run as you, on your bank's page", "Safe, because DevTools is built into the browser"], answer: 1, why: "Anything you run in the Console has the page's full power. Only run code you understand, on pages you're testing yourself." },
});

/* ===================== D2 ===================== */
LESSONS.push({ ...deepBase,
  id: "devtools-elements", n: "D2", group: "deep", title: "Hidden on your side only", sub: "The Elements tab",
  intro: ["The Elements tab shows the page's code as it is right now, and lets you change it. Changes only affect your copy, in your browser.", "That's exactly why hidden fields and greyed-out buttons protect nothing. You'll prove it on this practice page."],
  terms: [["HTML", "The code that describes a page: headings, buttons, boxes."], ["Hidden field", "A form value that isn't shown on screen but is still sent with the form."], ["Attribute", "A setting inside a tag, like value=\"16.00\" or disabled."]],
  job: "Change a hidden price and switch on a disabled button, using only the Elements tab.",
  start: "<p>The practice page below has a hidden price field and a staff-only button that's greyed out. Both look safe. Neither is.</p>",
  doneSay: "<p><b>You changed a hidden price and used a staff-only button.</b> The page only hid them on your screen. A real server must check the price and who is asking, every time: lessons 0, 1 and 8.</p>",
  init(ctx) { Object.assign(ctx.state, { bought: null, refund: false }); },
  tabs: [{ id: "practice", label: "Practice page", render(el, ctx) {
    const s = ctx.state;
    el.innerHTML = phoneNote + practiceWin("Practice page", `<h2>Kenya AA, 250 g · $16.00</h2>
      <form id="pxForm" onsubmit="return false"><input type="hidden" name="item" value="kenya-aa"><input type="hidden" name="price" value="16.00" id="pxPrice"><button type="submit" class="btn btn-b btn-sm" id="pxBuy">Buy for $16.00</button></form>
      <div class="card" style="margin-top:12px"><b>Staff only</b><div style="display:flex;gap:10px;align-items:center;margin-top:6px"><button class="btn btn-line btn-sm" id="pxRefund" disabled>Refund this order</button><span class="small muted">Greyed out, because you're a customer.</span></div></div>
      <div class="px-out" id="pxOut"></div>`);
    $("#pxForm", el).onsubmit = (e) => {
      e.preventDefault();
      const price = Number($("#pxPrice").value); s.bought = price;
      ctx.log(`The form was sent with <b>price=${esc($("#pxPrice").value)}</b>.`, price < 16 ? "mal" : "info");
      pxOut(price < 16 ? `<b>Sent: Kenya AA for ${money(price)}.</b> The page never showed that price. It came from your edit in the Elements tab. A real shop must look the price up on the server (lesson 0).` : `Sent: Kenya AA for ${money(price)}.`);
      return false;
    };
    $("#pxRefund", el).onclick = () => { s.refund = true; ctx.log("The “staff only” button worked for a customer.", "mal"); pxOut(`<b>Refund requested.</b> The button was only disabled in your copy of the page. A real server must check that you're staff before refunding anything (lesson 1).`); };
  } }],
  guide: [
    { devtools: true, read: true, dt: "Elements", target: "#pxBuy", text: "Right-click the blue <b>Buy</b> button and choose <b>Inspect</b>.", how: "DevTools opens on the <b>Elements</b> tab with the button's code highlighted." },
    { devtools: true, dt: "Elements", target: "#pxBuy", text: "Just above the button's code, find <code>&lt;input type=\"hidden\" name=\"price\" value=\"16.00\"&gt;</code>. Double-click <b>16.00</b>, type <b>0.01</b> and press <kbd>Enter</kbd>.", how: "Hidden fields don't show on the page, but they're right there in the code, and they're sent with the form.", done: () => Number(gval("#pxPrice")) < 16 },
    { target: "#pxBuy", text: "Now press <b>Buy</b> on the page.", done: (c) => c.state.bought != null && c.state.bought < 16 },
    { devtools: true, dt: "Elements", target: "#pxRefund", text: "Right-click the grey <b>Refund this order</b> button → <b>Inspect</b>. In its tag, double-click the word <code>disabled</code>, delete it and press <kbd>Enter</kbd>.", how: "Or right-click the tag, choose <b>Edit as HTML</b>, remove <code>disabled</code> and click outside the box.", done: () => !!$("#pxRefund") && !$("#pxRefund").disabled },
    { target: "#pxRefund", text: "Press <b>Refund this order</b>. It works now.", done: (c) => c.state.refund },
  ],
  remember: ["Elements shows the page's code as it is right now, and lets you change your own copy.", "Hidden fields, disabled buttons and hidden menus are only hidden on your screen. Anyone can see and change them.", "So the server must decide prices and permissions itself: lessons 0, 1 and 8."],
  quiz: { q: "A website greys out its Delete button for normal users. Does that protect anything?", options: ["Yes, normal users can't click it", "No, it only changes their copy of the page; the server must check who's asking", "Yes, if the button is also hidden"], answer: 1, why: "Anyone can remove disabled in the Elements tab. Only a check on the server protects the action." },
});

/* ===================== D3 ===================== */
LESSONS.push({ ...deepBase,
  id: "devtools-network", n: "D3", group: "deep", title: "Watch every request", sub: "The Network tab",
  intro: ["The Network tab lists every request the page sends and everything that comes back: addresses, values, cookies, timings.", "In lesson 0, Mallory edited a request in pretend dev tools. Here you'll do it for real, in your own browser, against this practice page."],
  terms: [["Request", "A message from the browser to a server."], ["Payload", "The values a request carries, like item=… and price=…."], ["Fetch", "The JavaScript command pages use to send requests. DevTools can copy any request as one."]],
  job: "Watch the practice page send a request, read the price inside it, then send it again with your own price.",
  start: "<p>The practice page sends a real request when you press its button. It goes to this same web address, so it's harmless.</p>",
  doneSay: "<p><b>You copied a real request, changed the price and sent it again.</b> No page button could stop that, because the request never went through the page. That's why lesson 0's fix happens on the server.</p>",
  init(ctx) { Object.assign(ctx.state, { sent: 0, edited: false }); },
  tabs: [{ id: "practice", label: "Practice page", render(el, ctx) {
    el.innerHTML = phoneNote + fileNote() + practiceWin("Practice page", `<h2>Ethiopia Yirgacheffe, 250 g · $14.00</h2><button class="btn btn-b btn-sm" id="pxAdd">Add to bag</button><div class="px-out" id="pxOut"></div>`);
    $("#pxAdd", el).onclick = () => { pxSend({ practice: "cart", item: "ethiopia-250g", qty: "1", price: "14.00" }); pxOut("Request sent. Find it in the Network tab: its name starts with <code>?practice=cart</code>."); };
  } }],
  guide: [
    { devtools: true, read: true, dt: "Network", text: "Open DevTools and click the <b>Network</b> tab. Leave it open.", how: "It only records while it's open, so open it first. In its filter bar, click <b>Fetch/XHR</b> to hide pictures and fonts." },
    { target: "#pxAdd", text: "Press <b>Add to bag</b> on the page.", done: (c) => c.state.sent > 0 },
    { devtools: true, read: true, dt: "Network", text: "A new row appears, starting with <code>?practice=cart</code>. Click it, then open its <b>Payload</b> tab.", how: "There's everything the page sent: item, qty and <b>price: 14.00</b>. <b>Headers</b> shows the address and cookies; <b>Response</b> shows what came back." },
    { devtools: true, dt: "Console", text: "Right-click that row → <b>Copy</b> → <b>Copy as fetch</b>. Open the <b>Console</b>, paste, change <code>price=14.00</code> to <code>price=0.01</code> and press <kbd>Enter</kbd>.", how: "Chrome may ask you to type <code>allow pasting</code> first. That warning exists because scammers trick people into pasting code. Here it's your own request on a practice page, so it's fine.", done: (c) => c.state.edited },
  ],
  remember: ["The Network tab shows every request a page sends, with everything inside it.", "Any request can be copied, edited and sent again, without the page. Lesson 0 in real life.", "Never put anything in a request or response that people shouldn't read or change, and check every value on the server."],
  quiz: { q: "In the Network tab you see your checkout request includes the discount percentage. What should change?", options: ["Hide the Network tab", "The server should work out the discount itself from the coupon code", "Encode the percentage in Base64"], answer: 1, why: "Anything in a request can be edited. The server must calculate money from its own data." },
});

/* ===================== D4 ===================== */
LESSONS.push({ ...deepBase,
  id: "devtools-application", n: "D4", group: "deep", title: "Cookies and storage", sub: "The Application tab",
  intro: ["Websites keep small pieces of data in your browser: cookies, which go to the server with every request, and local storage, which stays on your computer.", "The Application tab shows all of it, and lets you change it. You'll edit a real cookie, just like Mallory did in lesson 10."],
  terms: [["Cookie", "A small named value a site stores in your browser. It's sent with every request to that site."], ["Local storage", "A place where a page keeps data on your computer, like Breach's progress."], ["Base64", "A way to write data as plain letters. Packaging, not protection. btoa() packs, atob() unpacks."]],
  job: "Find the practice cookie, make it say admin, and open the practice staff page.",
  start: "<p>The practice page signs you in by saving a cookie. Then a staff page reads that cookie to decide who you are.</p>",
  doneSay: "<p><b>You became an admin by editing a cookie in your own browser.</b> The practice page trusted it, like Bean There did in lesson 10. Real sites must sign cookies, or keep the session on the server.</p>",
  init(ctx) { Object.assign(ctx.state, { staff: false }); },
  tabs: [{ id: "practice", label: "Practice page", render(el, ctx) {
    const s = ctx.state;
    el.innerHTML = phoneNote + fileNote() + practiceWin("Practice page", `<h2>Practice sign-in</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-b btn-sm" id="pxSign">Sign in (practice)</button><button class="btn btn-line btn-sm" id="pxStaff">Open staff page</button></div><div class="px-out" id="pxOut"></div>`);
    $("#pxSign", el).onclick = () => {
      setPxCookie({ user: "mallory", role: "customer" });
      try { localStorage.setItem("breach.practice.cart", JSON.stringify({ items: 2, note: "practice data, safe to delete" })); } catch (e) {}
      ctx.log(readPxCookie() ? "The page saved a cookie called <code>breach_practice</code>." : "The browser didn't save the cookie.", "info");
      pxOut(readPxCookie() ? `Signed in as Mallory. The page saved a cookie called <code>breach_practice</code>.` : `The browser blocked the cookie. Open Breach from its web address, not as a file.`);
    };
    $("#pxStaff", el).onclick = () => {
      const d = decodePx();
      if (!d) return pxOut("You're not signed in. Press <b>Sign in (practice)</b> first.");
      if (d.broken) return pxOut("The cookie isn't valid Base64 any more. Make sure you pasted the result without the quote marks.");
      if (d.role === "admin") { s.staff = true; ctx.log("The practice staff page opened because the cookie says admin.", "mal"); return pxOut(`<b>Staff page opened.</b> The page believed the cookie: <code>${esc(JSON.stringify(d))}</code>. Nobody checked that the server wrote it (lesson 10).`); }
      pxOut(`Staff only. The cookie says you're a <b>${esc(d.role)}</b>.`);
    };
  } }],
  guide: [
    { target: "#pxSign", text: "Press <b>Sign in (practice)</b>. The page saves a cookie.", done: () => !!readPxCookie() },
    { devtools: true, read: true, dt: "Application", text: "In DevTools, open the <b>Application</b> tab. On the left, open <b>Cookies</b> and click this site. Find <code>breach_practice</code>.", how: "Firefox calls this tab <b>Storage</b>. Notice the <b>HttpOnly</b> and <b>Secure</b> columns: real sign-in cookies should have both ticked, so page scripts can't read them." },
    { devtools: true, read: true, dt: "Console", text: "In the Console, type <code>btoa('{\"user\":\"mallory\",\"role\":\"admin\"}')</code> and press <kbd>Enter</kbd>. Copy the result, without the quote marks.", how: "<code>btoa</code> packs text into Base64, the same format as the cookie. Try <code>atob(\"…\")</code> on the cookie's value to unpack it." },
    { devtools: true, dt: "Application", text: "Back in <b>Application</b>, double-click the cookie's <b>Value</b>, paste, and press <kbd>Enter</kbd>.", how: "If the page says the cookie isn't valid, paste again without the quote marks.", done: () => (decodePx() || {}).role === "admin" },
    { target: "#pxStaff", text: "Press <b>Open staff page</b>.", done: (c) => c.state.staff },
    { devtools: true, read: true, dt: "Application", text: "Optional: click <b>Local storage</b> on the left. <code>breach.progress.v1</code> is how Breach remembers your progress.", how: "Deleting it resets your progress, so leave it unless you want to start over. <code>breach.practice.cart</code> is practice data and safe to delete." },
  ],
  remember: ["The Application tab shows cookies, local storage and other data a site keeps in your browser, and lets you change all of it.", "Never trust a cookie's contents unless the server signed it, or keeps the real data itself (lesson 10).", "Sign-in cookies should be HttpOnly, Secure and SameSite, so scripts and other sites can't use them."],
  quiz: { q: "A cookie says premium=false. A user changes it to true and gets premium features. What's the fix?", options: ["Use a less obvious cookie name", "Keep the plan on the server, or sign the cookie and check the signature", "Ask users not to edit cookies"], answer: 1, why: "Anything in the browser can be edited. Either the server keeps the truth, or it can detect any change." },
});

/* ===================== D5 ===================== */
LESSONS.push({ ...deepBase,
  id: "devtools-console", n: "D5", group: "deep", title: "Errors that say too much", sub: "The Console tab",
  intro: ["The Console shows messages, warnings and errors from the page. Developers print details there while building, and sometimes forget to remove them.", "It also runs JavaScript as the page. That's powerful for testing, and dangerous when a stranger supplies the code."],
  terms: [["Console", "The DevTools tab with the page's messages, and a box that runs JavaScript."], ["Error", "A red message the page prints when something fails. It can include details the visitor shouldn't see."], ["Self-XSS", "A scam that tricks people into pasting attacker code into their own Console."]],
  job: "Make the practice search fail, read what its error gives away, then read the page's cookies from the Console.",
  start: "<p>The practice search box shows a polite “Something went wrong”. The Console tells a different story.</p>",
  doneSay: "<p><b>The page looked fine; the Console didn't.</b> Anyone can open it. Error details belong in your server's logs, never in the browser (lessons 3 and 12).</p>",
  init(ctx) { Object.assign(ctx.state, { searched: false, whoami: false }); },
  tabs: [{ id: "practice", label: "Practice page", render(el, ctx) {
    const s = ctx.state;
    el.innerHTML = phoneNote + practiceWin("Practice page", `<h2>Search beans</h2><div class="field"><input id="pxQ" class="mono" value="kenya'"></div><button class="btn btn-b btn-sm" id="pxSearch">Search</button><div class="px-out" id="pxOut"></div>`);
    $("#pxSearch", el).onclick = () => {
      s.searched = true;
      const q = $("#pxQ").value;
      console.log("[breach practice] searching for", q);
      console.warn("[breach practice] slow query: 812 ms");
      console.error("[breach practice] PRETEND LEAK · DatabaseError: unterminated quoted string near \"" + q + "\"\n    query: SELECT name, price FROM products WHERE name LIKE '%" + q + "%'\n    db: postgres://shop_app@db-internal.beanthere.example:5432/shop (pretend)\n    server: api-2 · build 3.4.2 · node 18.12.1");
      ctx.log("The search failed. The page said “Something went wrong”, and the Console said a lot more.", "mal");
      pxOut("Something went wrong. Please try again.");
    };
  } }],
  guide: [
    { target: "#pxSearch", text: "Press <b>Search</b>. The page just says “Something went wrong”.", done: (c) => c.state.searched },
    { devtools: true, read: true, dt: "Console", text: "Open the <b>Console</b> tab and find the red error. Read what it gives away.", how: "The query, an internal server name, the database user and software versions. Use the <b>levels</b> menu or the filter box to show only errors; the link on the right jumps to the code that printed it." },
    { devtools: true, dt: "Console", text: "Type <code>breach.whoami()</code> and press <kbd>Enter</kbd>.", how: "The Console runs code as this page, so it can read whatever the page's scripts can read, like its cookies.", done: (c) => c.state.whoami },
    { devtools: true, read: true, dt: "Console", text: "Last one: type <code>document.cookie</code> and press <kbd>Enter</kbd>.", how: "Everything a script can read here, an attacker's injected script could read too (lesson 7). That's why real sign-in cookies are HttpOnly: they don't show up here at all." },
  ],
  remember: ["The Console shows the page's messages and errors, and runs code as the page.", "Error details belong in server logs, not in the browser (lessons 3 and 12).", "Never paste code from strangers into the Console. It runs as you."],
  real: "Want to go further? See <a href=\"#/library/tools\">Real tools</a> in the library: free scanners and practice targets that professionals use, for sites you own or have permission to test.",
  quiz: { q: "Your site works, but the Console shows an error with an internal server address and database name. Is that a problem?", options: ["No, visitors never open the Console", "Yes: anyone can open it. Log details on the server and show users a plain message", "Only if the error is red"], answer: 1, why: "DevTools is one key press away for everyone. Treat anything sent to the browser as public." },
});

/* ---------- Library: real tools ---------- */
const TOOLS_PAGE = `<div class="prose" style="max-width:none">
  <div class="mobile-note" style="display:block;max-width:none;margin:0 0 22px;background:var(--red-soft)"><b>Only test websites you own, or ones you have written permission to test.</b> Scanning or attacking someone else's site can be illegal, even if you mean well. Many companies publish a security page or bug bounty program that says what you may test.</div>
  <p>Breach shows the ideas. These free tools are what professionals use to find the same problems in real apps.</p>
  <div class="tools-grid">
    <div><h3>ZAP by Checkmarx</h3><p>Formerly OWASP ZAP. A free, open-source scanner: it crawls your site and tries the kinds of attacks in lessons 1 to 12, then lists what it found, like injection or missing security headers.</p><p><a href="https://www.zaproxy.org/">zaproxy.org</a></p></div>
    <div><h3>Burp Suite Community Edition</h3><p>The free edition of PortSwigger's testing tool. It sits between your browser and a site so you can see, pause and change every request: the Network tab from deep dive D3, with superpowers.</p><p><a href="https://portswigger.net/burp/communitydownload">portswigger.net/burp</a></p></div>
    <div><h3>npm audit</h3><p>Built into npm. Run <code>npm audit</code> in a JavaScript project and it checks your packages against a list of known holes (lesson 4).</p><p><a href="https://docs.npmjs.com/cli/commands/npm-audit">docs.npmjs.com</a></p></div>
    <div><h3>GitHub Dependabot</h3><p>Watches the packages in your GitHub repositories and alerts you, or opens a pull request with the fix, when a known hole turns up (lesson 4).</p><p><a href="https://docs.github.com/en/code-security/concepts/supply-chain-security/about-dependabot-alerts">docs.github.com</a></p></div>
    <div><h3>OWASP Juice Shop</h3><p>A deliberately insecure online shop that you run on your own computer. It's the natural next step after Breach: real code, real holes, and it's legal because it's yours.</p><p><a href="https://owasp.org/www-project-juice-shop/">owasp.org</a></p></div>
    <div><h3>Your browser's DevTools</h3><p>Already installed. Press <kbd>F12</kbd>. The <a href="#/lesson/devtools-open">deep dive</a> shows how to use it on Breach itself.</p></div>
  </div>
</div>`;
