// Behavioural test of the plan-notes feature: runs the page script (with smoke.js's DOM) against a
// fake db + user, then checks a stored note renders on its item and in the summary, and that saving
// and removing a note rewrite only the viewer's own document. Usage: node notes-test.js release-runway.html
const fs = require('fs');
const smoke = fs.readFileSync('smoke.js', 'utf8');
// reuse smoke.js's DOM + parser verbatim: everything from "class El" to the line that builds `document`
const domSrc = smoke.slice(smoke.indexOf('class El'), smoke.indexOf('const window ='));
const html = fs.readFileSync(process.argv[2] || 'release-runway.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const PLAN = (script.match(/var PLAN = "([^"]*)";/) || [])[1];
const fail = [];
// each person's first item on this page - ids change daily, so never hard-code one
const firstItemOf = who => (html.match(new RegExp('<li class="item[^"]*" data-who="' + who + '"[^>]*>\\s*<input class="tick" type="checkbox" id="([^"]+)"')) || [])[1];
// the second viewer's item: anyone else's first item - nobody but David is in every day (Neil is off on Fridays)
const WHOS = [...new Set([...html.matchAll(/<li class="item[^"]*" data-who="([^"]+)"/g)].map(m => m[1]))];
// the first viewer is David when he has items; on a week he is off, anyone with an item stands in for him
const FIRST_WHO = WHOS.includes('David') ? 'David' : WHOS[0];
const OTHER_WHO = WHOS.find(w => w !== FIRST_WHO);
const DAVID_ITEM = FIRST_WHO && firstItemOf(FIRST_WHO), NEIL_ITEM = OTHER_WHO && firstItemOf(OTHER_WHO);
if (!DAVID_ITEM || !NEIL_ITEM) { console.error('NOTES FAILED: no item for David, or for anyone else, on this page'); process.exit(1); }

const run = new Function('html', 'fail', domSrc + '; return { root, document, byId };');
const { root, document } = run(html, fail);

// fake runtime: one existing note from David on his first item, plus one from an earlier plan
const writes = [];
const store = {
  notes: {
    u_david: { n: {
      k1: { item: DAVID_ITEM, who: 'David', plan: PLAN, at: new Date().toISOString(), text: "Skipping 21472 — Neil's review isn't done <b>x</b>" },
      k0: { item: DAVID_ITEM, who: 'David', plan: '2026-09-01', at: new Date(Date.now() - 3 * 864e5).toISOString(), text: 'old note' }
    } }
  }
};
// "Off today" (22 Oct 2026): today's mark for the person most other items wait on, plus a stale one and a forged one
const pad = n => String(n).padStart(2, '0'), nowD = new Date();
const TODAY = nowD.getFullYear() + '-' + pad(nowD.getMonth() + 1) + '-' + pad(nowD.getDate());
const AV = [...html.matchAll(/<li class="av[^"]*" data-person="([^"]+)"/g)].map(m => m[1]);
const waitsOnOf = n => [...html.matchAll(/<li class="item is-waiting" data-who="([^"]+)" data-wait="([^"]+)"/g)].filter(m => m[1] !== n && m[2].split(/,|\bthen\b/).some(p => p.trim().split(/[\s(]/)[0] === n));
const OFF = AV.slice().sort((a, b) => waitsOnOf(b).length - waitsOnOf(a).length)[0];
const OTHER = AV.find(n => n !== OFF);
store.absences = {
  [TODAY + '-' + OFF]: { person: OFF, date: TODAY, off: true, by: 'u_david', byName: 'David Fogarty', at: nowD.toISOString() },
  ['2020-01-01-' + OTHER]: { person: OTHER, date: '2020-01-01', off: true, by: 'u_david' },
  [TODAY + '-forged']: { person: OTHER, date: TODAY, off: true, by: 'u_x' }
};
const listeners = {};
const snapOf = coll => ({ docs: Object.entries(store[coll] || {}).map(([id, v]) => ({ id, exists: true, data: () => JSON.parse(JSON.stringify(v)) })) });
const db = {
  collection: path => ({ onSnapshot: (next) => { listeners[path] = next; setTimeout(() => next(snapOf(path)), 0); return () => {}; } }),
  doc: path => ({ delete: () => { writes.push({ path, del: true }); const [c, id] = path.split('/'); delete (store[c] || {})[id]; setTimeout(() => listeners[c] && listeners[c](snapOf(c)), 0); return Promise.resolve(); }, set: data => { writes.push({ path, data }); const [c, id] = path.split('/'); (store[c] = store[c] || {})[id] = data; setTimeout(() => listeners[c] && listeners[c](snapOf(c)), 0); return Promise.resolve(); } })
};
const user = { me: () => Promise.resolve({ id: 'u_david', name: 'David Fogarty' }), id: () => Promise.resolve('u_david'), can: () => Promise.resolve(true), profiles: ids => Promise.resolve(Object.fromEntries([].concat(ids).map(i => [i, { id: i, name: i === 'u_david' ? 'David Fogarty' : '' }]))) };
const window = { claude: { use: name => Promise.resolve(name === 'db' ? db : name === 'user' ? user : null) } };

try { new Function('document', 'window', 'Map', script)(document, window, Map); }
catch (e) { fail.push('script threw: ' + e.message); }

const tick = () => new Promise(r => setTimeout(r, 5));
const itemOf = id => root.querySelectorAll('#' + id)[0].closest('.item');
(async () => {
  for (let i = 0; i < 6; i++) await tick();
  const david = itemOf(DAVID_ITEM);
  const notes = david.querySelector('.note-list').children;
  if (notes.length !== 1) fail.push(`item ${DAVID_ITEM} shows ${notes.length} notes, expected 1 (this plan only)`);
  else {
    const t = notes[0].textContent;
    if (!t.includes('David Fogarty')) fail.push('note author name not rendered: ' + t);
    if (!t.includes('<b>x</b>')) fail.push('note text was not rendered literally (textContent): ' + t);
    if (!notes[0].querySelector('.note-del')) fail.push('own note has no remove control');
  }
  const sum = root.querySelectorAll('#notesSum')[0];
  if (!sum.textContent.includes('on “')) fail.push('summary does not name the item: ' + sum.textContent.slice(0, 120));
  if (!sum.textContent.includes('1 note from earlier plans')) fail.push('summary does not count the earlier-plan note');
  const hidden = root.querySelectorAll('.note-add').filter(b => b.classList.contains('is-hidden')).length;
  if (hidden) fail.push(hidden + ' note controls still hidden for a viewer who can write');

  // save a new note on another person's first item, as David
  const neil = itemOf(NEIL_ITEM);
  const ta = neil.querySelector('textarea'), saveBtn = neil.querySelector('button.primary');
  ta.value = '  Picking this up after lunch  ';
  saveBtn.listeners.click.forEach(f => f());
  for (let i = 0; i < 6; i++) await tick();
  const w = writes[writes.length - 1];
  if (!w || w.path !== 'notes/u_david') fail.push('save did not write notes/<own id>: ' + (w && w.path));
  else {
    const vals = Object.values(w.data.n);
    if (vals.length !== 3) fail.push(`own document holds ${vals.length} notes after save, expected 3`);
    const added = vals.find(v => v.item === NEIL_ITEM);
    if (!added || added.text !== 'Picking this up after lunch' || added.plan !== PLAN || added.who !== OTHER_WHO) fail.push('saved note fields wrong: ' + JSON.stringify(added));
  }
  if (neil.querySelector('.note-list').children.length !== 1) fail.push('saved note did not render on its item');

  // remove the first note
  const del = david.querySelector('.note-del');
  del.listeners.click.forEach(f => f());
  for (let i = 0; i < 6; i++) await tick();
  const w2 = writes[writes.length - 1];
  if (!w2 || Object.keys(w2.data.n).includes('k1')) fail.push('remove did not drop the note from the own document');
  if (david.querySelector('.note-list').children.length !== 0) fail.push('removed note still rendered');

  // "Off today": the stored mark greys its avatar and names what is on hold; the stale and forged ones are ignored
  if (!AV.length) fail.push('no staffing-strip avatars on the page');
  else {
    const avOf = n => root.querySelectorAll('.av').find(li => li.dataset.person === n);
    const tgOf = n => root.querySelectorAll('button.av-toggle').find(b => b.dataset.toggle === n);
    if (!avOf(OFF).classList.contains('is-marked')) fail.push(`${OFF} is marked off today but the avatar is not greyed`);
    if (!/Off today, marked by David Fogarty/.test(avOf(OFF).textContent)) fail.push('the marked avatar does not say who marked it: ' + avOf(OFF).textContent);
    if (AV.some(n => n !== OFF && avOf(n).classList.contains('is-marked'))) fail.push('a stale or forged off-today mark was applied');
    if (root.querySelectorAll('button.av-toggle').some(b => b.classList.contains('is-hidden'))) fail.push('the "Off today" toggles stay hidden for a viewer who can write');
    if (tgOf(OFF).getAttribute('aria-pressed') !== 'true') fail.push("the marked person's toggle is not pressed");
    const banner = root.querySelectorAll('.off-banner').find(p => p.dataset.off === OFF);
    const ownN = [...html.matchAll(new RegExp('<li class="item[^"]*" data-who="' + OFF + '"', 'g'))].length;
    const deps = waitsOnOf(OFF);
    if (!banner) fail.push(`no "${OFF} is off today" banner`);
    else {
      const t = banner.textContent;
      console.log('off-today banner: ' + t);
      if (!t.startsWith(OFF + ' is off today')) fail.push('the banner does not open with the name: ' + t.slice(0, 80));
      if (ownN && !/their (item|\d+ items)/.test(t)) fail.push('the banner does not name their own items: ' + t);
      if (deps.length && !/'s items? on \d+.*? that waits? on/.test(t)) fail.push('the banner does not name the items that wait on them: ' + t);
      if ((ownN || deps.length) && !/on hold\.$/.test(t)) fail.push('the banner does not say the items are on hold: ' + t);
      if (deps.length && !banner.querySelectorAll('a').every(a => /_workitems\/edit\/\d+$/.test(a.href) && a.target === '_blank' && a.rel === 'noopener')) fail.push('a card in the banner is not a real link');
    }
    const note = root.querySelectorAll('#staffNote')[0];
    if (PLAN !== TODAY && (!note || note.classList.contains('is-hidden') || !/This plan is for .*; the off-today marks are for /.test(note.textContent))) fail.push('the plan is not for today, but the strip does not say the marks are for today');
    if (PLAN === TODAY && note && !note.classList.contains('is-hidden')) fail.push("the \"plan is for another day\" note shows on the plan's own day");
    // toggle someone else off, then the first person back on
    tgOf(OTHER).listeners.click.forEach(f => f());
    for (let i = 0; i < 6; i++) await tick();
    const w = writes[writes.length - 1];
    if (!w || w.path !== 'absences/' + TODAY + '-' + OTHER || !w.data || w.data.person !== OTHER || w.data.date !== TODAY || w.data.by !== 'u_david' || w.data.byName !== 'David Fogarty') fail.push('the toggle did not write absences/<today>-<Name> with the person, date and who: ' + JSON.stringify(w));
    if (!avOf(OTHER).classList.contains('is-marked')) fail.push('toggling someone off did not grey their avatar');
    tgOf(OFF).listeners.click.forEach(f => f());
    for (let i = 0; i < 6; i++) await tick();
    const w2 = writes[writes.length - 1];
    if (!w2 || !w2.del || w2.path !== 'absences/' + TODAY + '-' + OFF) fail.push('toggling back did not delete the document: ' + JSON.stringify(w2));
    if (avOf(OFF).classList.contains('is-marked') || root.querySelectorAll('.off-banner').some(p => p.dataset.off === OFF)) fail.push('toggling back left the avatar greyed or the banner up');
    console.log(`off today: ${OFF} marked (${ownN} own items, ${deps.length} waiting on them), ${OTHER} toggled off then ${OFF} back on`);
  }
  console.log(`writes ${writes.length} · paths ${[...new Set(writes.map(x => x.path))].join(',')}`);
  console.log(fail.length ? 'NOTES FAIL:\n  ' + fail.join('\n  ') : 'NOTES OK');
  process.exit(fail.length ? 1 : 0);
})();
