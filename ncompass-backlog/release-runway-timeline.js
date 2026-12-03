// Release timeline (Rupert, 26 Oct 2026): what is left in the target release, who has it, and when it can be released.
// Read-only. Inputs beside this script (the runway's scratch folder):
//   cards-by-version.json, open-tasks.json, est.json, merged.json   (the gather + merged.ps1)
//   steering.json      timelineRelease (the release drawn) and timelineDefaults (capacity and estimate defaults, busy days),
//                      people.schedule / scheduleExceptions (who works when)
//   absences.json      optional: the page's "Off today" toggles
// Writes timeline.json for build.js, which draws it at the top of the page.
// Usage: node timeline.js [--date YYYY-MM-DD] [--now HH:MM]   (defaults: today, and the current time when the date is today)
'use strict';
const fs = require('fs');
const rj = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ST = rj('steering.json');
const RELEASE = ST.timelineRelease;
if (!RELEASE) { console.error('timeline.js: steering.json has no timelineRelease'); process.exit(2); }
const DEF = ST.timelineDefaults || {};
const EST = Object.assign({ docs: 45, merge: 15, notes: 15, coding: 120, other: 60, review: 30, test: 60, inProgressTestFactor: 0.5 }, DEF.estimates || {});
const CAP = DEF.capacity || {};
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');

const today = new Date();
const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const PLAN = arg('--date') || todayIso;
const NOW = arg('--now') || (PLAN === todayIso ? `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}` : null);

// ---------- working days from the plan date ----------
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = [];
{ const p = PLAN.split('-').map(Number); let d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  while (DAYS.length < 70) { const w = d.getUTCDay(); if (w > 0 && w < 6) DAYS.push({ iso: d.toISOString().slice(0, 10), wd: WD[w], dom: d.getUTCDate(), mon: MON[d.getUTCMonth()] }); d = new Date(d.getTime() + 864e5); } }

// ---------- people ----------
const KEY = { 'David Pinder': 'Pinder', 'Chris Weeks': 'Chris', 'Christopher Li': 'Christopher', 'Copilot Coding': 'Paul' };
const LABEL = { Pinder: 'David P', Chris: 'Chris W', Christopher: 'Chris Li' };
const keyOf = n => KEY[n] || n.split(' ')[0];
const sched = (ST.people && ST.people.schedule) || {};
const devs = (ST.people && ST.people.devs) || [];
const tester = ST.people && ST.people.primaryTester, rnOwner = ST.people && ST.people.releaseNotesOwner;
const hm = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
const absToggles = fs.existsSync('absences.json') ? [].concat(rj('absences.json')) : [];
function personOf(full) {
  const key = keyOf(full), s = sched[full] || {};
  const role = full === 'Copilot Coding' ? 'Helper bot' : full === tester ? 'Tester' : devs.includes(full) ? 'Developer' : full === rnOwner ? 'Release notes' : 'Support';
  const support = role === 'Support';
  const capOf = sc => {
    if (full === tester) return CAP.testerPace || 397;
    const c = CAP[full] != null ? CAP[full] : full === 'Copilot Coding' ? CAP['Copilot Coding'] || 480 : support ? (CAP.support || { realistic: 60, best: 180 }) : (CAP.developer || 300);
    return typeof c === 'object' ? c[sc] : c;
  };
  const absences = [];
  for (const e of (ST.people && ST.people.scheduleExceptions) || []) if (e.who === full && e.type === 'off')
    absences.push({ from: e.from, to: e.to, kind: 'off', label: { holiday: 'Holiday', sick: 'Sick', training: 'Training' }[e.reason] || 'Off' });
  for (const b of DEF.busy || []) if (b.who === full) absences.push({ from: b.from, to: b.to, kind: 'busy', label: b.label || 'Other work' });
  for (const a of absToggles) if (a && a.off && keyOf(a.person) === key || (a && a.off && a.person === key)) absences.push({ from: a.date, to: a.date, kind: 'off', label: 'Off' });
  return { full, key, name: LABEL[key] || (full === 'Copilot Coding' ? 'Paul' : full.split(' ')[0]), role, support,
    days: s.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: hm(s.start || '09:00'), end: hm(s.end || '17:30'),
    cap: { realistic: capOf('realistic'), best: capOf('best') }, absences };
}
function unavailable(p, i) {
  const d = DAYS[i];
  for (const a of p.absences) if (d.iso >= a.from && d.iso <= a.to) return a;
  return p.days.includes(d.wd) ? null : { kind: 'nonwork', label: '' };
}

