# Sure Power FieldBook

**Open it:** https://dsen-261021-1302.github.io/fieldbook/

FieldBook is the field app for Sure Power UPS Rental technicians. One **job** holds the Work Order, one checklist per asset, and the photos. When you're done (or at the end of each day) you tap **Send** and get **one PDF + one CSV** to email, text or drop in Drive. Both files go into the rental database.

It runs in the phone or laptop browser, installs like an app, and works with no signal.

## Install (once per device)

- **iPhone / iPad:** open the link in **Safari** → Share button → **Add to Home Screen**.
- **Android:** open the link in **Chrome** → ⋮ menu → **Install app** (or **Add to Home screen**).
- **Laptop (Chrome or Edge):** open the link → install icon at the right of the address bar.

Open it once with signal after installing. After that it opens anywhere.

## Using it

1. **+ New job** → job #, site, assets, technician.
2. **Work Order**: fill in the fields, the QTY / TYPE / DESCRIPTION rows and comments. The S.P.I. rep and the customer sign with a finger. These two signatures also print on every checklist.
3. **+ Add checklist**: pick the checklist and the asset #. One checklist per asset.
4. **Screen photos** (top of the checklist, all optional): take any of the listed screens. Drag the red corners to crop to the display, or **Use whole photo**. Each row shows the TMEIC screen code and how to get there. Extra photos are optional: use **Extra photo** in any section, and add notes to any photo.
5. Some sections ask for **test conditions** first (G9K1M PM section 5: shop, or customer site with authorization and load on maintenance bypass). Choose **Not performed** when the load stays online; that section then prints as NOT PERFORMED instead of unchecked lines. Readings with a spec turn red when out of range and print with "!".
6. Tick each line, add notes or settings, then tick **CERT** for the section yourself. "Mark all passed" never ticks CERT.
7. **Photos not permitted at this site** (job screen): turn it on only when the site bans photos, and give the reason. Screen photos are skipped, and the PDF (page 1) and CSV state the reason.
8. **Photos** (on the job screen): damage, nameplates, site conditions.
9. **Send PDF + CSV**. Send as often as you like. Each send is a complete copy of the whole job.
10. **Job done: clear this job…** only after the final send. Cleared jobs can be restored for 7 days.

Photos are checked for blur, glare and darkness and saved at **80 kB or less** each, so a full startup with photos is about 1 MB.

## What's in the files

- **PDF**: the Work Order page (laid out like the Sure Power Work Order), then each checklist with a header on every page, PASS checkmarks, notes, CERT rows, readings, comments and signatures. **Checklist pages carry no photos, so they look the same on every job.** All photos come last (printing optional): screen photos taken, in list order, then extra photos tagged to their section, then job photos. Page 1 says which pages are photos. Every page has "page n of N" and the pack version.
- **CSV**: one row per Work Order field, checklist line (PASS / OPEN), reading, CERT, suggested screen photo (TAKEN / NOT TAKEN), test conditions and photo, for Excel and the Trailer History Generator.

## Privacy: important

Jobs, photos and signatures stay **on the device** until you send them. Nothing is uploaded anywhere by the app.

**Never upload a job, PDF, CSV, photo or signature to this repository.** This repository is public and holds only the blank app.

Phone storage can be cleared by the phone itself when space runs low. **Send your progress at the end of each day.** The app reminds you.

## Checklists (content packs)

Checklist content lives in `packs/` as data, so a new checklist is a new file, not new code.

| Pack | Checklist | Version |
|---|---|---|
| `g9k1m-sms` | G9K1M SMS Startup Checklist, Toshiba G9000 1000 kVA SMS. 92 lines, 17 suggested screen photos (TMEIC L300 screen tree 3JAA0004) including CONTROL DATA 1/4-4/4 and test-mode SETUP1/SETUP2 | 1.3.0 (2026-12-07) |
| `g9k1m-pm` | G9K1M PM Checklist, Toshiba G9000 1000 kVA trailer, T1 / T2. 6 sections, 47 lines; PM location (Shop / Customer site), firmware record, SOC, shop / maintenance-bypass tests with test conditions, Sentinel zone map table (UPS TB / HVAC lockout / NO-NC per zone). 11 suggested photos | 1.2.0 (2026-12-07) |

Planned: G9000 225 / 500 kVA SMS, Toshiba standalone, Vertiv / NPower PM, load test.

## Developer mode

Enter job # **LTCOLUMBO** to create a synthetic demo job (fake screens, fake readings). Automated test: `tests/e2e.js` (Playwright; run against a local server, `node tests/e2e.js <photo-folder> <out-folder>`; test photos are kept locally, never in this repo).

## Feedback survey

https://dsen-261021-1302.github.io/fieldbook/survey.html: about 2 minutes, mostly taps. Answers go by email to Don, cc John, with a `DATA` line at the end for tallying.

## Security

- **Security lock:** `index.html` carries a Content-Security-Policy line at the top of `<head>`. The app may load and connect only to its own site; photos, PDFs and downloads use `blob:` / `data:`. Every page keeps this line. Removing or loosening it is a deliberate decision, never a side effect of another change.
- Text that arrives in a link (Work Order link, Rental Agreement link) is always shown through `esc()`, never as raw HTML.
- **`sw.js` must never be empty.** It is what lets FieldBook open with no signal. Bump its cache name on every release; `tests/offline.js` checks it.

