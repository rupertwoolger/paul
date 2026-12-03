// Monday 19 Oct 2026 - MIDDAY REFRESH, built Monday at ~12:15 at Rupert's request. Plans the rest of Monday (the day in
// progress): all four dedicated people are in - Neil 08:00-16:30, Ian 07:00-15:30 (an extra day, people.scheduleExceptions;
// also Tue 20), David and Joe 09:00-17:30. Data read 12:02-12:12 on Monday.
// This morning, as the board shows it: Ian closed nine Merge tasks 06:51-07:48 and completed PRs 3724/3725 (1118), 3668 (1120),
// 3285/3304/3697/3732 (1119), then eight reviews. Joe completed 5954's PR 3330 into 1120 at 09:15, did the merge-ups at
// 09:31-09:39 and 11:53-11:55, reviewed 21811, 20572 and 22214, and completed 21781's PR 3734 into 1118 at 11:45 after
// David's pass. Neil completed 20035's PR 3680 into 1119 at 10:46 through its Merge task and reviewed 21742. David passed the
// Test Queue 1.18 check, 21749, 16934, 17278, 16228 and 21781. PR 3695 (Test Queue 1.19, card 20050) was completed into
// master. Cocoder: the last six Agreement Wizard tasks (20224-20230) and a review round on
// feature/18296_merge_stage_2026_10_01 (head d74b55859c); 22487's fix (PR 3744, 1120); 17461's step 6469 on 1119 at 12:05.
// 16194's Merge task was closed at 06:56 and the card at 11:09 while PR 3509 is still active (decision 2).
// Day review: the Friday 18:47 page, --until 12:15 (a partial day; the evening run reviews the full day). Every claim carries `needs`.
const fs = require('fs');
const { execFileSync } = require('child_process');
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const W = n => `<span class='id wi'>${n}</span>`;
const P = n => `<span class='id pr'>${n}</span>`;
const ST = n => `<span class='id pr st'>${n}</span>`;      // Sync Tool repo PR
const REL = "<span class='tag tag-reliant'>Reliant</span>";
const BAW = "<span class='tag tag-baw'>BAW</span>";
const SMI = "<span class='tag tag-smiths'>Smiths</span>";
const ALL = "<span class='tag tag-allens'>Allens</span>";
const SCH = "<span class='tag tag-schema'>SchemaChange</span>";
const NONE = ['david', null, { card: -1 }];                  // an empty source: hand-written rows only
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');
const PH = RR.placeholder;

const PACE = 520;   // David: estimated minutes of tests closed per working day, 5 - 16 Oct (actuals.ps1: 5,215 over ten days)
const BUILT = process.argv[2] || '12:15';   // Monday midday, read 12:02-12:12
const D = readJson('plan-data.json');
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const PREV = readJson('prev/cards-by-version.json').items;
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const onVer = v => openCards.filter(c => [].concat(v).includes(c.fields['Custom.CodingVersion']));
const v17 = onVer('11.17'), v18 = onVer('11.18'), v19 = onVer('11.19'), v20 = onVer('11.20'), vNext = onVer(PH);
const notStarted = v18.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
const byState = {};
for (const c of notStarted) byState[c.fields['System.State']] = (byState[c.fields['System.State']] || 0) + 1;
const stateList = Object.entries(byState).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s === 'Queries' ? 'in Queries' : s}`).join(', ') || 'none';
const conflicts = D.prs.filter(p => p.merge === 'conflicts').length;
const sum = (l, k) => l.reduce((s, r) => s + (+r[k] || 0), 0);
const isPH = r => r.ver === PH;
const ready = D.davidTests.filter(t => !t.blocked);
const readyMins = sum(ready, 'mins');
const relMins = sum(ready.filter(t => !isPH(t)), 'mins');
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60);
const rev = w => D.reviews[w] || [];
const revMins = (w, f = () => true) => sum(rev(w).filter(f), 'cr');
const conf = r => r.pr && r.pr.merge === 'conflicts';
const ianRev = rev('Ian'), ianConfList = ianRev.filter(conf).map(r => r.card);
const ianEst = ianRev.filter(r => r.cr != null), ianUnest = ianRev.filter(r => r.cr == null && !conf(r));
const ianMerges = (D.merges.Ian || []).length;
const neilRevList = rev('Neil'), neilRev = neilRevList.length, neilConf = neilRevList.filter(conf).length;
const joeRev = rev('Joe');

const prevVer = new Map(PREV.map(c => [c.id, c.fields['Custom.CodingVersion']]));
const chosen = openCards.filter(c => prevVer.get(c.id) === PH && /^\d+\.\d+$/.test(c.fields['Custom.CodingVersion'] || ''));
if (chosen.length) console.log('release chosen since 14:30: ' + chosen.map(c => c.id + '->' + c.fields['Custom.CodingVersion']).join(', '));
const phIds = new Set(vNext.map(c => String(c.id)));
const phPrs = D.prs.filter(p => String(p.wi || '').split(',').some(w => phIds.has(w)));
const phPrsOld = phPrs.filter(p => /^releases\/11(19|20|21)$/.test(p.tgt)).length;
const phTo1118 = phPrs.filter(p => p.tgt === 'releases/1118').length, phLater = phPrs.filter(p => /^releases\/112[01]$/.test(p.tgt)).length, phOn1119 = phPrs.filter(p => p.tgt === 'releases/1119').length;

// the merge chain as the board shows it now
const relIds = new Set(openCards.map(c => c.id));
const mergeTasks = TASKS.filter(t => MERGE_RE.test(t.fields['System.Title']) && relIds.has(t.fields['System.Parent']));
const mergeBy = s => mergeTasks.filter(t => t.fields['System.State'] === s).length;
const who1 = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName.split(' ')[0] : 'nobody';
const mergeHolders = {}; for (const t of mergeTasks) mergeHolders[who1(t)] = (mergeHolders[who1(t)] || 0) + 1;
const holderList = Object.entries(mergeHolders).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ');
const readyMerges = Object.values(D.merges || {}).flat();

// the release train, measured now (rev-list + merge-tree, nothing checked out; fetched at 18:38)
const GIT = process.env.LOCALAPPDATA + '\\Programs\\Git\\cmd\\git.exe', REPO = 'C:\\Work\\nc-agent';
const git = a => { try { return execFileSync(GIT, ['-C', REPO, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim(); } catch (e) { return (e.stdout || '').trim(); } };
const step = (from, to) => {
  const n = +git(['rev-list', '--count', `origin/releases/${to}..origin/releases/${from}`]);
  const mt = git(['merge-tree', '--write-tree', '--name-only', `origin/releases/${to}`, `origin/releases/${from}`]);
  const files = mt.split('\n').slice(1).map(s => s.trim()).filter(s => s && !/^(Auto-merging|CONFLICT)/.test(s));
  return { n, files };
};
const train = RR.digits.slice(1).map((to, i) => Object.assign({ from: RR.digits[i], to }, step(RR.digits[i], to)));
const behind = train.filter(s => s.n);
const verOf = {}; for (const c of openCards) { const v = c.fields['Custom.CodingVersion']; verOf[v] = (verOf[v] || 0) + 1; }
const fileList = fs => fs.map(f => `<span class='id'>${f.split('/').pop()}</span>`).join(', ');
const confText = n => n ? `${n} conflict${n === 1 ? '' : 's'}` : 'no conflicts';
const lngVer = b => { const m = /lngDatabaseSchemaVersion As Short = (\d+)/.exec(git(['show', `origin/releases/${b}:Libraries/NCompassLib/modGlobal.vb`])); return m ? +m[1] : 0; };
const sch = Object.fromEntries(RR.digits.map(d => [d, lngVer(d)]));
const tr = to => train.find(s => s.to === to) || { n: 0, files: [] };
// a step into a release that carries cards is a train item first on Joe's list; one into a release with no cards yet is not urgent
const trainWhy = s => {
  if (s.from === '1118' && s.to === '1119') return `1118 has moved since your 11:53 merge-up. 1119 must hold it before anything more is completed into 1119.`;
  if (s.from === '1119' && s.to === '1120') return `1120 is missing schema step ${sch[1120]}${sch[1119] - 1 > sch[1120] ? '–' + (sch[1119] - 1) : ''}: lngDatabaseSchemaVersion reads ${sch[1120]} on 1120 against ${sch[1119]} on 1119. Cocoder reserved step 6469 for 17461 (Assignment.ReturnAsSH, the stock type chosen for a refund line) on 1119 at 12:05, eleven minutes after your 11:54 merge-up. 17461 is Next release and its feature code is still being written, so the step ships before the behaviour does. `;
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t19m`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${trainWhy(s)}Keep every schema step and setting number as the older branch has it.`
      : `No card carries ${dv} yet, so nothing waits on this; only the pipeline pull request ${P(3676)} and the ancient ${P(2925)} target it.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);

