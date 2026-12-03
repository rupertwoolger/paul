// Release Runway - the work order held in Azure DevOps (card 25144; Rupert, 1 Dec 2026). DevOps holds the order in
// Microsoft.VSTS.Common.BacklogPriority (a double, lower first); the runway only maintains it, and the page lists each
// person's open tasks in that order. The runway's only write to Azure DevOps, and only this one field.
//
// Bands (wide, so one never runs into the next): value = tier x 1e9 + sub-bucket x 1e7 + Priority band x 1e6 + n x 1000.
//   tier 0  Rupert's instructions: the plan's P0 lane and "Called out" items, then live steering `topCards`, in that order
//   tier 1  Sprint: tagged `Sprint` (a whole tag, any case), at any stage, coded or not (Rupert, 1 Dec 2026: replaces the
//           customer-at-PR-stage bucket; there are no customer sub-buckets any more)
//   tier 2  committed to a release (numeric Coding Version); sub-bucket = the release's minor number (11.19 -> 19)
//   tier 3  Billing "Charge accepted", any stage
//   tier 4  has a Service Job number
//   tier 5  everything else ("Next Release After Tested OK" cards included)
//   Adding or removing the Sprint tag is a band change like any other: the card goes to the end of its new band.
//   Priority band 1-4 by Priority, 5 unset. Tier 0 has no sub-bucket or Priority: instruction i is (i + 1) x 1000.
// Tasks take their card's value plus an offset: Coding / Queries / Spec Review +5, Code Review +10, Test +20, Merge +30,
// release notes +40, anything else +50.
// Inside a band, first in first out. The seed numbers the open cards by card number. After that a run moves a card only
// when it is new, when it enters or leaves tier 0, or when its tier, sub-bucket or Priority changes: it is appended to the
// END of its band (last + 1000). A value that differs from the one the runway last wrote, with no rule change, was set by a
// person dragging the card: it is kept and never fought (its tasks follow it). A band is renumbered only when its room runs
// out. Blocked cards stay put; Done and Removed cards are ignored; tasks assigned to the bot (its inbox) are never written.
//
// State: release-runway-order-state.json in the state folder - { seededAt, cards: { id: { v, band } } }. Nothing is
// written until a seed has set seededAt (the marker).
// Usage (run in or for a runway run folder; reads its run.json, narrative.json and steering.json):
//   node release-runway-order.js --run <run folder> [--dry-run]           nightly maintenance (guarded by the marker)
//   node release-runway-order.js --run <run folder> --seed [--dry-run]    the one-off seed (sets the marker)
// Prints ORDER lines; writes order-values.json in the run folder (the page's order) and order-out.json (detail).
// Test: release-runway-order-test.js (ORDER ENGINE OK).
const fs = require('fs');
const path = require('path');

const FIELD = 'Microsoft.VSTS.Common.BacklogPriority';
const TIER = 1e9, SUB = 1e7, PRIO = 1e6, GAP = 1000;
const CARD_TYPES = ['Product Backlog Item', 'Bug'], CLOSED_CARD = ['Done', 'Removed'], CLOSED_TASK = ['Done', 'Removed', 'Closed'];

// ---------------------------------------------------------------- bands
// card: { id, ver, billing, tags: [], title, sj, prio }
const isSprint = c => (c.tags || []).some(x => String(x).trim().toLowerCase() === 'sprint');
function bandOf(c) {
  const p = [1, 2, 3, 4].includes(+c.prio) ? +c.prio : 5;
  const m = /^\s*(\d+)\.(\d+)\s*$/.exec(String(c.ver || ''));
  let t, s = 0;
  if (isSprint(c)) t = 1;
  else if (m) { t = 2; s = Math.min(99, +m[2]); }
  else if (String(c.billing || '').trim().toLowerCase() === 'charge accepted') t = 3;
  else if (/\d/.test(String(c.sj || ''))) t = 4;
  else t = 5;
  return { t, s, p, key: `${t}.${s}.${p}`, base: t * TIER + s * SUB + p * PRIO };
}
const INSTR = { key: '0', base: 0 };
const bandRange = key => { if (key === '0') return [0, PRIO]; const [t, s, p] = key.split('.').map(Number); const b = t * TIER + s * SUB + p * PRIO; return [b, b + PRIO]; };

