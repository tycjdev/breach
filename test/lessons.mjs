// Plays every lesson by following the on-screen guide, including the developer tools deep dive.
// Usage: node test/lessons.mjs [width] [height] [tag] [lesson-id,lesson-id]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const shots = fileURLToPath(new URL('../shots', import.meta.url)); fs.mkdirSync(shots, { recursive: true });
// The developer tools lessons use a real cookie and real requests, so the page needs a web server. This one answers this PC only.
const page = fs.readFileSync(new URL('../index.html', import.meta.url));
const server = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(page); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/index.html`;
const W = +(process.argv[2] || 1440), H = +(process.argv[3] || 900), TAG = process.argv[4] || 'd';
const only = process.argv[5];
const b = await puppeteer.launch({ channel: 'chrome', headless: true, defaultViewport: { width: W, height: H, isMobile: W < 600, hasTouch: W < 600 } });
const pg = await b.newPage();
const errors = [];
pg.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
pg.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/practice|fonts\.g|ERR_|Failed to load/.test(t)) errors.push('CONSOLE ' + t); });
await pg.setRequestInterception(true);
pg.on('request', (r) => (r.url().startsWith('http://127.0.0.1') || r.url().startsWith('data:') ? r.continue() : r.abort()));
await pg.goto(BASE); await pg.evaluate(() => localStorage.clear());
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ids = await pg.evaluate(() => LESSONS.map((l) => l.id));
const DT = {
  'devtools-open:2': () => breach.hello(),
  'devtools-elements:1': () => document.querySelector('#pxPrice').setAttribute('value', '0.01'),
  'devtools-elements:3': () => document.querySelector('#pxRefund').removeAttribute('disabled'),
  'devtools-network:3': () => { const u = new URL(location.href); u.hash = ''; u.search = 'practice=cart&item=ethiopia-250g&qty=1&price=0.01'; fetch(u.toString()); },
  'devtools-application:3': () => { document.cookie = 'breach_practice=' + btoa('{"user":"mallory","role":"admin"}').replace(/=+$/, '') + '; path=/; SameSite=Lax'; },
  'devtools-console:2': () => breach.whoami(),
};
const report = [];
for (const id of ids) {
  if (only && !only.split(',').includes(id)) continue;
  await pg.evaluate((id) => { location.hash = '#/lesson/' + id; }, id); await wait(500);
  await pg.evaluate(() => { RT.speed = 6; });
  await pg.screenshot({ path: `${shots}/c-${TAG}-${id}-0.png` });
  const keys = []; let triedBad = false, shot1 = false, ok = false, i = 0;
  for (; i < 90; i++) {
    const st = await pg.evaluate(() => ({ phase: RT.phase, key: RT.coachKey, gi: RT.gi, btn: !!document.querySelector('#coachGo'), rep: RT.replaying, sel: RT.sel.size, g3: RT.goals[3], text: (document.querySelector('.coach-text') || {}).textContent, final: !!RT.L.final, deep: !!RT.L.deep, onTarget: !!document.querySelector('.coach-on') }));
    if (keys[keys.length - 1] !== st.key) keys.push(st.key);
    if (st.g3) { ok = true; break; }
    if (st.rep) { await wait(300); continue; }
    if (st.final) { await pg.evaluate(() => { const i = RT.state.ans.findIndex((a) => a.r == null || a.f == null); if (i >= 0) { const x = INCIDENTS[i]; const a = RT.state.ans[i]; document.querySelector(a.r == null ? `button[data-i="${i}"][data-r="${x.r}"]` : `button[data-i="${i}"][data-f="${x.a}"]`).click(); } }); await wait(80); continue; }
    if (st.phase === 'patch' && !shot1) { shot1 = true; await wait(500); await pg.screenshot({ path: `${shots}/c-${TAG}-${id}-1.png` }); }
    if (st.phase === 'patch' && st.sel === 0 && !triedBad) {
      triedBad = true;
      const bad = await pg.evaluate(() => RT.L.fixes.filter((f) => f.kind === 'bad').map((f) => f.id));
      if (bad.length) { await pg.evaluate((bad) => bad.forEach((id) => document.querySelector(`.fix[data-id="${id}"] input`).click()), bad); await wait(250); continue; }
      await pg.evaluate(() => document.querySelector('.fix input').click()); await wait(250); continue;
    }
    if (st.phase === 'learn') { await pg.screenshot({ path: `${shots}/c-${TAG}-${id}-2.png` }); await pg.evaluate(() => { const o = document.querySelector(`#quiz .opt[data-i="${RT.L.quiz.answer}"]`); if (o) o.click(); }); await wait(300); continue; }
    const dk = `${id}:${st.gi}`;
    if (st.deep && DT[dk] && st.phase === 'attack') {
      const isRead = await pg.evaluate(() => { const g = RT.L.guide[RT.gi]; return !!(g && g.read); });
      if (!isRead) { await pg.evaluate(DT[dk]); await wait(400); continue; }
    }
    if (st.btn) { await pg.click('#coachGo'); await wait(st.phase === 'attack' ? 450 : 350); continue; }
    await wait(400);
  }
  await pg.screenshot({ path: `${shots}/c-${TAG}-${id}-3.png` });
  report.push(`${id}: solved=${ok} iterations=${i} steps=${keys.length}${ok ? '' : ' STUCK at ' + keys[keys.length - 1]}`);
}
console.log(report.join('\n'));
console.log('ERRORS:', errors.length ? [...new Set(errors)].join('\n') : 'none');
await b.close(); server.close();
process.exitCode = errors.length || report.some((r) => !/solved=true/.test(r)) ? 1 : 0;
