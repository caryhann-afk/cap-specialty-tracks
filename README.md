# CAP Specialty Tracks

Installable web app (PWA) for Civil Air Patrol senior members to track specialty track training and print the official checklists.

## Tracks
- `public/tracks/ops.js` – **Operations Officer, CAPP 70-1** (Revised 15 Oct 2025) — Technician, Senior, Master

## What it does
- Member profile (name, grade, CAPID, unit charter) — prints on each checklist
- PD levels and ES/aircrew qualifications (Attachment 1) with dates earned
- Track setup: start date, rating award dates, OJT supervisor
- Duty assignments (Ops Officer / Assistant Ops Officer, squadron → national)
- Every requirement word-for-word; tap to sign off with date, initials and notes
- Automatic items: PD level, time in training, months of service at the right level, qualification held 18/24 months, supervisory qualification — with the date each will be met
- Checks: Senior/Master conference must be after the prior rating; Master SAR/ICS course must differ from the Senior one
- Reading list of primary and related regulations
- Fills in the official Technician / Senior / Master Level Training Checklist (initials + dates, name, grade, CAPID, unit, optional commander signature and date) — preview, download, print, share
- Several members on one device (for OJT supervisors), backup/restore to a JSON file
- Works offline; data is kept on the device (localStorage)
- Phone ↔ computer sync with a 20-character sync code (Cloudflare Pages Function + Workers KV)

## Adding a track
1. Put the track's checklist pages in `public/tracks/<id>-checklists.pdf`.
2. Copy `public/tracks/ops.js` to `public/tracks/<id>.js` and replace the requirements and row positions (`pdf.rows` = [top, bottom] in PDF points from the top of the page).
3. Add `<script src="tracks/<id>.js"></script>` to `public/index.html` and list both files in `public/sw.js`.

## Deploy (Cloudflare Pages, connected to GitHub)
Static files only — no build step. Build command: none. Build output directory: `public`. Every push to `main` redeploys.

## Sync setup (one time)
`functions/api/sync/[key].js` runs as a Cloudflare Pages Function. It needs a Workers KV namespace bound to the Pages project:
Workers & Pages → KV → create namespace `cap-specialty-tracks-sync`; then the Pages project → Settings → Bindings → Add → KV namespace,
variable name `SYNC`, pick that namespace; then redeploy. Without it the app still works, but sync shows "KV binding SYNC is missing".

## Updating
When you change any file in `public/`, bump `VERSION` in `public/sw.js` so installed copies refresh.
