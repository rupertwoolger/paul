// Friday 16 Oct 2026 - Thursday's evening refresh (cron 18:03), which fired late at ~00:05 on Friday, so it plans
// all of Friday. Neil does not work Fridays; Ian (07:00-15:30), David and Joe (09:00-17:30) are in. Priority order of
// 14 Oct unchanged. Since the 11:59 data: Joe reviewed 21580 (and sent it back to Cocoder with task 22586), 20661 and
// 21791, completed 21619 (PR 3641), 14698 (PR 3500) and 21791 (PR 3665) through their Merge tasks, answered 21781's query
// and merged 1117 -> 1118 -> 1119 at 13:14-13:16 (not on into 1120); Ian reviewed 14801, 1184, 1242, 1218, 7868 and 12937,
// completed 18066 (Sync Tool PR 3428) and 12937 (PR 3287); David passed 20035, 21791, 18446 and 21477; Neil removed his
// 20570 review. Overnight Cocoder finished 21820's send-back, 21580's second round, 1280's validation tasks and 21781's
// code, raising reviews 22597, 22598, 22595 and 22601 (draft PR 3734), and Queries 22599 for Neil on 22487.
// Day review of the 12:15 plan: --from 12:15 with --now. Every hand-written claim carries `needs`.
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
const BUILT = process.argv[2] || '00:05';   // Thursday's 18:03 job, fired late on Friday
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
// release-numbered and actually workable today: EWS waits on Joe's PR, 22487 waits on Neil's answer to 22599 (Monday)
const relMins = sum(ready.filter(t => !isPH(t) && ![21405, 22487].includes(t.card)), 'mins');
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60);
const rev = w => D.reviews[w] || [];
const revMins = (w, f = () => true) => sum(rev(w).filter(f), 'cr');
const conf = r => r.pr && r.pr.merge === 'conflicts';

