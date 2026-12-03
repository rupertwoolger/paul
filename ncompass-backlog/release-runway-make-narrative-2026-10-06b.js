// Tuesday 6 Oct 2026, refreshed late on Tuesday afternoon (Monday's 6pm refresh did not run) - the first plan built under "test, then merge" (lead's decision, 5 Oct): a pull
// request is completed only after its test passes, by the developer's "Merge after Testing Completed
// Successfully" task. A Merge task in Ready to Start is on the developer's list straight after their
// reviews; one still To Do is on nobody's list (the tester's finish activates it). The standing order
// of 5 Oct 14:00 still applies: 11.17, then 11.18; merged code first, then schema, then customer, then
// Service Job, then Priority. EWS (21405) and 21820 stay called out. Ian works Wed-Fri: no items, no chip.
// Every hand-written claim carries `needs`, which build.js checks against tonight's open-tasks.json.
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

const PACE = 630;   // David: estimated minutes of tests closed per working day, 25 Sep - 5 Oct (actuals.ps1)
const BUILT = process.argv[2] || '15:00';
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

// the merge chain as the board shows it tonight
const relIds = new Set(openCards.map(c => c.id));
const mergeTasks = TASKS.filter(t => MERGE_RE.test(t.fields['System.Title']) && relIds.has(t.fields['System.Parent']));
const mergeBy = s => mergeTasks.filter(t => t.fields['System.State'] === s).length;
const who1 = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName.split(' ')[0] : 'nobody';
const mergeHolders = {}; for (const t of mergeTasks) mergeHolders[who1(t)] = (mergeHolders[who1(t)] || 0) + 1;
const holderList = Object.entries(mergeHolders).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ');
const readyMerges = Object.values(D.merges || {}).flat();
const awaiting = (D.mergeOnly || []).length;

// the release train, measured now (rev-list + merge-tree, nothing checked out)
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

