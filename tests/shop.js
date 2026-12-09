// Shop job + help: shop button fills site/address, PM set to Shop, file name by asset; help guide on first run.
const { chromium } = require('playwright');
const OUT = process.argv[3]; const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ ...(process.env.PWCHROME ? { executablePath: process.env.PWCHROME } : {}) });
  const pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  await pg.goto(BASE); await pg.waitForSelector('#newJob');
  ok(await pg.isVisible('#helpHint'), 'first run: "New to FieldBook?" banner shows');
  await pg.click('#helpOpen'); await pg.waitForSelector('.help');
  ok((await pg.textContent('#sbody')).includes('Start FieldBook job') && (await pg.$$('.help li')).length === 6, 'help guide: 6 steps, mentions the ERP button');
  await pg.screenshot({ path: OUT + '/help.png' }); await pg.click('#sclose');
  ok(!(await pg.isVisible('#helpHint')), 'banner gone after the guide is opened');
  await pg.reload(); await pg.waitForSelector('#newJob'); ok(!(await pg.isVisible('#helpHint')), 'banner stays gone after reload');
  await pg.click('#newJob'); await pg.click('#n-shop'); await pg.waitForSelector('#s-go');
  await pg.click('#s-go'); ok((await pg.$('#s-go')) !== null, 'shop job needs an asset');
  await pg.fill('#s-assets', 'trl046, trl033'); await pg.click('#s-go'); await pg.waitForSelector('#tiles .tile');
  ok(await pg.evaluate(() => { const w = FieldBook.current().wo; return w.site === 'Sure Power Shop' && w.address.startsWith('200 Industrial Highway') && w.assets === 'TRL046 TRL033' && !w.job && FieldBook.current().shop; }), 'shop job: site, address, assets, no job #');
  await pg.click('[data-go="addcl"]'); await pg.waitForSelector('#a-go');
  await pg.check('input[name=pk][value="g9k1m-pm"]'); await pg.fill('#a-asset', 'TRL046'); await pg.click('#a-go');
  await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => FieldBook.current().checklists[0].location === 'shop'), 'PM checklist set to Shop automatically');
  const name = await pg.evaluate(() => FieldBook.baseName());
  ok(/^TRL046 Shop PM \d{4}-\d{2}-\d{2}$/.test(name), 'file name by asset: ' + name);
  console.log('ERRORS', JSON.stringify(errs)); await b.close();
})();
