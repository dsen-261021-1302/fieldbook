// G9K1M PM pack: test conditions, out-of-spec readings, choice/text fields, optional photos, PDF + CSV.
const { chromium } = require('playwright');
const OUT = process.argv[3];
(async () => {
  const b = await chromium.launch({ ...(process.env.PWCHROME ? { executablePath: process.env.PWCHROME } : {}) });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  await pg.goto('http://localhost:8765/'); await pg.waitForSelector('#newJob');
  await pg.click('#newJob'); await pg.fill('#n-job', 'SP26-7100'); await pg.fill('#n-tech', 'Test Tech'); await pg.fill('#n-site', 'Sure Power Shop'); await pg.fill('#n-assets', 'TRL046');
  await pg.click('#n-go'); await pg.waitForSelector('#tiles .tile');
  await pg.click('[data-go=addcl]'); await pg.check('input[name=pk][value="g9k1m-pm"]'); await pg.click('#a-go'); await pg.waitForSelector('details.sec');
  ok((await pg.$$('details.sec:not([data-sec=req]):not([data-sec=other])')).length === 6, '6 PM sections rendered');
  ok((await pg.$$('[data-pass]')).length === 47, '47 PM lines rendered');
  ok((await pg.textContent('#v-cl')).includes('Screen photos (optional)'), 'screen photos labelled optional');
  await pg.evaluate(() => document.querySelectorAll('details.sec').forEach(d => d.open = true));
  // choice + text fields
  await pg.selectOption('select[data-rd="UNIT|Trailer rating|"]', 'T2 (10-inch screen)');
  await pg.fill('input[data-rd="CONTROL (SH)|Bypass|"]', 'v3.10');
  // out of spec: lowest string 505 (< 508), float 544 ok
  await pg.fill('input[data-rd="BATTERY|Lowest string, at rest|VDC"]', '505');
  await pg.fill('input[data-rd="BATTERY|Float, online|VDC"]', '544');
  ok(await pg.$eval('input[data-rd="BATTERY|Lowest string, at rest|VDC"]', e => e.classList.contains('oos')), '505 VDC lowest string flagged out of spec');
  ok(!(await pg.$eval('input[data-rd="BATTERY|Float, online|VDC"]', e => e.classList.contains('oos'))), '544 VDC float in spec');
  // gate: not performed -> section 5 drops out of counts
  const before = await pg.evaluate(() => document.querySelector('#v-cl .progress').textContent);
  await pg.selectOption('#cl-loc', 'site'); await pg.waitForTimeout(300); await pg.evaluate(() => document.querySelectorAll('details.sec').forEach(d => d.open = true));
  await pg.selectOption('select[data-gate="5"]', 'skip'); await pg.waitForTimeout(300);
  const after = await pg.evaluate(() => document.querySelector('#v-cl .progress').textContent);
  ok(before.includes('of 47') && after.includes('of 36') && after.includes('CERT 0/5'), 'not performed removes 11 lines + CERT: ' + after.replace(/\s+/g, ' '));
  ok((await pg.$$('details[data-sec="5"] [data-pass]')).length === 0, 'skipped section hides its lines');
  ok((await pg.textContent('details[data-sec="5"] summary')).includes('NOT PERFORMED'), 'section 5 header says NOT PERFORMED');
  await pg.screenshot({ path: OUT + '/pm_01_checklist.png', fullPage: true });
  // send: no photo warnings
  await pg.click('#back'); await pg.click('#send'); await pg.waitForSelector('#doPdf');
  const sendTxt = await pg.textContent('#sheet');
  ok(!/photo/i.test(sendTxt.replace(/Share PDF[^]*$/, '')), 'no missing-photo warnings on send');
  let [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#doPdf')]); await dl.saveAs(OUT + '/pm.pdf');
  [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#doCsv')]); await dl.saveAs(OUT + '/pm.csv');
  console.log('pdf name', dl.suggestedFilename());
  // second checklist: shop conditions, section 5 performed
  await pg.click('#sclose'); await pg.click('[data-go=addcl]'); await pg.check('input[name=pk][value="g9k1m-pm"]'); await pg.fill('#a-asset', 'TRL033'); await pg.click('#a-go'); await pg.waitForSelector('details.sec');
  await pg.evaluate(() => document.querySelectorAll('details.sec').forEach(d => d.open = true));
  await pg.selectOption('#cl-loc', 'shop'); await pg.waitForTimeout(300); await pg.evaluate(() => document.querySelectorAll('details.sec').forEach(d => d.open = true));
  ok((await pg.$$('select[data-gate="5"]')).length === 0 && (await pg.textContent('details[data-sec="5"]')).includes('set by PM location'), 'shop sets section 5 conditions automatically');
  ok((await pg.$$('details[data-sec="5"] [data-pass]')).length === 11, 'shop conditions show the 11 test lines');
  ok((await pg.$$('details[data-sec="1"] [data-pass]')).length === 1 && (await pg.$$('details[data-sec="1"] .it.na')).length === 2, 'customer lines 1-2 are N/A at the shop');
  ok((await pg.textContent('#v-cl .progress')).includes('of 45'), 'shop PM counts 45 lines');
  await pg.fill('input[data-rd="SCR RESISTANCE (NO POWER)|SCR 2|kΩ"]', '12');
  ok(await pg.$eval('input[data-rd="SCR RESISTANCE (NO POWER)|SCR 2|kΩ"]', e => e.classList.contains('oos')), 'SCR 12 kΩ flagged');
  await pg.waitForTimeout(600); await pg.reload(); await pg.waitForSelector('[data-open]'); await pg.click('[data-open]'); await pg.waitForSelector('#tiles');
  console.log(JSON.stringify(await pg.evaluate(() => FieldBook.current().checklists.map(c=>({a:c.asset,g:c.gates,r:c.readings['UNIT|Trailer rating|']})))));
  ok(await pg.evaluate(() => { const c = FieldBook.current().checklists; return c[0].gates[5] === 'skip' && c[1].location === 'shop' && c[0].location === 'site' && c[0].readings['UNIT|Trailer rating|'] === 'T2 (10-inch screen)'; }), 'gates and choice persist after reload');
  await pg.click('#send'); await pg.waitForSelector('#doPdf');
  ok((await pg.textContent('#sbody')).includes('asset TRL033 is not on the Work Order'), 'warns: TRL033 not on the Work Order');
  [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#doPdf')]); await dl.saveAs(OUT + '/pm2.pdf');
  [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#doCsv')]); await dl.saveAs(OUT + '/pm2.csv');
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})();
