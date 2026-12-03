// Behavioural test of the Decision Queue page (cocoder-decisions.html) since 2 Nov 2026: runs the page's own
// script in jsdom against a fake store and checks the cards written into the page still work exactly as before,
// and that Release Runway decisions stored in the collection runwayDecisions render as cards beside them.
// Usage: node dq-db-test.js [cocoder-decisions.html]   -> must end DQ OK
// jsdom comes from the calculus.cli clone (set JSDOM_PATH to use another copy).
const fs = require('fs');
const path = require('path');
const JSDOM_PATH = process.env.JSDOM_PATH || 'C:/Users/RupertWoolger/source/repos/calculus.cli/node_modules/jsdom';
let JSDOM;
try { ({ JSDOM } = require(JSDOM_PATH)); } catch (e) { console.error('DQ FAILED: jsdom not found at ' + JSDOM_PATH + ' (set JSDOM_PATH)'); process.exit(1); }

const file = process.argv[2] || path.join(__dirname, 'cocoder-decisions.html');
const html = fs.readFileSync(file, 'utf8');
const fail = [];
const check = (ok, msg) => { if (!ok) fail.push(msg); };
const WI = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/';

check((html.match(/<script\b/g) || []).length === 1, 'page must have exactly one <script>');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const staticKeys = [...html.matchAll(/<article class="card" data-key="([^"]+)"/g)].map(m => m[1]);
check(staticKeys.length > 5, 'static cards not found');
const STATIC_A = staticKeys[0], STATIC_B = staticKeys[1], STATIC_C = staticKeys[2];

// ---- fake store
const store = { answers: {}, runwayDecisions: {} };
const listeners = { answers: [], runwayDecisions: [] };
const writes = [];
const snap = coll => {
  const docs = Object.entries(store[coll]).map(([id, d]) => ({ id, exists: true, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } }));
  return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } };
};
const emit = coll => listeners[coll].forEach(fn => fn(snap(coll)));
const db = {
  collection: name => ({ onSnapshot: (next) => { listeners[name] = listeners[name] || []; listeners[name].push(next); next(snap(name)); return () => {}; } }),
  doc: p => ({ set: async body => { const [c, id] = p.split('/'); writes.push({ path: p, body }); store[c] = store[c] || {}; store[c][id] = body; emit(c); } })
};

// ---- seed: one static card answered, one actioned; db docs incl. a static key, a retired one, two groups
store.answers[STATIC_B] = { choice: 'x', label: 'X', note: '', answeredAt: '2026-11-01T10:00:00Z' };
store.answers[STATIC_C] = { choice: 'y', label: 'Y', note: '', answeredAt: '2026-11-01T10:00:00Z', actioned: 'done', actionedAt: '2026-11-01T11:00:00Z' };
store.runwayDecisions = {
  k1103new: { key: 'k1103new', group: 'From the Release Runway (3 Nov)', q: 'Move #21405 to Joe?', c: 'Context naming #22413 <b>bold</b>.', ids: [21405, 22413],
    opts: [['joe', 'Move it to Joe', 'The loop reassigns it.'], ['keep', 'Keep it', 'No change.']], rec: 'joe', from: 'runway', planDate: '2026-11-03', createdAt: '2026-11-02T18:10:00Z' },
  k1102older: { key: 'k1102older', group: 'From the Release Runway (2 Nov evening)', q: 'Older question', c: '', ids: [], opts: [['a', 'A', 'Do A.']], from: 'runway', planDate: '2026-11-02', createdAt: '2026-11-02T09:00:00Z' },
  [STATIC_A]: { key: STATIC_A, group: 'Dup', q: 'Duplicate of a static card', opts: [['a', 'A', 'x']], planDate: '2026-11-09' },
  k1103gone: { key: 'k1103gone', group: 'From the Release Runway (3 Nov)', q: 'Withdrawn', opts: [['a', 'A', 'x']], retired: true, planDate: '2026-11-03' }
};

