// Monday 12 Oct 2026, built on Friday 9 Oct evening by the standing 6pm job. Ian is off (Wed-Fri): no
// items, no chip, and nothing on anyone's list may wait on him today. Neil is back (Mon-Thu). Test, then
// merge (lead's decision, 5 Oct): a pull request is completed only after its test passes, by the
// developer's "Merge after Testing Completed Successfully" task. The standing order of 5 Oct: 11.17,
// then 11.18; merged code first, then schema, then customer, then Service Job, then Priority. EWS (21405)
// and 21820 stay called out (standing decisions of 29 Sep and 5 Oct) - EWS's move to 11.19 on Friday is
// flagged, not acted on. Both of David's called-out tests are gated by Joe, so they follow David's merged
// 11.18 tests rather than lead his day (item 1 may not wait on someone who starts at the same time).
// Every hand-written claim carries `needs`, which build.js checks against open-tasks.json.
const fs = require('fs');
const { execFileSync } = require('child_process');
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const W = n => `<span class='id wi'>${n}</span>`;
const P = n => `<span class='id pr'>${n}</span>`;
const ST = n => `<span class='id pr st'>${n}</span>`;      // Sync Tool repo PR
const REL = "<span class='tag tag-reliant'>Reliant</span>";
const BAW = "<span class='tag tag-baw'>BAW</span>";
const SMI = "<span class='tag tag-smiths'>Smiths</span>";
const SCH = "<span class='tag tag-schema'>SchemaChange</span>";
const NONE = ['david', null, { card: -1 }];                  // an empty source: hand-written rows only

const PACE = 550;   // David: estimated minutes of tests closed per working day, 28 Sep - 9 Oct (actuals.ps1, ten working days)
const BUILT = process.argv[2] || '19:30';
const D = readJson('plan-data.json');
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const v17 = openCards.filter(c => c.fields['Custom.CodingVersion'] === '11.17');
const v18 = openCards.filter(c => c.fields['Custom.CodingVersion'] === '11.18');
const notStarted = v18.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
const byState = {};
for (const c of notStarted) byState[c.fields['System.State']] = (byState[c.fields['System.State']] || 0) + 1;
const stateList = Object.entries(byState).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s === 'Queries' ? 'in Queries' : s}`).join(', ');
const conflicts = D.prs.filter(p => p.merge === 'conflicts').length;
const mergedOf = new Map(); for (const l of [D.davidTests, ...Object.values(D.reviews), ...Object.values(D.others), D.rnOnly]) for (const r of l) mergedOf.set(r.card, r.merged);
const readyMins = D.davidTests.filter(t => !t.blocked).reduce((s, t) => s + (t.mins || 0), 0);
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const testMins = (who, ver) => (D.others[who] || []).filter(x => x.kind === 'Test' && [].concat(ver).includes(x.ver)).reduce((s, x) => s + (x.mins || 0), 0);
const revCount = (who, ver) => (D.reviews[who] || []).filter(r => [].concat(ver).includes(r.ver)).length;
const revMins = (who, ver) => (D.reviews[who] || []).filter(r => [].concat(ver).includes(r.ver)).reduce((s, r) => s + (+r.cr || 0), 0);

// the merge chain as the board shows it tonight
const relIds = new Set(openCards.map(c => c.id));
const mergeTasks = TASKS.filter(t => MERGE_RE.test(t.fields['System.Title']) && relIds.has(t.fields['System.Parent']));
const mergeBy = s => mergeTasks.filter(t => t.fields['System.State'] === s).length;
const who1 = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName.split(' ')[0] : 'nobody';
const mergeHolders = {}; for (const t of mergeTasks) mergeHolders[who1(t)] = (mergeHolders[who1(t)] || 0) + 1;
const holderList = Object.entries(mergeHolders).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ');
const readyMerges = Object.values(D.merges || {}).flat();

// the release train, measured now (rev-list + merge-tree, nothing checked out; fetched before the build)
const GIT = process.env.LOCALAPPDATA + '\\Programs\\Git\\cmd\\git.exe', REPO = 'C:\\Work\\nc-agent';
// SchemaChanges.vb is several megabytes: without maxBuffer the show is cut and the max Case reads 4562
const git = a => { try { return execFileSync(GIT, ['-C', REPO, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim(); } catch (e) { return (e.stdout || '').trim(); } };
const step = (from, to) => {
  const n = +git(['rev-list', '--count', `origin/releases/${to}..origin/releases/${from}`]);
  const mt = git(['merge-tree', '--write-tree', '--name-only', `origin/releases/${to}`, `origin/releases/${from}`]);
  const files = mt.split('\n').slice(1).map(s => s.trim()).filter(s => s && !/^(Auto-merging|CONFLICT)/.test(s));
  return { n, files };
};
const s1 = step('1118', '1119'), s2 = step('1119', '1120');
const schemaOf = b => { const src = git(['show', `origin/releases/${b}:Libraries/NCompassLib/DatabaseMigration/SchemaChanges.vb`]); return Math.max(0, ...[...src.matchAll(/^\s*Case (\d+)/gm)].map(m => +m[1])); };
const sch = { 1118: schemaOf('1118'), 1119: schemaOf('1119'), 1120: schemaOf('1120') };
const nConf = s1.files.length + s2.files.length;
const confText = n => n ? `${n} conflict${n === 1 ? '' : 's'}` : 'no conflicts';
const trainLevel = s1.n + s2.n === 0;
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1118']);
const trainText = trainLevel ? `level at schema step ${sch[1118]}` : `${s1.n} commits from 1118 to merge up into 1119 (${confText(s1.files.length)})${s2.n ? ` and ${s2.n} from 1119 into 1120 (${confText(s2.files.length)})` : ', 1120 level with 1119'}`;

// Friday as the board shows it (day-events.json from dayevents.ps1 -Day 2026-10-09), so the "expired" line is not guessed
const EV = fs.existsSync('day-events.json') ? readJson('day-events.json') : { closed: [], prs: [], git: [] };
const uniq = a => [...new Set(a)];
const closedBy = (who, re) => uniq(EV.closed.filter(c => c.type === 'Task' && re.test(c.title) && (c.by || c.assigned || '').startsWith(who)).map(c => c.parent));
const davidTests = closedBy('David Fogarty', /^Test\b/), joeReviews = closedBy('Joe', /^Code Review/);
const relPrs = EV.prs.filter(p => /^releases\//.test(p.tgt));
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

const people = [
  { key: 'Neil', label: 'Neil' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Charlie', label: 'Charlie', small: true }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t12`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not, so one flagged READY SINCE an earlier day needs a look first, and one flagged NOT YET still has its review or test open. A SchemaChange row: confirm the migration step is on the release branch before completing.',
  queueFrom: ['merges', who]
}] : [];