// ---------- the release's open work ----------
const CARDS = rj('cards-by-version.json').items;
const TASKS = rj('open-tasks.json').items;
const ESTS = Object.fromEntries(rj('est.json').items.map(x => [x.id, x.fields]));
const MERGED = fs.existsSync('merged.json') ? rj('merged.json') : {};
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const stageOf = title => {
  if (MERGE_RE.test(title)) return 'merge';
  const k = title.split(' - ')[0].trim().toLowerCase();
  if (/^code review/.test(k)) return 'review';
  if (/^(test|testing|live test|preliminary test|retest)\b/.test(k)) return 'test';
  if (/^(documentation|update kb|update procedure guides)/.test(k)) return 'docs';
  if (/^update release notes/.test(k)) return 'notes';
  if (/^coding/.test(k)) return 'coding';
  if (/^queries/.test(k)) return 'query';
  return 'other';
};
const open = c => !['Done', 'Removed'].includes(c.fields['System.State']);
const relCards = CARDS.filter(c => open(c) && c.fields['Custom.CodingVersion'] === RELEASE);
const tasksOf = id => TASKS.filter(t => t.fields['System.Parent'] === id);
const who = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName : null;
const title60 = s => (s || '').length > 70 ? s.slice(0, 68) + '…' : s;

