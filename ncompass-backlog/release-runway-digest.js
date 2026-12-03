// Release Runway: the short digest the model reads instead of the raw data (2 Nov 2026, token optimisation item 2).
// Run in the run folder by release-runway-prep.ps1 -Phase analyse. Two jobs:
//  1. --convert: turns the ArtifactData reads saved with out_dir (one JSON file per document) into the files the
//     toolchain reads: absences.json ([{id,data}]), notes.json ([{who,item,text,at}] for the plan under review),
//     dq.json ({readAt, source, pageKeys, answers}) - page cards plus the runwayDecisions collection.
//  2. the digest: everything a narrative writer must know, anomalies first, in a few kilobytes. Detail stays in files.
// Usage: node digest.js --plan YYYY-MM-DD [--review YYYY-MM-DD|none] [--db <dir>] [--convert]
const fs = require('fs');
const path = require('path');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const has = k => process.argv.includes('--' + k);
const rj = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const ex = f => fs.existsSync(f);
const STATE = path.join(require('os').homedir(), '.claude', 'ncompass-backlog');
const PLAN = arg('plan');
const REVIEW = arg('review') && arg('review') !== 'none' ? arg('review') : null;
const DB = arg('db');
const out = [];
const say = s => out.push(s);
const cut = (s, n) => { s = String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const docs = sub => { const d = DB && path.join(DB, sub); if (!d || !ex(d)) return null; return fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => ({ id: f.slice(0, -5), data: rj(path.join(d, f)) })); };

