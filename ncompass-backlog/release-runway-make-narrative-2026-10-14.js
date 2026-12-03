// Wednesday 14 Oct 2026 - a LATE refresh (~09:45): the 6pm job lapsed after Fri 9 Oct, so this plans the day already
// in progress. Everyone dedicated is in (Neil, Ian, David, Joe); Ian is back after an absence. NEW PRIORITY ORDER from
// today (Rupert, 14 Oct): tier 0 = a numeric Coding Version, lowest first; tier 1 = BAW / Reliant / Smiths cards with no
// explicit release and an active PR, by Priority; tier 2 = the rest. export-plan.ps1 Rank carries the tier digit. Lanes:
// P0 called-out + train, one lane per live release, then a Next release lane (tier-1 customer PR cards first), then P4 PRs.
// EWS (21405) and 21820 stay called out (standingPriorityOrder.overrides, confirmed 14 Oct).
// REFRESH (same day, after ~10:25): Allens joins the customer group (Reliant / BAW / Smiths / Allens, one equal group) in
// tier 1 and in the customer key. prev/ is now this morning's snapshot, so "moved since Friday" is fixed at the morning's
// figures. Since the morning: Ian's three 11.19 send-back fixes went to Cocoder, 20661's review went back to To Do, 17704's
// query closed. No day review (the morning page already reviewed 12 Oct).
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

