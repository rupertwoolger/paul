#!/usr/bin/env node
// Release Runway narrative overlay (2 Nov 2026). Replaces reading and rewriting make-narrative.js (43-55k) every run:
// the model reads a compact skeleton of yesterday's narrative and writes a small overlay JSON; this merges it.
//
//   node narrative-overlay.js --skeleton <narrative[.tpl].json>          compact outline for the model to read
//   node narrative-overlay.js --facts <runDir> [--plan YYYY-MM-DD]       today's data-driven values ({{tokens}})
//   node narrative-overlay.js <base> <overlay.json> <out.json> [--facts <runDir>] [--template <out.tpl.json>]
//                                                                       apply; prints a short digest
//   node narrative-overlay.js --diff <base.json> <new.json> <overlay-out.json>   derive the minimal overlay
//
// Base is yesterday's TEMPLATE (release-runway-narrative-<date>.tpl.json) when one exists: it keeps {{tokens}} and
// {"$train"} macros, so counts, the schema versions and the forward-merge items refresh from today's data. With
// --facts the output is expanded (what build.js reads) and --template saves the unexpanded copy for tomorrow.
//
// Overlay: { planDate, set: {key: value|null}, lanes: {rank: {field: value|null} | null}, laneOrder: [ranks],
//            drop: [itemId], patch: {itemId: {field: value|null}}, add: [{lane, after, item}], order: {rank: [ids]} }
// In `set` and `patch`, an array may be given as {"$pick": [1, 3, <new>, 4]} (1-based indices into the old array
// mixed with new elements) and an object as {"$merge": {k: v|null}}. Everything else replaces whole; null deletes.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const fail = (msg, code = 2) => { console.error('OVERLAY REFUSED: ' + msg); process.exit(code); };
const canon = x => Array.isArray(x) ? x.map(canon) : isObj(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canon(x[k])])) : x;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const STATE = path.join(require('os').homedir(), '.claude', 'ncompass-backlog');

/* ------------------------------------------------------------------ apply */
function editValue(old, spec, where) {
  if (isObj(spec) && Object.keys(spec).length === 1 && '$pick' in spec) {
    if (!Array.isArray(old)) fail(`${where}: $pick needs an existing array`);
    return spec.$pick.map(x => {
      if (typeof x === 'number') { if (!(x >= 1 && x <= old.length)) fail(`${where}: $pick index ${x} is outside 1..${old.length}`); return clone(old[x - 1]); }
      return clone(x);
    });
  }
  if (isObj(spec) && Object.keys(spec).length === 1 && '$merge' in spec) {
    if (old !== undefined && !isObj(old)) fail(`${where}: $merge needs an existing object`);
    const o = clone(old || {});
    for (const [k, v] of Object.entries(spec.$merge)) { if (v === null) delete o[k]; else o[k] = clone(v); }
    return o;
  }
  return clone(spec);
}
function applyFields(target, fields, where) {
  for (const [k, v] of Object.entries(fields || {})) {
    if (v === null) delete target[k]; else target[k] = editValue(target[k], v, `${where}.${k}`);
  }
}
const laneKey = L => String(L.rank);
function indexItems(N, where) {
  const at = new Map();
  for (const L of N.lanes || []) for (const it of L.items || []) {
    if (!it.id) fail(`${where}: an item in lane ${laneKey(L)} has no id`);
    if (at.has(it.id)) fail(`${where}: duplicate item id ${it.id}`);
    at.set(it.id, L);
  }
  return at;
}

