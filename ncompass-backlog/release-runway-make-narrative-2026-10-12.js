// Monday 12 Oct 2026, built on Friday evening by the standing 6pm job. Ian is off (Wed-Fri) until
// Wednesday: no items, no chip, and nothing on anyone's list may wait on him. Neil is back. Test, then
// merge (lead's decision, 5 Oct): a pull request is completed only after its test passes, by the
// developer's "Merge after Testing Completed Successfully" task. The standing order of 5 Oct: 11.17,
// then 11.18; merged code first, then schema, then customer, then Service Job, then Priority. EWS
// (21405) and 21820 stay called out - both are 11.19 since Thursday/Friday (decision 8).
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

const PACE = 550;   // David: estimated minutes of tests closed per working day, 28 Sep - 9 Oct (actuals.ps1)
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
// EWS reads as merged since it moved to 11.19: its code PR 3578 still targets releases/1118, so no PR is open into 1119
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
const pair = (from, to) => train.find(s => s.from === from && s.to === to) || { from, to, n: 0, files: [] };
const s1 = pair('1118', '1119'), s2 = pair('1119', '1120');  // the merge-up Monday's hand-written item is about
const schemaOf = b => { const src = git(['show', `origin/releases/${b}:Libraries/NCompassLib/DatabaseMigration/SchemaChanges.vb`]); return Math.max(0, ...[...src.matchAll(/^\s*Case (\d+)/gm)].map(m => +m[1])); };
const sch = Object.fromEntries(RR.digits.map(d => [d, schemaOf(d)]));
const fileList = fs => fs.map(f => `<span class='id'>${f.split('/').pop()}</span>`).join(', ');
const confText = n => n ? `${n} conflict${n === 1 ? '' : 's'}` : 'no conflicts';
// any other forward merge that is behind is an item for the developer who does the merge-ups: "N is in N+1" must hold
// before a pull request is completed into a later release than the schema branch, and a Next-release card's code reaches
// the later releases only through these merges. The 1118->1119->1120 steps are the hand-written item above (p0-joe-train-t12).
const trainItems = behind.filter(s => !(s === s1 || s === s2)).map(s => ({
  id: `p0-joe-train-${s.from}-${s.to}`, who: 'Joe', when: 'first', whenCls: 'soft', mins: 'merge-up',
  what: `Forward merge behind: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
  why: `Every release branch must contain the one before it before a pull request is completed into a later release than the schema branch (${RR.schemaBranch}): a Next-release card's code lands on ${RR.schemaBranch} and reaches ${s.to} only through this merge. Keep every schema step and setting number as the older branch has it.`
}));
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1118']);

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

