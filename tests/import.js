// Rental Agreement import: ERP link (#ra~...) and pasted agreement text, with the cleanup rules.
// All names, numbers, sites and addresses here are made up; each case copies the shape of a real messy record.
const { chromium } = require('playwright');
const OUT = process.argv[3];
const BASE = 'http://localhost:8765/';
const link = o => BASE + '#ra' + Object.entries(o).map(([k, v]) => '~' + k + '=' + v).join('');
(async () => {
  const b = await chromium.launch({ ...(process.env.PWCHROME ? { executablePath: process.env.PWCHROME } : {}) });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const val = id => pg.$eval('#' + id, e => e.value);
  // 1) agreement 9101: contact name holds a ship-to address, cell holds name+phone+email, email holds a PO note
  await pg.goto(link({ id: '9101', job: 'SP26-9414', site: 'EXAMPLE DC Utah', addr: '100 Example Parkway Testville, UT', asset: 'TRL900', cust: 'Example Rentals Co',
    c1: 'SHIP TO -- B12 200 Sample Rd Testville, UT 84000', c2: 'Pat Example 555-010-0123d pat@example.com', c3: 'Sent PO - Sam Sample - 555.010.0456', start: '11/30/2026' }));
  await pg.waitForSelector('#ra-go');
  ok(await val('ra-job') === 'SP26-9414' && await val('ra-site') === 'EXAMPLE DC Utah' && await val('ra-assets') === 'TRL900', '9101: job, site, asset');
  ok(await val('ra-phone') === '(555) 010-0123', '9101: phone found past the ship-to line and the stray "d": ' + await val('ra-phone'));
  ok((await val('ra-contact')).startsWith('SHIP TO') && (await val('ra-contact')).includes('Pat Example'), '9101: full contact text kept for the tech to check');
  ok(!(await pg.evaluate(() => location.hash)), 'customer details cleared from the address bar');
  await pg.click('#ra-go'); await pg.waitForSelector('#tiles .tile');
  ok(await pg.evaluate(() => { const w = FieldBook.current().wo, r = FieldBook.current().ra; return w.job === 'SP26-9414' && w.address.startsWith('100 ') && w.phone === '(555) 010-0123' && r.id === '9101' && r.customer === 'Example Rentals Co'; }), 'Work Order filled; agreement ID kept on the job');
  // 2) the same link again: warns it is already a job
  await pg.goto(link({ id: '9101', job: 'SP26-9414', site: 'EXAMPLE DC Utah' })); await pg.waitForSelector('#ra-go');
  ok((await pg.textContent('#sbody')).includes('already a job on this device'), 'same agreement twice: warns and offers the existing job');
  await pg.click('#sclose');
  // 3) agreement 9102: job number buried in site name with extra words
  await pg.goto(link({ id: '9102', job: 'ACME SP26-9130 NCC', site: 'ACME SP26-9130 NCC', addr: '300 Sample Road Testtown DE 19700', asset: 'DS900, CHG900' }));
  await pg.waitForSelector('#ra-go');
  ok(await val('ra-job') === 'SP26-9130' && await val('ra-site') === 'ACME NCC' && await val('ra-assets') === 'DS900 CHG900', '9102: job pulled out, site cleaned: ' + await val('ra-site'));
  ok((await pg.textContent('#sbody')).includes('ERP says: ACME SP26-9130 NCC'), '9102: original ERP text shown under a cleaned field');
  await pg.click('#sclose');
  // 4) agreement 9103: no job number, no contact
  await pg.goto(link({ id: '9103', job: '', site: 'Example Broadcast', addr: '400 Sample Parkway, Testville, GA 30000', asset: 'UPS900' }));
  await pg.waitForSelector('#ra-go');
  ok(await val('ra-job') === '' && await val('ra-phone') === '' && await val('ra-site') === 'Example Broadcast', '9103: blanks stay blank for the tech');
  await pg.click('#sclose');
  // 5) agreement 9104: incomplete "SP26-" is not taken as a job number
  await pg.goto(link({ id: '9104', job: 'SP26-', site: 'Example Bank', c1: 'Lee Sample: 555-010-0789' })); await pg.waitForSelector('#ra-go');
  ok(await val('ra-job') === '' && await val('ra-phone') === '(555) 010-0789', '9104: "SP26-" rejected, phone read from "Name: number"');
  await pg.click('#sclose');
  // 5b) a stray % in the data does not spoil the decoding
  await pg.goto(BASE + '#ra~id=9105~job=SP26-9105~site=Example%20Site%20at%2050%25%20load~c1=Kim%20Sample%20555-010-0999%20100%');
  await pg.waitForSelector('#ra-go');
  ok(await val('ra-site') === 'Example Site at 50% load' && await val('ra-phone') === '(555) 010-0999', 'stray % in the data: still decoded');
  await pg.click('#sclose');
  // 5c) closed rental (link carries ~end=): yellow warning with the dates; an open rental has none
  await pg.goto(link({ id: '9106', job: 'SP25-9106', site: 'Example Old Site', start: '02/03/2025 to 03/17/2025', end: '20250317' }));
  await pg.waitForSelector('#ra-go');
  const endedTxt = await pg.$eval('#ra-ended', e => e.textContent).catch(() => '');
  ok(endedTxt.includes('This rental ended 03/17/2025') && endedTxt.includes('02/03/2025 to 03/17/2025'), 'closed rental: warning with end date and rental period');
  ok(await pg.$eval('#ra-ended b', e => getComputedStyle(e).fontWeight >= 600), 'closed rental: dates in bold');
  await pg.click('#sclose');
  await pg.goto(link({ id: '9107', job: 'SP26-9107', site: 'Example New Site', start: '12/01/2026' })); await pg.waitForSelector('#ra-go');
  ok(!(await pg.$('#ra-ended')), 'open rental (no end): no warning');
  await pg.click('#sclose');
  // 6) paste: text copied from an agreement page
  await pg.goto(BASE); await pg.waitForSelector('#newJob'); await pg.click('#newJob'); await pg.click('#n-paste'); await pg.waitForSelector('#ra-text');
  await pg.fill('#ra-text', 'Rental Agreement 99999\nView\nEdit\nAgreement ID:\n9101\nRental Period:\nMonday, November 30, 2026\nSite Address:\n100 Example Parkway Testville, UT\nSite Contact Email:\nSent PO - Sam Sample - 555.010.0456\nCustomer:\nExample Rentals Co\nNotes:\nOUTBOUND - $1,234.00\nSite Contact Name:\nSHIP TO -- B12 200 Sample Rd Testville, UT 84000\nSubcontractor:\nPO# B12-TB-0000\nRented Asset:\nTRL900\nJob Number:\nSP26-9414\nSite Name:\nEXAMPLE DC Utah\nSite Contact Cell #:\nPat Example 555-010-0123d pat@example.com\nFiles:\nQuote');
  await pg.click('#ra-read'); await pg.waitForSelector('#ra-go');
  ok(await val('ra-job') === 'SP26-9414' && await val('ra-site') === 'EXAMPLE DC Utah' && await val('ra-assets') === 'TRL900' && (await val('ra-address')).startsWith('100 ') && await val('ra-phone') === '(555) 010-0123', 'paste: same result as the link');
  ok((await pg.textContent('#sbody')).includes('From Rental Agreement 99999'), 'paste: agreement number taken from the page title, like the ERP link');
  ok(!(await val('ra-contact')).includes('1,234') && !(await val('ra-address')).includes('PO#'), 'paste: notes and PO text stay out');
  await pg.screenshot({ path: OUT + '/import_card.png' });
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})();
