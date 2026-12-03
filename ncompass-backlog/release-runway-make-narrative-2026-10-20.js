// Tuesday 20 Oct 2026 - EVENING RUN, built Monday 19 Oct at ~20:45 (the 18:03 job did not fire; this is that run, late).
// Plans Tuesday: all four dedicated people are in - Neil 08:00-16:30, Ian 07:00-15:30 (his second extra day,
// people.scheduleExceptions), David and Joe 09:00-17:30. Data read 20:31-20:40 on Monday.
// Steering 74 (day-specific, 20 Oct): Neil's morning running order - 20148 (20104, PR 3336), 22758 (22748, PR 3750),
// 22765 (22749, PR 3751), 22776 (22750, PR 3753), 22771 (22751, PR 3752), then 22753 (22730, PR 3748). Ian: 22435 (22414)
// first - but 22435 was closed by Ian on Thu 15 Oct 10:35 and PR 3716 has had no push since 13 Oct, so it is FLAGGED
// (decision 1), not planned.
// Monday afternoon: Ian completed 21749/17278/16228 (PRs 3623/3663/3297, 1120) at 12:20-12:24; Joe reviewed 22452 (13:52)
// and 22383 (16:59), completed 21369 (Sync Tool PR 3569, 51.11.17) at 16:16 after Chris's pass, closed 21619/21781/21791,
// did 1119->1120 at 13:26 and 1120->1121 at 17:09. 16194 was reopened (card In Progress, no open task, PR 3509 still active).
// Cocoder: fix rounds on 3691, 3670, 3721, 3720, 3491, 3718, 3603, 3719, 3745 (Sync Tool) and the 18296 branch; the four
// Anywhere-link PRs 3750-3753 and 22730's PR 3748 opened 19:02-19:54, with ncSettingID 2312/2313 reserved on 1119.
// Day review: Friday's plan --until 12:14, the midday plan (v46) --from 12:14. Every claim carries `needs`.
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

