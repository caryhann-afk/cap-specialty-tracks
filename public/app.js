/* CAP Specialty Tracks — tracks a senior member's specialty track training and fills in the official checklists.
   Each track lives in tracks/<id>.js (requirements word-for-word + where each row sits on the checklist PDF).
   Everything is stored on this device (localStorage). */
(function () {
  'use strict';
  const KEY = 'cap-specialty-tracks-v1';
  const TRACKS = window.TRACKS || {};
  const $ = s => document.querySelector(s);
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  const QUALS = {
    ADIS: 'Advanced Digital Imagery System Operator', AP: 'Airborne Photographer', AOBD: 'Air Operations Branch Director',
    CERT: 'Community Emergency Response Team', CUL: 'Communications Unit Leader', FASC: 'Finance/Admin Section Chief',
    FLM: 'Flight Line Marshaller', FLS: 'Flight Line Supervisor', GBD: 'Ground Branch Director', GTM: 'Ground Team Member (any level)',
    GTL: 'Ground Team Leader', IC: 'Incident Commander (any level)', LSC: 'Logistics Section Chief', MO: 'Mission Observer',
    MSO: 'Mission Safety Officer', MS: 'Mission Scanner', OSC: 'Operations Section Chief', PSC: 'Planning Section Chief',
    MP: 'SAR/DR Mission Pilot', UASMP: 'sUAS Mission Pilot', UAST: 'sUAS Technician', TMP: 'Transport Mission Pilot', UDF: 'Urban Direction Finding Team'
  };
  // Senior member grades (CAPR 35-5 abbreviations), grouped like sUAS Forms
  const GRADES = [
    ['Officer', ['2d Lt', '1st Lt', 'Capt', 'Maj', 'Lt Col', 'Col', 'Brig Gen', 'Maj Gen']],
    ['Flight officer', ['FO', 'TFO', 'SFO']],
    ['NCO', ['SSgt', 'TSgt', 'MSgt', 'SMSgt', 'CMSgt']],
    ['No grade', ['SM']]];
  const CAP_REGIONS = [['NER', 'Northeast'], ['MAR', 'Mid-Atlantic'], ['GLR', 'Great Lakes'], ['SER', 'Southeast'],
    ['NCR', 'North Central'], ['SWR', 'Southwest'], ['RMR', 'Rocky Mountain'], ['PCR', 'Pacific']];
  const CAP_WINGS = {
    NER: ['CT', 'MA', 'ME', 'NH', 'NJ', 'NY', 'PA', 'RI', 'VT'], MAR: ['DC', 'DE', 'MD', 'NC', 'SC', 'VA', 'WV'],
    GLR: ['IL', 'IN', 'KY', 'MI', 'OH', 'WI'], SER: ['AL', 'FL', 'GA', 'MS', 'PR', 'TN'], NCR: ['IA', 'KS', 'MN', 'MO', 'ND', 'NE', 'SD'],
    SWR: ['AR', 'AZ', 'LA', 'NM', 'OK', 'TX'], RMR: ['CO', 'ID', 'MT', 'UT', 'WY'], PCR: ['AK', 'CA', 'HI', 'NV', 'OR', 'WA'] };
  const WING_NAMES = { AK: 'Alaska', AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
    DC: 'National Capital', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', IA: 'Iowa', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana',
    KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', MA: 'Massachusetts', MD: 'Maryland', ME: 'Maine', MI: 'Michigan', MN: 'Minnesota',
    MO: 'Missouri', MS: 'Mississippi', MT: 'Montana', NC: 'North Carolina', ND: 'North Dakota', NE: 'Nebraska', NH: 'New Hampshire',
    NJ: 'New Jersey', NM: 'New Mexico', NV: 'Nevada', NY: 'New York', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
    PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
    VA: 'Virginia', VT: 'Vermont', WA: 'Washington', WI: 'Wisconsin', WV: 'West Virginia', WY: 'Wyoming' };
  const regionOfWing = w => Object.keys(CAP_WINGS).find(r => CAP_WINGS[r].indexOf(w) >= 0) || '';
  const ECHELONS = ['squadron', 'group', 'wing', 'region', 'national'];
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ---------- dates (ISO yyyy-mm-dd strings only; never new Date('yyyy-mm-dd'), which shifts a day in US time zones) ----------
  const pad2 = n => String(n).padStart(2, '0');
  function today() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parts(iso) { const p = String(iso).split('-').map(Number); return { y: p[0], m: p[1], d: p[2] }; }
  function utc(iso) { const p = parts(iso); return Date.UTC(p.y, p.m - 1, p.d); }
  function fromUtc(t) { const d = new Date(t); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function addMonths(iso, n) {
    const p = parts(iso); let m = p.m - 1 + n, y = p.y + Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return y + '-' + pad2(m + 1) + '-' + pad2(Math.min(p.d, last));
  }
  const addDays = (iso, n) => fromUtc(utc(iso) + n * 864e5);
  const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  function fmt(iso) { if (!iso) return ''; const p = parts(iso); return p.d + ' ' + MON[p.m - 1] + ' ' + p.y; }
  function untilText(iso) {
    const d = daysBetween(today(), iso); if (d <= 0) return 'now';
    if (d < 45) return d + ' day' + (d === 1 ? '' : 's');
    const mo = Math.round(d / 30.44); return mo + ' month' + (mo === 1 ? '' : 's');
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);

  // ---------- state ----------
  // Records live on the server (worker/api.js). This device keeps a copy for offline use plus a queue of unsent changes.
  //   members: capid -> record you can see   shadow: last saved copy (to work out what changed)   pending: unsent changes
  const KEY2 = 'cap-specialty-tracks-v2';
  let S = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY2)); if (s && s.members) return s; } catch (e) {}
    return { v: 2, auth: null, cur: null, members: {}, shadow: {}, pending: {}, roster: {}, help: {} };
  }
  function legacy() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.members ? s : null; } catch (e) { return null; } }
  function persist() { try { localStorage.setItem(KEY2, JSON.stringify(S)); } catch (e) { toast('Could not save on this device — storage is full.'); } }
  const M = () => S.members[S.cur] || null;
  const me = () => (S.auth && S.auth.user) || null;
  const isAdmin = () => !!(me() && me().role === 'admin');
  // Record an edit to a member: work out what changed since the last save, queue it, and send it.
  function save(m) {
    m = m || M(); if (!m || !m.capid) { persist(); return; }
    const id = m.capid, prev = S.shadow[id] ? JSON.parse(S.shadow[id]) : {}, ops = [];
    diff(prev, m, [], ops);
    if (ops.length) { (S.pending[id] = S.pending[id] || []).push(...ops); S.shadow[id] = JSON.stringify(m); }
    persist(); if (ops.length) queueFlush();
  }
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function diff(a, b, path, ops) {
    Object.keys(a).forEach(k => { if (!(k in b) || b[k] === undefined) ops.push({ p: path.concat(k), d: 1 }); });
    Object.keys(b).forEach(k => {
      if (b[k] === undefined) return;
      if (isObj(a[k]) && isObj(b[k])) diff(a[k], b[k], path.concat(k), ops);
      else if (!(k in a) || JSON.stringify(a[k]) !== JSON.stringify(b[k])) ops.push({ p: path.concat(k), v: b[k] });
    });
  }
  function applyOps(doc, ops) {
    ops.forEach(op => {
      if (!op.p.length) { doc = JSON.parse(JSON.stringify(op.v)); return; }
      let o = doc; for (let i = 0; i < op.p.length - 1; i++) { if (!isObj(o[op.p[i]])) o[op.p[i]] = {}; o = o[op.p[i]]; }
      const k = op.p[op.p.length - 1]; if (op.d) delete o[k]; else o[k] = JSON.parse(JSON.stringify(op.v));
    });
    return doc;
  }
  function TS(m, tid) {
    if (!m.tracks[tid]) m.tracks[tid] = { enrolled: '', awards: {}, ojtName: '', ojtIni: '', duty: [], items: {}, pubs: {}, cmd: {} };
    return m.tracks[tid];
  }
  const fullName = m => [m.last, m.first].filter(Boolean).join(', ') + (m.mi ? ' ' + m.mi.replace(/\.$/, '') + '.' : '');
  const shortName = m => ((m.grade ? m.grade + ' ' : '') + (m.first || '') + ' ' + (m.last || '')).trim() || 'New member';
  const initialsOf = m => m.ini || ((m.first || '')[0] || '') + ((m.mi || '')[0] || '') + ((m.last || '')[0] || '');

  // ---------- requirement logic ----------
  function evalAuto(T, m, ts, it) {
    let a = it.auto; const now = today();
    if (a.type === 'pd') {
      const d = m.pd[a.level];
      return d ? { met: true, date: d, text: 'PD Level ' + ROMAN[a.level] + ' completed ' + fmt(d) }
        : { met: false, text: 'Add your PD Level ' + ROMAN[a.level] + ' completion date on the home screen.' };
    }
    if (a.type === 'since') {
      const start = a.from === 'enrolled' ? ts.enrolled : ts.awards[a.from];
      const label = a.from === 'enrolled' ? 'track start date' : levelName(T, a.from) + ' rating date';
      if (!start) return { met: false, text: 'Enter your ' + label + ' (Track setup) to start the clock.' };
      const due = addMonths(start, a.months);
      return due <= now ? { met: true, date: due, text: a.months + ' months reached on ' + fmt(due) + ' (from ' + label + ' ' + fmt(start) + ')' }
        : { met: false, pending: true, date: due, text: untilText(due) + ' to go — met on ' + fmt(due) };
    }
    if (a.type === 'qual') {
      const set = T.quals[a.set];
      const qs = m.quals.filter(q => q.date && set.indexOf(q.code) >= 0).sort((x, y) => x.date < y.date ? -1 : 1);
      if (!qs.length) return { met: false, text: a.set === 'supervisory' ? 'Add a supervisory qualification (AOBD, GBD, IC, OSC or PSC) on the home screen.' : 'Add an Attachment 1 qualification on the home screen.' };
      const q = qs[0], due = addMonths(q.date, a.months);
      const base = q.code + ' earned ' + fmt(q.date);
      if (!a.months) return { met: true, date: q.date, text: base };
      return due <= now ? { met: true, date: due, text: base + ' — ' + a.months + ' months on ' + fmt(due) }
        : { met: false, pending: true, date: due, text: base + ' — ' + untilText(due) + ' to go, met on ' + fmt(due) };
    }
    if (a.type === 'duty') {
      const after = a.after ? ts.awards[a.after] : null;
      if (a.after && !after) return { met: false, text: 'Counts from your ' + levelName(T, a.after) + ' rating date — enter it in Track setup.' };
      const min = ECHELONS.indexOf(a.minLevel || 'squadron'); a = Object.assign({ minLevel: 'squadron' }, a);
      let iv = ts.duty.filter(d => d.start && ECHELONS.indexOf(d.level) >= min).map(d => {
        let s = d.start; if (after && s < after) s = after;
        return { s, e: d.end || now, open: !d.end };
      }).filter(x => x.s < x.e).sort((x, y) => x.s < y.s ? -1 : 1);
      if (!iv.length) return { met: false, text: 'Add your ' + (a.minLevel === 'squadron' ? '' : a.minLevel + '-level (or higher) ') + 'duty assignment under Time in position to count this.' };
      const merged = []; iv.forEach(x => { const l = merged[merged.length - 1]; if (l && x.s <= l.e) { if (x.e > l.e) { l.e = x.e; l.open = x.open; } } else merged.push(Object.assign({}, x)); });
      const need = daysBetween(merged[0].s, addMonths(merged[0].s, a.months));
      let cum = 0;
      for (const x of merged) {
        const len = daysBetween(x.s, x.e);
        if (cum + len >= need) { const d = addDays(x.s, need - cum); return { met: true, date: d, text: a.months + ' months of ' + a.minLevel + '-level (or higher) service reached ' + fmt(d) }; }
        cum += len;
      }
      const served = (cum / 30.44).toFixed(1).replace(/\.0$/, '');
      if (merged[merged.length - 1].open) { const d = addDays(now, need - cum); return { met: false, pending: true, date: d, text: served + ' of ' + a.months + ' months served — met on ' + fmt(d) + ' if you stay in the job' }; }
      return { met: false, text: served + ' of ' + a.months + ' months served. Add or update your duty assignment.' };
    }
    return { met: false, text: '' };
  }

  function itemState(T, m, ts, lv, it) {
    const rec = ts.items[lv.id + '.' + it.id] || {};
    const au = it.auto ? evalAuto(T, m, ts, it) : null;
    const st = { rec, au, done: false, date: null, ini: rec.ini || '', warn: '', fromAuto: false };
    const logged = (rec.entries || []).filter(e => e.date);
    if (rec.date) { st.done = true; st.date = rec.date; }
    else if (au && au.met) { st.done = true; st.date = au.date; st.fromAuto = true; }
    else if (it.count && logged.length >= it.count) { st.done = true; st.date = logged.map(e => e.date).sort().pop(); }
    if (it.after && st.date && ts.awards[it.after] && st.date < ts.awards[it.after]) st.warn = 'Dated before your ' + levelName(T, it.after) + ' rating — it must be after.';
    if (it.notSameAs && rec.course) { const o = ts.items[it.notSameAs] || {}; if (o.course && o.course === rec.course) st.warn = 'Same course you used for Senior — it must be a different one.'; }
    if (it.course && st.done && !rec.course) st.warn = 'Pick which course you attended.';
    return st;
  }
  function levelName(T, id) { const l = T.levels.find(x => x.id === id); return l ? l.name : id; }
  // A section with "pick" (e.g. "complete any 5 of the 7 tasks") counts as done once that many items are done.
  function sectionProgress(T, m, ts, lv, sec) {
    const done = sec.items.filter(it => itemState(T, m, ts, lv, it).done).length, need = sec.pick ? Math.min(sec.pick, sec.items.length) : sec.items.length;
    return { done, need, met: Math.min(done, need) };
  }
  function levelProgress(T, m, ts, lv) {
    let n = 0, d = 0; lv.sections.forEach(sec => { const p = sectionProgress(T, m, ts, lv, sec); n += p.need; d += p.met; });
    return { n, d, pct: n ? Math.round(d / n * 100) : 0 };
  }
  // Tracks in pamphlet order; the member's chosen tracks (old profiles: any track they've started, else Operations)
  // Time in training on every track: the Operations track's rule (6 / 12 / 18 months) is added to any level whose pamphlet
  // doesn't already have its own training-time requirement. These aren't printed on the official CAPP checklists.
  const TT = { tech: ['enrolled', 6, 'Train towards the Technician level of this specialty track for at least 6 months'],
               senior: ['tech', 12, 'Train in the Technician level of this specialty track for at least 12 months'],
               master: ['senior', 18, 'Train in the Senior level of this specialty track for at least 18 months'] };
  Object.values(TRACKS).forEach(T => T.levels.forEach(lv => {
    const has = lv.sections.some(sec => sec.items.some(it => it.auto && it.auto.type === 'since'));
    const r = TT[lv.id]; if (has || !r) return;
    lv.sections.push({ name: 'Time in Training', items: [{ id: 'tt', text: r[2], auto: { type: 'since', from: r[0], months: r[1] }, hint: 'Squadron standard for every track (from the Operations Officer guide) \u2014 counted automatically from your track start and rating dates. Not printed on the official checklist.' }] });
  }));
  const TRACK_LIST = Object.values(TRACKS).sort((a, b) => { const k = t => t.pub.replace(/[^\d-]/g, '').split('-').map(Number); const x = k(a), y = k(b); return (x[0] - y[0]) || ((x[1] || 0) - (y[1] || 0)) || a.title.localeCompare(b.title); });
  function chosen(m) { if (!Array.isArray(m.sel)) m.sel = Object.keys(m.tracks || {}).filter(id => TRACKS[id]); return m.sel.filter(id => TRACKS[id]); }
  // Training time: since the track start date, and on the current level since the previous rating was awarded
  function trainingTime(T, ts) {
    if (!ts || !ts.enrolled) return null;
    const now = today(), lv = workingLevel(T, ts), i = T.levels.indexOf(lv), prev = i > 0 ? T.levels[i - 1] : null;
    const allDone = T.levels.every(l => ts.awards[l.id]);
    const end = allDone ? ts.awards[T.levels[T.levels.length - 1].id] : now;
    const levelStart = prev && ts.awards[prev.id] ? ts.awards[prev.id] : ts.enrolled;
    return { total: Math.max(0, daysBetween(ts.enrolled, end)), level: lv, levelDays: allDone ? 0 : Math.max(0, daysBetween(levelStart, now)), levelStart, allDone };
  }
  function trainingLine(T, ts) {
    const t = trainingTime(T, ts);
    if (!t) return 'Training time: add the date you started this track';
    return t.allDone ? 'Trained ' + ymText(t.total) + ' (all levels awarded)' : 'Training ' + ymText(t.total) + ' \u00b7 ' + esc(t.level.name) + ' level ' + ymText(t.levelDays);
  }
  function workingLevel(T, ts) { return T.levels.find(l => !ts.awards[l.id]) || T.levels[T.levels.length - 1]; }

  // ---------- routing / render ----------
  function route() {
    const h = location.hash.replace(/^#\/?/, '').split('/');
    if (!me()) return renderWelcome();
    $('#app').dataset.track = ''; $('#app').dataset.level = '';
    if (h[0] === 'm' && S.members[h[1]] && (isAdmin() || h[1] === me().capid)) S.cur = h[1];
    if (!M() || (!isAdmin() && S.cur !== me().capid)) S.cur = me().capid;
    if (h[0] === 't' && TRACKS[h[1]] && M()) return renderTrack(TRACKS[h[1]], h[2]);
    if (isAdmin() && h[0] !== 'm') return renderRoster();
    renderHome();
  }
  let lastPull = 0;
  addEventListener('hashchange', () => { if (!/^#\/t\//.test(location.hash)) setupOpen = null; route(); scrollTo(0, 0); if (S.auth && Date.now() - lastPull > 15000) { lastPull = Date.now(); pull(); } });
  function rerender() { const y = scrollY; route(); scrollTo(0, y); }

  function renderHome() {
    const m = M(), app = $('#app');
    if (!m) { app.innerHTML = `<section class="card"><h2>Loading your record\u2026</h2><p class="muted small">${esc(syncMsg || '')}</p></section>`; return; }
    const own = m.capid === me().capid;
    const pdRows = [1, 2, 3, 4, 5].map(l => `<div class="list-row"><div class="grow"><b>Level ${ROMAN[l]}</b></div>
      <input type="date" style="max-width:190px;margin:0" data-pd="${l}" value="${esc(m.pd[l] || '')}" aria-label="Level ${ROMAN[l]} completed"></div>`).join('');
    const qualRows = m.quals.length ? m.quals.slice().sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1).map(q => `<div class="list-row"><div class="grow"><b>${esc(q.code === 'OTHER' ? q.name : q.code)}</b> <span class="muted small">${esc(q.code === 'OTHER' ? '' : QUALS[q.code] || '')}</span><div class="tiny muted">Earned ${esc(fmt(q.date)) || '—'}</div></div>
      <button class="link-btn" data-act="editQual" data-id="${q.id}">Edit</button></div>`).join('') : '<p class="muted small">None yet. Add the ES / aircrew qualifications you hold — several track requirements check these automatically.</p>';
    const mine = chosen(m).map(id => TRACKS[id]);
    const trackCards = !mine.length ? '<p class="muted small">You haven\u2019t picked a specialty track yet. Tap <b>Choose tracks</b> to pick the ones you\u2019re working on.</p>' : mine.map(T => {
      const ts = m.tracks[T.id];
      if (!ts) return `<a class="track-card" href="#/t/${T.id}"><span class="badge">${esc(T.code)}</span><span class="track-text"><b>${esc(T.title)}</b><span class="muted small">${esc(T.pub)} · Not started — tap to begin</span></span><span class="chev">›</span></a>`;
      const lv = workingLevel(T, ts), p = levelProgress(T, m, ts, lv);
      const awarded = T.levels.filter(l => ts.awards[l.id]).map(l => `<span class="pill ok">${esc(l.name)} ✓</span>`).join(' ');
      const allDone = T.levels.every(l => ts.awards[l.id]);
      return `<a class="track-card" href="#/t/${T.id}"><span class="badge">${esc(T.code)}</span><span class="track-text"><b>${esc(T.title)}</b>
        <span class="muted small">${allDone ? 'Master rating awarded' : 'Working on ' + esc(lv.name) + ' — ' + p.d + ' of ' + p.n + ' requirements'}</span>
        <span class="muted tiny">${trainingLine(T, ts)}</span>
        ${allDone ? '' : `<span class="bar${p.pct === 100 ? ' done' : ''}"><span style="width:${p.pct}%"></span></span>`}${awarded ? '<span>' + awarded + '</span>' : ''}</span><span class="chev">›</span></a>`;
    }).join('');
    app.innerHTML = `
      ${isAdmin() ? `<a class="back" href="#/">\u2039 Squadron roster</a>` : ''}
      <section class="card"><div class="member"><div class="avatar">${esc(initialsOf(m).toUpperCase() || '?')}</div>
        <div class="grow" style="flex:1;min-width:0"><div class="member-name">${esc(shortName(m))}</div>
        <div class="muted small">CAPID ${esc(m.capid || '—')} · ${esc(m.charter || 'Unit not set')}</div></div>
        <button class="btn sm" data-act="editMember">Edit</button></div>
        ${m.updatedAt ? `<p class="muted tiny" style="margin:10px 0 0">Last updated ${esc(new Date(m.updatedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}${m.updatedBy && m.updatedBy !== m.capid ? ' by ' + esc(nameOf(m.updatedBy)) : ''}</p>` : ''}
      </section>
      <section class="card"><div class="card-head"><h2>${own ? 'My specialty tracks' : 'Specialty tracks'}</h2><button class="btn sm" data-act="pickTracks">Choose tracks</button></div>${trackCards}</section>
      <section class="card"><div class="card-head"><h2>Professional Development</h2></div>
        <p class="muted small">Enter the date you completed each level.</p><div class="list">${pdRows}</div></section>
      <section class="card"><div class="card-head"><h2>ES / aircrew qualifications</h2><button class="btn sm" data-act="addQual">+ Add</button></div><div class="list">${qualRows}</div></section>
      ${own ? accountCard() : ''}`;
  }

  const nameOf = capid => { const r = S.roster[capid] || S.members[capid]; return r ? ((r.grade ? r.grade + ' ' : '') + r.first + ' ' + r.last).trim() : 'CAPID ' + capid; };
  function trackSummary(m) {
    return chosen(m).map(id => {
      const T = TRACKS[id], ts = m.tracks[id];
      if (!ts) return `<span class="pill">${esc(T.code)} · not started</span>`;
      if (T.levels.every(l => ts.awards[l.id])) return `<span class="pill ok">${esc(T.code)} · ${esc(T.levels[T.levels.length - 1].name)} ✓</span>`;
      const lv = workingLevel(T, ts), p = levelProgress(T, m, ts, lv);
      const tt = trainingTime(T, ts);
      return `<span class="pill${p.pct === 100 ? ' ok' : ''}">${esc(T.code)} \u00b7 ${esc(lv.name)} ${p.pct}%${tt ? ' \u00b7 ' + ymText(tt.total) : ''}</span>`;
    }).join(' ') || '<span class="muted tiny">No tracks chosen</span>';
  }
  function renderRoster() {
    const list = Object.values(S.members).sort((a, b) => (a.last + a.first).localeCompare(b.last + b.first));
    const rows = list.map(m => {
      return `<a class="track-card" href="#/m/${m.capid}"><span class="avatar" style="width:46px;height:46px;font-size:15px">${esc(initialsOf(m).toUpperCase() || '?')}</span>
        <span class="track-text"><b>${esc(shortName(m))}</b>
        <span class="muted tiny">CAPID ${esc(m.capid)}${m.updatedAt ? ' · updated ' + esc(new Date(m.updatedAt).toLocaleDateString()) : ''}</span>
        <span style="display:flex;flex-wrap:wrap;gap:4px">${trackSummary(m)}</span></span><span class="chev">›</span></a>`;
    }).join('');
    $('#app').innerHTML = `
      <section class="card"><div class="card-head"><h2>Squadron roster</h2><button class="btn sm primary" data-act="addMember">+ Add member</button></div>
        <p class="muted small">Every member’s specialty track progress. Tap a member to see or add to their record.</p>
        <p class="muted tiny" id="syncStatus">${esc(syncMsg)}</p>
        ${rows || '<p class="muted small">No members yet. Members appear here once they set up their profile, or tap <b>+ Add member</b>.</p>'}</section>
      ${accountCard()}`;
    if (admins) drawAdmins(); else loadAdmins();
  }
  function accountCard() {
    const u = me();
    if (isAdmin()) return `<section class="card"><div class="card-head"><h2>Sync</h2><span class="pill ok">Admin sync on</span></div>
      <p class="muted small" style="margin-bottom:4px">Everyone’s records are syncing to this device. Changes you make to any member go to their record.</p>
      <p class="muted tiny" id="syncStatus">${esc(syncMsg)}</p>
      <h3>Who can use admin sync</h3><div class="list" id="adminList"><p class="muted small">Loading\u2026</p></div>
      <div class="row-btns" style="margin-top:8px"><button class="btn sm" data-act="addAdmin">+ Add admin by CAPID</button></div>
      <div class="row-btns" style="margin-top:14px"><button class="btn" data-act="codeModal">Change admin sync code</button><button class="btn" data-act="export">Save a backup file</button><button class="btn danger" data-act="adminOff">Turn off admin sync</button></div></section>`;
    return `<section class="card"><div class="card-head"><h2>Sync</h2><span class="pill ok">On</span></div>
      <p class="muted small" style="margin-bottom:4px">Your record syncs automatically. On another phone or computer, set up your profile with the same CAPID (${esc(u.capid)}) and it comes over.</p>
      <p class="muted tiny" id="syncStatus">${esc(syncMsg)}</p>
      <div class="row-btns"><button class="btn" data-act="export">Save a backup file</button><button class="btn" data-act="adminModal">Admin sync code</button></div></section>`;
  }
  function renderWelcome() {
    if (oldProfile) { $('#app').innerHTML = `<section class="card"><h2>Welcome back${oldProfile.first ? ', ' + esc(oldProfile.first) : ''}</h2><p class="muted small" style="margin-top:6px">The app now saves records to the squadron so they\u2019re the same on every device. Confirm your profile and add your CAPID to bring your records over.</p>
      <p><button class="btn primary" data-act="profileSetup">Confirm my profile</button></p></section>`; return; }
    $('#app').innerHTML = `<section class="card"><h2>Welcome</h2><p class="muted small" style="margin-top:6px">Track your senior member specialty track training, sign off each requirement, and print the official CAP checklist for your commander.</p>
      <p><button class="btn primary" data-act="profileSetup">Set up your member profile</button></p>
      <p class="muted tiny" style="margin:0">Already using it on another phone or computer? Set up your profile with the same CAPID and your record comes over.</p></section>`;
  }
  let oldProfile = null;
  function profileSetup() {
    modalCtx = { kind: 'setupProfile' };
    const o = oldProfile || {};
    openModal(`<h2>Member profile</h2><p class="muted small">This prints on the bottom of each checklist.</p>
      ${o.first ? '<p class="banner info">Your records from the earlier version of the app are on this device. Add your CAPID and they\u2019ll be saved to your record.</p>' : ''}
      <div class="grid g3"><label>Last name<input id="f_last" autocomplete="family-name" value="${esc(o.last || '')}"></label><label>First name<input id="f_first" autocomplete="given-name" value="${esc(o.first || '')}"></label><label>M.I.<input id="f_mi" maxlength="2" value="${esc(o.mi || '')}"></label>
      <label>CAP grade<select id="f_grade"><option value="">Grade\u2026</option>${gradeOptions(o.grade || '')}</select></label><label>CAPID<input id="f_capid" inputmode="numeric"></label>
      <label>Your initials<input id="f_ini" maxlength="5" autocapitalize="characters" value="${esc(o.ini || '')}"></label></div>
      ${charterFields('f', 'Unit charter no.', o.charter || '')}
      <h3>Specialty tracks you\u2019re working on</h3>${trackChecks(o.tracks ? Object.keys(o.tracks) : (o.sel || []))}
      <p class="muted tiny" style="margin-top:6px">You can change these any time with <b>Choose tracks</b> on the home screen.</p>
      <div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="doProfile">Save</button></div>`);
    charterChanged($('#f_sq'));
  }
  async function doProfile() {
    const v = id => $('#' + id).value.trim(), capid = v('f_capid').replace(/\D/g, '');
    if (!v('f_first') || !v('f_last') || !capid) { toast('Enter your first and last name and your CAPID.'); return; }
    const local = { first: v('f_first'), last: v('f_last'), mi: v('f_mi').toUpperCase(), grade: v('f_grade'), ini: v('f_ini').toUpperCase(), charter: charterValue('f'), sel: readChecks() };
    try { await connect(capid, local); closeModal(); location.hash = '#/'; route(); if (!S.help.hide) openHelp(); }
    catch (e) { toast(e.offline ? 'No connection — connect to the internet the first time you set up.' : e.message); }
  }
  // Link this device to a member record (creates it the first time; brings it over from another device after that)
  async function connect(capid, local) {
    const j = await api('POST', 'login', { capid, first: local.first, last: local.last, grade: local.grade });
    S.auth = { token: j.token, user: j.user }; S.cur = capid; persist();
    await pull();
    const m = S.members[capid];
    if (m) {
      ['first', 'last', 'mi', 'grade', 'ini', 'charter'].forEach(k => { if (local[k] && !m[k]) m[k] = local[k]; });
      if (local.sel) m.sel = Array.from(new Set(chosen(m).concat(local.sel)));
      save(m);
    }
    await migrateLegacy();
  }
  function renderTrack(T, lvId) {
    const m = M();
    if (!m.tracks[T.id] && chosen(m).indexOf(T.id) < 0) { location.hash = isAdmin() ? '#/m/' + m.capid : '#/'; return; }   // not one of this member's tracks
    const isNew = !m.tracks[T.id], ts = TS(m, T.id); if (isNew) save();
    const tab = lvId === 'reading' && T.pubs ? 'reading' : (T.levels.find(l => l.id === lvId) || workingLevel(T, ts)).id;
    const tabs = T.levels.map(l => {
      const p = levelProgress(T, m, ts, l), aw = ts.awards[l.id];
      return `<a class="tab${tab === l.id ? ' on' : ''}" href="#/t/${T.id}/${l.id}">${esc(l.name)}<small>${aw ? 'Awarded ✓' : p.d + '/' + p.n}</small></a>`;
    }).join('') + (T.pubs ? `<a class="tab${tab === 'reading' ? ' on' : ''}" href="#/t/${T.id}/reading">Reading<small>${countPubs(T, ts)}</small></a>` : '');
    const dutyRows = ts.duty.length ? ts.duty.slice().sort((a, b) => a.start < b.start ? -1 : 1).map(d => `<div class="list-row"><div class="grow"><b>${esc(d.role)}</b> <span class="pill">${esc(cap(d.level))}</span>
      <div class="tiny muted">${esc(d.unit || '')}${d.unit ? ' · ' : ''}${esc(fmt(d.start))} – ${d.end ? esc(fmt(d.end)) : 'present'}</div></div>
      <button class="link-btn" data-act="editDuty" data-id="${d.id}">Edit</button></div>`).join('')
      : `<p class="muted small">Add each ${esc(T.title)} (or assistant) assignment with its level, so your service time is on record.${T.id === 'ops' ? ' The service-time requirements are worked out from these.' : ''}</p>`;
    $('#app').innerHTML = `
      <a class="back" href="#/">‹ Home</a>
      <section class="card"><div class="card-head"><div><div class="muted tiny">${esc(T.pub)} · ${esc(T.rev)}</div><h2>${esc(T.title)} Specialty Track</h2></div></div>
        ${(() => { const t = trainingTime(T, ts); return t
          ? `<div class="banner info" style="margin-bottom:6px"><b>Time in training: ${ymText(t.total)}</b> since you started on ${esc(fmt(ts.enrolled))}${t.allDone ? '' : `<br>On the ${esc(t.level.name)} level for ${ymText(t.levelDays)} (since ${esc(fmt(t.levelStart))})`}</div>`
          : `<div class="banner wait" style="margin-bottom:6px"><b>Time in training:</b> enter the date you started this track in Track setup below.</div>`; })()}
        <details id="setup" ${(setupOpen == null ? !ts.enrolled : setupOpen) ? 'open' : ''}><summary style="min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer">Track setup</summary>
        ${T.prereq ? `<p class="muted small">${esc(T.prereq)}</p>` : ''}
        <div class="grid g4">
          <label class="wide">Date you started this track<input type="date" data-ts="enrolled" value="${esc(ts.enrolled)}"></label>
          ${T.levels.map(l => `<label>${esc(l.name)} rating awarded<input type="date" data-award="${l.id}" value="${esc(ts.awards[l.id] || '')}"></label>`).join('')}
          <label>OJT supervisor<input data-ts="ojtName" value="${esc(ts.ojtName)}" placeholder="Grade and name"></label>
          <label>Their initials<input data-ts="ojtIni" value="${esc(ts.ojtIni)}" maxlength="5" autocapitalize="characters"></label>
        </div>
        <p class="muted tiny" style="margin:8px 0 0">Enter a rating date only after your commander has awarded it in eServices.</p>
        <div class="row-btns" style="margin-top:12px"><button class="btn danger" data-act="delTrack">Remove this track${m.capid === me().capid ? '' : ' from ' + esc(shortName(m))}</button></div></details>
      </section>
      <section class="card"><div class="card-head"><h2>Time in position</h2><button class="btn sm" data-act="addDuty">+ Add</button></div>
        ${(() => { const t = timeInPosition(ts); return `<p class="small" style="margin-bottom:8px"><b>${ymText(t.days)}</b> total as ${esc(T.title)} or assistant${t.cur ? ` \u00b7 current job since ${esc(fmt(t.cur.start))} (${ymText(daysBetween(t.cur.start, today()))})` : ''}</p>`; })()}
        <div class="list">${dutyRows}</div></section>
      <nav class="tabs" style="grid-template-columns:repeat(${T.levels.length + (T.pubs ? 1 : 0)},1fr)">${tabs}</nav>
      <div id="levelPane">${tab === 'reading' ? readingPane(T, ts) : levelPane(T, m, ts, T.levels.find(l => l.id === tab))}</div>
      <p style="text-align:center;margin:18px 0 6px"><button class="btn danger" data-act="delTrack">Remove this track</button></p>`;
    $('#app').dataset.track = T.id; $('#app').dataset.level = tab;
  }
  let setupOpen = null;
  document.addEventListener('toggle', e => { if (e.target.id === 'setup') setupOpen = e.target.open; }, true);
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  function countPubs(T, ts) { let n = 0, d = 0; T.pubs.forEach(g => g.items.forEach(p => { n++; if (ts.pubs[p[0]]) d++; })); return d + '/' + n; }

  function levelPane(T, m, ts, lv) {
    const i = T.levels.indexOf(lv), prev = T.levels[i - 1], p = levelProgress(T, m, ts, lv);
    let banner = '';
    if (ts.awards[lv.id]) banner = `<div class="banner ok"><b>${esc(lv.name)} rating awarded ${esc(fmt(ts.awards[lv.id]))}.</b>${lv.award ? ' ' + esc(lv.award) + '.' : ''}</div>`;
    else if (prev && !ts.awards[prev.id]) banner = `<div class="banner info">You can log ${esc(lv.name)} work now, but this rating can’t be awarded until your ${esc(prev.name)} rating is awarded.</div>`;
    else if (p.d === p.n) banner = `<div class="banner ok"><b>All ${p.n} requirements met.</b> Tell your OJT supervisor and unit commander. The commander reviews you and awards the rating in eServices (specialty track administration module). Then enter the award date in Track setup.</div>`;
    const secs = lv.sections.map(sec => {
      let sd = 0; const sp = sectionProgress(T, m, ts, lv, sec);
      const rows = sec.items.map(it => {
        const st = itemState(T, m, ts, lv, it); if (st.done) sd++;
        let dot = '', sub = '', sc = '';
        if (st.done) { dot = '<span class="dot ok">✓</span>'; sub = (st.ini ? st.ini + ' · ' : '') + fmt(st.date) + (st.fromAuto ? ' · automatic' : ''); sc = 'ok'; }
        else if (st.au && st.au.pending) { dot = '<span class="dot wait">⏱</span>'; sub = st.au.text; sc = 'wait'; }
        else if (st.au) { dot = '<span class="dot"></span>'; sub = st.au.text; }
        else if (it.count) { const ds = (st.rec.entries || []).filter(e => e.date).map(e => e.date).sort(); dot = '<span class="dot"></span>'; sub = ds.length + ' of ' + it.count + ' logged' + (ds.length ? ' \u00b7 last ' + fmt(ds[ds.length - 1]) : ' \u2014 tap to log a briefing'); }
        else { dot = '<span class="dot"></span>'; sub = 'Tap to sign off'; }
        if (st.done && st.rec.course) sub += ' · ' + st.rec.course;
        if (st.done && it.count) sub += ' · ' + (st.rec.entries || []).filter(e => e.date).length + ' briefings logged';
        const warn = st.warn ? `<span class="req-sub warn">⚠ ${esc(st.warn)}</span>` : '';
        const note = st.rec.note ? `<span class="req-sub">📝 ${esc(st.rec.note.length > 90 ? st.rec.note.slice(0, 90) + '…' : st.rec.note)}</span>` : '';
        return `<button class="req" data-act="item" data-item="${it.id}">${dot}<span class="req-text">${esc(it.text)}<span class="req-sub ${sc}">${esc(sub)}</span>${warn}${note}</span></button>`;
      }).join('');
      const cnt = sec.pick ? `${Math.min(sp.done, sp.need)}/${sp.need} needed` : `${sd}/${sec.items.length}`;
      return `<div class="sec-title"><span>${esc(sec.name)}</span><span${sp.met === sp.need ? ' style="color:var(--ok)"' : ''}>${cnt}</span></div>${sec.pick ? `<p class="muted tiny" style="margin:0 0 4px">Complete ${sp.need} of these ${sec.items.length}.</p>` : ''}${rows}`;
    }).join('');
    const cmd = ts.cmd[lv.id] || {};
    return `<section class="card">${banner}
        <div class="card-head"><h2>${esc(lv.name)} rating</h2><span class="pill${p.d === p.n ? ' ok' : ''}">${p.pct}%</span></div>
        <div class="bar${p.d === p.n ? ' done' : ''}"><span style="width:${p.pct}%"></span></div>
        ${lv.award ? `<p class="muted tiny" style="margin:6px 0 0">Earns: ${esc(lv.award)}</p>` : ''}
        ${secs}</section>
      <section class="card"><div class="card-head"><h2>Official checklist</h2></div>
        <p class="muted small">${T.pdfFile && lv.pdf ? `Fills in the official ${esc(T.pub)} ${esc(lv.name)} checklist with your initials and dates, name, grade, CAPID and unit.` : `${esc(T.pub)} has no fill-in checklist, so this makes a ${esc(lv.name)} training record listing every requirement with your initials and dates, ready for your commander to sign.`}</p>
        <h3>Commander’s signature (optional)</h3>
        <button class="sig-box" data-act="sign" aria-label="Commander signature">${cmd.sig ? `<img src="${cmd.sig}" alt="Signature">` : '<span class="muted small">Tap for the commander to sign</span>'}</button>
        <div class="grid" style="margin-top:8px"><label>Signature date<input type="date" data-cmd="date" value="${esc(cmd.date || '')}"></label>
          <div style="display:flex;align-items:flex-end">${cmd.sig ? '<button class="btn sm danger" data-act="clearSig">Remove signature</button>' : ''}</div></div>
        <div class="row-btns" style="margin-top:14px"><button class="btn primary" data-act="pdf" data-mode="preview">Preview</button>
          <button class="btn" data-act="pdf" data-mode="download">Download</button><button class="btn" data-act="pdf" data-mode="print">Print</button>
          ${canShareFiles() ? '<button class="btn" data-act="pdf" data-mode="share">Share</button>' : ''}
          <button class="btn" data-act="pdf" data-mode="download" data-all="1">All ${T.levels.length} levels</button></div>
      </section>`;
  }

  function readingPane(T, ts) {
    return `<section class="card"><div class="card-head"><h2>Publications to review</h2></div>
      <p class="muted small">Tap a publication when you’ve reviewed it (including its ICLs, pamphlets and forms). All are in the CAP Publications Library.</p>
      ${T.pubs.map(g => `<h3>${esc(g.group)}</h3>${g.items.map(p => {
        const d = ts.pubs[p[0]];
        return `<button class="pub-row" data-act="pub" data-pub="${esc(p[0])}"><span class="dot${d ? ' ok' : ''}">${d ? '✓' : ''}</span><span class="req-text"><b>${esc(p[0])}</b> ${esc(p[1])}${d ? `<span class="req-sub ok">Reviewed ${esc(fmt(d))}</span>` : ''}</span></button>`;
      }).join('')}`).join('')}
      <h3>Other resources</h3>${T.links.map(l => `<p><a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a></p>`).join('')}</section>`;
  }

  // In-app confirmation (phone pop-ups can be blocked in installed apps)
  function ask(title, text, yesLabel, onYes) {
    modalCtx = { kind: 'ask', onYes };
    openModal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" style="background:var(--warn);border-color:var(--warn)" data-act="askYes">${esc(yesLabel)}</button></div>`);
  }
  function removeTrack(m, tid) {
    const T = TRACKS[tid];
    delete m.tracks[tid]; m.sel = chosen(m).filter(x => x !== tid); save(m);
    pendingRender = false; location.hash = isAdmin() ? '#/m/' + m.capid : '#/'; closeModal(); route(); toast(T.title + ' removed.');
  }
  // ---------- modals ----------
  function openModal(html) { $('#sheet').innerHTML = html; $('#modal').hidden = false; $('#sheet').scrollTop = 0; }
  function closeModal() { $('#modal').hidden = true; $('#sheet').innerHTML = ''; modalCtx = null; if (pendingRender) { pendingRender = false; rerender(); } }
  let modalCtx = null;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !(modalCtx && modalCtx.sticky)) closeModal(); });

  // ---------- unit charter: Region / Wing drop-downs + squadron number (same as sUAS Forms) ----------
  function wingOptions(reg, cur) {
    const opt = w => `<option value="${w}"${w === cur ? ' selected' : ''}>${w} – ${WING_NAMES[w]}</option>`;
    const head = '<option value="">Wing…</option>';
    if (reg && CAP_WINGS[reg]) return head + CAP_WINGS[reg].map(opt).join('');
    return head + CAP_REGIONS.map(([r, n]) => `<optgroup label="${r} – ${n}">${CAP_WINGS[r].map(opt).join('')}</optgroup>`).join('');
  }
  function charterFields(px, label, value) {
    const p = String(value || '').toUpperCase().split('-').map(x => x.trim());
    let reg = '', wing = '', sq = '';
    if (CAP_WINGS[p[0]]) { reg = p[0]; wing = CAP_WINGS[reg].indexOf(p[1]) >= 0 ? p[1] : ''; sq = p.slice(wing ? 2 : 1).join('-'); }
    else if (regionOfWing(p[0])) { wing = p[0]; reg = regionOfWing(wing); sq = p.slice(1).join('-'); }
    else sq = p.join('-');
    const regs = '<option value="">Region…</option>' + CAP_REGIONS.map(([k, n]) => `<option value="${k}"${k === reg ? ' selected' : ''}>${k} – ${n}</option>`).join('');
    return `<div class="charter" style="margin-top:10px"><div style="font-size:13px;font-weight:600;color:var(--muted)">${esc(label)} <span class="tiny" id="${px}_chHint" style="font-weight:500"></span></div>
      <div class="grid g3" style="margin-top:4px">
        <label>Region<select id="${px}_reg" data-ch="${px}">${regs}</select></label>
        <label>Wing<select id="${px}_wing" data-ch="${px}">${wingOptions(reg, wing)}</select></label>
        <label>Squadron<input id="${px}_sq" data-ch="${px}" inputmode="numeric" maxlength="4" value="${esc(sq)}" autocomplete="off" placeholder="e.g. 173"></label>
      </div></div>`;
  }
  const charterValue = px => [$('#' + px + '_reg').value, $('#' + px + '_wing').value, $('#' + px + '_sq').value].map(x => String(x || '').trim().toUpperCase()).filter(Boolean).join('-');
  function charterChanged(t) {
    const px = t.dataset.ch, reg = $('#' + px + '_reg'), wing = $('#' + px + '_wing');
    if (t === reg) { const w = CAP_WINGS[reg.value] && CAP_WINGS[reg.value].indexOf(wing.value) >= 0 ? wing.value : ''; wing.innerHTML = wingOptions(reg.value, w); }
    else if (t === wing && wing.value && !reg.value) { reg.value = regionOfWing(wing.value); wing.innerHTML = wingOptions(reg.value, wing.value); }
    const v = charterValue(px); $('#' + px + '_chHint').textContent = v ? '— prints as ' + v : '';
  }
  function trackChecks(sel) {
    return `<div class="list" style="max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:0 10px">${TRACK_LIST.map(T => `<label class="chk" style="color:var(--ink);border-top:1px solid var(--line);margin:0;padding:6px 0"><input type="checkbox" data-pick="${T.id}" ${sel.indexOf(T.id) >= 0 ? 'checked' : ''}>
      <span><b>${esc(T.title)}</b><br><span class="muted tiny">${esc(T.pub)} \u00b7 ${esc(T.rev)}</span></span></label>`).join('')}</div>`;
  }
  const readChecks = () => Array.from(document.querySelectorAll('[data-pick]')).filter(c => c.checked).map(c => c.dataset.pick);
  function pickModal() {
    const m = M(); modalCtx = { kind: 'pick' };
    openModal(`<h2>Choose specialty tracks</h2><p class="muted small">Check every track you\u2019re working on. Unchecking one hides it from your home screen; anything you already logged in it is kept.</p>
      ${trackChecks(chosen(m))}
      <div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="savePick">Save</button></div>`);
  }
  function memberModal() {
    const m = M(), self = m.capid === me().capid;
    modalCtx = { kind: 'member', m };
    openModal(`<h2>Edit member</h2>
      <p class="muted small">This prints on the bottom of each checklist.</p>
      <div class="grid g3">
        <label>Last name<input id="f_last" value="${esc(m.last)}" autocomplete="family-name"></label>
        <label>First name<input id="f_first" value="${esc(m.first)}" autocomplete="given-name"></label>
        <label>M.I.<input id="f_mi" value="${esc(m.mi)}" maxlength="2"></label>
        <label>CAP grade<select id="f_grade"><option value="">Grade…</option>${gradeOptions(m.grade)}</select></label>
        <label>CAPID<input value="${esc(m.capid)}" disabled></label>
        <label>Initials<input id="f_ini" value="${esc(m.ini)}" maxlength="5" autocapitalize="characters" placeholder="${esc(initialsOf(m).toUpperCase())}"></label>
      </div>
      ${charterFields('f', 'Unit charter no.', m.charter)}
      ${isAdmin() && !self ? `<div class="row-btns" style="margin-top:14px"><button class="btn danger" data-act="delMember">Remove member from roster</button></div>` : ''}
      <div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="saveMember">Save</button></div>`);
    charterChanged($('#f_sq'));
  }
  async function saveMember() {
    const m = modalCtx.m, v = id => $('#' + id).value.trim();
    if (!v('f_last') || !v('f_first')) { toast('Enter at least a first and last name.'); return; }
    m.last = v('f_last'); m.first = v('f_first'); m.mi = v('f_mi').toUpperCase(); m.grade = v('f_grade');
    m.charter = charterValue('f'); m.ini = v('f_ini').toUpperCase();
    save(m); closeModal(); rerender();
  }
  // Time in position: total and current service from a track's duty assignments
  function timeInPosition(ts) {
    const now = today();
    const iv = (ts.duty || []).filter(d => d.start).map(d => ({ s: d.start, e: d.end || now })).filter(x => x.s < x.e).sort((a, b) => a.s < b.s ? -1 : 1);
    const merged = []; iv.forEach(x => { const l = merged[merged.length - 1]; if (l && x.s <= l.e) { if (x.e > l.e) l.e = x.e; } else merged.push(Object.assign({}, x)); });
    const days = merged.reduce((t, x) => t + daysBetween(x.s, x.e), 0);
    const cur = (ts.duty || []).filter(d => d.start && !d.end).sort((a, b) => a.start < b.start ? -1 : 1)[0];
    return { days, cur };
  }
  function ymText(days) {
    const mo = Math.floor(days / 30.44), y = Math.floor(mo / 12), r = mo % 12;
    if (!days) return 'none yet';
    if (mo < 1) return days + ' day' + (days === 1 ? '' : 's');
    return (y ? y + ' yr ' : '') + (r || !y ? r + ' mo' : '').trim();
  }
  function qualModal(id) {
    const m = M(), q = id ? m.quals.find(x => x.id === id) : { id: uid(), code: '', name: '', date: '' };
    modalCtx = { kind: 'qual', q, isNew: !id };
    openModal(`<h2>${id ? 'Edit' : 'Add'} qualification</h2>
      <label>Qualification<select id="q_code"><option value=""></option>${Object.keys(QUALS).map(c => `<option value="${c}"${q.code === c ? ' selected' : ''}>${c} — ${esc(QUALS[c])}</option>`).join('')}
        <option value="OTHER"${q.code === 'OTHER' ? ' selected' : ''}>Other (not on Attachment 1)</option></select></label>
      <label id="q_nameWrap" style="margin-top:10px" ${q.code === 'OTHER' ? '' : 'hidden'}>Name<input id="q_name" value="${esc(q.name)}"></label>
      <label style="margin-top:10px">Date earned (from Ops Quals)<input type="date" id="q_date" value="${esc(q.date)}"></label>
      <div class="actions">${id ? '<button class="btn danger" data-act="delQual" style="margin-right:auto">Remove</button>' : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="saveQual">Save</button></div>`);
    $('#q_code').addEventListener('change', e => { $('#q_nameWrap').hidden = e.target.value !== 'OTHER'; });
  }
  function saveQual() {
    const q = modalCtx.q; q.code = $('#q_code').value; q.name = $('#q_name').value.trim(); q.date = $('#q_date').value;
    if (!q.code) { toast('Pick a qualification.'); return; }
    if (!q.date) { toast('Enter the date you earned it.'); return; }
    const m = M(); if (modalCtx.isNew) m.quals.push(q); save(); closeModal(); rerender();
  }

  const dutyRoles = T => T.dutyRoles || (T.id === 'cc' ? ['Commander', 'Deputy Commander', 'Primary unit staff member'] : [T.title, 'Assistant ' + T.title]);
  function dutyModal(id) {
    const ts = TS(M(), $('#app').dataset.track);
    const d = id ? ts.duty.find(x => x.id === id) : { id: uid(), role: dutyRoles(TRACKS[$('#app').dataset.track])[0], level: 'squadron', unit: M().charter || '', start: '', end: '' };
    modalCtx = { kind: 'duty', d, ts, isNew: !id };
    openModal(`<h2>${id ? 'Edit' : 'Add'} duty assignment</h2>
      <div class="grid">
        <label class="wide">Duty position<select id="d_role">${dutyRoles(TRACKS[$('#app').dataset.track]).map(r => `<option${d.role === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
        <label class="wide">Level<select id="d_level">${ECHELONS.map(l => `<option value="${l}"${d.level === l ? ' selected' : ''}>${cap(l)}</option>`).join('')}</select></label>
        <div class="wide">${charterFields('d', 'Unit', d.unit)}</div>
        <label>Start date<input type="date" id="d_start" value="${esc(d.start)}"></label>
        <label>End date<input type="date" id="d_end" value="${esc(d.end)}"></label>
      </div><p class="muted tiny" style="margin-top:6px">Leave the end date blank if you’re still in this job.</p>
      <div class="actions">${id ? '<button class="btn danger" data-act="delDuty" style="margin-right:auto">Remove</button>' : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="saveDuty">Save</button></div>`);
    charterChanged($('#d_sq'));
  }
  function saveDuty() {
    const d = modalCtx.d; d.role = $('#d_role').value; d.level = $('#d_level').value; d.unit = charterValue('d'); d.start = $('#d_start').value; d.end = $('#d_end').value;
    if (!d.start) { toast('Enter the start date.'); return; }
    if (d.end && d.end < d.start) { toast('End date is before the start date.'); return; }
    if (modalCtx.isNew) modalCtx.ts.duty.push(d); save(); closeModal(); rerender();
  }

  function itemModal(itemId) {
    const T = TRACKS[$('#app').dataset.track], lv = T.levels.find(l => l.id === $('#app').dataset.level), m = M(), ts = TS(m, T.id);
    const it = lv.sections.reduce((a, s) => a || s.items.find(x => x.id === itemId), null);
    const key = lv.id + '.' + it.id, st = itemState(T, m, ts, lv, it), rec = Object.assign({}, st.rec);
    modalCtx = { kind: 'item', key, ts, it };
    const mine = initialsOf(m).toUpperCase(), ojt = (ts.ojtIni || '').toUpperCase();
    let extra = '';
    if (st.au) extra += `<div class="auto-box banner ${st.au.met ? 'ok' : st.au.pending ? 'wait' : 'info'}"><b>${st.au.met ? 'Met automatically' : st.au.pending ? 'Counting' : 'Not met yet'}:</b> ${esc(st.au.text)}</div>`;
    if (it.course) extra += `<label>Course attended<select id="i_course"><option value=""></option>${T.courses.map(c => `<option${rec.course === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`;
    if (it.count) {
      modalCtx.entries = (rec.entries || []).map(e => Object.assign({}, e));
      if (!modalCtx.entries.length) modalCtx.entries.push({ date: '', topic: '' });
      extra += `<h3>Briefings taught</h3><p class="muted tiny" style="margin:0 0 8px">Log each one you present. Once ${it.count} are logged, the date completed fills in with the date of the last one.</p>
        <div id="entryList"></div><button class="btn sm" data-act="addEntry">+ Log a briefing</button><p class="small" id="entryCount" style="margin:8px 0 0"></p>`;
    }
    if (st.warn) extra += `<div class="banner wait">⚠ ${esc(st.warn)}</div>`;
    openModal(`<h2>${esc(lv.name)} — ${esc(sectionOf(lv, it).name.replace(' Requirements', ''))}</h2>
      <p class="req-full">${esc(it.text)}</p>${it.hint ? `<p class="muted small">${esc(it.hint)}</p>` : ''}
      ${extra}
      <h3>Sign-off for the checklist</h3>
      <div class="grid">
        <label>Date completed<input type="date" id="i_date" value="${esc(rec.date || '')}"></label>
        <label>Initials<input id="i_ini" value="${esc(rec.ini || '')}" maxlength="5" autocapitalize="characters"></label>
      </div>
      <div class="chips"><button class="chip" data-act="today">Today</button>${mine ? `<button class="chip" data-act="ini" data-v="${esc(mine)}">${esc(mine)} (me)</button>` : ''}${ojt ? `<button class="chip" data-act="ini" data-v="${esc(ojt)}">${esc(ojt)} (OJT)</button>` : ''}</div>
      ${st.au ? '<p class="muted tiny" style="margin-top:6px">Leave the date blank to use the automatic date. Initials are optional.</p>' : ''}
      <label style="margin-top:12px">Notes / evidence<textarea id="i_note" placeholder="What you did, where the documentation is…">${esc(rec.note || '')}</textarea></label>
      <div class="actions">${rec.date || rec.ini ? '<button class="btn danger" data-act="clearItem" style="margin-right:auto">Clear sign-off</button>' : ''}
        <button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="saveItem">Save</button></div>`);
    if (it.count) drawEntries();
  }
  // briefing log: read what's typed, redraw, and fill the completed date from the last briefing
  function readEntries() { document.querySelectorAll('[data-entry-date]').forEach(el => { const k = +el.dataset.entryDate; modalCtx.entries[k] = { date: el.value, topic: $(`[data-entry-topic="${k}"]`).value.trim() }; }); }
  function drawEntries() {
    const en = modalCtx.entries, n = modalCtx.it.count;
    $('#entryList').innerHTML = en.map((e, k) => `<div style="display:grid;grid-template-columns:minmax(0,12fr) minmax(0,9fr) 44px;gap:8px;align-items:end;margin-bottom:8px">
      <label>#${k + 1} date<input type="date" data-entry-date="${k}" value="${esc(e.date)}"></label>
      <label>Topic<input data-entry-topic="${k}" value="${esc(e.topic)}"></label>
      <button class="btn sm" data-act="delEntry" data-k="${k}" aria-label="Remove briefing" style="padding:0;min-height:44px">\u00d7</button></div>`).join('');
    syncEntryDate();
  }
  function syncEntryDate() {
    const dates = modalCtx.entries.filter(e => e.date).map(e => e.date).sort(), n = modalCtx.it.count;
    $('#entryCount').innerHTML = dates.length >= n ? `<b style="color:var(--ok)">\u2713 ${dates.length} logged \u2014 completed ${esc(fmt(dates[dates.length - 1]))}</b>` : `${dates.length} of ${n} logged`;
    if (dates.length >= n) $('#i_date').value = dates[dates.length - 1];
  }
  function sectionOf(lv, it) { return lv.sections.find(s => s.items.indexOf(it) >= 0); }
  function saveItem(clear) {
    const { key, ts, it } = modalCtx, rec = Object.assign({}, ts.items[key] || {});
    rec.note = $('#i_note').value.trim();
    if (clear) { delete rec.date; delete rec.ini; }
    else { rec.date = $('#i_date').value; rec.ini = $('#i_ini').value.trim().toUpperCase(); }
    if (it.course) rec.course = $('#i_course').value;
    if (it.count) {
      readEntries(); rec.entries = modalCtx.entries.filter(e => e.date || e.topic).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1);
      const dates = rec.entries.filter(e => e.date).map(e => e.date).sort();
      if (!clear && dates.length >= it.count) rec.date = dates[dates.length - 1];
    }
    if (it.course && rec.date && !rec.course) { toast('Pick which course you attended.'); return; }
    Object.keys(rec).forEach(k => { if (rec[k] === '' || rec[k] == null) delete rec[k]; });
    if (Object.keys(rec).length) ts.items[key] = rec; else delete ts.items[key];
    save(); closeModal(); rerender();
  }

  // ---------- signature pad ----------
  function sigModal() {
    modalCtx = { kind: 'sig', sticky: true };
    openModal(`<h2>Commander’s signature</h2><p class="muted small">Sign with a finger, stylus or mouse.</p>
      <canvas class="pad" id="pad"></canvas>
      <div class="actions"><button class="btn" data-act="padClear" style="margin-right:auto">Clear</button><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="padSave">Use signature</button></div>`);
    const pad = $('#pad'), ctx = pad.getContext('2d'); let drawing = false, last = null, inked = false, b = null;
    function size() { const r = pad.getBoundingClientRect(), dpr = Math.max(devicePixelRatio || 1, 2); pad.width = Math.round(r.width * dpr); pad.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0d1d4f'; ctx.fillStyle = '#0d1d4f'; inked = false; b = null; }
    const pt = e => { const r = pad.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const grow = p => { const w = 6; if (!b) b = { x0: p.x - w, y0: p.y - w, x1: p.x + w, y1: p.y + w }; else { b.x0 = Math.min(b.x0, p.x - w); b.y0 = Math.min(b.y0, p.y - w); b.x1 = Math.max(b.x1, p.x + w); b.y1 = Math.max(b.y1, p.y + w); } };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); drawing = true; last = pt(e); grow(last); ctx.beginPath(); ctx.arc(last.x, last.y, 1.3, 0, 7); ctx.fill(); inked = true; });
    pad.addEventListener('pointermove', e => {
      if (!drawing) return; e.preventDefault();
      for (const ev of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) { const p = pt(ev); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; grow(p); }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => pad.addEventListener(t, () => { drawing = false; }));
    requestAnimationFrame(size);
    modalCtx.clear = size;
    modalCtx.take = () => {
      if (!inked) return null;
      const dpr = pad.width / pad.getBoundingClientRect().width;
      const x = Math.max(0, Math.floor(b.x0 * dpr)), y = Math.max(0, Math.floor(b.y0 * dpr));
      const w = Math.min(pad.width - x, Math.ceil((b.x1 - b.x0) * dpr)), h = Math.min(pad.height - y, Math.ceil((b.y1 - b.y0) * dpr));
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(pad, x, y, w, h, 0, 0, w, h);
      return c.toDataURL('image/png');
    };
  }

  // ---------- help ----------
  const HELP = [
    ['Your profile', 'Your name, grade, CAPID and unit charter number print on the bottom of each official checklist. Tap <b>Edit</b> on the home screen to change them. Your record syncs automatically, so it’s the same on your phone and computer. The squadron’s admins (up to the people the owner adds) enter the admin sync code to see everyone’s progress and add to any record.'],
    ['PD levels and qualifications', 'On the home screen, enter the dates you completed each Professional Development level and add the ES / aircrew qualifications you hold (with the date earned from Ops Quals). Requirements like “Complete Level I” or “hold a qualification for 18 months” check themselves from these.'],
    ['Start a track', 'Tap a specialty track. In <b>Track setup</b>, enter the date you started it, your OJT supervisor, and (later) each rating date your commander awards in eServices. Under <b>Time in position</b>, add each job you’ve held in that specialty (or as an assistant) — service-time requirements are counted from these.'],
    ['Sign off requirements', 'Tap any requirement to enter the date, initials (yours or your OJT supervisor’s) and notes. A green check means done. An amber clock means a time requirement is counting down — it shows the date it will be met.'],
    ['Print the checklist', 'At the bottom of each level, tap <b>Preview</b>, <b>Download</b>, <b>Print</b> or <b>Share</b> to get the official checklist filled in. Your commander can sign on screen. Use <b>Save backup</b> on the home screen now and then — your records live only on this device.']
  ];
  let helpStep = 0;
  function openHelp() { helpStep = 0; modalCtx = { kind: 'help' }; drawHelp(); }
  function drawHelp() {
    const [t, b] = HELP[helpStep], last = helpStep === HELP.length - 1;
    openModal(`<div class="step-label">Step ${helpStep + 1} of ${HELP.length}</div><h2 style="margin-top:4px">${t}</h2><p>${b}</p>
      <label class="chk"><input type="checkbox" id="helpHide" ${S.help.hide ? 'checked' : ''}> Don’t show this automatically</label>
      <div class="actions"><button class="btn" data-act="helpBack" ${helpStep ? '' : 'hidden'}>Back</button>
      <button class="btn primary" data-act="${last ? 'helpDone' : 'helpNext'}">${last ? 'Done' : 'Next'}</button></div>`);
    modalCtx = { kind: 'help' };
  }

  // ---------- PDF ----------
  const tplCache = {};
  async function template(T) {
    if (!tplCache[T.id]) { const r = await fetch(T.pdfFile); if (!r.ok) throw new Error('could not load the blank checklist'); tplCache[T.id] = await r.arrayBuffer(); }
    return tplCache[T.id];
  }
  // Each level's checklist layout: cells = where each requirement's initials/date go; fields = name, grade, CAPID, charter, signature, date.
  // Positions are PDF points measured from the TOP of the page; the Operations track uses the original compact form.
  function layout(lv) {
    const P = lv.pdf; if (!P) return null;
    if (P.cells) return P;
    const cells = {}; Object.keys(P.rows).forEach(id => { cells[id] = P.rows[id].map(([t, b]) => [0, t, b, P.cellX, 575.3]); });
    const n = P.nameTop;
    return { pages: [P.page], local: true, cells, fields: { name: [0, 124, n + 6.8], grade: [0, 89, n + 34.3], capid: [0, 213, n + 34.3], charter: [0, 405, n + 34.3], sig: [0, 40, n + 63.2, 290], date: [0, 400, n + 59.8] } };
  }
  async function buildPdf(T, m, ts, levels) {
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const out = await PDFDocument.create();
    out.setTitle(T.pub + ' ' + T.title + ' Training Checklist — ' + fullName(m));
    const font = await out.embedFont(StandardFonts.Helvetica), bold = await out.embedFont(StandardFonts.HelveticaBold);
    const ink = rgb(0.05, 0.11, 0.36);
    const src = T.pdfFile ? await PDFDocument.load(await template(T)) : null;
    for (const lv of levels) {
      const L = src && layout(lv);
      if (!L) { await recordPages(out, font, bold, T, m, ts, lv); continue; }
      const srcIdx = L.local ? L.pages : L.pages;
      const copied = await out.copyPages(src, srcIdx);
      const pg = {}; srcIdx.forEach((pi, k) => { pg[pi] = out.addPage(copied[k]); });
      const fit = (str, f, size, maxW) => { let sz = size; while (sz > 5.5 && f.widthOfTextAtSize(str, sz) > maxW) sz -= 0.5; return sz; };
      const put = (fld, str, size = 10, maxW = 200) => {
        const F = L.fields[fld]; if (!F || !str || !pg[F[0]]) return;
        const p = pg[F[0]], sz = fit(str, font, size, maxW);
        p.drawText(str, { x: F[1], y: p.getHeight() - F[2], size: sz, font, color: ink });
      };
      lv.sections.forEach(sec => sec.items.forEach(it => {
        const st = itemState(T, m, ts, lv, it); if (!st.done) return;
        const str = [st.ini, fmt(st.date)].filter(Boolean).join('  ');
        (L.cells[it.id] || []).forEach(([pi, top, bot, x0, x1]) => {
          const p = pg[pi]; if (!p) return;
          const w = x1 - x0 - 4; let sz = fit(str, font, 9, w), lines = [str];
          if (sz < 7 && st.ini) { lines = [st.ini, fmt(st.date)]; sz = Math.min(9, fit(fmt(st.date), font, 9, w)); }   // narrow column: two lines
          const lh = sz + 1.5, y0 = (top + bot) / 2 - (lines.length - 1) * lh / 2;
          lines.forEach((ln, k) => { const tw = font.widthOfTextAtSize(ln, sz); p.drawText(ln, { x: x0 + (x1 - x0 - tw) / 2, y: p.getHeight() - (y0 + k * lh) - sz * 0.35, size: sz, font, color: ink }); });
        });
      }));
      put('name', fullName(m), 11, 300); put('grade', m.grade, 10, 75); put('capid', m.capid, 10, 85); put('charter', charterFor(m, ts), 10, 150);
      const cmd = ts.cmd[lv.id] || {};
      if (cmd.sig && L.fields.sig && pg[L.fields.sig[0]]) {
        const F = L.fields.sig, p = pg[F[0]], img = await out.embedPng(cmd.sig), sc = Math.min((F[3] || 230) / img.width, 30 / img.height);
        p.drawImage(img, { x: F[1], y: p.getHeight() - F[2], width: img.width * sc, height: img.height * sc });
      }
      if (cmd.date) put('date', fmt(cmd.date), 10.5, 140);
    }
    return out.save();
  }
  // Training record for tracks whose pamphlet has no fill-in checklist: every requirement, initials/date column, signature block.
  async function recordPages(out, font, bold, T, m, ts, lv) {
    const { rgb } = PDFLib, W = 612, Hh = 792, M0 = 50, COL = 452, ink = rgb(0.05, 0.11, 0.36), black = rgb(0, 0, 0), grey = rgb(0.45, 0.45, 0.45), line = rgb(0.6, 0.6, 0.6);
    let p, y;
    const wrap = (str, f, size, maxW) => { const words = String(str).split(/\s+/), lines = []; let cur = ''; words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(t, size) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; };
    const newPage = first => {
      p = out.addPage([W, Hh]); y = Hh - 50;
      p.drawText(T.pub + ', ' + T.title + ' Specialty Track — ' + T.rev, { x: M0, y: 30, size: 8, font, color: grey });
      if (first) {
        p.drawText(lv.name + ' Level Training Record', { x: M0, y, size: 16, font: bold, color: black }); y -= 18;
        p.drawText(T.title + ' Specialty Track (' + T.pub + ')', { x: M0, y, size: 10.5, font, color: black }); y -= 26;
      }
      p.drawRectangle({ x: M0, y: y - 4, width: W - 2 * M0, height: 18, color: rgb(0.85, 0.87, 0.9) });
      p.drawText('Requirement', { x: M0 + 6, y: y + 1, size: 9.5, font: bold, color: black });
      p.drawText('Initials and Date', { x: COL + 8, y: y + 1, size: 9.5, font: bold, color: black }); y -= 4;
    };
    newPage(true);
    for (const sec of lv.sections) {
      const head = sec.name + (sec.pick ? '  (complete ' + sec.pick + ')' : '');
      if (y < 110) newPage(false);
      p.drawRectangle({ x: M0, y: y - 15, width: W - 2 * M0, height: 15, color: rgb(0.93, 0.94, 0.96) });
      p.drawText(head, { x: M0 + 4, y: y - 11, size: 9, font: bold, color: black }); y -= 15;
      for (const it of sec.items) {
        const st = itemState(T, m, ts, lv, it), lines = wrap(it.text, font, 9, COL - M0 - 12), h = lines.length * 11 + 6;
        if (y - h < 70) newPage(false);
        lines.forEach((ln, k) => p.drawText(ln, { x: M0 + 4, y: y - 11 - k * 11, size: 9, font, color: black }));
        if (st.done) p.drawText([st.ini, fmt(st.date)].filter(Boolean).join('  '), { x: COL + 8, y: y - 11, size: 9, font, color: ink });
        p.drawLine({ start: { x: M0, y: y - h }, end: { x: W - M0, y: y - h }, thickness: 0.5, color: line });
        p.drawLine({ start: { x: COL, y }, end: { x: COL, y: y - h }, thickness: 0.5, color: line });
        y -= h;
      }
    }
    if (y < 190) newPage(false);
    y -= 26;
    const field = (label, val, x, w) => { p.drawText(label, { x, y, size: 9.5, font, color: black }); const lx = x + font.widthOfTextAtSize(label, 9.5) + 4; p.drawLine({ start: { x: lx, y: y - 2 }, end: { x: x + w, y: y - 2 }, thickness: 0.6, color: black }); if (val) p.drawText(val, { x: lx + 3, y: y + 1, size: 10, font, color: ink }); };
    field("Candidate’s Name (Last, First, M.I.)", fullName(m), M0, W - 2 * M0); y -= 26;
    field('CAP Grade', m.grade, M0, 150); field('CAPID', m.capid, M0 + 165, 130); field('Unit Charter No.', charterFor(m, ts), M0 + 310, W - 2 * M0 - 310); y -= 26;
    field('OJT Supervisor / Mentor', ts.ojtName, M0, W - 2 * M0); y -= 44;
    const cmd = ts.cmd[lv.id] || {};
    p.drawLine({ start: { x: M0, y }, end: { x: M0 + 300, y }, thickness: 0.6, color: black });
    p.drawLine({ start: { x: M0 + 340, y }, end: { x: W - M0, y }, thickness: 0.6, color: black });
    if (cmd.sig) { const img = await out.embedPng(cmd.sig), sc = Math.min(290 / img.width, 30 / img.height); p.drawImage(img, { x: M0 + 4, y: y + 1, width: img.width * sc, height: img.height * sc }); }
    if (cmd.date) p.drawText(fmt(cmd.date), { x: M0 + 344, y: y + 3, size: 10, font, color: ink });
    p.drawText('Commander’s Signature', { x: M0, y: y - 12, size: 9, font, color: black });
    p.drawText('Date', { x: M0 + 340, y: y - 12, size: 9, font, color: black });
  }
  // Profile charter first; if blank, use the unit from the most recent duty assignment.
  function charterFor(m, ts) {
    if (m.charter) return m.charter;
    const d = (ts.duty || []).filter(x => x.unit).sort((a, b) => (a.start || '') < (b.start || '') ? 1 : -1)[0];
    return d ? d.unit : '';
  }
  function canShareFiles() {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(1)], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; }
  }
  const blobUrl = (b, type = 'application/pdf') => URL.createObjectURL(new Blob([b], { type }));
  async function pdfAction(mode, all) {
    const T = TRACKS[$('#app').dataset.track], m = M(), ts = TS(m, T.id);
    const levels = all ? T.levels : [T.levels.find(l => l.id === $('#app').dataset.level)];
    const missing = [['name', m.last], ['grade', m.grade], ['CAPID', m.capid], ['unit charter no.', charterFor(m, ts)]].filter(x => !x[1]).map(x => x[0]);
    if (missing.length) toast('Blank on the checklist: ' + missing.join(', ') + '. Add it with Edit on the home screen.');
    const bytes = await buildPdf(T, m, ts, levels);
    const name = (T.pub + '_' + T.title + '_' + (all ? 'All-Levels' : levels[0].name) + '_' + (m.last || 'member')).replace(/[^\w.-]+/g, '-') + '.pdf';
    const file = () => new File([bytes], name, { type: 'application/pdf' });
    const share = async () => { try { await navigator.share({ files: [file()], title: name }); } catch (e) { if (e.name !== 'AbortError') toast('Sharing was blocked — tap again.'); } };
    const download = () => { const a = document.createElement('a'); a.href = blobUrl(bytes); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
    if (mode === 'share') return share();
    if (mode === 'download') { if (isIOS && standalone && canShareFiles()) return share(); return download(); }
    if (mode === 'print') {
      if (isIOS || isAndroid) { if (canShareFiles()) { toast('Choose “Print” in the share sheet.'); return share(); } open(blobUrl(bytes), '_blank'); return; }
      const url = blobUrl(bytes); let fr = $('#printFrame'); if (fr) fr.remove();
      fr = document.createElement('iframe'); fr.id = 'printFrame'; fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;';
      fr.onload = () => setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { open(url, '_blank'); } }, 300);
      fr.src = url; document.body.appendChild(fr); return;
    }
    if (isAndroid) return download();
    modalCtx = { kind: 'pv' };
    openModal(`<h2>${esc(levels[0].name)} checklist</h2><iframe class="pv-frame" src="${blobUrl(bytes)}" title="Checklist preview"></iframe>
      <div class="actions"><button class="btn" data-act="close">Close</button></div>`);
  }

  // ---------- server: sign-in, saving and loading (worker/api.js) ----------
  let flushTimer = null, flushing = false, pendingRender = false, syncMsg = '';
  function setSyncMsg(t) { syncMsg = t; document.querySelectorAll('#syncStatus').forEach(el => { el.textContent = t; }); }
  async function api(method, path, body) {
    let r;
    try { r = await fetch('api/' + path, { method, cache: 'no-store', headers: Object.assign({ 'content-type': 'application/json' }, S.auth ? { authorization: 'Bearer ' + S.auth.token } : {}), body: body ? JSON.stringify(body) : undefined }); }
    catch (e) { const x = new Error('No connection'); x.offline = true; throw x; }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && S.auth && path !== 'login') { setTimeout(reauth, 0); }
    if (!r.ok) { const x = new Error(j.error || 'Server error ' + r.status); x.status = r.status; throw x; }
    return j;
  }
  function adopt(doc) {   // take the server's copy, then re-apply anything not yet sent
    const id = doc.capid, mine = S.pending[id] || [], cur = S.members[id];
    if (cur && (cur.rev || 0) > (doc.rev || 0)) return;   // an older copy arrived after a newer one — keep the newer
    S.members[id] = mine.length ? applyOps(doc, mine) : doc;
    S.shadow[id] = JSON.stringify(S.members[id]);
  }
  function refresh() { if ($('#modal').hidden) rerender(); else pendingRender = true; }
  function queueFlush() { setSyncMsg('Saving…'); clearTimeout(flushTimer); flushTimer = setTimeout(flush, 700); }
  async function flush() {
    if (flushing || !S.auth) return; flushing = true;
    try {
      for (const id of Object.keys(S.pending)) {
        const ops = S.pending[id]; if (!ops || !ops.length) { delete S.pending[id]; continue; }
        const n = ops.length;
        try {
          const j = await api('PATCH', 'members/' + id, { ops: ops.slice(0, n) });
          S.pending[id] = (S.pending[id] || []).slice(n); if (!S.pending[id].length) delete S.pending[id];
          adopt(j.member);
        } catch (e) {
          if (e.offline) { setSyncMsg('Offline — your changes are saved on this device and will be sent when you’re back online.'); return; }
          if (e.status === 401) return;
          delete S.pending[id]; toast('Couldn’t save: ' + e.message);
        }
      }
      persist(); setSyncMsg('All changes saved ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    } finally { flushing = false; persist(); }
  }
  async function pull() {
    if (!S.auth) return;
    try {
      await flush();
      const j = await api('GET', 'members');
      const seen = {};
      j.members.forEach(d => { seen[d.capid] = 1; adopt(d); });
      Object.keys(S.members).forEach(id => { if (!seen[id] && !(S.pending[id] || []).length) { delete S.members[id]; delete S.shadow[id]; } });
      S.roster = j.roster || {};
      persist(); setSyncMsg('Up to date'); refresh();
    } catch (e) { if (e.offline) setSyncMsg('Offline — showing the copy saved on this device.'); else if (e.status !== 401) setSyncMsg('Couldn’t load: ' + e.message); }
  }

  let admins = null;
  async function loadAdmins() {
    try { admins = (await api('GET', 'admins')).admins; } catch (e) { return; }
    drawAdmins();
  }
  function drawAdmins() {
    const el = $('#adminList'); if (!el || !admins) return;
    el.innerHTML = admins.map(c => `<div class="list-row"><div class="grow"><b>${esc(nameOf(c))}</b> <span class="muted tiny">CAPID ${esc(c)}</span></div>
      ${c === '776705' ? '<span class="muted tiny">Owner</span>' : c === '524438' ? '<span class="muted tiny">Squadron Commander</span>' : c === '775660' ? '<span class="muted tiny">Education Officer</span>' : `<button class="link-btn" style="color:var(--warn)" data-act="delAdmin" data-id="${c}">Remove</button>`}</div>`).join('');
  }
  async function saveAdmins(list, removed) {
    try { const j = await api('POST', 'admins', { admins: list, removed }); admins = j.admins; if (j.token) { S.auth.token = j.token; persist(); } drawAdmins(); }
    catch (e) { toast(e.offline ? 'No connection.' : e.message); }
  }
  function adminModal() {
    modalCtx = { kind: 'admin' };
    openModal(`<h2>Admin sync code</h2><p class="muted small">Enter the admin sync code to bring every member’s record onto this device. You can see everyone’s progress and add to any record.</p>
      <label>Admin sync code<input id="x_code" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label>
      <div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="doAdmin">Sync everyone</button></div>`);
    setTimeout(() => $('#x_code') && $('#x_code').focus(), 50);
  }
  async function doAdmin() {
    try {
      const j = await api('POST', 'login', { capid: me().capid, code: $('#x_code').value.trim() });
      S.auth = { token: j.token, user: j.user }; persist(); closeModal(); await pull(); location.hash = '#/'; route(); toast('Admin sync is on — everyone’s records are here.');
    } catch (e) { toast(e.offline ? 'No connection.' : e.message); }
  }
  async function adminOff(quiet) {
    const capid = me().capid;
    try {
      const j = await api('POST', 'login', { capid });
      S.auth = { token: j.token, user: j.user }; S.cur = capid;
      Object.keys(S.members).forEach(id => { if (id !== capid && !(S.pending[id] || []).length) { delete S.members[id]; delete S.shadow[id]; } });
      S.roster = {}; persist(); location.hash = '#/'; route(); if (!quiet) toast('Admin sync turned off on this device.');
    } catch (e) { toast(e.offline ? 'No connection.' : e.message); }
  }
  // Signed-out token (e.g. admin code changed): reconnect as the member on this device
  async function reauth() {
    const capid = me() && me().capid; if (!capid) return;
    const wasAdmin = isAdmin();
    try { const j = await api('POST', 'login', { capid }); S.auth = { token: j.token, user: j.user }; persist(); if (wasAdmin) { await adminOff(true); toast('The admin sync code was changed — enter the new code to see everyone again.'); } }
    catch (e) { /* stay on the saved copy */ }
  }
  function codeModal() {
    modalCtx = { kind: 'code' };
    openModal(`<h2>Change the admin sync code</h2><p class="muted small">This is the code you and Nate use to sync everyone\u2019s records. Changing it turns off admin sync on every device until the new code is entered.</p>
      <label>New admin sync code (8+ letters or numbers)<input id="c_new" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
      <label style="margin-top:10px">New admin sync code again<input id="c_new2" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
      <div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="doCode">Change code</button></div>`);
  }
  async function doCode() {
    const a = $('#c_new').value.trim().toUpperCase(), b = $('#c_new2').value.trim().toUpperCase();
    if (a !== b) { toast('The two codes don’t match.'); return; }
    try { const j = await api('POST', 'admincode', { next: a }); S.auth.token = j.token; persist(); closeModal(); toast('Admin sync code changed. Give the new code to Nate.'); }
    catch (e) { toast(e.offline ? 'No connection.' : e.message); }
  }
  function addMemberModal() {
    modalCtx = { kind: 'add' };
    openModal(`<h2>Add a member</h2><p class="muted small">Puts them on the roster. When they set up the app with this CAPID, their record comes over.</p>
      <div class="grid g3"><label>Last name<input id="a_last"></label><label>First name<input id="a_first"></label><label>M.I.<input id="a_mi" maxlength="2"></label>
      <label>CAP grade<select id="a_grade"><option value="">Grade…</option>${gradeOptions('')}</select></label><label>CAPID<input id="a_capid" inputmode="numeric"></label></div>
      <h3>Specialty tracks they’re working on</h3>${trackChecks([])}
      <div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="doAdd">Add member</button></div>`);
  }
  async function doAdd() {
    const v = id => $('#' + id).value.trim(), sel = readChecks();
    try {
      const j = await api('POST', 'users', { capid: v('a_capid'), first: v('a_first'), last: v('a_last'), grade: v('a_grade') });
      adopt(j.member); const m = S.members[j.member.capid];
      if (v('a_mi')) m.mi = v('a_mi').toUpperCase(); m.sel = sel; m.charter = m.charter || (S.members[me().capid] || {}).charter || '';
      save(m); S.roster[m.capid] = { first: m.first, last: m.last, grade: m.grade };
      closeModal(); refresh(); toast(shortName(m) + ' added. When they set up the app with CAPID ' + m.capid + ', this record comes over.');
    } catch (e) { toast(e.offline ? 'No connection.' : e.message); }
  }
  async function removeMember(m) {
    if (!confirm('Remove ' + shortName(m) + ' from the roster? This deletes all their training records. It can’t be undone.')) return;
    try { await api('DELETE', 'users/' + m.capid); delete S.members[m.capid]; delete S.shadow[m.capid]; delete S.pending[m.capid]; delete S.roster[m.capid]; persist(); closeModal(); location.hash = '#/'; route(); toast('Member removed.'); }
    catch (e) { toast(e.offline ? 'No connection.' : e.message); }
  }
  // Records kept on this device by the earlier version of the app get uploaded once, after sign-in.
  async function migrateLegacy() {
    const L = legacy(); if (!L || localStorage.getItem('cap-st-migrated')) return;
    let n = 0, skipped = 0;
    const olds = Object.values(L.members), noId = olds.filter(o => !String(o.capid || '').replace(/\D/g, ''));
    olds.forEach(old => {
      let id = String(old.capid || '').replace(/\D/g, '');
      if (!id && olds.length === noId.length && noId.length === 1) id = me().capid;   // an old profile saved without a CAPID belongs to this device's member
      if (!id || !(isAdmin() || id === me().capid)) { skipped++; return; }
      const cur = S.members[id];
      if (cur && Object.keys(cur.tracks || {}).length) return;      // the server copy already has training records
      const doc = JSON.parse(JSON.stringify(old)); delete doc.updatedAt; doc.id = id; doc.capid = id;
      if (cur) ['first', 'last', 'grade'].forEach(k => { if (!doc[k]) doc[k] = cur[k]; });
      S.members[id] = doc; save(doc); n++;
    });
    try { localStorage.setItem('cap-st-migrated', '1'); } catch (e) {}
    if (n) { await flush(); toast('Moved ' + n + ' record' + (n === 1 ? '' : 's') + ' from this device to your account.'); }
    if (skipped) console.warn(skipped + ' old record(s) without a CAPID were not uploaded.');
  }
  const gradeOptions = cur => GRADES.map(([grp, gs]) => `<optgroup label="${grp}">${gs.map(g => `<option${g === cur ? ' selected' : ''}>${g}</option>`).join('')}</optgroup>`).join('');

  // ---------- backup ----------
  function exportBackup() {
    const data = JSON.stringify({ exported: new Date().toISOString(), by: me().capid, members: S.members }, null, 1), name = 'specialty-tracks-backup-' + today() + '.json';
    const f = new File([data], name, { type: 'application/json' });
    if (isIOS && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = blobUrl(data, 'application/json'); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- events ----------
  const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); toast('Something went wrong: ' + e.message); } };
  document.addEventListener('click', guard(async e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act;
    switch (act) {
      case 'close': closeModal(); break;
      case 'addMember': addMemberModal(); break;
      case 'doAdd': await doAdd(); break;
      case 'editMember': memberModal(); break;
      case 'saveMember': await saveMember(); break;
      case 'profileSetup': profileSetup(); break;
      case 'doProfile': await doProfile(); break;
      case 'adminModal': adminModal(); break;
      case 'addAdmin': { const c = (prompt('CAPID of the person who should be able to use admin sync (for example Nate or the Education Officer):') || '').replace(/\D/g, ''); if (c) await saveAdmins((admins || []).concat(c)); break; }
      case 'delAdmin': if (confirm('Remove ' + nameOf(t.dataset.id) + ' from admin sync? Their device goes back to showing only their own record.')) await saveAdmins((admins || []).filter(x => x !== t.dataset.id), true); break;
      case 'doAdmin': await doAdmin(); break;
      case 'adminOff': if (confirm('Turn off admin sync on this device? Other members\u2019 records will be removed from this device (they stay on the server).')) await adminOff(); break;
      case 'codeModal': codeModal(); break;
      case 'doCode': await doCode(); break;
      case 'delTrack': {
        const m = M(), tid = $('#app').dataset.track, T = TRACKS[tid];
        ask('Remove ' + T.title + '?', 'This removes the ' + T.title + ' track' + (m.capid === me().capid ? '' : ' from ' + shortName(m)) + ' and deletes everything logged in it. It can\u2019t be undone.', 'Remove track', () => removeTrack(m, tid)); break;
      }
      case 'askYes': { const f = modalCtx.onYes; f(); break; }
      case 'pickTracks': pickModal(); break;
      case 'savePick': {
        const m = M(), sel = readChecks(), dropped = chosen(m).filter(id => sel.indexOf(id) < 0 && m.tracks[id]);
        m.sel = sel; save(m);
        if (dropped.length) ask('Delete what was logged?', 'You unchecked ' + dropped.map(id => TRACKS[id].title).join(', ') + '. Delete everything logged in ' + (dropped.length > 1 ? 'those tracks' : 'it') + ' too? (Choose Cancel to keep it hidden but saved.)', 'Delete', () => { dropped.forEach(id => delete m.tracks[id]); save(m); closeModal(); rerender(); toast('Deleted.'); });
        else { closeModal(); rerender(); }
        break;
      }
      case 'delMember': await removeMember(modalCtx.m); break;
      case 'addQual': qualModal(); break;
      case 'editQual': qualModal(t.dataset.id); break;
      case 'saveQual': saveQual(); break;
      case 'delQual': { const m = M(); m.quals = m.quals.filter(q => q !== modalCtx.q); save(); closeModal(); rerender(); break; }
      case 'addDuty': dutyModal(); break;
      case 'editDuty': dutyModal(t.dataset.id); break;
      case 'saveDuty': saveDuty(); break;
      case 'delDuty': { const ts = modalCtx.ts; ts.duty = ts.duty.filter(d => d !== modalCtx.d); save(); closeModal(); rerender(); break; }
      case 'item': itemModal(t.dataset.item); break;
      case 'today': $('#i_date').value = today(); break;
      case 'ini': $('#i_ini').value = t.dataset.v; if (!$('#i_date').value && !(modalCtx.it.auto)) $('#i_date').value = today(); break;
      case 'addEntry': readEntries(); modalCtx.entries.push({ date: '', topic: '' }); drawEntries(); $(`[data-entry-date="${modalCtx.entries.length - 1}"]`).focus(); break;
      case 'delEntry': readEntries(); modalCtx.entries.splice(+t.dataset.k, 1); if (!modalCtx.entries.length) modalCtx.entries.push({ date: '', topic: '' }); drawEntries(); break;
      case 'saveItem': saveItem(false); break;
      case 'clearItem': saveItem(true); break;
      case 'pub': { const ts = TS(M(), $('#app').dataset.track), k = t.dataset.pub; if (ts.pubs[k]) delete ts.pubs[k]; else ts.pubs[k] = today(); save(); rerender(); break; }
      case 'sign': sigModal(); break;
      case 'padClear': modalCtx.clear(); break;
      case 'padSave': {
        const img = modalCtx.take(); if (!img) { toast('Sign first, or tap Cancel.'); return; }
        const ts = TS(M(), $('#app').dataset.track), lv = $('#app').dataset.level, c = ts.cmd[lv] = ts.cmd[lv] || {};
        c.sig = img; if (!c.date) c.date = today(); save(); closeModal(); rerender(); break;
      }
      case 'clearSig': { const ts = TS(M(), $('#app').dataset.track); delete (ts.cmd[$('#app').dataset.level] || {}).sig; save(); rerender(); break; }
      case 'pdf': await pdfAction(t.dataset.mode, !!t.dataset.all); break;
      case 'export': exportBackup(); break;
      case 'helpNext': helpStep++; drawHelp(); break;
      case 'helpBack': helpStep--; drawHelp(); break;
      case 'helpDone': closeModal(); break;
    }
  }));
  document.addEventListener('change', e => {
    const t = e.target, m = M();
    if (t.dataset.ch) { charterChanged(t); return; }
    if (t.dataset.entryDate != null && modalCtx && modalCtx.entries) { readEntries(); syncEntryDate(); return; }
    if (t.id === 'helpHide') { S.help.hide = t.checked; persist(); return; }
    if (!m) return;
    if (t.dataset.pd) { if (t.value) m.pd[t.dataset.pd] = t.value; else delete m.pd[t.dataset.pd]; save(); return; }
    const tid = $('#app').dataset.track; if (!tid) return;
    const ts = TS(m, tid);
    if (t.dataset.ts) { ts[t.dataset.ts] = t.dataset.ts === 'ojtIni' ? t.value.trim().toUpperCase() : t.value.trim(); save(); rerender(); }
    else if (t.dataset.award) { if (t.value) ts.awards[t.dataset.award] = t.value; else delete ts.awards[t.dataset.award]; save(); rerender(); }
    else if (t.dataset.cmd) { const c = ts.cmd[$('#app').dataset.level] = ts.cmd[$('#app').dataset.level] || {}; c.date = t.value; save(); }
  });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.ch) charterChanged(e.target); });
  $('#helpBtn').addEventListener('click', openHelp);
  // Force refresh: send unsaved changes, drop the app's cached files, get the newest version and the latest records
  $('#refreshBtn').addEventListener('click', async () => {
    const b = $('#refreshBtn'); b.disabled = true; b.textContent = 'Refreshing\u2026';
    try { if (S.auth) await flush(); } catch (e) {}
    if (Object.keys(S.pending).length) toast('Some changes are still waiting to send (offline). They\u2019re kept on this device.');
    try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.update(); } catch (e) {}
    location.reload();
  });
  addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'x_code') doAdmin(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && !(modalCtx && modalCtx.sticky)) closeModal(); });

  let tt;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3400); }

  // ---------- install ----------
  let deferred = null; const ib = $('#installBtn');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; ib.hidden = false; });
  ib.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; ib.hidden = true; });
  try { if (isIOS && !standalone && !localStorage.getItem('ios-hint-closed')) $('#iosHint').hidden = false; } catch (e) {}
  $('#iosHintClose').addEventListener('click', () => { $('#iosHint').hidden = true; try { localStorage.setItem('ios-hint-closed', '1'); } catch (e) {} });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  // first run
  route();
  if (S.auth) pull();
  else { const L = legacy(), old = L && Object.values(L.members).find(x => String(x.capid || '').replace(/\D/g, '')); if (old && !localStorage.getItem('cap-st-migrated')) connect(String(old.capid).replace(/\D/g, ''), old).then(() => { location.hash = '#/'; route(); }).catch(() => {}); else if (L && !localStorage.getItem('cap-st-migrated')) { oldProfile = Object.values(L.members)[0] || null; route(); } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  addEventListener('online', () => pull());
  setInterval(() => { if (document.visibilityState === 'visible' && $('#modal').hidden) pull(); }, 60000);
  // test hook
  window.__ST = { pull, flush, evalAuto, itemState, addMonths, buildPdf, get S() { return S; } };
})();
