// Test then merge (5 Oct 2026): builds a page from fixture data through build.js itself and checks
//   1. a Merge task in Ready to Start renders on the developer's running order, with the SchemaChange
//      tag and the "step must be on the release branch" note when the card carries the tag;
//   2. a card whose only open task is its Merge task is never shown as release-notes-only / complete -
//      build.js refuses a plan-data that lists one under rnOnly;
//   3. a "Next Release After Tested OK" card (the placeholder: coded against the schema branch, release
//      chosen when its pull request is completed) is printed as "Next release" everywhere, gets its own
//      row in the release table, and - through export.ps1 on fixture data - ranks with the schema-branch
//      release (VerN), is merged against the schema branch (Merged) and picks the pull request into the
//      schema branch (PrPick).
//   4. the masthead shows the current schema branch (19 Oct): plan-data.schemaBranch (written by export-plan.ps1)
//      wins over the config, a malformed value refuses the build, and smoke.js fails a page without the line;
//      and it opens with "Last updated: <weekday date, HH:MM>" from the build time (RUNWAY_BUILT_AT pins it).
//   5. (20 Oct) only actionable work is numbered: a Ready merge whose test is still open by someone else, a To Do
//      merge, and a row the narrative holds (waitRows) render as "Waiting on others" entries naming who, with no
//      number; a stale hold refuses the build. Section intros are one short sentence with no card numbers - build.js
//      refuses a lane sub or list intro that names a card or runs over 25 words. Every card / PR number is a real
//      <a href target="_blank" rel="noopener"> in the page source, and smoke.js fails a page that leaves a span or
//      whose script cancels a middle-click or Ctrl/Cmd+click on a link.
// Needs build.js, smoke.js, patch-ledger.js, export-plan.ps1, the shared config and the pinned templates
// beside it, under their scratch names or their state-folder names (release-runway-*).
// Usage: node merge-test.js            -> must end MERGE OK
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const here = __dirname;
const dir = path.join(here, 'merge-test-tmp');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir);
// the toolchain is copied to scratch under short names; in the state folder it carries the release-runway- prefix
const STATE = path.join(os.homedir(), '.claude', 'ncompass-backlog');
const src = f => [f, 'release-runway-' + f, 'release-' + f].map(n => path.join(here, n)).concat(path.join(STATE, 'release-runway-' + f)).find(p => fs.existsSync(p));
for (const [f, as] of [['build.js'], ['smoke.js'], ['patch-ledger.js'], ['runway-script.html'], ['runway-style.html'], ['config.js', 'release-runway-config.js'], ['config.ps1', 'release-runway-config.ps1'], ['export-plan.ps1'], ['export.ps1', 'export-plan.ps1']]) {
  const s = src(f);
  if (!s) { if (f === 'export-plan.ps1' || f === 'export.ps1') continue; console.log('MERGE FAIL: ' + f + ' not found beside this test or in ' + STATE); process.exit(1); }
  fs.copyFileSync(s, path.join(dir, as || f));
}
if (!fs.existsSync(path.join(dir, 'export-plan.ps1'))) { console.log('MERGE FAIL: export-plan.ps1 (release-runway-export.ps1) not found'); process.exit(1); }
if (src('steering.json')) fs.copyFileSync(src('steering.json'), path.join(dir, 'steering.json'));
const fail = [];
const W = (dirName, name, obj) => fs.writeFileSync(path.join(dirName, name), JSON.stringify(obj, null, 1));
const who = n => ({ displayName: n });
// the shared config reads backlog.json beside itself first: a fixture, so the test does not depend on the live run state
const NEXT = 'Next Release After Tested OK';
W(dir, 'backlog.json', { runSchemaBranch: 'releases/1118', runReleaseBranches: { '11.17': 'releases/1117', '11.18': 'releases/1118', '11.19': 'releases/1119', '11.20': 'releases/1120', '11.21': 'releases/1121' } });
const RR = require(path.join(dir, 'release-runway-config.js'));
if (RR.schemaVersion !== '11.18' || RR.versions.join() !== '11.17,11.18,11.19,11.20,11.21' || RR.label(NEXT) !== 'Next release' || !RR.isPlaceholder(' next release after tested ok ') || RR.isPlaceholder('TBC')) fail.push('the shared config does not read the fixture backlog.json as expected: ' + JSON.stringify({ v: RR.versions, s: RR.schemaVersion }));

