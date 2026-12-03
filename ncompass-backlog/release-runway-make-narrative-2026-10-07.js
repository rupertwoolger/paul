// Wednesday 7 Oct 2026, built on Tuesday evening by the standing 6pm job. Everyone is in: Ian is back
// (07:00-15:30) after Monday and Tuesday off. Test, then merge (lead's decision, 5 Oct): a pull request
// is completed only after its test passes, by the developer's "Merge after Testing Completed
// Successfully" task. A Merge task in Ready to Start is on the developer's list straight after their
// reviews; one still To Do is on nobody's list. The standing order of 5 Oct: 11.17, then 11.18; merged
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

const PACE = 620;   // David: estimated minutes of tests closed per working day, 23 Sep - 6 Oct (actuals.ps1)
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
const jordan1117 = (D.others['Jordan Lane'] || []).filter(x => x.kind === 'Test' && x.ver === '11.17').reduce((s, x) => s + (x.mins || 0), 0);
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
const fileList = fs => fs.map(f => `<span class='id'>${f.split('/').pop()}</span>`).join(', ');
const nConf = s1.files.length + s2.files.length;
const confText = n => n ? `${n} conflict${n === 1 ? '' : 's'}` : 'no conflicts';

// Tuesday as the board shows it (day-events.json from dayevents.ps1 -Day 2026-10-06), so the "expired" line is not guessed
const EV = fs.existsSync('day-events.json') ? readJson('day-events.json') : { closed: [], prs: [], git: [] };
const closedBy = (who, re) => EV.closed.filter(c => c.type === 'Task' && re.test(c.title) && (c.by || c.assigned || '').startsWith(who)).map(c => c.parent);
const davidTests = closedBy('David Fogarty', /^Test\b/), neilReviews = closedBy('Neil', /^Code Review/), joeReviews = closedBy('Joe', /^Code Review/);
const relPrs = EV.prs.filter(p => /^releases\//.test(p.tgt));
const beforeTest = relPrs.filter(p => (p.chain || []).some(t => t.kind === 'test' && !/^(Done|Removed)$/.test(t.state)));
const trainAt = (EV.git || []).map(g => g.at.slice(11)).sort();
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

const people = [
  { key: 'Neil', label: 'Neil' }, { key: 'Ian', label: 'Ian' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Pinder', label: 'David P', small: true }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t07`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not, so one flagged READY SINCE an earlier day needs a look first, and one flagged NOT YET still has its review or test open. A SchemaChange row: confirm the migration step is on the release branch before completing.',
  queueFrom: ['merges', who]
}] : [];

const N = {
  titleDate: '',
  planDate: '2026-10-07',
  mastDate: `Wed 7 Oct · built Tue 6 Oct ${BUILT} · everyone in — Ian is back, 07:00–15:30 · test, then merge`,
  thesis: `<strong>Everyone is in, and 11.17 now waits on Ian.</strong> 21814 failed Daniel's test at 16:52 on Tuesday — data not being pushed to the site — and is back with him as a Coding task; the Magento pair, 21195 and 20839, are his reviews, and 20839's merge is ready behind the second. Still above the order: Joe's review of <strong>21820</strong>, not started for two days, and David's <strong>EWS</strong> re-test, not started on Tuesday — and EWS's PR 3578 now conflicts with releases/1118 in five shared files, so it must take a merge from 1118 before it can be completed. On Tuesday David passed ${davidTests.length} (${andList(davidTests)}), 21670 went the whole way through the chain (test 17:19, merge 17:22), Joe merged the train up ${trainAt.length} times, and two pull requests were completed before their tests. The merge-up is ${s1.n} commits into 1119 (${confText(s1.files.length)}) and ${s2.n} into 1120 (${confText(s2.files.length)}). ${mergeTasks.length} Merge tasks are open (${holderList}); ${readyMerges.length} ready (${readyMerges.map(x => x.card).join(', ') || 'none'}).`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over his last ten working days he closed about ${PACE} estimated minutes of tests a day, and 6 of his last 117 closing comments state the actual time. ${mergeTasks.length} Merge tasks are open across the four releases, ${readyMerges.length} ready to complete, ${awaiting} card${awaiting === 1 ? '' : 's'} at "awaiting release" (tested, only the merge left).`,
  notes: {
    Neil: 'In until 16:30. 11.18 first: 21580\'s review (Reliant, SchemaChange — Cocoder\'s draft, new on Tuesday). Then the 11.19 and 11.20 reviews in the standing order, 21167 first — on your list since Wednesday 30 Sep. Review, check locally, move the Test task to Ready to Start, and leave the merge: it comes back to you as a Merge task after David\'s test. 14780 and 19970 were completed before their tests on Tuesday — David has them on his list.',
    Ian: `Back today, in until 15:30. 11.17 first — it waits on you: 21814 failed Daniel's test on Tuesday afternoon (data not being pushed to the site) and the fix is a Coding task on you; then the Magento pair, 21195 and 20839 — 20839's Merge task is already Ready behind your review. Then 11.18: 21479 (BAW), 17278, 19065, 18939 and the Projects follow-up cluster (one pull request), and 21477's query. Review, check locally, move the Test task to Ready to Start; do not merge on review. ${mergeHolders.Ian || 0} Merge tasks are yours, To Do until each test passes.`,
    Joe: `The merge-up first — ${s1.n} commits into 1119 (${confText(s1.files.length)}), then ${s2.n} into 1120 (${confText(s2.files.length)}). Then 21820 (Reliant, called out — two days without moving), then EWS's PR 3578: it conflicts with releases/1118, so merge 1118 into its branch before David's pass. Then your 11.18 reviews — 21619 (BAW) first — and 21096's merge: David passed it at 16:19. Do not merge on review: merges come back as Merge tasks after the tester's pass.`,
    David: 'EWS first — the re-test Joe made Ready on Tuesday morning. If you cannot start it (no build with the fix, or the PR conflict), raise a task for whoever owns that, set your test to To Do and link it, so the blocker shows. Break off for 21820 when Joe\'s review is done. Then 11.18, merged first: 21183, then 20238 (SchemaChange — upgrade the test database first), 21171, 21009 (Argos), 21697 and 21884. Then 11.19 and 11.20: 14780 and 19970 were merged before testing — test them as normal; 20009 and 21708 are back from Neil. On a pass, move the card\'s Merge task to Ready to Start. Please put the actual minutes in your closing comment: 6 of your last 117 tests have them.',
    Rupert: 'Two 11.18 cards to close — 21592 and 21670, tested and merged on Tuesday — then your two codings (20578, 20661), 21986\'s review (Cocoder\'s PR, 11.20), four 11.19 notes and the guides. 21820\'s note waits on Joe and Ben, as you noted on Monday. Decisions 8 and 9 are new.',
    Jordan: `11.17 first: 14698, 21369, 15446 and 21265 — ${Math.round(jordan1117 / 60)} hours. 21265 went Ready on Tuesday; its Merge task is Ian's. Then 20192 and 14913 in 11.18. When a test passes, move the card's Merge task to Ready to Start.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and four more pages. Then 11.18: 20653 and 17831 (both merged), 14731 Reliant (on a pass, move its Merge task to Ready to Start for Joe), and three pages. Your 21814 re-test follows Ian\'s fix.',
    Duncan: '11.17 first: 18568\'s test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress) and seven pages, 21580\'s new. 21472\'s question for David has waited since Wednesday 30 Sep.',
    Chris: '11.17: 18066\'s Reliant test (a Sync Tool card — its merge is Ian\'s, and he is in today), then 20260\'s documentation. 19065\'s test (11.18) is yours once Ian has reviewed it.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format — David\'s test of 18435 has waited on it since Wednesday 30 Sep — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 20096\'s test (merged), six pages and a procedure guide.',
    Pinder: '21713\'s test (11.18, merged). 21723\'s "Orders Not being flagged" is now with Joe.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · EWS, then 11.18 merged work first`, bind: true },
    { who: 'Ian', label: 'Ian', n: `3 + ${revCount('Ian', '11.18')}`, what: `back today · 11.17 waits on him: 21814's fix and two reviews · then ${revCount('Ian', '11.18')} reviews in 11.18 · ${mergeHolders.Ian || 0} Merge tasks wait on tests`, bind: true },
    { who: 'Joe', label: 'Joe', n: String(s1.n + s2.n), what: `commits to merge up, ${confText(nConf)} · then 21820 (called out, two days) and EWS's conflicting PR · 21096's merge is ready`, bind: true },
    { who: 'Neil', label: 'Neil', n: `1 + ${revCount('Neil', ['11.19', '11.20'])}`, what: `21580 (11.18, Reliant) · then ${revCount('Neil', ['11.19', '11.20'])} reviews in 11.19 and 11.20, 21167 first — on his list since 30 Sep`, bind: true },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks on these releases · ${readyMerges.length} ready (${readyMerges.map(x => x.card).join(', ') || 'none'}) · ${awaiting} at awaiting release · Ian holds ${mergeHolders.Ian || 0}` },
    { who: 'Rupert', label: 'Blockers', n: '4', what: 'a tester waits on: Duncan 21472 · Sam 18435 (both since 30 Sep) · 21171 has no code to test · 18998\'s review has no reviewer' }
  ],
  steering: [
    '<b>Test, then merge (since 5 Oct)</b> — a pull request is completed only after testing passes, by the developer\'s <em>Merge after Testing Completed Successfully</em> task: born To Do, moved to Ready to Start by the tester on a pass, then the developer completes the pull request. Reviewers move the Test task to Ready to Start and do not merge. A Merge task in Ready to Start sits on the developer\'s list straight after their reviews; one in To Do is on nobody\'s list.',
    '<b>Standing order (every list)</b> — 11.17 → 11.18 → 11.19 → 11.20; within a release, cards whose code is merged first; then cards with a schema change (the SchemaChange tag); then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first. A Service Job field reading "n/a" (six cards) no longer counts as a job number.',
    '<b>Applied, flagged</b> — two cards stay above the order: 21405 (EWS), David\'s re-test, and 21820 (Field Call Import), the Reliant card Friday\'s 21582 became. Joe reviews 21820 after the merge-up; David breaks off to test it; Joe completes PR 3630 when David passes it.',
    '<b>Applied</b> — working pattern: everyone is in. Ian 07:00–15:30, back after Monday and Tuesday off; Neil 08:00–16:30; David and Joe 09:00–17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day. A SchemaChange test says so on its row: the test database needs upgrading before it can start.`,
    `<b>Expired</b> — Tuesday's two pages (built Monday afternoon, refreshed at 14:44). Tuesday itself: David closed ${davidTests.length} tests (${andList(davidTests)}) and raised the 21708 and 20009 send-backs, both fixed by Neil by 15:47; Neil reviewed ${neilReviews.length} (${andList(neilReviews)}); Joe reviewed ${joeReviews.length} (${andList(joeReviews)}), merged the train up at ${andList(trainAt)} and completed 21670's merge through the chain; Rupert closed 14196 and 21517 and reviewed 21814, which then failed Daniel's test. ${relPrs.length} pull requests completed into release branches, ${beforeTest.length} of them before their tests — the day review lists them.`,
    '<b>Since the 14:44 page</b> — Cocoder opened thirteen pull requests (3656–3668) for 11.18–11.20 cards and Joe reviewed three of them (21009, 21884, 21697); 17461\'s review moved from Rupert to Joe, 21749\'s from Rupert to Ian, and 21723\'s "Orders Not being flagged" from David P to Joe; 21009\'s question was answered and its test is David\'s (300 minutes).',
    `<b>New flags</b> — the train: 1118 is ${s1.n} commits ahead of 1119 (${fileList(s1.files) || 'no conflicts'}), 1119 is ${s2.n} ahead of 1120 (${fileList(s2.files) || 'no conflicts'} — Neil's layout fix for 20009 against 1120's Supplier Returns form); 1118 reads schema step ${sch[1118]}, 1119 and 1120 ${sch[1119]}. Step 6366 is 20565's whole view change, on releases/1118 before the card's review or test (decision 9). EWS's PR 3578 conflicts with releases/1118 in five shared files. ${conflicts} pull requests conflict. Two pull requests were completed before their tests on Tuesday (decision 8).`,
    '<b>Carried</b> — 21171 has no code to test (decision 1); 18998\'s review has no reviewer (decision 2); 21582\'s Part 2 has no card (decision 3); 15210 still carries Coding Version 11.14 (decision 5).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: EWS and 21820 — and the merge-up',
      sub: 'These sit above the order. The merge-up is first for Joe because it keeps the release branches in step; it carries one conflict this time.',
      items: [
        {
          id: 'p0-joe-train-t07', who: 'Joe', when: 'first', mins: '~30m',
          what: `Merge <span class='id'>releases/1118</span> → 1119 (${s1.n} commits, <strong>${confText(s1.files.length)}</strong>), then 1119 → 1120 (${s2.n} commits and those ${s1.n}, <strong>${confText(s2.files.length)}</strong>).`,
          why: `Since your 17:20 merge, 1118 has your 21670 fix (PR 3655) and Cocoder's schema steps 6365 (21986's reservation) and 6366 (20565's view change — see decision 9); 1119 has Neil's layout fix for 20009 and five knowledge notes. Conflicts: ${fileList(s1.files.concat(s2.files)) || 'none'}. Schema: 1118 reads ${sch[1118]}, 1119 and 1120 ${sch[1119]}.`
        },
        {
          id: 'p0-joe-21820', who: 'Joe', when: 'then', mins: 'review',
          what: `<strong>Called out:</strong> review ${REL} ${W(21820)} — Field Call Import (PR ${P(3630)}, Cocoder's draft). Check it locally, move David's Test task to Ready to Start — and complete the pull request only when its Merge task comes back to you after his test.`,
          why: 'The IMPs asked on Friday 2 Oct for 21582 to be over the line; its import moved to this card and Cocoder built it that evening, with seven confirm-or-change questions on the card ("fine as built" answers any). The PR merges cleanly into releases/1118.',
          needs: ['21820|Code Review|Joe', '21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~45m',
          what: `Clear the conflicts on ${W(21405)} ${SCH} EWS's pull request ${P(3578)}: merge releases/1118 into its branch. Five shared files conflict — SchemaChanges.vb, SettingEnums.vb, modGlobal.vb, clsGlobalLib.vb and copilot-instructions.md — and the branch is 206 commits behind.`,
          why: 'Its Merge task is yours, so the conflict has to be gone before David\'s pass can be completed. The five files are the shared ID pools: keep every step and setting number as releases/1118 has it. Exchange Online has blocked EWS since Thursday 1 Oct.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        {
          id: 'p0-david-ews-t06', who: 'David', when: 'first', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${W(21405)} ${SCH} — EWS → Graph. Joe moved it back to Ready at 10:37 on Tuesday after Cocoder fixed the defect you raised on Monday.`,
          why: 'Exchange Online has blocked EWS since Thursday 1 Oct. Your Monday defect (the missing NCompassFunction/NCompassMenuCode error on the Exchange Online option) was fixed by Cocoder at 16:39 on Monday. Its code is PR 3578, a draft into releases/1118 that conflicts — Joe clears that. When you pass the test, move its Merge task to Ready to Start. Break off for 21820 when Joe\'s review is done.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
        {
          id: 'p0-david-21820', who: 'David', when: 'when Joe\'s review is done', whenCls: 'soft', mins: 'test',
          what: `<strong>Called out:</strong> test ${REL} ${W(21820)} — Field Call Import — as soon as Joe's review is done; on a pass, move its Merge task to Ready to Start.`,
          why: 'The card\'s Notes for Testing set up a Manual feed in the new Field Call Import category and run a CSV through it. No test estimate on the card.',
          needs: ['21820|Test|David']
        },
        {
          id: 'p0-rupert-21820rn', who: 'Rupert', when: 'after David\'s test', whenCls: 'soft', mins: 'note',
          what: `21820's release note, so the card is over the line when Joe completes the merge. Your note on Monday: waiting on Joe and Ben to confirm the review and testing first.`,
          needs: ['21820|Update release notes|Rupert']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17 — finish it: ${v17.length} cards`,
      sub: `Code already merged first (${v17.filter(c => mergedOf.get(c.id)).length} cards: tests for Daniel and Duncan, the rest documentation), then the work still in flight. The developer work left in 11.17 is Ian's: 21814's fix, the Magento pair's reviews and their merges, and the merges of 18066 and 21265 after their tests. Within each list: Reliant, BAW and Smiths cards, then cards with a Service Job number.`,
      items: [
        {
          id: 'p1-ian-1117-t07', who: 'Ian', when: 'first', mins: `${revMins('Ian', '11.17')}m + fix`,
          what: `11.17 first. ${W(21814)} failed Daniel's test at 16:52 on Tuesday — data not being pushed to the site — and the fix is a Coding task on you. Then the Magento pair, ${W(21195)} and ${W(20839)} (Sync Tool cards).`,
          why: 'Rupert reviewed 21814 while you were off; Daniel re-tests your fix, and its Merge task is yours. 20839\'s Merge task is already Ready to Start — your review is the one thing it waits on — so complete its pull request straight after. 21195\'s merge follows the same way.',
          queueFrom: ['reviews', 'Ian', { ver: '11.17' }],
          needs: ['21814|Coding|Ian', '21814|Merge|Ian', '21195|Code Review|Ian', '20839|Code Review|Ian', '20839|Merge|Ian']
        },
        ...mergeItem('Ian', 'after your 20839 review'),
        {
          id: 'p1-jordan-1117-t05', who: 'Jordan', when: 'first', mins: `${jordan1117}m`,
          what: 'Your four 11.17 tests — in the standing order.',
          why: '14698\'s code is in 1117 (PR 3229) and PR 3500 is a live follow-up; 21369 is a Sync Tool card — test on the Sync Tool build of PR 3569; both Merge tasks are Joe\'s. 15446 has no pull request: check what to test on before starting. 21265, the Magento root-change re-alignment, went Ready on Tuesday; its Merge task is Ian\'s. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: '11.17' }],
          needs: ['14698|Test|Jordan', '21369|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21369|Merge|Joe', '21265|Merge|Ian']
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
          id: 'p1-chris-1117-t05', who: 'Chris', when: 'first', mins: '300m + 1 page',
          what: `Your 11.17 work — ${REL} 18066's test (Sync Tool PR ${ST(3428)}) then 20260's documentation.`,
          why: '18066 is a Sync Tool card: test on the Sync Tool build. On a pass, move its Merge task to Ready to Start — it is Ian\'s, and he is in today. 20260\'s code is merged (Sync Tool PR 3375). 19065\'s test (11.18) is yours once Ian has reviewed it.',
          queueFrom: ['others', 'Chris Weeks', { ver: '11.17' }],
          needs: ['18066|Test|Chris', '18066|Merge|Ian', '20260|Documentation|Chris', '19065|Test|Chris']
        },
        {
          id: 'p1-sam-1117-t05', who: 'Sam', when: 'first', mins: '60m + 2 pages',
          what: `Your 11.17 work — 18998's test, then two pages (17719, 18745; both merged).`,
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 2): read the query on the card before spending the 60 minutes.',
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
      sub: `Merged code first: David's 21183; Daniel's 20653 and 17831; Duncan's 18620; Ben's 20096; Jordan's 20192; David P's 21713 — and ${v18.filter(c => mergedOf.get(c.id) && TASKS.filter(t => t.fields['System.Parent'] === c.id).every(t => /^(Documentation|Update release notes|Update Procedure)/.test(t.fields['System.Title']))).length} cards that need only documentation or a note. Then the work in flight: Ian's ${revCount('Ian', '11.18')} reviews, Joe's ${revCount('Joe', '11.18') - 1} (and 21820 above), Neil's 21580.`,
      items: [
        {
          id: 'p2-david-1118-t07', who: 'David', when: 'then', mins: '',
          what: 'Then 11.18 — merged code first.',
          why: '21183\'s code is merged, so a pass closes the card — no Merge task to move. Then the not-yet-merged ones in the standing order: 20238 (SchemaChange — upgrade the test database first; Neil reviewed it on Tuesday), 21171 (Ready, but the card has no pull request and no commit on the branch — decision 1), 21009 (Argos Marketplace, PR 3656 — Joe reviewed it at 17:00 on Tuesday), 21697 and 21884 (short Cocoder fixes Joe reviewed on Tuesday). On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: '11.18' }], exclude: [21405],
          needs: ['21183|Test|David', '20238|Test|David', '21171|Test|David', '21009|Test|David', '21697|Test|David', '21884|Test|David']
        },
        {
          id: 'p2-ian-1118-t07', who: 'Ian', when: 'then', mins: `${revMins('Ian', '11.18')}m+`,
          what: `Then your 11.18 reviews — ${BAW} 21479 first (a Service Job number), then 17278, 19065, 18939 and the Projects follow-ups 21518–21524 (one pull request, ${P(3603)}). Review, check locally, move the Test task to Ready to Start; the merge comes back to you after the test.`,
          why: '19065\'s code is on 1118 already (PR 3203) with a live follow-up, PR 3632; its test is Chris W\'s. The rest are David\'s tests, To Do behind your reviews. 18939\'s Merge task is Rupert\'s. Eight of these have no review estimate on the card.',
          queueFrom: ['reviews', 'Ian', { ver: '11.18' }],
          needs: ['21479|Code Review|Ian', '17278|Code Review|Ian', '19065|Code Review|Ian', '18939|Code Review|Ian', '21518|Code Review|Ian', '19065|Test|Chris']
        },
        {
          id: 'p2-ian-21477-t07', who: 'Ian', when: 'then', mins: 'query',
          what: `Answer the query on ${W(21477)} — Basil Knipe: Sales Enquiry not defaulting to the Items tab (11.18, Queued for Sprint).`,
          needs: ['21477|Queries|Ian']
        },
        {
          id: 'p2-neil-21580-t07', who: 'Neil', when: 'first', mins: '90m',
          what: `Review ${REL} ${SCH} ${W(21580)} — Purchase External Carrier Shipping via the Amazon API (PR ${P(3657)}, Cocoder's draft into releases/1118).`,
          why: 'New on Tuesday and the only 11.18 review you hold, so it leads under the standing order. It carries SchemaChange: check its migration step is on releases/1118. David\'s test follows your review; the Merge task comes back to you after it.',
          needs: ['21580|Code Review|Neil', '21580|Test|David', '21580|Merge|Neil']
        },
        {
          id: 'p2-joe-1118-t07', who: 'Joe', when: 'then', mins: `${revMins('Joe', '11.18')}m`,
          what: `Then your 11.18 reviews — ${BAW} 21619 first (a Service Job number), then ${BAW} 21997, 22023 and 18610. Review, check locally, move the Test task to Ready to Start; the merge comes back to you after David's test.`,
          why: '21619 is a twenty-five-minute review and has been on your list since Monday; 21997 and 22023 are Cocoder\'s drafts from Tuesday; 18610 is three hours. David\'s tests are To Do behind them.',
          queueFrom: ['reviews', 'Joe', { ver: '11.18' }], exclude: [21820],
          needs: ['21619|Code Review|Joe', '21997|Code Review|Joe', '22023|Code Review|Joe', '18610|Code Review|Joe', '21619|Merge|Joe', '18610|Merge|Joe']
        },
        ...mergeItem('Joe', 'after your 11.18 reviews'),
        ...mergeItem('Neil', 'as they arrive'),
        {
          id: 'p2-pinder-t05', who: 'Pinder', when: 'first', mins: '60m',
          what: `Test ${W(21713)} — Support Maintenance defects (merged on 30 Sep). The <em>Orders Not being flagged</em> task on ${W(21723)} is now with Joe.`,
          queueFrom: ['others', 'David Pinder', {}],
          needs: ['21713|Test|David P', '21723|Orders Not|Joe']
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
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} ${SCH} 19744 (still a draft, in progress), then seven pages: 18620, 18895, 20838, 21677, 20272, 19744 and 21580 (new on Tuesday).`,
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
          id: 'p2-ben-1118-t05', who: 'Ben', when: 'then', mins: '60m + 7 pages',
          what: `Then 11.18 — 20096's test (merged), then six pages and 21038's procedure guide.`,
          queueFrom: ['others', 'Ben Barter', { ver: '11.18' }],
          needs: ['20096|Test|Ben', '18225|Documentation|Ben', '22023|Documentation|Ben']
        },
        {
          id: 'p2-jordan-1118-t05', who: 'Jordan', when: 'then', mins: '600m',
          what: `Then 11.18 — 20192 (merged) before 14913 (Sync Tool PR ${ST(3501)}, still open — its Merge task is Joe's).`,
          queueFrom: ['others', 'Jordan Lane', { ver: '11.18' }],
          needs: ['20192|Test|Jordan', '14913|Test|Jordan', '14913|Merge|Joe']
        },
        {
          id: 'p1-chrisli-shopify', who: 'Christopher', when: 'first', mins: '600m + 1 page',
          what: `Test the Shopify GraphQL sync — ${W(19568)} (Sync Tool PR ${ST(3614)}), then ${W(19860)} ${SCH}, the NCompass half; then 14913's documentation.`,
          why: 'Ian handed 19568\'s test to you on 30 Sep after his review; it is a Sync Tool card — PR 3614 into releases/51.11.18 — and the card\'s Notes for Testing has the steps, including the one-shot smoke run. 19860\'s code (PR 3298) is only on feature/1118-Updated-Webview2-10-2026 and the card carries SchemaChange, so ask Joe which NCompass build carries it and upgrade the test database before testing the NCompass-managed token mode.',
          queueFrom: ['others', 'Christopher Li', {}],
          needs: ['19568|Test|Christopher', '19860|Test|Christopher', '14913|Documentation|Christopher']
        },
        {
          id: 'p2-rupert-close-t07', who: 'Rupert', when: 'first', mins: '2 cards',
          what: `Close the two 11.18 cards whose only open task is your release note — tested and merged on Tuesday.`,
          queueFrom: ['rn', null, { ver: '11.18' }],
          needs: ['21592|Update release notes|Rupert', '21670|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own 11.18 coding — ${W(20578)} ARNIE (PR ${P(3431)}) and ${W(20661)} ${SCH} Similar Service Jobs (PR ${P(3442)}). Both have their Code Review task unassigned, and both Merge tasks are yours.`,
          why: 'Under the standing order they are 11.18 work in flight; naming a reviewer is what moves them. 20661 carries SchemaChange: its migration step must be on releases/1118 before you complete the pull request.',
          needs: ['20578|Coding|Rupert', '20661|Coding|Rupert', '20578|Code Review|', '20661|Code Review|', '20578|Merge|Rupert', '20661|Merge|Rupert']
        },
        ...mergeItem('Rupert', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.19 and 11.20 — after that',
      sub: 'The same order inside each release: merged first (14780 and 19970 were completed before their tests on Tuesday; 20009\'s code merged on Monday), then schema, then customer, then Service Job. Most of the pull requests re-targeted at releases/1120 on Monday still conflict.',
      items: [
        {
          id: 'p3-david-later-t07', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780 and 19970 were completed before your tests (19970\'s at 10:27 on Tuesday, 14780\'s at 14:09) — test them as normal; a pass closes the card, and a failure needs a new pull request into the release branch (decision 8). 20009 and 21708 are back from Neil\'s fixes. 18296 is listed but blocked — its review and coding are still open. The SchemaChange rows need the test database upgraded first; 13613 and 14082 moved to 11.20 and their pull requests conflict: test on the feature builds.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20'] }],
          needs: ['14780|Test|David', '19970|Test|David', '20009|Test|David', '21708|Test|David']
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
          id: 'p3-neil-later-t07', who: 'Neil', when: 'then', mins: `${revMins('Neil', ['11.19', '11.20'])}m+`,
          what: 'Your 11.19 and 11.20 reviews — in the standing order. Review, check locally, move the Test task to Ready to Start; the merge comes back as a Merge task.',
          why: '21167 (BAW, SchemaChange) leads and has been on your list since 30 Sep. The Anywhere Projects chain stays bottom-up: 3336 first, then 3341 → 3342 → 3343 → 3344. 20619, 20620 and 20034 are 11.20 and their pull requests conflict.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20'] }],
          needs: ['21167|Code Review|Neil', '20106|Code Review|Neil', '20104|Code Review|Neil']
        },
        {
          id: 'p3-ian-later-t07', who: 'Ian', mins: `${revMins('Ian', ['11.19', '11.20'])}m+`,
          what: `Then 11.19 and 11.20 — ${revCount('Ian', ['11.19', '11.20'])} reviews, in the standing order.`,
          why: '16194 (SchemaChange) leads 11.19 but its PR 3509 conflicts; 21333 (BAW) follows. In 11.20, 14802 (SchemaChange) then 22001 (BAW, new on Tuesday); 21749 moved to you from Rupert on Tuesday, and 1218\'s Coding task is yours as well as its review. Most have no review estimate.',
          queueFrom: ['reviews', 'Ian', { ver: ['11.19', '11.20'] }],
          needs: ['16194|Code Review|Ian', '21333|Code Review|Ian', '22001|Code Review|Ian', '21749|Code Review|Ian', '1218|Coding|Ian']
        },
        {
          id: 'p3-joe-later-t07', who: 'Joe', mins: `${revMins('Joe', ['11.19', '11.20'])}m`,
          what: 'Your 11.19 and 11.20 reviews.',
          why: '21791, 19054, 18990 and 22003 are BAW (11.19); 17461 moved to you from Rupert on Tuesday and its PR 3291 conflicts; 20565 (11.20) carries SchemaChange — its step is already on releases/1118 (decision 9). Each one\'s merge comes back to you after David\'s test.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20'] }],
          needs: ['21791|Code Review|Joe', '19054|Code Review|Joe', '22003|Code Review|Joe', '17461|Code Review|Joe', '20565|Code Review|Joe', '19861|Code Review|Joe']
        },
        {
          id: 'p3-rupert-21986-cr', who: 'Rupert', mins: '60m',
          what: `Review ${W(21986)} ${SCH} — Linked Salesperson on NCompass user (PR ${P(3666)}, Cocoder's draft; 11.20). Its schema step 6365 is reserved on releases/1118.`,
          why: 'Its Merge task is yours too; David\'s test is To Do behind your review.',
          needs: ['21986|Code Review|Rupert', '21986|Test|David', '21986|Merge|Rupert']
        },
        {
          id: 'p3-rupert-notes-t07', who: 'Rupert', mins: `${(D.rnOnly || []).filter(r => r.ver === '11.19').length} cards`,
          what: `${(D.rnOnly || []).filter(r => r.ver === '11.19').length} 11.19 cards need only your release note — all drafted, accept and close.`,
          queueFrom: ['rn', null, { ver: '11.19' }]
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
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — most of them since Monday's move of cards from 11.19 to 11.20 re-targeted their pull requests at releases/1120. Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish. Ian's Agreement Wizard pull requests (into feature/18296) are his to sequence.`,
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
          id: 'p5-notes', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−7 · 20m',
          what: 'Version-bump and tooling siblings — each merges on a glance once its code PR is completed.',
          queueFrom: NONE,
          queueAppend: [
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
      q: '21171 — Stock Location History Salesperson (BAW, 11.18): what does David test?',
      c: 'Its Test task has been Ready since Monday, but the card has no pull request and no commit naming it on releases/1118, and it is still Queued for Sprint. Either the fix landed under another card (then say which build), or the test is not ready and should go back to To Do.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. 11.17 cannot close with it open.'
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
      q: 'Four cards carry two merge tasks — remove the hand-typed one?',
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling ("Merge and build", "Marge and build to main branch") and raised the generated task beside it. The page treats both as the merge step and shows one row per card; closing the older task would leave one step per card. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: `Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and works Wednesday to Friday.`,
      c: 'He is in from today to Friday, so his merges can land this week. From Monday, anything his cards\' testers pass on a Monday or Tuesday waits for Wednesday to reach the release branch. Accept the delay, or let another developer complete a Merge task that is Ready while its developer is off?'
    },
    {
      q: 'Two pull requests were completed before their tests on Tuesday. How are they handled?',
      c: 'PR 3608 (19970, BAW, into releases/1120, 10:27) and PR 3320 (14780, into releases/1119, 14:09), both completed by Neil after his reviews, the first full day of test, then merge. Their code is on the release branches untested; David\'s tests are on his list. If either fails, the fix is a new pull request into the release branch. Is that the handling — and does the rule (review, move the test to Ready, do not merge) need saying again to reviewers?'
    },
    {
      q: '20565\'s schema step 6366 is on releases/1118 before the card is reviewed or tested. Leave it?',
      c: 'Cocoder put step 6366 — the whole ZQA_modFieldCalls_FieldCallPrint view change for 20565 (George Robertson, 11.20), not a placeholder — onto releases/1118 at 17:32 on Tuesday, following the shared-ID rule (the step goes on the schema branch first). It ships with 11.18 and reaches 1119 and 1120 with the merge-up, while the card\'s PR 3667 is still a draft awaiting Joe\'s review and David\'s test. 21986\'s step 6365 is a five-line reservation. Leave the view change in place, or replace it with a reservation until 20565 passes its test?'
    }
  ],
  footer: `Built at ${BUILT} on Tuesday 6 Oct 2026 for Wednesday 7 Oct, from Azure DevOps and the repository read at 18:33–18:45: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks (${readyMerges.length} ready). "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
console.log(`merge tasks open on 11.17-11.20: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'} · awaiting release ${awaiting}`);
console.log(`train: 1118->1119 ${s1.n} commits, conflicts ${s1.files.join(', ') || 'none'} · 1119->1120 ${s2.n}, ${s2.files.join(', ') || 'none'} · schema 1118 ${sch[1118]} 1119 ${sch[1119]} 1120 ${sch[1120]}`);
console.log(`Tuesday: David tests ${davidTests.join(',')} · Neil reviews ${neilReviews.join(',')} · Joe reviews ${joeReviews.join(',')} · train ${trainAt.join(',')} · PRs ${relPrs.map(p => p.id).join(',')} (before test ${beforeTest.map(p => p.id).join(',')})`);