## Change log

- **0.3.5 · 2026-12-29**: FieldBook Survey at `survey.html` (SRV2026-12-29): tap-and-slide feedback, voice boxes, answers emailed to Don with John cc'd; nothing is stored. Service worker now caches each page under its own name (before, visiting a second page could replace the cached FieldBook page used offline).
- **0.3.4 · 2026-12-18**: Restored the offline service worker (`sw.js` was committed empty in 0.3.3, so the app could not open without signal). Added the security lock (Content-Security-Policy: the app connects only to its own site). New test `tests/offline.js`.
- **0.3.3 · 2026-12-09**: How to use guide covers the office Work Order link (tech: tap the link; office: Send Work Order to a tech).
- **0.3.2 · 2026-12-09**: **Send Work Order to a tech (link)** on the job screen. The office fills the Work Order (Type / Description rows, Ordered by, comments) and texts or emails a link; tapping it opens the job on the tech's phone with that Work Order. Compressed, after "#" only, no signatures; duplicate-link warning. Test: tests/wolink.js.
- **0.3.1 · 2026-12-09**: **Shop job** on the New job screen (asset + technician only; Site = Sure Power Shop, 200 Industrial Highway, Ridley Park, PA 19078; a PM is set to Shop; files named by asset, e.g. "TRL046 Shop PM 2026-12-09"). **How to use FieldBook** guide on the home screen, with a "New to FieldBook?" banner until it is opened once.
- **0.3.0 · 2026-12-08**: The ERP asset Rental History page splits open and closed rentals: open rentals get a large green Start FieldBook job button at the top, closed rentals sit below a gap with a small gray FieldBook link. A closed-rental link carries the end date, and FieldBook shows a yellow "This rental ended …" warning with the rental period in bold.
- **0.2.9 · 2026-12-08**: The ERP's Technician Rental Lookup now carries the Open in FieldBook link on every row. Link data is decoded piece by piece (a stray "%" can't spoil it); a pasted agreement takes its number from the page title, same as the link.
- **0.2.8 · 2026-12-08**: Start a job from a Rental Agreement. The ERP's Technician Rental Lookup has an "Open in FieldBook" link per agreement (details ride after "#", never sent to the web server, and are cleared from the address bar on arrival); or paste the agreement page's text from New job. FieldBook takes the SP##-#### job number wherever it appears, the first phone number in any contact field, and the full contact text for the tech to check, shows the ERP's original text under any field it cleaned, and warns when the agreement is already a job on the device.
- **0.2.7 · 2026-12-08**: Checklist versions are kept. A job always opens, prints and exports on the checklist version it was started on (every earlier version ships in packs/archive/), so a later checklist change never moves a tech's ticks or notes to different lines. The checklist header shows when a job is on an older version. Fixed: a tick or note made just before tapping Back (or closing Send) could be lost; the job screen now keeps the open job and saves pending edits first.
- **0.2.6 · 2026-12-07**: Sections can carry a reference table (printed whole, never split). G9K1M PM 1.2.0: section 6 Sentinel zone map from Don's EXTERNAL_OUTPUT_PORTS_UPS_to_SENSAPHONE sheet; zone lines 31-42 shortened to the check; Zone 10 = UPS Total Alarm.
- **0.2.5 · 2026-12-07**: PM location asked once (Shop / Customer site): customer lines print N/A at the shop, and the shop sets the section 5 test conditions. Line numbers never jump: a not-performed section prints one row, "Lines 20–30: not performed". A CERT always prints with its section's last lines or readings. Technician comments box doubled when it fits on the page. Send warns when a checklist's asset is not on the Work Order.
- **0.2.4 · 2026-12-07**: New **G9K1M PM** pack 1.0.0. All photos optional (no MISSING warnings or placeholders). Section test conditions (shop / maintenance bypass / not performed). Readings can carry a spec (red when out of range, "!" in the PDF), and text or choice fields. Startup pack 1.3.0: software-version lines and screens moved to the PM; CONTROL DATA 1/4-4/4 screens added. PDF prints ≥, Ω and → correctly.
- **0.2.3 · 2026-10-27**: G9K1M pack 1.2.0 adds the required screen **Software Version (UPS FPGA)** (16 required screens).

- **0.2.2 · 2026-10-27**: Every photo of a required screen is shown (not just the first), so any can be opened and deleted. New **Other photos** list on each checklist. **Move to…** on every photo: another required screen, a section, or job photos.

- **0.2.1 · 2026-10-26**: "Photos not permitted at this site" switch with a required reason (and optional who said so), shown on the Work Order page and in the CSV.

- **0.2.0 · 2026-10-26**: Photos moved out of the checklist pages to the end of the PDF (printing optional). Each pack lists its minimum required screen photos; Send warns about missing ones; the CSV lists each as TAKEN or MISSING. Photo notes print under the photo.

- **0.1.0 · 2026-10-26**: First version. Jobs, Work Order with on-device signatures, G9K1M SMS startup checklist, per-section photos with crop and 80 kB compression, job photos, Send one PDF + one CSV, offline install, 7-day cleared-job restore, LTCOLUMBO demo.

Owner: Don Senavitis, Sure Power, Inc.
