// Release Runway page generator. Reads plan-data.json (queues) + narrative.json (the day's
// hand-written lanes) and writes release-runway.html.
//
// The <style> and <script> are PINNED templates (runway-style.html, runway-script.html), never
// taken from the previous generated page. Until 25 Sep this file re-patched yesterday's page, and
// those patches were not safe to apply twice: on 24 Sep the "move linkify to the top" step sliced
// out everything between the link code and the filter code, publishing a page with no links, no
// per-row checkboxes and no tick handlers - while node --check still passed. Change behaviour by
// editing the pinned script, and re-run the marker check below.
const fs = require('fs');
// the live versions, the schema branch and the "Next Release After Tested OK" placeholder, from backlog.json
// (beside this script when copied there, else the state folder). A placeholder card has no release yet:
// it is shown as "Next release" wherever a version is printed and gets its own row in the release table.
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');
const D = JSON.parse(fs.readFileSync('plan-data.json', 'utf8'));
const N = JSON.parse(fs.readFileSync('narrative.json', 'utf8'));

/* ---------------- Paul, the team's helper bot (Rupert, 20 Oct 2026) ----------------
   Paul is Copilot Coding / Cocoder under a team name. With paul.json beside this script (written by paul.js from
   `devops-link inbox`, the saved query, the cocoder-questions cards and the Decision Queue) he gets a name chip and
   his own lane: what he is working on now and next (Tasks assigned to Copilot Coding in Ready to Start / In
   Progress), the ready queue (cards tagged cocoder-ready-* / -priority / -in-progress), and under "Waiting on others"
   the questions and decisions only someone else can answer. He is never the hero of the day, never one of the
   dedicated four, and dayreview.js leaves him out of the plan-vs-actual. On the page he is "Paul"; never name the
   model behind him. "Cocoder" and "Copilot Coding" stay only where they are DevOps data. */
const PAUL = fs.existsSync('paul.json') ? JSON.parse(fs.readFileSync('paul.json', 'utf8').replace(/^﻿/, '')) : null;
const PAUL_BUSY = 3;                 // handed-back tasks in his inbox at which "Paul's catching up" shows (with work waiting on him)
const ICON_DIR = fs.existsSync(__dirname + '/runway-icons') ? __dirname + '/runway-icons' : require('os').homedir() + '/.claude/ncompass-backlog/runway-icons';
// A mascot is decoration: inlined (never linked as a file), aria-hidden, no script, no event handlers, no external
// reference, no title/desc text. Drawn in currentColor plus fixed accents, so it follows the theme in light and dark.
function mascot(name, cls) {
  const f = ICON_DIR + '/' + name + '.svg';
  if (!fs.existsSync(f)) { console.log('WARNING: mascot ' + name + '.svg not found in ' + ICON_DIR + ' - shown without it'); return ''; }
  let s = fs.readFileSync(f, 'utf8').replace(/^﻿/, '').replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<!--[\s\S]*?-->/gi, '')
    .replace(/<(script|title|desc|foreignObject)\b[\s\S]*?<\/\1>/gi, '').replace(/\s(on[a-z]+|xmlns(:\w+)?|xlink:href|href)="[^"]*"/gi, '').trim();
  if (!/^<svg\b[\s\S]*<\/svg>$/.test(s) || /<script|<use\b|<image\b|url\(/i.test(s)) { console.error('REFUSING TO WRITE: mascot ' + name + '.svg is not a plain inline SVG'); process.exit(2); }
  return s.replace(/^<svg\b/, `<svg class="mascot ${cls}" aria-hidden="true" focusable="false"`).replace(/>\s+</g, '><');
}
if (PAUL) {
  const sp = (n, cls = 'wi') => `<span class='id ${cls}'>${n}</span>`;
  const e = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cut = (t, n = 64) => e(String(t || '').length > n ? String(t).slice(0, n - 1) + '…' : t);
  const PERSON = { 'David Pinder': 'David P', 'Chris Weeks': 'Chris W', 'Christopher Li': 'Chris Li', 'Copilot Coding': 'Paul' };
  const nameOf = full => PERSON[full] || String(full || 'someone').split(' ')[0];
  const holds = N.paulHolds || {};
  const items = [];
  if ((PAUL.now || []).length) items.push({
    id: `paul-now-${N.planDate}`, who: 'Paul', when: 'now', mins: PAUL.now.length + ' tasks',
    what: 'Working on now and next: the tasks handed to him in DevOps.',
    why: 'In Progress first, then Ready to Start, oldest first.',
    queueAppend: PAUL.now.map(x => `${sp(x.task)} <span class='c'>#${sp(x.card)}</span> ${cut(x.title, 56)} <em>${cut(x.cardTitle, 48)} · ${e(x.state)}${x.handedBack ? ' · from ' + e(nameOf(x.from)) : ''}</em>`)
  });
  // a DO NOT START card (19 Nov 2026) stays on his lane as a held entry, never in the ordered ready queue
  const dnsHold = { on: 'DO NOT START', why: 'held: no time is planned for it', held: true };
  for (const x of PAUL.ready || []) if (x.dns && !holds[x.card]) holds[x.card] = dnsHold;
  const readyNow = (PAUL.ready || []).filter(x => !holds[x.card]), readyHeld = (PAUL.ready || []).filter(x => holds[x.card]);
  for (const c of Object.keys(holds)) if (holds[c] !== dnsHold && !(PAUL.ready || []).some(x => String(x.card) === c)) { console.error(`REFUSING TO WRITE: narrative.paulHolds names ${c}, which is not in Paul's ready queue any more`); process.exit(2); }
  const readyRow = x => `${sp(x.card)} ${cut(x.title)} <em>${e(x.tags.join(', '))}${x.ver ? ' · ' + e(RR.label(x.ver)) : ''}</em>`;
  if (readyNow.length) items.push({
    id: `paul-ready-${N.planDate}`, who: 'Paul', when: 'then', mins: readyNow.length + ' cards',
    what: 'The ready queue: cards tagged for him, in the order he takes them.',
    queueAppend: readyNow.map(readyRow)
  });
  for (const x of readyHeld) items.push({ id: `paul-ready-${x.card}`, who: 'Paul', what: 'Ready queue: ' + readyRow(x), waitsOn: holds[x.card] });
  const dqd = PAUL.decisions;
  if (dqd && dqd.open) items.push({
    id: `paul-dq-${N.planDate}`, who: 'Paul', what: `${dqd.open} ${dqd.open === 1 ? 'decision' : 'decisions'} on the Cocoder Decision Queue page, not answered yet.`,
    waitsOn: { on: 'Rupert', why: 'each answer tells him what to do next' }
  });
  for (const q of PAUL.questions || []) items.push({
    id: `paul-q-${q.task}`, who: 'Paul', what: `${sp(q.card)} ${cut(q.title)}: his questions on the card (task ${sp(q.task)}).`,
    waitsOn: { on: nameOf(q.who), why: 'he codes the card once the questions are answered' }
  });
  if (!items.length) items.push({ id: `paul-idle-${N.planDate}`, who: 'Paul', what: 'Nothing handed to him and nothing ready: his queue is clear.', mins: '' });
  const paulLane = {
    rank: 'Paul', colour: 'info', id: 'paul', title: 'Paul, the team\'s helper bot',
    sub: 'What Paul is working on, what is ready for him, and what waits on someone else.',
    items
  };
  const at = N.lanes.findIndex(L => /^Cutting the pull-request list/.test(L.title || '') || L.background);
  N.lanes.splice(at < 0 ? N.lanes.length : at, 0, paulLane);
  if (!N.people.some(p => p.key === 'Paul')) N.people.splice(Math.min(5, N.people.length), 0, { key: 'Paul', label: 'Paul', icon: 'paul-robot' });
  N.notes = Object.assign({ Paul: 'The team\'s helper bot, Copilot Coding in DevOps. Handed-back tasks first, then the ready queue.' }, N.notes || {});
  N.ownerLabel = Object.assign({ Paul: 'Paul' }, N.ownerLabel || {});
  const held = items.filter(x => x.waitsOn && !x.waitsOn.held).length;
  N.tiles = (N.tiles || []).concat([{ who: 'Paul', label: 'Paul', n: `${(PAUL.now || []).length} + ${readyNow.length}`,
    what: `${(PAUL.now || []).length} tasks handed to him · ${readyNow.length} cards ready · ${held} waiting on someone else${dqd ? ' · ' + dqd.open + ' of ' + dqd.total + ' Decision Queue cards open' : ''}` }]);
  console.log(`Paul: ${(PAUL.now || []).length} tasks now/next (${PAUL.handedBack || 0} handed back), ${readyNow.length} ready, ${held} waiting on others`);
}

// The masthead names the current schema branch (Rupert, 19 Oct): plan-data's copy, taken from backlog.json
// runSchemaBranch when export-plan.ps1 ran, else the shared config's (the same key, read now; the config
// throws when it is missing or not releases/NNMM). Never guessed: a malformed value refuses the build.
const SCHEMA_BRANCH = String(D.schemaBranch || RR.schemaBranch || '');
const schemaM = /^releases\/(\d\d)(\d\d)$/.exec(SCHEMA_BRANCH);
if (!schemaM) { console.error('REFUSING TO WRITE: schema branch "' + SCHEMA_BRANCH + '" (plan-data.schemaBranch / backlog.json runSchemaBranch) is not releases/NNMM'); process.exit(2); }
const schemaLine = `<p class="mast-schema" data-schema-branch="${SCHEMA_BRANCH}">Schema branch: <strong>${SCHEMA_BRANCH}</strong> (${schemaM[1]}.${schemaM[2]}): new schema steps and Next-release cards go here</p>`;

// "Last updated" (Rupert, 19 Oct): the build time, on its own line at the top of the masthead, so a stale page
// is obvious at a glance. The narrative's mastDate is free text and may say "built about 18:50" mid-sentence;
// this line is the one to trust. RUNWAY_BUILT_AT (an ISO time) pins it for fixture builds only.
const BUILT = process.env.RUNWAY_BUILT_AT ? new Date(process.env.RUNWAY_BUILT_AT) : new Date();
if (isNaN(BUILT)) { console.error('REFUSING TO WRITE: RUNWAY_BUILT_AT "' + process.env.RUNWAY_BUILT_AT + '" is not a date'); process.exit(2); }
const builtText = BUILT.toLocaleDateString('en-GB', { weekday: 'short' }) + ' ' + BUILT.getDate() + ' ' +
  BUILT.toLocaleDateString('en-GB', { month: 'short' }) + ', ' + String(BUILT.getHours()).padStart(2, '0') + ':' + String(BUILT.getMinutes()).padStart(2, '0');
const updatedLine = `<p class="mast-updated">Last updated: <time datetime="${BUILT.toISOString()}">${builtText}</time></p>`;

const style = fs.readFileSync('runway-style.html', 'utf8');
let script = fs.readFileSync('runway-script.html', 'utf8');

// the only per-day changes to the script: today's PR count, and a run-order note for any new name
const before = script;
script = script.replace(/var START_PRS = \d+;/, 'var START_PRS = ' + D.prCount + ';');
if (script === before && !script.includes('var START_PRS = ' + D.prCount + ';')) {
  console.error('REFUSING TO WRITE: START_PRS not found in the pinned script'); process.exit(2);
}
// Each day's narrative owns the running-order note for every name it lists: replace the pinned
// text (written for 23 Sep, and wrong by Monday) or insert a line for a new name.
for (const [k, v] of Object.entries(N.notes || {})) {
  const line = new RegExp('^([ \\t]+)' + k + ':[ \\t]*"(?:[^"\\\\]|\\\\.)*"(,?)', 'm');
  if (line.test(script)) {
    script = script.replace(line, (m, indent, comma) => indent + k + ': ' + JSON.stringify(v) + comma);
  } else {
    script = script.replace('var NOTE = {', 'var NOTE = {' + String.fromCharCode(10) + '    ' + k + ': ' + JSON.stringify(v) + ',');
  }
}

// Plan notes belong to one plan: the page stamps each note with the plan's date and shows only this
// plan's notes on its items. A page without a plan date would mix every day's notes together.
if (!/^\d{4}-\d{2}-\d{2}$/.test(N.planDate || '')) {
  console.error('REFUSING TO WRITE: narrative.planDate must be the plan\'s date, e.g. "2026-09-30"'); process.exit(2);
}
// Nobody is planned on a day they do not work (Rupert, 30 Sep: Neil Mon-Thu, Ian Wed-Fri, David and Joe
// Mon-Fri). The schedule lives in the steering file, copied beside this script as steering.json.
let OFF_TODAY = [], DEDICATED = ['Neil', 'Ian', 'David', 'Joe'], TESTER = 'David', TESTER_FULL = 'David Fogarty';
let DEDICATED_FULL = ['Neil Cumpstey', 'Ian Woodcock', 'David Fogarty', 'Joe Fisk'], DEVS_FULL = ['Neil Cumpstey', 'Ian Woodcock', 'Joe Fisk'];
let SCHED = {}, STEER_EXC = [], STEER_DECS = [];
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const isoOk = s => ISO_RE.test(String(s || '')) && !isNaN(new Date(s + 'T12:00:00'));
const wdOf = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
const dayLabel = iso => { const d = new Date(iso + 'T12:00:00'); return wdOf(iso) + ' ' + d.getDate() + ' ' + d.toLocaleDateString('en-GB', { month: 'short' }); };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const escA = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
if (fs.existsSync('steering.json')) {
  const S = JSON.parse(fs.readFileSync('steering.json', 'utf8').replace(/^﻿/, ''));
  SCHED = Object.fromEntries(Object.entries((S.people && S.people.schedule) || {}).filter(([k]) => !k.startsWith('_')));
  // Dated exceptions override the normal pattern (Rupert, 14 Oct): people.scheduleExceptions is a list of
  // { who, from, to, type: 'off' | 'extra', reason? } with ISO dates, inclusive. 'off' takes a working day away, 'extra'
  // adds one; reason (22 Oct) is holiday | sick | training (training or a customer site), and a missing reason is holiday.
  STEER_EXC = ((S.people && S.people.scheduleExceptions) || []).filter(x => x && x.who && isoOk(x.from));
  STEER_DECS = Array.isArray(S.decisions) ? S.decisions : [];
  if (S.people && Array.isArray(S.people.dedicated)) { DEDICATED_FULL = S.people.dedicated.slice(); DEDICATED = DEDICATED_FULL.map(n => n.split(' ')[0]); }
  if (S.people && Array.isArray(S.people.devs)) DEVS_FULL = S.people.devs.slice();
  if (S.people && S.people.primaryTester) { TESTER_FULL = String(S.people.primaryTester); TESTER = TESTER_FULL.split(' ')[0]; }
} else {
  console.log('WARNING: no steering.json beside build.js — the working pattern was not checked');
}
/* "Off today" toggles on the page (Rupert, 22 Oct 2026): each avatar in the staffing strip carries a toggle for the plan's
   day only, which writes absences/<yyyy-mm-dd>-<Name> in the page's own db (and deletes it when toggled back). The run reads
   the collection with ArtifactData (list, collection "absences") into absences.json beside this script. An entry for one of
   the dedicated four on THIS plan's day counts as an 'off' exception for this build only, with no reason; anything else is
   ignored and said so. Toggles are never written back to the steering file: the console lists them for the run's report.
   Entries are other people's input, so the person and date are validated and the reporter name escaped wherever printed. */