const PACE = 495;   // David: estimated minutes of tests closed per working day, 6 - 19 Oct (actuals.ps1: 4,940 over ten days)
const BUILT = process.argv[2] || '20:45';   // Monday evening, read 20:31-20:40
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
  if (s.from === '1118' && s.to === '1119') return `1118 has moved since your Monday merge-ups. 1119 must hold it before anything more is completed into 1119. `;
  if (s.from === '1119' && s.to === '1120') return `The two commits are Cocoder's ID reservations on 1119 at 19:43–19:44 on Monday: ncSettingID 2312 and ncSettingType −78 for ${W(22730)}, and ncSettingID 2313 with ncFunctionCode 5365–5366 for ${W(22748)}. No schema step is missing (lngDatabaseSchemaVersion reads ${sch[1119]} on 1119, 1120 and 1121), but 1120 and 1121 must hold the setting numbers before any card claims the next one there. `;
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t20`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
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
  planDate: '2026-10-20',
  mastDate: `Tue 20 Oct · all four are in: Neil 08:00–16:30, Ian 07:00–15:30 (his second extra day this week), David and Joe 09:00–17:30 · this evening's refresh ran late`,
  thesis: `<strong>Tuesday morning is Neil's: six called-out reviews, bottom-up through the NCompass Anywhere links.</strong> 20104's task detail page first (PR ${P(3336)}, ten files in conflict with releases/1120), then the four link cards in stack order: 22748 → 22749 → 22750 → 22751, then 22730. None of them can be tested until he finishes, so David's afternoon depends on it. <strong>David's two called-out tests, Reliant 21820 and EWS, have not been started on two working days running</strong>, both ready since Friday morning; they stay his items 1 and 2. Ian's called-out first item, 22414's review, was already done on Thursday 15 Oct (decision 1), so he starts on his two ready merges. Joe has one merge-up (1119 → 1120, two ID reservations), then 19861 and 14641, both with Cocoder's fix rounds from Monday afternoon.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. Called out for Tuesday morning (above the order): Neil's six Anywhere reviews. The schema branch is releases/1119, so new schema steps and setting numbers are reserved there. David has about ${hours(relMins)} hours of release-numbered tests he can start: 21820 and EWS first (called out), then 21183, 15210, 21811 and 21009 in 11.18, then 11.19 and 11.20. That is about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, and ${readyMerges.length} are ready to complete: ${ianMergeCards.join(', ')} (both Ian's, both Next release). On Monday 16 cards were delivered: 22411, 22488 and 21781 into 1118; 7868, 17445, 19014, 22524 and 20035 into 1119; 1242, 5954, 21749, 17278 and 16228 into 1120; and 21369 into the Sync Tool's 51.11.17.`,
  notes: {
    Joe: `First, one merge-up: 1119 → 1120 (${tr('1120').n} commits, no conflicts). They are Cocoder's setting-number reservations for 22730 and 22748, made at 19:43–19:44. Then your two reviews: 19861 (Xero throttling, PR 3491; it no longer conflicts) and 14641 (Purchase Export, PR 3718). Cocoder pushed a fix round to both on Monday afternoon, and each review task has a comment. 22634's review stays To Do while Cocoder works your robustness queries (22744). Then 18785's coding and your queries (7370, 22444). Thank you for Monday: two rounds of merge-ups and a third into 1121, 5954, 21781 and 21369 completed through their Merge tasks, and reviews of 22452 and 22383.`,
    Neil: `Called out for this morning, in this order. (1) 20104's review, the task detail page: PR 3336 conflicts with releases/1120 in ten files and is 1,490 commits behind, so ask for the rebase as part of the review. 22751 needs this page at run time. (2) 22748 (PR 3750 into 1119, the base of its stack). (3) 22749 (PR 3751, on 22414's branch). (4) 22750 (PR 3753, on 22749's branch). (5) 22751 (PR 3752, on 22748's branch). Then 22730 (PR 3748, Goods In holding location). The stacks are reviewed bottom-up, and each Merge task waits for its base pull request to be merged. After those: 22487's fix (11.20), 20034 (11.20; its autoallocation query is with Rupert), then BAW 19304 and 21057 (fix rounds pushed on Monday afternoon) and 22110. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    Ian: `In until 15:30, your second extra day this week. Your called-out first item, 22414's review (22435), was closed on Thursday 15 Oct and PR 3716 has not changed since 13 Oct, so it is decision 1 rather than an item. Start with your two ready merges, 19880 and 16934. Choose the release, re-target the pull request if need be, and set the Coding Version; hold 16934 (decision 3). Then your reviews: 17461 (Cocoder's fix round is in, and PR 3291 no longer conflicts), Allens 22526 (Sync Tool PR 3745, new on Monday afternoon), and the six Task Calendar cards on PR 3603 (fix round pushed on Monday). Then the queries on 18994 (BAW), 21368 and 20700, and Agreement Wizard 18296's checklist on the single branch. Thank you for Monday's twelve merges and eight reviews.`,
    David: `Reliant 21820 and EWS 21405 are still first. Both have been ready since Friday morning and were not started on Friday or Monday. Then 11.18: 21183 (merged), 15210 (SchemaChange), BAW 21811 and 21009. Then 11.19 and 11.20, merged code first. Then Next release, BAW first. 22452 (HR Analytics) and 22383 (supplier integration) became ready on Monday after Joe's reviews. Neil's Anywhere reviews this morning will add five short tests by the afternoon. Thank you for seven passes on Monday, each leaving the Merge task for its developer. Please put the actual minutes in your closing comments: 10 of your last 142 did.`,
    Rupert: `Release notes: ${rnCards.length} cards have nothing else open (${rnCards.join(', ')}). 21988 (11.17) has no draft yet; the rest are drafted. Answer the autoallocation query on 20034 (11.20): Neil's review of it is Ready. Decision 2 is 16194: the card was reopened, but nothing on it is open and PR 3509 is still active. Then 20653's fix (Daniel's failed test), your 11.20 review of 22138, then 21986 and 22273, and the guides. 22452's Merge task is yours once David passes it.`,
    Jordan: `11.17 first: 15446 and 21265. Then 11.18: 14913. Then Next release: 5898 and 14801.`,
    Daniel: `11.17 first: 16310's test, then its documentation and four more pages. Then 11.18: 14731 (Reliant; on a pass, move its Merge task to Ready to Start for Joe). 20653's re-test follows Rupert's fix. Last, Allens: 22526's test waits on Ian's review; 22024's documentation, 19878's page and the query on 16438.`,
    Duncan: `11.17 first: 18568's test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress), then 21580 (SchemaChange): upgrade the test database first. Then Next release: the preliminary test of 22110 (WAS picking bins and trays; Neil's review is in progress).`,
    Chris: `Thank you for passing 21369 on Monday; Joe completed it at 16:16. 11.17 is then 20260's documentation. Then 11.18: re-test 22014, still Ready. Its fix is already in 1118 and 1119. Then 19065. Then Allens: 7563's test (Sync Tool); Ian does its merge.`,
    Christopher: `19860 passed at 08:57 on Thursday 15 Oct, but its merge task, "Merge and compile once tested" (Joe's), is still To Do. Move it to Ready to Start so it reaches Joe. Then 14913's documentation.`,
    Sam: `11.17 first: 18998's test (read the query first, because its review has no reviewer) and two pages. Then 11.18: the file format with Pacifica on 18435 (David's test waits on it) and 18639's page. Then 20661's re-test (11.19), which is Ready.`,
    Ben: `11.17 first: 16209 (Smiths) and 19760. Then the 11.18 pages, including 15210's once David has tested it. Then Next release: 20570's test, and 20572's test, which has been Ready since Joe's review on Monday morning.`,
    Harrison: 'One documentation task: 21618 (BAW).',
    Pinder: 'First, the answers for query 22731 on 22487 (Store location at goods in): four checks on the customer\'s system, replied as a comment on 22487. Then the preliminary test of 21742, Stock Bins and Bin Count (Next release), and 22110\'s documentation.'
  },
  tiles: [
    { who: 'Neil', label: 'Neil', n: '6 + ' + (neilRev - 6), what: `six called-out Anywhere reviews this morning, bottom-up · then ${neilRev - 6} more reviews (${neilConf} in conflict) · 22487 and 20034 (11.20) first after them`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · 21820 and EWS first, not started on two days` },
    { who: 'Joe', label: 'Joe', n: `1 + ${joeRev.length}`, what: `one merge-up (1119 → 1120, setting numbers 2312–2313) · then ${joeRev.length} reviews, ${hours(revMins('Joe'))} h estimated, both with fix rounds in · 18785's coding` },
    { who: 'Ian', label: 'Ian', n: String(ianMerges + ianRev.length + 1 + 3), what: `${ianMerges} ready merges (16934 held, decision 3) · ${ianRev.length + 1} reviews (17461, Allens 22526, PR 3603) · 3 queries · 18296 checklist · in today` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118, the old schema branch` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (day-specific, Tuesday 20 Oct only)</b>: called out for Tuesday morning: Neil reviews 20104, then the four NCompass Anywhere link cards (22748, 22749, 22750, 22751) in stack order, then 22730; Ian reviews 22414 first. The link cards are stacked pull requests: ${P(3750)} → releases/1119 and ${P(3752)} on it; ${P(3716)} (22414) → releases/1118, ${P(3751)} on it, and ${P(3753)} on that. They are reviewed bottom-up, and each Merge task waits for its base pull request. <b>Flagged, not applied</b>: Ian's 22414 review was closed on Thursday 15 Oct (decision 1).`,
    '<b>Applied</b>: two cards stay above the order: 21820 (Reliant, Next release) and EWS (21405, 11.19). Both have been ready for David since Friday morning.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge. Testers close their Test task and move the Merge task to Ready to Start; the developer closes it.',
    '<b>Applied</b>: working pattern for Tuesday. Neil 08:00–16:30, Ian 07:00–15:30 (an extra day, the last of the two this week), David and Joe 09:00–17:30. Neil and Ian are both off Mon 26 – Fri 30 Oct, so nothing should be left waiting on them that week.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}. New schema steps and shared IDs are reserved there; it holds steps up to ${sch[1119] - 1}, and Cocoder reserved ncSettingID 2312 and 2313 there on Monday evening. Next-release cards still rank after every numbered release, and each one's Merge task chooses its release.`,
    `<b>Applied</b>: no day labels on David's list. It is sized at his measured pace of about ${PACE} estimated minutes a day over his last ten working days (6–19 Oct). A SchemaChange test says so on its row: upgrade the test database first.`,
    `<b>Expired</b>: Monday's two plans. Friday's page ran until 12:14, and the midday refresh (version 46) after it. Ian did all his expected items both times, and twelve merges in the day. Joe did three rounds of merge-ups and four merges, and reviewed 22452 and 22383 in the afternoon once Cocoder handed 22383 back. Neil completed 20035 and reviewed 21742 in the morning; in the afternoon the board shows nothing from him, so 22487's review and 19304 were not done. David did neither 21820 nor EWS in either plan, and passed seven shorter tests.`,
    `<b>Settled since midday</b>: Ian completed 21749, 17278 and 16228 into 1120 (12:20–12:24), so those merges are off his list. Chris passed 21369 and Joe completed it (Sync Tool, 16:16). <b>New flags</b>: Ian's called-out review was already done (decision 1). 16194 was reopened with nothing open on it (decision 2). ${conflicts} pull requests conflict.`,
    '<b>Carried</b>: 22014\'s code went into 1118 before Chris\'s re-test (decision 4). 18998\'s review has no reviewer (decision 6). 21582\'s Part 2 has no card (decision 7). The board showed nothing from Neil on Thu 8, Mon 12 or Wed 14 Oct (decision 12).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out for Tuesday morning: Neil\'s Anywhere reviews, bottom-up; the train; 21820 and EWS',
      sub: 'Neil reviews 20104 and the four NCompass Anywhere link cards first thing, in stack order, then 22730. Together they are estimated at about seven hours, most of his day. Joe has one merge-up. David\'s two called-out tests have been ready since Friday morning and were not started on Friday or Monday. Ian\'s called-out review of 22414 was already done on Thursday 15 Oct (decision 1).',
      items: [
        ...trainLive,
        {
          id: 'p0-neil-20104-t20', who: 'Neil', when: '08:00', mins: '75m',
          what: `<strong>Called out, 1 of 6:</strong> review ${W(20104)}, NCompass Anywhere Projects: the task detail page with full field editing. PR ${P(3336)} (draft) into releases/1120.`,
          why: `It goes first because ${W(22751)} (item 5) opens this page from an Outlook calendar entry, so 22751 cannot be checked without it. PR 3336 <em>conflicts</em> with releases/1120 in ten files (Tasks.vb, NCompassAppsAPI.vb, PatchMappings.vb and the WebUI project services among them) and is 1,490 commits behind it, so ask for the rebase as part of the review. It is the base of the Projects chain (3341 → 3342 → 3343 → 3344) in P4. Move the Test task to Ready to Start when it passes; do not merge.`,
          needs: ['20104|Code Review|Neil', '20104|Test|David', '20104|Merge|Neil']
        },
        {
          id: 'p0-neil-22748-t20', who: 'Neil', when: 'then', mins: '80m',
          what: `<strong>Called out, 2 of 6:</strong> review ${W(22748)}, NCompass Anywhere links in overtime emails: the Off / Test / Live setting, opening a request by link, and the tenant check. PR ${P(3750)} (draft) into releases/1119.`,
          why: 'The base of its stack: 22751 (PR 3752) is built on this branch, and the other link cards build on its setting. Its setting number 2313 and function codes 5365–5366 were reserved on 1119 at 19:44 on Monday. The branch is level with releases/1119.',
          needs: ['22748|Code Review|Neil', '22748|Test|David', '22748|Merge|Neil', '!22748|Coding']
        },
        {
          id: 'p0-neil-22749-t20', who: 'Neil', when: 'then', mins: '190m',
          what: `<strong>Called out, 3 of 6:</strong> review ${W(22749)}, Holiday approvals and My Requests pages in NCompass Anywhere (API and screens, in Anywhere and the desktop WebUI). PR ${P(3751)} (draft) into feature/22414.`,
          why: `Stacked on ${W(22414)}'s branch (PR ${P(3716)} into releases/1118), which Ian reviewed on Thursday 15 Oct; David's test of 22414 is Ready. So 22749's Merge task waits for PR 3716 to be merged first. The 22414 branch is 65 commits behind releases/1118 and 527 behind 1119. The longest of the six reviews.`,
          needs: ['22749|Code Review|Neil', '22749|Merge|Neil', '22414|Test|David', '22414|Merge|Ian', '!22414|Code Review']
        },
        {
          id: 'p0-neil-22750-t20', who: 'Neil', when: 'then', mins: '30m',
          what: `<strong>Called out, 4 of 6:</strong> review ${W(22750)}, NCompass Anywhere links in holiday emails, and who is notified. PR ${P(3753)} (draft) into feature/22749.`,
          why: 'Built on 22749 with 22748 merged in, so it comes after both. Its Merge task waits for PR 3751 to be merged.',
          needs: ['22750|Code Review|Neil', '22750|Merge|Neil', '22749|Code Review|Neil']
        },
        {
          id: 'p0-neil-22751-t20', who: 'Neil', when: 'then', mins: '20m',
          what: `<strong>Called out, 5 of 6:</strong> review ${W(22751)}, Task calendar entries in Outlook link to the task in NCompass Anywhere. PR ${P(3752)} (draft) into feature/22748.`,
          why: 'Stacked on 22748 (item 2), and its link opens the 20104 page (item 1), which must be live before the link is switched to Live. Its Merge task waits for PR 3750 to be merged.',
          needs: ['22751|Code Review|Neil', '22751|Merge|Neil', '22748|Code Review|Neil', '20104|Code Review|Neil']
        },
        {
          id: 'p0-neil-22730-t20', who: 'Neil', when: 'then', mins: '30m',
          what: `<strong>Called out, 6 of 6:</strong> review ${W(22730)}, WAS goods in: the default Goods In location is looked up by system type and can resolve to [Items Transferred], [Returned Items] or another system location. PR ${P(3748)} (draft) into releases/1119.`,
          why: 'Not stacked. Its setting (ncSettingID 2312, Goods In holding location, setting type −78) was reserved on 1119 at 19:43 on Monday. It is one of the three explanations the query on 22487 is testing, with Bug 22729.',
          needs: ['22730|Code Review|Neil', '22730|Test|David', '22730|Merge|Neil']
        },
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'first', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)}, Field Call Import. Joe reviewed Cocoder's fix of the issue you sent back at 09:30 on Friday. It shows the import line in the email confirmation, in each row's results. On a pass, move its Merge task to Ready to Start for Joe.`,
          why: 'Ready since Friday morning and not started on Friday or Monday. The pull request, PR 3630 (draft), targets releases/1119. The card is Next release, so its Merge task chooses the release after your test.',
          needs: ['21820|Test|David', '21820|Merge|Joe', '!21820|Code Review']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'then', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build. Joe merged releases/1119 into the branch on Friday and re-targeted the pull request at 1119, so it does not conflict. Cocoder's answer on the card (Thu 8 Oct) lists every setting from scratch; no tenant ID is needed.`,
          why: `Upgrade the test database first (SchemaChange). The branch is ${ewsBehind} commits behind 1119, which does not stop a test. The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox (decision 11). Exchange Online has blocked EWS since 1 Oct. On a pass, move its Merge task to Ready to Start for Joe.`,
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
          id: 'p1-chris-1117-t20', who: 'Chris', when: 'first', mins: '',
          what: 'Your 11.17 work: 20260\'s documentation.',
          why: 'You passed 21369 on Monday at 15:40 and Joe completed its Sync Tool pull request at 16:16. Your 11.18 tests come next.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.17'] }],
          needs: ['20260|Documentation|Chris', '!21369|Test', '!21369|Merge']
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
      sub: `Next for David after 21820 and EWS: 21183 (merged), 15210, BAW 21811 (Joe reviewed it on Monday) and 21009. 22014's fix is in 1118 and waits on Chris's re-test. 21580's test is with Duncan. On Monday 22411, 22488 and 21781 went into 1118; four 11.18 cards have nothing open but their release note.`,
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
          why: `21183 is already on releases/1118, so a pass closes the card. 15210 is SchemaChange: upgrade the test database first. ${BAW} ${W(21811)} (Editing Sale More Visible, PR ${P(3743)} into 1118) : Joe reviewed it at 09:15 on Monday, and its Merge task goes to Joe on your pass. 21009 (Argos) follows. On each pass of a card with a Merge task, move it to Ready to Start.`,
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
          id: 'p2-rupert-rn-t20', who: 'Rupert', when: 'first', mins: '',
          what: `Release notes: the ${rnCards.length} cards whose only open task is the release note. All but 21988 are drafted; accept and close those.`,
          why: `${W(21988)} (11.17, Sync Tool, NCompassSync not removing assigned categories): its release note has no draft and is still To Do. 21813 and 21816 are BAW Sale window cards that Joe completed into releases/1118 on Thursday 15 Oct (PR ${P(3703)}). 22411 and 22488 (1118) were completed by Ian on Monday morning, and 16228 (1120) at 12:24. On Monday you closed seven release notes, among them 22524's, 22526's and 22471's.`,
          queueFrom: ['rn', null],
          needs: ['21988|Update release notes|Rupert', '21813|Update release notes|Rupert', '21816|Update release notes|Rupert', '22411|Update release notes|Rupert', '16228|Update release notes|Rupert', '!21804']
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
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number. On Monday 7868, 17445, 19014, 22524 and 20035 went into 1119, and 1242, 5954, 21749, 17278 and 16228 into 1120. Neil\'s 11.20 reviews (22487\'s fix and 20034) come straight after his called-out six.',
      items: [
        {
          id: 'p3-neil-1120-t20', who: 'Neil', when: 'after the called-out six', mins: '',
          what: `Your 11.20 reviews: the fix on ${W(22487)} (PR ${P(3744)}, store location of Fully Tracked items at goods in), then ${W(20034)} (PR ${P(3399)}, sold label printing on stock allocation).`,
          why: 'Release-numbered, so the order puts them first after the called-out cards. 22487: a new query (22731) went to David Pinder on Monday: four checks on the customer\'s system to find out why items still book in with no location (the settings, Bug 22729 or 22730\'s default location). The fix can be reviewed meanwhile; David\'s re-test is To Do behind it. 20034 moved to 11.20 on Monday; its query on autoallocation (21249) is with Rupert, so read it before starting.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['22487|Code Review|Neil', '22487|Queries|David Pinder', '22487|Test|David', '22487|Merge|Neil', '20034|Code Review|Neil', '20034|Query|Rupert']
        },
        {
          id: 'p3-ian-merges-t20', who: 'Ian', when: 'first', mins: '',
          what: 'Merges ready to complete: tested, waiting on you. Both are Next release.',
          why: `For each one choose the release, re-target the pull request if need be, and set the Coding Version. ${W(19880)} (refund quantity message, PR ${P(3299)} into 1119) passed David\'s test at 12:19 on Monday. Skip ${W(16934)} until decision 3 is settled: its PR ${P(3308)} also carries ${W(16933)}, whose test (David\'s) and Merge task are still open. These come first because your called-out review is already done (decision 1).`,
          queueFrom: ['merges', 'Ian'],
          needs: ['19880|Merge|Ian', '16934|Merge|Ian', '16933|Test|David', '!19880|Test', '!16934|Test']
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
          id: 'nr-joe-reviews-t20', who: 'Joe', when: 'then', mins: '',
          what: 'Your Next-release reviews: 19861, then 14641.',
          why: `Cocoder pushed a fix round to both on Monday afternoon, and each review task has a comment. ${W(19861)}'s PR ${P(3491)} no longer conflicts. ${W(14641)} is PR ${P(3718)}. ${W(22634)}'s review stays To Do while Cocoder works your robustness queries (task 22744). You reviewed 22452 and 22383 on Monday: David's tests of both are Ready.`,
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          needs: ['19861|Code Review|Joe', '14641|Code Review|Joe', '22634|Code Review|Joe', '22634|Coding|Copilot', '!22452|Code Review', '!22383|Code Review']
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
          id: 'nr-neil-reviews-t20', who: 'Neil', when: 'then', mins: '',
          what: `Your other Next-release reviews: ${BAW} 19304 and ${BAW} 21057 first, then 22110 (in progress), then the rest.`,
          why: `The six called-out cards are in P0, not here. Cocoder pushed fix rounds on Monday afternoon to ${W(19304)} (PR ${P(3670)}: the loading indicator you asked to move, though its Coding task 22114 still reads Ready), ${W(21057)} (PR ${P(3721)}) and ${W(22110)} (PR ${P(3691)}); each review task has a comment. 22110 carries step 6459 (on 1119), and Duncan's preliminary test of it is Ready. 22471 (PR ${P(3746)}) is new since Monday afternoon. The Projects chain on 20104 stays bottom-up: 3341 → 3342 → 3343 → 3344 after 3336. ${neilConf} of your pull requests conflict.`,
          queueFrom: ['reviews', 'Neil', { ver: PH }], exclude: [20104, 22748, 22749, 22750, 22751, 22730],
          needs: ['19304|Code Review|Neil', '21057|Code Review|Neil', '22110|Code Review|Neil', '22471|Code Review|Neil', '!21742|Code Review', '21742|Preliminary Test|David Pinder']
        },
        {
          id: 'nr-neil-other-t19', who: 'Neil', when: 'then', mins: '',
          what: `Your other Next-release work: Agreement Wizard ${W(18296)}'s coding (David's test waits on it and on Ian's review), the query on ${W(20622)} (Additional Reports phase 3a), and "Review functionality" on ${W(20866)}.`,
          needs: ['18296|Coding|Neil', '20622|Queries|Neil', '20866|Review functionality|Neil']
        },
        {
          id: 'nr-ian-reviews-t20', who: 'Ian', when: 'then', mins: '',
          what: `Your Next-release reviews, in the order shown: ${ianRev.length} left.`,
          why: `${W(17461)} (MDawes, second-hand status on refunds): Cocoder finished its fix at 14:42 on Monday and handed the review back to you; PR ${P(3291)} no longer conflicts, and its step 6469 is on 1119. PR ${P(3603)} carries six Task Calendar cards (21519–21524) and one review covers them all; Cocoder pushed a fix round to it on Monday afternoon (see the comment on the review task). Allens 22526 is below.`,
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          needs: ['17461|Code Review|Ian', '!17461|Refunding', '21519|Code Review|Ian', '17461|Test|David']
        },
        {
          id: 'nr-ian-allens-t20', who: 'Ian', when: 'then', mins: '',
          what: `${ALL}: review ${W(22526)}, BigCommerce pre-order listings: do not enable Product Tracking on stock updates. Sync Tool PR ${ST(3745)}. Then note that ${W(7563)}'s Merge task reads Ready to Start but is NOT YET: Chris has not tested 7563.`,
          why: 'Cocoder coded 22526 and raised its review for you at 14:45 on Monday, with a fix round pushed later in the afternoon. Daniel\'s test follows your review. The Allens cards carry no runway version (22526 reads feature/20318-allens-bigcommerce-parity), so this item is placed by hand (decision 5).',
          needs: ['22526|Code Review|Ian', '22526|Test|Daniel', '22526|Merge|Ian', '7563|Merge|Ian', '7563|TESTING|Chris']
        },
        {
          id: 'nr-ian-queries-t19', who: 'Ian', when: 'then', mins: 'answers',
          what: `Queries on your Next-release cards: ${BAW} ${W(18994)} (postcode area export and import), ${W(21368)} (blocking product price updates from feeds) and ${W(20700)} (Sales Enquiry's Stock Allocated options captioned the wrong way round).`,
          why: 'Each is Cocoder asking before it codes, so an answer starts the work.',
          needs: ['18994|Queries|Ian', '21368|Queries|Ian', '20700|Queries|Ian']
        },
        {
          id: 'nr-ian-18296-t20', who: 'Ian', when: 'then', mins: 'checklist',
          what: `Agreement Wizard, ${W(18296)}: test the single branch, feature/18296_merge_stage_2026_10_01, against checklist 21760 (in progress). Then repair the data written before the fix round, and re-word the "HP - Next Payment Due Default Day Of Month" setting.`,
          why: 'Cocoder closed the last six tasks on Monday morning (20224–20230) and pushed further review rounds to the branch on Monday. It has no release number and no customer tag, so it sits in tier 2. David\'s test (Ready) still waits on your review and Neil\'s coding.',
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian', '18296|Test|David', '18296|Code Review|Ian']
        },
        {
          id: 'nr-david-tests-t20', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: the BAW cards with a pull request first.',
          why: `21708 (BAW, Priority 1) leads. Its pull request is in conflict, so check which build carries it before starting; Neil, its developer, is in. ${SCH} ${W(22214)} (Routing API optimisation, PR ${P(3740)}): upgrade the test database first. ${W(22452)} (HR Analytics, SchemaChange) and ${W(22383)} (NCompass to NCompass supplier integration, PR ${P(3719)}) became Ready on Monday after Joe's reviews. On 1291 your own task 22624 (Error on using Text Contains search) is still open. 18296 is blocked behind Ian's review and Neil's coding. Neil's six called-out reviews will add their tests through the day.`,
          queueFrom: ['david', null, { ver: PH }], exclude: [21820],
          needs: ['21708|Test|David', '22214|Test|David', '22452|Test|David', '22383|Test|David', '22413|Test|David', '1291|Test|David', '1291|Error on using|David', '!22452|Code Review', '!22383|Code Review']
        },
        {
          id: 'nr-rupert-t20', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews: 21986 (in conflict) and 22273. Then the query on 20034 (autoallocation), which Neil\'s 11.20 review waits on.',
          why: '22452\'s Merge task (HR Analytics) is yours once David passes it.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert', '20034|Query|Rupert', '22452|Merge|Rupert']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t19m', who: 'Ben', when: 'then', mins: '',
          what: `Next release: ${BAW} 20570's test, then ${BAW} ${SCH} 20572's, which has been Ready since Joe reviewed it at 09:40 on Monday. Then 18224 and 21024.`,
          why: '20572\'s pull request targets releases/1119, and its schema steps 6460–6467 are on 1119. Check the card for how to set up the test database before you start. On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Ben Barter', { ver: PH }],
          needs: ['20570|Test|Ben', '!20570|Code Review', '20572|Test|Ben', '!20572|Code Review', '20572|Merge|Joe', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t20', who: 'Duncan', when: 'then', mins: '',
          what: `Next release: the preliminary test of ${SCH} ${W(22110)}, WAS picking bins and trays. Then 21057's documentation and 20013's guide.`,
          why: '22110\'s schema steps (6459 among them) are on releases/1119, so upgrade the test database first. Neil\'s review is in progress and Cocoder pushed a fix round on Monday afternoon; David\'s full test follows the review.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          needs: ['22110|Preliminary testing|Duncan', '21057|Documentation|Duncan', '20013|Update Procedure|Duncan']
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
          id: 'nr-pinder-22487-t20', who: 'Pinder', when: 'first', mins: 'answers',
          what: `The query on ${W(22487)}, Store location of Fully Tracked items at goods in (11.20): task 22731, four checks on the customer's system. Reply as a comment on card 22487, then assign the task to Copilot Coding or mark it Done.`,
          why: 'The answers decide whether the cause is the Stock Locations settings, an error during goods in (Bug 22729) or WAS choosing the wrong default location (22730, which Neil reviews this morning).',
          needs: ['22487|Queries|David Pinder']
        },
        {
          id: 'nr-pinder-21742-t20', who: 'Pinder', when: 'then', mins: '',
          what: `Preliminary test: ${W(21742)}, Stock Bins and Bin Count (Next release). Neil reviewed it again at 10:34 on Monday, and Cocoder's changes went in at 11:31, so take the newest build.`,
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
          what: 'The task-detail chain: PR 3336 (20104) is your called-out item 1 this morning; the four stacked on it follow, bottom-up, after your other reviews. Each merges through its Merge task once tested. The base PR conflicts.',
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
      q: 'Ian\'s called-out first item for Tuesday, the review of 22414 (task 22435), is already done. What should he start on?',
      c: `The steering for Tuesday puts Code Review 22435 (22414, HR Holidays entitlement balances, PR ${P(3716)}) first on Ian's list, because 22749 builds on it. The board shows Ian closed 22435 at 10:35 on Thursday 15 Oct ("Code as at 15-10-2026 10:48AM looks OK"), and PR 3716 has had one push only, on Tuesday 13 Oct, so there is nothing new to review. David's test of 22414 is Ready, and its Merge task (Ian's) is To Do. The page does not plan a closed task. It starts Ian on his ready merges (19880; 16934 held, decision 3), then 17461, Allens 22526 and PR 3603, then his queries and 18296. If a second look at 22414 was meant (for example against 22749's use of it), a new review task would lead his list on the next run. If his list runs out: Neil's standalone reviews 20620 (30m) and 22606, Rupert's 22138 (11.20, 30m), 20653's fix (11.18) or 18785's coding are candidates. Nothing has been reassigned.`
    },
    {
      q: '16194 was reopened with nothing open on it, and its pull request is still active. Complete the pull request, or raise a Merge task?',
      c: `Ian closed 16194's Merge task (21917) at 06:56 on Monday, Rupert closed the card at 11:09, and Cocoder moved the card back to In Progress at 14:33. No child task on it is open, so it is on nobody's list. Its pull request, ${P(3509)} (KE, trunking not affecting engineer availability, SchemaChange), is still active into releases/1119 and merges cleanly, but seven commits on its branch are not on 1119, the newest from Thursday 15 Oct (22576). Its schema steps 6305–6306 and setting 2241 are already on 1119, so they ship in 11.19 without the newest behaviour. Reopening the Merge task (or raising a new one) puts it back on Ian's list; completing PR 3509 into 1119 puts the code where the card says it is. Nothing is written from here.`
    },
    {
      q: '16934\'s ready merge would also complete 16933, which has not been tested. Complete it now, or wait for 16933\'s test?',
      c: `David passed 16934 (invoices shown when filtering orders on Sales Analysis) at 10:36, and its Merge task 21920 is Ready for Ian. Its pull request, ${P(3308)} (draft, into releases/1119), is shared with 16933 (Sales Analysis reports returning no invoice or order lines), whose Test task 19930 is Ready on David's list and whose Merge task 21919 is To Do. Completing PR 3308 puts both cards' code into a release, so 16933's would go in untested. Waiting for David's test of 16933 keeps the chain whole, at the cost of 16934 waiting too. Splitting the pull request is the third choice. The page holds 16934's merge (it stays on Ian's list, marked) and changes nothing.`
    },
    {
      q: '22014\'s fix went into releases/1118 before its re-test. Leave it there for Chris to test, or revert?',
      c: `Chris's test failed at 11:48 on Friday. Cocoder fixed it (Coding closed at 16:28–16:29), Joe completed PR ${P(3742)} into releases/1118 at 16:43, and he closed the review at 16:48. Monday morning's merge-ups carried it into 1119, 1120 and 1121. Chris's re-test (22671) is still Ready, and the Merge task 22334 (Ian's) is still To Do. The card is Priority 1 in 11.18, so the fix is probably wanted in 1118. Testing it there gives the same answer that a pre-merge test would have. A revert would only be needed if the re-test fails. The Sync Tool side, PR ${ST(3705)}, is still active. The page plans Chris's re-test first in his 11.18 work.`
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
  footer: `Plan for Tuesday 20 Oct 2026, built at about ${BUILT} on Monday 19 Oct (the 18:03 refresh ran late). Read from Azure DevOps and the repository at 20:31–20:40: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. "Merged" means a completed pull request into a release branch, with none still open into the card's own release. The SchemaChange tag marks a card whose branch carries a database schema step. SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task is in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};


fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
