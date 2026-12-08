// Pack versioning: a job opens, prints and exports on the checklist version it was started on.
const { chromium } = require('playwright');
const OUT = process.argv[3];
(async () => {
  const b = await chromium.launch({ ...(process.env.PWCHROME ? { executablePath: process.env.PWCHROME } : {}) });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  await pg.goto('http://localhost:8765/'); await pg.waitForSelector('#newJob');
  ok(await pg.evaluate(() => Object.keys(FieldBook.packVersions).sort().join(',') === 'g9k1m-pm@1.0.0,g9k1m-pm@1.1.0,g9k1m-pm@1.2.0,g9k1m-sms@1.0.0,g9k1m-sms@1.1.0,g9k1m-sms@1.2.0,g9k1m-sms@1.3.0'), 'all 7 checklist versions loaded');
  await pg.click('#newJob'); await pg.fill('#n-job', 'SP26-7200'); await pg.fill('#n-site', 'Version Test'); await pg.fill('#n-assets', 'TRL-T01');
  await pg.click('#n-go'); await pg.waitForSelector('#tiles .tile');
  await pg.click('[data-go=addcl]'); await pg.check('input[name=pk][value="g9k1m-sms"]'); await pg.click('#a-go'); await pg.waitForSelector('details.sec');
  // turn it into a job started on 1.2.0, with old line 55 ticked
  const old55 = await pg.evaluate(async () => { const c = FieldBook.current().checklists[0]; c.packVersion = '1.2.0'; c.items[55] = { pass: true, note: 'old-55' }; await FieldBook.save();
    const p = FieldBook.packVersions['g9k1m-sms@1.2.0']; for (const s of p.sections) for (const i of (s.items || [])) if (i.line === 55) return i.text; });
  await pg.waitForTimeout(400); await pg.reload(); await pg.waitForSelector('[data-open]'); await pg.click('[data-open]'); await pg.waitForSelector('#tiles .tile');
  await pg.click('[data-go=cl]'); await pg.waitForSelector('details.sec');
  ok((await pg.$$('[data-pass]')).length === 98, '1.2.0 job still shows its 98 lines (current 1.3.0 has 92)');
  ok((await pg.textContent('#v-cl')).includes('pack 1.2.0 (started on this version; current is 1.3.0)'), 'header names the version the job started on');
  await pg.evaluate(() => document.querySelectorAll('details.sec').forEach(d => d.open = true));
  const row = await pg.evaluate(() => { const i = document.querySelector('[data-pass="55"]'); const r = i.closest('.it'); return { tx: r.querySelector('.tx').textContent, on: i.checked, note: r.querySelector('[data-note]').value }; });
  ok(row.tx === old55 && row.on && row.note === 'old-55', 'line 55 tick and note stay on the same line text: ' + row.tx.slice(0, 50));
  await pg.click('#back'); await pg.click('#send'); await pg.waitForSelector('#doPdf');
  let [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#doPdf')]); await dl.saveAs(OUT + '/ver.pdf');
  [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#doCsv')]); await dl.saveAs(OUT + '/ver.csv');
  await pg.click('#sclose');
  // a version this device does not have: banner + send warning, falls back to current
  await pg.evaluate(async () => { FieldBook.current().checklists[0].packVersion = '9.9.9'; await FieldBook.save(); });
  await pg.click('[data-go=cl]'); await pg.waitForSelector('details.sec');
  ok((await pg.textContent('#v-cl')).includes('Checklist version 9.9.9 is not available on this device'), 'missing version shows a warning banner');
  await pg.click('#back'); await pg.click('#send'); await pg.waitForSelector('#doPdf');
  await pg.screenshot({path: OUT + '/ver_send2.png'});
  ok((await pg.textContent('#sbody')).includes('checklist version 9.9.9 is not on this device'), 'missing version warns on Send');
  await pg.click('#sclose');
  await pg.evaluate(async () => { FieldBook.current().checklists[0].packVersion = '1.3.0'; await FieldBook.save(); });
  await pg.click('[data-go=cl]'); await pg.waitForSelector('details.sec'); await pg.evaluate(() => document.querySelectorAll('details.sec').forEach(d => d.open = true));
  await pg.click('[data-pass="3"]'); await pg.click('#back'); await pg.waitForTimeout(150); await pg.reload(); await pg.waitForSelector('[data-open]');
  ok(await pg.evaluate(async () => { const r = indexedDB; return true; }), 'reloaded');
  await pg.click('[data-open]'); await pg.waitForSelector('#tiles .tile');
  ok(await pg.evaluate(() => !!(FieldBook.current().checklists[0].items[3] || {}).pass), 'a tick made just before Back is kept');
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})();