// Monday: all four dedicated people are in
const people = [
  { key: 'Joe', label: 'Joe' }, { key: 'Neil', label: 'Neil' }, { key: 'Ian', label: 'Ian' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Pinder', label: 'David P', small: true }
];

const rnCards = (D.rnOnly || []).map(r => r.card);
const ianMergeCards = (D.merges.Ian || []).map(x => x.card);
const nextMergeCards = (D.merges.Ian || []).filter(x => x.ver === PH).map(x => x.card);

const N = {
  titleDate: '',
  planDate: '2026-10-19',
  mastDate: `Mon 19 Oct · midday refresh: the rest of today · all four are in: Neil until 16:30, Ian until 15:30 (an extra day; also Tue 20), David and Joe until 17:30`,
  thesis: `<strong>Midday refresh: the merges moved this morning, and David's two called-out tests did not.</strong> Twelve cards were delivered by noon. Ian closed nine Merge tasks before 08:00, Neil completed 20035, and Joe completed 5954 and 21781. Reliant 21820 and EWS have been ready for David since Friday morning and are still his items 1 and 2: he passed six shorter tests instead. Joe has one more merge-up, 1119 → 1120, for 17461's step 6469, reserved at 12:05. Neil starts the afternoon on 22487's fix (11.20, PR 3744). Ian has ${ianMerges} ready merges, all Next release, and 16934's would also complete 16933's untested code (decision 3). <strong>16194 was closed with its pull request still open</strong> (decision 2).`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. The schema branch is releases/1119, so new schema steps are reserved there. David has about ${hours(relMins)} hours of release-numbered tests he can start: 21820 and EWS first (called out), then 21183, 15210, 21811 and 21009 in 11.18, then 11.19 and 11.20. That is about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, and ${readyMerges.length} are ready to complete: ${ianMergeCards.join(', ')} (all Ian's, all Next release). This morning 22411, 22488 and 21781 went into 1118; 7868, 17445, 19014, 22524 and 20035 into 1119; and 1242 and 5954 into 1120. 1280's Merge task was closed, its code already in 1119 since Friday. This page replaces Friday's 18:47 page, which was reviewed up to 12:15. The evening run reviews the whole day.`,
  notes: {
    Joe: `First, one more merge-up: 1119 → 1120 (${tr('1120').n} commit, no conflicts). It carries 17461's step 6469, which Cocoder reserved on 1119 at 12:05. Then your reviews: 22452, HR Analytics (SchemaChange, moved to you this morning), then 19861 (in conflict) and 14641. 22383 and 22634 are back with Cocoder for more coding, so their reviews are To Do and off your list for now. Then 18785's coding and your queries (7370, 22444). Thank you for this morning: you completed 5954 and 21781 through their Merge tasks, did both rounds of merge-ups, and reviewed 21811, 20572 and 22214.`,
    Neil: `First, review 22487's fix (11.20, tier 0): PR 3744 into releases/1120. Queries 22599 was closed at 11:20, and Cocoder coded the change at 11:38. David's re-test follows your review, and then the Merge task comes back to you. Then your Next-release reviews: BAW 19304 and 21057, then 22110 (in progress). The Anywhere Projects chain stays bottom-up. Thank you for completing 20035 through its Merge task at 10:46, reviewing 21742 and answering the query on 22471. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    Ian: `In until 15:30 today and tomorrow. Four merges are ready, all Next release: 21749, 16934, 17278 and 16228. Choose the release for each, re-target the pull request if need be, and set the Coding Version. Hold 16934 first: its PR 3308 also carries 16933, which David has not tested yet (decision 3). Then your reviews: 17461 (in conflict, and Cocoder is still coding it) and the six Task Calendar cards on PR 3603. Then the queries on 18994 (BAW), 21368 and 20700, and Agreement Wizard 18296: checklist 21760 on the single branch. Thank you for nine merges before 08:00 and eight reviews. 16194's Merge task was closed at 06:56, but PR 3509 is still active (decision 2). Decision 1 lists more work you could take.`,
    David: `Reliant 21820 and EWS 21405 are still first. Both have been ready since Friday morning, and this morning you passed six shorter tests instead. Then 11.18: 21183 (merged), 15210 (SchemaChange), BAW 21811 (Joe reviewed it at 09:15) and 21009. Then 11.19 and 11.20, merged code first. Then Next release, BAW first. 22214 (SchemaChange) is new there. 22147's documentation review (BAW, 11.18) has moved to you from Charlie. Thank you for the Test Queue 1.18 check and six passes this morning, each leaving the Merge task for its developer. Please put the actual minutes in your closing comments.`,
    Rupert: `Release notes: ${rnCards.length} cards have nothing else open (${rnCards.join(', ')}). 21988 (11.17) has no draft yet; the rest are drafted. Decision 2 is 16194, which was closed this morning with PR 3509 still open. Then 20653's fix (Daniel's failed test), your 11.20 review of 22138, then 21986 and 22273, and the guides. 22452's review has moved to Joe.`,
    Jordan: `11.17 first: 15446 and 21265. Then 11.18: 14913. Then Next release: 5898 and 14801.`,
    Daniel: `11.17 first: 16310's test, then its documentation and four more pages. Then 11.18: 14731 (Reliant; on a pass, move its Merge task to Ready to Start for Joe). 20653's re-test follows Rupert's fix. Last, Allens: 22024's documentation, 19878's page and the query on 16438.`,
    Duncan: `11.17 first: 18568's test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress), then 21580 (SchemaChange): upgrade the test database first. Then Next release: the preliminary test of 22110 (WAS picking bins and trays).`,
    Chris: `11.17 first: 21369 (Sync Tool; Joe does its merge), then 20260's documentation. Then 11.18: re-test 22014, still Ready. Cocoder's fix is in and Joe reviewed it on Friday, and its code is already in 1118 and 1119. Then 19065. Then Allens: 7563's test (Sync Tool); Ian does its merge.`,
    Christopher: `19860 passed at 08:57 on Thursday 15 Oct, but its merge task, "Merge and compile once tested" (Joe's), is still To Do. Move it to Ready to Start so it reaches Joe. Then 14913's documentation.`,
    Sam: `11.17 first: 18998's test (read the query first, because its review has no reviewer) and two pages. Then 11.18: the file format with Pacifica on 18435 (David's test waits on it) and 18639's page. Then 20661's re-test (11.19), which is Ready.`,
    Ben: `11.17 first: 16209 (Smiths) and 19760. Then the 11.18 pages, including 15210's once David has tested it. Then Next release: 20570's test, and 20572's test, which is now Ready: Joe reviewed it at 09:40.`,
    Harrison: 'One documentation task: 21618 (BAW).',
    Pinder: 'First, the preliminary test of 21742, Stock Bins and Bin Count (Next release). Neil reviewed it at 10:34 and Cocoder\'s changes went in at 11:31. Then 22110\'s documentation (WAS picking bins and trays).'
  },
  tiles: [
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · 21820 and EWS still first, ready since Friday`, bind: true },
    { who: 'Neil', label: 'Neil', n: String(neilRev), what: `reviews, about ${hours(revMins('Neil'))} h where estimated (${neilConf} in conflict) · 22487's fix (11.20) first` },
    { who: 'Joe', label: 'Joe', n: `1 + ${joeRev.length}`, what: `one merge-up (1119 → 1120, step 6469) · then ${joeRev.length} reviews, ${hours(revMins('Joe'))} h where estimated, 22452 first · 18785's coding` },
    { who: 'Ian', label: 'Ian', n: String(ianMerges + ianRev.length + 3), what: `${ianMerges} ready merges (16934 held, decision 3) · ${ianRev.length} reviews (${ianConfList.length} in conflict) · 3 queries · 18296 checklist · in today and Tuesday` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118, the old schema branch` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Midday refresh</b> of Monday's plan, from data read at 12:02–12:12. It plans the rest of today. This morning, as the board shows it: Ian closed nine Merge tasks between 06:51 and 07:48 and did eight reviews. Joe completed 5954 (PR 3330, 1120) and 21781 (PR 3734, 1118), did two rounds of merge-ups (09:31–09:39 and 11:53–11:55), and reviewed 21811, 20572 and 22214. Neil completed 20035 (PR 3680, 1119) and reviewed 21742. David passed the Test Queue 1.18 check and 21749, 16934, 17278, 16228 and 21781. PR 3695 (Test Queue 1.19, card 20050) was completed into master. Cocoder finished the last six Agreement Wizard tasks (20224–20230) and a review round on feature/18296_merge_stage_2026_10_01 (head d74b55859c), coded 22487's fix, and reserved 17461's step 6469 on 1119.`,
    '<b>Applied</b>: two cards stay above the order: 21820 (Reliant, Next release) and EWS (21405, 11.19). Both have been ready for David since Friday morning.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge. Testers close their Test task and move the Merge task to Ready to Start; the developer closes it.',
    '<b>Applied</b>: working pattern for Monday. Neil 08:00–16:30, Ian 07:00–15:30 (an extra day this week; he also works Tue 20 Oct), David and Joe 09:00–17:30. Neil and Ian are both off Mon 26 – Fri 30 Oct, so nothing should be left waiting on them that week.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}. New schema steps and shared IDs are reserved there; it now holds steps up to ${sch[1119] - 1}. Next-release cards still rank after every numbered release, and each one's Merge task chooses its release.`,
    `<b>Applied</b>: no day labels on David's list. It is sized at his measured pace of about ${PACE} estimated minutes a day over his last ten working days (5–16 Oct). A SchemaChange test says so on its row: upgrade the test database first.`,
    `<b>Expired</b>: Friday's 18:47 page for Monday, reviewed up to 12:15. Ian did all five of his expected items and eleven more from later in his list. Joe did the merge-ups and two of his three expected items. 22383's review went back to To Do when Cocoder took it back for more coding. Neil completed 20035 and reviewed 21742, and 22487's query was closed by David before Neil reached it. David did none of his first two items, 21820 and EWS, and passed shorter tests from later in his list.`,
    `<b>Settled since Friday</b>: 5954's pull request is in 1120 (Joe, 09:15), so the old decision 2 is closed. 22487's open question became a fix (PR 3744), so the old decision 9 is closed. <b>New flags</b>: 16194's Merge task and card were closed while PR ${P(3509)} is still active, with seven commits not on 1119 (decision 2). 16934's ready merge would also complete 16933, whose test is still open (decision 3). ${conflicts} pull requests conflict.`,
    '<b>Carried</b>: 22014\'s code went into 1118 before Chris\'s re-test (decision 4). 18998\'s review has no reviewer (decision 6). 21582\'s Part 2 has no card (decision 7). The board showed nothing from Neil on Thu 8, Mon 12 or Wed 14 Oct (decision 12).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'The release train, and the called-out cards: 21820 and EWS',
      sub: 'Joe brought 1118 → 1119 → 1120 → 1121 up to date twice this morning; 1120 is one commit behind again after 17461\'s 12:05 schema step. Both called-out cards have been with David since Friday morning and were not started this morning.',
      items: [
        ...trainLive,
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'first', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)}, Field Call Import. Joe reviewed Cocoder's fix of the issue you sent back at 09:30 on Friday. It shows the import line in the email confirmation, in each row's results. On a pass, move its Merge task to Ready to Start for Joe.`,
          why: 'The pull request, PR 3630 (draft), targets releases/1119. The card is Next release, so its Merge task chooses the release after your test.',
          needs: ['21820|Test|David', '21820|Merge|Joe', '!21820|Code Review']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'then', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build. Joe merged releases/1119 into the branch at 10:13 on Friday and re-targeted the pull request at 1119, so it no longer conflicts. Cocoder's answer on the card (Thu 8 Oct) lists every setting from scratch; no tenant ID is needed.`,
          why: `Upgrade the test database first (SchemaChange). The branch is ${ewsBehind} commits behind 1119 after Friday's and this morning's merges and schema reservations, which does not stop a test. The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox (decision 11). Exchange Online has blocked EWS since 1 Oct. On a pass, move its Merge task to Ready to Start for Joe.`,
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17: finish it, ${v17.length} cards`,
      sub: `The only developer work left in 11.17 is 18998's review, and it has no reviewer. What remains is the support testers' work and documentation, plus 21988's release note.`,
      items: [
        {
          id: 'p1-jordan-1117-t16', who: 'Jordan', when: 'first', mins: '',
          what: 'Your two 11.17 tests, in the order shown.',
          why: '15446 has no pull request, so check what to test on before starting. Ian does 21265\'s merge. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.17'] }],
          needs: ['15446|Test|Jordan', '21265|Test|Jordan', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t16', who: 'Chris', when: 'first', mins: '',
          what: `Your 11.17 work: 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation.`,
          why: 'Test 21369 on the Sync Tool build. On a pass, move its Merge task to Ready to Start for Joe. Your 11.18 tests come next.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.17'] }],
          needs: ['21369|Test|Chris', '21369|Merge|Joe', '20260|Documentation|Chris']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '',
          what: '11.17: 16310\'s test first (its code is in 1117), then its documentation and four more pages.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.17'] }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel', '19553|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '',
          what: `11.17: ${REL} 18568's test and documentation (both in progress), then four pages, two of them Reliant.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.17'] }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan', '19741|Documentation|Duncan']
        },
        {
          id: 'p1-sam-1117-t05', who: 'Sam', when: 'first', mins: '',
          what: '11.17: 18998\'s test, then two pages (17719 and 18745, both merged).',
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 6). Read the query on the card before spending the 60 minutes.',
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.17'] }],
          needs: ['18998|Test|Sam', '18998|Code Review|', '17719|Documentation|Sam']
        },
        {
          id: 'p1-ben-1117-t05', who: 'Ben', when: 'first', mins: '',
          what: `11.17: ${SMI} 16209's documentation (Smiths TV: email the customer when an item comes off back order), then 19760 (Kit Products).`,
          queueFrom: ['others', 'Ben Barter', { ver: ['11.17'] }],
          needs: ['16209|Documentation|Ben', '19760|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18: then finish this, ${v18.length} cards`,
      sub: `Next for David after 21820 and EWS: 21183 (merged), 15210, BAW 21811 (reviewed this morning) and 21009. 22014's fix is in 1118 and waits on Chris's re-test. 21580's test is with Duncan. This morning 22411, 22488 and 21781 went into 1118; four 11.18 cards have nothing open but their release note.`,
      items: [
        {
          id: 'p2-chris-1118-t19', who: 'Chris', when: 'then', mins: '',
          what: `11.18: re-test 22014 first (marketing consent on web sales, Priority 1), then 19065 (WooCommerce sync blocking).`,
          why: `Cocoder fixed what your Friday test found: the web order import now writes the consent fields to the customer. Joe reviewed it at 16:48 on Friday and had already completed PR ${P(3742)} into releases/1118 at 16:43, so test it on a 1118 build. The Sync Tool side is PR ${ST(3705)}. On a pass, move its Merge task to Ready to Start for Ian.`,
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.18'] }],
          needs: ['22014|Test|Chris', '22014|Merge|Ian', '!22014|Coding', '!22014|Code Review', '19065|Test|Chris']
        },
        {
          id: 'p2-david-1118-t19m', who: 'David', when: 'first', mins: '',
          what: '11.18: merged code first.',
          why: `21183 is already on releases/1118, so a pass closes the card. 15210 is SchemaChange: upgrade the test database first. ${BAW} ${W(21811)} (Editing Sale More Visible, PR ${P(3743)} into 1118) is new: Joe reviewed it at 09:15, and its Merge task goes to Joe on your pass. 21009 (Argos) follows. On each pass of a card with a Merge task, move it to Ready to Start.`,
          queueFrom: ['david', null, { ver: ['11.18'] }],
          needs: ['21183|Test|David', '15210|Test|David', '21811|Test|David', '21811|Merge|Joe', '!21811|Code Review', '21009|Test|David']
        },
        {
          id: 'p2-david-22147-t19m', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'doc',
          what: `Documentation review: ${BAW} ${W(22147)}, Tradeplace Batch Refresh (11.18). It moved to you from Charlie over the weekend.`,
          why: 'You passed its test on Wednesday 14 Oct and its pull request is complete, so this is the card\'s last open task.',
          needs: ['22147|Documentation|David', '!22147|Test']
        },
        {
          id: 'p2-rupert-rn-t19m', who: 'Rupert', when: 'first', mins: '',
          what: `Release notes: the ${rnCards.length} cards whose only open task is the release note. All but 21988 are drafted; accept and close those.`,
          why: `${W(21988)} (11.17, Sync Tool, NCompassSync not removing assigned categories): its release note has no draft and is still To Do. 21813 and 21816 are BAW Sale window cards that Joe completed into releases/1118 on Thursday 15 Oct (PR ${P(3703)}). 22411 and 22488 (1118) and 22524 (1119) were completed by Ian this morning. This morning you closed 21257, 21804, 21781 and 22214's notes.`,
          queueFrom: ['rn', null],
          needs: ['21988|Update release notes|Rupert', '21813|Update release notes|Rupert', '21816|Update release notes|Rupert', '22411|Update release notes|Rupert', '!21804']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'then', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH}, Service Job AI Summary. Daniel's test failed on Thu 8 Oct because closed or cancelled jobs show. His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t19', who: 'Duncan', when: 'then', mins: '',
          what: `Then 11.18: ${REL} 18620 (merged, in progress) and ${REL} ${SCH} 19744 (in progress), then ${REL} ${SCH} ${W(21580)} (Joe reviewed Cocoder's second round on Friday), then the pages.`,
          why: '19744 and 21580 carry SchemaChange: upgrade the test database first. 21580\'s schema steps 6446–6449 are on 1118, 1119 and 1120. On a pass of 21580, move its Merge task to Ready to Start for Neil.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '21580|Test|Duncan', '19744|Merge|Joe', '21580|Documentation|Duncan', '21580|Merge|Neil', '!21580|Code Review']
        },
        {
          id: 'p2-daniel-1118-t09', who: 'Daniel', when: 'then', mins: '',
          what: `Then 11.18: ${REL} 14731 (draft PR 3521, in conflict). 20653's re-test follows Rupert's fix.`,
          why: 'Test on B&Q staging, as David noted on 25 Sep. On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.18'] }],
          needs: ['14731|Test|Daniel', '14731|Merge|Joe', '20653|Test|Daniel']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18: the file format with Pacifica on ${BAW} ${W(18435)} (in progress; David's test waits on it), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.18'] }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t14', who: 'Ben', when: 'then', mins: '',
          what: 'Then the 11.18 pages, including 15210\'s once David has tested it.',
          queueFrom: ['others', 'Ben Barter', { ver: ['11.18'] }],
          needs: ['15210|Documentation|Ben', '18225|Documentation|Ben']
        },
        {
          id: 'p2-jordan-1118-t19', who: 'Jordan', when: 'then', mins: '',
          what: `Then 11.18: 14913 (Sync Tool PR ${ST(3501)}; Joe does its merge).`,
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          needs: ['14913|Test|Jordan', '14913|Merge|Joe']
        },
        {
          id: 'p2-chrisli-t15', who: 'Christopher', when: 'first', mins: '',
          what: `11.18: ${W(19860)} ${SCH} passed at 08:57 on Thursday 15 Oct. Move its merge task ("Merge and compile once tested", Joe's) from To Do to Ready to Start, then do 14913's documentation.`,
          why: 'Under test, then merge, the tester\'s pass is what puts the merge on the developer\'s list. Until it is Ready, 19860 is on nobody\'s list.',
          queueFrom: ['others', 'Christopher Li', { ver: ['11.18'] }],
          needs: ['19860|Merge|Joe', '!19860|Test', '14913|Documentation|Christopher']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.19 and 11.20: then these, ${v19.length + v20.length} cards`,
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number. This morning 7868, 17445, 19014, 22524 and 20035 went into 1119, and 1242 and 5954 into 1120. 22487 (11.20) has a second pull request, its fix, for Neil to review.',
      items: [
        {
          id: 'p3-neil-22487-t19m', who: 'Neil', when: 'first', mins: '120m',
          what: `Review the fix on ${W(22487)}, Store location of Fully Tracked items at goods in (11.20): PR ${P(3744)} (draft) into releases/1120.`,
          why: 'Your PR 3726 has been in releases/1120 since Thursday 15 Oct. David\'s Friday test found a location applied whatever the Stock Locations settings say. Queries 22599 was closed at 11:20 today, and Cocoder coded the change at 11:38 (branch feature/22487-revert-module-off-location). David\'s re-test is To Do behind your review, and the Merge task then comes back to you. It is your only release-numbered work, so the order puts it first.',
          needs: ['22487|Code Review|Neil', '22487|Test|David', '22487|Merge|Neil', '!22487|Queries']
        },
        {
          id: 'p3-ian-merges-t19m', who: 'Ian', when: 'first', mins: '',
          what: 'Merges ready to complete: tested, waiting on you. All four are Next release.',
          why: `For each one choose the release, re-target the pull request if need be, and set the Coding Version. Skip ${W(16934)} (second in the list) until decision 3 is settled: its PR ${P(3308)} also carries ${W(16933)}, whose test (David's) and Merge task are still open, so completing it would put 16933's untested code into a release. 21749 (PR ${P(3623)}), 17278 (PR ${P(3663)}) and 16228 (PR ${P(3297)}) target 1120; PR 3308 targets 1119. David passed all four between 10:03 and 11:48. A merge is minutes; a conflict is not.`,
          queueFrom: ['merges', 'Ian'],
          needs: ['21749|Merge|Ian', '16934|Merge|Ian', '17278|Merge|Ian', '16228|Merge|Ian', '16933|Test|David', '!21749|Test', '!16934|Test', '!17278|Test', '!16228|Test']
        },
        {
          id: 'p3-david-rel-t16', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: '14780, 17544, 14024, 1261 and 20100 (11.19) and 19970, 20725, 22159, 21050 and 21052 (11.20) are already on their release branches, so a pass closes the card. 14453\'s code has been on releases/1118 since 8 Oct (decision 15). EWS is in P0, not here. The SchemaChange rows need the test database upgraded first. 22487\'s re-test joins the list after Neil reviews its fix.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }], exclude: [21820, 21405],
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David', '15660|Test|David', '!20035|Test', '22487|Test|David']
        },
        {
          id: 'p3-david-21472-t14', who: 'David', when: 'then', mins: 'check',
          what: `${W(21472)}, Stock Move for Bins (11.19): <em>Verify expected behaviour</em> is yours (moved to you on Tuesday 13 Oct). Its test is closed, and the code is on 1118, 1119 and 1120.`,
          needs: ['21472|Verify|David', '!21472|Test']
        },
        {
          id: 'p3-sam-20661-t16', who: 'Sam', when: 'then', mins: 're-test',
          what: `Re-test ${SCH} ${W(20661)}, Similar solved Service Jobs (11.19). Joe reviewed Cocoder's fix for the fault you raised on Thursday 15 Oct, so your Test task is Ready. The fix also carries Bug 22568 (the job window going behind other windows).`,
          why: 'On a pass, move its Merge task to Ready to Start for Rupert.',
          needs: ['20661|Test|Sam', '20661|Merge|Rupert', '!20661|Code Review']
        },
        {
          id: 'p1-duncan-21472', who: 'Duncan', when: 'then', mins: 'doc',
          what: `Documentation: ${W(21472)}, Stock Move for Bins (11.19).`,
          needs: ['21472|Documentation|Duncan']
        },
        {
          id: 'p3-rupert-22138-t14', who: 'Rupert', when: 'then', mins: '',
          what: 'Your 11.20 review: 22138 (version details in the generated release notes).',
          queueFrom: ['reviews', 'Rupert', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['22138|Code Review|Rupert']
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
          what: `Documentation: 21618 ${BAW}, the summary window on custom reports.`,
          needs: ['21618|Documentation|Harrison']
        }
      ]
    },
    {
      rank: 'Next', colour: 'accent',
      title: `Next release: ${vNext.length} cards with no release yet`,
      sub: 'These come after every numbered release. BAW, Reliant, Smiths and Allens cards that already have a pull request come first, by their Priority field, then the rest by the 5 Oct keys. Each card\'s release is chosen at its Merge task, after the test. A new Next-release pull request targets releases/1119, the schema branch.',
      items: [
        {
          id: 'nr-joe-reviews-t19m', who: 'Joe', when: 'then', mins: '',
          what: `Your Next-release reviews: ${SCH} 22452 first, then 19861 and 14641.`,
          why: `22452 (HR Analytics, 600 minutes estimated) moved to you from Rupert this morning. 19861's pull request conflicts: ask for a rebase first. 22383 and 22634 are not on the list: Cocoder took both back this morning for more coding (tasks 22719 and 22727), and their reviews are To Do until it hands them back. 20572 and 22214 are done: Ben's and David's tests are Ready.`,
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          needs: ['22452|Code Review|Joe', '19861|Code Review|Joe', '14641|Code Review|Joe', '22383|Code Review|Joe', '22383|Coding|Copilot', '22634|Code Review|Joe', '22634|Coding|Copilot', '!20572|Code Review', '!22214|Code Review']
        },
        {
          id: 'nr-joe-18785-t14', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)}, Programmatic PDF995 Checks (Next release). Cocoder's draft is PR ${P(3679)}.`,
          needs: ['18785|Coding|Joe']
        },
        {
          id: 'nr-joe-queries-t16', who: 'Joe', mins: 'answers',
          what: 'Queries on your cards: 7370 (Xero pre-export validation), then 22444 (documenting the schema step ledger for Support).',
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-neil-reviews-t19m', who: 'Neil', when: 'then', mins: '',
          what: `Your Next-release reviews: ${BAW} 19304 and ${BAW} 21057 first, then 22110 (in progress), then the rest.`,
          why: `Your release-numbered work is 22487's review above. You reviewed 21742 at 10:34 and Cocoder's changes went in at 11:31; David Pinder's preliminary test is Ready, and David's full test waits on it. 22110 carries step 6459 (on 1119), and Duncan's preliminary test of it is Ready. The Anywhere Projects chain stays bottom-up: 3336 first (in conflict), then 3341 → 3342 → 3343 → 3344. ${neilConf} of these pull requests conflict.`,
          queueFrom: ['reviews', 'Neil', { ver: PH }],
          needs: ['19304|Code Review|Neil', '21057|Code Review|Neil', '22110|Code Review|Neil', '!21742|Code Review', '21742|Preliminary Test|David Pinder']
        },
        {
          id: 'nr-neil-other-t19', who: 'Neil', when: 'then', mins: '',
          what: `Your other Next-release work: Agreement Wizard ${W(18296)}'s coding (David's test waits on it and on Ian's review), the query on ${W(20622)} (Additional Reports phase 3a), and "Review functionality" on ${W(20866)}.`,
          needs: ['18296|Coding|Neil', '20622|Queries|Neil', '20866|Review functionality|Neil']
        },
        {
          id: 'nr-ian-reviews-t19m', who: 'Ian', when: 'then', mins: '',
          what: `Your Next-release reviews, in the order shown: ${ianRev.length} left.`,
          why: `${W(17461)} (MDawes, second-hand status on refunds): its PR ${P(3291)} conflicts, and Cocoder is still coding a fix (task 22717, In Progress) and reserved its step 6469 on 1119 at 12:05. Wait for Cocoder to hand it back and ask for the rebase, rather than reviewing twice. PR 3603 carries six Task Calendar cards (21519–21524), and one review covers them all. You cleared eight reviews this morning, so the list may run out before Tuesday ends: decision 1.`,
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          needs: ['17461|Code Review|Ian', '17461|Refunding|Copilot', '21519|Code Review|Ian', '!18939|Code Review', '!16934|Code Review']
        },
        {
          id: 'nr-ian-queries-t19', who: 'Ian', when: 'then', mins: 'answers',
          what: `Queries on your Next-release cards: ${BAW} ${W(18994)} (postcode area export and import), ${W(21368)} (blocking product price updates from feeds) and ${W(20700)} (Sales Enquiry's Stock Allocated options captioned the wrong way round).`,
          why: 'Each is Cocoder asking before it codes, so an answer starts the work.',
          needs: ['18994|Queries|Ian', '21368|Queries|Ian', '20700|Queries|Ian']
        },
        {
          id: 'nr-ian-allens-t19m', who: 'Ian', when: 'then', mins: '',
          what: `${ALL}: ${W(7563)}'s Merge task reads Ready to Start, but it is NOT YET: Chris has not tested 7563. ${W(22526)} (BigCommerce pre-order listings) is no longer yours: its coding moved to Cocoder this morning.`,
          why: 'The Allens cards carry no runway version, so this item is placed by hand (decision 5).',
          needs: ['22526|Coding|Copilot', '7563|Merge|Ian', '7563|TESTING|Chris']
        },
        {
          id: 'nr-ian-18296-t19m', who: 'Ian', when: 'then', mins: 'checklist',
          what: `Agreement Wizard, ${W(18296)}: test the single branch, feature/18296_merge_stage_2026_10_01, against checklist 21760 (in progress). Then repair the data written before the fix round, and re-word the "HP - Next Payment Due Default Day Of Month" setting.`,
          why: 'Cocoder closed the last six tasks this morning (20224–20230, 10:14–11:26) and pushed a review round at 11:47 (head d74b55859c). A decisions round is in progress. The branch is 307 commits ahead of releases/1117 and 363 behind it, so it will need a merge-up before any release. It has no release number and no customer tag, so it sits in tier 2. David\'s test (Ready) still waits on your review and Neil\'s coding.',
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian', '18296|Test|David', '18296|Code Review|Ian']
        },
        {
          id: 'nr-david-tests-t19m', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: the BAW cards with a pull request first.',
          why: `21708 (BAW, Priority 1) leads. Its pull request is in conflict, so check which build carries it before starting; Neil, its developer, is in today. ${SCH} ${W(22214)} (Routing API optimisation, PR ${P(3740)}) is new since Friday: Joe reviewed it twice this morning, and Cocoder added step 6468 and retired setting 2311 on 1119 at 11:24. Upgrade the test database first. 22413 (the schema step ledger, SchemaChange) joined on Friday. On 1291 your own task 22624 (Error on using Text Contains search) is still open. 18296 is blocked behind Ian's review and Neil's coding.`,
          queueFrom: ['david', null, { ver: PH }], exclude: [21820],
          needs: ['21708|Test|David', '22214|Test|David', '22220|Test|David', '22413|Test|David', '1291|Test|David', '1291|Error on using|David', '!21781|Test', '!21749|Test']
        },
        {
          id: 'nr-rupert-t19m', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews: 21986 (in conflict) and 22273.',
          why: '22452\'s review (HR Analytics) moved to Joe this morning.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert', '22452|Code Review|Joe']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t19m', who: 'Ben', when: 'then', mins: '',
          what: `Next release: ${BAW} 20570's test, then ${BAW} ${SCH} 20572's, which is Ready now: Joe reviewed it at 09:40. Then 18224 and 21024.`,
          why: '20572\'s pull request targets releases/1119, and its schema steps 6460–6467 are on 1119. Check the card for how to set up the test database before you start. On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Ben Barter', { ver: PH }],
          needs: ['20570|Test|Ben', '!20570|Code Review', '20572|Test|Ben', '!20572|Code Review', '20572|Merge|Joe', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t19m', who: 'Duncan', when: 'then', mins: '',
          what: `Next release: the preliminary test of ${SCH} ${W(22110)}, WAS picking bins and trays. Then 21057's documentation and 20013's guide.`,
          why: '22110\'s schema steps (6459 among them) are on releases/1119, so upgrade the test database first. Neil\'s review is in progress, and David\'s full test follows it. The query on 20034 has moved to Cocoder.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          needs: ['22110|Preliminary testing|Duncan', '21057|Documentation|Duncan', '20013|Update Procedure|Duncan', '20034|Query|Copilot']
        },
        {
          id: 'nr-sam-t14', who: 'Sam', when: 'then', mins: '',
          what: `Next release: the spec review on ${BAW} 20828 (Next Allowed Stock Location Scan).`,
          queueFrom: ['others', 'Sam Newsome', { ver: PH }],
          needs: ['20828|Spec Review|Sam']
        },
        {
          id: 'nr-jordan-t16', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release: 5898\'s test (GLM customer sync; merged), 14801\'s test (Ian reviewed it on Thursday 15 Oct), then 3355\'s notes.',
          why: 'On 14801\'s pass, move its Merge task to Ready to Start for Ian.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          needs: ['5898|Test|Jordan', '14801|Test|Jordan', '14801|Merge|Ian', '!14801|Code Review']
        },
        {
          id: 'nr-chris-7563-t14b', who: 'Chris', when: 'then', mins: '',
          what: `${ALL} ${W(7563)} Used Item Creation (BigCommerce): <em>TESTING - Post AI SWEEP</em>, on the Sync Tool build of PR ${ST(3187)}.`,
          why: 'Allens is in the customer group, and 7563 has an active pull request and no release, so it ranks in tier 1, after your release-numbered work. On a pass, move its Merge task to Ready to Start for Ian.',
          needs: ['7563|TESTING|Chris', '7563|Merge|Ian']
        },
        {
          id: 'nr-daniel-allens-t15', who: 'Daniel', when: 'last', mins: '',
          what: `${ALL}: ${W(22024)} Changes to Out of Stock Listings, its documentation (your test passed on Wednesday 14 Oct); ${W(19878)} Pre-Order Items, its documentation; and ${W(16438)} variant options on BigCommerce used items, the query.`,
          why: 'None has an active pull request, so they rank in tier 2, after your numbered-release work.',
          needs: ['22024|Documentation|Daniel', '19878|Documentation|Daniel', '16438|Queries|Daniel', '!22024|Testing']
        },
        {
          id: 'nr-pinder-21742-t19m', who: 'Pinder', when: 'first', mins: '',
          what: `Preliminary test: ${W(21742)}, Stock Bins and Bin Count (Next release). Neil reviewed it again at 10:34 today, and Cocoder's changes went in at 11:31, so take the newest build.`,
          why: 'David\'s full test of the card stays To Do behind it. Neil\'s schema step 6450 for this card (StockBinContents.LastCountedQty) is on 1118, 1119 and 1120, so upgrade the test database first.',
          needs: ['21742|Preliminary Test|David Pinder', '21742|Test|David']
        },
        {
          id: 'nr-pinder-t14', who: 'Pinder', when: 'then', mins: 'doc',
          what: `Documentation: ${W(22110)} ${SCH}, WAS picking bins and trays (Next release).`,
          needs: ['22110|Documentation|David Pinder']
        },
        ...trainLater
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict. Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish.`,
      items: [
        {
          id: 'p5-stack', who: 'Neil', mins: '−5 · with the reviews',
          what: 'The task-detail chain: the same five PRs as on your review list. Review them bottom-up; each merges through its Merge task once tested. The base PR conflicts.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3336)} <span class='c'>#${W(20104)}</span> Task detail page — base <em>CONFLICTS</em>`,
            `${P(3341)} <span class='c'>#${W(20125)}</span> Checklists — into feature/20104`,
            `${P(3342)} <span class='c'>#${W(20124)}</span> DevOps / Service Job linkage — into feature/20125`,
            `${P(3343)} <span class='c'>#${W(20126)}</span> Dependencies — into feature/20124`,
            `${P(3344)} <span class='c'>#${W(20105)}</span> Task notes and URL resources — into feature/20126 <em>SCHEMA</em>`
          ],
          needs: ['20104|Code Review|Neil', '20125|Code Review|Neil', '20124|Code Review|Neil', '20126|Code Review|Neil', '20105|Code Review|Neil']
        },
        {
          id: 'p5-notes-t09', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−8 · 20m',
          what: 'Version-bump, pipeline and tooling PRs that accompany the code PRs. Each needs only a glance before merging.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1119, 1120, 1121) <em>no card</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps <em>both CONFLICT</em>`,
            `${P(3572)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency <em>3574 and 3575 CONFLICT</em>`
          ]
        },
        {
          id: 'p5-old', who: 'Rupert', mins: '−3 · to decide',
          what: 'The three oldest PRs, two of them in conflict.',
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
      q: 'Ian works Mon 19 and Tue 20 Oct as extra days, and his list may not fill them. What should he take next?',
      c: `He cleared nine merges and eight reviews by 10:59 this morning. What is left: ${ianMerges} ready merges (one held, decision 3), ${ianRev.length} Next-release reviews, three queries on his own cards, and Agreement Wizard 18296's checklist. Of the reviews, 17461 conflicts and is still being coded, and the other six share one pull request (3603), so they are one review. The candidates follow. Each one is Cocoder's pull request, so none is the reviewer's own code. Nothing has been reassigned. (a) Neil's reviews: Neil has ${neilRev}, about ${hours(revMins('Neil'))} hours estimated. Standalone ones Ian could take are 20620 (30m), 20034 (60m), 17606 and 22606 (unestimated). 22487, 19304 and 21057 are Neil's first items. The Anywhere chain 20101–20107 / 20124–20126 stays with Neil: it is stacked, and most of it conflicts. (b) Joe's reviews: 14641 (Purchase Export, 240m). (c) Rupert's reviews: 22138 (11.20, tier 0, 30m) and 22273. (d) Coding: 20653's fix (11.18, SchemaChange, Rupert's coding task; Daniel's test failed on 8 Oct), or 18785 (PDF995, Joe's coding, which has not moved for several days). (e) His queries on cards with no runway version (10008, 16416, 14703, 17643, 1276, 1255, 1229 and 17427). The page leaves Ian's list as the board has it.`
    },
    {
      q: '16194 was closed with its pull request still open. Reopen it, or complete the pull request?',
      c: `Ian closed 16194's Merge task (21917) at 06:56 this morning, and the card was closed at 11:09. Its pull request, ${P(3509)} (KE, trunking not affecting engineer availability, SchemaChange), is still active into releases/1119. It merges cleanly, but seven commits on its branch are not on 1119, the newest from Thursday 15 Oct (Field Call Suggest's trunking-aware stock date, 22576). Its schema steps 6305–6306 and setting 2241 are on 1119, so they ship in 11.19 without the newest behaviour on the branch. The day review lists it as a Merge task closed without a merge. Completing PR 3509 into 1119 now would put the code where the card says it is. Reopening the card and its Merge task would put it back on Ian's list. Cocoder split the follow-ups into 22721 this morning. Nothing is written from here.`
    },
    {
      q: '16934\'s ready merge would also complete 16933, which has not been tested. Complete it now, or wait for 16933\'s test?',
      c: `David passed 16934 (invoices shown when filtering orders on Sales Analysis) at 10:36, and its Merge task 21920 is Ready for Ian. Its pull request, ${P(3308)} (draft, into releases/1119), is shared with 16933 (Sales Analysis reports returning no invoice or order lines), whose Test task 19930 is Ready on David's list and whose Merge task 21919 is To Do. Completing PR 3308 puts both cards' code into a release, so 16933's would go in untested. Waiting for David's test of 16933 keeps the chain whole, at the cost of 16934 waiting too. Splitting the pull request is the third choice. The page holds 16934's merge (it stays on Ian's list, marked) and changes nothing.`
    },
    {
      q: '22014\'s fix went into releases/1118 before its re-test. Leave it there for Chris to test, or revert?',
      c: `Chris's test failed at 11:48 on Friday. Cocoder fixed it (Coding closed at 16:28–16:29), Joe completed PR ${P(3742)} into releases/1118 at 16:43, and he closed the review at 16:48. This morning's merge-ups carried it into 1119, 1120 and 1121. Chris's re-test (22671) is still Ready, and the Merge task 22334 (Ian's) is still To Do. The card is Priority 1 in 11.18, so the fix is probably wanted in 1118. Testing it there gives the same answer that a pre-merge test would have. A revert would only be needed if the re-test fails. The Sync Tool side, PR ${ST(3705)}, is still active. The page plans Chris's re-test first in his 11.18 work.`
    },
    {
      q: 'Allens cards carry no runway version. Should the gather pick them up, or should they stay placed by hand?',
      c: 'Of the open Allens cards, only 2438 (DAKIS, Next release, no task) has a version the page reads. The rest carry "n/a", a Sync Tool build name or a feature-branch name, and their pull requests target Sync Tool feature branches, not a release. So the queues cannot see them, and Ian\'s, Chris\'s and Daniel\'s Allens work is placed by hand, with "n/a" read as no release. Reading those values as Next release in the gather would rank them automatically.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. It is the last review left in 11.17, and the release cannot close while it is open.'
    },
    {
      q: 'Is 21582\'s Part 2, the export to Stream, still needed?',
      c: 'Joe removed 21582 on Fri 2 Oct and moved its import to 21820. Part 2 (the carrier column, a default service level, the Services or Service header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526, in conflict), and Duncan\'s test of it is in progress.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the order, every one of them ranks above all Next-release work, and the release cannot close while they stay. Moving the ones it does not need would leave the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: 'Two cards had their Test task closed by the developer, with no tester\'s pass on the board. Count them as tested?',
      c: '12937: the Test task (19824), assigned to David, was closed by Ian at 15:12 on Thursday 15 Oct with no comment, a minute before he completed PR 3287 into releases/1119. 21988 (Sync Tool, now 11.17): Ian closed its Test task (22591, assigned to Jordan) at 08:58 on Friday, along with its Coding, Code Review and Compile tasks, with no comment and no linked pull request. Only its release note is left. Neither shows as outside the chain, because neither card has an open Merge task, but the board shows no tester\'s pass on either. Asking the tester to re-test would restore the chain; accepting them leaves the closures as they are. Nothing is written from here.'
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks. Remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'The test on Wed 7 Oct was refused by Microsoft Graph with 403 Send As denied. That is a recipient permission granted in the Microsoft 365 admin centre. Cocoder\'s answer covers the NCompass settings, but the mailbox permission is outside NCompass. Exchange Online has blocked EWS since 1 Oct. David can test again now that Joe has brought the pull request up to 1119.'
    },
    {
      q: 'The board showed nothing from Neil on Wednesday 14 Oct, as on Monday 12 and Thursday 8. Was he away?',
      c: 'On each of those days he closed or raised no task, completed no pull request and pushed no commit, and all of those are normally part of his day. On Tuesday 13 and Thursday 15 he did reviews and completed pull requests. On Friday 16, a day he does not normally work, the board shows him raising tasks on 22110 and 21742 and completing the four Sync Tool pipeline pull requests at 15:22–15:25. If his pattern has changed, recording it in the steering stops the page leaving him off.'
    },
    {
      q: '22219 (BAW) has its pull request in the NCM repository. Should it count as at pull-request stage?',
      c: 'Tier 1 needs an active pull request, and the export reads only NCompass pull requests. So 22219 (Filter for cancelled field calls, NCM PR 3707) ranks in tier 2 on David\'s list. Counting pull requests in every repository would move it up with the other BAW cards. Until then it stays where the export puts it.'
    },
    {
      q: `${phTo1118} Next-release pull requests still target releases/1118, the old schema branch. Re-target them?`,
      c: `Of ${phPrs.length} Next-release pull requests, ${phOn1119} target 1119, ${phTo1118} target 1118 and ${phLater} target 1120 or 1121; the rest are stacked on feature branches. The ones into 1118 (cards ${phPrs.filter(p => p.tgt === 'releases/1118').map(p => p.wi).join(', ')}) were opened while 1118 was the schema branch. Each Merge task chooses the release and re-targets the pull request then, so they can stay as they are. A card released into 11.18 would ship before 11.19, and one that needs a 1119 schema step cannot go there. A pull request into 1120 or 1121 can only be released into that branch or later. The page changes nothing.`
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. Ian reviewed it on Thursday 15 Oct at 09:13, and David\'s test is Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted. Testing it now against 1118 would lift it above the order. Leaving it waits until David reaches 11.20, in about ' + days(relMins) + ' days at his pace.'
    }
  ],
  footer: `Midday refresh, built at about ${BUILT} on Monday 19 Oct 2026 for the rest of the day. Read from Azure DevOps and the repository at 12:02–12:12: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. "Merged" means a completed pull request into a release branch, with none still open into the card's own release. The SchemaChange tag marks a card whose branch carries a database schema step. SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task is in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};


fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