// Monday as the board shows it (day-events.json from dayevents.ps1 -Day 2026-10-05), so the "expired" line is not guessed
const EV = fs.existsSync('day-events.json') ? readJson('day-events.json') : { closed: [], prs: [] };
const closedBy = (who, re) => EV.closed.filter(c => c.type === 'Task' && re.test(c.title) && (c.by || c.assigned || '').startsWith(who)).map(c => c.parent);
const davidTests = closedBy('David Fogarty', /^Test\b/), neilReviews = closedBy('Neil', /^Code Review/), joeReviews = closedBy('Joe', /^Code Review/);
const relPrs = EV.prs.filter(p => /^releases\//.test(p.tgt));
const preChain = relPrs.filter(p => p.at < '2026-10-05T13:26');
const beforeTest = relPrs.filter(p => (p.chain || []).some(t => t.kind === 'test' && !/^(Done|Removed)$/.test(t.state)));

const people = [
  { key: 'Neil', label: 'Neil' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Pinder', label: 'David P', small: true }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t06`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not, so one flagged READY SINCE an earlier day needs a look first. A SchemaChange row: confirm the migration step is on the release branch before completing.',
  queueFrom: ['merges', who]
}] : [];

const N = {
  titleDate: '',
  planDate: '2026-10-06',
  mastDate: `Tue 6 Oct · refreshed Tue ${BUILT} for the rest of today — Monday's 6pm refresh did not run · Ian is off until Wednesday · test, then merge`,
  thesis: `<strong>The rest of Tuesday.</strong> Monday's 6pm refresh did not run, so this replaces the page built on Monday afternoon. <strong>Two pull requests were completed before their tests today</strong>: 19970 (PR 3608, 10:27) and 14780 (PR 3320, 14:09) are on 1119 and 1120, and David's tests of them went Ready minutes later — under test, then merge, the Merge task waits for the tester's pass. Since Monday 14:38 David passed 19098, 20062 and 21343 and sent 21708 and 20009 back to Neil; Neil reviewed 20238, 14780, 19970 and 21708; Joe reviewed 21096 and merged the train up three times. Still above the order: Joe's review of <strong>21820</strong>, not yet started, and David's <strong>EWS</strong> re-test — its PR 3578 now conflicts with releases/1118 and cannot be completed until it is rebased. The merge-up is ${s1.n} + ${s2.n} commits, ${s1.files.length + s2.files.length ? s1.files.length + s2.files.length + ' conflicts' : 'clean'}. ${mergeTasks.length} Merge tasks are open (${holderList}); ${readyMerges.length ? readyMerges.length + ' ready (' + readyMerges.map(x => x.card).join(', ') + ', Ian\'s — he is in on Wednesday)' : 'none ready'}.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over the last seven working days he closed about ${PACE} estimated minutes of tests a day — read his hours at roughly 1.4× faster. "Merges" is new today: ${mergeTasks.length} Merge tasks are open across the four releases, ${readyMerges.length} ready to complete, ${awaiting} card${awaiting === 1 ? '' : 's'} at "awaiting release" (tested, only the merge left).`,
  notes: {
    Neil: 'About an hour and a half left today. First the two send-backs David raised this morning — 20009 (labels overlapping the dropdown on the Advanced filter) and 21708 (product search not working): his re-tests wait on them. Then the 11.19 reviews, 21167 first — it has waited since Wednesday 30 Sep. Review, check locally, move the Test task to Ready to Start, and leave the merge: it comes back to you as a Merge task after David\'s test. 19970 and 14780 were completed before their tests this morning — let David test them before anything else goes that way.',
    Joe: `The merge-up first — ${s1.n} commits into 1119 and ${s2.n} into 1120, ${s1.files.length + s2.files.length ? (s1.files.length + s2.files.length) + ' conflicts' : 'no conflicts'}. Then 21820 (Reliant, called out — still not started), then 21619 (BAW) and 18610. EWS\'s PR 3578 now conflicts with releases/1118: rebase it so its Merge task can be completed when David passes it. Do not merge on review: your merges arrive as Merge tasks when a tester passes the card — none is ready now.`,
    David: 'Your EWS re-test first (Joe moved it back to Ready at 10:37 after Cocoder\'s fix). Then 11.18, merged work first — 21592 (in progress) and 21183 — then 20238, 21096, 21171 and 21670. Break off for 21820 when Joe\'s review is done. 14780 and 19970 are already merged: test them as normal. When a test passes, move the card\'s Merge task to Ready to Start. A SchemaChange card needs the test database upgraded first. Please put the actual minutes in your closing comment: 4 of your last 107 tests have them.',
    Rupert: '14196 first — its code merged on Friday and only your encryption answer and the note are left. Then 21517 and 20062 to close (tested, merged, notes drafted), 21749\'s and 17461\'s reviews (17461 moved to you from Ian; its PR conflicts), your own codings, the 11.19 notes and guides. 21820\'s note waits on Joe and Ben, as you noted on Monday.',
    Jordan: `11.17 first: 14698 (its code is in 1117; PR 3500 adds to it), 21369 and 15446 — ${Math.round(jordan1117 / 60)} hours. Then 20192 and 14913 in 11.18. When a test passes, move the card's Merge task to Ready to Start for Joe.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and three more pages. Then 11.18: 20653 and 17831 (both merged), 14731 Reliant (tenth working day ready — pass it and move its Merge task to Ready to Start for Joe), and three pages.',
    Duncan: '11.17 first: 18568\'s test (in progress) and four Reliant pages. Then 11.18: 18620 and 19744 (in progress) and six pages. 19744 is a SchemaChange card: when it passes, move its Merge task to Ready to Start for Joe. 21472\'s question for David has waited since Wednesday.',
    Chris: '11.17 only: 18066\'s Reliant test (a Sync Tool card — its merge is Ian\'s, on Wednesday), then 20260\'s documentation. 19065\'s test is yours once Ian reviews it on Wednesday.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format — David\'s test of 18435 has waited on it since Wednesday — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 20096\'s test (merged) and five pages.',
    Pinder: '21713\'s test (11.18, merged). And 21723\'s "Orders Not being flagged" is still assigned to you — if it is a defect, it needs to go to Joe.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · EWS, then 11.18 merged work first`, bind: true },
    { who: 'Joe', label: 'Joe', n: String(s1.n + s2.n), what: `commits to merge up, ${s1.files.length + s2.files.length ? (s1.files.length + s2.files.length) + ' conflicts' : 'clean'} · then 21820 (called out) and two 11.18 reviews · EWS\'s PR needs a rebase`, bind: true },
    { who: 'Neil', label: 'Neil', n: '2 + 13', what: 'two send-backs David\'s re-tests wait on · then 13 reviews, 21167 first — three days on his list', bind: true },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks on these releases · ${readyMerges.length} ready (${readyMerges.map(x => x.card).join(', ') || 'none'}) · ${awaiting} at awaiting release · Ian holds ${mergeHolders.Ian || 0} and is in on Wednesday` },
    { who: 'Rupert', label: 'Blockers', n: '3', what: 'raised as tasks a tester waits on: Duncan 21472 · Sam 18435 (both since Wednesday 30 Sep) — and 21171\'s test is Ready with no code to test' }
  ],
  steering: [
    '<b>Test, then merge (applied from today)</b> — a pull request is completed only after testing passes. Every card with an active pull request carries a <em>Merge after Testing Completed Successfully</em> task (Deployment, priority 3, the developer): born To Do, moved to Ready to Start by the tester when the test passes, then the developer completes the pull request and closes it. Reviewers move the Test task to Ready to Start and do not merge. A Merge task in Ready to Start sits on the developer\'s list straight after their reviews; one in To Do is on nobody\'s list. "Where each release stands" counts merges outstanding; a card whose only open work is the merge is <em>awaiting release</em>, not complete.',
    '<b>Standing order (every list)</b> — 11.17 → 11.18 → 11.19 → 11.20; within a release, cards whose code is merged first; then cards with a schema change (the SchemaChange tag, now shown on every row that carries it); then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first.',
    '<b>Applied, flagged</b> — two cards stay above the order: 21405 (EWS), David\'s test in progress since Monday morning, and 21820 (Field Call Import), the Reliant card Friday\'s 21582 became. Joe reviews 21820 after the merge-up; David breaks off EWS to test it; Joe completes PR 3630 when David passes it.',
    '<b>Applied</b> — working pattern: Ian is off until Wednesday, so his reviews (21814, the Magento pair, 21479, 19065, 18939, the 3603 cluster) and his ' + (mergeHolders.Ian || 0) + ' Merge tasks wait, and nothing below depends on them. Neil is in until 16:30, David and Joe until 17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day. A SchemaChange test says so on its row: the test database needs upgrading before it can start.`,
    `<b>Expired</b> — the page built on Monday afternoon for today. Monday itself: David closed ${davidTests.length} tests (${davidTests.join(', ')}) and tested EWS, sending one defect back; Neil reviewed ${neilReviews.length} (${neilReviews.join(', ')}); Joe reviewed ${joeReviews.join(' and ')} and merged the train up at 15:44, 15:54 and 16:18; ${relPrs.length} pull requests completed into release branches, ${preChain.length} of them before the chain existed — the day review lists them.`,
    '<b>Since Monday 14:38</b> — David passed 19098, 20062 and 21343, and raised send-backs on 21708 (09:34) and 20009 (10:45); Neil reviewed 20238, 14780, 19970 and 21708; Joe reviewed 21096 after Cocoder\'s recoding and moved EWS back to Ready at 10:37; 21009\'s question was answered and 17461\'s review moved from Ian to Rupert. New cards: 21580 (Reliant, Queued), 21670 (Joe\'s, test Ready), 21986 (11.20), 22000 (11.19), 22014 (11.18).',
    `<b>New flags</b> — merged before testing: Neil completed PR 3608 (19970, 10:27) and PR 3320 (14780, 14:09) and moved David\'s tests to Ready afterwards; under test, then merge the tester\'s pass comes first. EWS\'s PR 3578 conflicts with releases/1118. The train: 1118 is ${s1.n} commits ahead of 1119 (${fileList(s1.files) || 'no conflicts'}), 1119 is ${s2.n} ahead of 1120 (${fileList(s2.files) || 'no conflicts'}); 1119 and 1120 read schema step ${sch[1119]}, 1118 ${sch[1118]}. ${conflicts} pull requests conflict. 21171's test is Ready with no pull request and no commit on the branch (decision 1). Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and works Wed–Fri (decision 7).`,
    '<b>Carried</b> — the Agreement Wizard deferral (Ian is off); 18998\'s review has no reviewer (decision 2); 21582\'s Part 2 has no card (decision 3); 15210 still carries Coding Version 11.14 (decision 5).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: EWS and 21820 — and a short merge-up',
      sub: 'These sit above the order. The merge-up is first for Joe because it keeps today\'s merges moving up the train; it is small and clean this afternoon.',
      items: [
        {
          id: 'p0-joe-train-t06b', who: 'Joe', when: 'now', mins: '~15m',
          what: `Merge <span class='id'>releases/1118</span> → 1119 (${s1.n} commits, <strong>${s1.files.length} conflict${s1.files.length === 1 ? '' : 's'}</strong>), then 1119 → 1120 (${s2.n} commits, <strong>${s2.files.length} conflict${s2.files.length === 1 ? '' : 's'}</strong>).`,
          why: `Joe merged the train up three times on Monday afternoon. Since then 1118 has Joe\'s 21343 fix, Cocoder\'s 21405 note and two 21009 reservations, and 1119 has Neil\'s merges of 14780 and 19970. Conflicts: ${fileList(s1.files.concat(s2.files)) || 'none'}. Schema: 1119 and 1120 read ${sch[1119]}, 1118 ${sch[1118]}.`
        },
        {
          id: 'p0-joe-21820', who: 'Joe', when: 'then', mins: 'review',
          what: `<strong>Called out:</strong> review ${REL} ${W(21820)} — Field Call Import (PR ${P(3630)}, Cocoder's draft). Check it locally, move David's Test task to Ready to Start — and complete the pull request only when its Merge task comes back to you after his test.`,
          why: 'The IMPs asked on Friday for 21582 to be over the line; you moved its import to this card and Cocoder built it that evening, with seven confirm-or-change questions on the card ("fine as built" answers any). The PR merges cleanly into releases/1118.',
          needs: ['21820|Code Review|Joe', '21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-david-ews-t06', who: 'David', when: 'now', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${W(21405)} ${SCH} — EWS → Graph. Joe moved it back to Ready at 10:37 after Cocoder fixed the defect you raised on Monday.`,
          why: 'Exchange Online has blocked EWS since Thursday 1 Oct. Your Monday defect (the missing NCompassFunction/NCompassMenuCode error on the Exchange Online option) was fixed by Cocoder at 16:39. Its code is PR 3578, a draft into releases/1118 that now conflicts — Joe rebases it; when you pass the test, move its Merge task to Ready to Start. Break off for 21820 when Joe\'s review is done.',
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
      sub: `Code already merged first (${v17.filter(c => mergedOf.get(c.id)).length} cards: tests for Daniel and Duncan, the rest documentation), then the work still in flight. Ian holds four of its reviews (21814, 21195, 20839 and the Sync Tool build) and 20839's Merge task — the one Merge task that is Ready now, gated by his own open review — and is off until Wednesday. Within each list: Reliant, BAW and Smiths cards, then cards with a Service Job number.`,
      items: [
        {
          id: 'p1-jordan-1117-t05', who: 'Jordan', when: 'first', mins: `${jordan1117}m`,
          what: 'Your three 11.17 tests — in the standing order.',
          why: '14698\'s code is in 1117 (PR 3229) and PR 3500 is a live follow-up: on a pass, move its Merge task to Ready to Start for Joe. 21369 is a Sync Tool card — test on the Sync Tool build of PR 3569; its Merge task is Joe\'s too. 15446 has no pull request: check what to test on before starting.',
          queueFrom: ['others', 'Jordan Lane', { ver: '11.17' }],
          needs: ['14698|Test|Jordan', '21369|Test|Jordan', '15446|Test|Jordan', '14698|Merge|Joe', '21369|Merge|Joe']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '90m + 4 pages',
          what: `Your 11.17 work — 16310's test first (its code is in 1117), then its documentation and three more pages.`,
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.17' }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '300m + 5 pages',
          what: `Your 11.17 work — ${REL} 18568's test (in progress) first, then its documentation and four more pages, three of them Reliant.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.17' }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan']
        },
        {
          id: 'p1-chris-1117-t05', who: 'Chris', when: 'first', mins: '300m + 1 page',
          what: `Your 11.17 work — ${REL} 18066's test (Sync Tool PR ${ST(3428)}) then 20260's documentation.`,
          why: '18066 is a Sync Tool card: test on the Sync Tool build. On a pass, move its Merge task to Ready to Start — it is Ian\'s, so the merge lands on Wednesday. 20260\'s code is merged (Sync Tool PR 3375).',
          queueFrom: ['others', 'Chris Weeks', { ver: '11.17' }],
          needs: ['18066|Test|Chris', '18066|Merge|Ian', '20260|Documentation|Chris']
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
      sub: `Merged code first: David's 21592, 19098 and 21183; Daniel's 20653 and 17831; Duncan's 18620; Ben's 20096; Jordan's 20192; Pinder's 21713 — and ${v18.filter(c => mergedOf.get(c.id) && TASKS.filter(t => t.fields['System.Parent'] === c.id).every(t => /^(Documentation|Update release notes|Update Procedure)/.test(t.fields['System.Title']))).length} cards that need only documentation or a note. Then the work in flight. Ian's six 11.18 reviews wait for Wednesday.`,
      items: [
        {
          id: 'p2-david-1118-t05', who: 'David', when: 'then', mins: '450m',
          what: 'Then 11.18 — merged code first.',
          why: '21592 (in progress) and 21183 have their code merged, so passing them closes the card — no Merge task to move. Then the not-yet-merged ones in the standing order: 20238 (SchemaChange — upgrade the test database first; Neil reviewed it at 14:15), 21096 (BAW, Joe reviewed it at 11:23), 21171 (Ready, but the card has no pull request and no commit on the branch — decision 1) and 21670 (Joe\'s Harris hot-links fix, PR 3655). On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: '11.18' }], exclude: [21405],
          needs: ['21592|Test|David', '21183|Test|David', '20238|Test|David', '21096|Test|David', '21171|Test|David', '21670|Test|David']
        },
        {
          id: 'p2-joe-1118-t06', who: 'Joe', when: 'then', mins: '225m',
          what: `Then your 11.18 reviews — ${BAW} 21619 first (a Service Job number), then 18610. Review, check locally, move the Test task to Ready to Start; the merge comes back to you after David's test.`,
          why: 'Both are Cocoder drafts into releases/1118: 21619 is a forty-five-minute review, 18610 three hours. David\'s tests are To Do behind them. You reviewed 21096 at 11:23 after Cocoder\'s recoding — its test is with David.',
          queueFrom: ['reviews', 'Joe', { ver: '11.18' }], exclude: [21820],
          needs: ['21619|Code Review|Joe', '18610|Code Review|Joe', '21619|Merge|Joe', '18610|Merge|Joe']
        },
        ...mergeItem('Joe', 'as they arrive'),
        ...mergeItem('Neil', 'as they arrive'),
        {
          id: 'p2-pinder-t05', who: 'Pinder', when: 'first', mins: '60m',
          what: `Test ${W(21713)} — Support Maintenance defects (merged on 30 Sep). And on ${W(21723)}: the <em>Orders Not being flagged</em> task you raised on Thursday is still assigned to you — if it is a defect, move it to Joe, whose card it is, so it gets fixed.`,
          queueFrom: ['others', 'David Pinder', {}],
          needs: ['21713|Test|David P', '21723|Orders Not|David P']
        },
        {
          id: 'p2-daniel-1118-t05', who: 'Daniel', when: 'then', mins: '720m + 3 pages',
          what: `Then 11.18 — 20653 and 17831 (both merged) before ${REL} 14731, then three pages.`,
          why: '14731 is Reliant but its code is still a draft (PR 3521) — merged work comes first under the standing order. It is on its tenth working day ready; test on B&Q staging as David noted on 25 Sep, and on a pass move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.18' }],
          needs: ['20653|Test|Daniel', '17831|Test|Daniel', '14731|Test|Daniel', '14731|Merge|Joe', '21222|Documentation|Daniel']
        },
        {
          id: 'p2-duncan-1118-t05', who: 'Duncan', when: 'then', mins: '480m + 6 pages',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} ${SCH} 19744 (still a draft, in progress), then six pages: 18620, 18895, 20838, 21677, 20272 and 19744.`,
          why: '19744 carries the SchemaChange tag: its test needs the database upgraded first, and on a pass its Merge task (Joe\'s) goes to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.18' }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '19744|Merge|Joe', '18895|Documentation|Duncan', '21677|Documentation|Duncan']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — confirm the file format with Pacifica on ${BAW} ${W(18435)} (David's test has waited on it since Wednesday 30 Sep), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: '11.18' }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t05', who: 'Ben', when: 'then', mins: '60m + 5 pages',
          what: `Then 11.18 — 20096's test (merged), then five pages.`,
          queueFrom: ['others', 'Ben Barter', { ver: '11.18' }],
          needs: ['20096|Test|Ben', '18225|Documentation|Ben']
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
          id: 'p3-rupert-14196', who: 'Rupert', when: 'first', mins: 'answer + note',
          what: `${W(14196)} Support Notes — its code merged on Friday (PR ${P(3559)}) and David passed it; your encryption review (Ian's question) and the release note are all that is left.`,
          needs: ['14196|RHW|Rupert', '14196|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-close-t05', who: 'Rupert', mins: '1 card',
          what: `Close ${W(21517)} — Project Tasks: tested, merged, note drafted.`,
          queueFrom: ['rn', null, { ver: '11.18' }],
          needs: ['21517|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own 11.18 coding — ${W(20578)} ARNIE (three draft PRs) and ${W(20661)} ${SCH} Similar Service Jobs (PR ${P(3442)}). Both have their Code Review task unassigned, and both Merge tasks are yours.`,
          why: 'Under the standing order they are 11.18 work in flight; naming a reviewer is what moves them. 20661 carries SchemaChange: its migration step must be on releases/1118 before you complete the pull request.',
          needs: ['20578|Coding|Rupert', '20661|Coding|Rupert', '20578|Code Review|', '20661|Code Review|', '20578|Merge|Rupert', '20661|Merge|Rupert']
        },
        ...mergeItem('Rupert', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.19 and 11.20 — after that',
      sub: 'The same order inside each release: merged first (14780 and 19970 were completed this morning before their tests; 20009\'s code merged on Monday), then schema, then customer, then Service Job. Neil\'s 21167 carries a reminder. Most of the pull requests re-targeted at releases/1120 on Monday still conflict.',
      items: [
        {
          id: 'p3-david-later-t05', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780 and 19970 were completed this morning before your tests (19970\'s at 10:27, 14780\'s at 14:09) — test them as normal; a pass closes the card. 18296 is listed but blocked — its review and coding are still open. The SchemaChange rows need the test database upgraded first; 13613 and 14082 moved to 11.20 and their pull requests conflict: test on the feature builds. 20009 and 21708 are not here: their re-tests wait on Neil\'s fixes.',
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
          id: 'p3-neil-sendbacks-t06', who: 'Neil', when: 'now', mins: '2 fixes',
          what: `Fix the two send-backs David raised this morning — ${BAW} ${W(20009)} (labels beneath the Advanced filter partly overlap the supplier dropdown, 10:45) and ${BAW} ${W(21708)} (product search does not appear to work, 09:34).`,
          why: 'His re-tests wait on them — a fix that gates a test goes first. 20009\'s code is already on 1119 (merged on Monday), so its fix goes on top; 21708 is still PR 3647, and its Merge task stays To Do until David passes it.',
          needs: ['20009|Changing to Advanced|Neil', '21708|Product Search|Neil', '20009|Test|David', '21708|Test|David']
        },
        {
          id: 'p3-neil-later-t06', who: 'Neil', when: 'then', mins: '',
          what: 'Your 11.19 and 11.20 reviews — in the standing order. Review, check locally, move the Test task to Ready to Start; the merge comes back as a Merge task.',
          why: '21167 (BAW, SchemaChange) leads and has waited since 30 Sep. The Anywhere Projects chain stays bottom-up: 3336 first, then 3341 → 3342 → 3343 → 3344. 20619, 20620 and 20034 moved to 11.20 and now conflict.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20'] }],
          needs: ['21167|Code Review|Neil', '20106|Code Review|Neil', '20104|Code Review|Neil']
        },
        {
          id: 'p3-joe-later-t05', who: 'Joe', mins: '',
          what: 'Your 11.19 and 11.20 reviews.',
          why: '19054 and 18990 are BAW (11.19); 19861 (11.20) has waited since 30 Sep. Each one\'s merge comes back to you after David\'s test.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20'] }],
          needs: ['19054|Code Review|Joe', '18990|Code Review|Joe', '19861|Code Review|Joe']
        },
        {
          id: 'p3-rupert-17461', who: 'Rupert', mins: '240m',
          what: `Review ${W(17461)} — MDawes: internal transfer loses second-hand status (PR ${P(3291)}, 11.19, Service Job 257778). It moved to you from Ian on Monday; the pull request now conflicts.`,
          why: 'Its Merge task is Ian\'s; David\'s test is To Do behind your review.',
          needs: ['17461|Code Review|Rupert', '17461|Test|David']
        },
        {
          id: 'p3-rupert-21986', who: 'Rupert', mins: 'merge',
          what: `Merge the schema branch for your ${W(21986)} — Linked Salesperson on NCompass user (11.20). Its only open task.`,
          needs: ['21986|Merge Schema|Rupert']
        },
        {
          id: 'p4-rupert-21749', who: 'Rupert', mins: '15m',
          what: `Review ${W(21749)} — Supplier Products Report (PR ${P(3623)}, Cocoder's draft; 11.20, priority 1). Its Merge task is Ian's.`,
          needs: ['21749|Code Review|Rupert', '21749|Merge|Ian']
        },
        {
          id: 'p3-rupert-notes-t06', who: 'Rupert', mins: `${(D.rnOnly || []).filter(r => r.ver === '11.19').length} cards`,
          what: `${(D.rnOnly || []).filter(r => r.ver === '11.19').length} 11.19 cards need only your release note — all drafted, accept and close. 20062 joined them this morning.`,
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
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — eleven of them since Monday's move of cards from 11.19 to 11.20 re-targeted their pull requests at releases/1120. From today each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish. Ian's fifteen Agreement Wizard pull requests wait for Wednesday.`,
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
          what: 'Repo-note, version-bump and tooling siblings — each merges on a glance once its code PR is completed. 14196\'s three can go now: its code merged on Friday.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3560)} ${P(3561)} ${P(3562)} <span class='c'>#${W(14196)}</span> Support Notes — repo notes for 1117 / 1119 / 1120 <em>code merged 2 Oct, ready now</em>`,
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
      c: 'Its Test task went Ready on Monday, but the card has no pull request and no commit naming it on releases/1118, and it is still Queued for Sprint. Either the fix landed under another card (then say which build), or the test is not ready and should go back to To Do.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. 11.17 cannot close with it open.'
    },
    {
      q: '21582\'s Part 2 — the export to Stream — is it still needed?',
      c: 'Joe removed 21582 on Friday, moving its import to 21820. Part 2 (the carrier column, a default service level, the Services or Service header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526), with Duncan\'s test in progress.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the standing order they rank last within 11.18, but while they stay the release cannot close; moving the ones it does not need leaves the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: 'Move 15210 (Amazon Transparency) to 11.18?',
      c: 'Its PR 3616 targets releases/1118, it carries the SchemaChange tag and now a Merge task on Joe, but the card\'s Coding Version is 11.14, so it appears in no release count and on no list here. David\'s test and Ben\'s documentation are ready on it.'
    },
    {
      q: 'Four cards carry two merge tasks — remove the hand-typed one?',
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling ("Merge and build", "Marge and build to main branch") and raised the generated task beside it. The page treats both as the merge step and shows one row per card; closing the older task would leave one step per card. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: `Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and works Wednesday to Friday.`,
      c: `Anything his cards' testers pass on a Monday or Tuesday waits for Wednesday to reach the release branch — 20839's merge is Ready now (gated by his own open review) and 18066's follows Chris W's test. Accept the delay, or let another developer complete a Merge task that is Ready while its developer is off?`
    }
  ],
  footer: `Refreshed at ${BUILT} on Tuesday 6 Oct 2026 for the rest of the day (Monday's 6pm refresh did not run), from Azure DevOps and the repository read at 14:35–14:50: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks (${readyMerges.length} ready). "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
console.log(`merge tasks open on 11.17-11.20: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'} · awaiting release ${awaiting}`);
console.log(`train: 1118->1119 ${s1.n} commits, conflicts ${s1.files.join(', ') || 'none'} · 1119->1120 ${s2.n}, ${s2.files.join(', ') || 'none'} · schema 1118 ${sch[1118]} 1119 ${sch[1119]} 1120 ${sch[1120]}`);