// cards whose version changed since the midday snapshot (the Merge task writes the release)
const prevVer = new Map(PREV.map(c => [c.id, c.fields['Custom.CodingVersion']]));
const chosen = openCards.filter(c => prevVer.get(c.id) === PH && /^\d+\.\d+$/.test(c.fields['Custom.CodingVersion'] || ''));
if (chosen.length) console.log('release chosen since midday: ' + chosen.map(c => c.id + '->' + c.fields['Custom.CodingVersion']).join(', '));
const moved = { length: 114 };   // 11.18-11.20 -> Next release on 12-13 Oct, measured by the 09:45 run on 14 Oct
const phIds = new Set(vNext.map(c => String(c.id)));
const phPrs = D.prs.filter(p => String(p.wi || '').split(',').some(w => phIds.has(w)));
const phPrsOld = phPrs.filter(p => /^releases\/11(19|20|21)$/.test(p.tgt)).length;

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
    id: `p0-joe-train-${s.from}-${s.to}-t16`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${s.from === '1119' && sch[1119] !== sch[1120] ? `1120 is still missing schema steps ${sch[1120]}–${sch[1119] - 1} (Cocoder's four for 21580 and Neil's 6450 for 21742): lngDatabaseSchemaVersion reads ${sch[1120]} on 1120 against ${sch[1119]} on 1119. You merged 1117 → 1118 → 1119 on Thursday at 13:14–13:16, but not on into 1120, and 21619, 12937 and 21791 have since gone into 1119 as well. ` : ''}Keep every schema step and setting number as the older branch has it.`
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
  mastDate: `Fri 16 Oct · Thursday's evening refresh, run late at ${BUILT} on Friday · Neil is not in today (he does not work Fridays)`,
  thesis: `<strong>Friday is Joe's day: every called-out item and both new customer reviews sit with him.</strong> Overnight, Cocoder finished the fix David sent back on Reliant 21820, so it now needs Joe's review before David can re-test it. EWS's pull request 3578 still needs re-targeting and its conflicts cleared, and it has been on his list since Friday 9 Oct. Reliant 21580 (11.18, SchemaChange) is back for a second review, after Joe sent the first round back on Thursday. Duncan's test waits on it. BAW 21781 has new code to review (draft PR 3734). Before any of that, 1120 is ${train.find(s => s.to === '1120') ? train.find(s => s.to === '1120').n : 0} commits behind 1119 and still lacks schema steps ${sch[1120]}–${sch[1119] - 1}. <strong>Neil is not in.</strong> His ${neilRev} reviews, 20035's ready merge and the answer 22487's test needs (Queries 22599) wait until Monday. <strong>Ian is in until 15:30</strong>, with two 11.19 re-reviews of Cocoder's rounds (16194 and 1280), 21477's merge and new 11.18 Sync Tool coding (21988). David has about ${hours(relMins)} hours of release-numbered tests he can start, about ${days(relMins)} days at his pace.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. David has about ${hours(relMins)} hours of release-numbered tests he can start today: 21183, 15210 and 21009 in 11.18, then 11.19 and 11.20. That is about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day, so he reaches the BAW Next-release tests late next week. EWS waits on Joe's pull request, and 22487 waits on Neil's answer, so neither is counted. ${mergeTasks.length} Merge tasks are open, and ${readyMerges.length} are ready to complete: 21477 (Ian, Next release) and 20035 (Neil, 11.19, SchemaChange), which waits for Neil on Monday. On Thursday, 21619, 21791 and 12937 had their release chosen at the merge and went into 1119; 14698 went into 1117 and 18066 into the Sync Tool's 11.17. The 12:15 plan was reviewed from 12:15 to the end of Thursday. The morning was reviewed at midday and is not counted again.`,
  notes: {
    Joe: `First, the merge-up: 1119 → 1120 is ${train.find(s => s.to === '1120') ? train.find(s => s.to === '1120').n : 0} commits behind and carries schema steps ${sch[1120]}–${sch[1119] - 1}. Then review Cocoder's fix on 21820 (Code Review 22597); David's re-test waits on it. Then EWS's PR 3578: re-target it at releases/1119 and clear its conflicts so David has a build. Then Reliant 21580's second round (Code Review 22598, after your task 22586); Duncan's test waits on it. Then BAW 21781 (Code Review 22601, draft PR 3734). Then your other Next-release reviews, 18785 and your queries. Thank you for 21580's and 20661's reviews, for 21791's review and merge, and for completing 21619 and 14698 through their Merge tasks. Complete a pull request only from its Merge task, after the tester's pass.`,
    Ian: `In until 15:30. First, the new 11.18 work: 21988's coding (Sync Tool; Jordan raised it at 16:20 on Thursday). Then your two 11.19 reviews, both Cocoder rounds that David asked for: 16194 (Code Review 22579) and 1280 (22595). Then 21477's merge: David passed it at 12:26 on Thursday, so choose the release. Then the Next-release reviews in the order shown, where ${ianConf} pull requests conflict (check the NEEDS REBASE flag first). 7563's merge reads Ready, but Chris has not tested it yet, so leave it. Thank you for 14801, 1218, 1242, 1184, 7868 and 12937, and for 18066's merge. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    David: `21820 and EWS stay on top as soon as Joe has reviewed the fix and re-targeted the pull request. Then 11.18: 21183 (merged), 15210 (SchemaChange) and 21009. Then 11.19 and 11.20, merged code first. 22487 is off today's list: Cocoder answered your question 22593 and raised Queries 22599 for Neil, who is in on Monday. Read that answer, and the one on 22581 (Test Queue, "Request a build"). 22573 (21619's ScheduledDateNum check) was already closed by you at 11:57 on Thursday. Thank you for 20035, 21791, 18446 and 21477. Please put the actual minutes in your closing comments.`,
    Rupert: `Release notes: ${rnCards.length} cards have nothing else open (${rnCards.join(', ')}), all drafted. Then 20653's fix (Daniel's failed test), your review of 22138 (11.20), your Next-release reviews and the guides. 20661's Merge task is yours, after Sam's re-test: Joe reviewed Cocoder's fix at 13:19 on Thursday. Decisions below, including three new ones: 12937's test, 20035's merge with Neil away, and 22487.`,
    Jordan: `11.17 first: 15446 and 21265. 14698 is done: you passed it at 12:14 on Thursday, and Joe completed PR 3500. Then 11.18: 14913 and 22014. Then Next release: 5898 and 14801 (Ian reviewed it at 13:39 on Thursday).`,
    Daniel: `11.17 first: 16310's test, then its documentation and four more pages. Then 11.18: 14731 (Reliant; on a pass, move its Merge task to Ready to Start for Joe). 20653's re-test follows Rupert's fix. Last, Allens: 22024's documentation, 19878's page and the query on 16438.`,
    Duncan: `11.17 first: 18568's test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress). 21580's Test task reads Ready, but Joe reviews Cocoder's second round (22598) first.`,
    Chris: `11.17 first: 21369 (Sync Tool; Joe does its merge), then 20260's documentation. 18066 is done: Ian completed it at 13:47 on Thursday. Then 19065's test (11.18). Then Allens: 7563's test (Sync Tool); Ian does its merge.`,
    Christopher: `19860 passed at 08:57 on Thursday, but its merge task, "Merge and compile once tested" (Joe's), is still To Do. Move it to Ready to Start so it reaches Joe. Then 14913's documentation.`,
    Sam: `11.17 first: 18998's test (read the query first, because its review has no reviewer) and two pages. Then 11.18: the file format with Pacifica on 18435 (David's test waits on it) and 18639's page. Then 20661's re-test (11.19), which is Ready: Joe reviewed Cocoder's fix at 13:19 on Thursday.`,
    Ben: `11.17 first: 16209 (Smiths) and 19760. Then the 11.18 pages, including 15210's once David has tested it. Then Next release: 20570's test is ready (Neil withdrew his review on Thursday); 20572's waits on Joe's review.`,
    Harrison: 'One documentation task: 21618 (BAW).',
    Charlie: 'One documentation task: 22147 (BAW, 11.18), Tradeplace Batch Refresh. David passed it on Wednesday and Joe completed its pull request.',
    Pinder: 'First, the preliminary test of 21742, Stock Bins and Bin Count (Next release), which Neil raised on Thursday at 11:28. Then 22110\'s documentation (WAS picking bins and trays).'
  },
  tiles: [
    { who: 'Joe', label: 'Joe', n: `2 + ${rev('Joe').length}`, what: `the 1119 → 1120 merge-up and EWS's pull request · then ${rev('Joe').length} reviews, ${hours(revMins('Joe'))} h estimated where known, with 21820 (called out), 21580 (Duncan waits) and BAW 21781 new overnight`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered and workable today (about ${days(relMins)} days at his pace) · 21820 and EWS wait on Joe · 22487 waits on Neil (Monday)`, bind: true },
    { who: 'Ian', label: 'Ian', n: String(rev('Ian').length), what: `reviews (two in 11.19, the rest Next release, ${ianConf} in conflict) · 21988's 11.18 coding · 21477's merge · in until 15:30` },
    { who: 'Rupert', label: 'Neil (not in)', n: String(neilRev), what: `reviews wait until Monday · so do 20035's ready merge (11.19, SchemaChange) and the answer to 22487's Queries 22599` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phPrsOld} of ${phPrs.length} pull requests target 1119–1121` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Late refresh</b>: Thursday's 18:03 job ran at ${BUILT} on Friday, so this page plans the whole of Friday 16 Oct from data read at 00:03–00:10. Since the midday data, as the board shows it: Joe reviewed 21580 (sent back to Cocoder with task 22586), 20661 and 21791, completed 21619, 14698 and 21791 through their Merge tasks, answered 21781's query, and merged 1117 → 1118 → 1119. Ian reviewed 14801, 1184, 1242, 1218, 7868 and 12937, and completed 18066 and 12937. David passed 20035, 21791, 18446 and 21477. Neil removed his 20570 review. Overnight, Cocoder finished 21820's fix, 21580's second round, 1280's validation tasks, 16194's change and 21781's code. That raised reviews 22597, 22598, 22595, 22579 and 22601, and Queries 22599 for Neil on 22487.`,
    '<b>Applied</b>: two cards stay above the order: 21820 (Reliant, Next release) and EWS (21405, 11.19).',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    '<b>Applied</b>: working pattern. Friday: Ian 07:00–15:30, David and Joe 09:00–17:30. Neil does not work Fridays, so he has no list today and nothing waits on him. Coming up: Ian also works Mon 19 and Tue 20 Oct, and Neil and Ian are both off Mon 26 – Fri 30 Oct.',
    `<b>Applied</b>: no day labels on David's list. It is sized at his measured pace of about ${PACE} estimated minutes a day over his last ten working days (2–15 Oct, ~490). A SchemaChange test says so on its row: upgrade the test database first.`,
    `<b>Expired</b>: Thursday's 12:15 page. From 12:15 to the end of the day, Joe did three of his five expected items (21580's and 20661's reviews and 21619's merge), plus 21791's review and merge from later in his list. He did not do 21820 or EWS; Cocoder's fix for 21820 landed at 23:54. Ian did both expected items and five more from later in his list. David did 21791, 18446 and 20035 from later in his list, while EWS waited on Joe. Neil withdrew 20570's review and did not reach 19304.`,
    `<b>New flags</b>: 12937's Test task, assigned to David, was closed by Ian at 15:12 with no comment, a minute before he completed PR 3287 through its Merge task (decision 6). 20035's merge is Ready on Neil, who is not in until Monday (decision 7). 22487 now carries Queries 22599 for Neil about goods in with the Stock Locations module off, while its code is already in 1120 (decision 5). ${conflicts} pull requests conflict.`,
    '<b>Carried</b>: 18998\'s review has no reviewer (decision 2). 21582\'s Part 2 has no card (decision 3). The board showed nothing from Neil on Thu 8, Mon 12 or Wed 14 Oct (decision 11).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'The called-out cards: 21820 and EWS',
      sub: 'Both sit above the order, and David can test neither until Joe has done his part. 21820\'s fix is now Cocoder\'s and only needs Joe\'s review. EWS\'s pull request still needs re-targeting, and has been on Joe\'s list since Friday 9 Oct.',
      items: [
        ...trainLive,
        {
          id: 'p0-joe-21820-review-t16', who: 'Joe', when: 'then', mins: 'review',
          what: `<strong>Called out:</strong> review Cocoder's fix on ${REL} ${W(21820)}, Field Call Import (Code Review 22597, raised at 23:54 on Thursday). It shows the import line in the email confirmation, in each row's results, as David asked on Fri 9 Oct.`,
          why: 'David\'s re-test waits on this review. The pull request, PR 3630 (draft), targets releases/1119. The card is Next release, so its Merge task chooses the release after the test.',
          needs: ['21820|Code Review|Joe', '21820|Test|David', '21820|Merge|Joe', '!21820|ProcessSpreadsheet']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~1h',
          what: `${W(21405)} ${SCH} EWS's pull request ${P(3578)}: re-target it at releases/1119 (the card is 11.19), then merge that branch into it to clear the conflicts. It is ${ewsBehind} commits behind 1118.`,
          why: 'David cannot test EWS without a build of this pull request. Exchange Online has blocked EWS since 1 Oct. Keep every schema step and setting number as the release branch has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'when Joe\'s review is in', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)}, Field Call Import, once Joe has reviewed Cocoder's fix of the issue you sent back. On a pass, move its Merge task to Ready to Start.`,
          needs: ['21820|Test|David', '21820|Merge|Joe', '21820|Code Review|Joe']
        },
        {
          id: 'p0-david-ews-t09', who: 'David', when: 'when the build exists', whenCls: 'soft', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build only. Cocoder's answer on the card (Thu 8 Oct) lists every setting from scratch; no tenant ID is needed.`,
          why: 'The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox (decision 10).',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17: finish it, ${v17.length} cards`,
      sub: `The only developer work left in 11.17 is 18998's review, and it has no reviewer. What remains is the support testers' work and documentation. 14698 and 18066 were completed on Thursday.`,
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
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 2). Read the query on the card before spending the 60 minutes.',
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
      sub: `Next for David: 21183 (merged), 15210 and 21009. 21580's test waits on Joe's second review. 21988 is new: a Sync Tool fix Jordan raised on Thursday. Five 11.18 cards have nothing open but their release note.`,
      items: [
        {
          id: 'p2-joe-21580-review-t16', who: 'Joe', when: 'after 21820 and EWS', whenCls: 'soft', mins: '90m',
          what: `Review Cocoder's second round on ${REL} ${SCH} ${W(21580)}, Purchase External Carrier Shipping Via Amazon API (11.18), PR ${P(3657)}: Code Review 22598, raised at 23:54 on Thursday.`,
          why: 'You sent the first round back at 15:10 with task 22586 (show the purchase request on the test form and remove the fields it does not need), and Cocoder finished it overnight. It is the oldest release-numbered review on any list. Duncan\'s Test task already reads Ready to Start, but it waits on this review. Schema steps 6446–6449 are on 1118 and 1119. Neil does the merge after Duncan\'s pass.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.17', '11.18'] }],
          needs: ['21580|Code Review|Joe', '21580|Test|Duncan', '21580|Merge|Neil', '!21580|Coding']
        },
        {
          id: 'p2-ian-21988-t16', who: 'Ian', when: 'first', mins: 'coding',
          what: `Coding on ${W(21988)}, NCompassSync Not Removing Assigned Categories (11.18, Sync Tool). Jordan raised its tasks at 16:20 on Thursday.`,
          why: 'It is an 11.18 card, so the order puts it above your 11.19 and Next-release reviews. There is no pull request yet, and its Code Review and Compile tasks have no assignee. David\'s test follows.',
          needs: ['21988|Coding|Ian', '21988|Test|David']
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
          what: `Release notes: the ${rnCards.length} cards whose only open task is the release note. All are drafted; accept and close.`,
          why: `${W(21257)} (11.18, arrears letter counts) went in through PR ${P(3704)}. 21804, 21811, 21813 and 21816 are BAW Sale window cards that Joe completed into releases/1118 on Thursday morning (PR ${P(3703)}).`,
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
          what: `Then 11.18: ${REL} 18620 (merged, in progress) and ${REL} ${SCH} 19744 (in progress), then the pages. ${REL} ${SCH} ${W(21580)}'s test follows Joe's second review.`,
          why: '19744 and 21580 carry SchemaChange: upgrade the test database first. 21580\'s Test task reads Ready to Start, but Cocoder finished a second round overnight and Joe reviews it first (22598). Its schema steps 6446–6449 are on 1118 and 1119. On a pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '21580|Test|Duncan', '19744|Merge|Joe', '21580|Documentation|Duncan', '21580|Code Review|Joe']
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
          id: 'p2-jordan-1118-t15', who: 'Jordan', when: 'then', mins: '',
          what: `Then 11.18: 14913 (Sync Tool PR ${ST(3501)}; Joe does its merge), and 22014, which Ian reviewed on Thursday at 07:10.`,
          why: '22014 (marketing consent on web customers) is Sync Tool PR 3705. Ian does its merge after your pass.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          needs: ['14913|Test|Jordan', '14913|Merge|Joe', '22014|Test|Jordan', '22014|Merge|Ian']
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
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number. 21619, 21791 and 12937 had their release chosen at the merge on Thursday and are now in 1119.',
      items: [
        {
          id: 'p3-ian-rel-reviews-t16', who: 'Ian', when: 'then', mins: '',
          what: `Your two 11.19 reviews, both Cocoder rounds that David asked for: ${SCH} ${W(16194)} KE trunking (Code Review 22579, after his question 22576 at 12:59) and ${W(1280)} email addresses (Code Review 22595, after his validation tasks 22583 and 22584).`,
          why: 'David\'s tests on both are To Do behind these reviews. On each, move the Test task to Ready to Start.',
          queueFrom: ['reviews', 'Ian', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['16194|Code Review|Ian', '1280|Code Review|Ian', '16194|Test|David', '1280|Test|David']
        },
        ...mergeItem('Ian', 'after your 11.19 reviews'),
        {
          id: 'p3-david-rel-t16', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: '14780, 17544, 14024, 1261 and 20100 (11.19) and 19970, 20725, 22159, 21050 and 21052 (11.20) are already on their release branches, so a pass closes the card. 22487 is held back today: Cocoder\'s answer to your question 22593 raised Queries 22599 for Neil, who is in on Monday. 14453\'s code has been on releases/1118 since 8 Oct (decision 9). EWS is in P0, not here. The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }], exclude: [21820, 21405, 22487],
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David', '15660|Test|David', '!20035|Test', '22487|Test|David', '22487|Queries|Neil']
        },
        {
          id: 'p3-david-answers-t16', who: 'David', when: 'then', mins: 'read',
          what: `Cocoder's answers to two of your questions: 22593 on ${W(22487)} (what changes when goods in records a location with the Stock Locations module off) and 22581 on ${W(20050)} (what makes "Request a build" clickable in the Test Queue). Read the comment on each, then close it or reply.`,
          why: '22487\'s test stays off your list until Neil answers 22599 on Monday. 22573 (21619\'s ScheduledDateNum check) is already closed.',
          needs: ['22487|With the Stock|David', '20050|What makes|David', '22487|Queries|Neil']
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
      sub: 'These come after every numbered release. BAW, Reliant, Smiths and Allens cards that already have a pull request come first, by their Priority field, then the rest by the 5 Oct keys. Each card\'s release is chosen at its Merge task, after the test. Neil\'s reviews here wait until Monday.',
      items: [
        {
          id: 'nr-joe-21781-t16', who: 'Joe', when: 'then', mins: '25m',
          what: `Review ${BAW} ${W(21781)}, Routing Pins Visibility: Cocoder's code after you answered its query at 13:04 on Thursday. Code Review 22601, draft PR ${P(3734)} into releases/1118 (the schema branch).`,
          why: 'A BAW card at pull-request stage with Priority 2, so it is the first of your Next-release reviews. David\'s test follows, and its Merge task (yours) chooses the release.',
          needs: ['21781|Code Review|Joe', '21781|Test|David', '21781|Merge|Joe', '!21781|Queries']
        },
        {
          id: 'nr-joe-reviews-t16', who: 'Joe', when: 'then', mins: '',
          what: `Your other Next-release reviews: ${SCH} 20572 first, then 22383 (in progress), 22413, 19861 and 14641.`,
          why: '20572 (Engineer Coverage Rules) is estimated at fifteen hours, and Ben\'s test is already Ready behind it. 19861\'s pull request conflicts. 21820 is in P0 and 21781 is above.',
          queueFrom: ['reviews', 'Joe', { ver: PH }], exclude: [21820, 21781],
          needs: ['20572|Code Review|Joe', '20572|Test|Ben', '22383|Code Review|Joe', '22413|Code Review|Joe']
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
          id: 'nr-ian-reviews-t16', who: 'Ian', when: 'then', mins: '',
          what: 'Your Next-release reviews, in the order shown. 14801, 1218, 1242, 1184 and 7868 were done on Thursday afternoon.',
          why: `${rev('Ian').filter(r => isPH(r) && conf(r)).length} of these pull requests conflict (NEEDS REBASE): ask the developer for a rebase before reviewing, rather than reviewing twice. PR 3603 carries seven Task Calendar cards (21518–21524), and one review covers them all.`,
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          needs: ['14766|Code Review|Ian', '21749|Code Review|Ian', '!14801|Code Review', '!1218|Code Review', '!7868|Code Review']
        },
        {
          id: 'nr-ian-allens-t15', who: 'Ian', when: 'then', mins: '',
          what: `${ALL}: ${W(22526)}, BigCommerce pre-order listings (do not enable Product Tracking on stock updates). Its coding is with you and still To Do. ${W(7563)}'s Merge task reads Ready to Start, but it is NOT YET: Chris has not tested 7563.`,
          why: '20318\'s review and merge closed on Wednesday at 15:46, and 22113\'s post-test merge into the 20318 branch closed on Thursday at 09:21. The Allens cards carry no runway version, so this item is placed by hand (decision 1).',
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
          why: '21708 (BAW, Priority 1) leads. Its pull request is in conflict, so check which build carries it before starting; Neil, its developer, is in on Monday. 1218, 1242, 1184 and 7868 joined after Ian\'s reviews on Thursday afternoon. 18296 is blocked behind Ian\'s review and Neil\'s coding.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21820],
          needs: ['21708|Test|David', '22220|Test|David', '17704|Test|David', '22414|Test|David', '1218|Test|David', '!21791|Test']
        },
        {
          id: 'nr-rupert-t14', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews: 22452, 21986 and 22273.',
          why: '22414\'s Queries task was closed by Joe on Thursday at 11:33, and Ian reviewed the card at 11:35.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['22452|Code Review|Rupert', '21986|Code Review|Rupert', '22273|Code Review|Rupert', '!22414|Queries']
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
      q: '22487 is in releases/1120, and Cocoder now asks Neil whether goods in should record a location at all when the Stock Locations module is off. Keep it in 1120, or back it out until that is answered and David has tested it?',
      c: 'Neil completed PR 3726 into releases/1120 at 11:38 on Thursday, before David\'s test, and the card\'s Merge task was removed rather than closed. At 16:24 David asked (22593) what changes for a site with the module off. Cocoder\'s answer raised Queries 22599 for Neil. PR 3726 now writes [Goods In Holding] for every Fully Tracked item booked in without a location, whatever "Stock Locations Enabled" says. Nothing on the card records agreement to that, and it affects the stock mop and picking jobs on module-off sites. Neil is in on Monday. Leaving it in costs nothing until 11.20 is released. If the answer is "no location when the module is off", the fix goes onto 1120 as well. The page keeps David\'s test off his list until then. Nothing is written from here.'
    },
    {
      q: '12937\'s Test task was closed by Ian, a minute before he completed its pull request. Count it as tested?',
      c: 'The Test task (19824) was assigned to David. Ian closed it at 15:12 on Thursday with no comment, three minutes after his own review, and completed PR 3287 (Shipping Option web description, 11.19) through its Merge task at 15:13. The day review does not list it as outside the chain, because the Merge task was closed. But the board shows no tester\'s pass. The code is in releases/1119. Asking David to re-test it on a 1119 build would restore the chain; accepting it leaves the closure as it is. Nothing is written from here.'
    },
    {
      q: '20035\'s merge is ready, but Neil is not in until Monday. Wait, or let another developer complete it?',
      c: `David passed 20035 (Goods In label copy configuration, 11.19, SchemaChange) at 14:58 on Thursday, and its Merge task 22153 (Neil's) went to Ready to Start. Its pull request, ${P(3680)}, is still a draft into releases/1119. Waiting costs one working day and nothing waits on it: 11.19 is not being released today. Handing it to Joe or Ian adds a SchemaChange merge to a day that is already Joe's constraint. The page leaves it with Neil.`
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks. Remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling and raised the generated task beside it. 14698's pair was closed on Thursday, when Joe completed PR 3500. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. Ian reviewed it on Thursday 15 Oct at 09:13, and David\'s test is now Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted. Testing it now against 1118 would lift it above the order. Leaving it waits until David reaches 11.20, in about ' + days(relMins) + ' days at his pace.'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'The test on Wed 7 Oct was refused by Microsoft Graph with 403 Send As denied. That is a recipient permission granted in the Microsoft 365 admin centre. Cocoder\'s answer covers the NCompass settings, but the mailbox permission is outside NCompass. Exchange Online has blocked EWS since 1 Oct.'
    },
    {
      q: 'The board shows nothing from Neil on Wednesday 14 Oct, as on Monday 12 and Thursday 8. Was he away?',
      c: 'On each of those days he closed or raised no task, completed no pull request and pushed no commit, and all of those are normally part of his day. On Tuesday 13 and Thursday 15 he did reviews and completed pull requests. If he was away, recording it in the steering stops the day review reading his list as planned work left undone.'
    },
    {
      q: '22219 (BAW) has its pull request in the NCM repository. Should it count as at pull-request stage?',
      c: 'Tier 1 needs an active pull request, and the export reads only NCompass pull requests. So 22219 (Filter for cancelled field calls, NCM PR 3707) ranks in tier 2 on David\'s list. Counting pull requests in every repository would move it up with the other BAW cards. Until then it stays where the export puts it.'
    },
    {
      q: `${phPrsOld} Next-release pull requests still target 1119–1121, not ${RR.schemaBranch}. Leave them?`,
      c: `On 12–13 Oct, ${moved.length} cards moved from 11.18–11.20 to Next release. A Next-release card is coded against the schema branch, and its Merge task re-targets the pull request when it chooses the release, so they can stay as they are. But a card that already depends on a 1119 or 1120 change can only be released into that branch or a later one. On Thursday 21619, 21791 and 12937 were all released into 1119 that way. The page treats the rest as Next release and changes nothing.`
    }
  ],
  footer: `Thursday's evening refresh, run late at ${BUILT} on Friday 16 Oct 2026; it plans Friday. Read from Azure DevOps and the repository at 00:03–00:10: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. "Merged" means a completed pull request into a release branch, with none still open into the card's own release. The SchemaChange tag marks a card whose branch carries a database schema step. SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task is in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered excl. EWS and 22487 = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length}`);
