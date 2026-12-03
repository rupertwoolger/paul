// Thursday 15 Oct 2026 - a MIDDAY refresh (~12:15), the second plan today; it replaces the 10:40 page and plans the
// rest of Thursday. Everyone dedicated is in (Neil, Ian, David, Joe). Priority order of 14 Oct unchanged.
// Since the 10:26 data: Ian reviewed 14802, 15660, 1232, 19108 and 22414; Neil reviewed 21742, 20035 and 22487, answered
// 20100's question, merged 1118 -> 1119 at 11:12 (with his own step 6450 for 21742) and completed PR 3726 (22487) into
// 1120 at 11:38 before David's test, its Merge task gone from the board; David passed 21619 (11:58); Chris passed 18066;
// Cocoder finished 21580's changes and 20661's fix, raising Code Reviews 22571 and 22575 for Joe (Tests back to To Do).
// 1120 lacks schema steps 6446-6450. Day review of the 10:40 plan: --from 10:40, no --now.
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
const ALL = "<span class='tag tag-allens'>Allens</span>";
const SCH = "<span class='tag tag-schema'>SchemaChange</span>";
const NONE = ['david', null, { card: -1 }];                  // an empty source: hand-written rows only
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');
const PH = RR.placeholder;

const PACE = 500;   // David: estimated minutes of tests closed per working day, 1 - 14 Oct (actuals.ps1)
const BUILT = process.argv[2] || '12:15';   // midday refresh, the second plan of Thu 15 Oct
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
const relMins = sum(ready.filter(t => !isPH(t) && t.card !== 21405), 'mins');
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60);
const rev = w => D.reviews[w] || [];
const revMins = (w, f = () => true) => sum(rev(w).filter(f), 'cr');
const conf = r => r.pr && r.pr.merge === 'conflicts';
const ianRel = rev('Ian').filter(r => !isPH(r));

// the move to Next release since Friday's snapshot
const prevVer = new Map(PREV.map(c => [c.id, c.fields['Custom.CodingVersion']]));
const movedNow = vNext.filter(c => /^\d+\.\d+$/.test(prevVer.get(c.id) || ''));   // since this morning's plan
if (movedNow.length) console.log('moved to Next release since the morning plan: ' + movedNow.map(c => c.id).join(','));
const movedFrom = { '11.19': 60, '11.20': 50, '11.18': 4 };    // Friday -> this morning, measured by the 09:45 run
const moved = { length: 114 };
const movedText = Object.entries(movedFrom).sort((a, b) => b[1] - a[1]).map(([v, n]) => `${n} from ${v}`).join(', ');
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
    id: `p0-joe-train-${s.from}-${s.to}-t15`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${s.from === '1119' && sch[1119] !== sch[1120] ? `1120 is missing schema steps 6446–6450: Cocoder's four for 21580 (pushed to 1118 at 10:26) and Neil's 6450 for 21742 (11:08). Neil merged 1118 → 1119 at 11:12 but not on into 1120, so lngDatabaseSchemaVersion reads ${sch[1120]} on 1120 against ${sch[1119]} on 1119. ` : ''}Keep every schema step and setting number as the older branch has it.`
      : `No card carries ${dv} yet, so nothing waits on this today; only the pipeline pull request ${P(3676)} and the ancient ${P(2925)} target it.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1118']);