function apply(base, ov) {
  if (!ov || !/^\d{4}-\d{2}-\d{2}$/.test(ov.planDate || '')) fail('overlay.planDate (YYYY-MM-DD) is required');
  const known = new Set(['planDate', 'set', 'lanes', 'laneOrder', 'drop', 'patch', 'add', 'order', '_note', '_why']);
  for (const k of Object.keys(ov)) if (!known.has(k)) fail(`unknown overlay key "${k}"`);
  const N = clone(base);
  N.planDate = ov.planDate;
  const st = { kept: {}, patched: {}, dropped: {}, added: {}, movedIn: {} };
  const bump = (m, r) => { m[r] = (m[r] || 0) + 1; };

  for (const [k, v] of Object.entries(ov.set || {})) {
    if (k === 'lanes' || k === 'planDate') fail(`set.${k} is not allowed (use lanes/drop/patch/add/order)`);
    if (v === null) delete N[k]; else N[k] = editValue(N[k], v, 'set.' + k);
  }

  // lanes: field patches, new lanes, dropped lanes
  const ranks = new Set();
  for (const L of N.lanes) { if (ranks.has(laneKey(L))) fail(`duplicate lane rank ${laneKey(L)}`); ranks.add(laneKey(L)); }
  for (const [r, f] of Object.entries(ov.lanes || {})) {
    const L = N.lanes.find(x => laneKey(x) === r);
    if (f === null) { if (!L) fail(`lanes.${r}: no such lane to drop`); N.lanes = N.lanes.filter(x => x !== L); continue; }
    if ('items' in f) fail(`lanes.${r}.items: add items with "add", never through lanes`);
    if (L) applyFields(L, f, 'lanes.' + r);
    else { if (!f.title) fail(`lanes.${r}: a new lane needs a title`); const nl = { rank: r }; applyFields(nl, f, 'lanes.' + r); nl.items = []; N.lanes.push(nl); }
  }
  if (ov.laneOrder) {
    const cur = new Map(N.lanes.map(L => [laneKey(L), L]));
    if (ov.laneOrder.length !== cur.size || ov.laneOrder.some(r => !cur.has(r))) fail(`laneOrder must list every lane once: ${[...cur.keys()].join(', ')}`);
    N.lanes = ov.laneOrder.map(r => cur.get(r));
  }
  let at = indexItems(N, 'base');
  const touched = new Set();

  for (const id of ov.drop || []) {
    const L = at.get(id); if (!L) fail(`drop: no item ${id}`);
    L.items = L.items.filter(x => x.id !== id); at.delete(id); bump(st.dropped, laneKey(L));
  }
  for (const [id, f] of Object.entries(ov.patch || {})) {
    const L = at.get(id); if (!L) fail(`patch: no item ${id}${(ov.drop || []).includes(id) ? ' (it is also dropped)' : ''}`);
    if ('id' in f) fail(`patch.${id}: an id never changes - drop it and add the new one`);
    applyFields(L.items.find(x => x.id === id), f, 'patch.' + id); touched.add(id); bump(st.patched, laneKey(L));
  }
  for (const a of ov.add || []) {
    const it = a.item; if (!it || !it.id) fail('add: every entry needs item.id');
    if (at.has(it.id)) fail(`add: id ${it.id} is already in use (keep the old one, or mint a fresh id)`);
    const L = N.lanes.find(x => laneKey(x) === String(a.lane)); if (!L) fail(`add ${it.id}: no lane ${a.lane}`);
    let pos = L.items.length;
    if (a.after === '^') pos = 0;
    else if (a.after) { const i = L.items.findIndex(x => x.id === a.after); if (i < 0) fail(`add ${it.id}: "after" ${a.after} is not in lane ${a.lane}`); pos = i + 1; }
    L.items.splice(pos, 0, clone(it)); at.set(it.id, L); touched.add(it.id); bump(st.added, laneKey(L));
  }
  if (ov.order) {
    const claimed = new Map();
    for (const [r, ids] of Object.entries(ov.order)) {
      if (!N.lanes.some(x => laneKey(x) === r)) fail(`order: no lane ${r}`);
      for (const id of ids) { if (!at.has(id)) fail(`order.${r}: no item ${id}`); if (claimed.has(id)) fail(`order: ${id} listed twice`); claimed.set(id, r); }
    }
    const byId = new Map(); for (const L of N.lanes) for (const it of L.items) byId.set(it.id, it);
    for (const L of N.lanes) {
      const r = laneKey(L), list = ov.order[r];
      if (!list) { L.items = L.items.filter(it => !claimed.has(it.id) || claimed.get(it.id) === r); continue; }
      const missing = L.items.filter(it => !claimed.has(it.id)).map(it => it.id);
      if (missing.length) fail(`order.${r} omits ${missing.join(', ')} (list every item the lane keeps)`);
      for (const id of list) if (at.get(id) !== L) bump(st.movedIn, r);
      L.items = list.map(id => byId.get(id));
    }
    at = indexItems(N, 'result');
  }
  for (const L of N.lanes) st.kept[laneKey(L)] = L.items.filter(it => !touched.has(it.id)).length;
  return { N, st };
}