(async () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom; const document = window.document;
  if (!window.CSS) window.CSS = {};
  if (!window.CSS.escape) window.CSS.escape = s => String(s).replace(/["\\]/g, '\\$&');
  window.claude = { use: name => Promise.resolve(name === 'db' ? db : null) };
  window.eval(script);
  await new Promise(r => setTimeout(r, 20));

  const card = k => document.querySelector('.card[data-key="' + k + '"]');
  // static cards behave as before
  check(card(STATIC_A) && card(STATIC_A).closest('#actionedList') === null, 'static waiting card left its section');
  check(/Waiting/.test(document.getElementById('state-' + STATIC_A).textContent), 'static waiting card not marked Waiting');
  check(/Answered/.test(document.getElementById('state-' + STATIC_B).textContent), 'static answered card not marked Answered');
  check(card(STATIC_C).closest('#actionedList'), 'static actioned card not moved to Actioned');
  check(!document.getElementById('actionedSection').hidden, 'Actioned section hidden with an actioned card');
  const waitN = staticKeys.length - 2 + 2; // static minus answered/actioned, plus two db cards
  check(document.getElementById('tally').textContent.includes(waitN + ' waiting'), 'tally wrong: ' + document.getElementById('tally').textContent + ' (want ' + waitN + ' waiting)');

  // db cards
  check(document.querySelectorAll('.card[data-key="' + STATIC_A + '"]').length === 1, 'db doc with a static key was rendered as a second card');
  check(!card('k1103gone'), 'retired db doc rendered');
  const nc = card('k1103new');
  check(nc, 'db card not rendered');
  if (nc) {
    const sec = nc.closest('section.group');
    const groups = [...document.querySelectorAll('section.group')];
    const firstStatic = groups.find(g => !g.dataset.store);
    check(sec && sec.dataset.store === '1' && sec.querySelector('h2').textContent === 'From the Release Runway (3 Nov)', 'db card not in its own group section');
    check(groups.indexOf(sec) === 0, 'newest db group is not first on the page');
    const older = card('k1102older').closest('section.group');
    check(groups.indexOf(older) === 1 && groups.indexOf(older) < groups.indexOf(firstStatic), 'older db group not between the newest and the static groups');
    const links = [...nc.querySelectorAll('a')];
    check(links.length >= 4 && links.every(a => a.href.startsWith(WI) && a.target === '_blank' && a.rel === 'noopener'), 'db card links are not real work-item anchors');
    check(nc.querySelector('h3 a') && nc.querySelector('h3 a').href === WI + '21405', '#21405 in the question not linked');
    check(nc.querySelector('.ctx').textContent.includes('<b>bold</b>') && !nc.querySelector('.ctx b'), 'db text was parsed as HTML');
    check(nc.querySelector('.opt .rec') && nc.querySelector('.opt .rec').textContent === 'Suggested', 'recommended option not marked');
    check(document.getElementById('note-k1103new') && document.getElementById('state-k1103new'), 'db card note/state ids missing');

    // save the db card
    nc.querySelector('input[value="joe"]').checked = true;
    nc.querySelector('input[value="joe"]').dispatchEvent(new window.Event('input', { bubbles: true }));
    check(nc.dataset.dirty === '1', 'input on a db card did not mark it dirty');
    document.getElementById('note-k1103new').value = 'go';
    nc.querySelector('button[data-save]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise(r => setTimeout(r, 20));
    const w = writes.find(x => x.path === 'answers/k1103new');
    check(w && w.body.choice === 'joe' && w.body.label === 'Move it to Joe' && w.body.note === 'go' && w.body.action === 'The loop reassigns it.' && w.body.from === 'runway' && w.body.answeredAt, 'db card answer not written as {choice,label,note,answeredAt,action,from}: ' + JSON.stringify(w && w.body));
    check(/Answered/.test(document.getElementById('state-k1103new').textContent), 'db card not shown Answered after save');
    // the loop marks it actioned
    store.answers.k1103new = Object.assign({}, store.answers.k1103new, { actioned: 'Reassigned to Joe', actionedAt: '2026-11-03T09:00:00Z' });
    emit('answers');
    check(card('k1103new').closest('#actionedList'), 'actioned db card not moved to Actioned');
  }

  // saving a static card still writes the old fields, plus action, and no from
  const sa = card(STATIC_A);
  const r = sa.querySelector('input[type=radio]'); r.checked = true;
  sa.querySelector('button[data-save]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await new Promise(r2 => setTimeout(r2, 20));
  const ws = writes.find(x => x.path === 'answers/' + STATIC_A);
  check(ws && ws.body.choice === r.value && ws.body.label && 'note' in ws.body && ws.body.answeredAt && typeof ws.body.action === 'string' && ws.body.action.length > 0 && !('from' in ws.body), 'static card answer wrong: ' + JSON.stringify(ws && ws.body));
  // picking nothing still refuses
  const sb = card(staticKeys[3]);
  sb.querySelector('button[data-save]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  check(document.getElementById('state-' + staticKeys[3]).textContent === 'Pick an answer first.', 'save with no choice not refused');

  // withdrawing a db decision removes its card; an empty db group hides
  store.runwayDecisions.k1102older = Object.assign({}, store.runwayDecisions.k1102older, { retired: true });
  emit('runwayDecisions');
  check(!card('k1102older'), 'retired db card not removed');
  const olderSec = [...document.querySelectorAll('section.group')].find(s => s.querySelector('h2').textContent === 'From the Release Runway (2 Nov evening)');
  check(!olderSec || olderSec.hidden, 'empty db group still visible');
  check(document.querySelectorAll('.card[data-key="k1103new"]').length === 1, 'a re-delivered snapshot duplicated a db card');

  // no store in this view: the static page still renders and says so
  const dom2 = new JSDOM(html, { runScripts: 'outside-only' });
  dom2.window.CSS = window.CSS;
  dom2.window.claude = { use: () => Promise.resolve(null) };
  dom2.window.eval(script);
  await new Promise(r3 => setTimeout(r3, 20));
  check(!dom2.window.document.getElementById('banner').hidden, 'no-store banner not shown');
  check(dom2.window.document.querySelectorAll('.card').length === staticKeys.length, 'static cards missing without a store');

  if (fail.length) { console.log('DQ FAILED:\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log('DQ OK (' + staticKeys.length + ' static cards, store cards render, save, action and withdraw)');
})().catch(e => { console.log('DQ FAILED: ' + (e && e.stack || e)); process.exit(1); });