// a card held by an unexpired steering decision (heldCards, e.g. 20066 on 2 Nov 2026: taken out of the release until the lead
// settles how it re-lands) is not scheduled: its coding, review, test, merge and other tasks are left off and it is listed as a chip.
const HELD = new Map();
for (const d of ST.decisions || []) if (Array.isArray(d.heldCards) && (!d.expires || d.expires >= PLAN)) for (const x of d.heldCards) HELD.set(Number(x), d.heldWhy || '');
// a DO NOT START card (Rupert, 19 Nov 2026; RR.isDoNotStart) is held too, from the card itself: listed in the held chips,
// but none of its tasks - documentation and release notes included - is scheduled, so it takes nobody's capacity
const DNS = new Set(CARDS.filter(c => RR.isDoNotStart && RR.isDoNotStart(c)).map(c => c.id));
const DNS_WHY = 'DO NOT START: held, no time planned';
const items = [], chips = { notStarted: [], queries: [], prNoTasks: [], finished: [], noOwner: [], held: [] };
const counts = { dev: 0, test: 0, merge: 0, docs: 0, notes: 0 };
const PEOPLE = new Map();
const person = full => { if (!PEOPLE.has(full)) PEOPLE.set(full, personOf(full)); return PEOPLE.get(full); };
const STAGE_ORDER = { review: 0, coding: 1, test: 2, merge: 3, other: 4, notes: 5, docs: 6 };
for (const c of relCards) {
  const f = c.fields, ts = tasksOf(c.id), m = MERGED[String(c.id)] || {};
  const card = { card: c.id, title: title60(f['System.Title']) };
  if (DNS.has(c.id)) { chips.held.push(Object.assign({ why: DNS_WHY, dns: true }, card)); continue; }
  if (!ts.length) {
    if (m.state === 'merged') chips.finished.push(card);
    else if (m.state === 'in flight') chips.prNoTasks.push(card);
    else if (f['System.State'] === 'Queries') chips.queries.push(card);
    else chips.notStarted.push(card);
    continue;
  }
  const st = ts.map(t => ({ t, stage: stageOf(t.fields['System.Title']), state: t.fields['System.State'], who: who(t) }));
  if (HELD.has(c.id)) chips.held.push(Object.assign({ why: HELD.get(c.id) }, card));
  else if (st.some(x => x.stage === 'query')) chips.queries.push(card);
  const blocked = st.some(x => x.stage === 'query') || HELD.has(c.id);
  const has = s => st.some(x => x.stage === s);
  if (has('coding') || has('review')) counts.dev++; else if (has('test')) counts.test++; else if (has('merge')) counts.merge++;
  const e = ESTS[c.id] || {};
  for (const x of st) {
    if (x.stage === 'query') continue;
    if (x.stage === 'docs') counts.docs++;
    if (x.stage === 'notes') counts.notes++;
    if (blocked && ['coding', 'review', 'test', 'merge'].includes(x.stage)) continue;
    if (HELD.has(c.id) && x.stage === 'other') continue;
    if (!x.who) { chips.noOwner.push(Object.assign({ stage: x.stage }, card)); continue; }
    let mins = { docs: EST.docs, merge: EST.merge, notes: EST.notes, coding: EST.coding, other: EST.other }[x.stage];
    if (x.stage === 'review') mins = e['Custom.EstimatedCodeReviewMins'] || EST.review;
    if (x.stage === 'test') { mins = e['Custom.EstimatedTestMins'] || EST.test; if (x.state === 'In Progress') mins = Math.round(mins * EST.inProgressTestFactor); }
    person(x.who);
    items.push({ id: 't' + x.t.id, task: x.t.id, card: c.id, title: title60(f['System.Title']), stage: x.stage, who: x.who, mins, prio: f['Microsoft.VSTS.Common.Priority'] || 4,
      estimated: !(x.stage === 'review' && !e['Custom.EstimatedCodeReviewMins']) && !(x.stage === 'test' && !e['Custom.EstimatedTestMins']) });
  }
}
// the chain inside each card: coding -> review -> test -> merge
for (const it of items) {
  const same = items.filter(x => x.card === it.card && x !== it);
  const before = { review: ['coding'], test: ['coding', 'review'], merge: ['coding', 'review', 'test'] }[it.stage] || [];
  it.after = same.filter(x => before.includes(x.stage)).map(x => x.id);
}
// older live releases come first in each person's queue (the standing order): one "older releases" block per person
const older = (RR.versions || []).filter(v => v < RELEASE && /^\d+\.\d+$/.test(v));
for (const [full, p] of PEOPLE) {
  let mins = 0; const cardsO = new Set();
  for (const t of TASKS) {
    if (who(t) !== full || !['Ready to Start', 'In Progress'].includes(t.fields['System.State'])) continue;
    const c = CARDS.find(x => x.id === t.fields['System.Parent']);
    if (!c || !older.includes(c.fields['Custom.CodingVersion']) || !open(c) || DNS.has(c.id)) continue;
    const s = stageOf(t.fields['System.Title']), e = ESTS[c.id] || {};
    mins += s === 'test' ? e['Custom.EstimatedTestMins'] || EST.test : s === 'review' ? e['Custom.EstimatedCodeReviewMins'] || EST.review : { docs: EST.docs, merge: EST.merge, notes: EST.notes }[s] || EST.other;
    cardsO.add(c.id);
  }
  if (mins) items.push({ id: 'older-' + p.key, who: full, stage: 'other', mins, label: older.join('/'), title: `Older release work first (${older.join(', ')}): ${[...cardsO].join(', ')}`, older: true, after: [], prio: 0 });
}
// a person's planned order: older releases, then reviews, coding, tests, merges, other, notes, docs; then Priority, then card
// a called-out card (an unexpired day-specific steering decision) first, then the runway's own rank for the card
const calledOut = new Set();
for (const d of ST.decisions || []) if (d.calledOut && (!d.expires || d.expires >= PLAN) && /day-specific|dated-deferral/.test(d.status || '')) d.calledOut.forEach(x => calledOut.add(x));
const RANK = {};
if (fs.existsSync('plan-data.json')) {
  const D = rj('plan-data.json');
  const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (v.card && v.rank) RANK[v.card] = RANK[v.card] && RANK[v.card] < v.rank ? RANK[v.card] : String(v.rank); else Object.values(v).forEach(walk); } };
  walk([D.davidTests, D.others, D.reviews, D.merges, D.rnOnly]);
}
const rk = it => RANK[it.card] || 'zzz';
items.sort((a, b) => (b.older ? 1 : 0) - (a.older ? 1 : 0) || (calledOut.has(b.card) ? 1 : 0) - (calledOut.has(a.card) ? 1 : 0) ||
  STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || rk(a).localeCompare(rk(b)) || a.prio - b.prio || (a.card || 0) - (b.card || 0));

