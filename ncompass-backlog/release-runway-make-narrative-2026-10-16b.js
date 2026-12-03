// Friday 16 Oct 2026 - AFTERNOON REFRESH, run at ~14:30 on Rupert's request ("refresh the release runway for Ian - he's
// running out of things to do"). A same-day replan of the day in progress: it replaces the 00:05 page (v43) for the rest of
// Friday, and Ian's list must also cover his extra days, Mon 19 and Tue 20 Oct (people.scheduleExceptions). Neil does not work
// Fridays (the board shows him on 22110 and 21742 this morning; he is still not planned). Data read 14:28-14:33.
// Since 00:05: Joe merged 1119 -> 1120 (09:28), reviewed 21580, 21820, 21781 and 22413 (14:29, after the task read), merged
// 1119 into EWS's branch and re-targeted PR 3578 at 1119 (10:13), completed 1218 (PR 3281) through its Merge task. Ian did all
// of 21988's tasks (08:56-09:14, Test included), reviewed 16194, 1280 and 14 Next-release cards, closed 21477's Merge task at
// 10:15 while completing 1280's PR 3634 (21477's PR 3696 is still an active draft). David passed 22487, 7868, 1242, 1280,
// 1218, 16194 and 17445. Chris W failed 22014 (Coding 22621 to Ian). Cocoder reserved 22214's schema steps 6451-6453 on 1119.
// Day review of the 00:05 plan: --until 14:30, no --now; the carry-over now holds Friday, so the evening run (reviewing this
// page with --from 14:30) cannot count Friday again (dayreview.js counts each day once). Every hand-written claim carries `needs`.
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

const PACE = 500;   // David: estimated minutes of tests closed per working day, 2 - 15 Oct (actuals.ps1: ~490)
const BUILT = process.argv[2] || '14:50';   // afternoon refresh, published after the 14:28-14:33 read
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
// release-numbered and workable now: Joe cleared EWS's pull request at 10:13 and 22487 was tested at 08:48, so nothing is held back
const relMins = sum(ready.filter(t => !isPH(t)), 'mins');
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60);
const rev = w => D.reviews[w] || [];
const revMins = (w, f = () => true) => sum(rev(w).filter(f), 'cr');
const conf = r => r.pr && r.pr.merge === 'conflicts';
// Ian: what his list holds, for the rest of Friday plus his extra Mon 19 and Tue 20 (07:00-15:30)
const ianRev = rev('Ian'), ianConfList = ianRev.filter(conf).map(r => r.card);
const ianEst = ianRev.filter(r => r.cr != null), ianUnest = ianRev.filter(r => r.cr == null && !conf(r));
const ianMerges = (D.merges.Ian || []).length;
const neilBig = rev('Neil').filter(r => !conf(r) && !/^feature\//.test((r.pr || {}).tgt || '') && r.state === 'Ready to Start');

// cards whose version changed since the midday snapshot (the Merge task writes the release)
const prevVer = new Map(PREV.map(c => [c.id, c.fields['Custom.CodingVersion']]));
const chosen = openCards.filter(c => prevVer.get(c.id) === PH && /^\d+\.\d+$/.test(c.fields['Custom.CodingVersion'] || ''));
if (chosen.length) console.log('release chosen since midday: ' + chosen.map(c => c.id + '->' + c.fields['Custom.CodingVersion']).join(', '));
const moved = { length: 114 };   // 11.18-11.20 -> Next release on 12-13 Oct, measured by the 09:45 run on 14 Oct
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

// the release train, measured now (rev-list + merge-tree, nothing checked out; fetched before the build)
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
// a step into a release that carries cards is a train item first on Joe's list; one into a release with no cards yet is not urgent
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t16b`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${s.from === '1119' && sch[1119] !== sch[1120] ? `1120 is missing schema steps ${sch[1120]}–${sch[1119] - 1}: Cocoder reserved them on 1119 (now the schema branch) for 22214 at 14:32 today, after your 09:28 merge-up. lngDatabaseSchemaVersion reads ${sch[1120]} on 1120 against ${sch[1119]} on 1119. ` : ''}Keep every schema step and setting number as the older branch has it.`
      : `No card carries ${dv} yet, so nothing waits on this today; only the pipeline pull request ${P(3676)} and the ancient ${P(2925)} target it.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1118']);

// Neil does not work Fridays: no chip, no items, and nothing on anyone's list waits on him today
const people = [
  { key: 'Joe', label: 'Joe' }, { key: 'Ian', label: 'Ian' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Charlie', label: 'Charlie', small: true }, { key: 'Pinder', label: 'David P', small: true }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t14`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not. A SchemaChange row: confirm the migration step is on the release branch before completing. A Next-release row: choose the release, re-target the pull request if it is not the schema branch, and set the Coding Version.',
  queueFrom: ['merges', who]
}] : [];

const ianConf = rev('Ian').filter(conf).length;
const rnCards = (D.rnOnly || []).map(r => r.card);
const neilRev = rev('Neil').length;