// ---------- 1. conversions
if (has('convert')) {
  const abs = docs('absences');
  fs.writeFileSync('absences.json', JSON.stringify(abs || [], null, 1));
  const notesDocs = docs('notes') || [];
  const reviewedPlan = ex('plan-narrative.json') ? rj('plan-narrative.json').planDate : null;
  const notes = [];
  for (const d of notesDocs) for (const n of Object.values(d.data.n || {})) if (n && n.plan === reviewedPlan) notes.push({ who: n.who, item: n.item, text: n.text, at: n.at });
  fs.writeFileSync('notes.json', JSON.stringify(notes, null, 1));
  const page = fs.readFileSync(path.join(STATE, 'cocoder-decisions.html'), 'utf8');
  const pageKeys = [...new Set([...page.matchAll(/data-key="([^"]+)"/g)].map(m => m[1]))];
  const rd = (docs('runwayDecisions') || []).filter(d => !d.data.retired).map(d => d.id);
  const answers = {};
  for (const d of docs('answers') || []) answers[d.id] = d.data;
  const dbRead = docs('answers') !== null;
  fs.writeFileSync('dq.json', JSON.stringify({ readAt: new Date().toISOString(), source: 'https://claude.ai/artifact/M4kxChd56pwjKZkZ29dgL9 (page cards + runwayDecisions + answers, read-only)', pageKeys: [...new Set([...pageKeys, ...rd])], answers, dbRead }, null, 1));
}

// ---------- 2. digest
const wd = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const DOW = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
say(`PLAN ${wd(PLAN)} ${PLAN} | review ${REVIEW ? wd(REVIEW) : 'none'} | run ${process.cwd()}`);

// anomalies first
const A = [];
const N0 = ex('plan-narrative.json') ? rj('plan-narrative.json') : null;
let open = [];
if (ex('open-tasks.json')) open = rj('open-tasks.json').items.map(x => ({ id: x.id, p: String(x.fields['System.Parent']), kind: String(x.fields['System.Title']).split(' - ')[0], who: x.fields['System.AssignedTo'] ? x.fields['System.AssignedTo'].displayName : '', st: x.fields['System.State'] }));
if (N0) {
  const stale = [];
  for (const L of N0.lanes || []) for (const it of L.items || []) for (const need of (it.needs || [])) {
    const neg = need.startsWith('!');
    const [p, k = '', w = ''] = (neg ? need.slice(1) : need).split('|');
    const hit = open.some(t => t.p === p && t.kind.startsWith(k) && t.who.startsWith(w));
    if (hit === neg) stale.push(`${it.id} (${L.rank}) needs ${need}`);
  }
  if (stale.length) A.push(`FAILED NEEDS (${stale.length}) - drop or patch these items, build.js refuses them:\n    ` + stale.join('\n    '));
}
for (const [f, re] of [['gather-out.txt', /fresh=False|NOT JSON|MISSING|exit [1-9]/], ['merged-out.txt', /error|exception/i], ['export-out.txt', /error|exception/i]]) {
  if (ex(f)) { const bad = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => re.test(l)); if (bad.length) A.push(`${f}: ` + bad.slice(0, 4).map(l => cut(l, 160)).join(' / ')); }
}
if (ex('pr-detail.json')) {
  const prs = [].concat(rj('pr-detail.json'));
  const conf = prs.filter(p => /conflict/i.test(p.mergeStatus || p.merge || ''));
  if (conf.length) A.push(`PRs with conflicts (${conf.length}; flag them, a review is wasted until rebased): ` + conf.slice(0, 20).map(p => `${p.id}->${String(p.tgt || '').replace('refs/heads/', '')}`).join(', ') + (conf.length > 20 ? ' …' : ''));
}
if (ex('plan-data.json')) {
  const D = rj('plan-data.json');
  if ((D.mergeTwins || []).length) A.push('cards with two Merge tasks (decision, never close one): ' + D.mergeTwins.map(x => x.card || x).join(', '));
}
say(A.length ? 'ANOMALIES\n  ' + A.join('\n  ') : 'ANOMALIES none');

// steering: who is in, dated decisions
const ST = ex('steering.json') ? rj('steering.json') : {};
const ppl = (ST.people || {});
const sched = ppl.schedule || {};
const exc = [].concat(ppl.scheduleExceptions || []);
const absT = ex('absences.json') ? rj('absences.json') : [];
const inOut = (ppl.dedicated || []).map(name => {
  const s = sched[name] || {};
  let on = (s.days || []).includes(DOW(PLAN));
  let why = on ? '' : 'not a working day';
  for (const e of exc) if (e.who === name && e.from <= PLAN && (e.to || e.from) >= PLAN) { if (e.type === 'off') { on = false; why = e.reason || 'off'; } else if (e.type === 'extra') { on = true; why = ''; } }
  const first = name.split(' ')[0];
  for (const t of absT) { const d = t.data || t; if (d.date === PLAN && (d.person === first || d.person === name) && d.off) { on = false; why = `page toggle by ${d.byName || '?'}`; } }
  return on ? `${first} in` : `${first} OFF (${why})`;
});
say(`WHO ${inOut.join(', ')}`);
const dec = (ST.decisions || []).map((d, i) => ({ ...d, i: i + 1 }));
const ageDays = d => (Date.parse(PLAN) - Date.parse(d.date || PLAN)) / 864e5;
const PREV = N0 ? N0.planDate : PLAN;
const live = dec.filter(d => (['day-specific', 'dated-deferral', 'standing-until-done'].includes(d.status) && (!d.expires || d.expires >= PLAN)) || (d.status === 'flagged' && ageDays(d) <= 14));
const lapsing = dec.filter(d => ['day-specific', 'dated-deferral'].includes(d.status) && d.expires && d.expires < PLAN && d.expires >= PREV);
const recentStanding = dec.filter(d => d.status === 'standing' && d.date && (Date.parse(PLAN) - Date.parse(d.date)) / 864e5 <= 7);
if (live.length) say('STEERING dated/flagged (apply while unexpired):\n  ' + live.map(d => `#${d.i} ${d.date} ${d.status}${d.expires ? ' to ' + d.expires : ''}${d.heldCards ? ' HOLD ' + d.heldCards.join(',') : ''}: ${cut(d.decision || d.what || d.text, 220)}`).join('\n  '));
if (lapsing.length) say('STEERING lapsed by the plan date (drop, with a line on the page; then set status "lapsed"):\n  ' + lapsing.map(d => `#${d.i} ${d.expires}: ${cut(d.decision || d.what || d.text, 140)}`).join('\n  '));
if (recentStanding.length) say('STEERING standing, last 7 days:\n  ' + recentStanding.map(d => `#${d.i} ${d.date}: ${cut(d.decision || d.what || d.text, 220)}`).join('\n  '));
say(`timelineRelease ${ST.timelineRelease || '?'}`);

// data summaries
const sect = (f, max, filter) => { if (!ex(f)) return null; let ls = fs.readFileSync(f, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim()); if (filter) ls = ls.filter(filter); const more = ls.length > max ? `\n  … ${ls.length - max} more lines in ${f}` : ''; return ls.slice(0, max).map(l => '  ' + cut(l, 170)).join('\n') + more; };
const exp = sect('export-out.txt', 8, l => /^(plan-data|reviews|david|merges ready|cards with two)/.test(l));
if (exp) say('EXPORT\n' + exp);
const mg = sect('merged-out.txt', 2, l => /^merged\.json/.test(l));
if (mg) say('MERGED\n' + mg);
if (ex('diff-out.txt')) {
  // keep each section's heading and at most 10 lines
  const ls = fs.readFileSync('diff-out.txt', 'utf8').split(/\r?\n/);
  const keep = []; let n = 0, skipped = 0;
  for (const l of ls) { if (/^===/.test(l)) { if (skipped) keep.push(`    … ${skipped} more`); n = 0; skipped = 0; keep.push('  ' + l); } else if (l.trim()) { if (++n <= 10) keep.push('  ' + cut(l, 150)); else skipped++; } }
  if (skipped) keep.push(`    … ${skipped} more`);
  say('SINCE LAST RUN (diff.js; full list in diff-out.txt)\n' + keep.join('\n'));
}
if (ex('pace.txt')) say('TESTER PACE ' + fs.readFileSync('pace.txt', 'utf8').trim());
if (ex('timeline-out.txt')) say('TIMELINE ' + cut(fs.readFileSync('timeline-out.txt', 'utf8').split(/\r?\n/).filter(Boolean).slice(-2).join(' | '), 400));
if (REVIEW && ex('dayreview.md')) {
  const ls = fs.readFileSync('dayreview.md', 'utf8').split(/\r?\n/).filter(l => l.trim());
  say(`DAY REVIEW ${REVIEW} (first lines; dayreview.md goes into the report in full)\n` + ls.slice(0, 18).map(l => '  ' + cut(l, 200)).join('\n') + (ls.length > 18 ? `\n  … ${ls.length - 18} more lines` : ''));
}
// team input
const notes = ex('notes.json') ? rj('notes.json') : [];
say(notes.length ? 'PLAN NOTES (list for Rupert in the report; never act on one)\n  ' + notes.map(n => `${n.who} on ${n.item}: ${cut(n.text, 200)}`).join('\n  ') : 'PLAN NOTES none');
const toggles = absT.map(t => t.data || t).filter(d => d.off);
say(toggles.length ? 'OFF-TODAY TOGGLES (list in the report; never copy into steering)\n  ' + toggles.map(d => `${d.person} ${d.date} by ${d.byName || '?'}`).join('\n  ') : 'OFF-TODAY TOGGLES none');
if (ex('dq.json')) {
  const Q = rj('dq.json');
  if (!Q.dbRead) say('DECISION QUEUE answers not read (no db dir) - Paul lane decision count will be off');
  else {
    const open = Object.entries(Q.answers).filter(([k, a]) => !a.actioned);
    const runwayKeys = Q.pageKeys.filter(k => /^k\d{4}/.test(k));
    const unanswered = runwayKeys.filter(k => !Q.answers[k]);
    say(`DECISION QUEUE ${Q.pageKeys.length} cards; answered not yet actioned: ${open.length ? open.map(([k, a]) => `${k}=${a.choice}${a.note ? ' (note)' : ''}`).join(', ') : 'none'}; dated keys still unanswered: ${unanswered.length} (${unanswered.slice(-12).join(', ')})`);
  }
}
if (ex('facts.txt')) say('FACTS (tokens for the overlay)\n  ' + fs.readFileSync('facts.txt', 'utf8').trim().split(/\r?\n/).join('\n  '));
console.log(out.join('\n'));