const PAGE_ABS = [], ABS_IGNORED = [];
if (fs.existsSync('absences.json')) {
  let raw = null;
  try { raw = JSON.parse(fs.readFileSync('absences.json', 'utf8').replace(/^﻿/, '')); } catch (e) { console.log('WARNING: absences.json is not JSON - page toggles ignored'); }
  const list = Array.isArray(raw) ? raw : raw && (raw.items || raw.documents || raw.docs || raw.results) || [];
  for (const x of Array.isArray(list) ? list : []) {
    const d = (x && (x.data || x.fields)) || x || {};
    const id = String((x && (x.id || x.doc_id)) || d.id || '').slice(0, 64);
    const person = String(d.person || '').trim().slice(0, 40);
    const full = DEDICATED_FULL.find(f => f.toLowerCase() === person.toLowerCase() || f.split(' ')[0].toLowerCase() === person.toLowerCase());
    const date = String(d.date || '');
    const why = !full ? 'not one of the dedicated four' : !isoOk(date) ? 'no valid date' : date !== N.planDate ? 'for ' + date + ', not this plan\'s day' : d.off === false ? 'not marked off' : id && id !== date + '-' + full.split(' ')[0] ? 'document id does not match its person and date' : '';
    if (why) { ABS_IGNORED.push({ id, person, why }); continue; }
    if (!PAGE_ABS.some(a => a.who === full)) PAGE_ABS.push({ id, who: full, from: date, to: date, type: 'off', reason: 'page', byName: String(d.byName || '').trim().slice(0, 60), page: true });
  }
  console.log(`page "off today" toggles: ${PAGE_ABS.length} for ${N.planDate}${PAGE_ABS.length ? ' (' + PAGE_ABS.map(a => a.who + (a.byName ? ', set by ' + a.byName : '')).join('; ') + ')' : ''}, ${ABS_IGNORED.length} ignored${ABS_IGNORED.length ? ' (' + ABS_IGNORED.map(a => (a.id || a.person || '?') + ': ' + a.why).join('; ') + ')' : ''} - not written to the steering file`);
}
// One answer for "is this person in on this day, and if not why": a page absence, then a steering exception, then the
// normal pattern. reason: home (not a normal working day), holiday, sick, training, other.
function presence(full, iso) {
  const hit = x => x.who === full && iso >= x.from && iso <= (x.to || x.from);
  const pg = PAGE_ABS.find(hit);
  if (pg) return { in: false, reason: pg.reason, src: 'page', by: pg.byName, note: pg.note };
  const ex = STEER_EXC.filter(hit);
  const off = ex.find(x => x.type === 'off');
  if (off) return { in: false, reason: ['sick', 'training'].includes(off.reason) ? off.reason : 'holiday', src: 'steering' };
  if (ex.some(x => x.type === 'extra')) return { in: true, src: 'steering' };
  const v = SCHED[full];
  if (v && v.days && !v.days.includes(wdOf(iso))) return { in: false, reason: 'home', src: 'schedule' };
  return { in: true, src: v ? 'schedule' : null };
}
{
  const weekday = wdOf(N.planDate);
  const names = [...new Set(Object.keys(SCHED).concat(PAGE_ABS.map(a => a.who)))];
  const off = names.filter(k => !presence(k, N.planDate).in).map(k => k.split(' ')[0]);
  OFF_TODAY = off;
  const planned = N.lanes.flatMap(L => L.items).filter(it => off.includes(it.who)).map(it => `${it.id} (${it.who})`);
  const chips = N.people.filter(p => off.includes(p.key)).map(p => `chip ${p.key}`);
  if (planned.length || chips.length) {
    const viaPage = PAGE_ABS.filter(a => N.planDate >= a.from && N.planDate <= a.to).map(a => a.who.split(' ')[0]);
    console.error(`REFUSING TO WRITE: work planned for someone who does not work on ${weekday}: ${planned.concat(chips).join(', ')}${viaPage.length ? ' (reported off on the page: ' + viaPage.join(', ') + ')' : ''}`); process.exit(2);
  }
  console.log(`working pattern checked for ${weekday}: ${off.length ? 'not in — ' + off.join(', ') : 'everyone on the schedule is in'}`);
}

const beforePlan = script;
script = script.replace(/var PLAN = "[^"]*";/, 'var PLAN = ' + JSON.stringify(N.planDate) + ';');
if (script === beforePlan && !script.includes('var PLAN = ' + JSON.stringify(N.planDate) + ';')) {
  console.error('REFUSING TO WRITE: var PLAN not found in the pinned script'); process.exit(2);
}

// hard guard: refuse to write a page whose script has lost a core piece
const MUST = ['linkify card and PR numbers', 'one checkbox per queue entry', 'var store = null',
  'function rowOf', 'function paint', 'function recount', 'addEventListener("change"', 'filter: one person',
  'plan notes: one per viewer'];
for (const m of MUST) {
  const n = script.split(m).length - 1;
  if (n !== 1) { console.error('REFUSING TO WRITE: script has ' + n + ' x "' + m + '" (expected 1)'); process.exit(2); }
}

// Hand-written items declare the open tasks they rely on, checked against today's open-tasks.json:
//   "needs": ["21222|Queries|Daniel"]  - an open task on card 21222 whose title starts "Queries",
//                                        assigned to someone whose name starts "Daniel"
//   "needs": ["!21222|Queries"]        - NO open task of that kind on the card
//   "needs": ["!20234"]                - no open tasks on the card at all
// narrative.json is rewritten from the previous day's, so an item survives unless something checks
// it. On 25 Sep "Daniel: reply to the query on 21222" shipped with the Queries task already Done.
const open = JSON.parse(fs.readFileSync('open-tasks.json', 'utf8')).items.map(x => ({
  id: x.id,
  p: String(x.fields['System.Parent']),
  kind: String(x.fields['System.Title']).split(' - ')[0],
  who: x.fields['System.AssignedTo'] ? x.fields['System.AssignedTo'].displayName : '',
  st: x.fields['System.State']
}));
const stale = [];
let checked = 0;
for (const L of N.lanes) for (const it of L.items) for (const need of (it.needs || [])) {
  checked++;
  const neg = need.startsWith('!');
  const [p, k = '', w = ''] = (neg ? need.slice(1) : need).split('|');
  const hit = open.some(t => t.p === p && t.kind.startsWith(k) && t.who.startsWith(w));
  if (hit === neg) stale.push(it.id + ' needs ' + need);
}
if (stale.length) {
  console.error('REFUSING TO WRITE: hand-written items no longer match the board:\n  ' + stale.join('\n  '));
  process.exit(2);
}
console.log('hand-written claims checked against open-tasks.json: ' + checked + ', all hold');

// Test then merge (lead's decision, 5 Oct 2026): a card's PR is completed only after its test passes,
// and the step is the developer's "Merge after Testing Completed Successfully - <card>" task (four older
// cards carry a hand-typed "Merge After Testing"; a few carry the older "Merge and build" spelling).
// An open Merge task means the code is NOT on the release branch, so such a card is never
// release-notes-only / complete. "Merge Schema Branch" is a different, older kind (a schema-branch
// hand-off to the developer) and is not a merge step.
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const mergeOnly = [...new Set(open.filter(t => MERGE_RE.test(t.kind)).map(t => t.p))]
  .filter(p => open.filter(t => t.p === p).every(t => MERGE_RE.test(t.kind) || /^(Update release notes|Internal Release Notes)/i.test(t.kind)));
const shownComplete = (D.rnOnly || []).filter(x => mergeOnly.includes(String(x.card))).map(x => x.card);
if (shownComplete.length) {
  console.error('REFUSING TO WRITE: cards with an open Merge task are listed as release-notes-only (their code is not on the release branch): ' + shownComplete.join(', '));
  process.exit(2);
}
console.log('cards whose only open work is the merge (awaiting release): ' + mergeOnly.length);

/* ---------------- section intros: one short plain sentence (Ian, 20 Oct 2026) ----------------
   "When it's introducing a new section, it writes a summary in the form of a breathless sentence or paragraph."
   An intro is a lane's title and sub, a person's running-order note, and the what / why of an item that
   introduces a list (queueFrom / queueAppend). Each is one short plain sentence: at most INTRO_WORDS words and
   no card or pull-request numbers. Work items an intro would mention go in a list instead - lane.subList,
   item.points, or item.rowNotes (a short reason appended to that card's own row) - one item per line. */