const N = {
  titleDate: '',
  planDate: '2026-10-12',
  mastDate: `Mon 12 Oct · built Fri 9 Oct ${BUILT} · Ian is off until Wednesday · test, then merge`,
  thesis: `<strong>Monday runs through Joe.</strong> The release branches are apart again — 1118 is ${s1.n} commits ahead of 1119 with ${confText(s1.files.length)} (${s1.files.map(f => f.split('/').pop()).join(', ') || 'none'}), and 1118 reads schema step ${sch[1118]} against ${sch[1119]} — so the merge-up comes first. Then the two called-out cards, both 11.19 since Thursday and Friday: <strong>21820</strong> is back with Joe after David's send-back on Friday, and <strong>EWS</strong> still has no build to test — its PR 3578 conflicts with releases/1118, ${ewsBehind} commits behind, and still targets 1118 although you moved the card to 11.19 on Friday. 15210's test waits on two questions to Joe, and five of his reviews have sat two to five working days. Friday added two more merges before testing (21740, 21473) and a test closed by its developer before the fix was committed (22162) — decision 7. Neil is back with ${D.reviews.Neil.length} reviews; Ian is off until Wednesday with ${D.reviews.Ian.length} reviews and ${mergeHolders.Ian || 0} Merge tasks.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over his last ten working days he closed about ${PACE} estimated minutes of tests a day; Thursday and Friday came to 300 each. ${mergeTasks.length} Merge tasks are open across the four releases; none is ready to complete.`,
  notes: {
    Neil: `Welcome back. Your ${D.reviews.Neil.length} reviews, in the standing order (all 11.19 and 11.20 now — Joe reviewed 21580 for you on Friday). Two gate a tester's re-test: 20062 (Jordan's failed test, Cocoder's fix in PR 3688) and 20570 (Ben's failed test). 21167's pull request now conflicts. Review, check locally, move the Test task to Ready to Start, and leave the merge: it comes back as a Merge task after the test. 20238's Merge task was closed for you on Friday.`,
    Joe: `The merge-up first — ${s1.n} commits from 1118 into 1119 with ${confText(s1.files.length)}, then into 1120. Then 21820: David's send-back from Friday (the Field Call Import line in the email confirmation) — he re-tests when you are done. Then EWS's PR 3578: re-target it at releases/1119 now the card is 11.19, and clear its conflicts so David has a build. Then 15210's two questions (David's test waits on them), then 21619 (BAW — five working days on your list), 21791, 19861 and 18785's coding. Complete a pull request only from its Merge task after the tester's pass, and leave the Test task to the tester.`,
    David: '21820 first, when Joe has fixed your send-back. EWS when its PR 3578 has a build (Joe is on it); Cocoder\'s set-up steps are on the card. Then 11.18: 21740 and 21473 (both completed on Friday before your test — test them as normal), 21183, 22147 (in progress) and 21009. 15210 waits on Joe\'s answers to your two questions. Then 11.19 and 11.20, merged first. Please put the actual minutes in your closing comments.',
    Rupert: 'Close 21168 (11.17, no tasks left). Then 20653\'s fix (Daniel\'s failed test), your three reviews — 22110 (WAS picking bins and trays, ten hours, SchemaChange), 21986 (its pull request now conflicts) and 22138 — David\'s build questions on 20050, your codings and the guides. Decisions 7 to 10 are open.',
    Jordan: `11.17 first: 14698 (in progress), 15446 and 21265 — ${Math.round(testMins('Jordan Lane', vers('11.17')) / 60)} hours. Then 14913 in 11.18. 20062's re-test (11.19) follows Neil's review of Cocoder's fix.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and four more pages. Then 11.18: 14731 Reliant (on a pass, move its Merge task to Ready to Start for Joe); 20653\'s re-test follows Rupert\'s fix.',
    Duncan: '11.17 first: 18568\'s test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress) and seven pages. 21472\'s question for David has waited since Wednesday 30 Sep.',
    Chris: '11.17: 18066 (Reliant, Sync Tool — its merge is Ian\'s, from Wednesday) and 21369 (Sync Tool — its merge is Joe\'s), then 20260\'s documentation. 19065\'s test (11.18) follows Ian\'s review on Wednesday.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format (in progress) — David\'s test of 18435 waits on it — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 21580\'s test — Reliant and SchemaChange, moved to you on Friday; upgrade the test database first — and six pages. 20570\'s re-test follows Neil\'s review.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).',
    Charlie: 'One documentation task, 22147 (BAW, 11.18): Tradeplace Batch Refresh — David is testing it.'
  },
  tiles: [
    { who: 'Joe', label: 'Joe', n: `4 + ${D.reviews.Joe.length}`, what: `the merge-up (${confText(s1.files.length)}), 21820's send-back, EWS's PR and 15210's questions — each gates someone · then ${D.reviews.Joe.length} reviews, 21619 five days on his list`, bind: true },
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · 21820 and EWS wait on Joe; 21740 and 21473 were merged before his test`, bind: true },
    { who: 'Neil', label: 'Neil', n: String(D.reviews.Neil.length), what: `reviews, about ${Math.round(revMins('Neil', vers('11.18', '11.19', '11.20')) / 60)} hours where estimated · 20062 and 20570 gate Jordan's and Ben's re-tests`, bind: true },
    { who: 'Rupert', label: 'Ian', n: 'off', what: `back Wednesday · ${D.reviews.Ian.length} reviews and ${mergeHolders.Ian || 0} Merge tasks wait · 14453's 1118 fix still needs his review (decision 9)` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks on these releases · none ready to complete · Ian holds ${mergeHolders.Ian || 0}, Neil ${mergeHolders.Neil || 0}, Joe ${mergeHolders.Joe || 0}` },
    { who: 'Rupert', label: 'Blockers', n: '6', what: 'a tester waits on: Joe 21820\'s fix, EWS\'s build and 15210\'s questions · Duncan 21472 · Rupert 20653\'s fix · 18998\'s review has no reviewer' }
  ],
  steering: [
    '<b>Test, then merge (since 5 Oct)</b> — a pull request is completed only after testing passes, by the developer\'s <em>Merge after Testing Completed Successfully</em> task: born To Do, moved to Ready to Start by the tester on a pass, then the developer completes the pull request. Reviewers move the Test task to Ready to Start and do not merge; a card\'s Test task is its tester\'s.',
    `<b>Standing order (every list)</b> — ${RR.versions.join(' → ')}; a <em>Next release</em> card (Coding Version <em>Next Release After Tested OK</em>, coded against ${RR.schemaBranch} with its release chosen when its Merge task is completed) ranks with ${RR.schemaVersion}; within a release, cards whose code is merged first; then cards with a schema change (the SchemaChange tag); then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first. A release-train blocker outranks everything, so the merge-up leads Joe's day.`,
    '<b>Applied, flagged</b> — two cards stay above the order though both are now 11.19: 21820 (moved by Cocoder on Thursday) and EWS (moved by you on Friday at 16:38) — decision 8. EWS\'s pull request still targets releases/1118, so the export reads the card as merged; it is not, and the page keeps it out of the merged rows.',
    '<b>Applied</b> — working pattern: Ian is off on Monday and Tuesday (Wed–Fri), so he has no list and nothing here waits on him — his reviews (19065, 21477, 19014, 14453 and the rest) and merges wait for Wednesday. Neil 08:00–16:30; David and Joe 09:00–17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day. A SchemaChange test says so on its row: the test database needs upgrading before it can start.`,
    `<b>Expired</b> — Friday's page (built Thursday 18:45). Friday itself: David closed ${davidTests.length} tests (${andList(davidTests)}), sent 21820 back to Joe, put two questions on 15210 and worked through 22147 with Cocoder; Joe reviewed ${joeReviews.length} (${andList(joeReviews)}) — 21580 for Neil — and completed ${relPrs.length} pull requests; Rupert answered the 21477 and 19014 queries (Cocoder coded both) and moved 21405, 21477, 19014, 20096 and 18296 to later releases. No release-branch merge-up.`,
    `<b>New flags</b> — merges outside test, then merge on Friday: PR 3693 (21740) and PR 3692 (21473), both before David's test with their Merge tasks removed; and 22162's Test task closed by its developer at 13:27, a minute after he removed David's defect, with the schema fix committed to releases/1118 at 15:41 (decision 7). The merge-up conflicts in ${fileList(s1.files) || 'nothing'}. ${conflicts} pull requests conflict, 21167's and 21986's new since Thursday. New BAW cards with no tasks yet: 22219 (11.18), 22220 and 22249 (11.19).`,
    '<b>Carried</b> — 18998\'s review has no reviewer (decision 1); 21582\'s Part 2 has no card (decision 2); Neil\'s and Ian\'s quiet Thursday and Friday (decision 6).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'The merge-up, then the called-out cards: 21820 and EWS',
      sub: 'A release-train blocker outranks everything; the called-out cards follow, and both wait on Joe before David can test them.',
      items: [
        {
          id: 'p0-joe-train-t12', who: 'Joe', when: 'first', mins: '~45m',
          what: `Merge <span class='id'>releases/1118</span> → 1119 (${s1.n} commits, <strong>${confText(s1.files.length)}</strong>), then 1119 → 1120 (${s2.n} more, ${confText(s2.files.length)}).`,
          why: `1118 took Friday's merges of 21997, 21740 and 21473, Cocoder's schema reservations up to step ${sch[1118]} (21580's 6386; 22110's 6382–6385, setting 2289 and function code 5352; 21477's setting 2290) and your 22162 schema fix; 1119 and 1120 read ${sch[1119]}. Conflict: ${fileList(s1.files.concat(s2.files)) || 'none'} — 21740 and 21473 both changed field-call completion on 1118. Keep every step and setting number as 1118 has it.`
        },
        ...trainItems,
        {
          id: 'p0-joe-21820-fix-t12', who: 'Joe', when: 'then', mins: 'fix',
          what: `<strong>Called out:</strong> fix David's send-back on ${REL} ${W(21820)} — Field Call Import: the import line in the email confirmation, within the results of each row (raised Friday 10:52).`,
          why: 'His re-test waits on it, so it goes before your reviews. Its pull request, PR 3630, was re-targeted at releases/1119 with the card.',
          needs: ['21820|ProcessSpreadsheet|Joe', '21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~1h',
          what: `${W(21405)} ${SCH} EWS's pull request ${P(3578)}: re-target it at releases/1119 — the card moved to 11.19 on Friday — and merge that branch into it to clear the conflicts (five shared files; ${ewsBehind} commits behind 1118).`,
          why: 'David cannot test EWS without a build of this pull request, and it has carried a reminder since Wednesday. The five files are the shared ID pools: keep every step and setting number as the release branch has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'when Joe\'s fix is in', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)} — Field Call Import — once Joe has fixed your Friday send-back; on a pass, move its Merge task to Ready to Start.`,
          needs: ['21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-david-ews-t09', who: 'David', when: 'when the build exists', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH} — EWS → Graph, on the PR ${P(3578)} build only. Cocoder's answer on the card (Thursday 14:46) lists every setting from scratch; no tenant ID is needed.`,
          why: 'On the right build, Configuration lists the "M365 Salesperson" settings and the Exchange Online menu opens a connection-test dialog. The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox — decision 10.',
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
          what: `Close ${W(21168)} — the 11.17 schema update error on SQL versions before 2016. Tested and merged (PR ${P(3682)}) on Thursday; it has no open tasks.`,
          needs: ['!21168']
        },
        {
          id: 'p1-jordan-1117-t08', who: 'Jordan', when: 'first', mins: `${testMins('Jordan Lane', vers('11.17'))}m`,
          what: 'Your three 11.17 tests — in the standing order.',
          why: '14698 is in progress — its code is in 1117 (PR 3229) and PR 3500 is a live follow-up; its Merge task is Joe\'s. 15446 has no pull request: check what to test on before starting. 21265, the Magento root-change re-alignment, has its Merge task on Ian (back Wednesday). On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: vers('11.17') }],
          needs: ['14698|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t08', who: 'Chris', when: 'first', mins: `${testMins('Chris Weeks', vers('11.17'))}m + 1 page`,
          what: `Your 11.17 work — ${REL} 18066 (Sync Tool PR ${ST(3428)}) and 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation.`,
          why: 'Both are Sync Tool cards: test on the Sync Tool builds. On a pass, move the card\'s Merge task to Ready to Start — 18066\'s is Ian\'s (from Wednesday), 21369\'s is Joe\'s. 19065\'s test (11.18) is yours once Ian has reviewed it.',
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
      sub: `Merged code first: David's 21740, 21473 and 21183 (the first two completed on Friday before his test); Daniel's 20653 (its fix is Rupert's first); Duncan's 18620. Then the work in flight: 22147, 21009 and 15210 for David, 21580 for Ben, 14731 for Daniel. No 11.18 reviews are left for Neil or Joe; Ian's 19065 waits for Wednesday.`,
      items: [
        {
          id: 'p2-joe-15210q-t12', who: 'Joe', when: 'then', mins: '2 answers',
          what: `Answer David's two questions on ${SCH} ${W(15210)} — Amazon Transparency: should Get_CalendarEventsForNCM carry the serial requirement, and is the serial-number requirement blocking WAS order collection? (Friday 16:29 and 16:45.)`,
          why: 'His test went back to To Do behind them, so they come before your reviews.',
          needs: ['15210|Add Serial|Joe', '15210|Check if|Joe', '15210|Test|David', '15210|Merge|Joe']
        },
        {
          id: 'p2-david-1118-t12', who: 'David', when: 'then', mins: '',
          what: 'Then 11.18 — merged code first.',
          why: '21740 (BAW, completed field call engineer) and 21473 (Atlantic, Amazon tracking) were completed on Friday before your test — test them as normal; a pass closes the card, and a failure needs a new pull request into the release branch. 21183\'s code is merged too. Then 22147 (BAW, in progress) and 21009 (Argos). 15210 waits on Joe\'s answers. On each pass of a card with a Merge task, move it to Ready to Start.',
          queueFrom: ['david', null, { ver: vers('11.18') }],
          needs: ['21740|Test|David', '21473|Test|David', '21183|Test|David', '22147|Test|David', '21009|Test|David']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'first', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH} — Service Job AI Summary: Daniel's test failed on Thursday (closed or cancelled jobs show). His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-ben-1118-t12', who: 'Ben', when: 'then', mins: '240m + 6 pages',
          what: `Then 11.18 — ${REL} ${SCH} ${W(21580)}'s test (Purchase External Carrier Shipping via the Amazon API; moved to you on Friday — upgrade the test database first), then six pages, 15210's included.`,
          why: 'Joe reviewed 21580 on Friday and Cocoder made the two changes he asked for; on a pass, move its Merge task to Ready to Start for Neil. 20570\'s re-test (11.19) follows Neil\'s review.',
          queueFrom: ['others', 'Ben Barter', { ver: vers('11.18') }],
          needs: ['21580|Test|Ben', '21580|Merge|Neil', '18225|Documentation|Ben', '15210|Documentation|Ben', '20570|Test|Ben']
        },
        {
          id: 'p2-daniel-1118-t09', who: 'Daniel', when: 'then', mins: '180m',
          what: `Then 11.18 — ${REL} 14731 (still a draft, PR 3521). 20653's re-test follows Rupert's fix.`,
          why: 'Test on B&Q staging as David noted on 25 Sep, and on a pass move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: vers('11.18') }],
          needs: ['14731|Test|Daniel', '14731|Merge|Joe', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t05', who: 'Duncan', when: 'then', mins: '480m + 7 pages',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} ${SCH} 19744 (still a draft, in progress), then seven pages: 18620, 18895, 20838, 21677, 20272, 19744 and 21580.`,
          why: '19744 carries the SchemaChange tag: its test needs the database upgraded first, and on a pass its Merge task (Joe\'s) goes to Ready to Start. 21580\'s page can follow Ben\'s test.',
          queueFrom: ['others', 'Duncan Shaw', { ver: vers('11.18') }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '19744|Merge|Joe', '18895|Documentation|Duncan', '21677|Documentation|Duncan', '21580|Documentation|Duncan']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — the file format with Pacifica on ${BAW} ${W(18435)} (in progress; David's test waits on it), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: vers('11.18') }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-charlie-22147-t09', who: 'Charlie', mins: 'doc',
          what: `Documentation — ${BAW} ${W(22147)}: Tradeplace Batch Refresh (11.18). David is testing it.`,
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
        ...mergeItem('Neil', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.19 and 11.20 — after that',
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job. Thursday\'s and Friday\'s release moves put most of the open review work here.',
      items: [
        {
          id: 'p3-neil-later-t12', who: 'Neil', when: 'first', mins: `${revMins('Neil', vers('11.19', '11.20'))}m+`,
          what: 'Your 11.19 and 11.20 reviews — in the standing order. Review, check locally, move the Test task to Ready to Start; the merge comes back as a Merge task.',
          why: '21167 (BAW, SchemaChange) leads — its pull request now conflicts. 20062 is Cocoder\'s fix for Jordan\'s failed test (PR 3688) and 20570 Cocoder\'s fix for Ben\'s, so those two gate a re-test. 22205 (11.20) is the fix for sixteen NCompassLib unit tests failing on releases/1120. The Anywhere Projects chain stays bottom-up: 3336 first, then 3341 → 3342 → 3343 → 3344.',
          queueFrom: ['reviews', 'Neil', { ver: vers('11.19', '11.20') }],
          needs: ['21167|Code Review|Neil', '21742|Code Review|Neil', '20062|Code Review|Neil', '20570|Code Review|Neil', '22205|Code Review|Neil', '20062|Test|Jordan']
        },
        {
          id: 'p3-joe-later-t12', who: 'Joe', when: 'then', mins: `${revMins('Joe', vers('11.19', '11.20'))}m`,
          what: `Your reviews — ${BAW} 21619 first (twenty-five minutes), then ${BAW} 21791 and 19861.`,
          why: '21619 has been on your list for five working days, and David\'s test of it is already Ready behind it; 19861 since 30 Sep. Each one\'s merge comes back to you after David\'s test.',
          queueFrom: ['reviews', 'Joe', { ver: vers('11.19', '11.20') }],
          needs: ['21619|Code Review|Joe', '21791|Code Review|Joe', '19861|Code Review|Joe', '21619|Test|David']
        },
        {
          id: 'p3-joe-18785-t08', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)} — Programmatic PDF995 Checks (11.19). Cocoder's draft is PR ${P(3679)}, with the validation change you asked for; the Coding task is yours and its Code Review has no reviewer yet.`,
          needs: ['18785|Coding|Joe', '18785|Code Review|', '18785|Merge|Joe']
        },
        {
          id: 'p3-david-later-t12', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780, 19970 and 22159 were completed before your tests — test them as normal; a pass closes the card. 20009 and 21708 are back from Neil\'s fixes; 22003, 19054, 18990 and 17461 came off Joe\'s reviews. 21619 waits on Joe\'s review. EWS and 21820 are above, not here. The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: vers('11.19', '11.20') }], exclude: [21820, 21405],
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
          id: 'p3-rupert-reviews-t12', who: 'Rupert', mins: `${revMins('Rupert', vers('11.19', '11.20'))}m`,
          what: `Your three reviews — ${SCH} 22110 (WAS picking bins and trays, Cocoder's PR ${P(3691)}, ten hours), ${SCH} 21986 (PR ${P(3666)}, now in conflict) and 22138.`,
          why: '22110 reserved schema steps 6382–6385 on releases/1118 on Friday. Each one\'s merge comes back to you after its test.',
          queueFrom: ['reviews', 'Rupert', { ver: vers('11.19', '11.20') }],
          needs: ['22110|Code Review|Rupert', '21986|Code Review|Rupert', '22138|Code Review|Rupert']
        },
        {
          id: 'p3-rupert-20050-t09', who: 'Rupert', mins: '2 answers',
          what: `David's two build questions on ${W(20050)} (the self-identifying feature-branch builds): <em>Getting wrong feature build for a card</em> (Wednesday 7 Oct) and <em>Card bringing back wrong build</em> (Thursday).`,
          why: 'A wrong build cost a day of EWS testing; 20050 is outside the four releases, so nothing else on this page carries it.',
          needs: ['20050|Getting wrong|Rupert', '20050|Card bringing|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own coding — ${W(20661)} ${SCH} Similar Service Jobs (PR ${P(3442)}, in conflict) and ${W(20578)} ARNIE (PR ${P(3431)}), both 11.20. Both have their Code Review task unassigned, and both Merge tasks are yours.`,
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
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — most of them since cards moved to later releases and their pull requests were re-targeted. Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish.`,
      items: [
        {
          id: 'p5-stack', who: 'Neil', mins: '−5 · with the reviews',
          what: 'The task-detail chain — the same five PRs as your review list. Review bottom-up; each merges through its Merge task once David has tested it. The chain moved to 11.20 on Thursday 8 Oct and its base now conflicts.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3336)} <span class='c'>#${W(20104)}</span> Task detail page — base <em>CONFLICTS</em>`,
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
            `${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1119, 1120, 1121) <em>no card · the 1118 one merged on 8 Oct</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps`,
            `${P(3572)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency <em>3567 and 3573 merged on 8 Oct</em>`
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
      c: `${stateList}, none with a task — 22219 (BAW, filter for cancelled field calls) arrived on Friday. Under the standing order they rank last within 11.18, but while they stay the release cannot close; moving the ones it does not need leaves the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks — remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling ("Merge and build", "Merge pull request and build") and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: `Ian holds ${mergeHolders.Ian || 0} of the ${mergeTasks.length} open Merge tasks and is off until Wednesday.`,
      c: 'Anything his cards\' testers pass on Monday or Tuesday waits for Wednesday to reach the release branch. Accept the delay, or let another developer complete a Merge task that is Ready while its developer is off?'
    },
    {
      q: 'Neil left no trace on Thursday, and Ian none on Thursday or Friday. Were they away?',
      c: 'Neither closed or raised a task, completed a pull request or pushed a commit on those days, which both normally work. If they were away, recording the absence in the steering lets the day review stop reading it as planned work left; if not, their lists carry over as they are.'
    },
    {
      q: 'Merges outside test, then merge keep coming — fifteen pull requests in four days. Re-state the rule, or name the exceptions?',
      c: 'Friday added PR 3693 (21740) and PR 3692 (21473), both completed by Joe before David\'s test with their Merge tasks removed; and 22162, a direct fix with no pull request, whose Test task Joe closed at 13:27 — a minute after removing David\'s defect (the stored procedure returned more than one value) — before committing the schema fix to releases/1118 at 15:41. Thursday had eight, Wednesday three and Tuesday two. If tooling and developer-tested fixes need no tester, saying which keeps the chain honest; otherwise the rule needs saying again.'
    },
    {
      q: 'EWS and 21820 are both 11.19 now. Are they still called out above the order?',
      c: 'Cocoder moved 21820 to 11.19 on Thursday at 13:34; you moved EWS (21405) to 11.19 on Friday at 16:38. Both have sat above the standing order since 5 Oct. Under the order alone, 11.19 work comes after all of 11.18 — David\'s seven 11.18 tests and Joe\'s 15210 questions would go first. The page keeps both called out until this is settled.'
    },
    {
      q: '14453 (an 11.20 card) is on releases/1118 without its review or test. Keep it there?',
      c: 'Joe completed PR 3535 (Dalzells — credit limit warning) into releases/1118 on Thursday at 16:20; Ian\'s review (back Wednesday) and David\'s test are still open, and its 1119/1120 pull requests (3534, 3536) are still active. It ships with 11.18 unless it is reverted. Keep it and have it reviewed and tested on 1118, or revert it and let it go through the chain in 11.20?'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'The test on Wednesday 7 Oct was refused by Microsoft Graph with 403 Send As denied — a recipient permission granted in the Microsoft 365 admin centre, Joe found. Cocoder\'s Thursday answer covers the NCompass settings (no tenant ID needed) but the mailbox permission is outside NCompass. Exchange Online has blocked EWS since 1 Oct, so customers\' mail sweeps rely on allow-listing until this ships.'
    }
  ],
  footer: `Built at ${BUILT} on Friday 9 Oct 2026 for Monday 12 Oct, from Azure DevOps and the repository read at 18:33–18:55: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks (${readyMerges.length} ready). "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
console.log(`merge tasks open on 11.17-11.20: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · forward merges behind: ${behind.length} · EWS behind ${ewsBehind}`);
console.log(`Friday: David tests ${davidTests.join(',')} · Joe reviews ${joeReviews.join(',')} · PRs ${relPrs.map(p => p.id).join(',')}`);