const PACE = 540;   // David: estimated minutes of tests closed per working day, 30 Sep - 13 Oct (actuals.ps1)
const BUILT = process.argv[2] || '10:35';   // this refresh; the first plan of the day went out at about 09:45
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
    id: `p0-joe-train-${s.from}-${s.to}-t14`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${s.from === '1118' ? `1118 carries Cocoder's 22452 schema reservation (lngDatabaseSchemaVersion ${sch[1118]} against ${sch[1119]} on 1119). ` : ''}Keep every schema step and setting number as the older branch has it.`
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

const N = {
  titleDate: '',
  planDate: '2026-10-14',
  mastDate: `Wed 14 Oct · Refreshed at ${BUILT}: Allens cards now rank with the customer group · first plan of the day at about 09:45 · new priority order from today · everyone is in`,
  thesis: `<strong>Refreshed at ${BUILT}: Allens cards now rank with the customer group.</strong> Reliant, BAW, Smiths and Allens are one equal group. Only Ian's Allens BigCommerce parity work moves: it is at pull request with no release, so it rises from the end of his day to the head of his Next-release work, beside BAW 21333; Chris's test of 7563 and Daniel's Allens tasks are listed for the first time. No Allens card carries a release number, so the release lanes do not change. <strong>Ian is back, and the order changed this morning.</strong> Cards with a release number now come first, oldest release first; then BAW, Reliant, Smiths and Allens cards already at pull request with no release yet; then the rest — and ${moved.length} cards moved to <em>Next release</em> since Friday (${movedText}), so most of the board now sits in the last two tiers. Ian returns to ${rev('Ian').length} reviews: ${ianRel.length} in a release lead his day (two 11.18) — his three 11.19 send-back fixes went to Cocoder at 10:22; ${rev('Ian').filter(conf).length} of the ${rev('Ian').length} pull requests conflict. Nobody has a merge ready to complete. EWS still has no build: PR 3578 conflicts, ${ewsBehind} commits behind 1118, and still targets 1118 for an 11.19 card — four working days on Joe's list, with 21820's send-back. David has about ${days(relMins)} days of release-numbered tests before he reaches the BAW Next-release cards.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `The order changed today (14 Oct): a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else (Allens joined the group in this refresh). Under it David has about ${hours(relMins)} hours of release-numbered tests ready before EWS's re-test — about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day — so the BAW Next-release tests start around Monday. ${mergeTasks.length} Merge tasks are open across the releases and Next release; none is ready to complete (Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}). The gap since Monday 12 Oct had no plan and no plan review: Tuesday 13 Oct ran without a page.`,
  notes: {
    Ian: `Welcome back. The order changed this morning — cards with a release number first. So: your two 11.18 reviews (both Sync Tool pull requests), then 1280, 16194 and 14453 — your three 11.19 send-back fixes (1232, 15660, 19108) went to Cocoder at 10:22. Then Allens and BAW at pull request: the Allens BigCommerce parity merge and review (22113, 20318), then the BAW Next-release reviews (21333, 22001), then the rest of your ${rev('Ian').length} reviews in the order shown — ${rev('Ian').filter(conf).length} of them conflict, so check the NEEDS REBASE flag before you start one. None of your ${mergeHolders.Ian || 0} Merge tasks is ready yet: each comes back after its test. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    Neil: `New order from today: 20035 (11.19) and 22487 (11.20) lead, then the BAW Next-release reviews (19304, 20570, 21057), then the rest — 21742 is in progress. 20100's question (where the Default Assigned To setting lives) is 11.19 and has waited since 21 Sep; David's test of it is ready. Review, check locally, move the Test task to Ready to Start, and leave the merge.`,
    Joe: `21820's send-back first, then EWS's PR 3578 (re-target it at releases/1119 and clear its conflicts so David has a build) — both have sat on your list since Friday. ${trainLive.length ? 'The merge-up before them. ' : ''}20661's review went back to To Do at 10:09, so it is off your list until it is set Ready. Then the BAW Next-release reviews: 21791, the two from the Sale window batch (21804, 21819) and 20572 (Ben's test waits on it). Complete a pull request only from its Merge task after the tester's pass.`,
    David: `21820 and EWS stay on top when Joe has the fix and the build. Then the new order: 11.18 first — 21473 and 21183 (merged), 15210 (Joe's answers are in), 22147, 21009, 22270 — then 11.19 and 11.20, then the BAW Next-release cards. 21472's "Verify expected behaviour" is yours now. Please put the actual minutes in your closing comments.`,
    Rupert: `Release notes: 21257 (11.18, drafted) is the only card left with nothing else open. Then 20653's fix (Daniel's failed test), your review of 22138 (11.20), the Queries task on 22414 (Ian's review waits on it), your Next-release reviews and the guides. Decisions below.`,
    Jordan: `11.17 first: 14698 (in progress), 15446 and 21265. Then 14913 in 11.18, then 5898 (Next release).`,
    Daniel: `11.17 first: 16310's test, then its documentation and four more pages. Then 11.18: 14731 (Reliant; on a pass, move its Merge task to Ready to Start for Joe); 20653's re-test follows Rupert's fix. Last, the Allens tasks the page did not list before: 22024's test and page, 19878's page and the query on 16438.`,
    Duncan: `11.17 first: 18568's test and documentation (in progress) and four pages. Then 11.18: 18620 and 19744 (in progress), and 21580's test — moved to you since Friday. 21472's question has moved to David.`,
    Chris: `11.17: 18066 (Reliant, Sync Tool — its merge is Ian's) and 21369 (Sync Tool — its merge is Joe's), then 20260's documentation. 19065's test (11.18) follows Ian's review today. Then Allens: 7563's test (Sync Tool) — its Merge task is Ian's.`,
    Christopher: `11.18: 19860, the NCompass half of the Shopify work, then 14913's documentation.`,
    Sam: `11.17 first: 18998's test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica's file format on 18435 (David's test waits on it) and 18639's page.`,
    Ben: `11.17 first: 16209 (Smiths) and 19760. Then six 11.18 pages, then Next release: 20572's test waits on Joe's review, so start with 18224 or 21024.`,
    Harrison: 'One documentation task, 21618 (BAW).',
    Charlie: 'One documentation task, 22147 (BAW, 11.18): Tradeplace Batch Refresh — David is testing it.',
    Pinder: 'One documentation task, 22110 (WAS picking bins and trays, Next release).'
  },
  tiles: [
    { who: 'Ian', label: 'Ian', n: String(rev('Ian').length), what: `reviews, back today · ${ianRel.length} in a release lead · ${hours(revMins('Ian'))} h estimated on ${rev('Ian').filter(r => r.cr).length} of them · ${rev('Ian').filter(conf).length} conflict · plus the Allens parity review and merge (20318, 22113), now with BAW`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) before the BAW Next-release tests · 21820 and EWS wait on Joe`, bind: true },
    { who: 'Joe', label: 'Joe', n: `2 + ${rev('Joe').length}`, what: `21820's send-back and EWS's pull request — both four days on his list, each gates David · then ${rev('Joe').length} reviews, ${hours(revMins('Joe'))} h estimated`, bind: true },
    { who: 'Neil', label: 'Neil', n: String(rev('Neil').length), what: `reviews, about ${hours(revMins('Neil'))} hours where estimated · 20035 and 22487 are in releases; the rest are Next release` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${moved.length} moved there since Friday · ${phPrsOld} of their ${phPrs.length} pull requests still target 1119–1121, not the schema branch` }
  ],
  steering: [
    `<b>New priority order (from today, 14 Oct)</b> — tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}); within a release, code already merged first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet (<em>Next Release After Tested OK</em>) and an active pull request, by Priority alone. Tier 2: everything else. The 5 Oct order ranked a Next-release card with ${RR.schemaVersion}; now it comes after 11.20. So David's 11.19 and 11.20 tests jump up to eighteen places (EWS, 14780, 17544, 19970, 20725…), and the BAW Next-release tests drop nine to eleven (21708, 21619, 22220, 21811…), 21167 twenty-six; Ian's 11.19 and 11.20 reviews (16194, 1280, 14453) jump thirty-seven.`,
    `<b>Refreshed at ${BUILT}</b> — Allens joined the customer group: Reliant, BAW, Smiths and Allens are one equal group, in tier 1 and in the customer key. What moved: Ian's ${ALL} parity work (${W(20318)}'s review, ${W(22113)}'s merge into the 20318 branch) rose from last on his list to the head of his Next-release work, level with BAW 21333 at Priority 2 and above 22001 (Priority 4). Chris's test of ${ALL} ${W(7563)} and Daniel's Allens tasks are listed for the first time. No other list changed because of Allens: the only Allens card with a release-runway version, 2438 (DAKIS, Next release), has no task. Also since 09:45: Ian's three 11.19 send-back fixes went to Cocoder (10:22), 20661's review went back to To Do (10:09), 17704's query closed.`,
    '<b>Applied</b> — two cards stay above the order: 21820 (Reliant, now Next release) and EWS (21405, 11.19), confirmed in today\'s order. That settles decision 8 of the 12 Oct page.',
    '<b>Test, then merge (since 5 Oct)</b> — a pull request is completed only after testing passes, by the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    '<b>Applied</b> — working pattern: Neil, Ian, David and Joe are all in today (Ian 07:00–15:30, Neil 08:00–16:30, David and Joe 09:00–17:30). Ian is back after an absence. Coming up: Ian also works Mon 19 and Tue 20 Oct; Neil and Ian are both off Mon 26 – Fri 30 Oct.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day over his last ten working days. A SchemaChange test says so on its row: upgrade the test database first.`,
    `<b>Expired</b> — Monday's page (built Fri 9 Oct). The 6pm job lapsed after Friday, so Tuesday 13 Oct had no page and no review; today's first plan went out late, at about 09:45. Tuesday on the board: David closed five tests (21257, 21740, 21804, 22473, 20062), Neil six reviews and completed three pull requests, Joe three merges and three 1118 → 1119 merge-ups, Cocoder 24 coding tasks.`,
    `<b>New flags</b> — ${moved.length} cards moved to Next release since Friday (${movedText}); ${phPrsOld} of the ${phPrs.length} Next-release pull requests still target 1119, 1120 or 1121 rather than ${RR.schemaBranch} — each is retargeted when its Merge task chooses the release. Merges outside test, then merge: Monday three (PR 3709 for 20009 and PR 3711 for 22369, both before their tests; PR 3688 with no card), Tuesday three (PR 3689 for 22205 with its Test task removed; PRs 3710 and 3715 for 20062 before Jordan's and David's tests). ${conflicts} pull requests conflict, against 26 on Friday. 22219 (BAW) has its pull request in the NCM repository, so the export reads it as having none and ranks it in tier 2.`,
    '<b>Carried</b> — 18998\'s review has no reviewer (decision 1); 21582\'s Part 2 has no card (decision 2); Neil left no trace on Monday as well as Thursday 8 Oct (decision 7).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'The called-out cards: 21820 and EWS',
      sub: 'Both sit above the order; both wait on Joe before David can test them, and both have been on Joe\'s list since Friday.',
      items: [
        ...trainLive,
        {
          id: 'p0-joe-21820-fix-t12', who: 'Joe', when: 'first', mins: 'fix',
          what: `<strong>Called out:</strong> fix David's send-back on ${REL} ${W(21820)} — Field Call Import: the import line in the email confirmation, within the results of each row (raised Fri 9 Oct 10:52).`,
          why: 'David\'s re-test waits on it. Its pull request, PR 3630, targets releases/1119; the card is Next release since Friday, so its Merge task chooses the release after the test.',
          needs: ['21820|ProcessSpreadsheet|Joe', '21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-joe-ews-pr-t07', who: 'Joe', when: 'then', mins: '~1h',
          what: `${W(21405)} ${SCH} EWS's pull request ${P(3578)}: re-target it at releases/1119 — the card is 11.19 — and merge that branch into it to clear the conflicts (${ewsBehind} commits behind 1118).`,
          why: 'David cannot test EWS without a build of this pull request. Exchange Online has blocked EWS since 1 Oct. Keep every schema step and setting number as the release branch has it.',
          needs: ['21405|Merge|Joe', '21405|Test|David']
        },
        {
          id: 'p0-david-21820-t12', who: 'David', when: 'when Joe\'s fix is in', whenCls: 'soft', mins: 're-test',
          what: `<strong>Called out:</strong> re-test ${REL} ${W(21820)} — Field Call Import — once Joe has fixed your send-back; on a pass, move its Merge task to Ready to Start.`,
          needs: ['21820|Test|David', '21820|Merge|Joe']
        },
        {
          id: 'p0-david-ews-t09', who: 'David', when: 'when the build exists', whenCls: 'soft', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH} — EWS → Graph, on the PR ${P(3578)} build only. Cocoder's answer on the card (Thu 8 Oct) lists every setting from scratch; no tenant ID is needed.`,
          why: 'The Send As refusal from Wednesday 7 Oct may still apply to the test mailbox — decision 6.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17 — finish it: ${v17.length} cards`,
      sub: `No developer work is left in 11.17 except 18998's review, which has no reviewer. What remains is the support testers' work and documentation. Code already merged first.`,
      items: [
        {
          id: 'p1-jordan-1117-t08', who: 'Jordan', when: 'first', mins: '',
          what: 'Your three 11.17 tests — in the order shown.',
          why: '14698 is in progress — its code is in 1117 (PR 3229) and PR 3500 is a live follow-up; its Merge task is Joe\'s. 15446 has no pull request: check what to test on before starting. 21265\'s Merge task is Ian\'s. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.17'] }],
          needs: ['14698|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan', '14698|Merge|Joe', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t08', who: 'Chris', when: 'first', mins: '',
          what: `Your 11.17 work — ${REL} 18066 (Sync Tool PR ${ST(3428)}) and 21369 (Sync Tool PR ${ST(3569)}), then 20260's documentation.`,
          why: 'Both are Sync Tool cards: test on the Sync Tool builds. On a pass, move the card\'s Merge task to Ready to Start — 18066\'s is Ian\'s, 21369\'s is Joe\'s. 19065\'s test (11.18) is yours once Ian has reviewed it today.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.17'] }],
          needs: ['18066|Test|Chris', '21369|Test|Chris', '18066|Merge|Ian', '21369|Merge|Joe', '20260|Documentation|Chris', '19065|Test|Chris']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '',
          what: '11.17 — 16310\'s test first (its code is in 1117), then its documentation and four more pages.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.17'] }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel', '19553|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '',
          what: `11.17 — ${REL} 18568's test and documentation (both in progress), then four pages, two of them Reliant.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.17'] }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan', '19741|Documentation|Duncan']
        },
        {
          id: 'p1-sam-1117-t05', who: 'Sam', when: 'first', mins: '',
          what: '11.17 — 18998\'s test, then two pages (17719, 18745; both merged).',
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 1): read the query on the card before spending the 60 minutes.',
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.17'] }],
          needs: ['18998|Test|Sam', '18998|Code Review|', '17719|Documentation|Sam']
        },
        {
          id: 'p1-ben-1117-t05', who: 'Ben', when: 'first', mins: '',
          what: `11.17 — ${SMI} 16209's documentation (Smiths TV: email the customer when an item comes off back order), then 19760 (Kit Products).`,
          queueFrom: ['others', 'Ben Barter', { ver: ['11.17'] }],
          needs: ['16209|Documentation|Ben', '19760|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18 — then finish this: ${v18.length} cards`,
      sub: `Merged code first: David's 21473 and 21183. Then 15210 (Joe's answers are in), 22147, 21009 and 22270 for David; Ian's two Sync Tool reviews; 21580 for Duncan, 14731 for Daniel. 21257 is the only 11.18 card left with nothing but its release note.`,
      items: [
        {
          id: 'p2-ian-1118-t14', who: 'Ian', when: 'first', mins: '',
          what: 'Your two 11.18 reviews — both Sync Tool pull requests.',
          why: `19065 (WooCommerce Sync Blocking) is Sync Tool PR ${ST(3632)} into releases/51.11.18; 22014 (marketing consent on web customers) is Sync Tool PR ${ST(3705)}. The page reads them as "no PR" because it only lists the NCompass repository. Chris tests 19065 and Jordan 22014 after you.`,
          queueFrom: ['reviews', 'Ian', { ver: ['11.18'] }],
          needs: ['19065|Code Review|Ian', '22014|Code Review|Ian', '19065|Test|Chris', '22014|Test|Jordan']
        },
        {
          id: 'p2-david-1118-t14', who: 'David', when: 'first', mins: '',
          what: '11.18 — merged code first.',
          why: '21473 and 21183 are already on releases/1118: a pass closes the card. 15210\'s two questions to Joe are answered (his tasks closed), so its test is unblocked — SchemaChange, upgrade the test database first. Then 22147 (BAW), 21009 (Argos) and 22270. On each pass of a card with a Merge task, move it to Ready to Start.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          needs: ['21473|Test|David', '21183|Test|David', '15210|Test|David', '22147|Test|David', '21009|Test|David', '22270|Test|David', '!15210|Add Serial']
        },
        {
          id: 'p2-rupert-21257-t14', who: 'Rupert', when: 'first', mins: '1 card',
          what: `Release notes — ${W(21257)} (11.18, arrears letter counts): drafted; its code is on releases/1118 (PR ${P(3704)}, Tuesday) and nothing else is open. Accept and close.`,
          needs: ['21257|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'then', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH} — Service Job AI Summary: Daniel's test failed on Thu 8 Oct (closed or cancelled jobs show). His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t14', who: 'Duncan', when: 'then', mins: '',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) and ${REL} ${SCH} 19744 (in progress), then ${REL} ${SCH} ${W(21580)}'s test (moved to you since Friday), then the pages.`,
          why: '19744 and 21580 carry SchemaChange: upgrade the test database first. 21580\'s pull request (PR 3657) went into conflict since Friday. On a pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '21580|Test|Duncan', '19744|Merge|Joe', '21580|Documentation|Duncan']
        },
        {
          id: 'p2-daniel-1118-t09', who: 'Daniel', when: 'then', mins: '',
          what: `Then 11.18 — ${REL} 14731 (draft PR 3521, now in conflict). 20653's re-test follows Rupert's fix.`,
          why: 'Test on B&Q staging as David noted on 25 Sep, and on a pass move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.18'] }],
          needs: ['14731|Test|Daniel', '14731|Merge|Joe', '20653|Test|Daniel']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — the file format with Pacifica on ${BAW} ${W(18435)} (in progress; David's test waits on it), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.18'] }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t14', who: 'Ben', when: 'then', mins: '',
          what: 'Then the 11.18 pages — 15210\'s among them, once David has tested it.',
          queueFrom: ['others', 'Ben Barter', { ver: ['11.18'] }],
          needs: ['15210|Documentation|Ben', '18225|Documentation|Ben']
        },
        {
          id: 'p2-charlie-22147-t09', who: 'Charlie', mins: 'doc',
          what: `Documentation — ${BAW} ${W(22147)}: Tradeplace Batch Refresh (11.18). David is testing it.`,
          queueFrom: ['others', 'Charlie Reeves', { ver: ['11.18'] }],
          needs: ['22147|Documentation|Charlie', '22147|Test|David']
        },
        {
          id: 'p2-jordan-1118-t08', who: 'Jordan', when: 'then', mins: '',
          what: `Then 11.18 — 14913 (Sync Tool PR ${ST(3501)}; its Merge task is Joe's).`,
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          needs: ['14913|Test|Jordan', '14913|Merge|Joe']
        },
        {
          id: 'p2-chrisli-19860-t14', who: 'Christopher', when: 'first', mins: '',
          what: `11.18 — ${W(19860)} ${SCH}, the NCompass half of the Shopify work, then 14913's documentation.`,
          why: '19860 carries SchemaChange: ask Joe which NCompass build carries it and upgrade the test database before testing the NCompass-managed token mode. Its merge (the older "Merge and compile once tested" task) is Joe\'s.',
          queueFrom: ['others', 'Christopher Li', { ver: ['11.18'] }],
          needs: ['19860|Test|Christopher', '19860|Merge|Joe', '14913|Documentation|Christopher']
        },
        ...mergeItem('Joe', 'as they arrive'),
        ...mergeItem('Neil', 'as they arrive'),
        ...mergeItem('Ian', 'as they arrive')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.19 and 11.20 — then these: ${v19.length + v20.length} cards`,
      sub: `The same order inside each release: merged first, then schema, then customer, then Service Job. Since Friday ${movedFrom['11.19'] || 0} cards left 11.19 and ${movedFrom['11.20'] || 0} left 11.20 for Next release, so what is here is what still carries a release number.`,
      items: [
        {
          id: 'p3-ian-reviews-t14', who: 'Ian', when: 'then', mins: '',
          what: 'Your 11.19 and 11.20 reviews.',
          why: '1280 (PR 3634) is clean. 16194 (SchemaChange) and 14453 both need a rebase first. 14453\'s code is already on releases/1118 (PR 3535, completed by Joe on 8 Oct before your review and David\'s test) — decision 5.',
          queueFrom: ['reviews', 'Ian', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['1280|Code Review|Ian', '16194|Code Review|Ian', '14453|Code Review|Ian', '14453|Test|David']
        },
        {
          id: 'p3-neil-rel-t14', who: 'Neil', when: 'first', mins: '',
          what: 'Your 11.19 and 11.20 reviews — 20035 then 22487.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['20035|Code Review|Neil', '22487|Code Review|Neil']
        },
        {
          id: 'p3-neil-20100-t14', who: 'Neil', when: 'then', mins: 'answer',
          what: `${W(20100)} (11.19) — confirm where the "Default Assigned To For All Tasks" setting lives. Open since 21 Sep; David's test of the card is ready, and its code is on releases/1118.`,
          needs: ['20100|Confirm location|Neil', '20100|Test|David']
        },
        {
          id: 'p3-david-rel-t14', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '14780, 17544, 14024, 1261 and 20100 (11.19) and 19970, 20725, 22159, 21050 and 21052 (11.20) are on their release branches already: a pass closes the card. EWS is above, not here. The SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }], exclude: [21820, 21405],
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David']
        },
        {
          id: 'p3-david-21472-t14', who: 'David', when: 'then', mins: 'check',
          what: `${W(21472)} — Stock Move for Bins (11.19): <em>Verify expected behaviour</em> is yours now (moved to you on Tuesday). Its test closed; the code is on 1118, 1119 and 1120.`,
          needs: ['21472|Verify|David', '!21472|Test']
        },
        {
          id: 'p1-duncan-21472', who: 'Duncan', when: 'then', mins: 'doc',
          what: `Documentation — ${W(21472)} Stock Move for Bins (11.19).`,
          needs: ['21472|Documentation|Duncan']
        },
        {
          id: 'p3-rupert-22138-t14', who: 'Rupert', when: 'then', mins: '',
          what: 'Your 11.20 review — 22138 (version details in the generated release notes).',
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
          what: `Documentation — 21618 ${BAW}: the summary window on custom reports.`,
          needs: ['21618|Documentation|Harrison']
        },
        ...trainLater
      ]
    },
    {
      rank: 'Next', colour: 'accent',
      title: `Next release — ${vNext.length} cards with no release yet`,
      sub: 'After every numbered release. BAW, Reliant, Smiths and Allens cards that already have a pull request come first, by their Priority field; then the rest by the 5 Oct keys. Each card\'s release is chosen at its Merge task, after the test.',
      items: [
        {
          id: 'nr-ian-allens-t14', who: 'Ian', when: 'then', mins: '',
          what: `${ALL} BigCommerce parity (Sync Tool) — first ${W(22113)}'s <em>Post Test Merge to 20318</em> (PR ${ST(3671)} into the 20318 branch, clean), then your review of ${W(20318)} (in progress since 5 Oct, PR ${ST(3388)}). 20318's own Merge task and ${W(7563)}'s also read Ready to Start: both are NOT YET — 20318's review is still open and 7563 is still with Chris to test.`,
          why: 'Allens joined the customer group in this refresh. These cards have no release (Coding Version n/a) and an active pull request, so they rank in tier 1 by Priority: 20318 is Priority 2, level with BAW 21333 and above 22001 (Priority 4). The page\'s queues read only release-numbered cards, so this item is placed by hand.',
          needs: ['20318|Code Review|Ian', '20318|Merge|Ian', '7563|Merge|Ian', '22113|Post Test|Ian', '7563|TESTING|Chris']
        },
        {
          id: 'nr-ian-reviews-t14', who: 'Ian', when: 'then', mins: '',
          what: `Your Next-release reviews — ${BAW} 21333 and 22001 first, then the rest in the order shown.`,
          why: `${rev('Ian').filter(r => isPH(r) && conf(r)).length} of these pull requests conflict (NEEDS REBASE): ask the developer for a rebase before reviewing rather than reviewing twice. 22414 (HR entitlement balances) has a Queries task open with Rupert — read it first. PR 3603 carries seven Task Calendar cards (21518–21524): one review covers them.`,
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          needs: ['21333|Code Review|Ian', '22001|Code Review|Ian', '22414|Code Review|Ian', '22414|Queries|Rupert']
        },
        {
          id: 'nr-ian-18296-t14', who: 'Ian', when: 'then', mins: 'coding',
          what: `Agreement Wizard — ${W(18296)}: the combined check of the fix round (in progress), the repair of data written before it, and re-wording the "HP - Next Payment Due Default Day Of Month" setting.`,
          why: 'No release number and no customer tag, so it sits in tier 2. David\'s test (Ready) waits on your review and Neil\'s coding.',
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian', '18296|Test|David']
        },
        {
          id: 'nr-neil-reviews-t14', who: 'Neil', when: 'then', mins: '',
          what: `Your Next-release reviews — ${BAW} 19304, 20570 and ${SCH} 21057 first, then 21742 (in progress) and the rest.`,
          why: 'Ben\'s re-test of 20570 follows your review. The Anywhere Projects chain stays bottom-up: 3336 first (in conflict), then 3341 → 3342 → 3343 → 3344. 22110 (WAS picking bins and trays) is ten hours.',
          queueFrom: ['reviews', 'Neil', { ver: PH }],
          needs: ['19304|Code Review|Neil', '20570|Code Review|Neil', '21057|Code Review|Neil', '21742|Code Review|Neil']
        },
        {
          id: 'nr-joe-reviews-t14', who: 'Joe', when: 'then', mins: '',
          what: `Your Next-release reviews — ${BAW} 21791, 21804, 21819 and 20572 first.`,
          why: '21804 and 21819 are two of the seven cards in Cocoder\'s Sale window batch, PR 3703. 20572 (Engineer Coverage Rules) is fifteen hours and Ben\'s test is already Ready behind it. 19861\'s pull request conflicts.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          needs: ['21791|Code Review|Joe', '21804|Code Review|Joe', '21819|Code Review|Joe', '20572|Code Review|Joe', '20572|Test|Ben']
        },
        {
          id: 'nr-joe-18785-t14', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)} — Programmatic PDF995 Checks (Next release since Friday). Cocoder's draft is PR ${P(3679)}.`,
          needs: ['18785|Coding|Joe']
        },
        {
          id: 'nr-joe-queries-t14', who: 'Joe', mins: 'answers',
          what: `Queries on your cards — ${BAW} ${W(21781)} Routing Pins Visibility first, then 7370, 18446 and 22444 (17704's closed this morning).`,
          needs: ['21781|Queries|Joe', '22444|Queries|Joe', '!17704|Queries']
        },
        {
          id: 'nr-david-tests-t14', who: 'David', when: 'then', mins: '',
          what: 'Then Next release — the BAW cards with a pull request first.',
          why: '21708 (BAW, Priority 1) leads; its pull request is in conflict, so ask Neil which build carries it. 21811, 21813 and 21816 come from the Sale window batch PR 3703. 18296 is blocked behind Ian\'s review and Neil\'s coding.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21820],
          needs: ['21708|Test|David', '21619|Test|David', '22220|Test|David']
        },
        {
          id: 'nr-rupert-t14', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews — 22452, 21986 and 22273.',
          why: 'Also: the Queries task on 22414 — Ian\'s review of it waits on your answer.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['22452|Code Review|Rupert', '21986|Code Review|Rupert', '22273|Code Review|Rupert', '22414|Queries|Rupert']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding — ${W(20578)} ARNIE (PR ${P(3431)}), Next release since Friday.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t14', who: 'Ben', when: 'then', mins: '',
          what: `Next release — 18224 or 21024 first: ${BAW} ${SCH} 20572's test waits on Joe's review.`,
          queueFrom: ['others', 'Ben Barter', { ver: PH }],
          needs: ['20572|Test|Ben', '20572|Code Review|Joe', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t14', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release — 21057\'s documentation, 20013\'s guide and the query on 20034.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          needs: ['21057|Documentation|Duncan']
        },
        {
          id: 'nr-sam-t14', who: 'Sam', when: 'then', mins: '',
          what: `Next release — the spec review on ${BAW} 20828 (Next Allowed Stock Location Scan).`,
          queueFrom: ['others', 'Sam Newsome', { ver: PH }],
          needs: ['20828|Spec Review|Sam']
        },
        {
          id: 'nr-jordan-t14', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release — 5898\'s test (GLM customer sync; merged), then 3355\'s notes.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          needs: ['5898|Test|Jordan']
        },
        {
          id: 'nr-chris-7563-t14b', who: 'Chris', when: 'then', mins: '',
          what: `${ALL} ${W(7563)} Used Item Creation (BigCommerce) — <em>TESTING - Post AI SWEEP</em>, on the Sync Tool build of PR ${ST(3187)}.`,
          why: 'Allens is in the customer group from this refresh and 7563 has an active pull request with no release, so it ranks in tier 1, after your release-numbered work. On a pass, move its Merge task to Ready to Start for Ian.',
          needs: ['7563|TESTING|Chris', '7563|Merge|Ian']
        },
        {
          id: 'nr-daniel-allens-t14b', who: 'Daniel', when: 'last', mins: '',
          what: `${ALL} — ${W(22024)} Changes to Out of Stock Listings: its test and documentation; ${W(19878)} Pre-Order Items: documentation; ${W(16438)} variant options on BigCommerce used items: the query.`,
          why: 'None has an active pull request (22024\'s, Sync Tool PR 3694, completed into the 20318 branch), so they rank in tier 2, after your numbered-release work. The page did not list them before: they carry no release number.',
          needs: ['22024|Testing|Daniel', '22024|Documentation|Daniel', '19878|Documentation|Daniel', '16438|Queries|Daniel']
        },
        {
          id: 'nr-pinder-t14', who: 'Pinder', mins: 'doc',
          what: `Documentation — ${W(22110)} ${SCH} WAS picking bins and trays (Next release).`,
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
          what: 'The task-detail chain — the same five PRs as your review list. Review bottom-up; each merges through its Merge task once tested. Its base conflicts.',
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
            `${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1119, 1120, 1121) <em>no card</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps <em>both now CONFLICT</em>`,
            `${P(3572)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency <em>3574 and 3575 now CONFLICT</em>`
          ]
        },
        {
          id: 'p5-old', who: 'Rupert', mins: '−3 · to decide',
          what: 'The three ancient PRs — two in conflict.',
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
      q: 'Allens cards carry no runway version. Gather them, or keep placing them by hand?',
      c: `Of the eleven open Allens cards, only 2438 (DAKIS, Next release, no task) has a version the page reads. The rest carry "n/a", "Allens special BIG build of the sync tool", "Allens in the special BIG Parity branch" or a feature-branch name, and their pull requests target Sync Tool feature branches (the 7563 → 20318 → 22113 stack), not a release. So the queues cannot see them, and this refresh placed Ian's, Chris's and Daniel's Allens work by hand, treating "n/a" as no release (tier 1 where a pull request is active). Reading those values as Next release in the gather would rank them automatically; until then they stay hand-placed. 20318, 22024 and 22246 carry the Allens tag; the others are Allens only by title.`
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. It is the last review in 11.17; the release cannot close with it open.'
    },
    {
      q: '21582\'s Part 2 — the export to Stream — is it still needed?',
      c: 'Joe removed 21582 on Fri 2 Oct, moving its import to 21820. Part 2 (the carrier column, a default service level, the Services or Service header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526, now in conflict), with Duncan\'s test in progress.'
    },
    {
      q: 'Merges outside test, then merge — six more on Monday and Tuesday. Re-state the rule, or name the exceptions?',
      c: 'Monday: Joe completed PR 3709 (20009, BAW) at 10:05 with its Merge task removed, before David\'s test at 10:39, and PR 3711 (22369, into releases/1116) at 17:24 with its test still open; PR 3688 at 11:45 has no card. Tuesday: Neil completed PR 3689 (22205, the unit-test fix) at 12:44 with its Test task removed, and PRs 3710 (09:28) and 3715 (12:23) for 20062 before Jordan\'s and David\'s tests. That is twenty-one in six working days. If tooling and unit-test fixes need no tester, saying which keeps the chain honest.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the new order every one of them ranks above all Next-release work, yet while they stay the release cannot close; moving the ones it does not need leaves the ${v18.length - notStarted.length} cards actually in flight. Four other 11.18 cards went to Next release since Friday.`
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks — remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
    {
      q: '14453 (an 11.20 card) is on releases/1118 without its review or test. Keep it there?',
      c: 'Joe completed PR 3535 (Dalzells — credit limit warning) into releases/1118 on Thu 8 Oct; Ian\'s review (back today, in his 11.20 slot) and David\'s test are still open, and its 1119 and 1120 pull requests (3536, 3534) now both conflict. It ships with 11.18 unless reverted. Have it reviewed and tested against 1118 now — which would lift it above the order — or leave it in 11.20\'s place?'
    },
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'The test on Wed 7 Oct was refused by Microsoft Graph with 403 Send As denied — a recipient permission granted in the Microsoft 365 admin centre. Cocoder\'s answer covers the NCompass settings, but the mailbox permission is outside NCompass. Exchange Online has blocked EWS since 1 Oct.'
    },
    {
      q: 'Neil left no trace on Monday 12 Oct, as on Thursday 8 Oct. Was he away?',
      c: 'He closed or raised no task, completed no pull request and pushed no commit on either day, both normally his. Ian\'s absence you have told us about. If Neil was away, recording it in the steering stops the day review reading his list as planned work left.'
    },
    {
      q: '22219 (BAW) has its pull request in the NCM repository. Count it as at pull request stage?',
      c: 'The new tier 1 needs an active pull request, and the export reads only NCompass pull requests, so 22219 (Filter for cancelled field calls, NCM PR 3707) ranks in tier 2 — David\'s test of it sits 33rd. Counting pull requests in every repository would move it up with the other BAW cards; until then it stays where the export puts it.'
    },
    {
      q: `${phPrsOld} Next-release pull requests still target 1119–1121, not ${RR.schemaBranch}. Leave them?`,
      c: `Since Friday ${moved.length} cards moved from 11.18–11.20 to Next release. A Next-release card is coded against the schema branch and its Merge task retargets the pull request when it chooses the release, so they can stay as they are — but a card that already depends on a 1119 or 1120 change can only be released into that branch or later. The page applies the order to them as Next release and changes nothing.`
    }
  ],
  footer: `Refreshed at ${BUILT} on Wednesday 14 Oct 2026 (Allens joined the customer group; first plan of the day at about 09:45, the evening job having lapsed after Friday), from Azure DevOps and the repository read at 10:26–10:35: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. "Merged" is a completed pull request into a release branch with none still open into the card's own release; the SchemaChange tag marks a card whose branch carries a database schema step; SJ is the card's Service Job number. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered excl. EWS = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · moved to Next ${moved.length} (${movedText}) · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length}`);