const INTRO_WORDS = 25;
const KNOWN_IDS = (() => {
  const s = new Set();
  try { for (const c of readJsonEarly('cards-by-version.json').items) s.add(String(c.id)); } catch (e) {}
  try { for (const t of readJsonEarly('open-tasks.json').items) { s.add(String(t.id)); if (t.fields['System.Parent']) s.add(String(t.fields['System.Parent'])); } } catch (e) {}
  for (const p of D.prs || []) { s.add(String(p.id)); String(p.wi || '').split(',').filter(Boolean).forEach(w => s.add(w.trim())); }
  return s;
})();
function readJsonEarly(f) { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); }
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
function introProblem(h, { words = INTRO_WORDS } = {}) {
  if (/class=['"]id\b/.test(String(h || ''))) return 'names a card or pull request (an id link)';
  const t = plain(h);
  const n = t ? t.split(' ').length : 0;
  if (n > words) return `${n} words (at most ${words})`;
  // a bare number is a card id when the board knows it; counts, times, versions and branches are not
  // ... and a number followed by what it counts ("111 active", "40 cards") is a count, whatever ids the board knows
  const bare = t.replace(/releases\/\d+/g, ' ').replace(/\d+[.:,]\d+/g, ' ')
    .replace(/\b\d+(?=\s+(active|open|cards?|reviews?|tests?|merges?|tasks?|items?|pull requests?|minutes|min|hours?|h|days?)\b)/gi, ' ').match(/\b\d{3,6}\b/g) || [];
  const ids = bare.filter(x => KNOWN_IDS.has(x));
  if (ids.length) return 'names card or pull request ' + ids.join(', ');
  return '';
}
{
  const bad = [];
  const isList = it => !!(it.queueFrom || it.queueAppend);
  for (const L of N.lanes) {
    const tp = introProblem(L.title, { words: 18 }); if (tp) bad.push(`lane "${plain(L.title).slice(0, 50)}" title: ${tp}`);
    const sp = introProblem(L.sub); if (sp) bad.push(`lane "${plain(L.title).slice(0, 50)}" sub: ${sp}`);
    for (const it of L.items) if (isList(it)) {
      const wp = introProblem(it.what); if (wp) bad.push(`${it.id} what: ${wp}`);
      const yp = introProblem(it.why); if (yp) bad.push(`${it.id} why: ${yp}`);
    }
  }
  for (const [k, v] of Object.entries(N.notes || {})) { const p = introProblem(v); if (p) bad.push(`running-order note for ${k}: ${p}`); }
  if (bad.length) {
    console.error('REFUSING TO WRITE: section intros must be one short plain sentence with no card numbers (Ian, 20 Oct) - move the items into lane.subList, item.points or item.rowNotes:\n  ' + bad.join('\n  '));
    process.exit(2);
  }
  console.log('section intros checked: all one short sentence, no card numbers');
}

/* ---------------- helpers ---------------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wi = n => `<span class="id wi">${n}</span>`;
const pr = n => `<span class="id pr">${n}</span>`;
const tag = c => c === 0 ? '<span class="tag tag-reliant">Reliant</span> ' : c === 1 ? '<span class="tag tag-baw">BAW</span> ' : c === 3 ? '<span class="tag tag-smiths">Smiths</span> ' : c === 4 ? '<span class="tag tag-allens">Allens</span> ' : '';
// the SchemaChange tag, shown wherever the customer tags are (5 Oct): the card's branch carries a
// database schema step, so the test environment needs a database upgrade before the test can start
const stag = x => x.schema ? '<span class="tag tag-schema">SchemaChange</span> ' : '';
const tags = x => tag(x.cust) + stag(x);
const short = (t, n = 56) => esc(t.length > n ? t.slice(0, n - 1) + '…' : t);
const m = v => v == null ? '?' : v + 'm';
// a version as printed: the placeholder reads "Next release"; a blank one (a Charge accepted card gathered whatever its
// Coding Version, 18 Nov) reads "no release", so its row never opens on a bare " · "
const vl = v => String(v == null ? '' : v).trim() ? esc(RR.label(v)) : 'no release';
// the standing-order facts a row is sorted on (Rupert, 5 Oct): code merged into the release, a Service
// Job number - shown so the order is legible (the schema key is the SchemaChange tag on the row)
const mk = x => (x.merged ? ' · <b>merged</b>' : '') + (x.sj ? ' · SJ ' + esc(x.sj) : '');
let seq = {};
const nextSeq = who => (seq[who] = (seq[who] || 0) + 1);

// Blocker reminders (Rupert, 30 Sep): when a dedicated person's expected item has not moved on two or
// more working days while they did other work, the item asks them to make the blocker visible.
// dayreview.js keeps the count in carryover.json (copied beside this script); nothing is raised for them.
const CARRY = fs.existsSync('carryover.json') ? JSON.parse(fs.readFileSync('carryover.json', 'utf8').replace(/^﻿/, '')) : {};
let remindCount = 0;
// The reminder asks for a blocker task. Once one is open on the card - someone else's, not a standard
// step, with the person's own task To Do behind it - that has been done, and repeating it is noise
// (21472 on 2 Oct: David's test To Do behind Duncan's "Verify expected behaviour").
const FULL_NAMES = (() => {
  try { const S = JSON.parse(fs.readFileSync('steering.json', 'utf8').replace(/^﻿/, '')); return Object.keys((S.people && S.people.schedule) || {}).filter(k => !k.startsWith('_')); }
  catch (e) { return []; }
})();
const STANDARD_STEP = /^(Test|Code Review|Coding|Update release notes|Internal Release Notes|Documentation|Update Procedure Guides|Update KB|Merge|Marge)\b/i;
function blockerRaised(card, key) {
  const me = FULL_NAMES.find(n => n.split(' ')[0] === key) || key;
  const ts = open.filter(t => t.p === String(card));
  // the person has started it (In Progress) - it has moved, so no reminder (EWS on 5 Oct, started that morning)
  if (ts.some(t => t.who === me && t.st === 'In Progress')) return true;
  return ts.some(t => t.who === me && t.st === 'To Do') &&
    ts.some(t => t.who && t.who !== me && t.st !== 'To Do' && !STANDARD_STEP.test(t.kind));
}
function reminderFor(spec) {
  const text = spec.what + ' ' + (spec.queue || []).join(' ');
  const cards = [...text.matchAll(/class=['"]id wi['"]>(\d+)</g)].map(m => +m[1]);
  // an entry with no card is the release-train merge-up ("Joe|train"): it belongs on the item naming a release branch
  const isTrain = /releases\//.test(spec.what);
  const hits = Object.entries(CARRY).filter(([k, c]) => c.count >= 2 && c.who === spec.who &&
    (c.card ? cards.includes(c.card) && !blockerRaised(c.card, spec.who) : k.endsWith('|train') && isTrain)).map(([, c]) => c);
  if (!hits.length) return '';
  remindCount++;
  const ids = [...new Set(hits.map(c => c.card || 'The merge-up'))], days = Math.max(...hits.map(c => c.count)), one = ids.length === 1;
  return `${ids.join(', ')} ${one ? 'has' : 'have'} been on your list for ${days} working days without moving, while other work did. ` +
    `If something is blocking ${one ? 'it' : 'them'}, raise a task for whoever owns the blocker (Ready to Start), set your own task to To Do, ` +
    `and link it to that task — so the blocker is clear to everyone.`;
}

// Every card and pull-request number is a real <a href target="_blank" rel="noopener"> in the page source
// (David, 20 Oct 2026: a middle-click or Ctrl/Cmd+click must open the link in a background tab, the browser's own
// behaviour). The page script's linkify stays as a fallback only. Nothing on the page may intercept a click on one.
const ADO = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail';
const HREF = { wi: ADO + '/_workitems/edit/', pr: ADO + '/_git/NCompass%20Advanced%20Retail/pullrequest/',
  st: 'https://findesolutions.visualstudio.com/Magento%20Sync%20Tool/_git/Magento%20Sync%20Tool/pullrequest/',
  was: 'https://findesolutions.visualstudio.com/NCompass%20WaS/_git/ncompass.was2/pullrequest/' };
function linkIds(h) {
  return String(h).replace(/<span class=(['"])(id(?: [a-z]+)*)\1>\s*(\d{3,6})\s*<\/span>/g, (m, q, cls, n) => {
    const c = cls.split(' '), isPr = c.includes('pr'), st = isPr && c.includes('st'), was = isPr && c.includes('was');
    const href = (isPr ? (st ? HREF.st : was ? HREF.was : HREF.pr) : HREF.wi) + n;
    const title = (isPr ? (st ? 'Sync Tool pull request ' : was ? 'WaS pull request ' : 'Pull request ') : 'Work item ') + n + ' in Azure DevOps';
    return `<a class="${cls}" href="${href}" target="_blank" rel="noopener" title="${title}">${n}</a>`;
  });
}

// Who a gated row waits on, from the export's "Kind:FirstName" lists (blocked / flags). Only someone ELSE gates a
// person's work (Ian, 20 Oct 2026): a task of their own on the same card is theirs to do first, so it does not.
// Copilot Coding is "Paul" on the page (Rupert, 20 Oct 2026), so a row gated on his task waits on Paul
const FIRST = { Copilot: 'Paul' };
const kindWord = k => /^Code Review/i.test(k) ? 'review' : /^Test/i.test(k) ? 'test' : /^Quer/i.test(k) ? 'query' : /^(Coding|Compile)/i.test(k) ? 'coding' : /^M[ae]rge/i.test(k) ? 'merge' : k.toLowerCase();
function othersIn(list, self) {
  const by = new Map();                              // one entry per person: "Ian (review, coding)"
  for (const part of String(list || '').split(',').map(s => s.trim()).filter(Boolean)) {
    const [k, w = ''] = part.split(':');
    const name = FIRST[w] || w || 'nobody yet';
    if (w && w === self) continue;
    if (!by.has(name)) by.set(name, []);
    if (!by.get(name).includes(kindWord(k))) by.get(name).push(kindWord(k));
  }
  return [...by].map(([name, ks]) => `${name} (${ks.join(', ')})`);
}

function item({ id, who, cls = '', what, why = '', remind = '', queue = null, when = null, whenCls = '', mins = '', prs = null, points = null, waits = null }) {
  // the numbered running order counts only what the person can progress now; a waiting item has no number
  const s = waits ? null : nextSeq(who);
  const meta = `<span class="owner" data-who="${who}">${N.ownerLabel[who] || who}</span>` + (when && !waits ? `<span class="when ${whenCls}">${when}</span>` : '') +
    (waits ? (waits.held ? '<span class="waits waits-held">Held: do not start</span>' : `<span class="waits">${/^after \d/.test(waits.on) ? 'After ' + esc(waits.on.slice(6)) : 'Waits on ' + esc(waits.on)}</span>`) : '');
  const q = queue ? `\n          <ol class="prq">\n${queue.map(l => '            <li>' + l + '</li>').join('\n')}\n          </ol>` : '';
  const pts = points && points.length ? `\n          <ul class="item-points">\n${points.map(l => '            <li>' + l + '</li>').join('\n')}\n          </ul>` : '';
  const whyText = waits ? (waits.why || '') : why;
  // the item text is a plain block, not a <label>: a label wraps the links and turns a click on the row into a tick
  return linkIds(`
      <li class="item${cls ? ' ' + cls : ''}${waits ? ' is-waiting' : ''}${waits && waits.held ? ' is-held' : ''}" data-who="${who}"${s ? ` data-seq="${s}"` : ` data-wait="${esc(waits.on)}"`}${prs != null ? ` data-prs="${prs}"` : ''}>
        <input class="tick" type="checkbox" id="${id}" aria-labelledby="${id}-l">
        <div class="item-body">
          <div class="item-what" id="${id}-l">${what}</div>${whyText ? `\n          <span class="item-why">${whyText}</span>` : ''}${pts}${remind ? `\n          <span class="item-remind">${remind}</span>` : ''}${q}
          <span class="item-meta">${meta}</span>
        </div>
        <span class="${prs != null ? 'drop' : 'mins'}">${waits ? '' : mins}</span>
      </li>`);
}
function lane(rank, title, sub, items, colour = '', subList = null, waiting = []) {
  const sl = subList && subList.length ? `\n        <ul class="intro-list">\n${subList.map(l => '          <li>' + l + '</li>').join('\n')}\n        </ul>` : '';
  // gated work stays on the page, collapsed at the end of its lane, each entry naming who it waits on
  const wl = waiting.length ? `
      <li class="lane-wait">
        <details class="waiting">
          <summary>Waiting on others (${waiting.length})</summary>
          <ul class="items">${waiting.join('')}
          </ul>
        </details>
      </li>` : '';
  return linkIds(`
  <section class="lane"${rank === 'P0' ? ' ' : ''}>
    <div class="lane-head">
      <span class="lane-rank"${colour ? ` style="background: var(--${colour});"` : ''}>${rank}</span>
      <div>
        <h2 class="lane-title">${title}</h2>
        <p class="lane-sub">${sub}</p>${sl}
      </div>
    </div>
    <ul class="items">${items.join('')}${wl}
    </ul>
  </section>`);
}
// a review queue row
function revRow(r) {
  // a card with no PR arrives as a pick with id null (older exports) - treat it as no PR, never render "null"
  const p = r.pr && r.pr.id ? r.pr : null;
  const flags = [];
  if (p && p.merge === 'conflicts') flags.push('NEEDS REBASE');
  if (p && p.tgt && p.tgt.startsWith('feature/')) flags.push('into ' + esc(p.tgt.replace('feature/', '')));
  if (r.flags) flags.push(r.flags.replace(/Queries:/g, 'card in Queries with ').replace(/Coding:/g, 'coding still open on ').replace(/,/g, ', '));
  if (r.cardState === 'Queries') flags.push('card is in Queries');
  const sibs = p ? (Array.isArray(p.sib)?p.sib:(p.sib?[p.sib]:[])) : []; const sib = sibs.length ? ` <span class="c">+ ${sibs.map(s => pr(s.id) + (s.merge === 'conflicts' ? '!' : '')).join(' ')}</span>` : '';
  const cost = (r.cr != null ? r.cr + 'm review' : '? review') + (r.test != null ? ' → ' + r.test + 'm test' : '');
  return `${p ? pr(p.id) : '<span class="c">no PR</span>'} <span class="c">#${wi(r.card)}</span> ${tags(r)}${short(r.title)} <em>${vl(r.ver)}${mk(r)} · ${cost}${flags.length ? ' · ' + flags.join(' · ') : ''}</em>${sib}`;
}
function testRow(t) {
  const st = t.state === 'In Progress' ? ' · IN PROGRESS' : '';
  const bl = t.blocked ? ' · BLOCKED: ' + esc(t.blocked.replace(/Coding:/g, 'coding on ').replace(/Code Review:/g, 'review on ').replace(/,/g, ', ')) : '';
  // a schema change needs a database upgrade on the test environment before the test can start
  const sc = t.schema ? ' · SCHEMA: upgrade the test database first' : '';
  return `${wi(t.card)} ${tags(t)}${short(t.title)} <em>${vl(t.ver)}${mk(t)} · ${m(t.mins)}${sc}${st}${bl}</em>`;
}
// a Merge task row (the developer's queue): the PR to complete, the card, and what to check first.
// The PR may be in another repository (Sync Tool, WaS): the span class makes the link go to the right project.
const prOf = p => `<span class="id pr${/Sync Tool/i.test(p.repo || '') ? ' st' : /was/i.test(p.repo || '') ? ' was' : ''}">${p.id}</span>`;
function mergeRow(x) {
  const prs = (x.prs || []).map(prOf).join(' ');
  const flags = [];
  if (x.state === 'In Progress') flags.push('IN PROGRESS');
  if (x.conflicts) flags.push('NEEDS REBASE');
  // the task's state is not the gate - the chain is: a Ready merge whose review or test is still open is not mergeable
  if (x.blocked && x.state !== 'To Do') flags.push('NOT YET: ' + esc(x.blocked.replace(/Coding:/g, 'coding on ').replace(/Code Review:/g, 'review on ').replace(/Test:/g, 'test on ').replace(/,/g, ', ')) + ' still open');
  // a merge is minutes, but a conflict is not: one that has sat in Ready to Start across a working day needs a look
  if (x.state === 'Ready to Start' && x.ageDays >= 1) flags.push(`READY SINCE ${esc(x.readySince || '?')} — a merge is minutes, a conflict is not`);
  if (x.schema) flags.push('SCHEMA: confirm the migration step is on the release branch before completing');
  if (x.state === 'To Do') flags.push(x.tester ? `after ${esc(x.tester)}'s test` : 'after the test');
  return `${prs || '<span class="c">no PR</span>'} <span class="c">#${wi(x.card)}</span> ${tags(x)}${short(x.title)} <em>${vl(x.ver)}${mk(x)}${flags.length ? ' · ' + flags.join(' · ') : ''}</em>`;
}

/* ---------------- page ---------------- */
// Today's list first (Rupert, 20 Oct): the pull-request ledger lane is long reference text, so it renders
// inside the collapsed "Background and decisions" section; every other lane stays in the main flow.
// The ledger is still found by its title (patch-ledger.js), and its items still join their owner's running order.
const isLedgerLane = L => /^Cutting the pull-request list/.test(L.title || '') || !!L.background;
// Only what a person can progress now is numbered on their list (Ian, 20 Oct 2026: "Should it maybe ONLY include
// things we can logically progress"). A row gated on someone else - a review, test or coding task still open by
// another person, a query, a NOT YET merge, a To Do merge waiting on its test, or a hold the narrative names
// (item.waitRows) - moves out of the list into the lane's collapsed "Waiting on others", one entry per row, each
// naming who it waits on. A whole hand-written item can wait too (item.waitsOn). item.readyRows overrides the
// automatic gate for a row the person can do meanwhile, with the reason shown on the row.
const items = [], bgLanes = [];
let waitCount = 0;
// DO NOT START (Rupert, 19 Nov 2026): a row on such a card stays in its person's lane, marked "Held: do not start", but
// it is never numbered, never tallied (no capacity, no hero or day-cut minutes) and never a rider on anyone.
const DNS_CARDS = new Set((() => { try { return readJsonEarly('cards-by-version.json').items.filter(c => RR.isDoNotStart && RR.isDoNotStart(c)).map(c => Number(c.id)); } catch (e) { return []; } })());
const DNS_GATE = { on: 'DO NOT START', why: 'held: no time is planned for it', held: true };
let dnsCount = 0;
const selfOf = (who, key) => (FULL_NAMES.find(n => n.split(' ')[0] === who) || (key && / /.test(key) ? key : '') || who).split(' ')[0];
function gateOf(kind, x, self) {
  if (kind === 'mergesWaiting') return { on: x.tester || 'the tester', why: 'its test passes first; the tester moves this Merge task to Ready to Start' };
  if (kind === 'merges') {
    if (!x.blocked || x.state === 'To Do') return null;
    const o = othersIn(x.blocked, self);
    return o.length ? { on: o.join(', '), why: 'not mergeable until that work is closed' } : null;
  }
  if (kind === 'reviews') { const o = othersIn(x.flags, self); return o.length ? { on: o.join(', '), why: /Coding/.test(x.flags) ? 'coding is still open on the card' : 'a query on the card is still open' } : null; }
  if (kind === 'david' || kind === 'others') { const o = othersIn(x.blocked, self); return o.length ? { on: o.join(', '), why: 'coding or review is still open on the card' } : null; }
  return null;
}
// Predecessor links (30 Nov 2026: Neil's review 22771 had test 22766 as its Predecessor yet stayed numbered on his list).
// x.preds (export.ps1, from preds.json) holds every predecessor of the row's task (or, on a card row, of its card) that is
// not Done/Removed. Any one gates the row. Someone else's predecessor reads "David (test 22766)"; the person's own still
// gates - it is a sequence - but reads "after 22766", never "waits on" themselves (others first, so the label reads right).
function predGate(x, self) {
  const ps = [].concat((x && x.preds) || []).filter(p => p && p.id);
  if (!ps.length) return null;
  const others = [], mine = [], why = [];
  for (const p of ps) {
    const k = kindWord(String(p.kind || 'card'));
    if (p.who && p.who === self) mine.push(`after ${p.id}`);
    else others.push(`${FIRST[p.who] || p.who || 'nobody yet'} (${k} ${p.id})`);
    why.push(`${k} ${wi(p.id)}${p.card && +p.card !== +p.id ? ` on ${wi(p.card)}` : ''} (${short(String(p.title || ''), 48)}) is its Predecessor and is still ${esc(p.state || 'open')}`);
  }
  return { on: others.concat(mine).join(', '), why: why.join('; ') };
}
// the chain gate and the predecessor gate together: either alone gates the row; both name everyone
function bothGates(a, b) { return a && b ? { on: a.on + ', ' + b.on, why: a.why + '; ' + b.why } : a || b || null; }
const rowNote = (it, card) => it.rowNotes && it.rowNotes[card] ? ` <span class="row-why">— ${it.rowNotes[card]}</span>` : '';
// The size of each person's actionable queue, for the hero of the day: the estimate for their own role on each row
// they can progress now (review minutes for a review, test minutes for a test, a merge as MERGE_MINS), plus a
// hand-written item's "NNNm". Rows gated on someone else are not counted; they are recorded as riders instead.
let CUR_LANE = '';
const MERGE_MINS = 15, DAY_MINS = 450, UNESTIMATED = 60;   // DAY_MINS and UNESTIMATED as dayreview.js cuts a day
const load = {}, riders = [];
// a hand-written item's kind, from its opening words only (later text mentions other people's reviews and merges);
// the tester's items are tests unless they say otherwise
function unitOfText(t, who) {
  const h = plain(t).replace(/^(Called out|This week, \d of \d|Called out, \d of \d)\s*:\s*/i, '').slice(0, 48);
  if (/^(Documentation|Queries|Query|The query|Answer|Reply|Confirm|Reactivate|Fix|Coding|Your own coding|Move one)/i.test(h)) return 'item';
  if (/\breview/i.test(h)) return 'review';
  if (/\bmerge/i.test(h)) return 'merge';
  if (/\b(re-?)?test\b/i.test(h) || who === TESTER) return 'test';
  return 'item';
}
// mins null = no estimate (the day cut books it as UNESTIMATED, as dayreview.js does)
const num = v => v == null || v === '' || isNaN(+v) ? null : +v;
function rowEst(kind, x) {
  if (kind === 'reviews') return { unit: 'review', mins: num(x.cr), card: x.card };
  if (kind === 'david') return { unit: 'test', mins: num(x.mins), card: x.card };
  if (kind === 'merges' || kind === 'mergesWaiting') return { unit: 'merge', mins: MERGE_MINS, card: x.card };
  if (kind === 'rn') return { unit: 'release note', mins: null, card: x.card };
  return { unit: /^Test/i.test(x.kind || '') ? 'test' : 'item', mins: num(x.mins), card: x.card };
}
// every actionable row in running-order order (items render, and so tally, in data-seq order)
function tally(who, est) {
  (load[who] = load[who] || { rows: [] }).rows.push(Object.assign({ lane: CUR_LANE }, est));
}
/* ---------------- the work order held in Azure DevOps (card 25144; Rupert, 1 Dec 2026) ----------------
   Once the seed has run, each person's running order is their own open tasks in Backlog Priority order: order-values.json
   (written by release-runway-order.js just before the build) holds every open task's value. A queue's rows sort by the
   value of the person's task on each card, and the person's numbered items (data-seq) and their day's load follow the
   lowest value in each item. The narrative's lane placement and its `only` lists no longer set anyone's order; before the
   seed (no order-values.json, or seeded false) the page orders as it always did. */
const OV = (() => { try { return JSON.parse(fs.readFileSync('order-values.json', 'utf8').replace(/^\uFEFF/, '')); } catch (e) { return null; } })();
const ORDER_ON = !!(OV && OV.seeded);
const OV_KEY = new Map();                                  // "Full Name|card" -> the person's lowest task value on that card
if (ORDER_ON) for (const t of Object.values(OV.tasks || {})) { const k = t.who + '|' + t.card; if (!OV_KEY.has(k) || t.v < OV_KEY.get(k)) OV_KEY.set(k, t.v); }
const orderKey = (name, card) => {
  if (!ORDER_ON || !card) return Infinity;
  const v = OV_KEY.get(name + '|' + card); if (v != null) return v;
  const c = OV.cards && OV.cards[card]; return c != null ? c + 50 : Infinity;
};
// an item's owner label -> DevOps display name (an "others" queue names the person in full: "Pinder" -> David Pinder)
const LABEL_FULL = {};
for (const L of N.lanes) for (const it of L.items) if (it.queueFrom && / /.test(it.queueFrom[1] || '')) LABEL_FULL[it.who] = LABEL_FULL[it.who] || it.queueFrom[1];
const OPEN_WHO = [...new Set(open.map(t => t.who).filter(n => n && / /.test(n)))].sort();
const fullNameOf = who => who === TESTER ? TESTER_FULL : LABEL_FULL[who] || FULL_NAMES.find(n => n.split(' ')[0] === who) ||
  DEDICATED_FULL.find(n => n.split(' ')[0] === who) || OPEN_WHO.find(n => n.split(' ')[0] === who) || who;
const ITEM_KEYS = [];                                      // { id, who, key } per numbered item, for the re-sequencing
const wiIdsOf = s => [...String(s || '').matchAll(/class=['"]id wi['"]>(\d+)</g)].map(m => +m[1]);
// "Gone fishing" (22 Oct 2026): nobody of the four in on the plan's day - no running orders, so only the background lanes render
const FISH_DAY = DEDICATED_FULL.length > 0 && DEDICATED_FULL.every(f => !presence(f, N.planDate).in);
for (const L of N.lanes) {
  if (FISH_DAY && !isLedgerLane(L)) continue;
  CUR_LANE = L.rank;
  const rendered = [], waiting = [];
  for (const it of L.items) {
    const spec = Object.assign({}, it);
    const waitRows = [];
    const ownName = fullNameOf(it.who), itemCards = [];   // the cards of this item's numbered rows (ITEM_KEYS)
    if (it.queueFrom) {
      const [kind, key, filt] = it.queueFrom;           // e.g. ["reviews","Ian", {ver:"11.19"}]
      // "merges": the developer's Merge tasks in Ready to Start / In Progress (actionable now);
      // "mergesWaiting": their Merge tasks still To Do, each activated by a tester's finish
      let src = kind === 'reviews' ? D.reviews[key] : kind === 'david' ? D.davidTests : kind === 'others' ? (D.others[key] || []) : kind === 'rn' ? D.rnOnly
        : kind === 'merges' ? ((D.merges || {})[key] || []) : kind === 'mergesWaiting' ? ((D.mergesWaiting || {})[key] || []) : [];
      if (filt) src = src.filter(x => Object.entries(filt).every(([k, v]) => Array.isArray(v) ? v.includes(x[k]) : x[k] === v));
      if (it.exclude) src = src.filter(x => !it.exclude.includes(x.card));
      if (it.only) src = it.only.map(c => src.find(x => x.card === c)).filter(Boolean);
      // after the seed the rows follow the person's own tasks in DevOps order (card 25144), whatever the narrative's order
      if (ORDER_ON) src = src.map((x, i) => [x, i, orderKey(ownName, +x.card)]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(a => a[0]);
      const self = selfOf(it.who, key);
      const rowOf = x => kind === 'reviews' ? revRow(x) : kind === 'david' ? testRow(x) : kind === 'merges' || kind === 'mergesWaiting' ? mergeRow(x) : kind === 'rn' ? `${wi(x.card)} ${tags(x)}${short(x.title)} <em>${vl(x.ver)}${mk(x)} · ${x.drafted ? 'drafted' : 'WRITE'}</em>` : `${wi(x.card)} ${tags(x)}${short(x.title)} <em>${vl(x.ver)}${mk(x)} · ${esc(x.kind)}${x.mins ? ' · ' + x.mins + 'm' : ''}${x.kind === 'Test' && x.schema ? ' · SCHEMA: upgrade the test database first' : ''}${x.state === 'In Progress' ? ' · IN PROGRESS' : ''}${x.cardState === 'Queries' ? ' · card in Queries' : ''}</em>`;
      spec.queue = [];
      for (const x of src) {
        const dns = DNS_CARDS.has(Number(x.card));
        const forced = dns ? DNS_GATE : it.waitRows && it.waitRows[x.card];
        const ready = !dns && it.readyRows && it.readyRows[x.card];
        const g = forced ? forced : ready ? null : bothGates(gateOf(kind, x, self), predGate(x, self));
        if (dns) dnsCount++;
        const row = rowOf(x) + (ready ? ` <span class="row-why">— ${ready}</span>` : '') + rowNote(it, x.card);
        const est = rowEst(kind, x);
        if (g) waitRows.push({ card: x.card, row, g, unit: est.unit }); else { spec.queue.push(row); tally(it.who, est); itemCards.push(+x.card); }
      }
      if (!src.length && !spec.queue.length && it.queueAppend) spec.handWritten = true;   // NONE: a hand-written row list
      if (it.queueAppend) spec.queue = spec.queue.concat(it.queueAppend);
      const unit = kind === 'reviews' ? ' reviews' : kind === 'david' ? ' tests' : kind === 'merges' || kind === 'mergesWaiting' ? ' merges' : ' items';
      if (!spec.mins || /^\d+ (reviews|tests|merges|items)$/.test(spec.mins)) spec.mins = spec.queue.length + unit;
      // a list whose every row waits has nothing to progress: its rows are listed under "Waiting on others" alone
      if (!spec.queue.length && waitRows.length) spec.dropped = true;
    } else if (it.queueAppend) {
      // a hand-written row list needs no source: on 4 Oct one shipped rowless (and lost its reminder)
      // because rows used to render only behind a queueFrom
      spec.queue = it.queueAppend.slice();
    }
    // stale overrides are refused, like the needs claims: a hold or a row note on a card no longer in the list
    for (const [field, map] of [['waitRows', it.waitRows], ['readyRows', it.readyRows], ['rowNotes', it.rowNotes]]) for (const c of Object.keys(map || {})) {
      const inList = (spec.queue || []).some(r => new RegExp(`>${c}<`).test(r)) || waitRows.some(w => String(w.card) === c);
      if (!inList) { console.error(`REFUSING TO WRITE: ${it.id}.${field} names ${c}, which is not in its list any more`); process.exit(2); }
    }
    const waitsOn = it.waitsOn;
    delete spec.queueFrom; delete spec.exclude; delete spec.only; delete spec.queueAppend; delete spec.waitRows; delete spec.readyRows; delete spec.rowNotes; delete spec.waitsOn; delete spec.needs;
    if (!spec.dropped) {
      if (waitsOn) spec.waits = waitsOn;
      spec.remind = reminderFor(spec);
      (waitsOn ? waiting : rendered).push(item(spec));
      if (!waitsOn) {
        const cs = itemCards.concat(wiIdsOf(it.what), (it.queueAppend || []).flatMap(wiIdsOf));
        ITEM_KEYS.push({ id: it.id, who: it.who, key: cs.reduce((m, c) => Math.min(m, orderKey(ownName, c)), Infinity) });
      }
      // a waiting item names its own task after the card ("16934 ...: your Merge task (held)"), so read all of it
      if (waitsOn && waitsOn.held) waitCount++;
      else if (waitsOn) { waitCount++; const w = plain(it.what); riders.push({ who: it.who, on: waitsOn.on, unit: /your (Merge|merge)/.test(w) ? 'merge' : /your (review|Code Review)/i.test(w) ? 'review' : /your (re-?test|test)/i.test(w) ? 'test' : unitOfText(it.what, it.who) }); }
      else if (!it.queueFrom || spec.handWritten) {
        const mm = /^(\d+)\s*m\b/.exec(String(it.mins || ''));
        tally(it.who, { unit: unitOfText(it.what, it.who), mins: mm ? +mm[1] : null, card: (/class=['"]id wi['"]>(\d+)</.exec(it.what) || [])[1] });
      }
    }
    for (const w of waitRows) if (!w.g.held) riders.push({ who: it.who, on: w.g.on, unit: w.unit });
    const seen = {};
    for (const w of waitRows) {
      let wid = `${it.id}-w${w.card}`; if (seen[wid]) wid += '-' + (++seen[wid]); else seen[wid] = 1;
      const wspec = { id: wid, who: it.who, what: w.row, waits: w.g, queue: null };
      wspec.remind = reminderFor(wspec);
      waiting.push(item(wspec));
      waitCount++;
    }
  }
  (isLedgerLane(L) ? bgLanes : items).push(lane(L.rank, L.title, L.sub, rendered, L.colour, L.subList, waiting));
}
// after the seed: renumber each person's items (data-seq) and their day's load in DevOps order (card 25144); an item with
// no valued task keeps its place after the valued ones, in page order
if (ORDER_ON) {
  const reSeq = {};
  for (const who of [...new Set(ITEM_KEYS.map(k => k.who))]) {
    ITEM_KEYS.filter(k => k.who === who).map((k, i) => [k, i]).sort((a, b) => a[0].key - b[0].key || a[1] - b[1]).forEach(([k], i) => { reSeq[k.id] = i + 1; });
  }
  const escRe = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const list of [items, bgLanes]) for (let n = 0; n < list.length; n++) for (const [id, sq] of Object.entries(reSeq)) {
    list[n] = list[n].replace(new RegExp('data-seq="\\d+"([^>]*>\\s*<input class="tick" type="checkbox" id="' + escRe(id) + '")'), 'data-seq="' + sq + '"$1');
  }
  for (const who of Object.keys(load)) {
    const nm = fullNameOf(who);
    load[who].rows = load[who].rows.map((r, i) => [r, i, orderKey(nm, +r.card)]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(a => a[0]);
  }
  console.log('work order (card 25144): running orders follow Backlog Priority in DevOps for ' + Object.keys(load).length + ' people');
} else console.log('work order (card 25144): not seeded yet - running orders follow the page');
console.log('waiting on others: ' + waitCount + ' entries moved out of the running orders' + (dnsCount ? ` (${dnsCount} of them held: DO NOT START)` : ''));

/* ---------------- hero of the day (Rupert, 20 Oct 2026) ----------------
   A positive framing of who holds the most priority work: one or two short sentences under the masthead lead. The
   mascot rotates by day and the wording rotates when the same person was hero the working day before (hero.json beside
   this script keeps the history; it is written only when it exists, so fixture builds leave nothing behind). */
// The hero is whoever UNBLOCKS the most of other people's work (Rupert, 20 Oct 2026: "who is the main blocker or has
// the most priority work"; a queue-size basis either always named the tester's backlog or, cut at a day, made everyone
// equal). Count, per dedicated person in today, the other people's "Waiting on others" entries on this page that name
// them (Paul's own waits are excluded: his questions are backlog, not the day's work). Ties break on their called-out
// (P0) items they can move now, then on today's slice of their running order in real minutes (a day cut as dayreview.js
// cuts it, the tester at his pace). Clear lead: at least HERO_LEAD_N more unblocked items than the next person, or
// HERO_LEAD x as many; otherwise no line.
const HERO_LEAD = 1.25, HERO_LEAD_N = 2;
const HERO_ICONS = ['hero-cape', 'hero-juggle', 'hero-surf', 'hero-sprint', 'hero-mountain'];
// (name, what, k, forWhom, first, verb) - what: "reviews" / "tests" / "work"; first: "the 22110 review" or ''
const HERO_PHRASES = [
  (n, what, k, forWhom, first, v) => [`Hero of the day: ${n}, whose ${what} ${v[0]} ${k} items for ${forWhom}${first ? ` (${first} first)` : ''}.`, `Help ${n} out: pick up anything handed back first.`],
  (n, what, k, forWhom, first, v) => [`Hero of the day: ${n}, with ${k} items for ${forWhom} waiting on ${n}'s ${what}${first ? ` (${first} first)` : ''}.`, `Give whatever ${n} hands back first call.`],
  (n, what, k, forWhom, first, v) => [`Hero of the day: ${n}, whose ${what} ${v[1]} ${k} items for ${forWhom}${first ? ` (${first} first)` : ''}.`, `Clear what ${n} hands back first.`],
  (n, what, k, forWhom, first, v) => [`Hero of the day: ${n}, leading the way: ${k} items for ${forWhom} move once ${n}'s ${what} ${v[2]} done${first ? ` (${first} first)` : ''}.`, `Back ${n} up by picking up anything handed back first.`]
];
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : (w.endsWith('s') ? 'es' : 's')}`;
let heroHtml = '', HERO = null;
{
  const pace = +N.testerPace || DAY_MINS;
  const names = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  const peopleOn = new Set(N.people.map(p => p.key));
  // The chain count (Rupert, 20 Oct 2026): for each card on a person's actionable list, the OTHER people's open tasks
  // downstream of their own step in Coding -> Code Review -> Test -> Merge on that card, To Do included (To Do is on
  // nobody's list, which is why counting "Waiting on others" entries saw almost nothing). Docs and release notes are
  // not gated by the chain, so they never count. Each downstream task counts once, for the earliest blocker on its card
  // among the candidates; the person's own tasks and Paul's (Copilot Coding) never count.
  const STAGE = k => /^(Coding|Compile)\b/i.test(k) ? 1 : /^Code Review\b/i.test(k) ? 2 : /^(Test|Preliminary)/i.test(k) ? 3 : MERGE_RE.test(k) ? 4 : 0;
  const fullOf = w => FULL_NAMES.find(n => n.split(' ')[0] === w) || w;
  const LABEL = { 'David Pinder': 'David P', 'Chris Weeks': 'Chris W', 'Christopher Li': 'Chris Li' };
  const labelOf = full => LABEL[full] || String(full).split(' ')[0];
  const credit = new Map();                       // task id -> { who, stage }
  for (const w of DEDICATED.filter(w => w !== 'Paul' && !OFF_TODAY.includes(w) && load[w])) {
    const me = fullOf(w);
    for (const c of new Set(load[w].rows.map(r => String(r.card || '')).filter(Boolean))) {
      const mine = open.filter(t => t.p === c && t.who === me && STAGE(t.kind));
      if (!mine.length) continue;
      const at = Math.min(...mine.map(t => STAGE(t.kind)));
      for (const t of open) {
        if (t.p !== c || !t.who || t.who === me || t.who === 'Copilot Coding' || !(STAGE(t.kind) > at)) continue;
        const prev = credit.get(t.id);
        if (!prev || at < prev.stage) credit.set(t.id, { who: w, stage: at, task: t });
      }
    }
  }
  const chainOf = w => [...credit.values()].filter(x => x.who === w).map(x => x.task);
  const cands = DEDICATED.filter(w => w !== 'Paul' && !OFF_TODAY.includes(w) && peopleOn.has(w) && load[w]).map(who => {
    const all = load[who].rows;
    // today's slice, for the tie-break only
    const cap = who === TESTER ? pace : DAY_MINS; let used = 0; const slice = [];
    for (const r of all) { if (used >= cap) break; slice.push(r); used += r.mins == null ? UNESTIMATED : r.mins; }
    const unblocks = chainOf(who).map(t => ({ who: labelOf(t.who), id: t.id, card: t.p }));
    return { who, rows: all, slice, unblocks, n: unblocks.length, p0: all.filter(r => r.lane === 'P0').length,
      mins: who === TESTER ? Math.round(used * DAY_MINS / pace) : used };
  }).sort((a, b) => b.n - a.n || b.p0 - a.p0 || b.mins - a.mins);
  const [top, next] = cands;
  const nextN = next ? next.n : 0;
  console.log('hero contest (other people open tasks downstream in the chain; P0 items; today in real minutes): ' + (cands.map(c => `${c.who} ${c.n}/${c.p0}/${c.mins}`).join(', ') || 'nobody'));
  if (top && top.n > 0 && (top.n >= nextN + HERO_LEAD_N || top.n >= HERO_LEAD * nextN)) HERO = top;
  else if (top) console.log(`no hero of the day: ${top.who} unblocks ${top.n}, ${next ? next.who + ' ' + nextN : 'nobody else'} - no clear lead (2 more or 25% more)`);
  // history, phrasing and icon
  const histFile = fs.existsSync('hero.json') ? 'hero.json' : null;
  const hist = histFile ? JSON.parse(fs.readFileSync(histFile, 'utf8').replace(/^﻿/, '')) : { history: [] };
  hist.history = (hist.history || []).filter(h => h && h.date);
  const sameDay = hist.history.find(h => h.date === N.planDate);
  const prev = hist.history.filter(h => h.date < N.planDate).sort((a, b) => a.date.localeCompare(b.date)).pop();
  const dayNo = Math.round(Date.parse(N.planDate + 'T12:00:00Z') / 864e5);
  const icon = HERO_ICONS[dayNo % HERO_ICONS.length];
  if (HERO) {
    let phrase = 0;
    if (sameDay && sameDay.who === HERO.who && Number.isInteger(sameDay.phrase)) phrase = sameDay.phrase;          // a refresh keeps the day's wording
    else if (prev && prev.who === HERO.who && Number.isInteger(prev.phrase)) phrase = (prev.phrase + 1) % HERO_PHRASES.length;
    // what they unblock with: the kind most of their actionable rows are ("reviews"), else "work"
    const units = {}; for (const r of HERO.rows) units[r.unit] = (units[r.unit] || 0) + 1;
    const [mainUnit] = Object.entries(units).sort((a, b) => b[1] - a[1])[0];
    const what = mainUnit === 'item' || mainUnit === 'release note' ? 'work' : mainUnit + 's';
    const verbs = what === 'work' ? ['unblocks', 'frees up', 'is'] : ['unblock', 'free up', 'are'];
    // most-waiting first: "David and Joe"
    const byWho = {}; for (const u of HERO.unblocks) byWho[u.who] = (byWho[u.who] || 0) + 1;
    const whoList = Object.entries(byWho).sort((a, b) => b[1] - a[1]).map(([w]) => w);
    const forWhom = whoList.length > 3 ? whoList.slice(0, 3).join(', ') + ' and others' : names(whoList);
    // their first item today, by card, when it has one
    const f = HERO.rows[0];
    const first = f && f.card && f.unit !== 'item' ? `the <span class="id wi">${f.card}</span> ${f.unit}` : '';
    // Paul as helper: only a fact the cards show (paul-help.json, from today's Copilot Coding fix comments on the
    // hero's own cards); anything less certain is left out
    let help = '';
    if (fs.existsSync('paul-help.json')) {
      const PH = JSON.parse(fs.readFileSync('paul-help.json', 'utf8').replace(/^﻿/, ''));
      const mine = (PH.date === N.planDate ? PH.cards || [] : []).filter(c => HERO.rows.some(r => +r.card === +c));
      if (mine.length && PH.verb) help = ` Paul has already ${PH.verb} ${mine.length} of ${mine.length === 1 ? 'them' : 'these'}.`;
    }
    const s = HERO_PHRASES[phrase](esc(N.ownerLabel[HERO.who] || HERO.who), what, HERO.n, esc(forWhom), first, verbs);
    // the Paul fact, when there is one, replaces the second sentence: two sentences at most
    const sentences = help ? [s[0], help.trim()] : s;
    HERO = Object.assign(HERO, { phrase, icon, text: sentences.join(' ') });
    heroHtml = `
    <div class="hero" data-hero="${HERO.who}" data-unblocks="${HERO.n}" data-next="${nextN}" data-tasks="${HERO.unblocks.map(u => u.id).join(',')}">${mascot(icon, 'mascot-hero')}<p class="hero-line">${sentences.join(' ')}</p></div>`;
    console.log(`hero of the day: ${HERO.who} (unblocks ${HERO.n} vs ${next ? next.who + ' ' + nextN : 'nobody'}), phrase ${phrase}, icon ${icon}: ${plain(HERO.text)}`);
  }
  // Paul's catching up: many handed-back tasks AND someone's work waits on him
  const onPaul = riders.filter(r => r.who !== 'Paul' && /(^|[ ,(])Paul\b/.test(String(r.on))).length;
  if (PAUL && (PAUL.handedBack || 0) >= PAUL_BUSY && onPaul) {
    heroHtml += `
    <div class="hero hero-paul">${mascot('paul-robot', 'mascot-paul')}<p class="paul-catchup">Paul's catching up: ${PAUL.handedBack} handed-back tasks in his queue.</p></div>`;
    console.log(`Paul's catching up: ${PAUL.handedBack} handed back, ${onPaul} waiting entries on him`);
  }
  if (histFile) {
    // the hero's actionable cards, for the paul-help.json check (today's Copilot Coding comments on them)
    fs.writeFileSync('hero-cards.json', JSON.stringify({ date: N.planDate, who: HERO ? HERO.who : null, cards: HERO ? [...new Set(HERO.rows.map(r => +r.card))].filter(Boolean) : [] }));
    hist.history =hist.history.filter(h => h.date !== N.planDate).concat([{ date: N.planDate, who: HERO ? HERO.who : null, phrase: HERO ? HERO.phrase : null, icon: HERO ? HERO.icon : null, at: BUILT.toISOString() }])
      .sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
    fs.writeFileSync(histFile, JSON.stringify(hist, null, 2));
  }
}

// The masthead thesis is cut to its lead (Rupert, 20 Oct: "a lot of text before the what-to-do content"):
// narrative.thesisLead when the day's narrative gives one, else the opening <strong>…</strong> headline, else the
// first sentence whose tags all close. The rest sits behind a "More about today" toggle, unchanged.
function splitThesis(t, lead) {
  t = String(t || '').trim();
  if (lead) return [String(lead), t];
  const balanced = s => { const st = []; for (const m of s.matchAll(/<(\/?)([a-zA-Z0-9]+)[^>]*?(\/?)>/g)) { if (m[3] || /^(br|img|input|wbr)$/i.test(m[2])) continue; if (m[1]) { if (st.pop() !== m[2].toLowerCase()) return false; } else st.push(m[2].toLowerCase()); } return !st.length; };
  const strong = /^<strong>[\s\S]*?<\/strong>/.exec(t);
  if (strong && strong[0].length <= 320) return [strong[0], t.slice(strong[0].length).trim()];
  for (const m of t.matchAll(/[.!?](?=\s+[A-Z<])/g)) {
    const head = t.slice(0, m.index + 1);
    if (head.length > 320) break;
    if (balanced(head)) return [head, t.slice(m.index + 1).trim()];
  }
  return [t, ''];
}
const [thesisLead, thesisRest] = splitThesis(N.thesis, N.thesisLead);
const thesisMore = thesisRest ? `
    <details class="thesis-more">
      <summary>More about today</summary>
      <p class="thesis">${thesisRest}</p>
    </details>` : '';

// the first five names are the core row; Paul joins it (his chip carries his robot, decoration only)
const chipOf = p => `<button class="chip${p.small ? ' sm' : ''}${p.icon ? ' chip-icon' : ''}" type="button" data-filter="${p.key}" aria-pressed="false">${p.icon ? mascot(p.icon, 'mascot-chip') : ''}${p.label}</button>`;
const isCore = (p, i) => i < 5 || p.key === 'Paul';
const coreChips = N.people.filter(isCore).map(chipOf).join('\n        '), otherChips = N.people.filter((p, i) => !isCore(p, i)).map(chipOf).join('\n        ');
const tiles = N.tiles.map(t => `
      <div class="con${t.bind ? ' is-bind' : ''} filterable" data-who="${t.who}">
        <span class="con-who">${t.label}</span>
        <span class="con-n">${t.n}</span>
        <span class="con-what">${t.what}</span>
      </div>`).join('');
/* ---------------- where each release stands ----------------
   Every open card per Coding Version (Rupert, 29 Sep: "count tasks, including To Do tasks"): how many
   are Features and Bugs, how many still have coding, testing, docs or release notes outstanding, and
   who holds the most estimated time on the release. Only tests and reviews carry estimates, so the
   critical path is measured in those; coding has no estimate and is counted, not timed.
   The rows are the live versions from the config plus a "Next release" row for the placeholder cards
   (coded against the schema branch, release chosen when the Merge task is completed). */
const REL_VERS = N.releases || RR.versions.concat(RR.placeholder);
const DEVS = N.devs || ['Neil Cumpstey', 'Ian Woodcock', 'Joe Fisk', 'Copilot Coding'];
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
function releaseStatus() {
  const cards = readJson('cards-by-version.json').items;
  const tasks = readJson('open-tasks.json').items;
  const est = new Map(readJson('est.json').items.map(x => [x.id, { test: x.fields['Custom.EstimatedTestMins'], cr: x.fields['Custom.EstimatedCodeReviewMins'] }]));
  const kindOf = t => String(t.fields['System.Title']).split(' - ')[0];
  const whoOf = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName : '';
  const cat = t => {
    const k = kindOf(t);
    if (/^Test\b/i.test(k)) return 'test';
    if (/^(Update release notes|Internal Release Notes)/i.test(k)) return 'notes';
    if (/^(Documentation|Update Procedure Guides)/i.test(k)) return 'docs';
    if (MERGE_RE.test(k)) return 'merge';                     // the developer's step after the test (5 Oct)
    if (/^(Coding|Code Review|Compile|Add to schema|Review ARNIE|Merge Schema)/i.test(k)) return 'code';
    if (/^(Queries|Query|Spec Review|Review suggested|RHW|Arrange|Discuss)/i.test(k)) return 'ask';
    return DEVS.includes(whoOf(t)) ? 'code' : 'ask';          // a send-back or investigation on a developer is coding
  };
  // first names, except where two people share one (David Fogarty / David Pinder)
  const FULL = Object.assign({ 'Copilot Coding': 'Cocoder', 'David Pinder': 'David P', 'Chris Weeks': 'Chris W', 'Christopher Li': 'Chris Li' }, N.labels || {});
  const label = full => !full ? 'unassigned' : (FULL[full] || full.split(' ')[0]);
  return REL_VERS.map(v => {
    const onRow = c => RR.isPlaceholder(v) ? RR.isPlaceholder(c.fields['Custom.CodingVersion']) : c.fields['Custom.CodingVersion'] === v;
    const cs = cards.filter(c => onRow(c) && !['Done', 'Removed'].includes(c.fields['System.State']));
    const byCard = new Map(cs.map(c => [c.id, []]));
    for (const t of tasks) { const p = t.fields['System.Parent']; if (byCard.has(p)) byCard.get(p).push(t); }
    const has = (id, k) => byCard.get(id).some(t => cat(t) === k);
    const count = k => cs.filter(c => has(c.id, k)).length;
    const schemaTag = c => /(^|;)\s*SchemaChange\s*(;|$)/i.test(String(c.fields['System.Tags'] || ''));
    // merges outstanding: Merge tasks still open (To Do included); split by whether they are actionable
    // now (Ready to Start / In Progress) or still wait on a test, and how many carry a schema step
    const mergeCards = cs.filter(c => has(c.id, 'merge'));
    const mergeReady = mergeCards.filter(c => byCard.get(c.id).some(t => cat(t) === 'merge' && ['Ready to Start', 'In Progress'].includes(t.fields['System.State'])));
    const mergeSchema = mergeCards.filter(schemaTag);
    // awaiting release: tested, only the merge (and perhaps a release note) left
    const awaiting = mergeCards.filter(c => byCard.get(c.id).every(t => ['merge', 'notes'].includes(cat(t))));
    const holders = {};
    for (const c of awaiting) for (const t of byCard.get(c.id)) if (cat(t) === 'merge') { const w = label(whoOf(t)); holders[w] = holders[w] || []; holders[w].push(c.id); }
    const notStarted = cs.filter(c => byCard.get(c.id).length === 0 && c.fields['System.State'] !== 'In Progress');
    const idle = cs.filter(c => byCard.get(c.id).length === 0 && c.fields['System.State'] === 'In Progress').map(c => c.id);
    // a DO NOT START card (19 Nov 2026) is listed and counted as held, but its estimates are on nobody's critical path
    const held = cs.filter(c => RR.isDoNotStart && RR.isDoNotStart(c)).map(c => c.id);
    const time = {};
    for (const [id, ts] of byCard) if (!held.includes(id)) for (const t of ts) {
      const k = kindOf(t), e = est.get(id) || {};
      const isTest = /^Test\b/i.test(k);
      const m = isTest ? e.test : /^Code Review/i.test(k) ? e.cr : null;
      if (!m) continue;
      const w = label(whoOf(t));
      time[w] = time[w] || { mins: 0, test: 0, cr: 0 };
      time[w].mins += m; time[w][isTest ? 'test' : 'cr'] += m;
    }
    // the critical path is a person: work nobody holds yet is reported, not ranked
    const unowned = time.unassigned || { mins: 0 };
    const ranked = Object.entries(time).filter(([w]) => w !== 'unassigned').sort((a, b) => b[1].mins - a[1].mins);
    return {
      unownedMins: unowned.mins,
      v, cards: cs.length, tasks: [...byCard.values()].reduce((s, ts) => s + ts.length, 0),
      feat: cs.filter(c => c.fields['System.WorkItemType'] === 'Product Backlog Item').length,
      bugs: cs.filter(c => c.fields['System.WorkItemType'] === 'Bug').length,
      code: count('code') + notStarted.length, notStarted: notStarted.length,
      test: count('test'), merges: mergeCards.length, mergesReady: mergeReady.length, mergesSchema: mergeSchema.length,
      awaiting: awaiting.map(c => c.id), holders, held,
      docs: count('docs'), notes: count('notes'), idle, ranked
    };
  });
}
const REL = releaseStatus();
const hrs = m => (m >= 600 ? Math.round(m / 60) : Math.round(m / 30) / 2) + ' h';
const cpCell = r => {
  if (!r.ranked.length) return '<span class="c">no estimated work</span>';
  const [w, t] = r.ranked[0];
  const next = r.ranked[1] ? ` <small>· then ${esc(r.ranked[1][0])} ${hrs(r.ranked[1][1].mins)}</small>` : '';
  return `<b>${esc(w)}</b> ${hrs(t.mins)} of ${t.test >= t.cr ? 'testing' : 'reviews'}${next}`;
};
const relRows = REL.map(r => `
          <tr>
            <th scope="row">${vl(r.v)}</th><td>${r.cards}${r.held.length ? ` <small>· ${r.held.length} held: do not start</small>` : ''}</td><td>${r.feat}</td><td>${r.bugs}</td>
            <td>${r.code}${r.notStarted ? ` <small>· ${r.notStarted} not started</small>` : ''}</td><td>${r.test}</td><td>${r.merges}${r.mergesReady || r.mergesSchema ? ` <small>· ${[r.mergesReady ? r.mergesReady + ' ready' : '', r.mergesSchema ? r.mergesSchema + ' schema' : ''].filter(Boolean).join(', ')}</small>` : ''}</td><td>${r.docs}</td><td>${r.notes}</td><td>${r.tasks}</td>
            <td class="cp">${cpCell(r)}</td>
          </tr>`).join('');
const idleAll = REL.flatMap(r => r.idle);
const heldAll = REL.filter(r => r.held.length).map(r => `${vl(r.v)} ${r.held.map(wi).join(' ')}`);
const unowned = REL.filter(r => r.unownedMins).map(r => `${vl(r.v)} ${hrs(r.unownedMins)}`);
const awaitingAll = REL.filter(r => r.awaiting.length).map(r => `${vl(r.v)}: ${Object.entries(r.holders).map(([w, ids]) => `${esc(w)} ${ids.map(wi).join(' ')}`).join(', ')}`);
const relNote = (N.releaseNote ? N.releaseNote + ' ' : '') +
  (idleAll.length ? `In Progress with nothing open — close it or give it a task: ${idleAll.map(wi).join(' ')}. ` : '') +
  (unowned.length ? `Reviews with no reviewer named yet, left out of the critical path: ${unowned.join(', ')}. ` : '') +
  (heldAll.length ? `Held, DO NOT START — listed, but no time planned and left out of the critical path: ${heldAll.join('; ')}. ` : '') +
  (awaitingAll.length ? `Awaiting release — tested, only the developer's merge left — ${awaitingAll.join('; ')}. ` : '') +
  'A card counts once under each kind of work it still has open, To Do tasks included. "Merges" is the developer\'s Merge-after-testing task, the step that completes the pull request once the test passes (since 5 Oct, a pull request is completed only after testing); "ready" ones are on the developer\'s list now, the rest wait on a test, and a "schema" one must have its migration step on the release branch before it is completed. The critical path is whoever holds the most estimated test and review time on that release — coding has no estimate, so it is counted, not timed.';
console.log('release status: ' + REL.map(r => `${RR.label(r.v)} ${r.cards} cards (${r.feat}F/${r.bugs}B) code ${r.code} [${r.notStarted} not started] test ${r.test} merges ${r.merges} [${r.mergesReady} ready, ${r.mergesSchema} schema] awaiting release ${r.awaiting.length} docs ${r.docs} notes ${r.notes} tasks ${r.tasks} · cp ${r.ranked.slice(0, 3).map(([w, t]) => w + ' ' + Math.round(t.mins / 60) + 'h').join(', ')}`).join('\n  '));
console.log('awaiting release: ' + (awaitingAll.length ? awaitingAll.map(s => s.replace(/<[^>]+>/g, '')).join(' | ') : 'none'));

/* ---------------- release progress (Rupert, 22 Oct 2026) ----------------
   One horizontal stacked bar per release row, with "% closed (N of M)": every card with that Coding Version, Done
   included. The cards come from release-progress.json (gather.ps1's fourth query: open AND Done cards, with the Area
   path and closed date) and fall back to cards-by-version.json; the stage of an open card is read from its open tasks
   in the skill's order: Coding / Code Review (or a question or no task yet) = development, else Test = testing, else
   Merge = awaiting merge, else docs / release notes only. Testing is split by the card's Area path into at most five
   buckets. Nothing here feeds ranking or lanes. A projected finish date is deliberately left out until the pace
   history can be trusted. */
const AREA_BUCKETS = [
  { key: 'desk', label: 'NCompass desktop & tools' },
  { key: 'any', label: 'Anywhere & API', re: /\\(Anywhere|API)(\\|$)/i },
  { key: 'sync', label: 'Sync Tool', re: /\\Sync Tool(\\|$)/i },
  { key: 'ncm', label: 'NCM', re: /\\NCM(\\|$)/i },
  { key: 'was', label: 'WaS', re: /\\WAS(\\|$)/i }
];
const bucketOf = area => (AREA_BUCKETS.find(b => b.re && b.re.test(String(area || ''))) || AREA_BUCKETS[0]).key;
const STAGES = [
  { key: 'done', label: 'Done' },
  { key: 'docs', label: 'Docs / release notes only' },
  { key: 'merge', label: 'Awaiting merge' },
  ...AREA_BUCKETS.map(b => ({ key: 'test-' + b.key, label: 'Testing: ' + b.label, test: true, short: b.label })),
  { key: 'dev', label: 'Development' }
];
function releaseProgress() {
  const fld = (c, f, top) => (c.fields && c.fields[f] !== undefined ? c.fields[f] : c[top]);
  const cbv = readJson('cards-by-version.json').items;
  const prog = fs.existsSync('release-progress.json') ? readJson('release-progress.json').items : null;
  // one card per id: release-progress (read a little later, with the Area path) wins over cards-by-version
  const byId = new Map();
  for (const c of cbv) byId.set(c.id, { id: c.id, ver: fld(c, 'Custom.CodingVersion', 'codingVersion'), state: fld(c, 'System.State', 'state'), area: '' });
  for (const c of prog || []) byId.set(c.id, { id: c.id, ver: fld(c, 'Custom.CodingVersion', 'codingVersion'), state: fld(c, 'System.State', 'state'), area: fld(c, 'System.AreaPath', 'areaPath') || '' });
  const tasks = readJson('open-tasks.json').items;
  const kids = new Map();
  for (const t of tasks) { const p = t.fields['System.Parent']; if (!kids.has(p)) kids.set(p, []); kids.get(p).push(String(t.fields['System.Title']).split(' - ')[0]); }
  const stageOf = c => {
    if (c.state === 'Done') return 'done';
    const ks = kids.get(c.id) || [];
    const is = re => ks.some(k => re.test(k));
    if (!ks.length) return c.state === 'In Progress' || c.state === 'Procedure Guides Only' ? 'docs' : 'dev';   // nothing open: never started, or only closing left
    if (is(/^(Coding|Code Review|Compile|Add to schema|Review ARNIE|Merge Schema|Queries|Query|Spec Review|Review suggested)/i)) return 'dev';
    if (is(/^Test\b/i)) return 'test-' + bucketOf(c.area);
    if (is(MERGE_RE)) return 'merge';
    if (ks.every(k => /^(Update release notes|Internal Release Notes|Documentation|Update Procedure Guides)/i.test(k))) return 'docs';
    return 'dev';                                       // a send-back or investigation: still development
  };
  // "+N closed" from the day review's events (day-events.json beside this script), when it is for a day before the plan
  let ev = null;
  try { if (fs.existsSync('day-events.json')) { const E = readJson('day-events.json'); if (isoOk(E.day) && E.day < N.planDate) ev = E; } } catch (e) {}
  const closedOn = ev ? new Set((ev.closed || []).filter(x => /^(Bug|Product Backlog Item)$/.test(x.type || '')).map(x => x.id)) : new Set();
  return REL_VERS.map(v => {
    const onRow = c => RR.isPlaceholder(v) ? RR.isPlaceholder(c.ver) : c.ver === v;
    const cs = [...byId.values()].filter(c => onRow(c) && c.state !== 'Removed');
    const n = Object.fromEntries(STAGES.map(s => [s.key, 0]));
    let idle = 0;
    for (const c of cs) { const s = stageOf(c); n[s]++; if (s === 'docs' && !(kids.get(c.id) || []).length && c.state === 'In Progress') idle++; }
    const total = cs.length, done = n.done;
    return { v, total, done, pct: total ? Math.round(done / total * 100) : 0, n, idle, closedToday: cs.filter(c => closedOn.has(c.id)).length, day: ev ? ev.day : null, areas: !!prog };
  });
}
const PROG = releaseProgress();
console.log('release progress: ' + PROG.map(p => `${RR.label(p.v)} ${p.pct}% (${p.done} of ${p.total})${p.closedToday ? ' +' + p.closedToday : ''} [${STAGES.map(s => s.key + ' ' + p.n[s.key]).filter(x => !/ 0$/.test(x)).join(', ')}]`).join(' | '));
const progLegend = `
      <ul class="prog-legend" aria-label="What the colours mean">
        ${STAGES.filter(s => !s.test).slice(0, 3).map(s => `<li><span class="sw sw-${s.key}" aria-hidden="true"></span>${s.label}</li>`).join('')}
        <li class="prog-legend-test"><span class="prog-legend-k">Testing, by area:</span> ${AREA_BUCKETS.map(b => `<span class="lg"><span class="sw sw-test-${b.key}" aria-hidden="true"></span>${escA(b.label)}</span>`).join(' ')}</li>
        <li><span class="sw sw-dev" aria-hidden="true"></span>Development (coding, review, questions)</li>
      </ul>`;
const progRows = PROG.map(p => {
  const name = vl(p.v);
  if (!p.total) return `
      <div class="prog-row is-empty" data-release="${escA(RR.label(p.v))}" data-total="0" data-done="0" data-pct="0">
        <div class="prog-head"><span class="prog-rel">${name}</span><span class="prog-none">No cards with this Coding Version.</span></div>
      </div>`;
  const testN = AREA_BUCKETS.reduce((s, b) => s + p.n['test-' + b.key], 0);
  const tip = s => `${s.label}: ${p.n[s.key]} ${p.n[s.key] === 1 ? 'card' : 'cards'}${s.key === 'docs' && p.idle ? ` (${p.idle} In Progress with nothing open)` : ''}`;
  const segs = STAGES.filter(s => p.n[s.key]).map(s => `<span class="seg seg-${s.key}" role="img" tabindex="0" style="flex-grow:${p.n[s.key]}" data-seg="${s.key}" data-n="${p.n[s.key]}" aria-label="${escA(tip(s))}" data-tip="${escA(tip(s))}"></span>`).join('');
  const key = [['Done', p.n.done], ['docs / RN', p.n.docs], ['awaiting merge', p.n.merge], ['testing', testN], ['development', p.n.dev]].map(([l, x]) => `${l} ${x}`).join(' · ');
  const areaKey = testN ? ` <span class="prog-areas">(testing: ${AREA_BUCKETS.filter(b => p.n['test-' + b.key]).map(b => `${escA(b.label)} ${p.n['test-' + b.key]}`).join(', ')})</span>` : '';
  const today = p.closedToday ? `<span class="prog-today">+${p.closedToday} closed ${dayLabel(p.day)}</span>` : '';
  return `
      <div class="prog-row" data-release="${escA(RR.label(p.v))}" data-total="${p.total}" data-done="${p.done}" data-pct="${p.pct}">
        <div class="prog-head"><span class="prog-rel">${name}</span><span class="prog-pct">${p.pct}%</span><span class="prog-of">closed (${p.done} of ${p.total})</span>${today}</div>
        <div class="prog-bar" role="group" aria-label="${escA(RR.label(p.v))} by stage">${segs}</div>
        <p class="prog-key">${key}${areaKey}</p>
      </div>`;
}).join('');
const progTable = `
      <details class="prog-table">
        <summary>Show the numbers as a table</summary>
        <div class="relstat-scroll">
          <table class="relstat prog-tbl">
            <thead><tr><th scope="col">Release</th><th scope="col">% closed</th>${STAGES.map(s => `<th scope="col">${s.test ? 'Testing: ' + s.short : s.label}</th>`).join('')}<th scope="col">All cards</th></tr></thead>
            <tbody>${PROG.map(p => `<tr><th scope="row" class="pt-rel">${vl(p.v)}</th><td>${p.total ? p.pct + '%' : '–'}</td>${STAGES.map(s => `<td>${p.n[s.key]}</td>`).join('')}<td>${p.total}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </details>`;
const progHtml = `
    <div class="relprog" aria-label="Release progress">${progLegend}${progRows}${progTable}
      <p class="relstat-note">"% closed" counts every card with that Coding Version, Done included${PROG.some(p => p.areas) ? '' : ' (Area paths were not gathered, so testing shows as one area)'}. A card counts once, at its earliest open stage.${PROG.some(p => p.day) ? ` "+N closed" is from the day review of ${dayLabel(PROG.find(p => p.day).day)}.` : ''}</p>
    </div>`;

/* ---------------- who's in (Rupert, 22 Oct 2026) ----------------
   A strip under the masthead: one avatar per dedicated person, greyed with a reason badge when the steering file has them
   off on the plan's day (🏠 not a working day, 🏖️ holiday, 🤒 sick, 🎓 training or customer site); "Skeleton crew" when two
   or more of the four are off, naming who is in and who covers reviews and merges; "Gone fishing" when all four are off (no
   running orders, only the next working day and what is due on it); and a five-working-day look-ahead from the steering file
   alone. Each avatar carries an "Off today" toggle for the VIEWER'S own date (the page may be showing an older plan when no
   evening run happened): it writes absences/<yyyy-mm-dd>-<Name> in the page's db, greys the avatar with a plain "Off" badge
   and names the items on hold - the person's own and every waiting entry that waits on them. The next build reads the
   toggles for the day it builds (see PAGE_ABS above); nothing is reordered on the page. */
const REASON = {
  home: { e: '🏠', t: 'Not a working day' }, holiday: { e: '🏖️', t: 'Holiday' }, sick: { e: '🤒', t: 'Sick' },
  training: { e: '🎓', t: 'Training or customer site' }, page: { e: '', t: 'Off' }
};
const first = f => f.split(' ')[0];
const hoursOf = f => { const v = SCHED[f]; return v && v.start && v.end ? `${v.start}–${v.end}` : ''; };
const joinNames = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const isWeekday = iso => !['Sat', 'Sun'].includes(wdOf(iso));
const AHEAD = []; for (let d = addDays(N.planDate, 1); AHEAD.length < 5; d = addDays(d, 1)) if (isWeekday(d)) AHEAD.push(d);
const inOn = iso => DEDICATED_FULL.filter(f => presence(f, iso).in);
const IN_TODAY = inOn(N.planDate);
const FISHING = DEDICATED_FULL.length > 0 && IN_TODAY.length === 0;
const badge = (p, r) => r.e ? `<span class="av-emoji" aria-hidden="true">${r.e}</span> ${r.t}` : r.t;
const avatar = f => {
  const p = presence(f, N.planDate), r = REASON[p.reason] || REASON.page;
  const state = p.in ? `<span class="av-state">In${hoursOf(f) ? ' ' + hoursOf(f) : ''}</span>` :
    `<span class="av-state">${badge(p, r)}${p.src === 'page' ? ', marked on the page' + (p.by ? ' by ' + escA(p.by) : '') : ''}</span>`;
  return `<li class="av${p.in ? ' is-in' : ' is-off'}" data-person="${escA(first(f))}" data-date="${N.planDate}"${p.in ? '' : ` data-reason="${p.reason}"`}><span class="av-face" aria-hidden="true">${escA(first(f)[0])}</span><span class="av-name">${escA(first(f))}</span>${state}<span class="av-rep"></span><button type="button" class="av-toggle is-hidden" data-toggle="${escA(first(f))}" aria-pressed="false">Off today</button></li>`;
};
const coverLine = iso => {
  const devsIn = DEVS_FULL.filter(f => DEDICATED_FULL.includes(f) && presence(f, iso).in).map(first);
  return devsIn.length ? `${joinNames(devsIn)} ${devsIn.length === 1 ? 'covers' : 'cover'} reviews and merges.` : 'No developer is in, so reviews and merges wait.';
};
const offToday = DEDICATED_FULL.length - IN_TODAY.length;
const skeleton = !FISHING && offToday >= 2 ? `
    <p class="staff-banner skel" data-banner="skeleton"><strong>Skeleton crew <span aria-hidden="true">🦴</span></strong> Only ${joinNames(IN_TODAY.map(first))} ${IN_TODAY.length === 1 ? 'is' : 'are'} in. ${coverLine(N.planDate)}</p>` : '';
const laCell = (f, iso) => {
  const p = presence(f, iso), r = REASON[p.reason] || REASON.page;
  const base = p.in ? `<span class="la-in" aria-hidden="true">✓</span><span class="la-t">In</span>` :
    `${r.e ? `<span aria-hidden="true">${r.e}</span>` : ''}<span class="la-t">${r.t}</span>`;
  return `<td class="la${p.in ? ' is-in' : ' is-off'}" data-person="${escA(first(f))}" data-date="${iso}"${p.in ? '' : ` data-reason="${p.reason}" title="${escA(first(f) + ': ' + r.t)}"`}>${base}</td>`;
};
const laHead = iso => { const n = DEDICATED_FULL.length - inOn(iso).length; const mark = n && n === DEDICATED_FULL.length ? '🎣' : n >= 2 ? '🦴' : ''; return `<th scope="col" data-date="${iso}">${dayLabel(iso).replace(/ [A-Z][a-z]+$/, '')}${mark ? ` <span class="la-mark" title="${n === DEDICATED_FULL.length ? 'Nobody in' : 'Skeleton crew'}">${mark}</span>` : ''}</th>`; };
// marked off on the page for the day being built, for the masthead
const mastAbsence = PAGE_ABS.length ? `
    <p class="mast-absence">${PAGE_ABS.map(a => `${escA(first(a.who))} is off ${dayLabel(a.from)}, marked on the page${a.byName ? ' by ' + escA(a.byName) : ''}.`).join(' ')}</p>` : '';
const staffHtml = `
  <section class="staff" id="staff" aria-labelledby="staff-h" data-plan="${N.planDate}" data-in="${IN_TODAY.length}" data-off="${offToday}">
    <h2 class="staff-h" id="staff-h">Who's in · ${dayLabel(N.planDate)}</h2>
    <ul class="staff-avs">${DEDICATED_FULL.map(avatar).join('')}</ul>${skeleton}
    <p class="staff-note is-hidden" id="staffNote"></p>
    <div class="staff-reported" id="absenceBanners" aria-live="polite"></div>
    <div class="relstat-scroll staff-ahead-wrap">
      <table class="staff-ahead">
        <caption>The next five working days</caption>
        <thead><tr><th scope="col">Who</th>${AHEAD.map(laHead).join('')}</tr></thead>
        <tbody>${DEDICATED_FULL.map(f => `<tr><th scope="row" class="la-who">${escA(first(f))}</th>${AHEAD.map(d => laCell(f, d)).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="staff-note staff-caveat">Days off shown here are indicative only. They are not updated automatically, so they may be out of date. If you see something wrong, let Rupert know.</p>
  </section>`;
// Gone fishing: nobody of the four is in on the plan's day. No running orders; the next working day and what is due on it.
let fishingHtml = '';
if (FISHING) {
  let next = null; for (let d = addDays(N.planDate, 1), i = 0; i < 28 && !next; d = addDays(d, 1), i++) if (inOn(d).length) next = d;
  const due = next ? STEER_DECS.filter(d => d && ['day-specific', 'dated-deferral'].includes(d.status) && d.expires === next).map(d => escA(String(d.what || '').slice(0, 220))) : [];
  const dueAll = due.concat((N.dueNext || []).map(String));
  fishingHtml = `
  <section class="today fishing" id="today" data-variant="gone-fishing" aria-labelledby="today-h">
    <h2 class="today-h" id="today-h">Gone fishing <span aria-hidden="true">🎣</span></h2>
    <p class="fish-lead">${escA(joinNames(DEDICATED_FULL.map(first)))} are all off on ${dayLabel(N.planDate)}, so there are no running orders.</p>
    ${next ? `<p class="fish-next">Next working day: <strong>${dayLabel(next)}</strong>, with ${joinNames(inOn(next).map(first))} in. ${coverLine(next)}</p>
    ${dueAll.length ? `<ul class="fish-due">${dueAll.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="fish-due-none">Nothing is due on it yet.</p>'}` : '<p class="fish-next">Nobody of the four is in for the next four weeks.</p>'}
    <p class="today-foot">${'${DECJUMP}'}<span class="sync" id="sync">ticks are local to this browser</span></p>
  </section>`;
  console.log(`gone fishing: nobody of the four in on ${N.planDate}; next working day ${next || 'none within 28 days'}`);
}
console.log(`who's in ${N.planDate}: ${IN_TODAY.map(first).join(', ') || 'nobody'}${offToday >= 2 && !FISHING ? ' (skeleton crew)' : ''}; look-ahead ${AHEAD.map(d => d.slice(5) + ' ' + inOn(d).map(first).join('/')).join(', ')}`);

const decisions = N.decisions.map(d => `
      <div class="dec">
        <span class="dec-q">${d.q}</span>
        <span class="dec-c">${d.c}</span>
      </div>`).join('');
const steering = N.steering.map(s => `<li>${s}</li>`).join('\n        ');
const nDec = N.decisions.length;
const decJump = nDec ? `<a class="jump" href="#decisions">${nDec} ${nDec === 1 ? 'decision' : 'decisions'} for Rupert ↓</a>` : '<span class="c">No decisions waiting for Rupert</span>';

/* ---------------- Release timeline (Rupert, 26 Oct 2026) ----------------
   timeline.json (written by timeline.js from the gathered data and the steering file's timelineRelease / timelineDefaults)
   is drawn at the TOP of the page, under the masthead: one swimlane per person holding open work in the target release,
   bars by stage, days off hatched, the critical path outlined, a release flag, and a realistic / best-case switch done
   in CSS (two radio inputs), so the page still carries exactly one <script>. The table view sits in the background. */
const TL = fs.existsSync('timeline.json') ? JSON.parse(fs.readFileSync('timeline.json', 'utf8').replace(/^﻿/, '')) : null;
const tlEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TL_WI = n => `https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/${n}`;
const TL_STAGE = { review: 'Review', coding: 'Coding', test: 'Test', merge: 'Merge', docs: 'Documentation', notes: 'Release notes', other: 'Other work' };
let timelineHtml = '', timelineTable = '';
if (TL && (TL.empty || !(TL.scenarios && TL.scenarios.realistic && TL.scenarios.realistic.last && TL.scenarios.best && TL.scenarios.best.last))) {
  timelineHtml = `
  <section class="tl" id="timeline" data-release="${tlEsc(TL.release)}" data-empty="1" aria-label="Release timeline">
    <p class="tl-empty">${tlEsc(TL.release)} has ${TL.empty ? "no open cards left" : "no scheduled work left (only cards finished but not yet closed)"}. The timeline moves to the next release once Rupert confirms ${tlEsc(TL.release)} is released.</p>
  </section>`;
} else if (TL) {
  const D = TL.days, dayName = i => `${D[i].wd} ${D[i].dom} ${D[i].mon}`;
  const S = TL.scenarios, R0 = S.realistic, B0 = S.best;
  const nowFrac = (() => { if (!TL.now) return 0; const [h, m] = TL.now.split(':').map(Number); return Math.min(1, Math.max(0, (h * 60 + m - 540) / 510)); })();
  const nDays = Math.min(D.length, Math.max(R0.last ? R0.last.day : 0, B0.last ? B0.last.day : 0) + 2);
  const nameOf = full => (TL.people.find(p => p.full === full) || { name: full.split(' ')[0] }).name;
  const svgFor = sc => {
    const R = S[sc];
    const rows = TL.people.filter(p => R.items.some(x => x.owner === p.full));
    const LW = 100, DW = 56, TOP = 52, RH = 46, W = LW + nDays * DW + 10, H = TOP + rows.length * RH + 6;
    const X = t => LW + t * DW;
    const s = [];
    s.push(`<svg class="tl-svg" data-scenario="${sc}" data-items="${R.items.length}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tlEsc(TL.release)} timeline, ${sc === 'best' ? 'best case' : 'realistic'}: one row per person, ready to release ${tlEsc(dayName(R.last.day))}">`);
    s.push(`<defs><pattern id="tl-hatch-${sc}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(135)"><rect class="tl-hb" width="6" height="6"/><rect class="tl-hl" width="2" height="6"/></pattern></defs>`);
    for (let i = 0; i < nDays; i++) {
      const x = X(i), d = D[i];
      s.push(`<line class="${d.wd === 'Mon' ? 'tl-week' : 'tl-grid'}" x1="${x}" y1="${TOP - 16}" x2="${x}" y2="${H - 4}"/>`);
      s.push(`<text class="tl-ax" x="${x + DW / 2}" y="${TOP - 5}" text-anchor="middle">${d.wd} ${d.dom}${i === 0 || d.dom === 1 ? ' ' + d.mon : ''}</text>`);
    }
    rows.forEach((p, r) => {
      const y0 = TOP + r * RH, cap = R.capacity[p.full];
      s.push(`<line class="tl-grid" x1="0" y1="${y0 + RH}" x2="${W}" y2="${y0 + RH}"/>`);
      s.push(`<text class="tl-name" x="8" y="${y0 + 21}">${tlEsc(p.name)}</text><text class="tl-role" x="8" y="${y0 + 35}">${tlEsc(p.role)} · ${cap}m/day</text>`);
      for (let i = 0; i < nDays;) {
        const a = p.unavail[i];
        if (!a) { i++; continue; }
        let j = i; while (j + 1 < nDays && p.unavail[j + 1] && p.unavail[j + 1].kind === a.kind && p.unavail[j + 1].label === a.label) j++;
        const cls = a.kind === 'off' ? 'tl-u-off' : a.kind === 'busy' ? 'tl-u-busy' : 'tl-u-non';
        s.push(`<rect class="${cls}" x="${X(i) + 1}" y="${y0 + 4}" width="${(j - i + 1) * DW - 2}" height="${RH - 8}" rx="3"${a.kind === 'off' ? ` fill="url(#tl-hatch-${sc})"` : ''}><title>${tlEsc(p.name + ': ' + (a.label || 'not a working day') + ', ' + dayName(i) + (j > i ? ' to ' + dayName(j) : ''))}</title></rect>`);
        if (a.label && (j - i + 1) * DW >= 50) s.push(`<text class="${a.kind === 'busy' ? 'tl-u-blbl' : 'tl-u-lbl'}" x="${X(i) + (j - i + 1) * DW / 2}" y="${y0 + RH / 2 + 4}" text-anchor="middle">${tlEsc(a.label)}</text>`);
        i = j + 1;
      }
      let lastAbove = -1e9, lastBelow = -1e9;
      for (const it of R.items.filter(x => x.owner === p.full)) {
        const end = Math.max(0, Math.ceil(it.end - 1e-6) - 1);
        const tip = `${it.card ? it.card + ' ' : ''}${TL_STAGE[it.stage]} · ${p.name} · ${it.mins} est min · ${dayName(Math.floor(it.start))}${end > Math.floor(it.start) ? ' to ' + dayName(end) : ''} · ${it.title}${it.crit ? ' · sets the date' : ''}`;
        const bars = it.segs.map(g => `<rect class="tl-bar tl-${it.stage}${it.crit ? ' tl-crit' : ''}" x="${(X(g.d + g.a) + 1).toFixed(1)}" y="${y0 + 15}" width="${Math.max(3, (g.b - g.a) * DW - 2).toFixed(1)}" height="16" rx="3"/>`).join('');
        const label = it.card ? String(it.card) : (it.label || '');
        const orig = X(it.start) + 1, tw = label.length * 6.6 + 4;
        let lx = orig, yl;
        if (lx >= lastAbove) { yl = y0 + 12; lastAbove = lx + tw; } else if (lx >= lastBelow) { yl = y0 + 43; lastBelow = lx + tw; } else { lx = Math.max(lastAbove, lx); yl = y0 + 12; lastAbove = lx + tw; }
        const lead = lx - orig > 6 ? `<line class="tl-lead" x1="${orig.toFixed(1)}" y1="${yl < y0 + 15 ? y0 + 15 : y0 + 31}" x2="${(lx + 1).toFixed(1)}" y2="${yl < y0 + 15 ? yl + 2 : yl - 9}"/>` : '';
        const txt = label ? `${lead}<text class="tl-lbl${it.crit ? ' tl-lbl-crit' : ''}" x="${lx.toFixed(1)}" y="${yl}">${tlEsc(label)}</text>` : '';
        s.push(it.card
          ? `<a class="tl-a" data-tl-item="${tlEsc(it.id)}" href="${TL_WI(it.card)}" target="_blank" rel="noopener"><title>${tlEsc(tip)}</title>${bars}${txt}</a>`
          : `<g class="tl-g" data-tl-item="${tlEsc(it.id)}"><title>${tlEsc(tip)}</title>${bars}${txt}</g>`);
      }
    });
    const nx = X(nowFrac), bx = X(B0.last.end), qx = X(R0.last.end);
    s.push(`<line class="tl-now" x1="${nx}" y1="${TOP - 4}" x2="${nx}" y2="${H - 4}"/><text class="tl-nowlbl" x="${nx + 4}" y="12">Now${TL.now ? ' ' + TL.now : ''}</text>`);
    s.push(`<line class="tl-bestline" x1="${bx}" y1="16" x2="${bx}" y2="${H - 4}"/><text class="tl-bestlbl" x="${bx - 4}" y="27" text-anchor="end">Best case ${tlEsc(dayName(B0.last.day))}</text>`);
    s.push(`<line class="tl-flagline" x1="${qx}" y1="2" x2="${qx}" y2="${H - 4}"/><path class="tl-flag" d="M${qx} 2 h-10 l3 5 l-3 5 h10 z"/><text class="tl-flaglbl" x="${qx - 14}" y="12" text-anchor="end">${tlEsc(TL.release)} ready to release ${tlEsc(dayName(R0.last.day))}</text>`);
    s.push('</svg>');
    return s.join('');
  };
  const caption = sc => {
    const R = S[sc], other = sc === 'best' ? R0 : B0;
    return `<strong>${tlEsc(TL.release)} is ready to release on ${tlEsc(dayName(R.last.day))}</strong> (${sc === 'best' ? 'best case' : 'realistic'}). ` +
      `${tlEsc(nameOf(R.last.owner))}’s ${tlEsc(TL_STAGE[R.last.stage].toLowerCase())} finishes last. ` +
      (R.code ? `Code is complete on ${tlEsc(dayName(R.code.day))}, when ${tlEsc(nameOf(R.code.owner))}’s ${tlEsc(TL_STAGE[R.code.stage].toLowerCase())} of ${R.code.card} lands. ` : '') +
      `${sc === 'best' ? 'Realistic' : 'Best case'}: ${tlEsc(dayName(other.last.day))}.`;
  };
  const movedTo = {}; for (const [a, b] of Object.entries(B0.reassign || {})) (movedTo[b] = movedTo[b] || []).push(nameOf(a));
  const moved = Object.entries(movedTo).map(([to, from]) => `${from.join(' and ')}’s reviews and merges to ${nameOf(to)}`).join('; ');
  const chip = c => `<li><a class="id wi" href="${TL_WI(c.card)}" target="_blank" rel="noopener" title="${tlEsc(c.title)}">${c.card}</a></li>`;
  const chipRow = (label, list) => list.length ? `<div class="tl-chips"><span class="tl-chips-k">${label}</span><ul>${list.map(chip).join('')}</ul></div>` : '';
  const C = TL.chips, A = TL.assumptions;
  timelineHtml = `
  <section class="tl" id="timeline" data-release="${tlEsc(TL.release)}" aria-labelledby="tl-h">
    <h2 class="tl-h" id="tl-h">What is left in ${tlEsc(TL.release)}, and who has it</h2>
    <ul class="tl-counts">${TL.counts.map(c => `<li><b>${c[0]}</b> ${tlEsc(c[1])}</li>`).join('')}</ul>
    <input class="tl-radio" type="radio" name="tl-sc" id="tl-sc-real" checked>
    <input class="tl-radio" type="radio" name="tl-sc" id="tl-sc-best">
    <div class="tl-bar-row">
      <div class="tl-switch" role="group" aria-label="Scenario"><label for="tl-sc-real">Realistic</label><label for="tl-sc-best">Best case</label></div>
      <ul class="tl-legend" aria-label="Legend">
        <li><span class="tl-sw tl-review"></span>Review</li><li><span class="tl-sw tl-test"></span>Test</li><li><span class="tl-sw tl-merge"></span>Merge</li>
        <li><span class="tl-sw tl-docs"></span>Documentation</li><li><span class="tl-sw tl-notes"></span>Release notes</li><li><span class="tl-sw tl-other"></span>Other work</li>
        <li><span class="tl-sw tl-sw-off"></span>Off</li><li><span class="tl-sw tl-sw-busy"></span>Busy elsewhere</li><li><span class="tl-sw tl-sw-crit"></span>Sets the date</li>
      </ul>
    </div>
    <p class="tl-cap tl-real">${caption('realistic')}</p>
    <p class="tl-cap tl-best">${caption('best')}${moved ? ` The best case moves ${tlEsc(moved)} and gives support staff and Rupert more hours.` : ''}</p>
    <div class="tl-chart tl-real">${svgFor('realistic')}</div>
    <div class="tl-chart tl-best">${svgFor('best')}</div>
    ${chipRow(`Not started, not on the timeline (${C.notStarted.length}):`, C.notStarted)}
    ${chipRow(`In Queries (${C.queries.length}):`, C.queries)}
    ${chipRow(`Held, not on the timeline (${(C.held || []).filter(c => !c.dns).length}):`, (C.held || []).filter(c => !c.dns))}
    ${chipRow(`Held, DO NOT START — no time planned (${(C.held || []).filter(c => c.dns).length}):`, (C.held || []).filter(c => c.dns))}
    ${chipRow(`Finished but not closed (${C.finished.length}):`, C.finished)}
    ${chipRow(`Pull request open, no tasks (${C.prNoTasks.length}):`, C.prNoTasks)}
    ${chipRow(`Tasks with no owner (${C.noOwner.length}):`, C.noOwner)}
    <p class="tl-note">Each person works their list in order, older releases first, at their own pace: the tester at about ${A.capacity.testerPace || 397} estimated test minutes a day, reviews at their estimates; support staff are assumed to give ${tlEsc(TL.release)} about ${(A.capacity.support || {}).realistic || 60} minutes a day (${(A.capacity.support || {}).best || 180} in the best case). A test starts after its review and a merge after its test. Documentation pages count ${A.estimates.docs} minutes and merges ${A.estimates.merge}. Cards not started are left off, so the dates assume they leave ${tlEsc(TL.release)}.${A.unestimated.length ? ` No estimate on ${A.unestimated.length} task${A.unestimated.length === 1 ? '' : 's'} (defaults used).` : ''} The table is in the background section.</p>
  </section>`;
  const rowsT = R0.items.slice().sort((a, b) => a.start - b.start).map(x => {
    const end = Math.max(0, Math.ceil(x.end - 1e-6) - 1);
    return `<tr><td>${tlEsc(nameOf(x.owner))}</td><td>${x.card ? `<a class="id wi" href="${TL_WI(x.card)}" target="_blank" rel="noopener">${x.card}</a>` : tlEsc(x.label || '')}</td><td>${TL_STAGE[x.stage]}</td><td>${x.mins}</td><td>${tlEsc(dayName(Math.floor(x.start)))}</td><td>${tlEsc(dayName(end))}</td><td>${x.crit ? 'Sets the date' : ''}</td></tr>`;
  });
  timelineTable = `
  <section class="tl-table-wrap" aria-label="Release timeline as a table">
    <h2 class="sec">${tlEsc(TL.release)} timeline as a table (realistic)</h2>
    <div class="relstat-scroll"><table class="relstat tl-table"><thead><tr><th scope="col">Who</th><th scope="col">Card</th><th scope="col">Stage</th><th scope="col">Est min</th><th scope="col">Starts</th><th scope="col">Ends</th><th scope="col"></th></tr></thead><tbody>${rowsT.join('')}</tbody></table></div>
  </section>`;
  console.log(`timeline ${TL.release}: realistic ${dayName(R0.last.day)} (last ${R0.last.owner} ${R0.last.stage} ${R0.last.card || ''}), best ${dayName(B0.last.day)}, ${R0.items.length} items, ${TL.people.length} rows`);
}

const html = `<title>Release Runway ${N.titleDate}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap">

${style}

<div class="wrap">

  <header class="mast">
    ${updatedLine}
    <div class="mast-top">
      <h1>Release Runway</h1>
      <span class="mast-date">${N.mastDate}</span>
    </div>
    ${schemaLine}
    <p class="thesis">${thesisLead}</p>${thesisMore}${mastAbsence}${heroHtml}
  </header>
${timelineHtml}
${staffHtml}

  <!-- ===== today's list first (Rupert, 20 Oct 2026): pick a name, get your running order ===== -->
${FISHING ? fishingHtml.replace('${DECJUMP}', decJump) : `<section class="today" id="today" aria-labelledby="today-h">
    <h2 class="today-h" id="today-h">What do I need to do today?</h2>
    <div class="filter" role="group" aria-label="Pick your name">
      <div class="chips chips-core">
        <button class="chip" type="button" data-filter="all" aria-pressed="true">Everyone</button>
        ${coreChips}
      </div>
      <span class="filter-lbl">Also on ${RR.supportVersions.join(' / ')}</span>
      <div class="chips chips-other">
        ${otherChips}
      </div>
    </div>
    <p class="today-prompt" id="todayPrompt">Tap your name to see your list for today, in the order to work it. Until you do, everyone's work is below, most important first.</p>
    <p class="today-foot">${decJump}<span class="sync" id="sync">ticks are local to this browser</span></p>
  </section>
${items.join('\n')}`}

  <!-- ===== background, collapsed: the lead's decisions and the reference detail ===== -->
  <details class="background" id="background">
    <summary>
      <h2 class="bg-h">Background and decisions (for Rupert)</h2>
      <span class="bg-sub">${nDec ? nDec + (nDec === 1 ? ' decision' : ' decisions') + ' · ' : ''}notes on the plan · who holds what · where each release stands · steering · pull-request ledger</span>
    </summary>
    <div class="bg-body">

  <section id="decisions" aria-label="Decisions only Rupert can make">
    <h2 class="sec">Decisions only Rupert can make</h2>
    <div class="decisions">${decisions}
    </div>
  </section>

  <section class="notes-sum" aria-label="Notes on the plan">
    <h2 class="sec">Notes on the plan</h2>
    <div class="notes-sum-body" id="notesSum">
      <p class="notes-empty">Anything the team will do differently from the plan, added to an item with “Add a note”. They show here once the page connects.</p>
    </div>
  </section>

  <section aria-label="Binding constraints">
    <h2 class="sec">Where the work is actually stuck</h2>
    <div class="constraints">${tiles}
    </div>
  </section>

  <section class="relstat-wrap" aria-label="Where each release stands">
    <h2 class="sec">Where each release stands</h2>${progHtml}
    <div class="relstat-scroll">
      <table class="relstat">
        <thead>
          <tr><th scope="col">Release</th><th scope="col">Open cards</th><th scope="col">Features</th><th scope="col">Bugs</th><th scope="col">Coding</th><th scope="col">Testing</th><th scope="col">Merges</th><th scope="col">Docs</th><th scope="col">Release notes</th><th scope="col">Open tasks</th><th scope="col" class="cp">Critical path</th></tr>
        </thead>
        <tbody>${relRows}
        </tbody>
      </table>
    </div>
    <p class="relstat-note">${relNote}</p>
  </section>
${timelineTable}

  <div class="steer">
    <span class="k">Steering applied</span>
    <ul>
        ${steering}
    </ul>
  </div>
${bgLanes.join('\n')}

  <footer class="foot">${N.footer}</footer>
    </div>
  </details>
</div>
`;
// every card / PR number in the page source is a real link (David, 20 Oct): one pass over everything but the script
const page = linkIds(html) + String.fromCharCode(10) + script + String.fromCharCode(10);
for (const must of ["linkify card and PR numbers","function paint","function recount","function rowOf","one checkbox per queue entry","addEventListener(\"change\""]) {
  if (!script.includes(must)) { console.error("REFUSING TO WRITE: script lost \"" + must + "\""); process.exit(2); }
}
fs.writeFileSync('release-runway.html', page, 'utf8');
console.log('written release-runway.html', fs.statSync('release-runway.html').size, 'bytes; items per person:', JSON.stringify(seq), '; blocker reminders:', remindCount);