const N = {
  titleDate: '',
  planDate: '2026-10-16',
  mastDate: `Fri 16 Oct · afternoon refresh at ${BUILT}, replanning the rest of Friday · Neil is not in today (he does not work Fridays) · Ian also works Mon 19 and Tue 20 Oct`,
  thesis: `<strong>Friday afternoon: the work is with David now, and Ian's list may not fill his two extra days.</strong> Joe cleared both called-out blockers this morning. He reviewed the fix on Reliant 21820 at 09:30, and at 10:13 he merged 1119 into EWS's branch and re-targeted pull request 3578 at releases/1119. David can now test both. Ian's sixteen reviews moved another twelve tests to Ready, so David has about ${hours(relMins)} hours of release-numbered tests (about ${days(relMins)} days at his pace) and ${hours(readyMins)} hours in all. <strong>Ian is in until 15:30 today, and also on Mon 19 and Tue 20 Oct.</strong> His list: 22014's fix (11.18, failed Chris's test at 11:48), completing 21477's pull request (its Merge task closed at 10:15 without it), ${ianMerges} ready merges and ${ianRev.length} Next-release reviews. ${ianConfList.length} of the reviews conflict and only ${ianEst.length} carry an estimate. Decision 1 lists work he could take. 1120 is ${train.find(s => s.to === '1120') ? train.find(s => s.to === '1120').n : 0} commits behind 1119 again, without schema steps ${sch[1120]}–${sch[1119] - 1}. <strong>Neil is not in</strong>: his ${neilRev} reviews and 20035's merge wait until Monday.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. The schema branch is now releases/1119 (switched today), so new schema steps are reserved there. David has about ${hours(relMins)} hours of release-numbered tests he can start: 21820 and EWS first (called out), then 21183, 15210 and 21009 in 11.18, then 11.19 and 11.20. That is about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, and ${readyMerges.length} are ready to complete: ${(D.merges.Ian || []).map(x => x.card).join(', ')} (Ian) and 20035 (Neil, 11.19, SchemaChange), which waits for Neil on Monday. Today 1218 had its release chosen at the merge and went into 1120. 21477 was set to 11.19 at its merge, but its pull request is not in 1119 yet. The 00:05 plan was reviewed from the start of Friday to 14:30. The evening run reviews this page from 14:30, and the carry-over counts Friday only once.`,
  notes: {
    Joe: `First, the merge-up: 1119 → 1120 is ${train.find(s => s.to === '1120') ? train.find(s => s.to === '1120').n : 0} commits behind and lacks schema steps ${sch[1120]}–${sch[1119] - 1} (22214's reservation, 14:32). Then your Next-release reviews: 20572 first (Ben's test waits on it), 22383 (in progress), 19861 (in conflict) and 14641. Then 18785's coding and your queries (7370, 22444). Thank you for this morning: the 09:28 merge-up, EWS's pull request, the reviews of 21820, 21580, 21781 and 22413, and 1218's merge. 21820 and 21781 are now with David, and 21580 with Duncan. Complete a pull request only from its Merge task, after the tester's pass.`,
    Ian: `In until 15:30 today, and also on Mon 19 and Tue 20 Oct (07:00–15:30). First, 22014's fix (11.18, Priority 1): Chris's test failed at 11:48 (Coding 22621). Then complete 21477's PR 3696 into releases/1119. Its Merge task closed at 10:15, but the pull request completed at that minute was 1280's PR 3634. Then your ${ianMerges} ready merges; for 1280, only the Merge task needs closing. Then your Next-release reviews: ${ianConfList.length} are in conflict, so ask for a rebase first. Then Agreement Wizard 18296 and Allens 22526. Thank you for sixteen reviews today, and for 21988. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    David: `Both called-out cards are ready for you now. Reliant 21820: Joe reviewed the fix at 09:30. EWS 21405: test on the PR 3578 build, after Joe merged 1119 into it at 10:13. Then 11.18: 21183 (merged), 15210 (SchemaChange) and 21009. Then 11.19 and 11.20, merged code first. Then Next release, with BAW 21781 (Joe reviewed it at 09:58) and 21708 first. Thank you for 22487, 7868, 1242, 1280, 1218, 16194 and 17445 today. Please put the actual minutes in your closing comments.`,
    Rupert: `Release notes: ${rnCards.length} cards have nothing else open (${rnCards.join(', ')}). 21988 (11.17) has no draft yet and its task is still To Do; the rest are drafted. Then 20653's fix (Daniel's failed test), your 11.20 review of 22138, then 21986 and 22273, and the guides. Decision 1 is Ian's Monday and Tuesday.`,
    Jordan: `11.17 first: 15446 and 21265. Then 11.18: 14913. 22014 failed Chris's test at 11:48 and is back with Ian. Then Next release: 5898 and 14801.`,
    Daniel: `11.17 first: 16310's test, then its documentation and four more pages. Then 11.18: 14731 (Reliant; on a pass, move its Merge task to Ready to Start for Joe). 20653's re-test follows Rupert's fix. Last, Allens: 22024's documentation, 19878's page and the query on 16438.`,
    Duncan: `11.17 first: 18568's test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress), and now 21580: Joe reviewed Cocoder's second round at 09:23, so your test is unblocked. Upgrade the test database first (SchemaChange).`,
    Chris: `11.17 first: 21369 (Sync Tool; Joe does its merge), then 20260's documentation. Then 19065's test (11.18). Thank you for 22014's test: it is back with Ian for a fix. Then Allens: 7563's test (Sync Tool); Ian does its merge.`,
    Christopher: `19860 passed at 08:57 on Thursday, but its merge task, "Merge and compile once tested" (Joe's), is still To Do. Move it to Ready to Start so it reaches Joe. Then 14913's documentation.`,
    Sam: `11.17 first: 18998's test (read the query first, because its review has no reviewer) and two pages. Then 11.18: the file format with Pacifica on 18435 (David's test waits on it) and 18639's page. Then 20661's re-test (11.19), which is Ready.`,
    Ben: `11.17 first: 16209 (Smiths) and 19760. Then the 11.18 pages, including 15210's once David has tested it. Then Next release: 20570's test is ready; 20572's waits on Joe's review.`,
    Harrison: 'One documentation task: 21618 (BAW).',
    Charlie: 'One documentation task: 22147 (BAW, 11.18), Tradeplace Batch Refresh. David passed it on Wednesday and Joe completed its pull request.',
    Pinder: 'First, the preliminary test of 21742, Stock Bins and Bin Count (Next release). Then 22110\'s documentation (WAS picking bins and trays).'
  },
  tiles: [
    { who: 'Joe', label: 'Joe', n: `1 + ${rev('Joe').filter(r => r.card !== 22413).length}`, what: `the 1119 → 1120 merge-up · then ${rev('Joe').filter(r => r.card !== 22413).length} reviews, ${hours(revMins('Joe', r => r.card !== 22413))} h estimated, 20572 first (Ben waits) · 18785's coding · both called-out blockers cleared this morning`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · 21820 and EWS are both ready now`, bind: true },
    { who: 'Ian', label: 'Ian', n: String(2 + ianMerges + ianRev.length), what: `22014's fix · 21477's pull request · ${ianMerges} merges · ${ianRev.length} reviews (${ianConfList.length} in conflict, ${ianUnest.length} others unestimated) · today until 15:30, then Mon 19 and Tue 20 · see decision 1` },
    { who: 'Rupert', label: 'Neil (not in)', n: String(neilRev), what: `reviews wait until Monday · so do 20035's ready merge (11.19, SchemaChange) and the answer to 22487's Queries 22599` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phTo1118} pull requests still target 1118, the old schema branch` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Afternoon refresh</b>: asked for at about 14:30 on Friday, so that Ian has work for the rest of today and for his extra days, Mon 19 and Tue 20. It replaces the 00:05 page for the rest of Friday, from data read at 14:28–14:33. Since 00:05, as the board shows it: Joe merged 1119 → 1120 at 09:28, reviewed 21580, 21820, 21781 and 22413, merged 1119 into EWS's branch, re-targeted PR 3578 at 1119 and completed 1218 through its Merge task. Ian did all of 21988's tasks, reviewed 16194, 1280 and fourteen Next-release cards, and completed 1280's PR 3634. David passed 22487, 7868, 1242, 1280, 1218, 16194 and 17445, and sent 22014 back via Chris's failed test. Cocoder reserved 22214's schema steps on 1119 and removed 22452 (HR Analytics).`,
    '<b>Applied</b>: two cards stay above the order: 21820 (Reliant, Next release) and EWS (21405, 11.19). Both are now with David.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    '<b>Applied</b>: working pattern. Friday: Ian 07:00–15:30, David and Joe 09:00–17:30. Neil does not work Fridays. The board shows him on 22110 and 21742 this morning, but he is not planned and nothing waits on him. Ian also works Mon 19 and Tue 20 Oct (extra days), so his list runs on into them. Neil and Ian are both off Mon 26 – Fri 30 Oct.',
    `<b>Applied</b>: the schema branch is now ${RR.schemaBranch} (switched today). New schema steps and shared IDs are reserved there; 22214's 6451–6453 landed at 14:32. Next-release cards still rank after every numbered release, and each one's Merge task chooses its release.`,
    `<b>Applied</b>: no day labels on David's list. It is sized at his measured pace of about ${PACE} estimated minutes a day over his last ten working days (5–16 Oct, ~490). A SchemaChange test says so on its row: upgrade the test database first.`,
    `<b>Expired</b>: the 00:05 page, reviewed from the start of Friday to 14:30. Joe did four of his five expected items (the merge-up and the reviews of 21820, 21580 and 21781) and 1218's merge. The review counts EWS's pull request as not done, because no task closes for it, but git shows Joe merged 1119 into the branch at 10:13. Ian did all eight of his expected items and nine more from later in his list. David's two expected items, 21820 and EWS, waited on Joe until mid-morning. He passed four tests from later in his list (22487, 7868, 1242 and 1218) and three that were not on it at 00:05, because their reviews were still open (1280, 16194 and 17445).`,
    `<b>New flags</b>: at 10:15 Ian closed 21477's Merge task, and the card was set to 11.19. The pull request completed in that same minute was 1280's PR 3634, so 21477's PR 3696 is still an active draft, and the card has no open task. It is on Ian's list below. 1280's code went into 1119 before David's pass at 10:51; his test passed. 21988's Test task was closed by Ian at 08:58, with its other tasks (decision 6). ${phTo1118} Next-release pull requests still target 1118, the old schema branch (decision 13). ${conflicts} pull requests conflict.`,
    '<b>Carried</b>: 18998\'s review has no reviewer (decision 3). 21582\'s Part 2 has no card (decision 4). The board showed nothing from Neil on Thu 8, Mon 12 or Wed 14 Oct (decision 11).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'The called-out cards: 21820 and EWS',
      sub: 'Both sit above the order, and both are now with David. Joe reviewed 21820\'s fix at 09:30, and at 10:13 he merged 1119 into EWS\'s branch and re-targeted its pull request at releases/1119.',
      items: [
        ...trainLive,
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'first', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)}, Field Call Import. Joe reviewed Cocoder's fix of the issue you sent back at 09:30 today. It shows the import line in the email confirmation, in each row's results. On a pass, move its Merge task to Ready to Start for Joe.`,
          why: 'The pull request, PR 3630 (draft), targets releases/1119. The card is Next release, so its Merge task chooses the release after your test.',
          needs: ['21820|Test|David', '21820|Merge|Joe', '!21820|Code Review']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'then', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build. Joe merged releases/1119 into the branch at 10:13 and re-targeted the pull request at 1119, so it no longer conflicts. Cocoder's answer on the card (Thu 8 Oct) lists every setting from scratch; no tenant ID is needed.`,
          why: 'Upgrade the test database first (SchemaChange). The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox (decision 10). Exchange Online has blocked EWS since 1 Oct. On a pass, move its Merge task to Ready to Start for Joe.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17: finish it, ${v17.length} cards`,
      sub: `The only developer work left in 11.17 is 18998's review, and it has no reviewer. What remains is the support testers' work and documentation. 14698 and 18066 were completed on Thursday. 21988 moved to 11.17 today and has only its release note left.`,
      items: [
        {
          id: 'p1-jordan-1117-t16', who: 'Jordan', when: 'first', mins: '',
          what: 'Your two 11.17 tests, in the order shown.',
          why: '14698 is done: you passed it at 12:14 on Thursday and Joe completed PR 3500 at 13:07. 15446 has no pull request, so check what to test on before starting. Ian does 21265\'s merge. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.17'] }],
          needs: ['15446|Test|Jordan', '21265|Test|Jordan', '21265|Merge|Ian', '!14698|Test']
        },
        {
          id: 'p1-chris-1117-t16', who: 'Chris', when: 'first', mins: '',
          what: `Your 11.17 work: 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation. ${REL} 18066 is done: Ian completed it at 13:47 on Thursday.`,
          why: 'Test 21369 on the Sync Tool build. On a pass, move its Merge task to Ready to Start for Joe. 19065\'s test (11.18) comes next.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.17'] }],
          needs: ['!18066|Merge', '21369|Test|Chris', '21369|Merge|Joe', '20260|Documentation|Chris', '19065|Test|Chris']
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
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 3). Read the query on the card before spending the 60 minutes.',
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
      sub: `Next for David after 21820 and EWS: 21183 (merged), 15210 and 21009. 21580's test is unblocked: Joe reviewed the second round at 09:23. 22014 failed Chris's test at 11:48 and is back with Ian. Five 11.18 cards have nothing open but their release note.`,
      items: [
        {
          id: 'p2-ian-22014-t16b', who: 'Ian', when: 'first', mins: 'fix',
          what: `Fix ${W(22014)}, NCompass is not setting marketing consent correctly on web sales (11.18, Priority 1; Sync Tool PR ${ST(3705)}). Chris's test failed at 11:48: the UpdateCustomerConsent call now sends email and postal consent, but NCompass still does not store them. Coding 22621.`,
          why: 'It is the only release-numbered work on your list, so the order puts it first. The card has no open Test task now, so Chris\'s re-test needs one after your fix. Its Merge task (yours) stays To Do until that re-test passes.',
          needs: ['22014|Coding|Ian', '22014|Merge|Ian', '!22014|Test']
        },
        {
          id: 'p2-david-1118-t15', who: 'David', when: 'first', mins: '',
          what: '11.18: merged code first.',
          why: '21183 is already on releases/1118, so a pass closes the card. 15210 is SchemaChange: upgrade the test database first. 21009 (Argos) follows. On each pass of a card with a Merge task, move it to Ready to Start.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          needs: ['21183|Test|David', '15210|Test|David', '21009|Test|David']
        },
        {
          id: 'p2-rupert-rn-t15', who: 'Rupert', when: 'first', mins: '',
          what: `Release notes: the ${rnCards.length} cards whose only open task is the release note. All but 21988 are drafted; accept and close those.`,
          why: `${W(21988)} (11.17, Sync Tool, NCompassSync not removing assigned categories) is new: Ian closed its other tasks this morning, and its release note has no draft and is still To Do. ${W(21257)} (11.18, arrears letter counts) went in through PR ${P(3704)}. 21804, 21811, 21813 and 21816 are BAW Sale window cards that Joe completed into releases/1118 on Thursday morning (PR ${P(3703)}).`,
          queueFrom: ['rn', null],
          needs: ['21257|Update release notes|Rupert', '21804|Update release notes|Rupert', '21813|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'then', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH}, Service Job AI Summary. Daniel's test failed on Thu 8 Oct because closed or cancelled jobs show. His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t16', who: 'Duncan', when: 'then', mins: '',
          what: `Then 11.18: ${REL} 18620 (merged, in progress) and ${REL} ${SCH} 19744 (in progress), then the pages. ${REL} ${SCH} ${W(21580)}'s test is unblocked: Joe reviewed Cocoder's second round at 09:23 today.`,
          why: '19744 and 21580 carry SchemaChange: upgrade the test database first. 21580\'s schema steps 6446–6449 are on 1118 and 1119. On a pass, move the card\'s Merge task to Ready to Start for Neil.',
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
          id: 'p2-charlie-22147-t15', who: 'Charlie', mins: 'doc',
          what: `Documentation: ${BAW} ${W(22147)}, Tradeplace Batch Refresh (11.18). David passed it on Wednesday and Joe completed its pull request.`,
          queueFrom: ['others', 'Charlie Reeves', { ver: ['11.18'] }],
          needs: ['22147|Documentation|Charlie', '!22147|Test']
        },
        {
          id: 'p2-jordan-1118-t16b', who: 'Jordan', when: 'then', mins: '',
          what: `Then 11.18: 14913 (Sync Tool PR ${ST(3501)}; Joe does its merge).`,
          why: '22014 (marketing consent) is no longer on your list: Chris tested it at 11:48, it failed, and the fix is with Ian.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          needs: ['14913|Test|Jordan', '14913|Merge|Joe', '!22014|Test', '22014|Coding|Ian']
        },
        {
          id: 'p2-chrisli-t15', who: 'Christopher', when: 'first', mins: '',
          what: `11.18: ${W(19860)} ${SCH} passed at 08:57 on Thursday. Move its merge task ("Merge and compile once tested", Joe's) from To Do to Ready to Start, then do 14913's documentation.`,
          why: 'Under test, then merge, the tester\'s pass is what puts the merge on the developer\'s list. Until it is Ready, 19860 is on nobody\'s list.',
          queueFrom: ['others', 'Christopher Li', { ver: ['11.18'] }],
          needs: ['19860|Merge|Joe', '!19860|Test', '14913|Documentation|Christopher']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.19 and 11.20: then these, ${v19.length + v20.length} cards`,
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number. Today 1218 had its release chosen at the merge and went into 1120, and 1280 went into 1119. 21477 was set to 11.19 at its merge, but its pull request is still open.',
      items: [
        {
          id: 'p3-ian-21477-pr-t16', who: 'Ian', when: 'after 22014', whenCls: 'soft', mins: '~15m',
          what: `Complete ${W(21477)}'s pull request, ${P(3696)} (draft, into releases/1119). Basil Knipe: Sales Enquiry not defaulting to the Items tab.`,
          why: 'At 10:15 your Merge task for 21477 (22263) was closed and the card was set to 11.19, but the pull request completed in that same minute was 1280\'s PR 3634. PR 3696 is still active, so 21477\'s code is not in 1119. The card has no open task left, so nothing else puts this on anyone\'s list. David passed it on Thursday at 12:26.',
          needs: ['!21477|Merge', '!21477|Test']
        },
        {
          id: 'p3-ian-merges-t16b', who: 'Ian', when: 'then', whenCls: 'soft', mins: '',
          what: 'Merges ready to complete: tested today, waiting on you.',
          why: '1280: PR 3634 is already in releases/1119 (completed at 10:15, before David\'s pass at 10:51), so close the Merge task and nothing else. 16194 is SchemaChange: confirm its migration step is on releases/1119 before completing. David found two trunking-route issues while testing it, and they are separate from this merge. 1242 (PR 3668 → 1120), 7868 and 17445 (PRs 3285 and 3304 → 1119) are Next-release cards: choose the release, re-target the pull request if need be, and set the Coding Version. A merge is minutes; a conflict is not.',
          queueFrom: ['merges', 'Ian'],
          needs: ['1280|Merge|Ian', '16194|Merge|Ian', '1242|Merge|Ian', '7868|Merge|Ian', '17445|Merge|Ian', '!1280|Test', '!16194|Test']
        },
        {
          id: 'p3-david-rel-t16', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: '14780, 17544, 14024, 1261 and 20100 (11.19) and 19970, 20725, 22159, 21050 and 21052 (11.20) are already on their release branches, so a pass closes the card. 14453\'s code has been on releases/1118 since 8 Oct (decision 14). EWS is in P0, not here. You tested 22487 at 08:48; Neil\'s answer to Queries 22599 is still open (decision 7). The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }], exclude: [21820, 21405],
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David', '15660|Test|David', '!20035|Test', '!22487|Test', '22487|Queries|Neil']
        },
        {
          id: 'p3-david-21472-t14', who: 'David', when: 'then', mins: 'check',
          what: `${W(21472)}, Stock Move for Bins (11.19): <em>Verify expected behaviour</em> is yours (moved to you on Tuesday). Its test is closed, and the code is on 1118, 1119 and 1120.`,
          needs: ['21472|Verify|David', '!21472|Test']
        },
        {
          id: 'p3-sam-20661-t16', who: 'Sam', when: 'then', mins: 're-test',
          what: `Re-test ${SCH} ${W(20661)}, Similar solved Service Jobs (11.19): Joe reviewed Cocoder's fix for the fault you raised at 13:19 on Thursday, so your Test task is Ready. The fix also carries Bug 22568 (the job window going behind other windows).`,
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
      sub: 'These come after every numbered release. BAW, Reliant, Smiths and Allens cards that already have a pull request come first, by their Priority field, then the rest by the 5 Oct keys. Each card\'s release is chosen at its Merge task, after the test. A new Next-release pull request targets releases/1119, the schema branch since today. Neil\'s reviews here wait until Monday.',
      items: [
        {
          id: 'nr-joe-reviews-t16b', who: 'Joe', when: 'then', mins: '',
          what: `Your Next-release reviews: ${SCH} 20572 first, then 22383 (in progress), 19861 and 14641.`,
          why: '20572 (Engineer Coverage Rules) is estimated at fifteen hours, and Ben\'s test is already Ready behind it. 19861\'s pull request conflicts. You reviewed 21820, 21781 and 22413 today (22413 at 14:29, after this page\'s data was read, so it is left off).',
          queueFrom: ['reviews', 'Joe', { ver: PH }], exclude: [22413],
          needs: ['20572|Code Review|Joe', '20572|Test|Ben', '22383|Code Review|Joe', '!21781|Code Review', '!21820|Code Review']
        },
        {
          id: 'nr-joe-18785-t14', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)}, Programmatic PDF995 Checks (Next release). Cocoder's draft is PR ${P(3679)}.`,
          needs: ['18785|Coding|Joe']
        },
        {
          id: 'nr-joe-queries-t16', who: 'Joe', mins: 'answers',
          what: 'Queries on your cards: 7370 (Xero pre-export validation), then 22444 (documenting the schema step ledger for Support).',
          why: '21781\'s query was answered on Thursday, and 18446\'s became a test that David closed at 16:06.',
          needs: ['7370|Queries|Joe', '22444|Queries|Joe', '!21781|Queries', '!18446|Queries']
        },
        {
          id: 'nr-ian-reviews-t16b', who: 'Ian', when: 'then', mins: '',
          what: `Your Next-release reviews, in the order shown: ${ianRev.length} left after the sixteen you did today.`,
          why: `${ianConfList.length} of these pull requests conflict (${ianConfList.join(', ')}; NEEDS REBASE): ask for a rebase before reviewing, rather than reviewing twice. PR 3603 now carries six Task Calendar cards (21519–21524; you reviewed 21518 at 12:49), and one review covers them all. 16934 shares PR 3308 with 16933, which you reviewed at 14:22. Only ${ianEst.length} of these carry an estimate (${sum(ianEst, 'cr')} minutes), so the list may run out before Tuesday: decision 1.`,
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          needs: ['21519|Code Review|Ian', '18939|Code Review|Ian', '22488|Code Review|Ian', '!14766|Code Review', '!21749|Code Review', '!21518|Code Review', '!16933|Code Review']
        },
        {
          id: 'nr-ian-allens-t15', who: 'Ian', when: 'then', mins: '',
          what: `${ALL}: ${W(22526)}, BigCommerce pre-order listings (do not enable Product Tracking on stock updates). Its coding is with you and still To Do. ${W(7563)}'s Merge task reads Ready to Start, but it is NOT YET: Chris has not tested 7563.`,
          why: '20318\'s review and merge closed on Wednesday at 15:46, and 22113\'s post-test merge into the 20318 branch closed on Thursday at 09:21. The Allens cards carry no runway version, so this item is placed by hand (decision 2).',
          needs: ['22526|Coding|Ian', '7563|Merge|Ian', '7563|TESTING|Chris', '!20318|Code Review', '!22113|Post Test']
        },
        {
          id: 'nr-ian-18296-t14', who: 'Ian', when: 'then', mins: 'coding',
          what: `Agreement Wizard, ${W(18296)}: the combined check of the fix round (in progress), repairing the data written before it, and re-wording the "HP - Next Payment Due Default Day Of Month" setting.`,
          why: 'It has no release number and no customer tag, so it sits in tier 2. David\'s test (Ready) waits on your review and Neil\'s coding.',
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian', '18296|Test|David']
        },
        {
          id: 'nr-david-tests-t16', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: the BAW cards with a pull request first.',
          why: '21708 (BAW, Priority 1) leads. Its pull request is in conflict, so check which build carries it before starting; Neil, its developer, is in on Monday. BAW 21781 joined at 09:58, after Joe\'s review. Ian\'s reviews today added 1291, 14766, 16166, 16669, 16933, 16934, 19014, 21518, 21749, 22411, 22524 and 5954. On 1291, your own task 22624 (Error on using Text Contains search) is also open. 18296 is blocked behind Ian\'s review and Neil\'s coding.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21820],
          needs: ['21708|Test|David', '21781|Test|David', '22220|Test|David', '1291|Test|David', '1291|Error on using|David', '21749|Test|David', '!1218|Test']
        },
        {
          id: 'nr-rupert-t14', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews: 21986 (in conflict) and 22273.',
          why: '22452 (HR Analytics) was removed by Cocoder at 08:41 today, so it leaves this list, although its Code Review task is still open on the removed card.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert', '22452|Code Review|Rupert']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t16', who: 'Ben', when: 'then', mins: '',
          what: `Next release: ${BAW} 20570's test is ready now (Neil withdrew his review on Thursday at 13:06). ${BAW} ${SCH} 20572's test waits on Joe's review. Then 18224 and 21024.`,
          queueFrom: ['others', 'Ben Barter', { ver: PH }],
          needs: ['20570|Test|Ben', '!20570|Code Review', '20572|Test|Ben', '20572|Code Review|Joe', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t14', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release: 21057\'s documentation, 20013\'s guide and the query on 20034.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          needs: ['21057|Documentation|Duncan']
        },
        {
          id: 'nr-sam-t14', who: 'Sam', when: 'then', mins: '',
          what: `Next release: the spec review on ${BAW} 20828 (Next Allowed Stock Location Scan).`,
          queueFrom: ['others', 'Sam Newsome', { ver: PH }],
          needs: ['20828|Spec Review|Sam']
        },
        {
          id: 'nr-jordan-t16', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release: 5898\'s test (GLM customer sync; merged), 14801\'s test (Ian reviewed it on Thursday at 13:39), then 3355\'s notes.',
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
          what: `${ALL}: ${W(22024)} Changes to Out of Stock Listings, its documentation (your test passed on Wednesday at 14:28); ${W(19878)} Pre-Order Items, its documentation; and ${W(16438)} variant options on BigCommerce used items, the query.`,
          why: 'None has an active pull request, so they rank in tier 2, after your numbered-release work.',
          needs: ['22024|Documentation|Daniel', '19878|Documentation|Daniel', '16438|Queries|Daniel', '!22024|Testing']
        },
        {
          id: 'nr-pinder-21742-t15', who: 'Pinder', when: 'first', mins: '',
          what: `Preliminary test: ${W(21742)}, Stock Bins and Bin Count (Next release). Neil raised it on Thursday at 11:28, after his review.`,
          why: 'David\'s full test of the card stays To Do behind it. Neil\'s schema step 6450 for this card (StockBinContents.LastCountedQty) is on 1118 and 1119, so upgrade the test database first.',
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
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict. Each code pull request is completed by its Merge task after the test, so this list shrinks as tests pass, not as reviews finish. Neil's task-detail chain (3336 → 3341 → 3342 → 3343 → 3344, reviewed bottom-up) waits for him on Monday.`,
      items: [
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
      q: 'Ian also works Mon 19 and Tue 20 Oct, and his list may not fill them. What should he take next?',
      c: `His list now holds 22014's fix (11.18, unestimated), 21477's pull request, ${ianMerges} ready merges and ${ianRev.length} Next-release reviews. ${ianConfList.length} of those reviews (${ianConfList.join(', ')}) conflict and cannot be reviewed until rebased. Six of them share one pull request (3603), and only ${ianEst.length} carry an estimate, ${sum(ianEst, 'cr')} minutes between them. With Agreement Wizard 18296 (open-ended coding) and Allens 22526 (coding To Do, card still New), that is roughly one working day, not the two and a half he has. Every candidate below is Cocoder's pull request, so none is the reviewer's own code. Nothing has been reassigned. (a) Neil's reviews: Neil works Mon–Thu with ${neilRev} reviews, about ${hours(revMins('Neil'))} hours estimated. Standalone ones Ian could take are BAW 19304 (Additional Reports, 300m) and BAW 21057 ${SCH} (SLAM labels, 360m), which head Neil's list, then 20620 (30m), 20034 (60m), 17606 and 22606 (unestimated; 22606 was raised today). The Anywhere chain 20101–20107 / 20124–20126 stays with Neil: it is stacked, and most of it conflicts. (b) Joe's reviews: 14641 (Purchase Export, 240m). (c) Rupert's reviews: 22138 (11.20, so tier 0, 30m, no pull request) and 22273. (d) Coding: 20653's fix (11.18, SchemaChange, Rupert's coding task; Daniel's test failed on 8 Oct), or 18785 (PDF995, Joe's coding, which has sat on his list for three days without moving). (e) The four cards Cocoder proposed today, not yet raised: two trunking-route bugs found while testing 16194, multi-box items in ordinary picking jobs, the full-text fallback for 1291's Text Contains search, and adding NCompassLib.Tests to the release pipeline. The page leaves Ian's list as the board has it.`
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
      c: '12937: the Test task (19824), assigned to David, was closed by Ian at 15:12 on Thursday with no comment, a minute before he completed PR 3287 into releases/1119. 21988 (Sync Tool, now 11.17): Ian closed its Test task (22591, assigned to Jordan) at 08:58 today, along with its Coding, Code Review and Compile tasks, between 08:56 and 09:14, with no comment and no linked pull request. Only its release note is left. Neither shows as outside the chain, because neither card has an open Merge task, but the board shows no tester\'s pass on either. Asking the tester to re-test would restore the chain; accepting them leaves the closures as they are. Nothing is written from here.'
    },
    {
      q: '22487 is in releases/1120, and Neil has not yet answered whether goods in should record a location when the Stock Locations module is off. Keep it in 1120?',
      c: 'Neil completed PR 3726 into releases/1120 at 11:38 on Thursday, before David\'s test, and the card\'s Merge task was removed. David tested it at 08:48 today: "Items are being stored here. Can\'t disable the module but location appears to be getting applied regardless of configs." That is the behaviour Cocoder\'s Queries 22599 asks Neil to confirm. PR 3726 writes [Goods In Holding] for every Fully Tracked item booked in without a location, whatever "Stock Locations Enabled" says, and that affects the stock mop and picking jobs on module-off sites. Neil is in on Monday. Leaving it in costs nothing until 11.20 is released. If the answer is "no location when the module is off", the fix goes onto 1120 as well. Nothing is written from here.'
    },
    {
      q: '20035\'s merge is ready, but Neil is not in until Monday. Wait, or let another developer complete it?',
      c: `David passed 20035 (Goods In label copy configuration, 11.19, SchemaChange) at 14:58 on Thursday, and its Merge task 22153 (Neil's) went to Ready to Start. Its pull request, ${P(3680)}, is still a draft into releases/1119. Waiting costs one working day, and nothing waits on it. Ian has the time (decision 1), but a SchemaChange merge on someone else's card is the developer's call. The page leaves it with Neil.`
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
      q: 'The board shows nothing from Neil on Wednesday 14 Oct, as on Monday 12 and Thursday 8. Was he away?',
      c: 'On each of those days he closed or raised no task, completed no pull request and pushed no commit, and all of those are normally part of his day. On Tuesday 13 and Thursday 15 he did reviews and completed pull requests. Today, a Friday he does not normally work, the board shows him raising tasks on 22110 and 21742 and reviewing 22110. If his pattern has changed, recording it in the steering stops the page leaving him off.'
    },
    {
      q: '22219 (BAW) has its pull request in the NCM repository. Should it count as at pull-request stage?',
      c: 'Tier 1 needs an active pull request, and the export reads only NCompass pull requests. So 22219 (Filter for cancelled field calls, NCM PR 3707) ranks in tier 2 on David\'s list. Counting pull requests in every repository would move it up with the other BAW cards. Until then it stays where the export puts it.'
    },
    {
      q: `The schema branch moved to ${RR.schemaBranch} today. ${phTo1118} Next-release pull requests still target releases/1118. Re-target them?`,
      c: `Of ${phPrs.length} Next-release pull requests, ${phOn1119} target 1119, ${phTo1118} target 1118 and ${phLater} target 1120 or 1121; the rest are stacked on feature branches. The ${phTo1118} into 1118 (including BAW 21781, 20572, 22383, 22488 and today's 22606, PR 3735) were opened while 1118 was the schema branch. Each Merge task chooses the release and re-targets the pull request then, so they can stay as they are. A card released into 11.18 would ship before 11.19, and one that needs a 1119 schema step cannot go there. A pull request into 1120 or 1121 can only be released into that branch or later. The page changes nothing.`
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. Ian reviewed it on Thursday 15 Oct at 09:13, and David\'s test is Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted. Testing it now against 1118 would lift it above the order. Leaving it waits until David reaches 11.20, in about ' + days(relMins) + ' days at his pace.'
    }
  ],
  footer: `Friday afternoon refresh, published at about ${BUILT} on Friday 16 Oct 2026; it replans the rest of Friday and Ian's Mon 19 and Tue 20. Read from Azure DevOps and the repository at 14:28–14:33: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. "Merged" means a completed pull request into a release branch, with none still open into the card's own release. The SchemaChange tag marks a card whose branch carries a database schema step. SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task is in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};


fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length}`);
