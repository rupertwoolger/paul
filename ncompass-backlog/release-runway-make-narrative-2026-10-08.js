// Thursday 8 Oct 2026, built on Wednesday evening by the standing 6pm job. Everyone is in; Thursday is
// Neil's last day of the week (Mon-Thu), so nothing on Friday may wait on him. Test, then merge (lead's
// decision, 5 Oct): a pull request is completed only after its test passes, by the developer's "Merge
// after Testing Completed Successfully" task. The standing order of 5 Oct: 11.17, then 11.18; merged
// code first, then schema, then customer, then Service Job, then Priority. EWS (21405) and 21820 stay
// called out. Every hand-written claim carries `needs`, which build.js checks against open-tasks.json.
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

const PACE = 580;   // David: estimated minutes of tests closed per working day, 24 Sep - 7 Oct (actuals.ps1)
const BUILT = process.argv[2] || '18:50';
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
const awaiting = (D.mergeOnly || []).length;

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

// Wednesday as the board shows it (day-events.json from dayevents.ps1 -Day 2026-10-07), so the "expired" line is not guessed
const EV = fs.existsSync('day-events.json') ? readJson('day-events.json') : { closed: [], prs: [], git: [] };
const uniq = a => [...new Set(a)];
const closedBy = (who, re) => uniq(EV.closed.filter(c => c.type === 'Task' && re.test(c.title) && (c.by || c.assigned || '').startsWith(who)).map(c => c.parent));
const davidTests = closedBy('David Fogarty', /^Test\b/), neilReviews = closedBy('Neil', /^Code Review/), joeReviews = closedBy('Joe', /^Code Review/), ianReviews = closedBy('Ian', /^Code Review/);
const relPrs = EV.prs.filter(p => /^releases\//.test(p.tgt));
const trainAt = uniq((EV.git || []).map(g => g.at.slice(11))).sort();
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

const people = [
  { key: 'Neil', label: 'Neil' }, { key: 'Ian', label: 'Ian' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t08`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not, so one flagged READY SINCE an earlier day needs a look first, and one flagged NOT YET still has its review or test open. A SchemaChange row: confirm the migration step is on the release branch before completing.',
  queueFrom: ['merges', who]
}] : [];

const N = {
  titleDate: '',
  planDate: '2026-10-08',
  mastDate: `Thu 8 Oct · built Wed 7 Oct ${BUILT} · everyone in — Neil's last day this week · test, then merge`,
  thesis: `<strong>21820 can be over the line on Thursday.</strong> Joe reviewed it at 11:55 on Wednesday; David's test is the next step, then Joe's merge. <strong>EWS is stuck on set-up, not code:</strong> David's Wednesday test reached Microsoft Graph and was refused (403, Send As denied) — a mailbox permission in the Microsoft 365 admin centre, Joe found — and David's questions on where the tenant id and settings go are a comment on the card addressed to Cocoder, whose queue lists only Tasks; its pull request still conflicts with releases/1118. 11.17 has no developer work left: tests, documentation, 18998's unassigned review and 21814's note. On Wednesday ${relPrs.length} pull requests completed into release branches and most went test, then merge — three did not (decision 7). The release branches are ${trainLevel ? `level, all at schema step ${sch[1118]}` : `${s1.n} + ${s2.n} commits apart`}. Neil works Monday to Thursday: his ready merge (20238) and anything that gates a test should land on Thursday.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over his last ten working days he closed about ${PACE} estimated minutes of tests a day, and none of his last six closing comments states the actual time. ${mergeTasks.length} Merge tasks are open across the four releases, ${readyMerges.length} ready to complete, ${awaiting} card${awaiting === 1 ? '' : 's'} at "awaiting release" (tested, only the merge left).`,
  notes: {
    Neil: 'Your last day this week, so the things that gate someone else first: 20238\'s merge (David passed it on Wednesday; SchemaChange — confirm the migration step is on releases/1118 before completing), then 21580\'s review (11.18, Reliant — not started on Wednesday). Then the 11.19 and 11.20 reviews in the standing order: 21167\'s re-review after Cocoder\'s changes, and the new 21742, 20035, 20570 (BAW) and 19304 (BAW). Review, check locally, move the Test task to Ready to Start; the merge comes back to you after the test.',
    Ian: `In until 15:30. 11.17's developer work is done — 21814, 21195 and 20839 all merged on Wednesday. 11.18 now: 19065, the Projects follow-up cluster (one pull request), 17278 and 18939, and 21477's query. Then 11.19 and 11.20. Review, check locally, move the Test task to Ready to Start, and complete the pull request only when its Merge task comes back to you after the test — 21479 was merged two hours before David's pass on Wednesday.`,
    Joe: `21820's Merge task comes back to you when David passes it — complete PR 3630 then. First, answer David's question on 21997 (his test waits on it), then 21619 (BAW — on your list since Monday), then EWS's PR 3578: it still conflicts with releases/1118 (${ewsBehind} commits behind). Then 21791, 20565, 19861 and 18785's coding. Do not merge on review, and leave a card's Test task to its tester: on Wednesday 21723's test was closed after its merge.`,
    David: '21820 first — Joe reviewed it on Wednesday and it is the called-out Reliant card; on a pass, move its Merge task to Ready to Start. Then EWS when you can: your Wednesday test hit a mailbox permission (Send As) in the Microsoft 365 admin centre, and your set-up questions are a comment for Cocoder — Cocoder takes work only from Tasks, so if they stop you, raise them as a Task on Copilot Coding, set your test to To Do and link it. Then 11.18: 21183 (merged), 21997 once Joe answers, 21009 (Argos) and 18610 (in progress). Then 11.19 and 11.20, merged first. Please put the actual minutes in your closing comments.',
    Rupert: '21814\'s note first — the last developer card in 11.17 (tested and merged on Wednesday). Then 20062\'s note (11.19), 21986\'s review, 22138\'s query, your two codings (20661 now 11.19, 20578 now 11.20), the guides and the tooling pull requests. Decisions 7 to 9 are open: the merges outside the chain, 20565\'s view change on the release branches, and EWS\'s test set-up.',
    Jordan: `11.17 first: 14698 (in progress), 15446 and 21265 — ${Math.round(testMins('Jordan Lane', '11.17') / 60)} hours. 21369 moved to Chris W on Wednesday. Then 14913 in 11.18. When a test passes, move the card's Merge task to Ready to Start.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and four more pages. Then 11.18: 20653 and 17831 (both merged), 14731 Reliant (on a pass, move its Merge task to Ready to Start for Joe), and three pages.',
    Duncan: '11.17 first: 18568\'s test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress) and seven pages. 21472\'s question for David has waited since Wednesday 30 Sep.',
    Chris: '11.17: 18066 (Reliant, Sync Tool — its merge is Ian\'s) and 21369 (moved to you from Jordan on Wednesday; Sync Tool — its merge is Joe\'s), then 20260\'s documentation. 19065\'s test (11.18) follows Ian\'s review.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format — David\'s test of 18435 has waited on it since Wednesday 30 Sep — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 20096\'s test (merged) and five pages. 20570\'s re-test follows Neil\'s review.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · 21820 first, then EWS when its set-up is clear`, bind: true },
    { who: 'Neil', label: 'Neil', n: `1 + ${D.reviews.Neil.length}`, what: `20238's merge (ready, SchemaChange) · then ${D.reviews.Neil.length} reviews, 21580 first · his last day this week`, bind: true },
    { who: 'Ian', label: 'Ian', n: String(D.reviews.Ian.length), what: `reviews · ${revCount('Ian', '11.18')} in 11.18 first · 21477's query · ${mergeHolders.Ian || 0} Merge tasks wait on tests`, bind: true },
    { who: 'Joe', label: 'Joe', n: `${D.reviews.Joe.length} + 3`, what: `reviews, 21619 first (three days) · 21997's question, EWS's conflicting PR and 18785's coding · 21820's merge after David's test`, bind: true },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks on these releases · ${readyMerges.length} ready (${readyMerges.map(x => x.card).join(', ') || 'none'}) · ${awaiting} at awaiting release · Ian holds ${mergeHolders.Ian || 0}` },
    { who: 'Rupert', label: 'Blockers', n: '5', what: 'a tester waits on: Duncan 21472 · Sam 18435 (both since 30 Sep) · Joe 21997\'s question · EWS set-up (a comment to Cocoder, not a Task) · 18998\'s review has no reviewer' }
  ],
  steering: [
    '<b>Test, then merge (since 5 Oct)</b> — a pull request is completed only after testing passes, by the developer\'s <em>Merge after Testing Completed Successfully</em> task: born To Do, moved to Ready to Start by the tester on a pass, then the developer completes the pull request. Reviewers move the Test task to Ready to Start and do not merge; a card\'s Test task is its tester\'s. A Merge task in Ready to Start sits on the developer\'s list straight after their reviews; one in To Do is on nobody\'s list.',
    '<b>Standing order (every list)</b> — 11.17 → 11.18 → 11.19 → 11.20; within a release, cards whose code is merged first; then cards with a schema change (the SchemaChange tag); then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first.',
    '<b>Applied, flagged</b> — two cards stay above the order: 21820 (Field Call Import), the Reliant card Friday\'s 21582 became — reviewed on Wednesday, David tests it first — and 21405 (EWS), whose test now waits on Microsoft 365 set-up (decision 9). 21820 goes ahead of EWS on David\'s list because it can finish today and EWS cannot until the set-up is known.',
    '<b>Applied</b> — working pattern: everyone is in. Thursday is Neil\'s last day this week (Mon–Thu), so his ready merge and the reviews that gate a test lead his list; on Friday nothing may wait on him. Ian 07:00–15:30, Neil 08:00–16:30, David and Joe 09:00–17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day. A SchemaChange test says so on its row: the test database needs upgrading before it can start.`,
    `<b>Expired</b> — Wednesday's page (built Tuesday 18:55). Wednesday itself: David closed ${davidTests.length} tests (${andList(davidTests)}) and tested EWS; Joe reviewed ${joeReviews.length} (${andList(joeReviews)}) and merged the release branches up at ${andList(trainAt)}; Ian reviewed ${ianReviews.length} (${andList(ianReviews)}) and fixed 21814 after Daniel's failed test; Neil reviewed ${neilReviews.length} (${andList(neilReviews)}); ${relPrs.length} pull requests completed into release branches, delivering 10 cards. Rupert accepted 46 release notes and closed 21592, 21670, 21038, 21723, 17467 and 16945. 21171 closed: David passed it at 12:02.`,
    '<b>Since Wednesday\'s page</b> — 20578 (ARNIE) moved to 11.20 and 20661 (Similar Service Jobs) to 11.19; 14550 and 19304 moved to 11.20. Cocoder opened pull requests for 18785, 19304, 20035, 20570 (BAW, re-opened after Ben\'s failed test) and 21742, and four pipeline pull requests (3673–3676). 21369\'s test moved from Jordan to Chris W, and 18939\'s Merge task from Rupert to Ian. 19176 (BAW, Credit Note Visibility) was removed.',
    `<b>New flags</b> — three merges went outside test, then merge on Wednesday: PR 3640 (21479) completed at 13:28, two hours before David's pass; PR 3669 (21723) completed at 11:10 and its Test task closed by the developer at 11:11; PR 3433 (20619) completed with its Test task removed (decision 7). EWS's PR 3578 conflicts with releases/1118 (${ewsBehind} commits behind) and its test needs Microsoft 365 set-up (decision 9). Step 6366, 20565's whole view change, is now on all three release branches (decision 8). ${conflicts} pull requests conflict.`,
    '<b>Carried</b> — 18998\'s review has no reviewer (decision 1); 21582\'s Part 2 has no card (decision 2); 15210 still carries Coding Version 11.14 (decision 4). 21171\'s question is settled — its test passed.'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: 21820 and EWS',
      sub: `These sit above the order. ${trainLevel ? 'No merge-up today: the release branches are level.' : `The merge-up is ${s1.n} + ${s2.n} commits (${confText(nConf)}).`}`,
      items: [
        {
          id: 'p0-david-21820', who: 'David', when: 'first', mins: 'test',
          what: `<strong>Called out:</strong> test ${REL} ${W(21820)} — Field Call Import. Joe reviewed it at 11:55 on Wednesday; on a pass, move its Merge task to Ready to Start so Joe can complete PR ${P(3630)}.`,
          why: 'The IMPs asked on Friday 2 Oct for 21582 to be over the line; its import moved to this card. The card\'s Notes for Testing set up a Manual feed in the new Field Call Import category and run a CSV through it. No test estimate on the card. Its release note is already done.',
          needs: ['21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-david-ews-t08', who: 'David', when: 'then', mins: 're-test',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH} — EWS → Graph. Your Wednesday test reached Microsoft Graph and was refused — 403, Send As denied — which Joe traced to a mailbox permission set in the Microsoft 365 admin centre, not the code.`,
          why: 'Your 16:04 questions (where the tenant id comes from, where it goes in NCompass, which settings) are a comment on the card for Cocoder, and Cocoder works only from Tasks. If the set-up stops you, raise the questions as a Task on Copilot Coding (Ready to Start), set your test to To Do and link it, so the blocker shows to everyone (decision 9). Exchange Online has blocked EWS since Thursday 1 Oct.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~45m',
          what: `Clear the conflicts on ${W(21405)} ${SCH} EWS's pull request ${P(3578)}: merge releases/1118 into its branch. Five shared files conflict — SchemaChanges.vb, SettingEnums.vb, modGlobal.vb, clsGlobalLib.vb and copilot-instructions.md — and the branch is ${ewsBehind} commits behind.`,
          why: 'Its Merge task is yours, so the conflict has to be gone before David\'s pass can be completed. The five files are the shared ID pools: keep every step and setting number as releases/1118 has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17 — finish it: ${v17.length} cards`,
      sub: `No developer work is left in 11.17: Ian finished 21814, 21195 and 20839 on Wednesday. What remains is the testers' work (Jordan, Chris W, Daniel, Duncan and Sam), documentation, 18998's review with no reviewer, and 21814's note. Code already merged first (${v17.filter(c => mergedOf.get(c.id)).length} cards).`,
      items: [
        {
          id: 'p1-rupert-close-t08', who: 'Rupert', when: 'first', mins: '1 card',
          what: `Close ${W(21814)} — Appliance Depot serial numbers: Ian's fix passed Daniel's re-test and merged on Wednesday (Sync Tool PR ${ST(3644)}); only your note is left.`,
          queueFrom: ['rn', null, { ver: '11.17' }],
          needs: ['21814|Update release notes|Rupert']
        },
        {
          id: 'p1-jordan-1117-t08', who: 'Jordan', when: 'first', mins: `${testMins('Jordan Lane', '11.17')}m`,
          what: 'Your three 11.17 tests — in the standing order.',
          why: '14698 is in progress — its code is in 1117 (PR 3229) and PR 3500 is a live follow-up; its Merge task is Joe\'s. 15446 has no pull request: check what to test on before starting. 21265, the Magento root-change re-alignment, has its Merge task on Ian. 21369 moved to Chris W on Wednesday. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: '11.17' }],
          needs: ['14698|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t08', who: 'Chris', when: 'first', mins: `${testMins('Chris Weeks', '11.17')}m + 1 page`,
          what: `Your 11.17 work — ${REL} 18066 (Sync Tool PR ${ST(3428)}) and 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation.`,
          why: 'Both are Sync Tool cards: test on the Sync Tool builds. On a pass, move the card\'s Merge task to Ready to Start — 18066\'s is Ian\'s, 21369\'s is Joe\'s. 21369 moved to you from Jordan on Wednesday. 19065\'s test (11.18) is yours once Ian has reviewed it.',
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
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 1): read the query on the card before spending the 60 minutes.',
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
      sub: `Merged code first: David's 21183; Daniel's 20653 and 17831; Duncan's 18620; Ben's 20096 — and ${v18.filter(c => mergedOf.get(c.id) && TASKS.filter(t => t.fields['System.Parent'] === c.id).every(t => /^(Documentation|Update release notes|Update Procedure)/.test(t.fields['System.Title']))).length} cards that need only documentation or a note. 20238 is at awaiting release — tested, Neil's merge left. Then the work in flight: Ian's ${revCount('Ian', '11.18')} reviews, Neil's 21580, Joe's 21619.`,
      items: [
        ...mergeItem('Neil', 'first — your last day this week'),
        {
          id: 'p2-neil-21580-t07', who: 'Neil', when: 'then', mins: '90m',
          what: `Review ${REL} ${SCH} ${W(21580)} — Purchase External Carrier Shipping via the Amazon API (PR ${P(3657)}, Cocoder's draft into releases/1118).`,
          why: 'The only 11.18 review you hold, so it leads under the standing order — it was not started on Wednesday. It carries SchemaChange: check its migration step is on releases/1118. David\'s test follows your review; the Merge task comes back to you after it.',
          needs: ['21580|Code Review|Neil', '21580|Test|David', '21580|Merge|Neil']
        },
        {
          id: 'p2-joe-21997q-t08', who: 'Joe', when: 'first', mins: 'answer',
          what: `Answer David's question on ${BAW} ${W(21997)} — Refund Payment on Ledger: is it necessary to show the sale the ledger refund is on? Before the change that sale did not come back; now it does.`,
          why: 'David raised it at 16:42 on Wednesday after your review; his test of 21997 waits on your answer. A question that gates a test goes first.',
          needs: ['21997|Is it necessary|Joe', '21997|Test|David', '21997|Merge|Joe']
        },
        {
          id: 'p2-joe-1118-t08', who: 'Joe', when: 'then', mins: `${revMins('Joe', '11.18')}m`,
          what: `Then your 11.18 review — ${BAW} 21619 (a Service Job number, twenty-five minutes). Review, check locally, move the Test task to Ready to Start; the merge comes back to you after David's test.`,
          why: 'It has been on your list since Monday 5 Oct. You reviewed 21820, 21997, 22023 and 18610 on Wednesday.',
          queueFrom: ['reviews', 'Joe', { ver: '11.18' }],
          needs: ['21619|Code Review|Joe', '21619|Merge|Joe']
        },
        {
          id: 'p2-david-1118-t08', who: 'David', when: 'then', mins: '',
          what: 'Then 11.18 — merged code first.',
          why: '21183\'s code is merged, so a pass closes the card. Then 21997 (BAW) once Joe has answered your question, 21009 (Argos Marketplace, PR 3656) and 18610 (NearSt feed, in progress). On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: '11.18' }], exclude: [21405, 21820],
          needs: ['21183|Test|David', '21997|Test|David', '21009|Test|David', '18610|Test|David']
        },
        {
          id: 'p2-ian-1118-t07', who: 'Ian', when: 'first', mins: `${revMins('Ian', '11.18')}m+`,
          what: `Your 11.18 reviews — 19065 (a Service Job number), the Projects follow-ups 21518–21524 (one pull request, ${P(3603)}), 17278 and 18939. Review, check locally, move the Test task to Ready to Start; complete the pull request only when its Merge task comes back to you after the test.`,
          why: '19065\'s code is on 1118 already (PR 3203) with a live follow-up, PR 3632; its test is Chris W\'s. The rest are David\'s tests, To Do behind your reviews. 18939\'s Merge task moved to you from Rupert on Wednesday. Eight of these have no review estimate on the card.',
          queueFrom: ['reviews', 'Ian', { ver: '11.18' }],
          needs: ['17278|Code Review|Ian', '19065|Code Review|Ian', '18939|Code Review|Ian', '21518|Code Review|Ian', '19065|Test|Chris', '18939|Merge|Ian']
        },
        {
          id: 'p2-ian-21477-t07', who: 'Ian', when: 'then', mins: 'query',
          what: `Answer the query on ${W(21477)} — Basil Knipe: Sales Enquiry not defaulting to the Items tab (11.18, Queued for Sprint).`,
          needs: ['21477|Queries|Ian']
        },
        {
          id: 'p2-daniel-1118-t05', who: 'Daniel', when: 'then', mins: '720m + 3 pages',
          what: `Then 11.18 — 20653 and 17831 (both merged) before ${REL} 14731, then three pages.`,
          why: '14731 is Reliant but its code is still a draft (PR 3521) — merged work comes first under the standing order. Test on B&Q staging as David noted on 25 Sep, and on a pass move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.18' }],
          needs: ['20653|Test|Daniel', '17831|Test|Daniel', '14731|Test|Daniel', '14731|Merge|Joe', '21222|Documentation|Daniel']
        },
        {
          id: 'p2-duncan-1118-t05', who: 'Duncan', when: 'then', mins: '480m + 7 pages',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} ${SCH} 19744 (still a draft, in progress), then seven pages: 18620, 18895, 20838, 21677, 20272, 19744 and 21580.`,
          why: '19744 carries the SchemaChange tag: its test needs the database upgraded first, and on a pass its Merge task (Joe\'s) goes to Ready to Start. 21580\'s page can wait for Neil\'s review.',
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.18' }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '19744|Merge|Joe', '18895|Documentation|Duncan', '21677|Documentation|Duncan', '21580|Documentation|Duncan']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — confirm the file format with Pacifica on ${BAW} ${W(18435)} (David's test has waited on it since Wednesday 30 Sep), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: '11.18' }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t08', who: 'Ben', when: 'then', mins: '60m + 5 pages',
          what: `Then 11.18 — 20096's test (merged), then five pages.`,
          why: '20570 (BAW, 11.19) is back with Neil for review after your failed test on Wednesday; your re-test follows it.',
          queueFrom: ['others', 'Ben Barter', { ver: '11.18' }],
          needs: ['20096|Test|Ben', '18225|Documentation|Ben', '22023|Documentation|Ben', '20570|Test|Ben']
        },
        {
          id: 'p2-jordan-1118-t08', who: 'Jordan', when: 'then', mins: '300m',
          what: `Then 11.18 — 14913 (Sync Tool PR ${ST(3501)}, still open — its Merge task is Joe's).`,
          why: 'You passed 20192 on Wednesday.',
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
        ...mergeItem('Ian', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.19 and 11.20 — after that',
      sub: 'The same order inside each release: merged first (14780 and 19970 were completed before their tests on Tuesday), then schema, then customer, then Service Job. Most of the pull requests re-targeted at releases/1120 on Monday 5 Oct still conflict.',
      items: [
        {
          id: 'p3-neil-later-t08', who: 'Neil', when: 'then', mins: `${revMins('Neil', ['11.19', '11.20'])}m+`,
          what: 'Your 11.19 and 11.20 reviews — in the standing order. Review, check locally, move the Test task to Ready to Start; the merge comes back as a Merge task.',
          why: '21167 (BAW, SchemaChange) is a second look after Cocoder made the changes you asked for on Wednesday. New since then: 21742 (Stock Bins, SchemaChange, five hours), 20035 (SchemaChange), 20570 (BAW — Ben\'s re-test waits on it) and 19304 (BAW, 11.20, five hours). The Anywhere Projects chain stays bottom-up: 3336 first, then 3341 → 3342 → 3343 → 3344.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20'] }],
          needs: ['21167|Code Review|Neil', '21742|Code Review|Neil', '20035|Code Review|Neil', '20570|Code Review|Neil', '19304|Code Review|Neil', '20104|Code Review|Neil']
        },
        {
          id: 'p3-ian-later-t07', who: 'Ian', mins: `${revMins('Ian', ['11.19', '11.20'])}m+`,
          what: `Then 11.19 and 11.20 — ${revCount('Ian', ['11.19', '11.20'])} reviews, in the standing order.`,
          why: '16194 (SchemaChange) leads 11.19 but its PR 3509 conflicts; 21333 (BAW) follows. In 11.20, 14802 (SchemaChange) then 22001 (BAW); 21749 moved to you from Rupert on Tuesday, and 1218\'s Coding task is yours as well as its review. Most have no review estimate.',
          queueFrom: ['reviews', 'Ian', { ver: ['11.19', '11.20'] }],
          needs: ['16194|Code Review|Ian', '21333|Code Review|Ian', '22001|Code Review|Ian', '21749|Code Review|Ian', '1218|Coding|Ian']
        },
        {
          id: 'p3-joe-later-t08', who: 'Joe', mins: `${revMins('Joe', ['11.19', '11.20'])}m`,
          what: 'Your 11.19 and 11.20 reviews.',
          why: '21791 is BAW (11.19); 20565 (11.20) carries SchemaChange and its step is already on all three release branches (decision 8); 19861 has been on your list since 30 Sep. 22003 is back with Cocoder for the changes you raised on Wednesday — your review returns after. Each one\'s merge comes back to you after David\'s test.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20'] }],
          needs: ['21791|Code Review|Joe', '20565|Code Review|Joe', '19861|Code Review|Joe', '22003|Code Review|Joe', '22003|Coding|Copilot']
        },
        {
          id: 'p3-joe-18785-t08', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)} — Programmatic PDF995 Checks (11.19). Cocoder's draft is PR ${P(3679)}; the Coding task is yours and its Code Review has no reviewer yet.`,
          needs: ['18785|Coding|Joe', '18785|Code Review|', '18785|Merge|Joe']
        },
        {
          id: 'p3-david-later-t08', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780 and 19970 were completed before your tests on Tuesday — test them as normal; a pass closes the card, and a failure needs a new pull request into the release branch. 20009 and 21708 are back from Neil\'s fixes; 19054, 18990 and 17461 came off Joe\'s reviews on Wednesday. 18296 is listed but blocked — its review and coding are still open. The SchemaChange rows need the test database upgraded first; 13613 and 14082 moved to 11.20 and their pull requests conflict: test on the feature builds.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20'] }],
          needs: ['14780|Test|David', '19970|Test|David', '20009|Test|David', '21708|Test|David', '19054|Test|David', '17461|Test|David']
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
          id: 'p3-rupert-notes-t08', who: 'Rupert', mins: `${(D.rnOnly || []).filter(r => r.ver === '11.19').length} card`,
          what: `${(D.rnOnly || []).filter(r => r.ver === '11.19').length === 1 ? 'One 11.19 card needs' : (D.rnOnly || []).filter(r => r.ver === '11.19').length + ' 11.19 cards need'} only your release note — drafted, accept and close.`,
          queueFrom: ['rn', null, { ver: '11.19' }],
          needs: ['20062|Update release notes|Rupert']
        },
        {
          id: 'p3-rupert-21986-cr', who: 'Rupert', mins: '60m',
          what: `Review ${W(21986)} ${SCH} — Linked Salesperson on NCompass user (PR ${P(3666)}, Cocoder's draft; 11.20). Its schema step 6365 is on the release branches.`,
          why: 'Its Merge task is yours too; David\'s test is To Do behind your review.',
          needs: ['21986|Code Review|Rupert', '21986|Test|David', '21986|Merge|Rupert']
        },
        {
          id: 'p3-rupert-22138q-t08', who: 'Rupert', mins: 'query',
          what: `The query on your new ${W(22138)} — version details in the generated release notes for the test queue (11.20).`,
          needs: ['22138|Queries|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own coding — ${W(20661)} ${SCH} Similar Service Jobs (PR ${P(3442)}, moved to 11.19 on Wednesday) and ${W(20578)} ARNIE (PR ${P(3431)}, moved to 11.20). Both have their Code Review task unassigned, and both Merge tasks are yours.`,
          why: 'Naming a reviewer is what moves them. 20661 carries SchemaChange: its migration step must be on the release branch before you complete the pull request.',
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
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — most of them since Monday 5 Oct's move of cards from 11.19 to 11.20 re-targeted their pull requests at releases/1120. Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish. Ian's Agreement Wizard pull requests (into feature/18296) are his to sequence.`,
      items: [
        {
          id: 'p5-stack', who: 'Neil', mins: '−5 · with the reviews',
          what: 'The task-detail chain — the same five PRs as your 11.19 list. Review bottom-up; each merges through its Merge task once David has tested it.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3336)} <span class='c'>#${W(20104)}</span> Task detail page — base, into releases/1118`,
            `${P(3341)} <span class='c'>#${W(20125)}</span> Checklists — into feature/20104`,
            `${P(3342)} <span class='c'>#${W(20124)}</span> DevOps / Service Job linkage — into feature/20125`,
            `${P(3343)} <span class='c'>#${W(20126)}</span> Dependencies — into feature/20124`,
            `${P(3344)} <span class='c'>#${W(20105)}</span> Task notes and URL resources — into feature/20126 <em>SCHEMA</em>`
          ],
          needs: ['20104|Code Review|Neil', '20125|Code Review|Neil']
        },
        {
          id: 'p5-notes-t08', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−11 · 30m',
          what: 'Version-bump, pipeline and tooling siblings — each merges on a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3673)} ${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1118, 1119, 1120, 1121) <em>new on Wednesday, no card</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps`,
            `${P(3567)} ${P(3572)} ${P(3573)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency`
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
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. It is the last review in 11.17; the release cannot close with it open.'
    },
    {
      q: '21582\'s Part 2 — the export to Stream — is it still needed?',
      c: 'Joe removed 21582 on Friday 2 Oct, moving its import to 21820. Part 2 (the carrier column, a default service level, the Services or Service header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526), with Duncan\'s test in progress.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the standing order they rank last within 11.18, but while they stay the release cannot close; moving the ones it does not need leaves the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: 'Move 15210 (Amazon Transparency) to 11.18?',
      c: 'Its PR 3616 targets releases/1118, it carries the SchemaChange tag and a Merge task on Joe, but the card\'s Coding Version is 11.14, so it appears in no release count and on no list here. David\'s test and Ben\'s documentation are ready on it.'
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks — remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling ("Merge and build", "Merge pull request and build") and raised the generated task beside it. 20839's pair closed together on Wednesday. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: `Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and works Wednesday to Friday.`,
      c: 'Anything his cards\' testers pass on a Monday or Tuesday waits for Wednesday to reach the release branch. Accept the delay, or let another developer complete a Merge task that is Ready while its developer is off?'
    },
    {
      q: 'Five pull requests have gone outside test, then merge in two days. Re-state the rule, or allow exceptions?',
      c: 'Tuesday: PR 3608 (19970) and PR 3320 (14780), completed by Neil before their tests. Wednesday: PR 3640 (21479), completed by Ian at 13:28 with David\'s pass at 15:28; PR 3669 (21723), completed by Joe at 11:10, who closed its Test task at 11:11 and removed its Merge task; PR 3433 (20619, a measurement change), completed by Neil with its Test task removed. If some changes need no tester (a diagnostic, a developer-tested fix), saying which keeps the chain honest; otherwise the rule — review, move the test to Ready, merge only from the Merge task — needs saying again.'
    },
    {
      q: '20565\'s schema step 6366 is on all three release branches before the card is reviewed or tested. Leave it?',
      c: 'Cocoder put step 6366 — the whole ZQA_modFieldCalls_FieldCallPrint view change for 20565 (George Robertson, 11.20), not a placeholder — onto releases/1118 on Tuesday at 17:32, following the shared-ID rule; Wednesday\'s merge-ups carried it to 1119 and 1120. Its PR 3667 is still a draft awaiting Joe\'s review and David\'s test. Leave the view change in place, or replace it with a reservation until 20565 passes its test?'
    },
    {
      q: 'EWS (21405) testing needs Microsoft 365 set-up. Who does it, and on which tenant?',
      c: 'David\'s Wednesday test reached Microsoft Graph and was refused — 403, Send As denied for the sending account — which Joe traced to a recipient permission set in the Microsoft 365 admin centre. David\'s questions (where the tenant id comes from, where it goes in NCompass, which settings) are a card comment addressed to Cocoder, who works only from Tasks. Exchange Online has blocked EWS since 1 Oct, so customers\' mail sweeps rely on allow-listing until this ships. Answer the questions yourself, raise them as a Task for Cocoder, or give the set-up to whoever administers the test tenant?'
    }
  ],
  footer: `Built at ${BUILT} on Wednesday 7 Oct 2026 for Thursday 8 Oct, from Azure DevOps and the repository read at 18:33–18:50: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks (${readyMerges.length} ready). "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
console.log(`merge tasks open on 11.17-11.20: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'} · awaiting release ${awaiting}`);
console.log(`train: 1118->1119 ${s1.n} commits, conflicts ${s1.files.join(', ') || 'none'} · 1119->1120 ${s2.n}, ${s2.files.join(', ') || 'none'} · schema 1118 ${sch[1118]} 1119 ${sch[1119]} 1120 ${sch[1120]} · EWS behind ${ewsBehind}`);
console.log(`Wednesday: David tests ${davidTests.join(',')} · Joe reviews ${joeReviews.join(',')} · Ian reviews ${ianReviews.join(',')} · Neil reviews ${neilReviews.join(',')} · train ${trainAt.join(',')} · PRs ${relPrs.map(p => p.id).join(',')}`);
