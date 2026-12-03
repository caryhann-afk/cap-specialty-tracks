# CAP Specialty Tracks

Installable web app (PWA) for Civil Air Patrol senior members to track specialty track training and print the official checklists.

## Tracks
All current specialty track guides from the CAP pamphlets page (superseded guides replaced by their newer pamphlet):

| File | Pamphlet | Track | Printout |
|---|---|---|---|
| ig | CAPP 40-20 | Inspector General | training record (pamphlet worksheet is a scan) |
| cc | CAPP 40-35 | Command (replaces CAPP 222) | official checklist |
| et | CAPP 40-40 | Education and Training Officer (replaces CAPP 204) | official checklist |
| hc, cdi | CAPP 40-80 | Chaplain; Character Development Instructor | official checklist |
| ho | CAPP 40-110 | Historian | official checklist |
| se | CAPP 40-160 | Safety Officer | training record (checklists are separate downloads) |
| ae | CAPP 50-2 | Aerospace Education Officer | official checklist |
| cp | CAPP 60-11 | Cadet Programs Officer | official checklist |
| ops | CAPP 70-1 | Operations Officer | official checklist |
| es | CAPP 70-3 | Emergency Services Officer (replaces CAPP 213) | official checklist |
| dp | CAPP 200 | Personnel Officer | official checklist |
| pa | CAPP 201 | Public Affairs Officer | official checklist |
| fm | CAPP 202 | Financial Management | official checklist |
| da | CAPP 205 | Administration | official checklist |
| lg | CAPP 206 | Logistics Officer | official checklist |
| dov | CAPP 212 | Standardization/Evaluation Officer | official checklist |
| dc | CAPP 214 | Communications Officer | official checklist |
| ja | CAPP 219 | Legal Officer | official checklist |
| rr | CAPP 226 | Recruiting and Retention Officer | training record (no checklist in pamphlet) |
| it | CAPP 227 | Information Technology Officer | training record |

`tools/` has the scripts that pulled each pamphlet's requirements and checklist row positions (pdfplumber + qpdf).
When CAP revises a pamphlet, download it, re-run the matching build script, and check the filled PDF.

## What it does
- Member profile (name, grade, CAPID, unit charter) — prints on each checklist
- PD levels and ES/aircrew qualifications (Attachment 1) with dates earned
- Track setup: start date, rating award dates, OJT supervisor
- Duty assignments (Ops Officer / Assistant Ops Officer, squadron → national)
- Pick your tracks when you create a profile (or any time with **Choose tracks**)
- Every requirement word-for-word; tap to sign off with date, initials and notes; "complete N of the following" groups are counted correctly
- Automatic items: PD level, time in training, months of service at the right level, qualification held 18/24 months, supervisory qualification — with the date each will be met
- Checks: Senior/Master conference must be after the prior rating; Master SAR/ICS course must differ from the Senior one
- Reading list of primary and related regulations
- Fills in the official Technician / Senior / Master Level Training Checklist (initials + dates, name, grade, CAPID, unit, optional commander signature and date) — preview, download, print, share
- Several members on one device (for OJT supervisors), backup/restore to a JSON file
- Works offline; data is kept on the device (localStorage)
- No sign-in: members set up their profile with their CAPID and their record syncs automatically (same CAPID on another device brings it over). Admins enter the **admin sync code** to sync everyone's records: roster with everyone's progress, add to any record, add/remove members. Admin sync only works for CAPIDs on the admin list (owner 776705 adds the others in the app).
- Records are stored in Workers KV (`worker/api.js`); each device keeps an offline copy and sends changes as small edits, so two people editing one record don't overwrite each other
- Time in position on every track (duty assignments, total and current service) with automatic service-time checks
- Remove a specialty track that was added by mistake

## Adding a track
1. Put the track's checklist pages in `public/tracks/<id>-checklists.pdf`.
2. Copy `public/tracks/ops.js` to `public/tracks/<id>.js` and replace the requirements and row positions (`pdf.rows` = [top, bottom] in PDF points from the top of the page).
3. Add `<script src="tracks/<id>.js"></script>` to `public/index.html` and list both files in `public/sw.js`.

## Deploy (Cloudflare Worker with static assets, connected to GitHub)
`wrangler.jsonc` serves `public/` as static assets and runs `worker/index.js` for the sync API at `/api/sync/<code>`.
The sync data lives in the Workers KV namespace `cap-specialty-tracks-sync`, bound as `SYNC` in `wrangler.jsonc`.
Every push to `main` redeploys.

## Updating
When you change any file in `public/`, bump `VERSION` in `public/sw.js` so installed copies refresh.
