// Offline + security lock: sw.js is real, the app reopens with no signal, and the page cannot reach other sites.
const { chromium } = require('playwright');
const OUT = process.argv[3]; const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ ...(process.env.PWCHROME ? { executablePath: process.env.PWCHROME } : {}) });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);

  await pg.goto(BASE); await pg.waitForSelector('#newJob');
  const sw = await pg.evaluate(async () => (await (await fetch('sw.js', { cache: 'no-store' })).text()));
  ok(sw.length > 500 && sw.includes('addEventListener("fetch"'), 'sw.js is a real service worker (' + sw.length + ' bytes)');
  const ver = (await pg.textContent('#ver')).match(/v([\d.]+)/)[1];
  ok(/fb-\d{4}-\d{2}-\d{2}[a-z]/.test(sw), 'sw.js carries a dated cache name');
  const csp = await pg.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
  ok(!!csp && csp.includes("connect-src 'self'") && csp.includes("default-src 'self'"), 'security lock present in <head>');

  await pg.evaluate(() => navigator.serviceWorker.ready);
  await pg.reload(); await pg.waitForSelector('#newJob');
  ok(await pg.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');

  // Lock: a request to another site is refused by the browser.
  const blocked = await pg.evaluate(async () => {
    let v = false; document.addEventListener('securitypolicyviolation', () => { v = true; });
    try { await fetch('https://example.com/x'); } catch (e) {}
    await new Promise(r => setTimeout(r, 300)); return v;
  });
  ok(blocked, 'lock: fetch to another site is blocked (securitypolicyviolation)');
  const okErrs = errs.filter(e => !/example\.com/.test(e)); errs.length = 0; errs.push(...okErrs);

  // No signal: the app still opens, with packs.
  await ctx.setOffline(true);
  await pg.reload(); await pg.waitForSelector('#newJob', { timeout: 10000 });
  ok((await pg.textContent('#ver')).includes('v' + ver), 'offline: app reopens at v' + ver);
  const packsOk = await pg.evaluate(async () => { try { const r = await fetch('packs/g9k1m-pm.json'); return r.ok; } catch (e) { return false; } });
  ok(packsOk, 'offline: checklist packs load from cache');
  await pg.screenshot({ path: OUT + '/offline.png' });
  await ctx.setOffline(false);

  // Second page must not replace the cached FieldBook page (0.3.5).
  await pg.goto(BASE + 'survey.html'); await pg.waitForSelector('#mail');
  ok(!!(await pg.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content')), 'survey.html carries the security lock');
  await ctx.setOffline(true);
  await pg.goto(BASE); await pg.waitForSelector('#newJob', { timeout: 10000 });
  ok(true, 'offline after visiting survey.html: FieldBook still opens');
  await pg.goto(BASE + 'survey.html'); ok(!!(await pg.$('#mail')), 'offline: survey.html opens from cache');
  await ctx.setOffline(false);

  ok(errs.length === 0, 'no script or security-policy errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
})();
