// Friday 9 Oct 2026, built on Thursday evening by the standing 6pm job. Neil is off (Mon-Thu): no items,
// no chip, and nothing on anyone's list may wait on him. Test, then merge (lead's decision, 5 Oct): a
// pull request is completed only after its test passes, by the developer's "Merge after Testing
// Completed Successfully" task. The standing order of 5 Oct: 11.17, then 11.18; merged code first, then
// schema, then customer, then Service Job, then Priority. EWS (21405) and 21820 stay called out.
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
// the live versions, the schema branch and the "Next Release After Tested OK" placeholder come from backlog.json via the
// shared config (beside this script when copied there, else the state folder). A placeholder card is coded against the
// schema branch with no release chosen yet, so it rides in the lane of the schema-branch release: vers() adds it there.
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');
const vers = (...v) => v.includes(RR.schemaVersion) ? v.concat(RR.placeholder) : v;

const PACE = 560;   // David: estimated minutes of tests closed per working day, 25 Sep - 8 Oct (actuals.ps1)
const BUILT = process.argv[2] || '18:45';
const D = readJson('plan-data.json');
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const v17 = openCards.filter(c => vers('11.17').includes(c.fields['Custom.CodingVersion']));
const v18 = openCards.filter(c => vers('11.18').includes(c.fields['Custom.CodingVersion']));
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
// every consecutive pair of live release branches (config), oldest first - 1117->1118 ... 1120->1121 tonight
const train = RR.digits.slice(1).map((to, i) => Object.assign({ from: RR.digits[i], to }, step(RR.digits[i], to)));
const behind = train.filter(s => s.n);                       // the forward merges not yet done
const schemaOf = b => { const src = git(['show', `origin/releases/${b}:Libraries/NCompassLib/DatabaseMigration/SchemaChanges.vb`]); return Math.max(0, ...[...src.matchAll(/^\s*Case (\d+)/gm)].map(m => +m[1])); };
const sch = Object.fromEntries(RR.digits.map(d => [d, schemaOf(d)]));
const nConf = train.reduce((s, t) => s + t.files.length, 0);
const confText = n => n ? `${n} conflict${n === 1 ? '' : 's'}` : 'no conflicts';
const trainLevel = behind.length === 0;
const trainText = behind.map(s => `${s.n} from ${s.from} into ${s.to}`).join(', ');
// a forward merge that is behind is an item for the developer who does the merge-ups: "N is in N+1" must hold before
// a pull request is completed into a later release than the schema branch, and a Next-release card's code reaches the
// later releases only through these merges
const trainItems = behind.map(s => ({
  id: `p0-joe-train-${s.from}-${s.to}`, who: 'Joe', when: 'first', whenCls: 'soft', mins: 'merge-up',
  what: `Forward merge behind: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + s.files.map(f => f.split('/').pop()).join(', ') : ''}).`,
  why: `Every release branch must contain the one before it before a pull request is completed into a later release than the schema branch (${RR.schemaBranch}): a Next-release card's code lands on ${RR.schemaBranch} and reaches ${s.to} only through this merge. Keep every schema step and setting number as the older branch has it.`
}));
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1118']);