const outsideChain = 13 + relPrs.filter(p => ['21473', '21740'].includes(String(p.wi))).length;

const N = {
  titleDate: '',
  planDate: '2026-10-12',
  mastDate: `Mon 12 Oct · built Fri 9 Oct ${BUILT} · Ian is off (back Wednesday) · Neil is back · test, then merge`,
  thesis: `<strong>Monday's gate is Joe's list.</strong> Both of David's called-out tests wait on him: 21820's re-test on task 22221 (the results summary row David raised on Friday morning) and EWS on a build of PR 3578, which still conflicts and is now ${ewsBehind} commits behind releases/1118. EWS moved to 11.19 on Friday afternoon while its pull request still targets releases/1118 — decision 1. Joe also holds 15210's two serial-number checks, which gate David's 15210 test, and four items that have not moved for two to five working days. Neil is back with ${D.reviews.Neil.length} reviews: 20062 and 20570 are re-reviews that Jordan and Ben are waiting on, and 21742 gates David. Ian is off until Wednesday, so his ${D.reviews.Ian.length} reviews wait. On Friday two more pull requests were completed before their tests (21473 and 21740, with their Merge tasks removed), making ${outsideChain} in four days. The release branches: ${trainText}.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over his last ten working days he closed about ${PACE} estimated minutes of tests a day; Friday's three closures came to 300. ${mergeTasks.length} Merge tasks are open across the four releases, none ready. 21997 and 20238 are tested and merged with no task left open — only the cards are still to close.`,
  notes: {
    Neil: `Back today, 08:00–16:30. Start with the reviews someone is waiting on: 20062 (BAW — Jordan's re-test follows) and 20570 (BAW — Ben's re-test follows), then 21742 (Stock Bins, SchemaChange — Cocoder cleared its conflicts on Friday; David's test follows) and the rest of the ${D.reviews.Neil.length} in the standing order, 22205's failing 1120 unit tests among them. 21167's pull request conflicts again. Review, check locally, move the Test task to Ready to Start; the merge comes back to you after the test.`,
    Ian: 'Off on Monday — back Wednesday.',
    Joe: `Two fixes gate David's called-out tests: 21820's task 22221 (a summary line for each row in the import's confirmation email) first, then EWS's PR 3578 conflicts (${ewsBehind} commits behind releases/1118 — which branch it targets is decision 1). Then 15210's two serial-number checks (they gate David's 15210 test), your reviews (21619 since Monday 5 Oct, 21791, 19861) and 18785's coding. Complete a pull request only from its Merge task after the test — 21473 and 21740 went before theirs on Friday.`,
    David: '11.18 first: 21740 and 21473 (both completed into releases/1118 before your test on Friday — a pass closes the card, a failure needs a new pull request), 21183, 22147 (in progress, Friday\'s fix rounds are on PR 3686) and 21009. Then the called-out pair as soon as Joe\'s fixes land: 21820\'s re-test after his task 22221, and EWS on the PR 3578 build only. Then 11.19 and 11.20, merged code first. Please put the actual minutes in your closing comments.',
    Rupert: 'Close 21168, 21997 and 20238 — tested, merged, no tasks left. Then 20653\'s fix (Daniel\'s re-test waits on it), David\'s three build questions on 20050, your reviews — 21986, 22110 (Tray picking, ten hours) and 22138 — your codings and the guides. Decisions 1 to 5 are new or still open: EWS\'s release, the merges outside the chain, 21820, 14453 and Ian\'s Thursday and Friday.',
    Jordan: `11.17 first: 14698 (in progress), 15446 and 21265 — ${Math.round(testMins('Jordan Lane', '11.17') / 60)} hours. Then 14913 in 11.18. 20062's re-test (11.19) follows Neil's review today. When a test passes, move the card's Merge task to Ready to Start.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and four more pages. Then 11.18: 14731 Reliant (on a pass, move its Merge task to Ready to Start for Joe); 20653\'s re-test follows Rupert\'s fix.',
    Duncan: '11.17 first: 18568\'s test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress) and seven pages, 21580\'s now reviewed. 21472\'s question for David has waited since Wednesday 30 Sep.',
    Chris: '11.17: 18066 (Reliant, Sync Tool — its merge is Ian\'s) and 21369 (Sync Tool — its merge is Joe\'s), then 20260\'s documentation. 19065\'s test (11.18) follows Ian\'s review, from Wednesday.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format (in progress since Friday) — David\'s test of 18435 waits on it — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 21580\'s test (Reliant, SchemaChange — Joe reviewed it on Friday and it moved to you) and six pages. Then 20096\'s test (moved to 11.19 on Friday) and 20570\'s re-test after Neil\'s review.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).',
    Charlie: 'One documentation task, 22147 (BAW, 11.18): Tradeplace Batch Refresh — David is still testing it after Friday\'s fix rounds.'
  },
  tiles: [
    { who: 'Joe', label: 'Joe', n: `4 + ${D.reviews.Joe.length}`, what: `21820's task 22221 and EWS's conflicts first (each gates a called-out test of David's) · 15210's two checks · ${D.reviews.Joe.length} reviews, 21619 since 5 Oct · 18785's coding${s1.n ? ` · the 1118 → 1119 merge-up (${s1.n} commits)` : ''}`, bind: true },
    { who: 'Neil', label: 'Neil', n: String(D.reviews.Neil.length), what: `reviews, back today · 20062 and 20570 first (Jordan and Ben wait) · 21742 gates David · ${mergeHolders.Neil || 0} Merge tasks wait on tests`, bind: true },
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · 21740 and 21473 first, then 21820 and EWS once Joe's fixes land`, bind: true },
    { who: 'Rupert', label: 'Ian', n: 'off', what: `back Wednesday · ${D.reviews.Ian.length} reviews wait, 19065 first (11.18; Chris W's test follows) · 19014 and 21477 new · 14453 on releases/1118 unreviewed` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks on these releases · none ready · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}` },
    { who: 'Rupert', label: 'Blockers', n: '7', what: 'a tester waits on: Joe 22221 (21820) · Joe EWS\'s conflicts (the build) · Joe 15210\'s checks · Duncan 21472 · Sam 18435 · Rupert 20653\'s fix · 18998\'s review has no reviewer' }
  ],
  steering: [
    '<b>Test, then merge (since 5 Oct)</b> — a pull request is completed only after testing passes, by the developer\'s <em>Merge after Testing Completed Successfully</em> task: born To Do, moved to Ready to Start by the tester on a pass, then the developer completes the pull request. Reviewers move the Test task to Ready to Start and do not merge; a card\'s Test task is its tester\'s.',
    '<b>Standing order (every list)</b> — 11.17 → 11.18 → 11.19 → 11.20; within a release, cards whose code is merged first; then cards with a schema change (the SchemaChange tag); then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first.',
    '<b>Applied, flagged</b> — two cards stay above the order: 21820 (Field Call Import, 11.19 since Thursday — decision 3) and 21405 (EWS, moved to 11.19 on Friday — decision 1). Both of David\'s tests of them now wait on Joe, so Joe\'s two fixes lead his list and David\'s tests of them follow his merged 11.18 tests: a first item may not wait on someone who starts at the same time.',
    '<b>Applied</b> — working pattern: Ian is off on Monday (Wed–Fri), so he has no list and nothing here waits on him — his reviews (19065 gates Chris W, 19014, 21477, 14453) wait for Wednesday. Neil is back, 08:00–16:30; David and Joe 09:00–17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day over his last ten working days. A SchemaChange test says so on its row: the test database needs upgrading before it can start.`,
    `<b>Expired</b> — Friday's page (built Thursday 18:45) and its day-specific steering. Friday itself: David closed ${davidTests.length} tests (${andList(davidTests)}), sent 21820 back to Joe with task 22221, raised two serial-number checks on 15210 and five questions on 22147 (fixed in the day by Cocoder and Joe); Joe reviewed ${joeReviews.length} (${andList(joeReviews)}), closed 22162's test, closed the Merge tasks of 20238 and 21997 and completed ${relPrs.length} pull requests; Ian closed, raised and committed nothing for the second working day running; Neil was off. No merge-up of the release branches.`,
    '<b>Since Friday\'s page</b> — on Friday afternoon 21405 (EWS), 21477, 19014 and 20096 moved from 11.18 to 11.19, and 18296 from 11.19 to 11.20. New: 21473 (Atlantic, 11.18) and 21740 (BAW, 11.18), both coded, reviewed and merged in the day; 22110 (tray picking, 11.19, Rupert\'s review); 22205 (16 failing unit tests on releases/1120, Neil\'s review); 22214, and three new BAW cards with no tasks (22219, 22220, 22249). 21580\'s test moved to Ben after Joe\'s review. 20565 and 22162 closed.',
    `<b>New flags</b> — Joe completed PR 3692 (21473) and PR 3693 (21740) into releases/1118 before David's tests and removed their Merge tasks (decision 2). PR 3551 (21167) and PR 3666 (21986) now conflict; ${conflicts} pull requests conflict in all. EWS's pull request targets releases/1118 although its card is now 11.19 (decision 1).`,
    '<b>Carried</b> — 18998\'s review has no reviewer (decision 6); 21582\'s Part 2 has no card (decision 7).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: 21820 and EWS — Joe\'s two fixes first',
      sub: `These sit above the order, and both gate a test of David's. ${trainLevel ? 'No merge-up today: the release branches are level.' : `The merge-up is ${s1.n} + ${s2.n} commits (${confText(nConf)}).`}`,
      items: [
        {
          id: 'p0-joe-21820-22221-t12', who: 'Joe', when: 'first', mins: 'fix',
          what: `${REL} ${W(21820)} — Field Call Import: David's task 22221 (Friday 10:52), a summary line for each row within the results in the import's confirmation email. His re-test is To Do behind it; on a pass, its Merge task comes back to you for PR ${P(3630)}.`,
          why: 'The card is called out (since 5 Oct). David also wrote down his assumptions on the test task: no field-mapping screen is needed, Import Tracking Information stays as it is, and a time set by an earlier row stands when a later row for the same call leaves it blank — say if any of them is wrong.',
          needs: ['21820|ProcessSpreadsheet|Joe', '21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~1h',
          what: `Clear the conflicts on ${W(21405)} ${SCH} EWS's pull request ${P(3578)}. The branch is ${ewsBehind} commits behind releases/1118; five shared files conflict — SchemaChanges.vb, SettingEnums.vb, modGlobal.vb, clsGlobalLib.vb and copilot-instructions.md.`,
          why: 'David\'s EWS test needs a build of this pull request, so the conflict gates his test as well as your merge. The card moved to 11.19 on Friday while the pull request still targets releases/1118 (decision 1): merge in the branch the pull request targets when you start — retargeting later is a smaller merge from there. Keep every step and setting number as the release branch has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        ...(s1.n ? [{
          id: 'p0-joe-train-t12', who: 'Joe', when: 'when free', whenCls: 'soft', mins: '~30m',
          what: `Merge releases/1118 up into releases/1119 — ${s1.n} commits (${s1.files.length ? 'conflicts in ' + s1.files.join(', ') : 'no conflicts'}), then 1119 into 1120.`,
          why: `Friday's 1118 fixes (21997, 22162, 21740, 21473) are not on 1119 or 1120 yet, and neither are the schema steps reserved on 1118 on Friday (1118 is at step ${sch[1118]}, 1119 and 1120 at ${sch[1119]}) — among them 22110's and 21477's, whose pull requests target 1119. Nothing is gated on it today, so it follows the two fixes; check the schema steps are contiguous afterwards — SchemaChanges.vb merges without conflicting.`
        }] : [])
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17 — finish it: ${v17.length} cards`,
      sub: `No developer work is left in 11.17. What remains is the testers' work (Jordan, Chris W, Daniel, Duncan and Sam), documentation, 18998's review with no reviewer, and closing 21168. Code already merged first (${v17.filter(c => mergedOf.get(c.id)).length} cards).`,
      items: [
        {
          id: 'p1-rupert-21168-t09', who: 'Rupert', when: 'first', mins: '1 card',
          what: `Close ${W(21168)} — the 11.17 schema update error on SQL versions before 2016. Cocoder fixed it, David tested it and Joe merged PR ${P(3682)} into releases/1117 on Thursday; it has no open tasks.`,
          needs: ['!21168']
        },
        {
          id: 'p1-jordan-1117-t08', who: 'Jordan', when: 'first', mins: `${testMins('Jordan Lane', '11.17')}m`,
          what: 'Your three 11.17 tests — in the standing order.',
          why: '14698 is in progress — its code is in 1117 (PR 3229) and PR 3500 is a live follow-up; its Merge task is Joe\'s. 15446 has no pull request: check what to test on before starting. 21265, the Magento root-change re-alignment, has its Merge task on Ian. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: '11.17' }],
          needs: ['14698|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t08', who: 'Chris', when: 'first', mins: `${testMins('Chris Weeks', '11.17')}m + 1 page`,
          what: `Your 11.17 work — ${REL} 18066 (Sync Tool PR ${ST(3428)}) and 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation.`,
          why: 'Both are Sync Tool cards: test on the Sync Tool builds. On a pass, move the card\'s Merge task to Ready to Start — 18066\'s is Ian\'s, 21369\'s is Joe\'s. 19065\'s test (11.18) is yours once Ian has reviewed it — Wednesday at the earliest.',
          queueFrom: ['others', 'Chris Weeks', { ver: '11.17' }],
          needs: ['18066|Test|Chris', '21369|Test|Chris', '18066|Merge|Ian', '21369|Merge|Joe', '20260|Documentation|Chris', '19065|Test|Chris']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '90m + 5 pages',
          what: `Your 11.17 work — 16310's test first (its code is in 1117), then its documentation and four more pages.`,
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.17' }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel', '19553|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '300m + 5 pages',
          what: `Your 11.17 work — ${REL} 18568's test and documentation (both in progress), then four pages, two of them Reliant.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.17' }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan', '19741|Documentation|Duncan']
        },
        {
          id: 'p1-sam-1117-t05', who: 'Sam', when: 'first', mins: '60m + 2 pages',
          what: `Your 11.17 work — 18998's test, then two pages (17719, 18745; both merged).`,
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 6): read the query on the card before spending the 60 minutes.',
          queueFrom: ['others', 'Sam Newsome', { ver: '11.17' }],
          needs: ['18998|Test|Sam', '18998|Code Review|', '17719|Documentation|Sam']
        },
        {
          id: 'p1-ben-1117-t05', who: 'Ben', when: 'first', mins: '2 pages',
          what: `Your 11.17 work — ${SMI} 16209's documentation (Smiths TV: email the customer when an item comes off back order), then 19760 (Kit Products).`,
          queueFrom: ['others', 'Ben Barter', { ver: '11.17' }],
          needs: ['16209|Documentation|Ben', '19760|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18 — then finish this: ${v18.length} cards`,
      sub: `Merged code first: David's 21740 and 21473 (completed before testing on Friday) and 21183; Daniel's 20653 (its fix is Rupert's); Duncan's 18620. 21997 and 20238 are done but for closing the cards. Then the work in flight: 22147 and 21009 for David, 15210 behind Joe's two checks, 21580 for Ben, and 19065 behind Ian's review on Wednesday.`,
      items: [
        {
          id: 'p2-rupert-close-t12', who: 'Rupert', when: 'first', mins: '2 cards',
          what: `Close ${BAW} ${W(21997)} (refund payment on the ledger — David passed it, Joe completed PR ${P(3659)} on Friday) and ${SCH} ${W(20238)} (HR overtime — PR ${P(3368)} completed Thursday, Joe closed its Merge task on Friday). Neither has a task left open.`,
          needs: ['!21997', '!20238']
        },
        {
          id: 'p2-david-1118-t12', who: 'David', when: 'first', mins: '',
          what: '11.18 first — merged code first.',
          why: '21740 (BAW, completed engineer) and 21473 (Atlantic tracking to Amazon) were coded, reviewed and completed into releases/1118 on Friday before your test, with their Merge tasks removed: test them as normal — a pass closes the card, a failure needs a new pull request into releases/1118. 21183\'s code is merged too. Then 22147 (BAW, in progress — Friday\'s fixes for your five questions are on PR 3686) and 21009 (Argos). 15210 (SchemaChange) waits on Joe\'s two serial-number checks. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: '11.18' }], exclude: [21405],
          needs: ['21740|Test|David', '21473|Test|David', '21183|Test|David', '22147|Test|David', '21009|Test|David']
        },
        {
          id: 'p2-david-21820-retest-t12', who: 'David', when: 'after Joe\'s 22221', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)} — Field Call Import, once Joe has done task 22221 (the summary line per row in the confirmation email). On a pass, move its Merge task to Ready to Start so Joe can complete PR ${P(3630)}.`,
          why: 'Called out above the order, but gated by Joe\'s fix, so it follows your merged 11.18 tests rather than leading the day.',
          needs: ['21820|Test|David', '21820|ProcessSpreadsheet|Joe']
        },
        {
          id: 'p0-david-ews-t09', who: 'David', when: 'when the build exists', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH} — EWS → Graph, on the PR ${P(3578)} build only. Cocoder's answer on the card (Thursday 14:46) lists every setting from scratch; no tenant ID is needed.`,
          why: 'Your Wednesday test ran on 11.20.PR29, which has none of this card\'s code. There is no PR 3578 build until Joe clears its conflicts. On the right build, Configuration lists the "M365 Salesperson" settings and the Exchange Online menu opens a connection-test dialog. The test mailbox may still refuse Send As — decision 11.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
        {
          id: 'p2-joe-15210-t12', who: 'Joe', when: 'then', mins: '2 checks',
          what: `${SCH} ${W(15210)} — Amazon Transparency: David's two checks from Friday afternoon — whether to add the serial requirement to <em>Get_CalendarEventsForNCM</em> (task 22250), and whether the serial-number requirement is blocking order collection in the warehouse app (task 22259).`,
          why: 'David\'s test of 15210 is To Do behind them, and its Merge task is yours after the test.',
          needs: ['15210|Add Serial|Joe', '15210|Check if|Joe', '15210|Test|David', '15210|Merge|Joe']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'then', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH} — Service Job AI Summary: Daniel's test failed at 11:14 on Thursday (closed or cancelled jobs show). His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-daniel-1118-t09', who: 'Daniel', when: 'then', mins: '180m',
          what: `Then 11.18 — ${REL} 14731 (still a draft, PR 3521). 20653's re-test follows Rupert's fix.`,
          why: 'Test on B&Q staging as David noted on 25 Sep, and on a pass move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.18' }],
          needs: ['14731|Test|Daniel', '14731|Merge|Joe', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t05', who: 'Duncan', when: 'then', mins: '480m + 7 pages',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} ${SCH} 19744 (still a draft, in progress), then seven pages: 18620, 18895, 20838, 21677, 20272, 19744 and 21580.`,
          why: '19744 carries the SchemaChange tag: its test needs the database upgraded first, and on a pass its Merge task (Joe\'s) goes to Ready to Start. Joe reviewed 21580 on Friday, so its page can be written; Ben is testing it.',
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.18' }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '19744|Merge|Joe', '18895|Documentation|Duncan', '21677|Documentation|Duncan', '21580|Documentation|Duncan']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — confirm the file format with Pacifica on ${BAW} ${W(18435)} (in progress since Friday; David's test has waited on it since Wednesday 30 Sep), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: '11.18' }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t12', who: 'Ben', when: 'then', mins: '240m + 6 pages',
          what: `Then 11.18 — ${REL} ${SCH} 21580's test (Purchase External Carrier Shipping via the Amazon API, PR ${P(3657)}), then six pages, 15210's among them.`,
          why: 'Joe reviewed 21580 on Friday and its test moved to you; it carries SchemaChange, so upgrade the test database first. Cocoder\'s Friday rounds 2 and 3 (wildcards, then separate carrier and service filters, and a Buy Shipping Rates tab on the Amazon test form) are in its Notes for Testing. On a pass, move its Merge task (Neil\'s) to Ready to Start.',
          queueFrom: ['others', 'Ben Barter', { ver: '11.18' }],
          needs: ['21580|Test|Ben', '21580|Merge|Neil', '18225|Documentation|Ben', '15210|Documentation|Ben']
        },
        {
          id: 'p2-charlie-22147-t09', who: 'Charlie', mins: 'doc',
          what: `Documentation — ${BAW} ${W(22147)}: Tradeplace Batch Refresh (11.18). David is still testing it; Cocoder updated its KB page after Friday's fix round.`,
          queueFrom: ['others', 'Charlie Reeves', { ver: '11.18' }],
          needs: ['22147|Documentation|Charlie', '22147|Test|David']
        },
        {
          id: 'p2-jordan-1118-t08', who: 'Jordan', when: 'then', mins: '300m',
          what: `Then 11.18 — 14913 (Sync Tool PR ${ST(3501)}, still open — its Merge task is Joe's).`,
          queueFrom: ['others', 'Jordan Lane', { ver: '11.18' }],
          needs: ['14913|Test|Jordan', '14913|Merge|Joe']
        },
        {
          id: 'p1-chrisli-shopify', who: 'Christopher', when: 'first', mins: '600m + 1 page',
          what: `Test the Shopify GraphQL sync — ${W(19568)} (Sync Tool PR ${ST(3614)}), then ${W(19860)} ${SCH}, the NCompass half; then 14913's documentation.`,
          why: 'Ian handed 19568\'s test to you on 30 Sep after his review; it is a Sync Tool card — PR 3614 into releases/51.11.18 — and the card\'s Notes for Testing has the steps, including the one-shot smoke run. 19860\'s code (PR 3298) is only on feature/1118-Updated-Webview2-10-2026 and the card carries SchemaChange, so ask Joe which NCompass build carries it and upgrade the test database before testing the NCompass-managed token mode.',
          queueFrom: ['others', 'Christopher Li', {}],
          needs: ['19568|Test|Christopher', '19860|Test|Christopher', '14913|Documentation|Christopher']
        },
        ...mergeItem('Joe', 'as they arrive'),
        ...mergeItem('Neil', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.19 and 11.20 — after that',
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job. EWS, 21477, 19014 and 20096 joined 11.19 on Friday; 18296 moved to 11.20.',
      items: [
        {
          id: 'p3-neil-later-t12', who: 'Neil', when: 'first', mins: `${revMins('Neil', ['11.19', '11.20'])}m+`,
          what: `Your ${D.reviews.Neil.length} reviews — 20062 and 20570 first (a tester is waiting on each), then the standing order. Review, check locally, move the Test task to Ready to Start; the merge comes back to you as a Merge task after the test.`,
          why: '20062 (BAW) is a re-review after Jordan\'s failed test on Thursday 8 Oct; 20570 (BAW) after Ben\'s failed test on Wednesday 7 Oct — that pair breaks the standing order because a tester is already waiting. Then 21167 (BAW, SchemaChange — its pull request 3551 conflicts again since Friday), 21742 (Stock Bins, SchemaChange, five hours — Cocoder merged releases/1119 into its branch on Friday, so PR 3678 now merges cleanly; David\'s test follows), 20035 and 19877 (both SchemaChange), then 22205 — the 16 unit tests failing on releases/1120, an hour — and 19304. The Anywhere Projects chain stays bottom-up (see the pull-request lane).',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20'] }],
          needs: ['20062|Code Review|Neil', '20062|Test|Jordan', '20570|Code Review|Neil', '20570|Test|Ben', '21167|Code Review|Neil', '21742|Code Review|Neil', '21742|Test|David', '20035|Code Review|Neil', '22205|Code Review|Neil', '19304|Code Review|Neil']
        },
        {
          id: 'p3-jordan-20062-t12', who: 'Jordan', when: 'after Neil\'s review', whenCls: 'soft', mins: 're-test',
          what: `Re-test ${BAW} ${W(20062)} — the API must require an explicit salesperson or engineer (11.19), once Neil has reviewed the fix for Thursday's failure.`,
          why: 'Neil is back today and this review leads his list. On a pass, move its Merge task (Neil\'s) to Ready to Start.',
          needs: ['20062|Test|Jordan', '20062|Code Review|Neil', '20062|Merge|Neil']
        },
        {
          id: 'p3-ben-1119-t12', who: 'Ben', when: 'then', mins: '60m + re-test',
          what: `Then 11.19 — 20096's test (Anywhere Projects: repair or retire the desktop, merged; moved to 11.19 on Friday), and ${BAW} ${W(20570)}'s re-test once Neil has reviewed it.`,
          needs: ['20096|Test|Ben', '20570|Test|Ben', '20570|Code Review|Neil']
        },
        {
          id: 'p3-joe-later-t09', who: 'Joe', when: 'then', mins: `${revMins('Joe', ['11.19', '11.20'])}m`,
          what: `Your reviews — ${BAW} 21619 first, then ${BAW} 21791 and 19861.`,
          why: '21619 is a twenty-five-minute review on your list since Monday 5 Oct; David\'s test of it is already Ready behind it. 19861 has been on your list since 30 Sep. Each one\'s merge comes back to you after David\'s test.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20'] }],
          needs: ['21619|Code Review|Joe', '21791|Code Review|Joe', '19861|Code Review|Joe', '21619|Test|David']
        },
        {
          id: 'p3-joe-18785-t08', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)} — Programmatic PDF995 Checks (11.19). Cocoder's draft is PR ${P(3679)}; the Coding task is yours and its Code Review has no reviewer yet.`,
          needs: ['18785|Coding|Joe', '18785|Code Review|', '18785|Merge|Joe']
        },
        {
          id: 'p3-david-later-t09', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780, 19970 and 22159 were completed before your tests — test them as normal; a pass closes the card, and a failure needs a new pull request into the release branch. 20009 and 21708 are back from Neil\'s fixes; 22003, 19054, 18990 and 17461 came off Joe\'s reviews. 21619 waits on Joe\'s review and 18296 on its own review and coding. The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20'] }], exclude: [21820, 21405],
          needs: ['14780|Test|David', '19970|Test|David', '22159|Test|David', '20009|Test|David', '21708|Test|David', '22003|Test|David']
        },
        {
          id: 'p1-david-21472', who: 'David', when: 'when Duncan answers', whenCls: 'soft', mins: '180m',
          what: `${W(21472)} — Stock Move for Bins (11.19), once Duncan has answered.`,
          why: 'Its code is in 1119 (PR 3596). Your test is To Do behind Duncan\'s <em>Verify expected behaviour</em>, open since 30 Sep.',
          needs: ['21472|Test|David', '21472|Verify|Duncan']
        },
        {
          id: 'p1-duncan-21472', who: 'Duncan', when: 'today', mins: 'answer',
          what: `Verify the expected behaviour on ${W(21472)} — Stock Move for Bins (11.19). David's test has waited on your answer since Wednesday 30 Sep. Its documentation is yours too.`,
          needs: ['21472|Verify|Duncan', '21472|Documentation|Duncan']
        },
        {
          id: 'p3-rupert-20050-t12', who: 'Rupert', mins: '3 answers',
          what: `David's three build questions on ${W(20050)} (the self-identifying feature-branch builds): <em>Getting wrong feature build for a card</em> (Wednesday), <em>Card bringing back wrong build</em> (Thursday) and <em>Get latest full build of previous release</em>.`,
          why: 'The wrong build cost Wednesday\'s EWS test, so these sit ahead of your reviews; 20050 is outside the four releases, so nothing else on this page carries it. Cocoder added the free-text filter on Friday.',
          needs: ['20050|Getting wrong|Rupert', '20050|Card bringing|Rupert', '20050|Get latest|Rupert']
        },
        {
          id: 'p3-rupert-21986-cr', who: 'Rupert', mins: '60m',
          what: `Review ${W(21986)} ${SCH} — Linked Salesperson on NCompass user (PR ${P(3666)}, Cocoder's draft; 11.20). Its pull request conflicts with releases/1120 since Friday.`,
          why: 'Its Merge task is yours too; David\'s test is To Do behind your review.',
          needs: ['21986|Code Review|Rupert', '21986|Test|David', '21986|Merge|Rupert']
        },
        {
          id: 'p3-rupert-reviews-t12', who: 'Rupert', mins: '630m',
          what: `Review ${SCH} ${W(22110)} — WAS Picking Bins &amp; Trays (PR ${P(3691)} into releases/1119, Cocoder's draft; ten hours), and ${W(22138)} — version details in the test queue's generated release notes (11.20, half an hour).`,
          why: '22110 carries schema steps 6375–6385 and is on the warehouse-app side as well: David\'s test is To Do behind your review and David Pinder\'s documentation is ready. 22138\'s query was answered and coded on Friday; its test is yours too.',
          needs: ['22110|Code Review|Rupert', '22110|Test|David', '22138|Code Review|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own coding — ${W(20661)} ${SCH} Similar Service Jobs (PR ${P(3442)}, conflicting) and ${W(20578)} ARNIE (PR ${P(3431)}), both 11.20. Both have their Code Review task unassigned, and both Merge tasks are yours.`,
          why: 'Naming a reviewer is what moves them. 20661 carries SchemaChange: its migration step must be on the release branch before you complete the pull request. ARNIE also has a new documentation review task for you (Friday).',
          needs: ['20578|Coding|Rupert', '20661|Coding|Rupert', '20578|Code Review|', '20661|Code Review|', '20578|Merge|Rupert', '20661|Merge|Rupert']
        },
        {
          id: 'p4-rupert-guides', who: 'Rupert', mins: '8 reviews',
          what: 'Eight User Guide review tasks, ready since Tuesday 29 Sep (11.19).',
          queueFrom: NONE,
          queueAppend: [
            `${W(20584)} User Guide: Getting Started`, `${W(20585)} User Guide: Sales — orders, invoices, quotations`, `${W(20586)} User Guide: Sales — gift cards, loyalty cards`,
            `${W(20592)} User Guide: Products — enquiry, new products, kits`, `${W(20593)} User Guide: Products — stock counts, checks, locations`, `${W(20594)} User Guide: Products — pricing and price tickets`,
            `${W(20595)} User Guide: Products — ordering, purchase invoicing`, `${W(20596)} User Guide: Products — promotions and product management`
          ],
          needs: ['20584|Documentation|Rupert', '20585|Documentation|Rupert', '20586|Documentation|Rupert', '20592|Documentation|Rupert', '20593|Documentation|Rupert', '20594|Documentation|Rupert', '20595|Documentation|Rupert', '20596|Documentation|Rupert']
        },
        {
          id: 'p1-harrison-t05', who: 'Harrison', mins: 'doc',
          what: `Documentation — 21618 ${BAW}: the summary window on custom reports (11.19).`,
          needs: ['21618|Documentation|Harrison']
        }
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — most of them since cards moved from 11.19 to 11.20 and their pull requests were re-targeted at releases/1120. Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish.`,
      items: [
        {
          id: 'p5-stack', who: 'Neil', mins: '−5 · with the reviews',
          what: 'The Anywhere Projects task-detail chain — five PRs in your 11.19 and 11.20 reviews. Review bottom-up; each merges through its Merge task once David has tested it.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3336)} <span class='c'>#${W(20104)}</span> Task detail page — base, into releases/1120 <em>CONFLICTS</em>`,
            `${P(3341)} <span class='c'>#${W(20125)}</span> Checklists — into feature/20104`,
            `${P(3342)} <span class='c'>#${W(20124)}</span> DevOps / Service Job linkage — into feature/20125`,
            `${P(3343)} <span class='c'>#${W(20126)}</span> Dependencies — into feature/20124`,
            `${P(3344)} <span class='c'>#${W(20105)}</span> Task notes and URL resources — into feature/20126 <em>SCHEMA</em>`
          ],
          needs: ['20104|Code Review|Neil', '20125|Code Review|Neil']
        },
        {
          id: 'p5-notes-t09', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−8 · 20m',
          what: 'Version-bump, pipeline and tooling siblings — each merges on a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1119, 1120, 1121) <em>no card · the 1118 one merged on Thursday</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps`,
            `${P(3572)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency <em>3567 and 3573 merged on Thursday</em>`
          ]
        },
        {
          id: 'p5-old', who: 'Rupert', mins: '−3 · to decide',
          what: 'The three ancient PRs — two in conflict since the 1118 merge.',
          queueFrom: NONE,
          queueAppend: [
            `${P(2058)} Arnie → releases/1112 <em>Jan 2025</em>`,
            `${P(2925)} <span class='c'>#${W(14624)}</span> Amazon new orders endpoint → releases/1121 <em>CONFLICTS</em>`,
            `${P(3004)} <span class='c'>#${W(17140)}</span> EWS auth change → releases/1116 <em>CONFLICTS · superseded by 21405</em>`
          ]
        }
      ]
    }
  ],
  decisions: [
    {
      q: 'EWS (21405) moved to 11.19 on Friday — which release does it ship in, and is it still called out?',
      c: `Exchange Online has blocked EWS since 1 Oct (it is retired outright on 1 Apr 2027), so customers' mail sweeps rely on allow-listing until this ships. The card moved from 11.18 to 11.19 at 15:38 on Friday, but its pull request ${P(3578)} still targets releases/1118 and conflicts, ${ewsBehind} commits behind it. Under the standing order an 11.19 card would follow all of 11.18 on David's list; the standing decision of 29 Sep keeps EWS second on his list until it is tested. The page keeps it called out and leaves the pull request's target alone until this is settled. Retarget it at releases/1119, or keep it on 1118?`
    },
    {
      q: `Two more pull requests completed outside test, then merge on Friday — ${outsideChain} in four days. Re-state the rule, or name the exceptions?`,
      c: 'Joe completed PR 3693 (21740, BAW) at 16:57 and PR 3692 (21473, Atlantic) at 17:24 into releases/1118, each within minutes of his own review and before David\'s test, and removed both Merge tasks. Thursday\'s eight (decision 7 on the 9 Oct page) are still unanswered. If small fixes reviewed by a developer may go straight in, saying which keeps the chain honest; otherwise the rule needs saying again.'
    },
    {
      q: '21820 has been in 11.19 since Thursday. Is it still called out?',
      c: 'Cocoder moved it from 11.18 to 11.19 at 13:34 on Thursday, in a batch of release moves; it has been called out above the order since 5 Oct. David sent it back on Friday with task 22221 for Joe, so the next step is Joe\'s either way. The page keeps it called out until this is settled.'
    },
    {
      q: '14453 (an 11.20 card) is on releases/1118 without its review or test. Keep it there?',
      c: 'Joe completed PR 3535 (Dalzells — credit limit warning) into releases/1118 on Thursday; Ian\'s review and David\'s test are still open, and its 1119/1120 pull requests (3534, 3536) are still active. Ian is off until Wednesday, so nothing moves on it before then. Keep it and have it reviewed and tested on 1118, or revert it and let it go through the chain in 11.20?'
    },
    {
      q: 'Ian left no trace on Thursday or Friday. Was he away?',
      c: 'Ian closed or raised no task, completed no pull request and pushed no commit on Thursday 8 or Friday 9 Oct, both days he normally works; Neil was the same on Thursday. If they were away, the working pattern in the steering needs the absence so the day review does not read it as planned work left; if not, their lists carry over as they are. Ian holds 40 of the Merge tasks.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. It is the last review in 11.17; the release cannot close with it open.'
    },
    {
      q: '21582\'s Part 2 — the export to Stream — is it still needed?',
      c: 'Joe removed 21582 on Friday 2 Oct, moving its import to 21820. Part 2 (the carrier column, a default service level, the Services or Service header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526), with Duncan\'s test in progress.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the standing order they rank last within 11.18, but while they stay the release cannot close; moving the ones it does not need leaves the ${v18.length - notStarted.length} cards actually in flight. 22219 (BAW, filter for cancelled field calls) arrived in 11.18 on Friday with no tasks.`
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks — remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling ("Merge and build", "Merge pull request and build") and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: `Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and works Wednesday to Friday.`,
      c: 'Anything his cards\' testers pass on a Monday or Tuesday waits for Wednesday to reach the release branch — today that would be 18066 and 21265 (11.17) if Chris W or Jordan passes them. Accept the delay, or let another developer complete a Merge task that is Ready while its developer is off?'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'Wednesday 7 Oct\'s test was refused by Microsoft Graph with 403 Send As denied — a recipient permission granted in the Microsoft 365 admin centre, Joe found. Cocoder\'s Thursday answer covers the NCompass settings (no tenant ID needed) but the mailbox permission is outside NCompass.'
    }
  ],
  footer: `Built at ${BUILT} on Friday 9 Oct 2026 for Monday 12 Oct, from Azure DevOps and the repository read at 18:33–18:45: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks (${readyMerges.length} ready). "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
console.log(`merge tasks open on 11.17-11.20: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: 1118->1119 ${s1.n} commits, conflicts ${s1.files.join(', ') || 'none'} · 1119->1120 ${s2.n}, ${s2.files.join(', ') || 'none'} · schema 1118 ${sch[1118]} 1119 ${sch[1119]} 1120 ${sch[1120]} · EWS behind ${ewsBehind}`);
console.log(`Friday: David tests ${davidTests.join(',')} · Joe reviews ${joeReviews.join(',')} · PRs ${relPrs.map(p => p.id + '(' + p.wi + ')').join(',')} · outside chain ${outsideChain}`);
