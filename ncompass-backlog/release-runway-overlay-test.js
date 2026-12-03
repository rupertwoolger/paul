#!/usr/bin/env node
// Proves release-runway-narrative-overlay.js: for real day pairs, --diff then apply reproduces the later narrative
// exactly (key order aside); the 02c template, expanded with the 02c snapshot's data, reproduces the 02c narrative
// (forward-merge counts excepted, as git has moved on since); and the refusals fire. Must end OVERLAY OK.
// Usage: node release-runway-overlay-test.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const here = __dirname;
const O = require(path.join(here, 'release-runway-narrative-overlay.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8').replace(/^﻿/, ''));
const tmp = path.join(here, 'triage-tmp', 'overlay-test-tmp'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

const pairs = [['2026-10-30', '2026-11-02'], ['2026-11-02', '2026-11-02b'], ['2026-11-02b', '2026-11-02c']];
for (const [a, b] of pairs) {
  const A = rd(`release-runway-narrative-${a}.json`), B = rd(`release-runway-narrative-${b}.json`);
  const ov = O.diff(A, B);
  const { N } = O.apply(A, ov);
  ok(O.same(N, B), `${a} -> ${b}: overlay ${JSON.stringify(ov).length} chars (narrative ${JSON.stringify(B).length}) reproduces ${b}`);
}

// the template: tokens + $train macros, expanded with the data the 02c run saw
const tplF = 'release-runway-narrative-2026-11-02c.tpl.json';
const snapAt = (() => { try { return fs.readFileSync(path.join(here, 'release-runway-snapshot', 'taken-at.txt'), 'utf8').trim(); } catch (e) { return ''; } })();
if (!snapAt.startsWith('2026-11-02T10:03')) console.log(`skip template check: the snapshot is now from ${snapAt || '?'}, not the 02c run (the proof held on 2 Nov)`);
else if (fs.existsSync(path.join(here, tplF))) {
  const T = rd(tplF), C = rd('release-runway-narrative-2026-11-02c.json');
  const F = O.computeFacts(path.join(here, 'release-runway-snapshot'), T.planDate, T.testerPace);
  const e = O.expand(T, F);
  ok(!e.missing.length, 'template tokens all known' + (e.missing.length ? ': ' + e.missing.join(', ') : ''));
  const strip = N => { const x = JSON.parse(JSON.stringify(N)); for (const L of x.lanes) L.items = L.items.filter(it => !/-train-/.test(it.id)); return x; };
  ok(O.same(strip(e.N), strip(C)), 'template expanded with the 02c snapshot reproduces 02c (forward-merge items aside)');
  if (!O.same(strip(e.N), strip(C))) {
    const s1 = JSON.stringify(O.diff(strip(C), strip(e.N))); console.log('   differences: ' + s1.slice(0, 600));
  }
  const tr = e.N.lanes.flatMap(L => L.items).filter(it => /-train-/.test(it.id)).map(it => it.id);
  console.log('   forward-merge items from git now: ' + (tr.join(', ') || 'none'));
} else console.log('skip template check: no ' + tplF);

// refusals, through the CLI
const base = path.join(here, 'release-runway-narrative-2026-11-02c.json');
const run = (ov, extra = []) => { const f = path.join(tmp, 'ov.json'); fs.writeFileSync(f, JSON.stringify(ov)); return spawnSync(process.execPath, [path.join(here, 'release-runway-narrative-overlay.js'), base, f, path.join(tmp, 'out.json'), ...extra], { encoding: 'utf8' }); };
const C = rd('release-runway-narrative-2026-11-02c.json');
const firstId = C.lanes[0].items[0].id;
let r = run({ set: {} }); ok(r.status !== 0 && /planDate/.test(r.stderr), 'refuses an overlay with no planDate');
r = run({ planDate: '2026-11-03', patch: { 'no-such-item': { mins: 5 } } }); ok(r.status !== 0 && /no item no-such-item/.test(r.stderr), 'refuses a patch naming an unknown id');
r = run({ planDate: '2026-11-03', add: [{ lane: 'P0', item: { id: firstId, who: 'David', what: 'x' } }] }); ok(r.status !== 0 && /already in use/.test(r.stderr), 'refuses an added id that is already in use');
r = run({ planDate: '2026-11-03', set: { notes: { $merge: { Sam: null } } } }); ok(r.status !== 0 && /no running-order note for Sam/.test(r.stderr), 'refuses a person with no running-order note');
r = run({ planDate: '2026-11-03', lanes: { P2: { sub: "Two fixes: <span class='id wi'>21708</span> first." } } }); ok(r.status !== 0 && /names a card/.test(r.stderr), 'refuses a lane intro naming a card');
r = run({ planDate: '2026-11-03', order: { P0: [firstId] } }); ok(r.status !== 0 && /omits/.test(r.stderr), 'refuses an order that omits items');
r = run({ planDate: '2026-11-03', drop: [firstId], add: [{ lane: 'Next', after: '^', item: Object.assign({}, C.lanes[0].items[1], { id: 'nr-test-new-t03' }) }], order: { P1: [C.lanes[0].items[1].id].concat(C.lanes[1].items.map(x => x.id)) } });
const out = r.status === 0 ? JSON.parse(fs.readFileSync(path.join(tmp, 'out.json'), 'utf8')) : null;
ok(out && out.planDate === '2026-11-03' && out.lanes[1].items[0].id === C.lanes[0].items[1].id && out.lanes[4].items[0].id === 'nr-test-new-t03' && !out.lanes[0].items.some(x => x.id === firstId),
  'applies drop, add-at-top and a move between lanes' + (r.status ? ': ' + r.stderr.trim() : ''));
fs.rmSync(tmp, { recursive: true, force: true });
if (bad) { console.log(`OVERLAY FAILED (${bad})`); process.exit(1); }
console.log('OVERLAY OK');