// Thursday as the board shows it (day-events.json from dayevents.ps1 -Day 2026-10-08), so the "expired" line is not guessed
const EV = fs.existsSync('day-events.json') ? readJson('day-events.json') : { closed: [], prs: [], git: [] };
const uniq = a => [...new Set(a)];
const closedBy = (who, re) => uniq(EV.closed.filter(c => c.type === 'Task' && re.test(c.title) && (c.by || c.assigned || '').startsWith(who)).map(c => c.parent));
const davidTests = closedBy('David Fogarty', /^Test\b/), joeReviews = closedBy('Joe', /^Code Review/);
const relPrs = EV.prs.filter(p => /^releases\//.test(p.tgt));
const trainAt = uniq((EV.git || []).map(g => g.at.slice(11))).sort();
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

const people = [
  { key: 'Ian', label: 'Ian' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Charlie', label: 'Charlie', small: true }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t09`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not, so one flagged READY SINCE an earlier day needs a look first, and one flagged NOT YET still has its review or test open. A SchemaChange row: confirm the migration step is on the release branch before completing.',
  queueFrom: ['merges', who]
}] : [];

const N = {
  titleDate: '',
  planDate: '2026-10-09',
  mastDate: `Fri 9 Oct · built Thu 8 Oct ${BUILT} · Neil is off (back Monday) · test, then merge`,
  thesis: `<strong>Friday's gate is a build.</strong> David's EWS test needs a build of PR 3578: his Wednesday test ran on 11.20.PR29, which carries none of the EWS code (Cocoder's set-up answer, Thursday 14:46 — no tenant ID is needed), and PR 3578 conflicts with releases/1118, ${ewsBehind} commits behind — so Joe's conflict fix comes first. 21820, still called out though Cocoder moved it to 11.19 on Thursday, is ready for David's test: Joe confirmed the happy path at 09:38. On Thursday ${relPrs.length} pull requests completed into release branches and most went outside test, then merge — among them 14453's fix, an 11.20 card, into releases/1118 with its review and test still open (decision 9). Neil and Ian left no trace on the board or in git on Thursday. Neil is off on Friday: his ${D.reviews.Neil.length} reviews and 20238's open Merge task wait for Monday. 11.17 is down to testers, documentation, 18998's unassigned review and closing 21168. The release branches are ${trainLevel ? `level at schema step ${sch[RR.schemaDigits]}` : `behind: ${trainText} commits`}.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over his last ten working days he closed about ${PACE} estimated minutes of tests a day; Thursday's two closures came to 300. ${mergeTasks.length} Merge tasks are open across the ${RR.versions.length} releases and the Next-release cards. 20238 shows as awaiting release, but its pull request was completed on Thursday — only Neil's Merge task is left open.`,
  notes: {
    Ian: `In until 15:30. 11.18 first: 19065's review (a Service Job; Chris W tests it) and 21477's query. Then 11.19 and 11.20 in the standing order — the Projects follow-up cluster, 17278 and 18939 moved to 11.20 on Thursday. 14453's 1118 fix was completed on Thursday before your review: review it as it now stands on releases/1118 (decision 9). Review, check locally, move the Test task to Ready to Start; complete the pull request only when its Merge task comes back to you after the test.`,
    Joe: `EWS's PR 3578 first: merge releases/1118 into its branch (${ewsBehind} commits behind, five shared files) — David's EWS test needs a build of it, so this now gates him. Then 21619 (BAW, now 11.19, on your list since Monday 5 Oct), 21791 and 19861, and 18785's coding. 21820's Merge task comes back to you when David passes it. Complete a pull request only from its Merge task after the test — eight completed outside that on Thursday.`,
    David: '21820 first (called out; Joe confirmed the happy path on Thursday). Then EWS — test only on the PR 3578 build (Configuration lists the "M365 Salesperson" settings, and the Exchange Online menu opens a connection-test dialog); Cocoder\'s set-up steps are on the card, and no tenant ID is needed. If there is no PR 3578 build yet, Joe\'s conflict fix is the blocker. Then 11.18, merged first: 22162, 21183, then 20565 and 15210 (SchemaChange — upgrade the test database first), 22147 (in progress), 21997 and 21009. Please put the actual minutes in your closing comments.',
    Rupert: 'Close 21168 (11.17: tested and merged on Thursday, no tasks left). Then 20653\'s fix — Daniel\'s test failed on Thursday (closed or cancelled jobs show) — David\'s two build questions on 20050, 21986\'s review and 22138\'s query, your codings (20578 and 20661, both 11.20 now), the guides and the tooling pull requests. Decisions 7 to 10 are open: the merges outside the chain, EWS\'s test mailbox, 21820\'s release and 14453 on releases/1118.',
    Jordan: `11.17 first: 14698 (in progress), 15446 and 21265 — ${Math.round(testMins('Jordan Lane', vers('11.17')) / 60)} hours. Then 14913 in 11.18. When a test passes, move the card's Merge task to Ready to Start. 20062's re-test (11.19) follows Neil's review on Monday.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and four more pages. Then 11.18: 14731 Reliant (on a pass, move its Merge task to Ready to Start for Joe); 20653\'s re-test follows Rupert\'s fix.',
    Duncan: '11.17 first: 18568\'s test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress) and seven pages. 21472\'s question for David has waited since Wednesday 30 Sep.',
    Chris: '11.17: 18066 (Reliant, Sync Tool — its merge is Ian\'s) and 21369 (Sync Tool — its merge is Joe\'s), then 20260\'s documentation. 19065\'s test (11.18) follows Ian\'s review.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format — David\'s test of 18435 has waited on it since Wednesday 30 Sep — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 20096\'s test (merged) and six pages, 15210\'s new.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).',
    Charlie: 'One documentation task, 22147 (BAW, 11.18): Tradeplace Batch Refresh — David is testing it now.'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · 21820 first, then EWS once a PR 3578 build exists`, bind: true },
    { who: 'Joe', label: 'Joe', n: `1 + ${D.reviews.Joe.length}`, what: `EWS's conflicts first (they gate David's EWS build) · then ${D.reviews.Joe.length} reviews, 21619 on his list since 5 Oct · 18785's coding`, bind: true },
    { who: 'Ian', label: 'Ian', n: String(D.reviews.Ian.length), what: `reviews · 19065 and 21477's query in 11.18 first · ${revCount('Ian', vers('11.19', '11.20'))} in 11.19 and 11.20 · ${mergeHolders.Ian || 0} Merge tasks wait on tests`, bind: true },
    { who: 'Rupert', label: 'Neil', n: 'off', what: `back Monday · ${D.reviews.Neil.length} reviews wait, 21580 first, and 20062's re-review gates Jordan · 20238's Merge task to close (its pull request is already completed)` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks on these releases · none ready to complete today (20238's pull request is already completed) · Ian holds ${mergeHolders.Ian || 0}` },
    { who: 'Rupert', label: 'Blockers', n: '5', what: 'a tester waits on: Joe EWS\'s conflicts (the build) · Duncan 21472 · Sam 18435 (both since 30 Sep) · Rupert 20653\'s fix · 18998\'s review has no reviewer' }
  ],
  steering: [
    '<b>Test, then merge (since 5 Oct)</b> — a pull request is completed only after testing passes, by the developer\'s <em>Merge after Testing Completed Successfully</em> task: born To Do, moved to Ready to Start by the tester on a pass, then the developer completes the pull request. Reviewers move the Test task to Ready to Start and do not merge; a card\'s Test task is its tester\'s.',
    `<b>Standing order (every list)</b> — ${RR.versions.join(' → ')}; a <em>Next release</em> card (Coding Version <em>Next Release After Tested OK</em>, coded against ${RR.schemaBranch} with its release chosen when its pull request is completed) ranks with ${RR.schemaVersion}; within a release, cards whose code is merged first; then cards with a schema change (the SchemaChange tag); then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first.`,
    '<b>Applied, flagged</b> — two cards stay above the order: 21820 (Field Call Import), which Cocoder moved from 11.18 to 11.19 at 13:34 on Thursday (decision 8 asks whether it stays called out), and 21405 (EWS), whose test now waits on a build of its conflicting pull request. Joe\'s conflict fix leads his list because it gates David\'s test.',
    '<b>Applied</b> — working pattern: Neil is off on Friday (Mon–Thu), so he has no list and nothing here waits on him — his reviews, 20062\'s re-review and 20238\'s open Merge task wait for Monday. Ian 07:00–15:30; David and Joe 09:00–17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day. A SchemaChange test says so on its row: the test database needs upgrading before it can start.`,
    `<b>Expired</b> — Thursday's page (built Wednesday 18:50). Thursday itself: David closed ${davidTests.length} tests (${andList(davidTests)}), raised the EWS set-up questions as a Task (Cocoder answered at 14:46) and asked Joe to confirm 21820's happy path; Joe reviewed ${joeReviews.length} (${andList(joeReviews)}), fixed 22162 directly and merged the release branches up at ${andList(trainAt)}; Daniel passed 17831 and wrote three pages; Neil and Ian closed nothing and committed nothing. ${relPrs.length} pull requests completed into release branches.`,
    '<b>Since Thursday\'s page</b> — at 13:34 Cocoder moved 21820 to 11.19, and the Projects follow-up cluster (21518–21524), 17278, 18939, 20661 and the Anywhere Projects chain (20101–20107) to 11.20; Rupert moved 21619 to 11.19. 15210 moved into 11.18 (Thursday\'s decision 4 settled), and Joe moved 20565 into 11.18 after his review, so its view change (step 6366) now ships with its own release (decision 8 of Thursday settled). New: 21168 (11.17 schema error on SQL versions before 2016 — fixed, tested and merged in the day), 22147 (BAW, 11.18), 22159, 22162 and 22192.',
    `<b>New flags</b> — eight pull requests completed outside test, then merge on Thursday (decision 7). 14453's fix, an 11.20 card, is on releases/1118 unreviewed and untested (decision 9). Moving the Anywhere Projects chain to 11.20 put six of its pull requests into conflict. ${conflicts} pull requests conflict in all.`,
    '<b>Carried</b> — 18998\'s review has no reviewer (decision 1); 21582\'s Part 2 has no card (decision 2).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: 21820 and EWS — and the build EWS needs',
      sub: `These sit above the order. ${trainLevel ? 'No merge-up today: the release branches are level.' : `The merge-up is ${trainText} commits (${confText(nConf)}).`}`,
      items: [
        ...trainItems,
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'first', mins: '~45m',
          what: `Clear the conflicts on ${W(21405)} ${SCH} EWS's pull request ${P(3578)}: merge releases/1118 into its branch. Five shared files conflict — SchemaChanges.vb, SettingEnums.vb, modGlobal.vb, clsGlobalLib.vb and copilot-instructions.md — and the branch is ${ewsBehind} commits behind.`,
          why: 'David\'s EWS test needs a build of this pull request — the 11.20 build he tested on Wednesday has none of its code — so the conflict now gates his test as well as your merge. The five files are the shared ID pools: keep every step and setting number as releases/1118 has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        {
          id: 'p0-david-21820', who: 'David', when: 'first', mins: 'test',
          what: `<strong>Called out:</strong> test ${REL} ${W(21820)} — Field Call Import. Joe confirmed the happy path you asked about at 09:38 on Thursday; on a pass, move its Merge task to Ready to Start so Joe can complete PR ${P(3630)}.`,
          why: 'Cocoder moved the card from 11.18 to 11.19 at 13:34 on Thursday, in a batch of release moves; it stays called out until that is settled (decision 8). The card\'s Notes for Testing set up a Manual feed in the Field Call Import category and run a CSV through it.',
          needs: ['21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-david-ews-t09', who: 'David', when: 'when the build exists', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH} — EWS → Graph, on the PR ${P(3578)} build only. Cocoder's answer on the card (Thursday 14:46) lists every setting from scratch; no tenant ID is needed.`,
          why: 'Your Wednesday test ran on 11.20.PR29, which has none of this card\'s code. On the right build, Configuration lists the "M365 Salesperson" settings and the Exchange Online menu opens a connection-test dialog. Wednesday\'s Send As refusal (a mailbox permission, Joe found) may still apply to the test mailbox — decision 10.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        }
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
          id: 'p1-jordan-1117-t08', who: 'Jordan', when: 'first', mins: `${testMins('Jordan Lane', vers('11.17'))}m`,
          what: 'Your three 11.17 tests — in the standing order.',
          why: '14698 is in progress — its code is in 1117 (PR 3229) and PR 3500 is a live follow-up; its Merge task is Joe\'s. 15446 has no pull request: check what to test on before starting. 21265, the Magento root-change re-alignment, has its Merge task on Ian. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: vers('11.17') }],
          needs: ['14698|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t08', who: 'Chris', when: 'first', mins: `${testMins('Chris Weeks', vers('11.17'))}m + 1 page`,
          what: `Your 11.17 work — ${REL} 18066 (Sync Tool PR ${ST(3428)}) and 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation.`,
          why: 'Both are Sync Tool cards: test on the Sync Tool builds. On a pass, move the card\'s Merge task to Ready to Start — 18066\'s is Ian\'s, 21369\'s is Joe\'s. 19065\'s test (11.18) is yours once Ian has reviewed it.',
          queueFrom: ['others', 'Chris Weeks', { ver: vers('11.17') }],
          needs: ['18066|Test|Chris', '21369|Test|Chris', '18066|Merge|Ian', '21369|Merge|Joe', '20260|Documentation|Chris', '19065|Test|Chris']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '90m + 5 pages',
          what: `Your 11.17 work — 16310's test first (its code is in 1117), then its documentation and four more pages.`,
          queueFrom: ['others', 'Daniel Hudson', { ver: vers('11.17') }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel', '19553|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '300m + 5 pages',
          what: `Your 11.17 work — ${REL} 18568's test and documentation (both in progress), then four pages, two of them Reliant.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: vers('11.17') }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan', '19741|Documentation|Duncan']
        },
        {
          id: 'p1-sam-1117-t05', who: 'Sam', when: 'first', mins: '60m + 2 pages',
          what: `Your 11.17 work — 18998's test, then two pages (17719, 18745; both merged).`,
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 1): read the query on the card before spending the 60 minutes.',
          queueFrom: ['others', 'Sam Newsome', { ver: vers('11.17') }],
          needs: ['18998|Test|Sam', '18998|Code Review|', '17719|Documentation|Sam']
        },
        {
          id: 'p1-ben-1117-t05', who: 'Ben', when: 'first', mins: '2 pages',
          what: `Your 11.17 work — ${SMI} 16209's documentation (Smiths TV: email the customer when an item comes off back order), then 19760 (Kit Products).`,
          queueFrom: ['others', 'Ben Barter', { ver: vers('11.17') }],
          needs: ['16209|Documentation|Ben', '19760|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18 — then finish this: ${v18.length} cards`,
      sub: `Merged code first: David's 22162 and 21183; Daniel's 20653 (its fix is Rupert's first); Duncan's 18620; Ben's 20096. 20238 is tested and its pull request completed on Thursday — only Neil's Merge task is open, for Monday. Then the work in flight: Ian's 19065, and the tests of 20565, 15210, 22147, 21997 and 21009.`,
      items: [
        {
          id: 'p2-david-1118-t09', who: 'David', when: 'then', mins: '',
          what: 'Then 11.18 — merged code first.',
          why: '22162 is Joe\'s direct fix for the GUI sticking on a stored procedure; 21183\'s code is merged, so a pass closes the card. Then 20565 (its whole change is schema step 6366, already on all three release branches) and 15210 (Amazon Transparency, moved into 11.18 on Thursday) — both SchemaChange: upgrade the test database first. Then 22147 (BAW, in progress), 21997 (BAW — Joe answered your question; its pull request now conflicts with releases/1118) and 21009 (Argos). On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: vers('11.18') }], exclude: [21405],
          needs: ['22162|Test|David', '21183|Test|David', '20565|Test|David', '15210|Test|David', '22147|Test|David', '21997|Test|David', '21009|Test|David']
        },
        {
          id: 'p2-ian-1118-t09', who: 'Ian', when: 'first', mins: `${revMins('Ian', vers('11.18'))}m`,
          what: `Your 11.18 review — 19065 (a Service Job number, forty-five minutes). Review, check locally, move the Test task to Ready to Start; complete the pull request only when its Merge task comes back to you after the test.`,
          why: '19065\'s code is on 1118 already (PR 3203) with a live follow-up, PR 3632; its test is Chris W\'s. The rest of your Wednesday 11.18 list moved to 11.20 on Thursday.',
          queueFrom: ['reviews', 'Ian', { ver: vers('11.18') }],
          needs: ['19065|Code Review|Ian', '19065|Test|Chris', '19065|Merge|Ian']
        },
        {
          id: 'p2-ian-21477-t07', who: 'Ian', when: 'then', mins: 'query',
          what: `Answer the query on ${W(21477)} — Basil Knipe: Sales Enquiry not defaulting to the Items tab (11.18, Queued for Sprint).`,
          needs: ['21477|Queries|Ian']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'first', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH} — Service Job AI Summary: Daniel's test failed at 11:14 on Thursday (closed or cancelled jobs show). His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-daniel-1118-t09', who: 'Daniel', when: 'then', mins: '180m',
          what: `Then 11.18 — ${REL} 14731 (still a draft, PR 3521). 20653's re-test follows Rupert's fix.`,
          why: 'Test on B&Q staging as David noted on 25 Sep, and on a pass move its Merge task to Ready to Start for Joe. You passed 17831 and wrote 14731\'s, 18349\'s and 21222\'s pages on Thursday.',
          queueFrom: ['others', 'Daniel Hudson', { ver: vers('11.18') }],
          needs: ['14731|Test|Daniel', '14731|Merge|Joe', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t05', who: 'Duncan', when: 'then', mins: '480m + 7 pages',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} ${SCH} 19744 (still a draft, in progress), then seven pages: 18620, 18895, 20838, 21677, 20272, 19744 and 21580.`,
          why: '19744 carries the SchemaChange tag: its test needs the database upgraded first, and on a pass its Merge task (Joe\'s) goes to Ready to Start. 21580\'s page can wait for Neil\'s review on Monday.',
          queueFrom: ['others', 'Duncan Shaw', { ver: vers('11.18') }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '19744|Merge|Joe', '18895|Documentation|Duncan', '21677|Documentation|Duncan', '21580|Documentation|Duncan']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — confirm the file format with Pacifica on ${BAW} ${W(18435)} (David's test has waited on it since Wednesday 30 Sep), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: vers('11.18') }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t09', who: 'Ben', when: 'then', mins: '60m + 6 pages',
          what: `Then 11.18 — 20096's test (merged), then six pages, 15210's new.`,
          why: '20570 (BAW, 11.19) is back with Neil for review after your failed test on Wednesday; your re-test follows it, from Monday.',
          queueFrom: ['others', 'Ben Barter', { ver: vers('11.18') }],
          needs: ['20096|Test|Ben', '18225|Documentation|Ben', '15210|Documentation|Ben', '20570|Test|Ben']
        },
        {
          id: 'p2-charlie-22147-t09', who: 'Charlie', mins: 'doc',
          what: `Documentation — ${BAW} ${W(22147)}: Tradeplace Batch Refresh (11.18). David is testing it now.`,
          queueFrom: ['others', 'Charlie Reeves', { ver: vers('11.18') }],
          needs: ['22147|Documentation|Charlie', '22147|Test|David']
        },
        {
          id: 'p2-jordan-1118-t08', who: 'Jordan', when: 'then', mins: '300m',
          what: `Then 11.18 — 14913 (Sync Tool PR ${ST(3501)}, still open — its Merge task is Joe's).`,
          queueFrom: ['others', 'Jordan Lane', { ver: vers('11.18') }],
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
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job. Thursday\'s release moves put the Projects follow-ups, 17278, 18939 and the Anywhere Projects chain into 11.20; six of the chain\'s pull requests now conflict with releases/1120.',
      items: [
        {
          id: 'p3-joe-later-t09', who: 'Joe', when: 'then', mins: `${revMins('Joe', vers('11.19', '11.20'))}m`,
          what: `Your reviews — ${BAW} 21619 first (moved to 11.19 on Thursday), then ${BAW} 21791 and 19861.`,
          why: '21619 is a twenty-five-minute review on your list since Monday 5 Oct; David\'s test of it is already Ready behind it. 19861 has been on your list since 30 Sep. Each one\'s merge comes back to you after David\'s test.',
          queueFrom: ['reviews', 'Joe', { ver: vers('11.19', '11.20') }],
          needs: ['21619|Code Review|Joe', '21791|Code Review|Joe', '19861|Code Review|Joe', '21619|Test|David']
        },
        {
          id: 'p3-joe-18785-t08', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)} — Programmatic PDF995 Checks (11.19). Cocoder's draft is PR ${P(3679)}, and the validation change you asked for on Thursday is done; the Coding task is yours and its Code Review has no reviewer yet.`,
          needs: ['18785|Coding|Joe', '18785|Code Review|', '18785|Merge|Joe']
        },
        {
          id: 'p3-ian-later-t09', who: 'Ian', mins: `${revMins('Ian', vers('11.19', '11.20'))}m+`,
          what: `Then 11.19 and 11.20 — ${revCount('Ian', vers('11.19', '11.20'))} reviews, in the standing order.`,
          why: '16194 (SchemaChange) leads 11.19 but its PR 3509 conflicts; 21333 (BAW) follows. In 11.20, 14802 (SchemaChange), then 22001 (BAW) and 14453 — whose 1118 fix (PR 3535) was completed on Thursday before your review (decision 9). The Projects follow-ups (one pull request, 3603), 17278 and 18939 joined 11.20 on Thursday; 1218\'s Coding task is yours as well as its review. Most have no review estimate.',
          queueFrom: ['reviews', 'Ian', { ver: vers('11.19', '11.20') }],
          needs: ['16194|Code Review|Ian', '21333|Code Review|Ian', '22001|Code Review|Ian', '14453|Code Review|Ian', '21518|Code Review|Ian', '1218|Coding|Ian']
        },
        {
          id: 'p3-david-later-t09', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780, 19970 and now 22159 were completed before your tests — test them as normal; a pass closes the card, and a failure needs a new pull request into the release branch. 20009 and 21708 are back from Neil\'s fixes; 22003, 19054, 18990 and 17461 came off Joe\'s reviews. 21619 waits on Joe\'s review and 18296 on its own review and coding. The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: vers('11.19', '11.20') }], exclude: [21820],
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
          id: 'p3-rupert-20050-t09', who: 'Rupert', mins: '2 answers',
          what: `David's two build questions on ${W(20050)} (the self-identifying feature-branch builds): <em>Getting wrong feature build for a card</em> (Wednesday 08:41) and <em>Card bringing back wrong build</em> (Thursday 08:48).`,
          why: 'The wrong build cost Wednesday\'s EWS test, so these sit ahead of your reviews; 20050 is outside the four releases, so nothing else on this page carries it.',
          needs: ['20050|Getting wrong|Rupert', '20050|Card bringing|Rupert']
        },
        {
          id: 'p3-rupert-21986-cr', who: 'Rupert', mins: '60m',
          what: `Review ${W(21986)} ${SCH} — Linked Salesperson on NCompass user (PR ${P(3666)}, Cocoder's draft; 11.20). Its schema step 6365 is on the release branches.`,
          why: 'Its Merge task is yours too; David\'s test is To Do behind your review.',
          needs: ['21986|Code Review|Rupert', '21986|Test|David', '21986|Merge|Rupert']
        },
        {
          id: 'p3-rupert-22138q-t08', who: 'Rupert', mins: 'query',
          what: `The query on your ${W(22138)} — version details in the generated release notes for the test queue (11.20).`,
          needs: ['22138|Queries|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own coding — ${W(20661)} ${SCH} Similar Service Jobs (PR ${P(3442)}, now conflicting) and ${W(20578)} ARNIE (PR ${P(3431)}), both 11.20 since Thursday. Both have their Code Review task unassigned, and both Merge tasks are yours.`,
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
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — most of them since cards moved from 11.19 to 11.20 and their pull requests were re-targeted at releases/1120 (on 5 Oct, and the Anywhere Projects chain on Thursday). Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish. Neil's task-detail chain waits for Monday.`,
      items: [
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
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks — remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling ("Merge and build", "Merge pull request and build") and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: `Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and works Wednesday to Friday.`,
      c: 'Anything his cards\' testers pass on a Monday or Tuesday waits for Wednesday to reach the release branch. Accept the delay, or let another developer complete a Merge task that is Ready while its developer is off?'
    },
    {
      q: 'Neil\'s and Ian\'s Thursday: nothing moved on the board or in git. Were they off?',
      c: 'Neither closed or raised a task, completed a pull request or pushed a commit on Thursday, a day both normally work. If they were away, the working pattern in the steering needs the absence so the day review does not read it as planned work left; if not, their Thursday lists carry over as they are.'
    },
    {
      q: 'Thursday added eight pull requests completed outside test, then merge. Re-state the rule, or name the exceptions?',
      c: 'Joe completed PR 3683 (20062) at 13:57 before Jordan\'s test, which then failed at 14:32; PR 3535 (14453) and PR 3687 (22159, Merge task removed) before their tests; the DevOps-Link PRs 3567 and 3573 (20583) with their test open; and PR 3650 (21984, a build-tooling task) with no Merge task. Rupert completed PR 3368 (20238) after David\'s pass but left Neil\'s Merge task open, and the pipeline PR 3673 (no card). With Tuesday\'s two and Wednesday\'s three, thirteen in three days. If tooling and developer-tested fixes need no tester, saying which keeps the chain honest; otherwise the rule needs saying again.'
    },
    {
      q: '21820 moved to 11.19 on Thursday. Is it still called out?',
      c: 'Cocoder moved it from 11.18 to 11.19 at 13:34 on Thursday, in the same batch that moved the Projects work to 11.20. It has been called out above the order since 5 Oct (the IMPs\' request on Friday 2 Oct). The page keeps it first on David\'s list until this is settled; a later release would put it after all of 11.18 under the standing order.'
    },
    {
      q: '14453 (an 11.20 card) is on releases/1118 without its review or test. Keep it there?',
      c: 'Joe completed PR 3535 (Dalzells — credit limit warning) into releases/1118 at 16:20 on Thursday; Ian\'s review and David\'s test are still open, and its 1119/1120 pull requests (3534, 3536) are still active. It ships with 11.18 unless it is reverted. Keep it and have it reviewed and tested on 1118 now, or revert it and let it go through the chain in 11.20?'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'Wednesday\'s test was refused by Microsoft Graph with 403 Send As denied — a recipient permission granted in the Microsoft 365 admin centre, Joe found. Cocoder\'s Thursday answer covers the NCompass settings (no tenant ID needed) but the mailbox permission is outside NCompass. Exchange Online has blocked EWS since 1 Oct, so customers\' mail sweeps rely on allow-listing until this ships.'
    }
  ],
  footer: `Built at ${BUILT} on Thursday 8 Oct 2026 for Friday 9 Oct, from Azure DevOps and the repository read at 18:33–18:50: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across ${RR.range} and Next release, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks (${readyMerges.length} ready). "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
console.log(`merge tasks open on ${RR.range} / Next release: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · forward merges behind: ${behind.length} · EWS behind ${ewsBehind}`);
console.log(`Thursday: David tests ${davidTests.join(',')} · Joe reviews ${joeReviews.join(',')} · train ${trainAt.join(',')} · PRs ${relPrs.map(p => p.id).join(',')}`);