function taskOffset(title) {
  const k = String(title || '').split(' - ')[0].trim();
  if (/^(Coding|Queries|Query|Spec Review)\b/i.test(k)) return 5;
  if (/^Code Review\b/i.test(k)) return 10;
  if (/^(Test|Retest|Re-test|Preliminary Test)/i.test(k)) return 20;
  if (/^M[ae]rge\b/i.test(k)) return 30;
  if (/release notes/i.test(k)) return 40;
  return 50;
}

// ---------------------------------------------------------------- seed and maintenance (pure)
// cards: [{ id, cur, ...card fields }]; instr: ordered card ids (tier 0) -> Map id -> { v, band }
function seedValues(cards, instr) {
  const out = new Map(), pos = new Map();
  (instr || []).forEach(id => { if (!pos.has(+id)) pos.set(+id, pos.size); });
  const groups = new Map();
  for (const c of cards) {
    if (pos.has(+c.id)) { out.set(+c.id, { v: (pos.get(+c.id) + 1) * GAP, band: '0' }); continue; }
    const b = bandOf(c);
    if (!groups.has(b.key)) groups.set(b.key, { b, ids: [] });
    groups.get(b.key).ids.push(+c.id);
  }
  for (const { b, ids } of groups.values()) {
    ids.sort((x, y) => x - y);
    const step = Math.min(GAP, PRIO / (ids.length + 1));
    ids.forEach((id, k) => out.set(id, { v: b.base + step * (k + 1), band: b.key }));
  }
  return out;
}

// cards: [{ id, cur (DevOps value or null), ...fields }]; state: { cards: { id: { v, band } } }; instr: ordered ids
// -> { values: Map id -> { v, band, why }, appended, dragged, renumbered: [band keys] }
function maintainValues(cards, state, instr) {
  const st = (state && state.cards) || {};
  const pos = new Map(); (instr || []).forEach(id => { if (!pos.has(+id)) pos.set(+id, pos.size); });
  const values = new Map(), append = [], dragged = [], renumbered = [];
  for (const c of cards) {
    const id = +c.id, s = st[id], cur = c.cur == null ? null : +c.cur;
    if (pos.has(id)) { values.set(id, { v: (pos.get(id) + 1) * GAP, band: '0', why: 'instruction' }); continue; }
    const b = bandOf(c);
    if (!s || s.band === '0' || s.band !== b.key || cur == null) { append.push({ id, b, why: !s ? 'new' : s.band === '0' ? 'instruction lapsed' : cur == null ? 'value cleared' : 'band changed' }); continue; }
    if (cur !== s.v) dragged.push(id);
    values.set(id, { v: cur, band: b.key, why: cur !== s.v ? 'dragged (kept)' : 'unchanged' });
  }
  append.sort((x, y) => x.id - y.id);
  for (const a of append) {
    const [lo, hi] = [a.b.base, a.b.base + PRIO];
    const inBand = () => [...values.entries()].filter(([, x]) => x.v >= lo && x.v < hi);
    let last = inBand().reduce((m, [, x]) => Math.max(m, x.v), lo);
    if (last + GAP >= hi) {
      // the band's room has run out: renumber this band only
      const members = inBand().sort((x, y) => x[1].v - y[1].v || x[0] - y[0]);
      const step = Math.min(GAP, PRIO / (members.length + 2));
      members.forEach(([id, x], k) => values.set(id, Object.assign({}, x, { v: lo + step * (k + 1), why: x.why === 'unchanged' ? 'band renumbered' : x.why })));
      last = lo + step * members.length;
      if (!renumbered.includes(a.b.key)) renumbered.push(a.b.key);
      values.set(a.id, { v: last + step, band: a.b.key, why: a.why });
      continue;
    }
    values.set(a.id, { v: last + GAP, band: a.b.key, why: a.why });
  }
  return { values, appended: append.map(a => a.id), dragged, renumbered };
}