const people = [
  { key: 'Ian', label: 'Ian' }, { key: 'Neil', label: 'Neil' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Charlie', label: 'Charlie', small: true }, { key: 'Pinder', label: 'David P', small: true }
];

// a developer's Ready merges go straight after their reviews - only when there are any (a To Do merge is on nobody's list)
const mergeItem = (who, when) => (D.merges[who] || []).length ? [{
  id: `p2-${who.toLowerCase()}-merges-t14`, who, when, whenCls: 'soft', mins: '',
  what: 'Merges ready to complete — tested, waiting on you.',
  why: 'Each row is a pull request whose test has passed and whose Merge task a tester moved to Ready to Start. A merge is minutes; a conflict is not. A SchemaChange row: confirm the migration step is on the release branch before completing.',
  queueFrom: ['merges', who]
}] : [];

const ianConf = rev('Ian').filter(conf).length;
const ianSendBack = rev('Ian').filter(r => [15660, 1232, 19108].includes(r.card));
const rnCards = (D.rnOnly || []).map(r => r.card);

const N = {
  titleDate: '',
  planDate: '2026-10-15',
  mastDate: `Thu 15 Oct · Midday refresh at ${BUILT}: the second plan today, for the rest of Thursday · everyone is in · Neil is not in tomorrow`,
  thesis: `<strong>Midday refresh: the rest of Thursday.</strong> This replaces the 10:40 plan. <strong>Joe is still the constraint, and his list has grown.</strong> David's fix request on 21820 and EWS's pull request have now sat on it for six working days. Since 10:40 it has gained two reviews that each hold up a tester: Reliant 21580 (11.18, SchemaChange), which Duncan tests, and 20661 (11.19), which Sam re-tests. It has also gained 21619's merge, which David passed at 11:58 and which chooses the card's release. <strong>Ian and Neil have no release-numbered reviews left.</strong> Ian cleared 15660, 1232 and 19108, and Neil cleared 20035 and 22487. So David now has about ${hours(relMins)} hours of release-numbered tests ready, about ${days(relMins)} days at his pace. <strong>One merge broke the chain.</strong> Neil completed PR 3726 (22487) into 1120 at 11:38, before David's test, and its Merge task is no longer on the board. 1120 is also missing schema steps 6446–6450, which reached 1119 at 11:12.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. David has about ${hours(relMins)} hours of release-numbered tests ready: 21183, 15210 and 21009 in 11.18, then 11.19 and 11.20, where this morning's reviews freed 20035, 15660, 1232, 19108 and 22487. That is about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day, so he reaches the BAW Next-release tests next week. ${mergeTasks.length} Merge tasks are open and ${readyMerges.length} are ready to complete: 18066 (Ian, Sync Tool, 11.17) and 21619 (Joe, Next release). 19860 has passed, but its merge task is still To Do. The seven BAW Sale window cards now read 11.18 and are counted there. The 10:40 plan was reviewed from 10:40 onwards. Wednesday was reviewed at 10:40 and is not counted again.`,
  notes: {
    Ian: `Thank you for 14802, 15660, 1232, 19108 and 22414 since 10:30. Nothing with a release number is waiting on your review now. First, 18066's Merge task is Ready: Chris passed it at 11:49, and its Sync Tool PR 3428 into releases/51.11.17 is still a draft. Then 1280: you reviewed it at 08:52, but its Test task is still To Do, so move it to Ready to Start for David. Then the Next-release reviews, in the order shown. ${ianConf} of those pull requests conflict, so check the NEEDS REBASE flag first. 7563's Merge task reads Ready to Start, but Chris has not tested it yet, so leave it. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    Neil: `Thank you for 21742, 20035 and 22487, and for answering 20100's question. You completed PR 3726 (22487) into 1120 at 11:38, before David's test, and its Merge task is no longer on the board (decision 4). You merged 1118 → 1119 at 11:12, but 1119 has not gone on into 1120, so 1120 lacks schema steps 6446–6450; Joe has it as his first item. Next are the BAW Next-release reviews (19304, 20570, 21057), then the rest. You are not in tomorrow (Friday), so nothing on anyone's list waits on you then. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    Joe: `First, the merge-up: 1119 → 1120 is three commits behind, and they carry schema steps 6446–6450. Then David's fix request on 21820, then EWS's PR 3578 (re-target it at releases/1119 and clear its conflicts so David has a build). Both have been on your list since Friday 9 Oct. Then your two new release-numbered reviews: Reliant 21580 (11.18, SchemaChange; Duncan's test waits on it) and 20661 (11.19, which also carries Bug 22568's fix; Sam's re-test waits on it). Then 21619's merge: David passed it at 11:58, so choose the release, re-target PR 3641 if it is not 1119, and set the Coding Version. Then your Next-release reviews: 21791 (BAW) and 20572 first. Complete a pull request only from its Merge task, after the tester's pass.`,
    David: `21820 and EWS stay on top once Joe has the fix and the build. Thank you for 21619 and its ScheduledDateNum check (11:58). Then 11.18: 21183 (merged), 15210 (SchemaChange) and 21009. Then 11.19 and 11.20, where this morning's reviews freed 20035, 15660, 1232 and 19108. 20100's question was answered at 11:34. 22487 is already in releases/1120 (PR 3726, completed before your test), so test it there. 1280 follows when its Test task is set to Ready. Then the BAW Next-release cards; 22414 (HR entitlements) is ready too. 21472's "Verify expected behaviour" is still yours. Please put the actual minutes in your closing comments.`,
    Rupert: `Release notes: ${rnCards.length} cards have nothing else open (${rnCards.join(', ')}). Four of them are the BAW Sale window cards, which now read 11.18. Then 20653's fix (Daniel's failed test), your review of 22138 (11.20), your Next-release reviews and the guides. 22414's Queries task was closed by Joe at 11:33, and Ian reviewed it at 11:35. 20661's Merge task is yours, after Joe's review and Sam's re-test. Decisions below.`,
    Jordan: `11.17 first: 14698 (in progress), 15446 and 21265. Then 11.18: 14913, and 22014, which Ian reviewed at 07:10. Then 5898 (Next release).`,
    Daniel: `11.17 first: 16310's test, then its documentation and four more pages. Then 11.18: 14731 (Reliant; on a pass, move its Merge task to Ready to Start for Joe). 20653's re-test follows Rupert's fix. Last, Allens: 22024's documentation (your test passed on Wednesday), 19878's page and the query on 16438.`,
    Duncan: `11.17 first: 18568's test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress). 21580's test went back to To Do at 10:49: Cocoder finished its changes, and Joe reviews them first.`,
    Chris: `Thank you for 18066's test (11:49); Ian does its merge. 11.17 next: 21369 (Sync Tool; Joe does its merge), then 20260's documentation. 19065's test (11.18) is ready: Ian reviewed it at 06:58. Then Allens: 7563's test (Sync Tool). Ian does its merge.`,
    Christopher: `19860 passed at 08:57, but its merge task, "Merge and compile once tested" (Joe's), is still To Do. Move it to Ready to Start so it reaches Joe. Then 14913's documentation.`,
    Sam: `11.17 first: 18998's test (read the query first, because its review has no reviewer) and two pages. Then 11.18: the file format with Pacifica on 18435 (David's test waits on it) and 18639's page. 20661's re-test went back to To Do at 11:49. Cocoder fixed the fault you raised at 10:05, and Joe reviews the fix first.`,
    Ben: `11.17 first: 16209 (Smiths) and 19760. Then the 11.18 pages, including 15210's once David has tested it. Then Next release: 20572's test waits on Joe's review, so start with 18224 or 21024.`,
    Harrison: 'One documentation task: 21618 (BAW).',
    Charlie: 'One documentation task: 22147 (BAW, 11.18), Tradeplace Batch Refresh. David passed it on Wednesday and Joe completed its pull request.',
    Pinder: 'First, the preliminary test of 21742, Stock Bins and Bin Count (Next release). Neil raised it at 11:28 after his review. Then 22110\'s documentation (WAS picking bins and trays).'
  },
  tiles: [
    { who: 'Joe', label: 'Joe', n: `2 + ${rev('Joe').length}`, what: `21820's fix and EWS's pull request: six working days on his list, and each gates David · then ${rev('Joe').length} reviews, ${hours(revMins('Joe'))} h estimated, with 21580 and 20661 new and each holding up a tester · plus 21619's merge and the 1119 → 1120 merge-up`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · 21820 and EWS wait on Joe`, bind: true },
    { who: 'Ian', label: 'Ian', n: String(rev('Ian').length), what: `reviews, all Next release · ${ianConf} conflict · 18066's merge is ready · five reviews done since 10:30` },
    { who: 'Neil', label: 'Neil', n: String(rev('Neil').length), what: `reviews, about ${hours(revMins('Neil'))} hours where estimated · none left in a release · not in tomorrow` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phPrsOld} of ${phPrs.length} pull requests target 1119–1121` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Midday refresh at ${BUILT}</b>, the second plan today. It replaces the 10:40 page and plans the rest of Thursday. Since the 10:26 data, as the board shows it: Ian reviewed 14802, 15660, 1232, 19108 and 22414. Neil reviewed 21742, 20035 and 22487, answered 20100's question, merged 1118 → 1119 at 11:12 and completed PR ${P(3726)} into 1120 at 11:38. David passed 21619 at 11:58, and Chris passed 18066 at 11:49. Cocoder finished 21580's changes and 20661's fix, so each card has a new review for Joe, and its test went back to To Do. The seven BAW Sale window cards now read 11.18.`,
    '<b>Applied</b>: two cards stay above the order: 21820 (Reliant, Next release) and EWS (21405, 11.19).',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    '<b>Applied</b>: working pattern. Neil, Ian, David and Joe are all in today (Ian 07:00–15:30, Neil 08:00–16:30, David and Joe 09:00–17:30). Tomorrow (Friday) Neil is not in. Coming up: Ian also works Mon 19 and Tue 20 Oct, and Neil and Ian are both off Mon 26 – Fri 30 Oct.',
    `<b>Applied</b>: no day labels on David's list. It is sized at his measured pace of about ${PACE} estimated minutes a day over his last ten working days (1–14 Oct). A SchemaChange test says so on its row: upgrade the test database first.`,
    `<b>Expired</b>: the 10:40 page. From 10:40 to midday, Ian did four of his five expected items and Neil three of his four, plus one from later in his list. Joe did none of his expected items: his only closure was 22414's Queries task. David waited on Joe for 21820 and EWS, and passed 21619 from later in his list.`,
    `<b>New flags</b>: PR 3726 (22487, 11.20) was completed into releases/1120 at 11:38, before David's test, and its Merge task is no longer on the board (decision 4). 1120 lacks schema steps 6446–6450. 1280's Test task is still To Do after Ian's review at 08:52, and 19860's merge task is still To Do after Christopher's pass. ${conflicts} pull requests conflict.`,
    '<b>Carried</b>: 18998\'s review has no reviewer (decision 2). 21582\'s Part 2 has no card (decision 3). The board showed nothing from Neil on Thu 8, Mon 12 or Wed 14 Oct (decision 9). The seven BAW Sale window cards now read 11.18, so the 10:40 decision on them is closed.'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'The called-out cards: 21820 and EWS',
      sub: 'Both sit above the order. David can test neither until Joe has done his part, and both have been on Joe\'s list since Friday 9 Oct, six working days.',
      items: [
        ...trainLive,
        {
          id: 'p0-joe-21820-fix-t12', who: 'Joe', when: 'first', mins: 'fix',
          what: `<strong>Called out:</strong> fix the issue David sent back on ${REL} ${W(21820)}, Field Call Import: show the import line in the email confirmation, in each row's results (raised Fri 9 Oct 10:52).`,
          why: 'David\'s re-test waits on it. Its pull request, PR 3630, targets releases/1119. The card is Next release, so its Merge task chooses the release after the test.',
          needs: ['21820|ProcessSpreadsheet|Joe', '21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~1h',
          what: `${W(21405)} ${SCH} EWS's pull request ${P(3578)}: re-target it at releases/1119 (the card is 11.19), then merge that branch into it to clear the conflicts. It is ${ewsBehind} commits behind 1118.`,
          why: 'David cannot test EWS without a build of this pull request. Exchange Online has blocked EWS since 1 Oct. Keep every schema step and setting number as the release branch has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'when Joe\'s fix is in', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)}, Field Call Import, once Joe has fixed the issue you sent back. On a pass, move its Merge task to Ready to Start.`,
          needs: ['21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-david-ews-t09', who: 'David', when: 'when the build exists', whenCls: 'soft', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build only. Cocoder's answer on the card (Thu 8 Oct) lists every setting from scratch; no tenant ID is needed.`,
          why: 'The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox (decision 8).',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17: finish it, ${v17.length} cards`,
      sub: `The only developer work left in 11.17 is 18998's review, and it has no reviewer. What remains is the support testers' work and documentation. Code already merged first.`,
      items: [
        {
          id: 'p1-jordan-1117-t08', who: 'Jordan', when: 'first', mins: '',
          what: 'Your three 11.17 tests, in the order shown.',
          why: '14698 is in progress. Its code is in 1117 (PR 3229), PR 3500 is a live follow-up, and Joe does its merge. 15446 has no pull request: check what to test on before starting. Ian does 21265\'s merge. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.17'] }],
          needs: ['14698|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t15', who: 'Chris', when: 'first', mins: '',
          what: `Your 11.17 work: 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation. ${REL} 18066 passed at 11:49; Ian does its merge.`,
          why: 'Test 21369 on the Sync Tool build. On a pass, move its Merge task to Ready to Start for Joe. 19065\'s test (11.18) comes next: Ian reviewed it at 06:58.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.17'] }],
          needs: ['!18066|Test', '21369|Test|Chris', '18066|Merge|Ian', '21369|Merge|Joe', '20260|Documentation|Chris', '19065|Test|Chris']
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
      sub: `Next for David: 21183 (merged), 15210 and 21009. 21580's test waits on Joe's new review, and Daniel has 14731. Five 11.18 cards have nothing open but their release note, four of them BAW Sale window cards.`,
      items: [
        {
          id: 'p2-joe-21580-review-t15', who: 'Joe', when: 'after 21820 and EWS', whenCls: 'soft', mins: '90m',
          what: `Review ${REL} ${SCH} ${W(21580)}, Purchase External Carrier Shipping Via Amazon API (11.18), PR ${P(3657)}. Code Review 22571 was raised at 10:49, after Cocoder's changes.`,
          why: 'It is the oldest release-numbered review on any list, and Duncan\'s test waits on it (back to To Do). Schema steps 6446–6449 are already on 1118 and 1119. Then move the Test task to Ready to Start; Neil does the merge after Duncan\'s pass.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.17', '11.18'] }],
          needs: ['21580|Code Review|Joe', '21580|Test|Duncan', '21580|Merge|Neil']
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
          why: `${W(21257)} (11.18, arrears letter counts) went in through PR ${P(3704)}. 21804, 21811, 21813 and 21816 are BAW Sale window cards that Joe completed into releases/1118 this morning (PR ${P(3703)}). Their Coding Version now reads 11.18.`,
          queueFrom: ['rn', null],
          needs: ['21257|Update release notes|Rupert', '21804|Update release notes|Rupert', '21813|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'then', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH}, Service Job AI Summary. Daniel's test failed on Thu 8 Oct because closed or cancelled jobs show. His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t15b', who: 'Duncan', when: 'then', mins: '',
          what: `Then 11.18: ${REL} 18620 (merged, in progress) and ${REL} ${SCH} 19744 (in progress), then the pages. ${REL} ${SCH} ${W(21580)}'s test follows Joe's review.`,
          why: '19744 and 21580 carry SchemaChange: upgrade the test database first. Cocoder finished 21580\'s changes at 10:49, so its test went back to To Do behind Joe\'s new review (22571). Its schema steps 6446–6449 are on 1118 and 1119. On a pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '21580|Test|Duncan', '19744|Merge|Joe', '21580|Documentation|Duncan', '21580|Code Review|Joe', '!21580|Coding']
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
          what: `Then 11.18: 14913 (Sync Tool PR ${ST(3501)}; Joe does its merge), and 22014, which is ready now that Ian reviewed it at 07:10.`,
          why: '22014 (marketing consent on web customers) is Sync Tool PR 3705. Ian does its merge after your pass.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          needs: ['14913|Test|Jordan', '14913|Merge|Joe', '22014|Test|Jordan', '22014|Merge|Ian']
        },
        {
          id: 'p2-chrisli-t15', who: 'Christopher', when: 'first', mins: '',
          what: `11.18: ${W(19860)} ${SCH} passed at 08:57. Move its merge task ("Merge and compile once tested", Joe's) from To Do to Ready to Start, then do 14913's documentation.`,
          why: 'Under test, then merge, the tester\'s pass is what puts the merge on the developer\'s list. Until it is Ready, 19860 is on nobody\'s list.',
          queueFrom: ['others', 'Christopher Li', { ver: ['11.18'] }],
          needs: ['19860|Merge|Joe', '!19860|Test', '14913|Documentation|Christopher']
        },
        ...mergeItem('Neil', 'as they arrive'),
        ...mergeItem('Ian', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.19 and 11.20: then these, ${v19.length + v20.length} cards`,
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number.',
      items: [
        {
          id: 'p3-joe-20661-review-t15', who: 'Joe', when: 'after 21580', whenCls: 'soft', mins: '',
          what: `Review ${W(20661)}, Similar solved Service Jobs (11.19), PR ${P(3442)}: Cocoder's fix for the fault Sam raised at 10:05, which also carries Bug ${W(22568)} (the job window going behind other windows when the panel closes). Code Review 22575 was raised at 11:49.`,
          why: 'Sam\'s re-test went back to To Do behind it. The card\'s Merge task is Rupert\'s, after Sam\'s pass.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['20661|Code Review|Joe', '20661|Test|Sam', '20661|Merge|Rupert']
        },
        ...mergeItem('Joe', 'after your release reviews'),
        {
          id: 'p3-ian-1280-t15', who: 'Ian', when: 'after 18066\'s merge', whenCls: 'soft', mins: '1m',
          what: `${W(1280)} (11.19): you reviewed it at 08:52, but its Test task is still To Do. Move it to Ready to Start so it reaches David's list.`,
          why: 'Your 11.19 re-reviews (15660, 1232, 19108) were all done by 11:09, so nothing with a release number waits on your review now.',
          needs: ['1280|Test|David', '!1280|Code Review']
        },
        {
          id: 'p3-david-rel-t15b', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: '14780, 17544, 14024, 1261 and 20100 (11.19) and 19970, 20725, 22159, 22487, 21050 and 21052 (11.20) are already on their release branches, so a pass closes the card. Neil answered 20100\'s question at 11:34. 22487 went into releases/1120 at 11:38 before your test (decision 4), so test it on a 1120 build. 20035, 15660, 1232 and 19108 joined after this morning\'s reviews. 14453\'s code has been on releases/1118 since 8 Oct (decision 7). EWS is in P0, not here. The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }], exclude: [21820, 21405],
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David', '20035|Test|David', '15660|Test|David', '22487|Test|David', '!20100|Confirm location']
        },
        {
          id: 'p3-david-21472-t14', who: 'David', when: 'then', mins: 'check',
          what: `${W(21472)}, Stock Move for Bins (11.19): <em>Verify expected behaviour</em> is yours (moved to you on Tuesday). Its test is closed, and the code is on 1118, 1119 and 1120.`,
          needs: ['21472|Verify|David', '!21472|Test']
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
        },
        ...trainLater
      ]
    },
    {
      rank: 'Next', colour: 'accent',
      title: `Next release: ${vNext.length} cards with no release yet`,
      sub: 'These come after every numbered release. BAW, Reliant, Smiths and Allens cards that already have a pull request come first, by their Priority field, then the rest by the 5 Oct keys. Each card\'s release is chosen at its Merge task, after the test.',
      items: [
        {
          id: 'nr-ian-reviews-t15b', who: 'Ian', when: 'then', mins: '',
          what: 'Your Next-release reviews, in the order shown. 14802 and 22414 were done this morning.',
          why: `${rev('Ian').filter(r => isPH(r) && conf(r)).length} of these pull requests conflict (NEEDS REBASE): ask the developer for a rebase before reviewing, rather than reviewing twice. PR 3603 carries seven Task Calendar cards (21518–21524), and one review covers them all.`,
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          needs: ['14801|Code Review|Ian', '!14802|Code Review', '!22414|Code Review']
        },
        {
          id: 'nr-ian-allens-t15', who: 'Ian', when: 'then', mins: '',
          what: `${ALL}: ${W(22526)}, BigCommerce pre-order listings (do not enable Product Tracking on stock updates). Its coding is with you and still To Do. ${W(7563)}'s Merge task reads Ready to Start, but it is NOT YET: Chris has not tested 7563.`,
          why: '20318\'s review and merge closed on Wednesday at 15:46, and 22113\'s post-test merge into the 20318 branch closed this morning at 09:21. The Allens cards carry no runway version, so this item is placed by hand (decision 1).',
          needs: ['22526|Coding|Ian', '7563|Merge|Ian', '7563|TESTING|Chris', '!20318|Code Review', '!22113|Post Test']
        },
        {
          id: 'nr-ian-18296-t14', who: 'Ian', when: 'then', mins: 'coding',
          what: `Agreement Wizard, ${W(18296)}: the combined check of the fix round (in progress), repairing the data written before it, and re-wording the "HP - Next Payment Due Default Day Of Month" setting.`,
          why: 'It has no release number and no customer tag, so it sits in tier 2. David\'s test (Ready) waits on your review and Neil\'s coding.',
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian', '18296|Test|David']
        },
        {
          id: 'nr-neil-reviews-t14', who: 'Neil', when: 'then', mins: '',
          what: `Your Next-release reviews: ${BAW} 19304, 20570 and ${SCH} 21057 first, then the rest. 21742 was done at 11:27.`,
          why: 'Your release-numbered reviews are all done (20035 and 22487). Ben\'s re-test of 20570 follows your review. The Anywhere Projects chain stays bottom-up: 3336 first (in conflict), then 3341 → 3342 → 3343 → 3344. 22110 (WAS picking bins and trays) is estimated at ten hours. You are not in tomorrow.',
          queueFrom: ['reviews', 'Neil', { ver: PH }],
          needs: ['19304|Code Review|Neil', '20570|Code Review|Neil', '21057|Code Review|Neil', '!21742|Code Review', '!20035|Code Review']
        },
        {
          id: 'nr-joe-reviews-t15', who: 'Joe', when: 'then', mins: '',
          what: `Your Next-release reviews: ${BAW} 21791 and ${SCH} 20572 first, then 22383, 22413, 19861 and 14641.`,
          why: 'These come after 21820, EWS, your two release-numbered reviews (21580, 20661) and 21619\'s merge. 20572 (Engineer Coverage Rules) is estimated at fifteen hours, and Ben\'s test is already Ready behind it. 19861\'s pull request conflicts.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          needs: ['21791|Code Review|Joe', '20572|Code Review|Joe', '20572|Test|Ben', '22383|Code Review|Joe']
        },
        {
          id: 'nr-joe-18785-t14', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)}, Programmatic PDF995 Checks (Next release). Cocoder's draft is PR ${P(3679)}.`,
          needs: ['18785|Coding|Joe']
        },
        {
          id: 'nr-joe-queries-t14', who: 'Joe', mins: 'answers',
          what: `Queries on your cards: ${BAW} ${W(21781)} Routing Pins Visibility first, then 7370, 18446 and 22444.`,
          needs: ['21781|Queries|Joe', '22444|Queries|Joe', '!17704|Queries']
        },
        {
          id: 'nr-david-tests-t14', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: the BAW cards with a pull request first.',
          why: '21708 (BAW, Priority 1) leads. Its pull request is in conflict, so ask Neil which build carries it. You passed 21619 at 11:58. 22414 (HR entitlement balances) joined after Ian\'s review at 11:35, and 17704 (Shipping Options) after Joe\'s at 10:26. 18296 is blocked behind Ian\'s review and Neil\'s coding.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21820],
          needs: ['21708|Test|David', '!21619|Test', '22220|Test|David', '17704|Test|David', '22414|Test|David']
        },
        {
          id: 'nr-rupert-t14', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews: 22452, 21986 and 22273.',
          why: '22414\'s Queries task was closed by Joe at 11:33, and Ian reviewed the card at 11:35.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['22452|Code Review|Rupert', '21986|Code Review|Rupert', '22273|Code Review|Rupert', '!22414|Queries']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t14', who: 'Ben', when: 'then', mins: '',
          what: `Next release: start with 18224 or 21024, because ${BAW} ${SCH} 20572's test waits on Joe's review.`,
          queueFrom: ['others', 'Ben Barter', { ver: PH }],
          needs: ['20572|Test|Ben', '20572|Code Review|Joe', '18224|Test|Ben', '21024|Test|Ben']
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
          id: 'nr-jordan-t14', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release: 5898\'s test (GLM customer sync; merged), then 3355\'s notes.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          needs: ['5898|Test|Jordan']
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
          what: `Preliminary test: ${W(21742)}, Stock Bins and Bin Count (Next release). Neil raised it at 11:28, after his review.`,
          why: 'David\'s full test of the card stays To Do behind it. Neil\'s schema step 6450 for this card (StockBinContents.LastCountedQty) is on 1118 and 1119, so upgrade the test database first.',
          needs: ['21742|Preliminary Test|David Pinder', '21742|Test|David']
        },
        {
          id: 'nr-pinder-t14', who: 'Pinder', when: 'then', mins: 'doc',
          what: `Documentation: ${W(22110)} ${SCH}, WAS picking bins and trays (Next release).`,
          needs: ['22110|Documentation|David Pinder']
        }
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
          needs: ['20104|Code Review|Neil', '20125|Code Review|Neil']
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
      q: '22487 went into releases/1120 before its test, and its Merge task is gone. Leave it there for David to test on 1120, or back it out until he has?',
      c: 'Neil closed 22487\'s review and completed PR 3726 (Store location of fully tracked items at goods in, 11.20) into releases/1120 at 11:38. David\'s Test task 22515 is still Ready to Start, and the Merge task 22516 no longer exists on the board: it was not closed but removed outright. Under test, then merge, the merge should have waited for David\'s pass. Leaving it costs nothing until 11.20 is released, and David reaches 11.20 in about ' + days(relMins) + ' days at his pace. Backing it out means a revert commit on 1120. The page leaves it in 1120 and keeps David\'s test in its 11.20 place. If the chain is to be kept on the board, the Merge task needs raising again. Nothing is written from here.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the order, every one of them ranks above all Next-release work, and the release cannot close while they stay. Moving the ones it does not need would leave the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks. Remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. Ian reviewed it this morning at 09:13, and David\'s test is now Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted. Testing it now against 1118 would lift it above the order. Leaving it waits until David reaches 11.20, in about ' + days(relMins) + ' days at his pace.'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'The test on Wed 7 Oct was refused by Microsoft Graph with 403 Send As denied. That is a recipient permission granted in the Microsoft 365 admin centre. Cocoder\'s answer covers the NCompass settings, but the mailbox permission is outside NCompass. Exchange Online has blocked EWS since 1 Oct.'
    },
    {
      q: 'The board shows nothing from Neil on Wednesday 14 Oct, as on Monday 12 and Thursday 8. Was he away?',
      c: 'On each of those days he closed or raised no task, completed no pull request and pushed no commit, and all of those are normally part of his day. On Tuesday he did six reviews and completed three pull requests. If he was away, recording it in the steering stops the day review reading his list as planned work left undone.'
    },
    {
      q: '22219 (BAW) has its pull request in the NCM repository. Should it count as at pull-request stage?',
      c: 'Tier 1 needs an active pull request, and the export reads only NCompass pull requests. So 22219 (Filter for cancelled field calls, NCM PR 3707) ranks in tier 2 on David\'s list. Counting pull requests in every repository would move it up with the other BAW cards. Until then it stays where the export puts it.'
    },
    {
      q: `${phPrsOld} Next-release pull requests still target 1119–1121, not ${RR.schemaBranch}. Leave them?`,
      c: `On 12–13 Oct, ${moved.length} cards moved from 11.18–11.20 to Next release. A Next-release card is coded against the schema branch, and its Merge task retargets the pull request when it chooses the release, so they can stay as they are. But a card that already depends on a 1119 or 1120 change can only be released into that branch or a later one. The page treats them as Next release and changes nothing.`
    }
  ],
  footer: `Midday refresh at ${BUILT} on Thursday 15 Oct 2026, the second plan today (the first went out at 10:40). Read from Azure DevOps and the repository at 11:59–12:10: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. "Merged" means a completed pull request into a release branch, with none still open into the card's own release. The SchemaChange tag marks a card whose branch carries a database schema step. SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task is in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered excl. EWS = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · moved to Next ${moved.length} (${movedText}) · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length}`);