// ---------- scheduling ----------
const nowMin = NOW ? hm(NOW) : null;
function schedule(sc) {
  const P = {};
  for (const [full, p] of PEOPLE) P[full] = Object.assign({}, p, { capNow: p.cap[sc] });
  // best case: a developer's reviews and merges move to the developer who is free first when the holder is off for the first two working days
  const reassign = {};
  if (sc === 'best') {
    const offEarly = full => [0, 1].every(i => { const u = unavailable(P[full] || personOf(full), i); return u && u.kind === 'off'; });
    const firstFree = full => { const p = P[full] || personOf(full); for (let i = 0; i < DAYS.length; i++) { if (!unavailable(p, i)) return i; } return 1e9; };
    const inDevs = devs.filter(d => !offEarly(d));
    for (const d of devs) if (offEarly(d) && inDevs.length) {
      const to = inDevs.slice().sort((a, b) => firstFree(a) - firstFree(b))[0];
      reassign[d] = to; if (!P[to]) { PEOPLE.set(to, person(to)); P[to] = Object.assign({}, PEOPLE.get(to), { capNow: PEOPLE.get(to).cap[sc] }); }
    }
  }
  const ownerOf = it => (['review', 'merge', 'coding'].includes(it.stage) && reassign[it.who]) || it.who;
  const cur = {};
  for (const full of Object.keys(P)) {
    const p = P[full];
    const frac = nowMin == null ? 0 : Math.min(1, Math.max(0, (nowMin - p.start) / Math.max(60, p.end - p.start)));
    cur[full] = { d: 0, u: frac * p.capNow };
  }
  const placed = {}, out = [], lastOf = {};
  // Each person works their list in order, but nobody sits idle behind an item that is still waiting on someone else:
  // the next item placed is the one that can start earliest (ties in list order), so items land in time order.
  const pending = items.slice();
  const curT = w => cur[w].d + cur[w].u / P[w].capNow;
  let guard = 0;
  while (pending.length && guard++ < 100000) {
    let progress = false, pick = -1, pickStart = Infinity;
    for (let n = 0; n < pending.length; n++) {
      const it = pending[n];
      if (!(it.after || []).every(id => placed[id])) continue;
      const s = Math.max(curT(ownerOf(it)), ...(it.after || []).map(id => placed[id].end));
      if (s < pickStart - 1e-9) { pick = n; pickStart = s; }
    }
    for (let n = pick; n >= 0 && n === pick; n++) {
      const it = pending[n], w = ownerOf(it), p = P[w];
      const c = cur[w];
      const earliest = Math.max(0, ...(it.after || []).map(id => placed[id].end));
      if (earliest > c.d + c.u / p.capNow) { c.d = Math.floor(earliest); c.u = (earliest - c.d) * p.capNow; }
      let rem = Math.max(it.mins, 3); const segs = [];
      while (rem > 1e-9 && c.d < DAYS.length) {
        if (unavailable(p, c.d) || c.u >= p.capNow - 1e-9) { c.d++; c.u = 0; continue; }
        const take = Math.min(rem, p.capNow - c.u);
        segs.push({ d: c.d, a: +(c.u / p.capNow).toFixed(4), b: +((c.u + take) / p.capNow).toFixed(4) });
        c.u += take; rem -= take;
      }
      if (!segs.length) segs.push({ d: DAYS.length - 1, a: 0, b: 1 });
      const r = Object.assign({}, it, { owner: w, segs, start: segs[0].d + segs[0].a, end: segs[segs.length - 1].d + segs[segs.length - 1].b, prev: lastOf[w] || null });
      placed[it.id] = r; lastOf[w] = it.id; out.push(r);
      pending.splice(n, 1); progress = true; break;
    }
    if (!progress) { console.error('timeline.js: could not place ' + pending.map(x => x.id).join(',')); break; }
  }
  const last = out.reduce((m, x) => !m || x.end > m.end ? x : m, null);
  const crit = new Set();
  (function mark(x) {
    if (!x || crit.has(x.id)) return; crit.add(x.id);
    const preds = (x.after || []).map(id => placed[id]).concat(x.prev ? [placed[x.prev]] : []);
    const b = preds.reduce((m, y) => !m || y.end > m.end ? y : m, null);
    if (b && b.end >= x.start - 0.05) mark(b);
  })(last);
  const code = out.filter(x => ['coding', 'review', 'test', 'merge'].includes(x.stage)).reduce((m, x) => !m || x.end > m.end ? x : m, null);
  const endDay = t => Math.max(0, Math.ceil(t - 1e-6) - 1);
  return {
    reassign, items: out.map(x => Object.assign(x, { crit: crit.has(x.id) })),
    last: last && { id: last.id, owner: last.owner, stage: last.stage, card: last.card || null, day: endDay(last.end), end: last.end },
    code: code && { id: code.id, owner: code.owner, stage: code.stage, card: code.card, day: endDay(code.end), end: code.end },
    capacity: Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.capNow]))
  };
}
const real = schedule('realistic'), best = schedule('best');
const people = [...PEOPLE.values()].filter(p => real.items.some(x => x.owner === p.full) || best.items.some(x => x.owner === p.full));
const order = p => (p.full === tester ? 0 : devs.includes(p.full) ? 1 : p.full === rnOwner ? 2 : p.full === 'Copilot Coding' ? 3 : 4);
people.sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
const out = {
  release: RELEASE, planDate: PLAN, now: NOW, generatedAt: new Date().toISOString(),
  empty: relCards.length === 0, openCards: relCards.length, doNotStart: [...DNS].filter(id => relCards.some(c => c.id === id)),
  days: DAYS,
  people: people.map(p => ({ full: p.full, key: p.key, name: p.name, role: p.role, cap: p.cap,
    unavail: DAYS.map((d, i) => { const u = unavailable(p, i); return u ? { kind: u.kind, label: u.label } : null; }) })),
  scenarios: { realistic: real, best },
  counts: [[relCards.length, 'cards open'], [counts.dev, 'in development or review'], [counts.test, 'in testing'], [counts.merge, 'awaiting merge'],
    [counts.docs, 'documentation pages'], [counts.notes, 'release notes'], [chips.finished.length, 'finished, not closed'], [chips.notStarted.length, 'not started'],
    [chips.queries.length, 'in Queries'], [chips.held.length, 'held'], [chips.prNoTasks.length, 'pull request open, no tasks'], [chips.noOwner.length, 'tasks with no owner']].filter(c => c[0] > 0),
  chips,
  assumptions: { estimates: EST, capacity: CAP, unestimated: items.filter(x => x.estimated === false).map(x => x.card) }
};
fs.writeFileSync('timeline.json', JSON.stringify(out, null, 1));
const dn = i => `${DAYS[i].wd} ${DAYS[i].dom} ${DAYS[i].mon}`;
console.log(`timeline ${RELEASE}: ${relCards.length} open cards, ${items.length} scheduled items, ${people.length} people · realistic ${real.last ? dn(real.last.day) + ' (last: ' + real.last.owner + ' ' + real.last.stage + ' ' + (real.last.card || '') + '; code ' + (real.code ? dn(real.code.day) : 'n/a') + ')' : 'n/a'} · best ${best.last ? dn(best.last.day) : 'n/a'}` +
  ` · not started ${chips.notStarted.length}, finished-not-closed ${chips.finished.length}, PR-no-tasks ${chips.prNoTasks.length}, queries ${chips.queries.length}, held ${chips.held.length}, no owner ${chips.noOwner.length}` +
  (Object.keys(best.reassign).length ? ` · best case moves ${Object.entries(best.reassign).map(([a, b]) => a.split(' ')[0] + '->' + b.split(' ')[0]).join(', ')}` : ''));