// tasks: [{ id, card, title, who, cur }] -> [{ id, card, from, to }] for the tasks whose card has a value
function taskValues(tasks, cardValues, exclude) {
  const out = [];
  for (const t of tasks) {
    if ((exclude || []).includes(t.who)) continue;
    const c = cardValues.get(+t.card);
    if (!c) continue;
    out.push({ id: t.id, card: +t.card, who: t.who, from: t.cur == null ? null : +t.cur, to: c.v + taskOffset(t.title) });
  }
  return out;
}

// tier 0 from the plan: the P0 lane and every "Called out" item (cards named in the text, in order; an item's `only`
// list), then the live steering decisions' topCards in file order
function instructionsOf(narrative, steering, planDate) {
  const ids = [];
  const add = a => { for (const x of a) { const n = +x; if (n && !ids.includes(n)) ids.push(n); } };
  const wiOf = s => [...String(s || '').matchAll(/class=['"]id wi['"]>(\d+)</g)].map(m => +m[1]);
  const plain = s => String(s || '').replace(/<[^>]+>/g, '').trim();
  for (const L of (narrative && narrative.lanes) || []) for (const it of L.items || []) {
    if (L.rank !== 'P0' && !/^Called out/i.test(plain(it.what))) continue;
    add(wiOf(it.what)); add(it.only || []); add((it.queueAppend || []).flatMap(wiOf));
  }
  const LIVE = ['active', 'day-specific', 'dated-deferral', 'standing-until-done'];
  for (const d of (steering && steering.decisions) || []) {
    if (!d || !LIVE.includes(d.status) || (d.expires && planDate && d.expires < planDate)) continue;
    add(d.topCards || []);
  }
  return ids;
}

module.exports = { bandOf, taskOffset, seedValues, maintainValues, taskValues, instructionsOf, bandRange, TIER, SUB, PRIO, GAP };
if (require.main !== module) return;

// ---------------------------------------------------------------- CLI
const args = process.argv.slice(2);
const at = args.indexOf('--run'), RUN = at >= 0 ? args[at + 1] : null;
const SEED = args.includes('--seed'), DRY = args.includes('--dry-run') || args.includes('-WhatIf');
if (!RUN || !fs.existsSync(path.join(RUN, 'run.json'))) { console.log('ORDER ERROR: --run must be a runway run folder'); process.exit(3); }
const STATE_DIR = fs.existsSync(path.join(__dirname, 'release-runway-config.js')) ? __dirname : path.join(require('os').homedir(), '.claude', 'ncompass-backlog');
const CFG = require(path.join(STATE_DIR, 'release-runway-config.js')).order || {};
const STATE_FILE = path.join(STATE_DIR, 'release-runway-order-state.json');
const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch (e) { return null; } };
const state = readJ(STATE_FILE) || { cards: {} };
const R = readJ(path.join(RUN, 'run.json'));
const say = s => { console.log(s); return s; };
const writeOut = (f, o) => { try { fs.writeFileSync(path.join(RUN, f), JSON.stringify(o, null, 1)); } catch (e) { } };

if (!SEED && !state.seededAt) {
  writeOut('order-values.json', { seeded: false });
  say('ORDER waiting for the seed (card 25144): no seed marker, nothing written'); process.exit(0);
}
if (CFG.write === false && !DRY) { writeOut('order-values.json', { seeded: !!state.seededAt }); say('ORDER off (release-runway-config.js order.write is false): nothing written'); process.exit(0); }
const pat = process.env.DEVOPS_LINK_PAT;
if (!pat) { say('ORDER skipped: DEVOPS_LINK_PAT is not set'); process.exit(0); }
const H = { Authorization: 'Basic ' + Buffer.from(':' + pat).toString('base64') };
const WIT = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit';
const json = async (url, opt = {}) => {
  const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({}, H, opt.headers || { 'Content-Type': 'application/json' }) }));
  const text = await r.text(); let body = null; try { body = JSON.parse(text); } catch (e) { body = text; }
  return { ok: r.ok, status: r.status, body };
};
const batch = async (ids, fields) => {
  const out = [];
  for (let i = 0; i < ids.length; i += 200) {
    const b = await json(`${WIT}/workitemsbatch?api-version=7.0`, { method: 'POST', body: JSON.stringify({ ids: ids.slice(i, i + 200), fields, errorPolicy: 'omit' }) });
    if (!b.ok) throw new Error('reading work items failed (HTTP ' + b.status + ')');
    for (const v of b.body.value) if (v && v.fields) out.push(v.fields);
  }
  return out;
};
const nameOf = w => w && typeof w === 'object' ? w.displayName : String(w || '').replace(/\s*<.*$/, '');