/* ------------------------------------------------------------------ checks build.js would refuse anyway */
function check(N) {
  const errs = [], warns = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(N.planDate || '')) errs.push('planDate missing or not YYYY-MM-DD');
  indexItems(N, 'result');
  const keys = (N.people || []).map(p => p.key);
  const noNote = keys.filter(k => !(N.notes || {})[k]);
  if (noNote.length) errs.push('no running-order note for ' + noNote.join(', ') + ' (write one line for every name each day)');
  const intro = (h, words, where) => {
    if (/class=['"]id\b/.test(String(h || ''))) errs.push(`${where}: an intro names a card or PR (move it into subList, points or rowNotes)`);
    const n = plain(h) ? plain(h).split(' ').length : 0;
    if (n > words && !/\{\{/.test(String(h))) errs.push(`${where}: ${n} words (at most ${words})`);
  };
  for (const L of N.lanes || []) {
    intro(L.title, 18, `lane ${laneKey(L)} title`); intro(L.sub, 25, `lane ${laneKey(L)} sub`);
    for (const it of L.items || []) if (it.queueFrom || it.queueAppend) { intro(it.what, 25, it.id + '.what'); intro(it.why, 25, it.id + '.why'); }
  }
  for (const [k, v] of Object.entries(N.notes || {})) intro(v, 25, 'note ' + k);
  const noNeeds = []; for (const L of N.lanes || []) for (const it of L.items || []) if (!it.$train && !(it.needs || []).length && !/train/.test(it.id)) noNeeds.push(it.id);
  if (noNeeds.length) warns.push(`${noNeeds.length} item(s) with no needs claim: ${noNeeds.slice(0, 4).join(', ')}${noNeeds.length > 4 ? ', ...' : ''}`);
  return { errs, warns };
}

/* ------------------------------------------------------------------ facts ({{tokens}}) and the $train macro */
function computeFacts(dir, planDate, narrativePace) {
  const R = f => readJson(path.join(dir, f));
  const D = R('plan-data.json');
  const CARDS = R('cards-by-version.json').items, TASKS = R('open-tasks.json').items;
  const cfg = fs.existsSync(path.join(dir, 'release-runway-config.js')) ? path.join(dir, 'release-runway-config.js') : path.join(STATE, 'release-runway-config.js');
  const RR = require(cfg), PH = RR.placeholder;
  const stF = [path.join(dir, 'steering.json'), path.join(STATE, 'release-runway-steering.json')].find(f => fs.existsSync(f));
  const ST = stF ? readJson(stF) : {};
  const held = new Set();
  for (const d of ST.decisions || []) if (Array.isArray(d.heldCards) && (!d.expires || !planDate || d.expires >= planDate)) for (const x of d.heldCards) held.add(Number(x));
  // DO NOT START cards (19 Nov 2026) are held from the card itself: no tester-pace or merge figure counts them
  const dns = new Set(CARDS.filter(c => RR.isDoNotStart && RR.isDoNotStart(c)).map(c => Number(c.id)));
  for (const x of dns) held.add(x);
  const live = l => (l || []).filter(x => !dns.has(Number(x.card)));
  const pace = narrativePace || ((ST.timelineDefaults || {}).capacity || {}).testerPace || 397;
  const F = {};
  const open = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
  const ver = c => c.fields['Custom.CodingVersion'];
  for (const v of RR.versions) F['open.' + v] = open.filter(c => ver(c) === v).length;
  F['open.next'] = open.filter(c => ver(c) === PH).length;
  F['open.all'] = open.length;
  F['tasks.open'] = TASKS.length;
  F['prs'] = D.prCount; F['prs.conflicts'] = (D.prs || []).filter(p => p.merge === 'conflicts').length;
  const hours = m => Math.round(m / 60);
  const days = m => { const d = Math.round(m / pace * 2) / 2; return d % 1 ? Math.floor(d) + '½' : String(d); };
  const sum = (l, k) => l.reduce((s, r) => s + (+r[k] || 0), 0);
  for (const [w, l0] of Object.entries(D.reviews || {})) { const l = live(l0); F['reviews.' + w] = l.length; F[`reviews.${w}.h`] = hours(sum(l, 'cr')); F[`reviews.${w}.conflicts`] = l.filter(r => r.pr && r.pr.merge === 'conflicts').length; }
  for (const [w, l] of Object.entries(D.merges || {})) F['merges.' + w] = live(l).length;
  for (const [w, l] of Object.entries(D.mergesWaiting || {})) {
    const keep = l.filter(x => !held.has(Number(x.card)));
    F['mergesWaiting.' + w] = keep.length;
    for (const v of RR.versions.concat([PH])) F[`mergesWaiting.${w}.${v === PH ? 'next' : v}`] = keep.filter(x => x.ver === v).length;
  }
  const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
  const openIds = new Set(open.map(c => c.id));
  const mt = TASKS.filter(t => MERGE_RE.test(t.fields['System.Title']) && openIds.has(t.fields['System.Parent']));
  F['merge.open'] = mt.length; F['merge.ready'] = live(Object.values(D.merges || {}).flat()).length;
  for (const t of mt) { const k = 'merge.by.' + (t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName.split(' ')[0] : 'nobody'); F[k] = (F[k] || 0) + 1; }
  const ready = (D.davidTests || []).filter(t => !t.blocked && !held.has(Number(t.card)));
  const rel = ready.filter(t => t.ver !== PH);
  F['tester.n'] = ready.length; F['tester.h'] = hours(sum(ready, 'mins')); F['tester.days'] = days(sum(ready, 'mins'));
  F['tester.relH'] = hours(sum(rel, 'mins')); F['tester.relDays'] = days(sum(rel, 'mins'));
  F['tester.relDaysText'] = F['tester.relDays'] + (F['tester.relDays'] === '1' ? ' day' : ' days');
  F['pace'] = pace;
  const TL = fs.existsSync(path.join(dir, 'timeline.json')) ? R('timeline.json') : null;
  const tlRel = TL ? TL.release : RR.versions[1];
  F['tl.release'] = tlRel;
  const tlDay = sc => { if (!TL || TL.empty || !TL.scenarios[sc].last) return ''; const d = TL.days[TL.scenarios[sc].last.day]; return `${d.wd} ${d.dom} ${d.mon}`; };
  F['tl.realistic'] = tlDay('realistic'); F['tl.best'] = tlDay('best');
  const relIds = new Set(open.filter(c => ver(c) === tlRel).map(c => c.id));
  F['docs.open'] = TASKS.filter(x => /^(Documentation|Update KB|Update Procedure Guides)/.test(x.fields['System.Title']) && relIds.has(x.fields['System.Parent']) && x.fields['System.AssignedTo']).length;
  const phIds = new Set(open.filter(c => ver(c) === PH).map(c => String(c.id)));
  const phPrs = (D.prs || []).filter(p => String(p.wi || '').split(',').some(w => phIds.has(w.trim())));
  for (const d of RR.digits) F['next.prs.' + d] = phPrs.filter(p => p.tgt === 'releases/' + d).length;
  F['schemaBranch'] = RR.schemaBranch; F['versions.arrow'] = RR.versions.join(' → ');
  F['versions.range'] = RR.versions[0] + '–' + RR.versions[RR.versions.length - 1];
  // git: the release train and the schema version per branch (needs a recent `git -C C:\Work\nc-agent fetch origin`)
  const GIT0 = (process.env.LOCALAPPDATA || '') + '\\Programs\\Git\\cmd\\git.exe';
  const GIT = fs.existsSync(GIT0) ? GIT0 : 'git', REPO = 'C:\\Work\\nc-agent';
  const git = a => { try { return execFileSync(GIT, ['-C', REPO, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim(); } catch (e) { return String(e.stdout || '').trim(); } };
  const train = [];
  for (let i = 1; i < RR.digits.length; i++) {
    const from = RR.digits[i - 1], to = RR.digits[i];
    const n = +git(['rev-list', '--count', `origin/releases/${to}..origin/releases/${from}`]) || 0;
    const files = n ? git(['merge-tree', '--write-tree', '--name-only', `origin/releases/${to}`, `origin/releases/${from}`]).split('\n').slice(1).map(s => s.trim()).filter(s => s && !/^(Auto-merging|CONFLICT)/.test(s)) : [];
    const dv = to.slice(0, 2) + '.' + to.slice(2);
    train.push({ from, to, n, files, live: (F['open.' + dv] || 0) > 0, dv, fromV: from.slice(0, 2) + '.' + from.slice(2) });
    F['train.' + to] = n; F[`train.${to}.conflicts`] = files.length;
  }
  for (const d of RR.digits) { const m = /lngDatabaseSchemaVersion As Short = (\d+)/.exec(git(['show', `origin/releases/${d}:Libraries/NCompassLib/modGlobal.vb`])); F['schema.' + d] = m ? m[1] : '?'; }
  Object.defineProperty(F, '$train', { value: train, enumerable: false });
  return F;
}

function trainItems(m, train, claimedTo) {
  const sel = String(m.$train);
  const pick = train.filter(s => s.n && (sel.startsWith('to:') ? s.to === sel.slice(3)
    : !claimedTo.has(s.to) && (sel === 'live' ? s.live : sel === 'later' ? !s.live : fail(`$train "${sel}" must be to:NNNN, live or later`))));
  const fileList = fs2 => fs2.map(f => `<span class='id'>${f.split('/').pop()}</span>`).join(', ');
  return pick.map(s => {
    const [who, when] = (m.who || {})[s.to] || m.defaultWho || ['Neil', 'when convenient'];
    const why = (m.why || {})[s.to] || (sel.startsWith('to:') ? `Every ${s.fromV} merge must reach ${s.to} before a later pull request is completed. Keep ${s.from}'s schema steps and setting numbers.`
      : s.live ? 'Every release branch must contain the one before it. Keep every schema step and setting number as the older branch has it.'
        : `No open card carries ${s.dv}, so nothing waits on this.`);
    const conf = s.files.length ? `${s.files.length} conflict${s.files.length === 1 ? '' : 's'}: ${fileList(s.files)}` : 'no conflicts';
    return {
      id: `p0-${who.toLowerCase()}-train-${s.from}-${s.to}-${m.suffix || 'tr'}`, who, when, whenCls: 'soft', mins: 'merge-up',
      what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${conf}).`, why
    };
  });
}

const TOKEN = /\{\{([A-Za-z0-9_.+\-]+)\}\}/g;
function expand(T, F) {
  const N = clone(T), missing = new Set();
  const claimed = new Set();
  for (const L of N.lanes || []) for (const it of L.items || []) if (it.$train && String(it.$train).startsWith('to:')) claimed.add(String(it.$train).slice(3));
  for (const L of N.lanes || []) L.items = (L.items || []).flatMap(it => it.$train ? trainItems(it, F.$train || [], claimed) : [it]);
  const fmt = v => typeof v === 'number' ? v.toLocaleString('en-GB') : String(v);
  const sub = s => s.replace(TOKEN, (m, name) => {
    const parts = name.split('+');
    if (parts.length > 1) { const vals = parts.map(p => F[p]); if (vals.some(v => typeof v !== 'number')) { missing.add(name); return m; } return fmt(vals.reduce((a, b) => a + b, 0)); }
    if (!(name in F)) { missing.add(name); return m; }
    return fmt(F[name]);
  });
  const walk = x => typeof x === 'string' ? sub(x) : Array.isArray(x) ? x.map(walk) : isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) : x;
  return { N: walk(N), missing: [...missing] };
}
const hasTokens = N => /\{\{[A-Za-z0-9_.+\-]+\}\}/.test(JSON.stringify(N)) ||(N.lanes || []).some(L => (L.items || []).some(it => it.$train));

/* ------------------------------------------------------------------ diff */
function minimalValue(oldV, newV) {
  let best = newV, bestLen = JSON.stringify(newV).length;
  if (Array.isArray(oldV) && Array.isArray(newV)) {
    const used = new Set();
    const pick = newV.map(e => { const i = oldV.findIndex((o, j) => !used.has(j) && same(o, e)); if (i >= 0) { used.add(i); return i + 1; } return e; });
    if (pick.some(x => typeof x === 'number') && newV.every(e => typeof e !== 'number')) {
      const cand = { $pick: pick }, len = JSON.stringify(cand).length; if (len < bestLen) { best = cand; bestLen = len; }
    }
  }
  if (isObj(oldV) && isObj(newV)) {
    const m = {};
    for (const k of Object.keys(newV)) if (!same(oldV[k], newV[k])) m[k] = newV[k];
    for (const k of Object.keys(oldV)) if (!(k in newV)) m[k] = null;
    const cand = { $merge: m }, len = JSON.stringify(cand).length; if (len < bestLen) { best = cand; bestLen = len; }
  }
  return best;
}
function fieldDiff(a, b, skip = []) {
  const f = {};
  for (const k of Object.keys(b)) if (!skip.includes(k) && !same(a[k], b[k])) f[k] = a[k] === undefined ? b[k] : minimalValue(a[k], b[k]);
  for (const k of Object.keys(a)) if (!skip.includes(k) && !(k in b)) f[k] = null;
  return f;
}
function diff(A, B) {
  const ov = { planDate: B.planDate };
  const set = fieldDiff(A, B, ['lanes', 'planDate']);
  if (Object.keys(set).length) ov.set = set;
  const aL = new Map(A.lanes.map(L => [laneKey(L), L])), bL = new Map(B.lanes.map(L => [laneKey(L), L]));
  const lanes = {};
  for (const [r, L] of bL) { const f = fieldDiff(aL.get(r) || {}, L, ['items', 'rank']); if (!aL.has(r)) lanes[r] = f; else if (Object.keys(f).length) lanes[r] = f; }
  for (const r of aL.keys()) if (!bL.has(r)) lanes[r] = null;
  if (Object.keys(lanes).length) ov.lanes = lanes;
  const bRanks = [...bL.keys()], afterLanes = [...aL.keys()].filter(r => bL.has(r)).concat(bRanks.filter(r => !aL.has(r)));
  if (afterLanes.join('|') !== bRanks.join('|')) ov.laneOrder = bRanks;
  const aItems = new Map(), bItems = new Map();
  for (const L of A.lanes) for (const it of L.items) aItems.set(it.id, it);
  for (const L of B.lanes) for (const it of L.items) bItems.set(it.id, { it, lane: laneKey(L) });
  const drop = [...aItems.keys()].filter(id => !bItems.has(id));
  if (drop.length) ov.drop = drop;
  const patch = {};
  for (const [id, { it }] of bItems) if (aItems.has(id)) { const f = fieldDiff(aItems.get(id), it, ['id']); if (Object.keys(f).length) patch[id] = f; }
  if (Object.keys(patch).length) ov.patch = patch;
  // adds, positioned after the previous item of the new lane when that item is already in the lane
  const add = [];
  const sim = apply(A, Object.assign({}, ov, { add: [], order: undefined })).N;
  const simLane = new Map(sim.lanes.map(L => [laneKey(L), L.items.map(x => x.id)]));
  for (const L of B.lanes) {
    const r = laneKey(L), cur = simLane.get(r);
    L.items.forEach((it, i) => {
      if (aItems.has(it.id)) return;
      const prev = i ? L.items[i - 1].id : '^';
      const e = { lane: r, item: it };
      if (prev === '^') { e.after = '^'; cur.unshift(it.id); }
      else if (cur.includes(prev)) { e.after = prev; cur.splice(cur.indexOf(prev) + 1, 0, it.id); }
      else cur.push(it.id);
      add.push(e);
    });
  }
  if (add.length) ov.add = add;
  // order: only for lanes whose sequence still differs once moved-out items leave (a lane listed in `order`
  // claims its items from wherever they are; unlisted lanes just lose what another lane claimed)
  const seqOf = (N, r) => ((N.lanes.find(x => laneKey(x) === r) || { items: [] }).items).map(x => x.id);
  const sim2 = apply(A, Object.assign({}, ov, { order: undefined })).N;
  const order = {};
  for (const L of B.lanes) {
    const r = laneKey(L), want = L.items.map(x => x.id);
    if (seqOf(sim2, r).filter(id => bItems.get(id).lane === r).join('|') !== want.join('|')) order[r] = want;
  }
  if (Object.keys(order).length) ov.order = order;
  const sim3 = apply(A, ov).N;
  for (const L of B.lanes) { const r = laneKey(L), want = L.items.map(x => x.id); if (seqOf(sim3, r).join('|') !== want.join('|')) order[r] = want; }
  if (Object.keys(order).length) ov.order = order;
  return ov;
}

/* ------------------------------------------------------------------ skeleton */
function skeleton(N) {
  const t = (s, n) => { const p = plain(s); return p.length > n ? p.slice(0, n - 1) + '…' : p; };
  const out = [];
  out.push(`planDate ${N.planDate} | mastDate: ${t(N.mastDate, 90)}`);
  out.push(`top-level keys: ${Object.keys(N).join(', ')}`);
  out.push(`thesisLead: ${t(N.thesisLead, 220)}`);
  out.push(`people: ${(N.people || []).map(p => p.key + (p.small ? '(small)' : '')).join(', ')} | notes for: ${Object.keys(N.notes || {}).join(', ')}`);
  out.push(`tiles: ${(N.tiles || []).map(x => `${x.label}=${x.n}`).join(' · ')}`);
  out.push(`paulHolds: ${Object.keys(N.paulHolds || {}).join(', ') || 'none'} | steering lines: ${(N.steering || []).length}`);
  for (const L of N.lanes || []) {
    out.push(`LANE ${L.rank} "${t(L.title, 80)}"${L.sub ? ' | sub: ' + t(L.sub, 80) : ''}${(L.subList || []).length ? ` | subList ${L.subList.length}` : ''}`);
    for (const it of L.items || []) {
      if (it.$train) { out.push(`  ${it.id}  [$train ${it.$train}: forward-merge items generated from git]`); continue; }
      const extra = [it.queueFrom ? 'Q:' + [].concat(it.queueFrom).filter(x => typeof x === 'string').join('/').replace(/ \w+$/, '') : '', it.waitsOn ? 'waits:' + t(it.waitsOn.on, 30) : '',
        it.waitRows ? 'waitRows:' + Object.keys(it.waitRows).join(',') : '', it.rowNotes ? 'rowNotes:' + Object.keys(it.rowNotes).join(',') : '',
        it.readyRows ? 'readyRows:' + Object.keys(it.readyRows).join(',') : '', it.exclude ? 'excl:' + it.exclude.length : ''].filter(Boolean).join(' ');
      out.push(`  ${it.id} [${it.who}${it.when ? ', ' + t(it.when, 18) : ''}${it.mins ? ', ' + it.mins : ''}] ${t(it.what, 72)}${extra ? ' {' + extra + '}' : ''}${(it.needs || []).length ? ' needs ' + it.needs.join(' ') : ''}`);
    }
  }
  out.push('decisions:');
  (N.decisions || []).forEach((d, i) => out.push(`  ${i + 1}. ${t(d.q, 110)}`));
  return out.join('\n');
}

/* ------------------------------------------------------------------ CLI */
module.exports = { apply, diff, expand, computeFacts, skeleton, check, same, hasTokens };
if (require.main === module) {
  const a = process.argv.slice(2);
  const opt = n => { const i = a.indexOf(n); if (i < 0) return null; const v = a[i + 1]; a.splice(i, 2); return v; };
  // --items <narrative> <id,id,...|lane:P1|decisions|key:name>: the full JSON of chosen items (or a lane, the decisions, a
  // top-level key), one per line - what the model needs before patching an item, in one call (2 Nov 2026 test: six filter calls).
  if (a[0] === '--items') {
    const N = readJson(a[1]); const want = String(a[2] || '').split(',').filter(Boolean); const out = [];
    for (const w of want) {
      if (w === 'decisions') (N.decisions || []).forEach((d, i) => out.push('decision ' + (i + 1) + ' ' + JSON.stringify(d)));
      else if (w.startsWith('lane:')) { const L = (N.lanes || []).find(l => l.rank === w.slice(5)); out.push(L ? 'lane ' + JSON.stringify(Object.fromEntries(Object.entries(L).filter(([k]) => k !== 'items'))) : 'no lane ' + w); }
      else if (w.startsWith('key:')) out.push(w.slice(4) + ' ' + JSON.stringify(N[w.slice(4)]));
      else { let hit = null; for (const L of N.lanes || []) for (const it of L.items || []) if (it.id === w) hit = [L.rank, it]; out.push(hit ? hit[0] + ' ' + JSON.stringify(hit[1]) : 'no item ' + w); }
    }
    console.log(out.join('\n')); process.exit(0);
  }
  if (a[0] === '--skeleton') { const s = skeleton(readJson(a[1])); console.log(s); process.exit(0); }
  if (a[0] === '--facts') {
    const plan = opt('--plan');
    const F = computeFacts(a[1], plan, null);
    const groups = {}; for (const [k, v] of Object.entries(F)) { if (v === 0 && /\.(\d+\.\d+|next)$/.test(k)) continue; const g = k.split('.')[0]; (groups[g] = groups[g] || []).push(`${k.slice(g.length + 1) || g}=${v}`); }
    for (const [g, l] of Object.entries(groups)) console.log(`${g}: ${l.join(' ')}`);
    console.log('train: ' + F.$train.filter(s => s.n).map(s => `${s.from}->${s.to} ${s.n} behind, ${s.files.length} conflicts${s.live ? '' : ' (no open cards)'}`).join('; ') || 'train: all level');
    process.exit(0);
  }
  if (a[0] === '--diff') {
    const ov = diff(readJson(a[1]), readJson(a[2]));
    fs.writeFileSync(a[3], JSON.stringify(ov, null, 1) + '\n', 'utf8');
    console.log(`overlay ${a[3]}: ${JSON.stringify(ov).length} chars`); process.exit(0);
  }
  const factsDir = opt('--facts'), tplOut = opt('--template');
  if (a.length !== 3) { console.error('usage: see the header of this file'); process.exit(1); }
  const base = readJson(a[0]), ov = readJson(a[1]);
  const { N, st } = apply(base, ov);
  let out = N;
  if (hasTokens(N)) {
    if (!factsDir) fail('the result carries {{tokens}} or $train macros: pass --facts <runDir> (and --template to keep them for tomorrow)', 3);
    const F = computeFacts(factsDir, N.planDate, N.testerPace);
    const e = expand(N, F);
    if (e.missing.length) fail('unknown token(s): ' + e.missing.join(', ') + ' (run --facts <runDir> for the names)', 3);
    out = e.N;
  }
  const { errs, warns } = check(out);
  if (errs.length) fail(errs.join(' | '));
  fs.writeFileSync(a[2], JSON.stringify(out, null, 2) + '\n', 'utf8');
  if (tplOut) fs.writeFileSync(tplOut, JSON.stringify(N, null, 2) + '\n', 'utf8');
  console.log(`narrative ${a[2]} for ${out.planDate}: ${out.lanes.reduce((s, L) => s + L.items.length, 0)} items in ${out.lanes.length} lanes, ${(out.decisions || []).length} decisions, notes for ${Object.keys(out.notes || {}).length}/${(out.people || []).length} people${tplOut ? '; template ' + tplOut : ''}`);
  for (const L of out.lanes) { const r = laneKey(L); console.log(`  ${r.padEnd(5)} ${String(L.items.length).padStart(2)} items: kept ${st.kept[r] || 0}, patched ${st.patched[r] || 0}, added ${st.added[r] || 0}, moved in ${st.movedIn[r] || 0}, dropped ${st.dropped[r] || 0}`); }
  for (const w of warns) console.log('  warn: ' + w);
}