// a Tuesday: Joe, Neil and David work it (Ian does not), so nothing trips the working-pattern guard
const PLAN = '2026-10-06';
// 90001: tested, Merge task Ready to Start on Joe, release note left - "awaiting release", SchemaChange
// 90002: only its Merge task open (To Do on Neil) - awaiting the tester's finish? No: nothing else open, so awaiting release
// 90003: release-notes-only for real (its PR is merged) - the control row
// 90004: a Next-release card (the placeholder), tested, Merge task Ready to Start on Joe - its PR targets the schema branch
const cards = { items: [
  { id: 90001, fields: { 'System.WorkItemType': 'Product Backlog Item', 'System.State': 'In Progress', 'System.Title': 'Fixture - schema card', 'Custom.CodingVersion': '11.18', 'System.Tags': 'BAW; SchemaChange' } },
  { id: 90002, fields: { 'System.WorkItemType': 'Bug', 'System.State': 'In Progress', 'System.Title': 'Fixture - merge-only card', 'Custom.CodingVersion': '11.18', 'System.Tags': '' } },
  { id: 90003, fields: { 'System.WorkItemType': 'Bug', 'System.State': 'In Progress', 'System.Title': 'Fixture - notes-only card', 'Custom.CodingVersion': '11.18', 'System.Tags': '' } },
  { id: 90004, fields: { 'System.WorkItemType': 'Product Backlog Item', 'System.State': 'In Progress', 'System.Title': 'Fixture - next release card', 'Custom.CodingVersion': NEXT, 'System.Tags': 'BAW' } }
] };
const tasks = { items: [
  { id: 91001, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Merge after Testing Completed Successfully - Fixture - schema card', 'System.AssignedTo': who('Joe Fisk'), 'System.Parent': 90001, 'System.ChangedDate': '2026-10-02T09:00:00Z' } },
  { id: 91002, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Update release notes - Fixture - schema card', 'System.AssignedTo': who('Rupert Woolger'), 'System.Parent': 90001, 'System.ChangedDate': '2026-10-02T09:00:00Z' } },
  { id: 91003, fields: { 'System.State': 'To Do', 'System.Title': 'Merge After Testing', 'System.AssignedTo': who('Neil Cumpstey'), 'System.Parent': 90002, 'System.ChangedDate': '2026-10-02T09:00:00Z' } },
  { id: 91004, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Update release notes - Fixture - notes-only card', 'System.AssignedTo': who('Rupert Woolger'), 'System.Parent': 90003, 'System.ChangedDate': '2026-10-02T09:00:00Z' } },
  { id: 92001, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Merge after Testing Completed Successfully - Fixture - next release card', 'System.AssignedTo': who('Joe Fisk'), 'System.Parent': 90004, 'System.ChangedDate': '2026-10-05T09:00:00Z' } }
] };
const est = { items: [] };
const mergeRow = { card: 90001, task: 91001, title: 'Fixture - schema card', ver: '11.18', vern: 18, cust: 1, merged: false, schema: true, sj: '', rank: '18100 9', cardState: 'In Progress', prio: 9, state: 'Ready to Start', prs: [{ id: 99001, repo: 'NCompass Advanced Retail', tgt: 'releases/1118', draft: true }], conflicts: false, tester: '', awaiting: true, blocked: '', ageDays: 2, readySince: 'Fri 2 Oct 10:00' };
const nextRow = { ...mergeRow, card: 90004, task: 92001, title: 'Fixture - next release card', ver: NEXT, schema: false, rank: '18110 9', prs: [{ id: 99004, repo: 'NCompass Advanced Retail', tgt: 'releases/1118', draft: false }], ageDays: 0, readySince: 'Mon 5 Oct 10:00' };
const notYetRow = { ...mergeRow, card: 90006, task: 96001, title: 'Fixture - not yet card', schema: false, rank: '18120 9', prs: [{ id: 99006, repo: 'NCompass Advanced Retail', tgt: 'releases/1118', draft: false }], blocked: 'Test:David', ageDays: 0, readySince: 'Mon 5 Oct 11:00' };
const rnRow = c => ({ card: c, ver: '11.18', vern: 18, cust: 2, merged: true, schema: false, sj: '', rank: '18011 9', title: 'Fixture - notes-only card', drafted: true });
const planData = extraRn => ({
  generatedAt: '2026-10-05 15:00', prCount: 2, prs: [{ id: 99001, tgt: 'releases/1118', wi: '90001', draft: true, merge: 'succeeded', title: 'fixture', by: 'Joe Fisk' }, { id: 99004, tgt: 'releases/1118', wi: '90004', draft: false, merge: 'succeeded', title: 'fixture next', by: 'Joe Fisk' }],
  reviews: { Joe: [], Neil: [], Ian: [], Rupert: [] }, davidTests: [], others: {}, rnOnly: [rnRow(90003)].concat(extraRn || []),
  merges: { Joe: [mergeRow, nextRow, notYetRow] }, mergesWaiting: { Neil: [{ ...mergeRow, card: 90002, task: 91003, title: 'Fixture - merge-only card', schema: false, state: 'To Do', prs: [], tester: '' }] },
  mergeOnly: [90001, 90002, 90004], mergeTwins: []
});
const narrative = {
  titleDate: '', planDate: PLAN, mastDate: 'fixture', thesis: 'fixture', people: [{ key: 'Joe', label: 'Joe' }, { key: 'Neil', label: 'Neil' }, { key: 'Rupert', label: 'Rupert' }],
  ownerLabel: {}, releaseNote: '', notes: { Joe: 'fixture', Neil: 'fixture', Rupert: 'fixture' }, tiles: [], steering: ['fixture'],
  lanes: [{ rank: 'P1', colour: 'accent', title: 'fixture lane', sub: 'fixture', items: [
    { id: 'fx-joe-merges', who: 'Joe', what: 'Merges ready', queueFrom: ['merges', 'Joe'], rowNotes: { 90001: 'tested on Friday' } },
    { id: 'fx-neil-waiting', who: 'Neil', what: 'Merges waiting on a test', queueFrom: ['mergesWaiting', 'Neil'] },
    { id: 'fx-rupert-rn', who: 'Rupert', what: 'Release notes only', queueFrom: ['rn', null, {}] }
  ] },
  // the page script expects the PR ledger (patch-ledger.js adds it to the lane with this title)
  { rank: 'P4', colour: 'accent', title: 'Cutting the pull-request list', sub: 'fixture', items: [
    { id: 'fx-rupert-prs', who: 'Rupert', what: 'fixture PR', queueFrom: ['merges', 'nobody'], queueAppend: ["<span class='id pr'>99001</span> fixture", "<span class='id pr'>99004</span> fixture next"] }
  ] }],
  decisions: [{ q: 'fixture', c: 'fixture' }], footer: 'fixture'
};
const run = () => spawnSync(process.execPath, ['build.js'], { cwd: dir, encoding: 'utf8' });

// scenario 1: a well-formed plan-data - the page must render the merges under Joe, tagged and noted
W(dir, 'cards-by-version.json', cards); W(dir, 'open-tasks.json', tasks); W(dir, 'est.json', est);
W(dir, 'plan-data.json', planData()); W(dir, 'narrative.json', narrative);
let r = run();
if (r.status !== 0) fail.push('build.js refused a well-formed fixture: ' + (r.stderr || r.stdout).trim().split('\n').pop());
else {
  const html = fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8');
  const joe = (html.match(/<li class="item[^"]*" data-who="Joe"[\s\S]*?\n      <\/li>/) || [''])[0];
  if (!/class="id wi"[^>]*>90001</.test(joe)) fail.push('the Ready merge on 90001 is not rendered under Joe');
  if (!/class="id pr"[^>]*>99001</.test(joe)) fail.push('the merge row does not carry its pull request');
  if (!/tag-schema/.test(joe)) fail.push('the SchemaChange tag is missing from the merge row');
  if (!/SCHEMA: confirm the migration step is on the release branch/.test(joe)) fail.push('the schema merge is not noted as "step must be on the release branch"');
  if (!/READY SINCE/.test(joe)) fail.push('a merge left in Ready to Start across a working day is not flagged');
  // the Next-release card: rendered under Joe as "Next release", never as the raw picklist value
  if (!/class="id wi"[^>]*>90004<[\s\S]*?<em>Next release/.test(joe)) fail.push('the Ready merge on the Next-release card 90004 is not rendered under Joe as "Next release"');
  if (html.includes(NEXT)) fail.push('the raw Coding Version "' + NEXT + '" is printed on the page');
  const neil = (html.match(/<li class="item[^"]*" data-who="Neil"[\s\S]*?\n      <\/li>/) || [''])[0];
  if (!/class="id wi"[^>]*>90002</.test(neil) || !/after the test/.test(neil)) fail.push('the To Do merge on 90002 is not rendered as waiting on the test under Neil');
  const rupert = (html.match(/<li class="item[^"]*" data-who="Rupert"[\s\S]*?\n      <\/li>/) || [''])[0];
  if (/90001|90002|90004/.test(rupert)) fail.push('a card with its Merge task open appears in the release-notes-only list');
  if (!/90003/.test(rupert)) fail.push('the control release-notes-only card 90003 is missing');
  if (!/<th scope="col">Merges<\/th>/.test(html)) fail.push('the release table has no Merges column');
  // the Merges column for 11.18: two cards with a merge open, one ready, one schema
  const row = (html.match(/<th scope="row">11\.18<\/th>[\s\S]*?<\/tr>/) || [''])[0];
  if (!/<td>2 <small>· 1 ready, 1 schema<\/small><\/td>/.test(row)) fail.push('the 11.18 Merges count is not "2 · 1 ready, 1 schema": ' + row.replace(/\s+/g, ' ').slice(0, 300));
  if (!/Awaiting release — tested, only the developer's merge left — 11\.18: Joe .*90001.*Neil .*90002/.test(row.length ? html : '')) fail.push('the awaiting-release note does not name the holders');
  // the release table has a "Next release" row of its own, after the numbered releases, and the note names its holder
  const rows = [...html.matchAll(/<th scope="row">([^<]*)<\/th>/g)].map(m => m[1]);
  if (rows.join() !== '11.17,11.18,11.19,11.20,11.21,Next release') fail.push('the release table rows are not the config versions plus "Next release": ' + rows.join());
  const next = (html.match(/<th scope="row">Next release<\/th>[\s\S]*?<\/tr>/) || [''])[0];
  if (!/<td>1 <small>· 1 ready<\/small><\/td>/.test(next)) fail.push('the Next release Merges count is not "1 · 1 ready": ' + next.replace(/\s+/g, ' ').slice(0, 300));
  if (!/Next release: Joe .*90004/.test(html)) fail.push('the awaiting-release note does not name the Next-release holder');
  if (!/Also on 11\.17 \/ 11\.18</.test(html)) fail.push('the support-tester filter label is not built from the two oldest config versions');
  // the page's own smoke test (after the ledger patch, as in a real build), which now also checks the merge rows against plan-data
  const l = spawnSync(process.execPath, ['patch-ledger.js'], { cwd: dir, encoding: 'utf8' });
  if (l.status !== 0) fail.push('patch-ledger.js on the fixture page: ' + (l.stderr || l.stdout).trim());
  const s = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: dir, encoding: 'utf8' });
  if (!/SMOKE OK/.test(s.stdout)) fail.push('smoke.js on the fixture page: ' + (s.stdout + s.stderr).trim().split('\n').slice(-3).join(' | '));
  if (!/3 ready merges checked/.test(s.stdout)) fail.push('smoke.js did not check all three merge rows: ' + s.stdout.split('\n').find(l => /test-then-merge/.test(l)));
  // today's list first (20 Oct): the fixture's one decision is counted above the lanes, and the decisions, the release
  // table and the pull-request ledger lane all sit inside the collapsed background section, after the lanes
  const bgAt = html.indexOf('<details class="background" id="background">');
  if (!/<a class="jump" href="#decisions">1 decision for Rupert ↓<\/a>/.test(html)) fail.push('the fixture page does not say "1 decision for Rupert ↓" under the chips');
  if (bgAt < 0) fail.push('the fixture page has no collapsed background section');
  else for (const [what, s] of [['the decisions', '<section id="decisions"'], ['the release table', '<th scope="col">Merges</th>'], ['the pull-request ledger', 'Cutting the pull-request list']]) {
    if (html.indexOf(s) < bgAt) fail.push(what + ' is not inside the background section');
  }
  if (html.indexOf('fixture lane') > bgAt) fail.push('a work lane was moved into the background section');
  // 5. actionable-only running orders (Ian, 20 Oct): the NOT YET merge (90006) and the To Do merge (90002) are waiting
  // entries naming who, with no number; Joe's numbered list holds only 90001 and 90004, numbered 1..n
  const items5 = [...html.matchAll(/<li class="item([^"]*)" data-who="(\w+)"([^>]*)>([\s\S]*?)\n      <\/li>/g)].map(m => ({ cls: m[1], who: m[2], attrs: m[3], body: m[4] }));
  const w6 = items5.find(x => /class="id wi"[^>]*>90006</.test(x.body));
  if (!w6 || !/is-waiting/.test(w6.cls) || !/data-wait="David \(test\)"/.test(w6.attrs) || /data-seq/.test(w6.attrs)) fail.push('the NOT YET merge on 90006 is not a waiting entry naming "David (test)" with no number: ' + JSON.stringify(w6 && { cls: w6.cls, attrs: w6.attrs }));
  const w2 = items5.find(x => /class="id wi"[^>]*>90002</.test(x.body));
  if (!w2 || !/is-waiting/.test(w2.cls) || w2.who !== 'Neil' || !/data-wait="the tester"/.test(w2.attrs)) fail.push('the To Do merge on 90002 is not a waiting entry of Neil\'s naming the tester');
  const joeList = items5.filter(x => x.who === 'Joe' && !/is-waiting/.test(x.cls));
  if (joeList.some(x => /90006/.test(x.body))) fail.push('the NOT YET merge on 90006 is still in Joe\'s numbered list');
  const joeSeq = joeList.map(x => +(/data-seq="(\d+)"/.exec(x.attrs) || [])[1]);
  if (joeSeq.some((n, i) => n !== i + 1)) fail.push('Joe\'s numbered items are not 1..n: ' + joeSeq.join(','));
  if (!/<summary>Waiting on others \(2\)<\/summary>/.test(html)) fail.push('the lane has no collapsed "Waiting on others (n)" section');
  if (!/class="id wi"[^>]*>90001<[^\n]*<span class="row-why">— tested on Friday<\/span>/.test(html)) fail.push('the row note on 90001 is not on its own row');
  // every card / PR number is a real link in the page source
  if (!/<a class="id wi" href="https:\/\/findesolutions\.visualstudio\.com\/NCompass%20Advanced%20Retail\/_workitems\/edit\/90001" target="_blank" rel="noopener"/.test(html)) fail.push('card 90001 is not an <a href target="_blank" rel="noopener"> in the page source');
  if (/<span class="id( [a-z]+)*">\d{3,6}<\/span>/.test(html.slice(0, html.indexOf('<script>')))) fail.push('a card or PR number is still a span in the page source');
  if (/<label\b[^>]*>[^]*?<a /.test(html.slice(0, html.indexOf('<script>')))) fail.push('a link sits inside a <label>');
  {
    const page = fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8');
    // smoke.js fails a page that leaves a number as a span for the script to convert
    fs.writeFileSync(path.join(dir, 'span-left.html'), page.replace(/<a class="id wi" href="[^"]*" target="_blank" rel="noopener" title="[^"]*">90001<\/a>/, '<span class="id wi">90001</span>'));
    const sp = spawnSync(process.execPath, ['smoke.js', 'span-left.html'], { cwd: dir, encoding: 'utf8' });
    if (sp.status === 0 || !/spans in the page source/.test(sp.stdout)) fail.push('smoke.js passed a page with a card number left as a span: ' + sp.stdout.trim().split('\n').pop());
    // smoke.js fails a page whose script cancels a modified or middle click on a link
    // injected at the top of the script: it returns early when the page has no runtime, as under smoke.js
    const hijack = '"use strict";\n  document.querySelectorAll("a.id").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); }); });';
    fs.writeFileSync(path.join(dir, 'hijack.html'), page.replace('"use strict";', hijack));
    const sh = spawnSync(process.execPath, ['smoke.js', 'hijack.html'], { cwd: dir, encoding: 'utf8' });
    if (sh.status === 0 || !/link clicks were cancelled/.test(sh.stdout)) fail.push('smoke.js passed a page whose script cancels clicks on links: ' + sh.stdout.trim().split('\n').pop());
    // smoke.js fails a page that numbers a waiting item
    fs.writeFileSync(path.join(dir, 'numbered-wait.html'), page.replace(/(<li class="item is-waiting" data-who="Joe") data-wait="[^"]*"/, '$1 data-seq="3"'));
    const sw = spawnSync(process.execPath, ['smoke.js', 'numbered-wait.html'], { cwd: dir, encoding: 'utf8' });
    if (sw.status === 0 || !/carries a running-order number/.test(sw.stdout)) fail.push('smoke.js passed a page that numbers a waiting item: ' + sw.stdout.trim().split('\n').pop());
  }

  // the masthead schema-branch line (19 Oct): plan-data has no schemaBranch here, so the fixture config's releases/1118
  if (!/<header class="mast">[\s\S]*<p class="mast-schema" data-schema-branch="releases\/1118">Schema branch: <strong>releases\/1118<\/strong> \(11\.18\)[\s\S]*<\/header>/.test(html)) fail.push('the masthead does not show "Schema branch: releases/1118 (11.18)" from the config');
  // smoke.js must fail a page whose masthead has lost the line
  const html2 = fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8');
  fs.writeFileSync(path.join(dir, 'no-schema.html'), html2.replace(/\s*<p class="mast-schema"[^\n]*<\/p>/, ''));
  const s2 = spawnSync(process.execPath, ['smoke.js', 'no-schema.html'], { cwd: dir, encoding: 'utf8' });
  if (s2.status === 0 || !/masthead schema-branch line/.test(s2.stdout)) fail.push('smoke.js passed a page with no schema-branch line: ' + s2.stdout.trim().split('\n').pop());
  // the masthead "Last updated" line (19 Oct): stamped from the build time, and smoke.js fails a page without it
  if (!/<header class="mast">\s*<p class="mast-updated">Last updated: <time datetime="[^"]+">[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2,3}, \d{2}:\d{2}<\/time><\/p>/.test(html)) fail.push('the masthead does not open with "Last updated: <weekday date, HH:MM>"');
  fs.writeFileSync(path.join(dir, 'no-updated.html'), html2.replace(/\s*<p class="mast-updated">[^\n]*<\/p>/, ''));
  const s4 = spawnSync(process.execPath, ['smoke.js', 'no-updated.html'], { cwd: dir, encoding: 'utf8' });
  if (s4.status === 0 || !/"Last updated: <weekday date, HH:MM>" line is missing/.test(s4.stdout)) fail.push('smoke.js passed a page with no "Last updated" line: ' + s4.stdout.trim().split('\n').pop());
  // RUNWAY_BUILT_AT pins the stamp (local time, no zone): Mon 19 Oct 2026 17:05
  const r5 = spawnSync(process.execPath, ['build.js'], { cwd: dir, encoding: 'utf8', env: { ...process.env, RUNWAY_BUILT_AT: '2026-10-19T17:05:00' } });
  const html5 = r5.status === 0 ? fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8') : '';
  if (!/Last updated: <time datetime="[^"]+">Mon 19 Oct, 17:05<\/time>/.test(html5)) fail.push('a build pinned to 2026-10-19T17:05 does not read "Last updated: Mon 19 Oct, 17:05": ' + ((html5.match(/<p class="mast-updated">[^\n]*/) || [r5.stderr])[0] || '').trim());
}

// scenario 1b: plan-data carries schemaBranch (export-plan.ps1 since 19 Oct) - it wins over the config, and smoke.js
// checks the masthead against it; a malformed value refuses the build rather than printing a guess
W(dir, 'plan-data.json', { ...planData(), schemaBranch: 'releases/1119' });
r = run();
if (r.status !== 0) fail.push('build.js refused plan-data with schemaBranch releases/1119: ' + (r.stderr || r.stdout).trim().split('\n').pop());
else {
  const html = fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8');
  if (!/Schema branch: <strong>releases\/1119<\/strong> \(11\.19\)/.test(html)) fail.push('the masthead does not show plan-data\'s schema branch releases/1119');
  spawnSync(process.execPath, ['patch-ledger.js'], { cwd: dir, encoding: 'utf8' });
  const s = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: dir, encoding: 'utf8' });
  if (!/SMOKE OK/.test(s.stdout)) fail.push('smoke.js on the releases/1119 page: ' + s.stdout.trim().split('\n').pop());
  W(dir, 'plan-data.json', { ...planData(), schemaBranch: 'releases/1118' });
  const s3 = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: dir, encoding: 'utf8' });
  if (s3.status === 0 || !/shows schema branch releases\/1119 but plan-data says releases\/1118/.test(s3.stdout)) fail.push('smoke.js did not catch a masthead schema branch that disagrees with plan-data');
}
W(dir, 'plan-data.json', { ...planData(), schemaBranch: 'main' });
r = run();
if (r.status === 0) fail.push('build.js accepted a malformed schemaBranch "main"');
else if (!/schema branch "main"/.test(r.stderr)) fail.push('build.js refused the malformed schemaBranch for the wrong reason: ' + r.stderr.trim().split('\n').pop());

// scenario 5b: build.js refuses an intro that names a card or runs long, and a hold on a card no longer in the list
W(dir, 'plan-data.json', planData());
for (const [label, mutate, want] of [
  ['a lane sub naming a card (id link)', n => { n.lanes[0].sub = "Merges first: <span class='id wi'>90001</span> is ready."; }, /fixture lane" sub: names a card/],
  ['a list intro naming a bare card number', n => { n.lanes[0].items[0].why = 'Start with 90003 and then the rest.'; }, /fx-joe-merges why: names card or pull request 90003/],
  ['a lane sub over 25 words', n => { n.lanes[0].sub = Array(30).fill('word').join(' ') + '.'; }, /fixture lane" sub: 30 words/],
  ['a running-order note naming a card', n => { n.notes.Joe = 'Start with 90001.'; }, /running-order note for Joe: names card or pull request 90001/],
  ['a hold on a card not in the list', n => { n.lanes[0].items[0].waitRows = { 90999: { on: 'David', why: 'gone' } }; }, /waitRows names 90999/]
]) {
  const n2 = JSON.parse(JSON.stringify(narrative)); mutate(n2);
  W(dir, 'narrative.json', n2);
  const rb = run();
  if (rb.status === 0) fail.push('build.js accepted ' + label);
  else if (!want.test(rb.stderr)) fail.push('build.js refused ' + label + ' for the wrong reason: ' + rb.stderr.trim().split('\n').slice(-2).join(' | '));
}
// a hold the narrative names (waitRows) moves that row out of the numbered list, naming who
{
  const n3 = JSON.parse(JSON.stringify(narrative));
  n3.lanes[0].items[0].waitRows = { 90004: { on: 'Rupert', why: 'held until the release is chosen' } };
  W(dir, 'narrative.json', n3);
  const rh = run();
  const h3 = rh.status === 0 ? fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8') : '';
  if (!/<li class="item is-waiting" data-who="Joe" data-wait="Rupert">[\s\S]*?90004[\s\S]*?held until the release is chosen/.test(h3)) fail.push('a waitRows hold did not render 90004 as a waiting entry naming Rupert: ' + (rh.stderr || '').trim().split('\n').pop());
}
W(dir, 'narrative.json', narrative);
// a Charge accepted card gathered with no Coding Version (18 Nov) renders as "no release", never a bare " · "
{
  const pd = planData();
  pd.merges.Joe = pd.merges.Joe.concat([{ ...mergeRow, card: 90009, task: 96009, title: 'Fixture - chargeable card with no release', ver: '', vern: 99, cust: 2, schema: false, charge: true, rank: '2111', prs: [], ageDays: 0, readySince: '' }]);
  W(dir, 'plan-data.json', pd);
  const rv = run();
  const hv = rv.status === 0 ? fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8') : '';
  if (rv.status !== 0) fail.push('build.js refused a merge row on a card with no Coding Version: ' + (rv.stderr || rv.stdout).trim().split('\n').pop());
  else if (!/class="id wi"[^>]*>90009<[\s\S]*?<em>no release/.test(hv)) fail.push('the merge row on the no-release card 90009 does not read "no release"');
  W(dir, 'plan-data.json', planData());
}

// predecessor links (30 Nov 2026): a review whose task has an open Predecessor is a waiting entry, never numbered - naming
// the predecessor's owner and id ("David (test 22766)"), or "after <id>" when the predecessor is the person's own
{
  const pd = planData();
  const rv = (card, preds) => ({ card, title: 'Fixture - review ' + card, ver: '11.18', vern: 18, cust: 2, merged: false, schema: false, sj: '', rank: '11811', cardState: 'In Progress', prio: 1, test: 30, cr: 20, state: 'Ready to Start', pr: null, flags: '', preds });
  pd.reviews.Neil = [rv(90011, null),
    rv(90012, [{ id: 97001, card: 90013, kind: 'Test', who: 'David', state: 'Ready to Start', title: 'Test - Fixture - the earlier card' }]),
    rv(90014, [{ id: 97002, card: 90015, kind: 'Code Review', who: 'Neil', state: 'Ready to Start', title: 'Code Review - Fixture - his own earlier review' }])];
  const n4 = JSON.parse(JSON.stringify(narrative));
  n4.lanes[0].items.push({ id: 'fx-neil-reviews', who: 'Neil', what: 'Reviews', queueFrom: ['reviews', 'Neil'] });
  W(dir, 'plan-data.json', pd); W(dir, 'narrative.json', n4);
  const rp = run();
  const hp = rp.status === 0 ? fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8') : '';
  if (rp.status !== 0) fail.push('build.js refused review rows with predecessors: ' + (rp.stderr || rp.stdout).trim().split('\n').pop());
  else {
    const ip = [...hp.matchAll(/<li class="item([^"]*)" data-who="(\w+)"([^>]*)>([\s\S]*?)\n      <\/li>/g)].map(m => ({ cls: m[1], who: m[2], attrs: m[3], body: m[4] }));
    const w12 = ip.find(x => /is-waiting/.test(x.cls) && /class="id wi"[^>]*>90012</.test(x.body));
    if (!w12 || w12.who !== 'Neil' || !/data-wait="David \(test 97001\)"/.test(w12.attrs) || /data-seq/.test(w12.attrs) || !/Waits on David \(test 97001\)/.test(w12.body) || !/>97001<\/a> on <a[^>]*>90013<\/a>/.test(w12.body)) fail.push('the review on 90012 (Predecessor 97001 on David) is not a waiting entry "Waits on David (test 97001)" naming its card 90013: ' + JSON.stringify(w12 && w12.attrs));
    const w14 = ip.find(x => /is-waiting/.test(x.cls) && /class="id wi"[^>]*>90014</.test(x.body));
    if (!w14 || !/data-wait="after 97002"/.test(w14.attrs) || !/<span class="waits">After 97002<\/span>/.test(w14.body)) fail.push('the review on 90014 (his own Predecessor 97002) does not read "After 97002": ' + JSON.stringify(w14 && w14.attrs));
    const neilList = ip.filter(x => x.who === 'Neil' && !/is-waiting/.test(x.cls)).map(x => x.body).join('');
    if (!/>90011</.test(neilList)) fail.push('the review on 90011 (no predecessor) is not on Neil\'s numbered list');
    if (/>90012<|>90014</.test(neilList)) fail.push('a review with an open predecessor is still on Neil\'s numbered list');
    spawnSync(process.execPath, ['patch-ledger.js'], { cwd: dir, encoding: 'utf8' });
    const sp = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: dir, encoding: 'utf8' });
    if (!/SMOKE OK/.test(sp.stdout)) fail.push('smoke.js on the predecessor page: ' + (sp.stdout + sp.stderr).split('\n').filter(l => /^\s{2}/.test(l)).slice(0, 3).join(' | '));
  }
  W(dir, 'plan-data.json', planData()); W(dir, 'narrative.json', narrative);
}

// scenario 2: plan-data lists the merge-only card as release-notes-only - build.js must refuse
W(dir, 'plan-data.json', planData([rnRow(90002)]));
r = run();
if (r.status === 0) fail.push('build.js accepted a plan-data that lists a merge-only card (90002) as release-notes-only');
else if (!/open Merge task.*90002/.test(r.stderr)) fail.push('build.js refused for the wrong reason: ' + r.stderr.trim().split('\n').pop());

// scenario 3: export.ps1 on fixture rows - the placeholder card ranks with 11.18 (VerN), its own branch is the
// schema branch (Merged), and its primary pull request is the one into the schema branch (PrPick).
//   90004: active PRs 99003 -> releases/1120 (lower id) and 99004 -> releases/1118; PrPick must choose 99004.
//   90005: completed PR into releases/1118 and an active sibling into releases/1120: merged (the sibling is not its own release).
//   90007: no PR, Billing "Charge accepted": tier 2 of the 17 Nov order, above the BAW PR-stage card 90004 (tier 3).
const pwsh = ['pwsh', 'powershell'].find(x => (spawnSync(x, ['-NoProfile', '-Command', '$PSVersionTable.PSVersion.Major'], { encoding: 'utf8' }).status === 0));
if (!pwsh) fail.push('no PowerShell found (pwsh or powershell) to run export-plan.ps1 against the fixture');
else {
  const ps = [
    '$sp = $PSScriptRoot',
    "$next = 'Next Release After Tested OK'",
    '$rows = @(',
    "  [pscustomobject]@{ id=90001; type='Product Backlog Item'; state='In Progress'; title='Fixture - schema card'; assigned=''; tags='BAW; SchemaChange'; ver='11.18'; owner=''; prio=2; sj='' },",
    "  [pscustomobject]@{ id=90004; type='Product Backlog Item'; state='In Progress'; title='Fixture - next release card'; assigned=''; tags='BAW'; ver=$next; owner=''; prio=2; sj='' },",
    "  [pscustomobject]@{ id=90005; type='Bug'; state='In Progress'; title='Fixture - next release merged card'; assigned=''; tags=''; ver=$next; owner=''; prio=2; sj='' },",
    "  [pscustomobject]@{ id=90007; type='Product Backlog Item'; state='In Progress'; title='Fixture - chargeable card'; assigned=''; tags='Smiths'; ver=$next; owner=''; prio=3; sj=''; billing='Charge accepted' },",
    "  [pscustomobject]@{ id=90008; type='Bug'; state='In Progress'; title='Allens Camera - fixture Sync Tool card'; assigned=''; tags=''; ver='releases/Allen''s_Big_Release_Branch'; owner=''; prio=2; sj='' },",
    "  [pscustomobject]@{ id=90009; type='Product Backlog Item'; state='Queued for Sprint'; title='Fixture - chargeable card with no release'; assigned=''; tags=''; ver=''; owner=''; prio=2; sj=''; billing='Charge accepted' },",
    "  [pscustomobject]@{ id=90010; type='Bug'; state='In Progress'; title='Fixture - unreleased card, not chargeable'; assigned=''; tags=''; ver=''; owner=''; prio=1; sj=''; billing='Waiting acceptance' }",
    ')',
    '$rel = @(',
    "  [pscustomobject]@{ id=91001; state='Ready to Start'; title='Merge after Testing Completed Successfully - Fixture - schema card'; who='Joe Fisk'; parent=90001; kind='Merge after Testing Completed Successfully'; isMerge=$true; changed='2026-10-02T09:00:00Z'; ver='11.18' },",
    "  [pscustomobject]@{ id=92001; state='Ready to Start'; title='Merge after Testing Completed Successfully - Fixture - next release card'; who='Joe Fisk'; parent=90004; kind='Merge after Testing Completed Successfully'; isMerge=$true; changed='2026-10-05T09:00:00Z'; ver=$next },",
    "  [pscustomobject]@{ id=92002; state='Ready to Start'; title='Code Review - Fixture - next release card'; who='Ian Woodcock'; parent=90004; kind='Code Review'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver=$next },",
    "  [pscustomobject]@{ id=92003; state='Ready to Start'; title='Update release notes - Fixture - next release merged card'; who='Rupert Woolger'; parent=90005; kind='Update release notes'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver=$next },",
    "  [pscustomobject]@{ id=92004; state='Ready to Start'; title='Code Review - Fixture - chargeable card'; who='Ian Woodcock'; parent=90007; kind='Code Review'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver=$next },",
    "  [pscustomobject]@{ id=92005; state='Ready to Start'; title='Code Review - Allens Camera - fixture Sync Tool card'; who='Ian Woodcock'; parent=90008; kind='Code Review'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver='releases/Allen''s_Big_Release_Branch' },",
    "  [pscustomobject]@{ id=92006; state='Ready to Start'; title='Code Review - Fixture - chargeable card with no release'; who='Ian Woodcock'; parent=90009; kind='Code Review'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver='' },",
    "  [pscustomobject]@{ id=92007; state='Ready to Start'; title='Test - Fixture - chargeable card with no release'; who='Fixture Tester'; parent=90009; kind='Test'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver='' },",
    "  [pscustomobject]@{ id=92008; state='Ready to Start'; title='Test - Fixture - unreleased card, not chargeable'; who='Fixture Tester'; parent=90010; kind='Test'; isMerge=$false; changed='2026-10-05T09:00:00Z'; ver='' }",
    ')',
    '$est = @([pscustomobject]@{ id=90004; test=30; cr=20 })',
    '$rows | Export-Clixml "$sp\\rows2.xml"; $rel | Export-Clixml "$sp\\reltasks.xml"; $est | Export-Clixml "$sp\\est.xml"',
    '& "$sp\\export-plan.ps1"'
  ].join('\n');
  fs.writeFileSync(path.join(dir, 'export-fixture.ps1'), ps);
  const prs = [
    { id: 99001, tgt: 'releases/1118', wi: '90001', draft: true, mergeStatus: 'succeeded', title: 'fixture', by: 'Joe Fisk' },
    { id: 99003, tgt: 'releases/1120', wi: '90004', draft: false, mergeStatus: 'succeeded', title: 'fixture next sibling', by: 'Joe Fisk' },
    { id: 99004, tgt: 'releases/1118', wi: '90004', draft: false, mergeStatus: 'succeeded', title: 'fixture next', by: 'Joe Fisk' },
    { id: 99006, tgt: 'releases/1120', wi: '90005', draft: false, mergeStatus: 'succeeded', title: 'fixture notes sibling', by: 'Joe Fisk' }
  ];
  W(dir, 'pr-detail.json', prs);
  // predecessor links (30 Nov 2026): Ian's review 92002 follows the tester's test 92007 (open) and a Done task 92099
  // (ignored); the notes-only card 90005 follows the open card 90010 (a card row takes its card's links)
  W(dir, 'preds.json', { items: [
    { src: 92002, id: 92007, type: 'Task', state: 'Ready to Start', who: 'Fixture Tester', title: 'Test - Fixture - chargeable card with no release', parent: 90009 },
    { src: 92002, id: 92099, type: 'Task', state: 'Done', who: 'Joe Fisk', title: 'Coding - done already', parent: 90004 },
    { src: 90005, id: 90010, type: 'Bug', state: 'In Progress', who: 'Neil Cumpstey', title: 'Fixture - unreleased card, not chargeable', parent: null }
  ] });
  const pr = (id, status, tgt) => ({ id, repo: 'NCompass Advanced Retail', status, tgt, draft: false });
  W(dir, 'merged.json', {
    90001: { merged: false, state: 'in flight', ver: '11.18', onBranch: false, prs: [pr(99001, 'active', 'releases/1118')] },
    90004: { merged: false, state: 'in flight', ver: NEXT, onBranch: false, prs: [pr(99003, 'active', 'releases/1120'), pr(99004, 'active', 'releases/1118')] },
    90005: { merged: true, state: 'merged', ver: NEXT, onBranch: false, prs: [pr(99005, 'completed', 'releases/1118'), pr(99006, 'active', 'releases/1120')] },
    // an Allens own-branch card whose only PR is in another repository (the Sync Tool), so it is not in pr-detail.json
    90008: { merged: false, state: 'in flight', ver: "releases/Allen's_Big_Release_Branch", onBranch: false, prs: [{ id: 99008, repo: 'Magento Sync Tool', status: 'active', tgt: "releases/Allen's_Big_Release_Branch", draft: false }] }
  });
  const e = spawnSync(pwsh, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'export-fixture.ps1')], { cwd: dir, encoding: 'utf8' });
  if (e.status !== 0 || !fs.existsSync(path.join(dir, 'plan-data.json'))) fail.push('export-plan.ps1 failed on the fixture: ' + (e.stderr || e.stdout).trim().split('\n').slice(-4).join(' | '));
  else {
    const P = JSON.parse(fs.readFileSync(path.join(dir, 'plan-data.json'), 'utf8').replace(/^﻿/, ''));
    if (P.schemaBranch !== 'releases/1118') fail.push('export: plan-data.schemaBranch is ' + JSON.stringify(P.schemaBranch) + ', expected the fixture backlog.json runSchemaBranch releases/1118');
    const arr = x => x == null ? [] : [].concat(x);
    const m4 = arr(P.merges && P.merges.Joe).find(x => x.card === 90004);
    if (!m4) fail.push('export: the Ready merge on the Next-release card 90004 is not in merges.Joe');
    else {
      if (m4.vern !== 18) fail.push('export VerN: the Next-release card ranks as ' + m4.vern + ', expected 18 (the schema-branch release)');
      // the 17 Nov order: an unmerged card with no explicit release sorts after every versioned card - tier 3 when it is a
      // customer card at PR stage (this BAW fixture card: '32' = tier 3, BAW third in Reliant/Smiths/BAW/Allens)
      if (!/^32/.test(String(m4.rank))) fail.push('export Rank: the Next-release BAW card at PR stage sorts as ' + m4.rank + ', expected tier 3 customer slot 2 (32...)');
      if (m4.merged !== false) fail.push('export Merged: 90004 has an active pull request into the schema branch but reads merged');
      if (m4.ver !== NEXT) fail.push('export: the card keeps its raw Coding Version in plan-data (build.js labels it): got ' + m4.ver);
    }
    const r4 = arr(P.reviews && P.reviews.Ian).find(x => x.card === 90004);
    if (!r4 || !r4.pr) fail.push('export: the review on 90004 is not in reviews.Ian with a pull request');
    else {
      if (r4.pr.id !== 99004 || r4.pr.tgt !== 'releases/1118') fail.push('export PrPick: the Next-release card picked PR ' + r4.pr.id + ' -> ' + r4.pr.tgt + ', expected 99004 -> releases/1118 (the schema branch)');
      if (!arr(r4.pr.sib).some(s => s.id === 99003)) fail.push('export PrPick: the sibling PR 99003 into releases/1120 is not listed');
      if (r4.vern !== 18) fail.push('export VerN (reviews): ' + r4.vern + ', expected 18');
    }
    const n5 = arr(P.rnOnly).find(x => x.card === 90005);
    if (!n5) fail.push('export: the release-notes-only Next-release card 90005 is not in rnOnly');
    else if (n5.merged !== true) fail.push('export Merged: 90005 has a completed pull request into the schema branch and only a sibling open into 1120, but does not read merged');
    // 17 Nov order, tier 0: code already merged into a release branch, with the release it is in (the schema branch's, 18)
    else if (!/^018/.test(String(n5.rank))) fail.push('export Rank: the merged card 90005 sorts as ' + n5.rank + ', expected tier 0 release 18 (018...)');
    const m1 = arr(P.merges && P.merges.Joe).find(x => x.card === 90001);
    if (!m1 || m1.vern !== 18 || m1.merged !== false) fail.push('export: the numeric 11.18 control card 90001 changed behaviour: ' + JSON.stringify(m1 && { vern: m1.vern, merged: m1.merged }));
    // tier 1: committed to 11.18, not merged
    else if (!/^118/.test(String(m1.rank))) fail.push('export Rank: the unmerged 11.18 card 90001 sorts as ' + m1.rank + ', expected tier 1 release 18 (118...)');
    // tier 2: Billing "Charge accepted", no PR, a worse Priority (3) and a Smiths tag - still above the BAW PR-stage card (tier 3)
    const ian = arr(P.reviews && P.reviews.Ian), r7 = ian.find(x => x.card === 90007);
    if (!r7) fail.push('export: the review on the chargeable card 90007 is not in reviews.Ian');
    else {
      if (!/^2/.test(String(r7.rank)) || r7.charge !== true) fail.push('export Rank: the chargeable card 90007 sorts as ' + r7.rank + ' (charge ' + r7.charge + '), expected tier 2');
      if (ian.findIndex(x => x.card === 90007) > ian.findIndex(x => x.card === 90004)) fail.push('export: the chargeable card 90007 sorts below the PR-stage customer card 90004 in reviews.Ian');
    }
    // tier 3, Allens slot (33...): an Allens own-branch card (non-numeric Coding Version) whose PR is in another repository
    // (23838, 17 Nov: a Sync Tool PR is only in merged.json, so the card read as having no PR and fell to tier 5)
    const r8 = ian.find(x => x.card === 90008);
    if (!r8) fail.push('export: the review on the Allens own-branch card 90008 is not in reviews.Ian');
    else if (!/^33/.test(String(r8.rank)) || r8.cust !== 4) fail.push('export Rank: the Allens own-branch card 90008 at PR stage (Sync Tool PR) sorts as ' + r8.rank + ' (cust ' + r8.cust + '), expected tier 3 Allens slot (33...)');
    // Charge accepted cards are gathered whatever their Coding Version (18 Nov, k1118chargeall): one with a blank version
    // ranks tier 2 (never 99 / tier 5), above the PR-stage customer card, and reaches a support tester's list; an
    // unreleased card that is not chargeable keeps today's rule and stays off it
    const r9 = ian.find(x => x.card === 90009);
    if (!r9) fail.push('export: the review on the chargeable no-release card 90009 is not in reviews.Ian');
    else {
      if (!/^2/.test(String(r9.rank)) || r9.charge !== true) fail.push('export Rank: the chargeable no-release card 90009 sorts as ' + r9.rank + ' (charge ' + r9.charge + '), expected tier 2');
      if (ian.findIndex(x => x.card === 90009) > ian.findIndex(x => x.card === 90004)) fail.push('export: the chargeable no-release card 90009 sorts below the PR-stage customer card 90004 in reviews.Ian');
    }
    const pr4 = arr(r4 && r4.preds);
    if (pr4.length !== 1 || pr4[0].id !== 92007 || pr4[0].who !== 'Fixture' || pr4[0].kind !== 'Test' || pr4[0].card !== 90009) fail.push('export: the review on 90004 does not carry exactly its open predecessor 92007 (Fixture, Test, card 90009): ' + JSON.stringify(r4 && r4.preds));
    const rn5 = arr(P.rnOnly).find(x => x.card === 90005);
    if (!rn5 || arr(rn5.preds).length !== 1 || arr(rn5.preds)[0].id !== 90010 || arr(rn5.preds)[0].kind !== 'card') fail.push('export: the notes-only card 90005 does not carry its open predecessor card 90010: ' + JSON.stringify(rn5 && rn5.preds));
    if (arr(P.reviews && P.reviews.Ian).some(x => x.card === 90007 && x.preds)) fail.push('export: a review with no predecessor links carries preds');
    const ft = arr(P.others && P.others['Fixture Tester']);
    if (!ft.some(x => x.card === 90009 && /^2/.test(String(x.rank)))) fail.push('export: the chargeable no-release card 90009 is not on the support tester\'s list at tier 2: ' + JSON.stringify(ft.map(x => [x.card, x.rank])));
    if (ft.some(x => x.card === 90010)) fail.push('export: the unreleased, not chargeable card 90010 reached a support tester\'s list (only Charge accepted and Allens cards join whatever their version)');
    console.log(`export-plan.ps1 via ${pwsh}: Next-release card 90004 vern ${m4 && m4.vern}, merged ${m4 && m4.merged}, rank ${m4 && m4.rank}, review PR ${r4 && r4.pr && r4.pr.id} -> ${r4 && r4.pr && r4.pr.tgt}; 90005 merged ${n5 && n5.merged}; control 90001 vern ${m1 && m1.vern}`);
  }
}

// scenario: hero of the day and Paul (Rupert, 20 Oct 2026). The hero is the dedicated person (never Paul, never
// someone off) whose actionable items unblock the most of OTHER people's open tasks downstream in the chain on the same
// card (Coding -> Code Review -> Test -> Merge, To Do included); each task counts once, the person's own and Paul's
// never; a clear lead is 2 more, or 25% more, than the next person, otherwise no line; a large queue alone never makes
// a hero; the wording rotates when the same person was hero the working day before; Paul's chip and list render from
// paul.json; the mascot is inline.
{
  const hdir = path.join(dir, 'hero');
  fs.mkdirSync(hdir);
  for (const f of fs.readdirSync(dir)) if (fs.statSync(path.join(dir, f)).isFile()) fs.copyFileSync(path.join(dir, f), path.join(hdir, f));
  W(hdir, 'plan-data.json', { ...planData(), merges: {}, mergesWaiting: {}, mergeOnly: [], rnOnly: [rnRow(90003)] });
  W(hdir, 'cards-by-version.json', cards); W(hdir, 'est.json', est);
  const S = "<span class='id wi'>";
  // Neil reviews card 95001, Joe reviews 95004 (and holds a 9,000m review: the biggest queue by far)
  const heroNarr = () => ({ ...narrative, people: [{ key: 'Joe', label: 'Joe' }, { key: 'Neil', label: 'Neil' }, { key: 'Rupert', label: 'Rupert' }],
    lanes: [{ rank: 'P1', colour: 'accent', title: 'fixture lane', sub: 'fixture', items: [
      { id: 'fx-neil-rev', who: 'Neil', mins: '60m', what: `Review ${S}95001</span>, the fixture card.` },
      { id: 'fx-joe-rev', who: 'Joe', mins: '9000m', what: `Review ${S}95004</span>, a huge fixture review.` },
      { id: 'fx-rupert-wait', who: 'Rupert', what: `${S}90004</span> your review.`, waitsOn: { on: 'Paul', why: 'fixture' } },
      { id: 'fx-paul-big', who: 'Paul', mins: '9000m', what: `Review ${S}90003</span>, a huge fixture review.` }
    ] }, narrative.lanes[1]] });
  let tid = 97000;
  const task = (card, title, whoName, state = 'To Do') => ({ id: ++tid, fields: { 'System.State': state, 'System.Title': title + ' - fixture', 'System.AssignedTo': who(whoName), 'System.Parent': card, 'System.ChangedDate': '2026-10-05T09:00:00Z' } });
  const chainTasks = (onNeil, onJoe) => {
    const out = [task(95001, 'Code Review', 'Neil Cumpstey', 'Ready to Start'), task(95004, 'Code Review', 'Joe Fisk', 'Ready to Start'),
      // never counted: the reviewer's own merge, Paul's task, a release note (not chained), an upstream Coding task
      task(95001, 'Merge after Testing Completed Successfully', 'Neil Cumpstey'), task(95001, 'Test', 'Copilot Coding'),
      task(95001, 'Update release notes', 'Rupert Woolger', 'Ready to Start'), task(95004, 'Coding', 'Ian Woodcock', 'Done')];
    out.pop();                                                            // (a closed task is not in open-tasks.json at all)
    for (let i = 0; i < onNeil; i++) out.push(task(95001, i % 3 === 2 ? 'Merge after Testing Completed Successfully' : 'Test', i % 3 === 2 ? 'Joe Fisk' : 'David Fogarty'));
    for (let i = 0; i < onJoe; i++) out.push(task(95004, 'Test', i % 2 ? 'Rupert Woolger' : 'Ian Woodcock'));
    return { items: tasks.items.concat(out) };
  };
  W(hdir, 'paul.json', { now: [{ task: 93001, title: 'Fixture hand-back', state: 'Ready to Start', card: 90002, cardTitle: 'Fixture', from: 'Joe Fisk', handedBack: true }],
    handedBack: 3, ready: [{ card: 90003, title: 'Fixture ready card', tags: ['cocoder-ready-opus'], ver: null }], questions: [{ card: 90001, title: 'Fixture question card', task: 93002, who: 'Neil Cumpstey' }], decisions: { total: 2, open: 1 } });
  const hrun = () => spawnSync(process.execPath, ['build.js'], { cwd: hdir, encoding: 'utf8', env: Object.assign({}, process.env, { RUNWAY_BUILT_AT: '2026-10-06T10:00:00Z' }) });
  const heroOf = () => { const h = fs.readFileSync(path.join(hdir, 'release-runway.html'), 'utf8'); return { h, who: (h.match(/<div class="hero" data-hero="([^"]*)"/) || [])[1] || null, line: ((h.match(/<p class="hero-line">([\s\S]*?)<\/p>/) || [])[1] || '').replace(/<[^>]+>/g, '') }; };
  const scenario = (label, onNeil, onJoe, want) => {
    W(hdir, 'narrative.json', heroNarr()); W(hdir, 'open-tasks.json', chainTasks(onNeil, onJoe));
    const r = hrun();
    if (r.status !== 0) { fail.push(`hero (${label}): build.js refused the fixture: ` + (r.stderr || r.stdout).trim().split('\n').pop()); return null; }
    const got = heroOf();
    if (got.who !== want) fail.push(`hero (${label}): ${onNeil} tasks behind Neil, ${onJoe} behind Joe - expected ${want || 'no hero'}, got ${got.who || 'no hero'}`);
    return got;
  };
  // (a) 3 behind Neil vs 0 behind Joe: Neil, though Joe holds the far bigger queue; Neil's own merge, Paul's test and
  // the release note do not count; yesterday's hero was Neil with phrasing 0, so today's wording moves on
  W(hdir, 'hero.json', { history: [{ date: '2026-10-05', who: 'Neil', phrase: 0, icon: 'hero-cape' }] });
  const a = scenario('a', 3, 0, 'Neil');
  if (a && a.who === 'Neil') {
    if (!/^Hero of the day: Neil, with 3 items for David and Joe waiting on Neil's reviews \(the 95001 review first\)\./.test(a.line)) fail.push('hero (a): the wording did not rotate, or miscounts whose tasks it unblocks: ' + a.line.slice(0, 140));
    if (!/<div class="hero" data-hero="Neil" data-unblocks="3" data-next="0" data-tasks="[\d,]+"><svg class="mascot mascot-hero" aria-hidden="true"/.test(a.h)) fail.push('hero (a): the hero block lacks its counts or an inline aria-hidden mascot');
    if (!/data-filter="Paul"[^>]*><svg class="mascot mascot-chip"/.test(a.h)) fail.push('Paul: no chip with his robot');
    if (!/data-who="Paul" data-wait="Neil"/.test(a.h)) fail.push('Paul: his question waiting on Neil is not under "Waiting on others"');
    if (!/Paul's catching up: 3 handed-back tasks/.test(a.h)) fail.push('Paul: the catching-up line is missing with 3 handed back and work waiting on him');
    const hist = JSON.parse(fs.readFileSync(path.join(hdir, 'hero.json'), 'utf8')).history;
    if (!hist.some(x => x.date === PLAN && x.who === 'Neil' && x.phrase === 1)) fail.push('hero: hero.json did not record today\'s hero and phrasing');
    fs.copyFileSync(path.join(here, fs.existsSync(path.join(here, 'smoke.js')) ? 'smoke.js' : 'release-runway-smoke.js'), path.join(hdir, 'smoke.js'));
    spawnSync(process.execPath, ['patch-ledger.js'], { cwd: hdir, encoding: 'utf8' });
    const sm = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: hdir, encoding: 'utf8' });
    if (!/SMOKE OK/.test(sm.stdout)) fail.push('hero: smoke.js fails the hero fixture page: ' + sm.stdout.trim().split('\n').slice(-3).join(' | '));
  }
  scenario('b: 6 vs 5, neither 2 more nor 25% more', 6, 5, null);
  scenario('b2: 2 vs 1, 25% more', 2, 1, 'Neil');
  scenario('c: 3 vs 1, two more', 3, 1, 'Neil');
  scenario('d: 4 vs 5, 25% more for Joe', 4, 5, 'Joe');
  scenario('e: 1 vs 1, a tie', 1, 1, null);
  scenario('f: nothing downstream of anyone, whatever the queues', 0, 0, null);
  console.log('hero fixture: chain counts, the lead rule, own and Paul\'s tasks excluded, rotation, Paul\'s chip - checked');
}

// scenario: who's in and release progress (Rupert, 22 Oct 2026). On the fixture Tuesday Ian is off by his normal pattern
// (one off: no banner). (a) The release table gets one stacked bar per release from release-progress.json: 11.18 holds a
// Done card, a card in test in the NCM area, two awaiting merge and one docs-only - 20% closed (1 of 5), "+1 closed" from
// day-events.json. (b) An "Off today" page toggle for Neil, who has items, refuses the build and says it came from the page.
// (c) Toggles for David (no items) make two of the four off: "Skeleton crew", naming who covers reviews and merges, and the
// masthead says who marked it; a stale toggle and one for someone outside the four are ignored. (d) A Saturday with nobody
// of the four in is "Gone fishing": no chips, no work lanes, the next working day named; smoke.js passes it.
{
  const sdir = path.join(dir, 'staff');
  fs.mkdirSync(sdir);
  for (const f of fs.readdirSync(dir)) if (fs.statSync(path.join(dir, f)).isFile()) fs.copyFileSync(path.join(dir, f), path.join(sdir, f));
  fs.copyFileSync(path.join(here, fs.existsSync(path.join(here, 'smoke.js')) ? 'smoke.js' : 'release-runway-smoke.js'), path.join(sdir, 'smoke.js'));
  for (const f of ['absences.json', 'hero.json', 'paul.json']) fs.rmSync(path.join(sdir, f), { force: true });
  const area = a => 'NCompass Advanced Retail\\' + a;
  W(sdir, 'plan-data.json', planData()); W(sdir, 'narrative.json', narrative); W(sdir, 'cards-by-version.json', cards); W(sdir, 'est.json', est);
  W(sdir, 'open-tasks.json', { items: tasks.items.concat([{ id: 91011, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Test - Fixture - NCM card', 'System.AssignedTo': who('David Fogarty'), 'System.Parent': 90011, 'System.ChangedDate': '2026-10-05T09:00:00Z' } }]) });
  const pc = (id, state, ver, a) => ({ id, fields: { 'System.WorkItemType': 'Bug', 'System.State': state, 'Custom.CodingVersion': ver, 'System.AreaPath': a } });
  W(sdir, 'release-progress.json', { items: [pc(90001, 'In Progress', '11.18', area('NCompass')), pc(90002, 'In Progress', '11.18', area('WAS')), pc(90003, 'In Progress', '11.18', 'NCompass Advanced Retail'),
    pc(90004, 'In Progress', NEXT, area('Anywhere')), pc(90010, 'Done', '11.18', area('NCompass')), pc(90011, 'In Progress', '11.18', area('NCM'))] });
  W(sdir, 'day-events.json', { day: '2026-10-05', closed: [{ id: 90010, type: 'Bug' }, { id: 91999, type: 'Task' }] });
  const srun = (extraEnv) => spawnSync(process.execPath, ['build.js'], { cwd: sdir, encoding: 'utf8', env: Object.assign({}, process.env, { RUNWAY_BUILT_AT: '2026-10-05T18:00:00Z' }, extraEnv || {}) });
  const page = () => fs.readFileSync(path.join(sdir, 'release-runway.html'), 'utf8');
  const smokeOk = label => {
    fs.rmSync(path.join(sdir, 'merge-test-tmp'), { recursive: true, force: true });
    const l = spawnSync(process.execPath, ['patch-ledger.js'], { cwd: sdir, encoding: 'utf8' });
    if (l.status !== 0) fail.push(`${label}: patch-ledger.js: ` + (l.stderr || l.stdout).trim());
    const sm = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: sdir, encoding: 'utf8' });
    if (!/SMOKE OK/.test(sm.stdout)) fail.push(`${label}: smoke.js fails the fixture page: ` + sm.stdout.trim().split('\n').filter(x => /^ {2}/.test(x)).join(' | '));
  };
  // (a) progress bars and the one-off strip
  let r = srun();
  if (r.status !== 0) fail.push('staff (a): build.js refused the fixture: ' + (r.stderr || r.stdout).trim().split('\n').pop());
  else {
    const h = page();
    const row = (h.match(/<div class="prog-row" data-release="11\.18"[\s\S]*?<p class="prog-key">/) || [''])[0];
    if (!/data-total="5" data-done="1" data-pct="20"/.test(row)) fail.push('staff (a): 11.18 is not 20% closed (1 of 5): ' + row.slice(0, 160));
    if (!/<span class="prog-pct">20%<\/span><span class="prog-of">closed \(1 of 5\)<\/span><span class="prog-today">\+1 closed Mon 5 Oct<\/span>/.test(row)) fail.push('staff (a): the 11.18 headline is not "20% closed (1 of 5) +1 closed Mon 5 Oct"');
    for (const [seg, n] of [['done', 1], ['docs', 1], ['merge', 2], ['test-ncm', 1]]) if (!new RegExp(`data-seg="${seg}" data-n="${n}"`).test(row)) fail.push(`staff (a): 11.18 has no ${seg} segment of ${n}`);
    if (/data-seg="dev"/.test(row)) fail.push('staff (a): 11.18 shows a development segment it does not have');
    if (!/Testing, by area:/.test(h) || !/Anywhere &amp; API/.test(h)) fail.push('staff (a): the legend does not name the testing areas');
    if (!/<li class="av is-off" data-person="Ian" data-date="2026-10-06" data-reason="home">/.test(h)) fail.push('staff (a): Ian is not greyed as a normal non-working day');
    if (/data-banner="skeleton"/.test(h)) fail.push('staff (a): a skeleton-crew banner with only one of the four off');
    smokeOk('staff (a)');
  }
  // (b) a page toggle for someone with items refuses the build, naming the page
  W(sdir, 'absences.json', [{ id: '2026-10-06-Neil', data: { person: 'Neil', date: '2026-10-06', off: true, byName: 'David Fogarty' } }]);
  r = srun();
  if (r.status === 0 || !/reported off on the page: Neil/.test(r.stderr)) fail.push('staff (b): a page toggle for Neil, who has items, did not refuse the build: ' + (r.stderr || r.stdout).trim().split('\n').pop());
  // (c) toggles for David (no items): skeleton crew; stale and outside-the-four toggles ignored
  W(sdir, 'absences.json', [{ id: '2026-10-06-David', data: { person: 'David', date: '2026-10-06', off: true, byName: 'Joe <b>Fisk</b>' } },
    { id: '2026-10-05-Joe', data: { person: 'Joe', date: '2026-10-05', off: true } }, { id: '2026-10-06-Rupert', data: { person: 'Rupert', date: '2026-10-06', off: true } }]);
  r = srun();
  if (r.status !== 0) fail.push('staff (c): build.js refused the fixture: ' + (r.stderr || r.stdout).trim().split('\n').pop());
  else {
    const h = page();
    if (!/2 ignored/.test(r.stdout)) fail.push('staff (c): the stale toggle and the one outside the four were not both ignored');
    if (!/<li class="av is-off" data-person="David" data-date="2026-10-06" data-reason="page">/.test(h)) fail.push('staff (c): David is not greyed from the page toggle');
    if (!/<li class="av is-in" data-person="Joe"/.test(h)) fail.push('staff (c): a stale toggle greyed Joe');
    if (!/data-banner="skeleton"><strong>Skeleton crew[\s\S]*?Only Neil and Joe are in\. Neil and Joe cover reviews and merges\./.test(h)) fail.push('staff (c): no skeleton-crew banner naming who is in and who covers reviews and merges');
    if (!/<p class="mast-absence">David is off Tue 6 Oct, marked on the page by Joe &lt;b&gt;Fisk&lt;\/b&gt;\.<\/p>/.test(h)) fail.push('staff (c): the masthead does not say who marked David off (escaped)');
    if (/data-date="2026-10-0[7-9]" data-reason="page"|data-date="2026-10-1\d" data-reason="page"/.test(h)) fail.push('staff (c): a page toggle shows in the look-ahead');
    smokeOk('staff (c)');
  }
  fs.rmSync(path.join(sdir, 'absences.json'), { force: true });
  // (d) Saturday: nobody of the four is in - Gone fishing
  W(sdir, 'narrative.json', { ...narrative, planDate: '2026-10-10', people: [{ key: 'Rupert', label: 'Rupert' }], notes: { Rupert: 'fixture' },
    lanes: [{ rank: 'P1', colour: 'accent', title: 'fixture lane', sub: 'fixture', items: [{ id: 'fx-rupert-rn', who: 'Rupert', what: 'Release notes only', queueFrom: ['rn', null, {}] }] }, narrative.lanes[1]] });
  r = srun({ RUNWAY_BUILT_AT: '2026-10-09T18:00:00Z' });
  if (r.status !== 0) fail.push('staff (d): build.js refused the Saturday fixture: ' + (r.stderr || r.stdout).trim().split('\n').pop());
  else {
    const h = page();
    if (!/data-variant="gone-fishing"/.test(h) || !/Gone fishing/.test(h)) fail.push('staff (d): nobody of the four in, but the page is not "Gone fishing"');
    if (/data-filter="/.test(h) || /fixture lane/.test(h)) fail.push('staff (d): the "Gone fishing" page still shows chips or work lanes');
    if (!/Next working day: <strong>Mon 12 Oct<\/strong>/.test(h)) fail.push('staff (d): the next working day is not Mon 12 Oct');
    smokeOk('staff (d)');
  }
  console.log('staff fixture: progress bars, page toggles (refusal, skeleton crew, ignored entries, escaping), gone fishing - checked');
}

// release timeline (26 Oct 2026): a one-item fixture is drawn under the masthead with its bar, flag and chip; an empty
// target release is one line, never an empty chart
{
  const day = (iso, wd, dom) => ({ iso, wd, dom, mon: 'Oct' });
  const it = { id: 't1', card: 4242, title: 'Fixture card', stage: 'review', owner: 'Joe Fisk', mins: 30, segs: [{ d: 0, a: 0.1, b: 0.3 }], start: 0.1, end: 0.3, crit: true };
  const sc = { reassign: {}, capacity: { 'Joe Fisk': 240 }, items: [it], last: { id: 't1', owner: 'Joe Fisk', stage: 'review', card: 4242, day: 0, end: 0.3 }, code: { id: 't1', owner: 'Joe Fisk', stage: 'review', card: 4242, day: 0, end: 0.3 } };
  const tl = { release: '9.99', planDate: '2026-10-05', now: '10:00', empty: false, openCards: 1,
    days: [day('2026-10-05', 'Mon', 5), day('2026-10-06', 'Tue', 6), day('2026-10-07', 'Wed', 7)],
    people: [{ full: 'Joe Fisk', key: 'Joe', name: 'Joe', role: 'Developer', cap: { realistic: 240, best: 240 }, unavail: [null, null, { kind: 'off', label: 'Off' }] }],
    scenarios: { realistic: sc, best: sc }, counts: [[2, 'cards open']], chips: { notStarted: [{ card: 4243, title: 'Not started' }], queries: [], finished: [], prNoTasks: [], noOwner: [] },
    assumptions: { estimates: { docs: 45, merge: 15 }, capacity: { testerPace: 397, support: { realistic: 60, best: 180 } }, unestimated: [] } };
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(tl));
  let r = run();
  if (r.status !== 0) fail.push('timeline: build.js refused the fixture: ' + (r.stderr || r.stdout).trim().split('\n').pop());
  else {
    spawnSync(process.execPath, ['patch-ledger.js'], { cwd: dir, encoding: 'utf8' });
    const h = fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8');
    if (!/<\/header>\s*<section class="tl" id="timeline" data-release="9\.99"/.test(h)) fail.push('timeline: not directly under the masthead');
    if (!/data-tl-item="t1" href="https:\/\/findesolutions\.visualstudio\.com\/NCompass%20Advanced%20Retail\/_workitems\/edit\/4242" target="_blank" rel="noopener"/.test(h)) fail.push('timeline: the fixture bar is not a real link');
    if (!/9\.99 ready to release Mon 5 Oct<\/text>/.test(h)) fail.push('timeline: no release flag for Mon 5 Oct');
    if (!/edit\/4243" target="_blank" rel="noopener" title="Not started">4243<\/a>/.test(h)) fail.push('timeline: the not-started chip is missing');
    const s = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: dir, encoding: 'utf8' });
    if (!/SMOKE OK/.test(s.stdout)) fail.push('timeline: smoke failed on the fixture: ' + (s.stdout + s.stderr).split('\n').filter(l => /^\s{2}/.test(l)).slice(0, 2).join(' | '));
  }
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({ release: '9.99', empty: true }));
  r = run();
  if (r.status !== 0) fail.push('timeline: build.js refused the empty fixture');
  else if (!/9\.99 has no open cards left/.test(fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8')) || /class="tl-svg"/.test(fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8'))) fail.push('timeline: an empty release does not show its one line, or still draws a chart');
  fs.rmSync(path.join(dir, 'timeline.json'), { force: true });
  console.log('timeline fixture: one bar under the masthead, flag, chip, empty release - checked');
}

// DO NOT START (Rupert, 19 Nov 2026): a card marked DO NOT START - the Coding Version picklist value, or a tag of the
// same words - stays on its person's and its release's lists, marked held, but takes no capacity: never numbered,
// never in the timeline's schedule (its test and merge are not placed), never on the critical path, never in Paul's
// ordered ready queue.
{
  const DNS = 90007, MERGE_T = 97001, TEST_T = 97002;
  if (!RR.isDoNotStart || !RR.isDoNotStart({ fields: { 'Custom.CodingVersion': 'DO NOT START' } }) || !RR.isDoNotStart({ tags: ['BAW', 'Do Not Start'], fields: {} })
    || !RR.isDoNotStart({ fields: { 'System.Tags': 'BAW; DO NOT START', 'Custom.CodingVersion': '11.18' } })
    || RR.isDoNotStart({ fields: { 'System.Tags': 'BAW', 'Custom.CodingVersion': '11.18' } }) || RR.isDoNotStart({ fields: { 'Custom.CodingVersion': 'DO NOT START YET' } }))
    fail.push('DO NOT START: the shared config does not recognise the Coding Version / tag spellings (or matches too much)');
  const cardsD = { items: cards.items.concat([{ id: DNS, fields: { 'System.WorkItemType': 'Bug', 'System.State': 'In Progress', 'System.Title': 'Fixture - do not start card', 'Custom.CodingVersion': '11.18', 'System.Tags': 'DO NOT START' } }]) };
  const tasksD = { items: tasks.items.concat([
    { id: MERGE_T, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Merge after Testing Completed Successfully - Fixture - do not start card', 'System.AssignedTo': who('Joe Fisk'), 'System.Parent': DNS, 'System.ChangedDate': '2026-10-05T09:00:00Z' } },
    { id: TEST_T, fields: { 'System.State': 'Ready to Start', 'System.Title': 'Test - Fixture - do not start card', 'System.AssignedTo': who('David Pinder'), 'System.Parent': DNS, 'System.ChangedDate': '2026-10-05T09:00:00Z' } }]) };
  const estD = { items: [{ id: DNS, fields: { 'Custom.EstimatedTestMins': 300, 'Custom.EstimatedCodeReviewMins': 600 } }] };
  const dnsRow = { ...mergeRow, card: DNS, task: MERGE_T, title: 'Fixture - do not start card', schema: false, rank: '1180 9', prs: [{ id: 99007, repo: 'NCompass Advanced Retail', tgt: 'releases/1118', draft: false }], ageDays: 0, readySince: 'Mon 5 Oct 10:00' };
  const pd = planData(); pd.merges.Joe = [mergeRow, dnsRow, nextRow];
  W(dir, 'cards-by-version.json', cardsD); W(dir, 'open-tasks.json', tasksD); W(dir, 'est.json', estD);
  W(dir, 'plan-data.json', pd); W(dir, 'narrative.json', narrative);
  W(dir, 'paul.json', { now: [], handedBack: 0, questions: [], ready: [
    { card: 90008, title: 'Fixture - Paul ready card', tags: ['cocoder-ready-opus'], ver: '11.18' },
    { card: 90009, title: 'Fixture - Paul do not start card', tags: ['cocoder-ready-opus'], ver: 'DO NOT START', dns: true }] });
  fs.rmSync(path.join(dir, 'timeline.json'), { force: true });
  const rb = run();
  if (rb.status !== 0) fail.push('DO NOT START: build.js refused the fixture: ' + (rb.stderr || rb.stdout).trim().split('\n').pop());
  else {
    spawnSync(process.execPath, ['patch-ledger.js'], { cwd: dir, encoding: 'utf8' });
    const h = fs.readFileSync(path.join(dir, 'release-runway.html'), 'utf8');
    const its = [...h.matchAll(/<li class="item([^"]*)" data-who="(\w+)"([^>]*)>([\s\S]*?)\n      <\/li>/g)].map(m => ({ cls: m[1], who: m[2], attrs: m[3], body: m[4] }));
    const held = its.find(x => x.who === 'Joe' && /edit\/90007"/.test(x.body));
    if (!held || !/\bis-waiting\b/.test(held.cls) || !/\bis-held\b/.test(held.cls) || /data-seq/.test(held.attrs) || !/data-wait="DO NOT START"/.test(held.attrs) || !/<span class="waits waits-held">Held: do not start<\/span>/.test(held.body))
      fail.push('DO NOT START: 90007 is not a held, unnumbered entry in Joe\'s lane marked "Held: do not start": ' + JSON.stringify(held && { cls: held.cls, attrs: held.attrs }));
    const joeNum = its.filter(x => x.who === 'Joe' && !/is-waiting/.test(x.cls));
    if (joeNum.some(x => /edit\/90007"/.test(x.body))) fail.push('DO NOT START: 90007 is still in Joe\'s numbered running order');
    if (!joeNum.some(x => /edit\/90001"/.test(x.body)) || !joeNum.some(x => /edit\/90004"/.test(x.body))) fail.push('DO NOT START: Joe\'s other ready merges (90001, 90004) left his numbered list');
    const row18 = (h.match(/<th scope="row">11\.18<\/th>[\s\S]*?<\/tr>/) || [''])[0];
    if (!/<td>4 <small>· 1 held: do not start<\/small><\/td>/.test(row18)) fail.push('DO NOT START: the 11.18 release row does not list the card as held: ' + row18.replace(/\s+/g, ' ').slice(0, 200));
    if (/David P?\b[^<]*<\/b> \d/.test(row18.replace(/<b>/g, '<b>'))) fail.push('DO NOT START: the card\'s test estimate puts David on the 11.18 critical path');
    if (!/Held, DO NOT START — listed, but no time planned[^<]*<a [^>]*>90007</.test(h)) fail.push('DO NOT START: the release note does not name the held card');
    const paul = its.find(x => x.who === 'Paul' && /edit\/90009"/.test(x.body));
    if (!paul || !/is-held/.test(paul.cls) || /data-seq/.test(paul.attrs)) fail.push('DO NOT START: Paul\'s do-not-start card is not a held entry on his lane');
    if (its.some(x => x.who === 'Paul' && !/is-waiting/.test(x.cls) && /edit\/90009"/.test(x.body))) fail.push('DO NOT START: Paul\'s do-not-start card is in his ordered ready queue');
    if (!its.some(x => x.who === 'Paul' && !/is-waiting/.test(x.cls) && /edit\/90008"/.test(x.body))) fail.push('DO NOT START: Paul\'s control ready card 90008 left his ready queue');
    const s = spawnSync(process.execPath, ['smoke.js', 'release-runway.html'], { cwd: dir, encoding: 'utf8' });
    if (!/SMOKE OK/.test(s.stdout)) fail.push('DO NOT START: smoke failed on the fixture: ' + (s.stdout + s.stderr).split('\n').filter(l => /^\s{2}/.test(l)).slice(0, 3).join(' | '));
  }
  fs.rmSync(path.join(dir, 'paul.json'), { force: true });
  // the timeline: the held card is a chip, and neither its test (300m on David) nor its merge is scheduled
  const tlSrc = src('timeline.js');
  if (!tlSrc) fail.push('DO NOT START: timeline.js not found');
  else {
    fs.copyFileSync(tlSrc, path.join(dir, 'timeline.js'));
    const st = fs.existsSync(path.join(dir, 'steering.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'steering.json'), 'utf8').replace(/^﻿/, '')) : {};
    W(dir, 'steering.json', Object.assign({}, st, { timelineRelease: '11.18', decisions: [] }));
    const rt = spawnSync(process.execPath, ['timeline.js', '--date', PLAN, '--now', '09:00'], { cwd: dir, encoding: 'utf8' });
    if (rt.status !== 0) fail.push('DO NOT START: timeline.js failed on the fixture: ' + (rt.stderr || rt.stdout).trim().split('\n').pop());
    else {
      const T = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
      const placed = T.scenarios.realistic.items.concat(T.scenarios.best.items);
      if (placed.some(x => x.card === DNS)) fail.push('DO NOT START: the timeline schedules a task of 90007: ' + placed.filter(x => x.card === DNS).map(x => x.stage + ' ' + x.owner).join(', '));
      if (!placed.some(x => x.card === 90001 && x.stage === 'merge')) fail.push('DO NOT START: the timeline lost the control merge on 90001');
      if (!(T.chips.held || []).some(c => c.card === DNS && c.dns)) fail.push('DO NOT START: 90007 is not in the timeline\'s held chips');
      if (!T.counts.some(c => c[1] === 'held' && c[0] === 1)) fail.push('DO NOT START: the timeline counts do not show 1 held: ' + JSON.stringify(T.counts));
      if (T.people.some(p => p.full === 'David Pinder')) fail.push('DO NOT START: the tester is on the timeline only for the held card\'s test');
    }
    fs.rmSync(path.join(dir, 'timeline.json'), { force: true });
  }
  console.log('DO NOT START fixture: held entry in the lane, release row, Paul\'s queue, timeline chip, no capacity - checked');
}

fs.rmSync(dir, { recursive: true, force: true });
console.log(fail.length ? 'MERGE FAIL:\n  ' + fail.join('\n  ') : 'MERGE OK');
process.exit(fail.length ? 1 : 0);