(async () => {
  // open tasks and their cards, live
  const q = `SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = 'NCompass Advanced Retail' AND [System.WorkItemType] = 'Task' AND [System.State] NOT IN ('${CLOSED_TASK.join("','")}')`;
  const w = await json(`${WIT}/wiql?api-version=7.0`, { method: 'POST', body: JSON.stringify({ query: q }) });
  if (!w.ok) { say(`ORDER skipped: the task query failed (HTTP ${w.status})`); return; }
  const tf = await batch(w.body.workItems.map(x => x.id), ['System.Id', 'System.Rev', 'System.Parent', 'System.Title', 'System.State', 'System.AssignedTo', FIELD]);
  const tasks = tf.map(f => ({ id: f['System.Id'], rev: f['System.Rev'], card: f['System.Parent'] || null, title: f['System.Title'], who: nameOf(f['System.AssignedTo']), cur: f[FIELD] == null ? null : +f[FIELD] }));
  const narrative = readJ(path.join(RUN, 'narrative.json')), steering = readJ(path.join(RUN, 'steering.json'));
  const instr = instructionsOf(narrative, steering, R.plan);
  const cardIds = [...new Set(tasks.map(t => +t.card).filter(Boolean).concat(instr))];
  const cf = await batch(cardIds, ['System.Id', 'System.Rev', 'System.WorkItemType', 'System.State', 'System.Title', 'System.Tags', 'Custom.CodingVersion', 'Custom.Billing', 'Custom.ServiceJob', 'Microsoft.VSTS.Common.Priority', FIELD]);
  const cards = cf.filter(f => CARD_TYPES.includes(f['System.WorkItemType']) && !CLOSED_CARD.includes(f['System.State'])).map(f => ({
    id: f['System.Id'], rev: f['System.Rev'], cur: f[FIELD] == null ? null : +f[FIELD], title: f['System.Title'], tags: String(f['System.Tags'] || '').split(';'),
    ver: f['Custom.CodingVersion'], billing: f['Custom.Billing'], sj: f['Custom.ServiceJob'], prio: f['Microsoft.VSTS.Common.Priority'] }));
  const inScope = new Set(cards.map(c => c.id));
  const tier0 = instr.filter(id => inScope.has(id));

  let values, M = { appended: [], dragged: [], renumbered: [] };
  if (SEED) values = seedValues(cards, tier0);
  else { M = maintainValues(cards, state, tier0); values = M.values; }
  const cardWrites = cards.filter(c => values.get(c.id).v !== c.cur).map(c => ({ id: c.id, rev: c.rev, from: c.cur, to: values.get(c.id).v }));
  const tv = taskValues(tasks.filter(t => inScope.has(+t.card)), values, CFG.exclude || ['Copilot Coding']);
  const revOf = new Map(tasks.map(t => [t.id, t.rev]));
  const taskWrites = tv.filter(t => t.from !== t.to).map(t => Object.assign({ rev: revOf.get(t.id) }, t));

  const bands = {};
  for (const [, x] of values) bands[x.band] = (bands[x.band] || 0) + 1;
  const tierCount = {}; for (const k of Object.keys(bands)) { const t = k.split('.')[0]; tierCount[t] = (tierCount[t] || 0) + bands[k]; }
  const label = SEED ? 'ORDER SEED (card 25144)' : 'ORDER';
  const detail = { at: new Date().toISOString(), seed: SEED, dryRun: DRY, instructions: tier0, tiers: tierCount, bands, appended: M.appended, dragged: M.dragged, renumbered: M.renumbered,
    cardWrites, taskWrites: taskWrites.map(({ rev, ...x }) => x) };
  if (DRY) {
    writeOut('order-out.json', detail);
    // what the page would show after these writes (copy to order-values.json to preview a build)
    const prev = { seeded: true, preview: true, cards: {}, tasks: {} };
    for (const c of cards) prev.cards[c.id] = values.get(c.id).v;
    for (const t of tv) prev.tasks[t.id] = { v: t.to, card: t.card, who: t.who };
    writeOut('order-values.preview.json', prev);
    say(`${label} DRY RUN: cards ${cards.length} (would write ${cardWrites.length}), tasks ${tv.length} (would write ${taskWrites.length}); tier 0 instructions ${tier0.length}: ${tier0.join(',') || '-'}`);
    say(`  per tier: ${Object.keys(tierCount).sort().map(t => `${t}: ${tierCount[t]}`).join(', ')}`);
    say(`  per band (tier.sub.priority): ${Object.keys(bands).sort((a, b) => bandRange(a)[0] - bandRange(b)[0]).map(k => `${k} ${bands[k]}`).join(', ')}`);
    if (!SEED) say(`  appended ${M.appended.length}, dragged and kept ${M.dragged.length}${M.dragged.length ? ' (' + M.dragged.join(',') + ')' : ''}, bands renumbered ${M.renumbered.join(',') || '-'}`);
    return;
  }
  // write: cards first, then tasks; a JSON patch with a test /rev guard, retried once on a revision conflict
  const patch = (id, rev, to) => json(`${WIT}/workitems/${id}?api-version=7.0`, { method: 'PATCH', headers: { 'Content-Type': 'application/json-patch+json' },
    body: JSON.stringify([{ op: 'test', path: '/rev', value: rev }, { op: 'add', path: `/fields/${FIELD}`, value: to }]) });
  const conflict = r => r.status === 409 || r.status === 412 || (r.status === 400 && /rev|TF26071|TF401289|test operation/i.test(JSON.stringify(r.body)));
  const failed = new Set();
  const run = async list => {
    let i = 0, ok = 0;
    const worker = async () => {
      while (i < list.length) {
        const x = list[i++];
        let r = await patch(x.id, x.rev, x.to);
        if (!r.ok && conflict(r)) {
          const g = await json(`${WIT}/workitems/${x.id}?fields=System.Rev,${FIELD}&api-version=7.0`);
          if (g.ok && +g.body.fields[FIELD] === x.to) { ok++; continue; }
          if (g.ok) r = await patch(x.id, g.body.fields['System.Rev'], x.to);
        }
        if (r.ok) ok++; else failed.add(x.id);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    return ok;
  };
  const cw = await run(cardWrites), tw = await run(taskWrites);
  // the state: what the runway last wrote (or kept) per card; a failed card keeps its old entry, so the next run retries it
  const next = { seededAt: state.seededAt || null, lastRun: new Date().toISOString(), cards: {} };
  for (const c of cards) {
    if (failed.has(c.id)) { if (state.cards && state.cards[c.id]) next.cards[c.id] = state.cards[c.id]; continue; }
    const x = values.get(c.id); next.cards[c.id] = { v: x.v, band: x.band };
  }
  if (SEED) next.seededAt = failed.size ? null : new Date().toISOString();
  if (SEED && failed.size && state.seededAt) next.seededAt = state.seededAt;
  fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 1));
  const vals = { seeded: !!next.seededAt, cards: {}, tasks: {} };
  for (const c of cards) vals.cards[c.id] = failed.has(c.id) ? c.cur : values.get(c.id).v;
  for (const t of tv) vals.tasks[t.id] = { v: failed.has(t.id) ? t.from : t.to, card: t.card, who: t.who };
  writeOut('order-values.json', vals);
  writeOut('order-out.json', Object.assign(detail, { failed: [...failed] }));
  say(`${label}: cards written ${cw} unchanged ${cards.length - cardWrites.length}${SEED ? '' : ` appended ${M.appended.length} dragged-kept ${M.dragged.length} renumbered ${M.renumbered.join(',') || '-'}`}; tasks written ${tw} unchanged ${tv.length - taskWrites.length}; failed ${failed.size ? [...failed].join(',') : '-'}`);
  if (SEED) say(next.seededAt ? 'ORDER SEED marker set: nightly maintenance is on' : 'ORDER SEED incomplete: run the seed again (marker not set)');
})().catch(e => { say('ORDER failed: ' + String(e && e.message || e).slice(0, 200)); });
