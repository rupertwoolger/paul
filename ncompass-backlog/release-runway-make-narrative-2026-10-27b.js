// Tuesday 27 Oct 2026 - SAME-DAY MIDDAY REFRESH (Rupert asked at 13:14). Board read 13:17-13:25 (UK time, GMT), git fetched ~13:30.
// Plans what is still to do today. Skeleton crew: Neil and Ian off all week (back Mon 2 Nov); Joe on Clover (22934), his
// second and last Clover day, then off Fri 30 Oct; Rupert in today, off Wed 28 - Thu 29.
// Day review: this morning's page (built Mon ~20:20) reviewed for today so far, with --now (not a late run). Monday is not
// reviewed again. 11.16 left backlog.json runReleaseBranches this morning: it is listed nowhere.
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

const PACE = 397;   // David: estimated minutes of tests closed per working day, 12 - 23 Oct (actuals.ps1: 3,970 over ten days)
const BUILT = process.argv[2] || '13:28';   // Tuesday midday refresh, board read 13:17-13:25
const D = readJson('plan-data.json');
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const PREV = readJson('prev/cards-by-version.json').items;
// the release timeline's own lists (timeline.js): every decision about the target release reads them, never hand-typed ids
const TLJ = fs.existsSync('timeline.json') ? readJson('timeline.json') : null;
const andJoin = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const tlChips = k => TLJ && !TLJ.empty ? TLJ.chips[k].map(c => W(c.card)) : [];
const tlDay = sc => { if (!TLJ || TLJ.empty) return null; const d = TLJ.days[TLJ.scenarios[sc].last.day]; return `${d.wd} ${d.dom} ${d.mon}`; };
const tlRel = TLJ ? TLJ.release : '11.18';
const relIds18 = new Set(CARDS.filter(c => c.fields['Custom.CodingVersion'] === tlRel && !['Done', 'Removed'].includes(c.fields['System.State'])).map(c => c.id));
const heldBy = (who, re) => [...new Set(TASKS.filter(x => x.fields['System.AssignedTo'] && x.fields['System.AssignedTo'].displayName === who && re.test(x.fields['System.Title']) && relIds18.has(x.fields['System.Parent'])).map(x => x.fields['System.Parent']))].map(W);
const docsBy = {}; for (const x of TASKS) if (/^(Documentation|Update KB|Update Procedure Guides)/.test(x.fields['System.Title']) && relIds18.has(x.fields['System.Parent']) && x.fields['System.AssignedTo']) { const k = x.fields['System.AssignedTo'].displayName.split(' ')[0]; docsBy[k] = (docsBy[k] || 0) + 1; }
const docsList = Object.entries(docsBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
const docsN = Object.values(docsBy).reduce((s, v) => s + v, 0);
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const onVer = v => openCards.filter(c => [].concat(v).includes(c.fields['Custom.CodingVersion']));
const v16 = onVer('11.16'), v17 = onVer('11.17'), v18 = onVer('11.18'), v19 = onVer('11.19'), v20 = onVer('11.20'), vNext = onVer(PH);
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
const conf = r => r.pr && r.pr.merge === 'conflicts';
const ianRev = rev('Ian'), ianRevMins = sum(ianRev, 'cr'), ianUnest = ianRev.filter(r => r.cr == null).length;
const ianMerges = (D.merges.Ian || []);
const neilAll = rev('Neil'), neilConf = neilAll.filter(conf).length, neilMins = sum(neilAll, 'cr');
const joeRev = rev('Joe');

const prevVer = new Map(PREV.map(c => [c.id, c.fields['Custom.CodingVersion']]));
const chosen = openCards.filter(c => prevVer.get(c.id) === PH && /^\d+\.\d+$/.test(c.fields['Custom.CodingVersion'] || ''));
if (chosen.length) console.log('release chosen since the last run: ' + chosen.map(c => c.id + '->' + c.fields['Custom.CodingVersion']).join(', '));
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

// the release train, measured now (rev-list + merge-tree, nothing checked out; fetched at 18:39)
const GIT0 = process.env.LOCALAPPDATA + '\\Programs\\Git\\cmd\\git.exe';
const GIT = fs.existsSync(GIT0) ? GIT0 : 'git', REPO = 'C:\\Work\\nc-agent';
const git = a => { try { return execFileSync(GIT, ['-C', REPO, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim(); } catch (e) { return String(e.stdout || '').trim(); } };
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
const trainWhy = s => {
  if (s.from === '1118' && s.to === '1119') return 'It carries Monday\'s 11.18 deliveries, 22271 (PR 3812, setting 2316) and 23117 (PR 3817, settings 2318 and 2319), and this morning\'s 20653 (PR 3763). ';
  if (s.from === '1119' && s.to === '1120') return 'It carries 14780 (PR 3816, merged this morning), 23205, schema step 6500 and security function 5391 (staff analytics); the only conflict is the WebUI knowledge file, not code. ';
  if (s.from === '1120' && s.to === '1121') return '';
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t27`, who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${trainWhy(s)}Keep every schema step and setting number as the older branch has it. Clover comes first today (see decisions).`
      : `No open card carries ${dv}, so nothing waits on this.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const t1819 = tr('1119');
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);

// Tuesday: Neil and Ian are off all week (holiday); David, Joe and Rupert are in, Joe on Clover above all other work
const people = [
  { key: 'David', label: 'David' }, { key: 'Joe', label: 'Joe' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }
];


// ---------------------------------------------------------------------------------------------------------
// Tuesday 27 Oct 2026 - MIDDAY REFRESH of the day in progress (Rupert asked at 13:14). Board read 13:17-13:25, git ~13:30.
// Skeleton crew: Neil and Ian off all week (back Mon 2 Nov; Ian Wed 4 Nov); David and Joe 09:00-17:30; Joe on Clover (22934)
// for the second and last day (decision 88), off Fri 30 Oct; Rupert in today, off Wed 28 - Thu 29.
// This morning (day-events, UK time): Joe merged 14780 (Merge 23227 09:02, PR 3816 into 1119) and 20653 (Merge 22838 11:03,
// PR 3763 into 1118, after Daniel's test 10:15), reviewed Paul's three new fixes 23239 (11:33), 23238 (11:04) and 20988
// (11:26) and three of Ian's carrier-costing reviews (22996, 22997, 20989). Paul delivered 23239 (PR 3831), 20988 (PR 3832),
// 23238 (PR 3833), updated 23168 (PR 3830, delete removes Outlook / To Do / Planner items; review 23233 open) and 22452
// (PR 3720, export on the shared exporter; fresh review 23256), and applied Rupert's 15 answers on 22853 to PR 3828.
// Cocoder opened schema hundred 6500 on 1119 (e178d1fe52, version 6501) and function 5391 (de9435c07f); PR 3838 (23259)
// took the untested 11.20 work out of releases/1120 at 12:02 (19970, 21050, 21052, 22729, 22730 -> Next release) and merged
// 1120 into 1121 at 12:03. Daniel closed five cards' pages, three tests and the 22865 query; 22865 then reopened on PR 3773.
// David has closed nothing yet today; the HR Analytics deploy 22943 is in its third day. 11.16 left the live list this morning.
// Steering applied: 88 (Clover Mon-Tue, last day), 89 (Neil/Ian off w/c 26 Oct, Joe off Fri 30), 72 (schedule exceptions),
// Rupert off Wed-Thu (dated, to 30 Oct), timelineRelease 11.18 (standing), 80/81/86 standing, EWS + 21820 carried call-outs.
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const joeOrder = joeRev.map(r => r.card);
const today3 = [23239, 23238, 20988];
const N = {
  titleDate: '',
  planDate: '2026-10-27',
  mastDate: `Tue 27 Oct · midday refresh, Joe on Clover`,
  thesisLead: `<strong>David's tests are the work to move this afternoon: Joe has already reviewed this morning's three new fixes, so they and the 11.18 fixes are ready for him, after the HR Analytics deploy that is now three days late.</strong> Joe finishes Clover, then the two merge-ups; Rupert is off tomorrow and Thursday, so his decisions are best answered today.`,
  thesis: `Refreshed at midday for the rest of today. Since this morning's plan Joe merged ${W(14780)} into releases/1119 (09:02) and ${W(20653)} into releases/1118 (11:03, after Daniel's test), and reviewed Paul's three new fixes as soon as they arrived: ${W(23239)} (NCompass Today's "not run since 1897" debit-cycle line), ${W(23238)} (HR overtime pages inside NCompass, About in Anywhere) and ${W(20988)} (Approve Carrier Charges Extra Cost not saved). Their tests are now Ready on David's list. Joe also cleared three of Ian's carrier-costing reviews (${W(22996)}, ${W(22997)}, ${W(20989)}); their merges stay Ian's. Paul updated two pull requests that are back with Joe for review: Projects ${W(23168)} (${P(3830)}: deleting a task now removes its Outlook, To Do and Planner items) and HR Analytics ${W(22452)} (${P(3720)}: the export moved onto the shared exporter), and applied Rupert's fifteen answers to the staff analytics pull request ${P(3828)}. Cocoder opened schema hundred 6500 on releases/1119 (schema version 6501) with security function 5391 for staff analytics, and took the untested 11.20 work out of releases/1120 (${W(23259)}), so ${W(19970)}, ${W(21050)}, ${W(21052)}, ${W(22729)} and ${W(22730)} moved to Next release and will be merged back together once all five pass. Daniel cleared five cards' pages and three tests. The two merge-ups planned for Joe have not happened yet: 1118 → 1119 is ${t1819.n} commits behind with no conflicts. David has closed nothing yet today, and the HR Analytics deploy for Sam is in its third day. Neil and Ian are off until Mon 2 Nov (Ian Wed 4 Nov), Rupert is off Wed 28 and Thu 29 Oct, and Joe is off Fri 30 Oct.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `${TLJ && !TLJ.empty ? `<b>${tlRel} release timeline (top of the page):</b> realistic ${tlDay('realistic')}, best case ${tlDay('best')}. ` : ''}Order of 14 Oct, unchanged: a numbered release first, oldest first (11.17 has no open cards, so 11.18 leads); then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete. This morning 20653 went into 11.18 and 14780 into 11.19; five untested cards came out of 11.20. Neil holds ${neilAll.length} reviews and Ian ${ianRev.length}; both are off until next week.`,
  notes: {
    David: 'The HR Analytics deploy for Sam first, then EWS, then the 11.18 fixes, then this morning\'s new fixes in 11.19 and Next release.',
    Joe: 'Clover until it is done today. Then the two merge-ups, then your reviews in the order shown, all before your Friday off.',
    Rupert: 'You are off tomorrow and Thursday: the decisions and the quick admin first; notes, merges and spec reviews otherwise wait until Friday.',
    Jordan: '11.18 first, then the Sync Tool test for 11.19, then Next release.',
    Daniel: 'Your Next-release Reliant test, then the page, then the Allens items.',
    Duncan: '11.18 tests and pages first, then 11.19, then the Next-release tests and pages.',
    Chris: 'One 11.18 page.',
    Christopher: 'Nothing is assigned to you on these releases today.',
    Sam: 'The live test Joe\'s merge waits on comes first, then 11.18 pages, then Next release.',
    Ben: 'The Reliant field check first, as Joe\'s merge waits on it. Then the coverage window test, then pages.',
    Pinder: 'The Next-release preliminary tests, then a page. One test waits on Joe\'s review.',
    Charlie: 'One 11.18 page.'
  },
  tiles: [
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · the deploy for Sam, then EWS (called out), then 11.18`, bind: true },
    { who: 'Joe', label: 'Joe', n: `Clover`, what: `Clover (22934) until done today, above all other work · then ${trainLive.length} merge-ups and ${joeRev.length} review tasks (PR 3828 counts three) · off Fri 30 Oct` },
    { who: 'Rupert', label: 'Held', n: `${neilAll.length + ianRev.length}`, what: `reviews held until next week: Neil ${neilAll.length} (about ${hours(neilMins)} h), Ian ${ianRev.length} (about ${hours(ianRevMins)} h${ianUnest ? ', ' + ianUnest + ' unestimated' : ''})` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied (27 Oct, midday)</b>: a same-day refresh. It plans what is left of Tuesday; what moved this morning is under "More about today" in the masthead.`,
    `<b>Applied (26 Oct, standing)</b>: the release timeline at the top shows ${tlRel} until Rupert confirms it is released; it never moves on by itself. Capacity and estimate defaults are in the steering file.`,
    '<b>Applied (26 Oct, until Fri 30 Oct)</b>: Rupert is off Wed 28 and Thu 29 Oct. His release notes, decisions, Merge tasks and spec reviews wait until Fri 30 Oct.',
    `<b>Applied (22 Oct, Mon 26 – Tue 27 Oct)</b>: Joe works on Clover, ${W(22934)}, above all other work. Today is the last day; it stays item 1 on his list and his merge-ups and reviews follow it.`,
    `<b>Applied (22 Oct, 26 Oct – 2 Nov)</b>: Neil and Ian are off all week and Joe is off Fri 30 Oct. Neither has a list; nothing on David's or Joe's list waits on them as if they were in, and their reviews and merges show as waiting until they are back.`,
    `<b>Lapsed (27 Oct)</b>: the live release list no longer includes the oldest release, so 11.18 now ranks first (11.17 has no open cards).`,
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged in the decisions.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). David\'s Test task is still To Do.',
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release. 21820\'s Merge task is To Do behind Ben\'s field check.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1118]} on 1118, ${sch[1119]} on 1119 (step 6500 opened this morning) and ${sch[1120]} on 1120 and 1121 until the merge-up. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day.`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: Clover, EWS and the Reliant field check',
      sub: 'Skeleton crew: David, Joe and Rupert are in, and Joe is on Clover. Nothing here waits on Neil or Ian.',
      subList: [
        `${W(22934)} Clover integration: Joe's focus for the rest of today, the last day, above all other work.`,
        `${W(22452)} HR Analytics: David's deploy for Sam takes minutes and is now in its third day (see decisions).`,
        `${W(21405)} EWS → Graph: David's called-out test, ready since 16 Oct.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`
      ],
      items: [
        {
          id: 'p0-joe-clover-t27', who: 'Joe', when: 'first, rest of today', mins: 'Clover',
          what: `<strong>Rupert called it out, Monday and today:</strong> ${W(22934)} Clover integration, above all other work.`,
          why: 'The card is still the shell from 22 Oct (New, no scope, acceptance criteria or release). Write what you did and what is left on it before you finish today, so the work is recorded before your Friday off.',
          needs: ['!22934']
        },
        {
          id: 'p0-david-22943-deploy-t26', who: 'David', when: 'first, a few minutes', mins: 'deploy',
          what: `Deploy ${W(22452)} HR Analytics, with ${W(22935)} Record Absence for all staff, for Sam Woolger's retest (task 22943).`,
          why: `Not a call-out, but it takes minutes and Sam's retest has waited since Thursday. Paul moved its export onto the shared exporter this morning (PR ${P(3720)}), and Joe's review 23256 of that change is open (see decisions).`,
          needs: ['22452|Deploy|David']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'then', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build (into releases/1119). The card has no release number yet; it stays called out.`,
          why: `Upgrade the test database first (SchemaChange). The branch is ${ewsBehind} commits behind 1119, which does not stop a test. The Send As refusal from 7 Oct may still apply to the test mailbox (see decisions). On a pass, move its Merge task to Ready to Start for Joe.`,
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
        ...trainLive,
        {
          id: 'p0-ben-21820-t21', who: 'Ben', when: 'first', mins: 'check',
          what: `${REL} ${W(21820)} Field Call Import: your check that every field the Stream import needs is present (task 22811).`,
          why: 'Called out since 5 Oct. David passed the test on 20 Oct; Joe\'s Merge task went back to To Do behind your check. On a pass, move it to Ready to Start for Joe.',
          needs: ['21820|Testing|Ben', '21820|Merge|Joe']
        },
        {
          id: 'p0-joe-21820-wait-t21', who: 'Joe', mins: '',
          what: `${REL} ${W(21820)} Field Call Import: your Merge task (choose the release, re-target, set the Coding Version).`,
          waitsOn: WAITS('Ben', 'his check that the Stream import fields are present (task 22811) comes first'),
          needs: ['21820|Merge|Joe', '21820|Testing|Ben']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.18: the oldest live release, ${v18.length} open cards`,
      sub: 'Two fixes Joe reviewed on Monday are ready for David. One merge waits on a live test; the rest is mostly pages.',
      subList: [
        `${W(20066)} object reference error: Paul's PR ${P(3815)}, reviewed by Joe on Monday; David tests.`,
        `${W(21183)} Amazon suspend listings: Joe reviewed Paul's fix round on Monday; David tests, and the merge is Neil's.`,
        `${W(20653)} Service Job AI Summary: Daniel passed it and Joe merged it this morning; only its pages are left.`,
        `${W(20065)} customer warning for the delivery customer: Paul's PR ${P(3801)} waits on Ian's review, back Wed 4 Nov.`,
        `${W(15210)} Amazon Transparency: Joe's merge waits on Sam's live test.`
      ],
      items: [
        ...((D.merges.Joe || []).length ? [{
          id: 'p1-joe-merges-t27b', who: 'Joe', when: 'after the merge-ups', whenCls: 'soft', mins: 'merge',
          what: 'Your ready merges: the test has passed.',
          why: 'Complete each pull request into its release after the merge-ups, and close the Merge task. A merge is minutes unless it conflicts.',
          queueFrom: ['merges', 'Joe']
        }] : []),
        {
          id: 'p2-sam-15210-t21', who: 'Sam', when: 'first', mins: 'live test',
          what: `${SCH} ${W(15210)} Amazon Transparency (11.18): the live test (task 22810).`,
          why: 'David passed it on 20 Oct. Joe\'s Merge task waits on your live test; on a pass, move it to Ready to Start.',
          needs: ['15210|Live Test|Sam', '15210|Merge|Joe']
        },
        {
          id: 'p2-david-1118-t27', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests.',
          why: 'On a pass, move the card\'s Merge task to Ready to Start for its developer.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 20066: 'Joe reviewed it on Monday (PR 3815)', 21183: 'Joe reviewed the fix round on Monday; its merge is Neil\'s, back Mon 2 Nov' },
          needs: ['20066|Test|David', '21183|Test|David', '!21183|Code Review']
        },
        {
          id: 'p2-jordan-1118-t26', who: 'Jordan', when: 'first', mins: '',
          what: '11.18: three tests in the order shown.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 20289: 'Ian does its merge, back Wed 4 Nov', 15446: 'no pull request: check what to test on first', 21265: 'Ian does its merge, back Wed 4 Nov' },
          needs: ['20289|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan']
        },
        {
          id: 'p2-duncan-1118-t27b', who: 'Duncan', when: 'first', mins: '',
          what: `11.18: two tests in progress, the stock mop query, then the pages.`,
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '18568|Test|Duncan']
        },
        {
          id: 'p2-chris-1118-t21', who: 'Chris', when: 'first', mins: '',
          what: 'One 11.18 page.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.18'] }],
          needs: ['20260|Documentation|Chris']
        },
        {
          id: 'p2-charlie-1118-t26', who: 'Charlie', when: 'first', mins: '',
          what: 'One 11.18 page.',
          queueFrom: ['others', 'Charlie Reeves', { ver: ['11.18'] }],
          needs: ['22271|Documentation|Charlie']
        },
        {
          id: 'p2-sam-1118-t21', who: 'Sam', when: 'then', mins: '',
          what: 'Then 11.18: two pages.',
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.18'] }],
          exclude: [15210],
          needs: ['17719|Documentation|Sam', '18745|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t21', who: 'Ben', when: 'then', mins: '',
          what: 'Then the 11.18 pages.',
          queueFrom: ['others', 'Ben Barter', { ver: ['11.18'] }],
          needs: ['15210|Documentation|Ben', '18225|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.19: then this, ${v19.length} open cards`,
      sub: 'This morning\'s two new fixes are reviewed and ready to test. The rest are older tests, a page and a Sync Tool test.',
      subList: [
        `${W(23239)} NCompass Today debit-cycle date: Paul's PR ${P(3831)}, reviewed by Joe this morning; David tests.`,
        `${W(23238)} HR overtime pages inside NCompass and About in Anywhere: PR ${P(3833)}, reviewed this morning; David tests.`,
        `${W(23198)} Sync Tool build warnings and certificate trust: Joe reviewed it on Monday; Jordan tests.`,
        `${W(14780)} update prompt: merged into 1119 by Joe at 09:02 and closed.`
      ],
      items: [
        {
          id: 'p3-joe-1119-t27b', who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: '',
          what: 'Your 11.19 to 11.21 reviews, if any arrive.',
          why: 'Move the Test task to Ready to Start when a review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20', '11.21'] }]
        },
        {
          id: 'p2-david-1119-t27b', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19: merged code first, then this morning\'s two new fixes.',
          why: 'On a pass, move the Merge task to Ready to Start for Joe.',
          queueFrom: ['david', null, { ver: ['11.19'] }],
          rowNotes: { 23239: 'Joe reviewed it at 11:33 (PR 3831)', 23238: 'Joe reviewed it at 11:04 (PR 3833)' },
          needs: ['23239|Test|David', '23238|Test|David', '!23239|Code Review', '!23238|Code Review']
        },
        {
          id: 'p3-jordan-23198-t27', who: 'Jordan', when: 'then', mins: 'test',
          what: `Test: ${W(23198)} Sync Tool, clear the build warnings and stop trusting every HTTPS certificate (11.19, task 23200).`,
          why: 'Joe reviewed it on Monday. On a pass, move its Merge task to Ready to Start for Joe.',
          needs: ['23198|Test|Jordan', '23198|Merge|Joe']
        },
        {
          id: 'p1-duncan-21618-t21', who: 'Duncan', when: 'then', mins: 'doc',
          what: `Documentation: ${W(21618)} ${BAW}, the summary window on custom reports (11.19).`,
          needs: ['21618|Documentation|Duncan']
        },
        {
          id: 'p3-duncan-19740-t21', who: 'Duncan', when: 'then', mins: '',
          what: `Test: ${REL} ${W(19740)}, auto book field calls (11.19).`,
          needs: ['19740|Test|Duncan']
        },
        {
          id: 'p3-rupert-1276-rn-t26', who: 'Rupert', when: 'then', mins: 'note',
          what: `Release note for ${W(1276)}, Service Job 217076: typo in config (task 22947). David passed its test on Friday 23 Oct.`,
          why: 'The fix went straight onto releases/1119 on 22 Oct with schema step 6476; the card has no release number, so it is placed here by hand.',
          needs: ['1276|Update release notes|Rupert', '!1276|Test']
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
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.20 and 11.21: then these, ${v20.length + onVer('11.21').length} cards`,
      sub: 'Five untested cards left 11.20 this morning for Next release, so 11.20 can be released at any point.',
      subList: [
        `${W(23259)} the five cards' work now sits on one branch and is merged back once all five pass (PR ${P(3838)}).`,
        `${W(20034)} Sold Label Printing: Rupert's query is the only open item before Neil's review.`,
        `${W(14453)} Dalzells credit limit warning: its code has been on releases/1118 since 8 Oct.`
      ],
      items: [
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on 20 Oct; only the task is left open. Minutes, before your two days off.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-david-rel-t27b', who: 'David', when: 'then', mins: '',
          what: 'Then 11.20 and 11.21: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.20', '11.21'] }],
          rowNotes: { 14453: 'its code has been on releases/1118 since 8 Oct (see decisions)' },
          needs: ['14453|Test|David']
        },
        {
          id: 'p3-rupert-22138-t14', who: 'Rupert', when: 'then', mins: '',
          what: 'Your 11.20 review: version details in the generated release notes.',
          queueFrom: ['reviews', 'Rupert', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['22138|Code Review|Rupert']
        }
      ]
    },
    {
      rank: 'Next', colour: 'accent',
      title: `Next release: ${vNext.length} cards with no release yet`,
      sub: 'After every numbered release: customer cards with a pull request first, by Priority, then the rest.',
      subList: [
        `${W(20988)} Approve Carrier Charges Extra Cost: Paul's PR ${P(3832)}, reviewed by Joe this morning; David tests.`,
        `${W(22452)} HR Analytics: Paul moved the export onto the shared exporter; Joe's fresh review 23256 gates David's test.`,
        `${W(23168)} Projects in the WebUI: PR ${P(3830)} now removes a deleted task's Outlook, To Do and Planner items; Joe reviews (23233).`,
        `${W(22853)}, ${W(22855)} and ${W(22857)} staff analytics: one pull request, ${P(3828)}, now carrying Rupert's fifteen answers; Joe reviews it once.`,
        `${W(4165)} channel status cache: Joe reviews Paul's PR ${P(3814)}; it can merge only after PR ${P(3798)} (${W(22534)}).`,
        `${W(22959)} route map: Joe's review 23035 is ready; Paul asks whether drag should be blocked (see decisions).`,
        `${W(23189)} WebUI automated tests: its review moved to Neil, who is off all week (see decisions).`,
        `${W(23259)} five cards pulled out of 11.20 (${W(19970)}, ${W(21050)}, ${W(21052)}, ${W(22729)}, ${W(22730)}) now test on one branch.`
      ],
      items: [
        {
          id: 'nr-joe-reviews-t27b', who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Move each Test task to Ready to Start when the review passes; do not merge. You are off Friday.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          rowNotes: { 4165: 'its merge waits on PR 3798 (22534) completing first', 19738: 'Paul\'s draft PR 3800', 22452: 'review 23256: the export moved onto the shared exporter this morning (PR 3720); David\'s test waits on it', 23168: 'review 23233: PR 3830 now removes a deleted task\'s Outlook, To Do and Planner items', 22853: 'PR 3828 covers 22853, 22855 and 22857 with Rupert\'s fifteen answers: review it once, close all three tasks', 22855: 'the same PR 3828', 22857: 'the same PR 3828', 22959: 'Paul asks whether drag onto an engineer missing a skill should be blocked (see decisions)' },
          needs: ['4165|Code Review|Joe', '19738|Code Review|Joe', '22452|Code Review|Joe', '23168|Code Review|Joe', '22959|Code Review|Joe', '22853|Code Review|Joe', '22855|Code Review|Joe', '22857|Code Review|Joe']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger).`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-david-tests-t27b', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405],
          rowNotes: { 21708: 'BAW, Priority 1; its draft PR 3647 conflicts, so check which build carries it', 22471: 'already merged into 1119', 22729: 'taken out of 1120 this morning; it now tests on the 23259 branch with the other four', 22730: 'the 23259 branch; test with 22729', 21050: 'the 23259 branch', 21052: 'the 23259 branch', 22452: 'Joe\'s review 23256 of this morning\'s export change comes first', 22935: 'test it on the same build as 22452', 22534: '4165\'s merge waits on its PR 3798', 1291: 'your own task on it (Text Contains error) is still open', 17427: 'Ian reviewed it on 22 Oct', 23177: 'Joe reviewed it on Monday (PR 3824)', 20988: 'Joe reviewed it this morning (PR 3832)', 20989: 'Joe took Ian\'s review this morning; the merge stays Ian\'s', 22996: 'Joe took Ian\'s review this morning; the merge stays Ian\'s', 22997: 'Joe took Ian\'s review this morning; the merge stays Ian\'s' },
          needs: ['21708|Test|David', '22471|Test|David', '22452|Test|David', '22935|Test|David', '22534|Test|David', '20988|Test|David', '!20988|Code Review']
        },
        {
          id: 'nr-david-16933-wait-t26', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (first among your tests once Ready).`,
          waitsOn: WAITS('Ian, back Wed 4 Nov', 'Paul\'s Parts Only fix is in, but your Test task is still To Do; 16934\'s merge waits on this test'),
          needs: ['16933|Test|David', '16934|Merge|Ian']
        },
        {
          id: 'nr-david-21368-q-t20c', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'answers',
          what: `The query on ${W(21368)}, Block Product Price Updates from Feeds (Next release).`,
          why: 'Paul is asking before he codes it. Reply as a comment on the card, then assign the task back to Copilot Coding or mark it Done.',
          needs: ['21368|Queries|David']
        },
        {
          id: 'nr-rupert-22452-t26', who: 'Rupert', mins: 'merge + docs + note',
          what: `${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version) and Docs Review 22495.`,
          why: 'You are off Wed 28 and Thu 29 Oct, so whatever is not done today waits until Fri 30 Oct. Confirm the migration step is on the branch you merge into. The Docs Review is already Ready to Start.',
          waitsOn: WAITS('Joe, then David', 'Joe\'s review 23256 of the export change, the deploy for Sam, then David\'s test 22492'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Test|David', '22452|Code Review|Joe']
        },
        {
          id: 'nr-rupert-t21', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert']
        },
        {
          id: 'nr-rupert-23190-t27', who: 'Rupert', mins: 'spec review',
          what: `Spec Review 23190: ${W(23189)} WebUI automated tests for the Anywhere and NCompass routes (tooling only, PR ${P(3829)}).`,
          why: 'Its code review moved to Neil, who is off all week (see decisions). Two of the defects it found are now fixed cards.',
          needs: ['23189|Spec Review|Rupert']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t21', who: 'Ben', when: 'then', mins: '',
          what: 'Next release: your tests first, then the queries, review, pages and guides.',
          why: 'Check each card for the test-database setup. On a pass, move its Merge task to Ready to Start.',
          queueFrom: ['others', 'Ben Barter', { ver: PH }], exclude: [21820],
          rowNotes: { 20572: 'the coverage window is restored on PR 3712; Joe reviewed it on 21 Oct. SchemaChange: its steps 6460–6467 are on 1119' },
          needs: ['20570|Test|Ben', '20572|Test|Ben', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t22', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release: two Reliant and BAW tests (one in progress), then the pages and a guide.',
          why: 'Upgrade the test database first on SchemaChange cards. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          rowNotes: { 21057: 'moved to you from David on 20 Oct' },
          needs: ['19744|Test|Duncan', '21057|Test|Duncan']
        },
        {
          id: 'nr-sam-t26', who: 'Sam', when: 'then', mins: '',
          what: 'Next release: a re-test, two spec reviews, then a query.',
          why: 'On a pass of the re-test, move its Merge task to Ready to Start for Rupert.',
          queueFrom: ['others', 'Sam Newsome', { ver: PH }],
          needs: ['20661|Test|Sam', '20828|Spec Review|Sam', '22979|Spec Review|Sam']
        },
        {
          id: 'nr-jordan-t21', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release: two tests, then a release note.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          rowNotes: { 14801: 'Ian does its merge, back Wed 4 Nov' },
          needs: ['5898|Test|Jordan', '14801|Test|Jordan']
        },
        {
          id: 'nr-daniel-t27b', who: 'Daniel', when: 'first', mins: '',
          what: `Next release: the ${REL} test, then the page.`,
          why: 'On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: PH }],
          rowNotes: { 14731: 'draft PR 3521 is in conflict' },
          needs: ['14731|Test|Daniel']
        },
        {
          id: 'nr-daniel-allens-t27b', who: 'Daniel', when: 'last', mins: '',
          what: `${ALL}: ${W(19878)} Pre-Order Items, its documentation; and ${W(16438)} variant options on BigCommerce used items, the query.`,
          why: 'Neither has an active pull request, so they rank after your numbered-release work.',
          needs: ['19878|Documentation|Daniel', '16438|Queries|Daniel']
        },
        {
          id: 'nr-pinder-t26', who: 'Pinder', when: 'first', mins: '',
          what: 'Next release: the preliminary tests, then a page. Two tests wait on reviews.',
          why: 'Upgrade the test database first on SchemaChange cards. The WAS tray-picking tests wait on Neil\'s review, back on Mon 2 Nov.',
          queueFrom: ['others', 'David Pinder', { ver: PH }],
          rowNotes: { 22110: 'Neil\'s review is in progress; he is back on Mon 2 Nov', 21204: 'waits on Joe\'s review, after Clover' },
          needs: ['21742|Preliminary Test|David Pinder', '22110|Documentation|David Pinder']
        },
        ...trainLater
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict. Each closes through its card's Merge task, as tests pass.`,
      items: [
        {
          id: 'p5-notes-t27b', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−11 · 30m',
          what: 'Docs-only, version-bump, pipeline and tooling pull requests, for whoever merges docs. Each needs only a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3768)} <span class='c'>#${W(21204)}</span> Docs: the −3 Support Maintenance channel suppression note (into 1118; the merge-up carries it)`,
            `${P(3773)} <span class='c'>#${W(22865)}</span> Docs: accounts export NONE-nominal and zero-value note (into 1118) <em>the card reopened on it this morning; Joe asked to complete or abandon</em>`,
            `${P(3781)} <span class='c'>#${W(22452)}</span> Docs: merging branches that each rebuilt the ncompass.api tarball (into 1118)`,
            `${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1119, 1120, 1121) <em>no card</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps <em>both CONFLICT</em>`,
            `${P(3572)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency <em>3574 and 3575 CONFLICT</em>`
          ]
        },
        {
          id: 'p5-old', who: 'Rupert', mins: '−3 · to decide',
          what: 'The three oldest pull requests, two of them in conflict.',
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
      q: 'Projects (23168): six of the seven Phase 4 questions are still open. Answer them today, before two days off?',
      c: `Your answer on the delete question went into PR ${P(3830)} this morning (deleting a task removes its Outlook, To Do and Planner items, sub-tasks included). The comment on ${W(23168)} at 10:27 lists the other six as open. Joe's review 23233 is Ready; answers given today can go into the same round before he reaches it, otherwise they wait until Fri 30 Oct, when Joe is off.`
    },
    {
      q: `Joe's review list after Clover: ${joeOrder.length} review tasks, and he has Wednesday and Thursday before his Friday off. Keep the standing order?`,
      c: `Three of today's six pull requests are already reviewed: Joe cleared ${W(23239)} (${P(3831)}), ${W(23238)} (${P(3833)}) and ${W(20988)} (${P(3832)}) by 11:33, so they are with David. The other three are on his list: ${W(22452)} (${P(3720)}, review 23256), ${W(23168)} (${P(3830)}, review 23233) and the staff analytics pull request ${P(3828)} (23212, 23217 and 23222, one review). The standing order (Next release, tier 2, by its keys) gives: ${joeOrder.filter((c, i, a) => a.indexOf(c) === i).map(W).join(', ')}. Shortest-test-first does not change it, and the 4165 review gates nothing until PR ${P(3798)} (${W(22534)}) is tested. The alternative is to put 22452 first, since David's test and your merge 22493 wait on it and it has slipped three days. The page keeps the standing order.`
    },
    {
      q: 'Joe: should dragging a pin onto an engineer missing a skill be blocked on the route map (22959)?',
      c: `Paul finished rounds 4 and 5 on ${W(22959)} (PR ${P(3803)}) on Monday. An engineer missing a skill is listed under "Not available", but dragging the pin onto their route still asks to confirm, following Joe's 22 Oct rule. Joe's answer can go into his review 23035, which is Ready; nothing on the card answers it yet.`
    },
    {
      q: '23189\'s code review moved to Neil, who is off all week. Move it back to Joe?',
      c: `Code Review 23229 on ${W(23189)} (WebUI automated tests, tooling only, PR ${P(3829)}) was Joe's last night and is now Neil's, Ready to Start. Joe is the only reviewer this week, so as it stands the review waits until Mon 2 Nov, and David's test with it. Nothing is reassigned from here.`
    },
    {
      q: 'HR Analytics (22452): deploy for Sam now, or after Joe reviews this morning\'s export change?',
      c: `The deploy (task 22943) is in its third day: it was expected Friday, Monday and this morning. Paul moved the export onto the shared exporter this morning (PR ${P(3720)}) and Joe's fresh review 23256 is open, so David's Test 22492 now waits on that review. Deploying now gives Sam the current build today, but it includes code Joe has not yet reviewed; waiting means Wednesday at the earliest. The page keeps the deploy first on David's list.`
    },
    {
      q: 'PR 3838 (23259) took the untested work out of releases/1120 with no Merge task. Anything to change?',
      c: `Completed into releases/1120 at 12:02 and merged on into 1121 at 12:03, both by Cocoder. It moved ${W(19970)}, ${W(21050)}, ${W(21052)}, ${W(22729)} and ${W(22730)} to Next release; their work now sits on one branch in all three repos and is merged back once all five pass. ${W(23259)} has no tasks, so the day review lists it as merged outside the chain. Listed so the chain stays honest.`
    },
    {
      q: '22865 reopened this morning on its docs-only PR 3773. Complete or abandon it?',
      c: `Daniel closed ${W(22865)} at 08:16 (a site setup cause, no code change). The automatic Done check reopened it at 08:23 because PR ${P(3773)}, a two-line developer note into 1118, is still active; a comment asks Joe to complete or abandon it. The steering file's lapse note on the old release says the card is Done, which is no longer true; the release stays off the live list.`
    },
    {
      q: 'Clover still has no scope after Joe\'s two days on it. Who writes it?',
      c: `PBI ${W(22934)} has not changed since 22 Oct: New, Priority 4, Joe assigned, you as owner, no Coding Version, acceptance criteria, estimate or tasks. The page asks Joe to write what he did and what is left before he finishes today; with him off Friday and you off Wednesday and Thursday, today is the last chance this week to agree it together.`
    },
    {
      q: 'The two merge-ups planned for Joe this morning have not happened. Keep them after Clover?',
      c: `${train.filter(s => s.n).map(s => `releases/${s.from} → ${s.to}: ${s.n} commit${s.n === 1 ? '' : 's'}, ${confText(s.files.length)}${s.files.length ? ' (' + s.files.join(', ') + ')' : ''}`).join('; ')}. 1120 → 1121 was merged by Cocoder at 12:03. The 1119 → 1120 step now carries schema step 6500 and function 5391, so 1120 and 1121 read schema version ${sch[1120]} until it lands. The page keeps Clover first, as decided, and the merge-ups straight after it.`
    },
    ...(tlChips('notStarted').length ? [{
      q: `${tlRel} cannot finish while ${tlChips('notStarted').length} card${tlChips('notStarted').length === 1 ? '' : 's'} nobody has started stay${tlChips('notStarted').length === 1 ? 's' : ''} in it. Move ${tlChips('notStarted').length === 1 ? 'it' : 'them'} to the next release?`,
      c: `Not started, no pull request: ${andJoin(tlChips('notStarted'))}${tlChips('queries').length ? `; in Queries: ${andJoin(tlChips('queries'))}` : ''}. They are not on the release timeline, so its dates assume they leave ${tlRel}; keeping them pushes the release past those dates. Suggestion only; nothing is changed from here.`
    }] : []),
    ...((heldBy('Neil Cumpstey', /^Code Review/).length + heldBy('Ian Woodcock', /^Code Review/).length + heldBy('Neil Cumpstey', /^M[ae]rge after testing/i).length + heldBy('Ian Woodcock', /^M[ae]rge after testing/i).length) ? [{
      q: `Neil's and Ian's ${tlRel} reviews and merges wait until they are back. Move them to Joe for Wed 28?`,
      c: `Neil's reviews: ${andJoin(heldBy('Neil Cumpstey', /^Code Review/)) || 'none'}; merges: ${andJoin(heldBy('Neil Cumpstey', /^M[ae]rge after testing/i)) || 'none'}. Ian's reviews: ${andJoin(heldBy('Ian Woodcock', /^Code Review/)) || 'none'}; merges: ${andJoin(heldBy('Ian Woodcock', /^M[ae]rge after testing/i)) || 'none'}. Neil is back Mon 2 Nov and Ian, who works Wednesday to Friday, Wed 4 Nov. The release timeline's best case moves them to Joe.`
    }] : []),
    ...(tlChips('finished').length ? [{
      q: `${tlChips('finished').length} cards in ${tlRel} have their code merged in every repository and no open tasks. Close them?`,
      c: `${andJoin(tlChips('finished'))}: each has a completed pull request, none still open in any repository (Sync Tool, WaS and NCM included), and nothing open, but the card is not Done. Closing them, or adding the missing release-notes task, takes minutes.`
    }] : []),
    {
      q: `Ian's review queue waits for the week: ${ianRev.length} reviews. Joe took three of them this morning; move more, or let them wait?`,
      c: `Joe reviewed ${W(22996)}, ${W(22997)} and ${W(20989)} this morning, so David can test them; their Merge tasks stay Ian's (back Wed 4 Nov). Ian still holds ${ianRev.length} Code Reviews (about ${hours(ianRevMins)} h estimated${ianUnest ? ', ' + ianUnest + ' unestimated' : ''}): ${andJoin(ianRev.map(r => W(r.card)))}. Options, not decided here: move the short ones to Joe for Wednesday and Thursday, take some yourself today, or let them wait.`
    },
    {
      q: `Neil is off all week too, with ${neilAll.length} reviews (${neilConf} in conflict) and two of Paul's queries. Hold them all until Mon 2 Nov?`,
      c: `Neil holds ${neilAll.length} reviews (about ${hours(neilMins)} h estimated), among them the 11.18 Zebra TC27 hotfix ${W(22909)} (WaS and NCM), the BAW fix round on ${W(19970)} (now on the 23259 branch; David's test waits), BAW ${W(19304)}, ${W(22110)} WAS tray picking (David P's tests wait), the Anywhere link and task-detail reviews, and since this morning ${W(23189)}. Paul's Queries tasks 23033 (${W(20879)}) and 23084 (${W(20878)}) are with him too. The page holds them as waiting until Mon 2 Nov (the safer default); moving 22909 and the BAW review to Joe on Wed 28 – Thu 29 is the alternative.`
    },
    {
      q: 'The 11.18 documentation pages are the longest tail. Ask for a documentation push this week?',
      c: `${docsN} documentation tasks are open on ${tlRel} cards: ${docsList}. Daniel cleared five cards' pages this morning. The release timeline shows when the rest finish at about an hour a day. Alternatively, decide that pages can follow the release rather than block it.`
    },
    {
      q: 'Three 11.18 cards look stuck. Confirm or move them?',
      c: `${W(15446)} (Sync Tool data not syncing): Jordan's 5 h test has waited since the spring. ${W(21265)}: its pull request targets the feature/20839 branch, not a release. ${W(19860)} (Shopify OAuth): its code is merged into feature/1118-Updated-Webview2, which still has to reach releases/1118 at Joe's Merge task. The live tests also sit outside the team: Sam's on ${W(15210)} and Duncan's on ${W(18568)} and ${W(18620)}.`
    },
    {
      q: '4165 (channel status cache) can only merge after PR 3798 (22534). Move 22534\'s test up?',
      c: `Paul's PR ${P(3814)} for ${W(4165)} builds on PR ${P(3798)} for ${W(22534)}, which must merge first. 22534's test is on David's list in its standing-order place, near the end of the Next-release tests. Nothing is reordered here; moving it up would let 4165 follow sooner.`
    },
    {
      q: 'Allens cards carry no runway version. Should the gather pick them up, or should they stay placed by hand?',
      c: 'The open Allens cards carry "n/a", a Sync Tool build name or a feature-branch name, so the queues cannot see them, and Daniel\'s Allens work is placed by hand (a page and a query). Ian\'s 22526 review waits for his return.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (IIS concurrency, 11.20) is in Queries with a Code Review task that has no reviewer and no pull request, while Sam\'s test waits on it.'
    },
    {
      q: 'Is 21582\'s Part 2, the export to Stream, still needed?',
      c: 'Joe removed 21582 on Fri 2 Oct and moved its import to 21820. Part 2 (the carrier column, a default service level, the Services header, van registrations) went with the card and has no other home. 19744\'s Stream export (Next release) is with Duncan to test.'
    },
    ...(notStarted.length ? [{
      q: `11.18 still carries ${notStarted.length} card${notStarted.length === 1 ? '' : 's'} nobody has started. Keep ${notStarted.length === 1 ? 'it' : 'them'} in 11.18?`,
      c: `${stateList}, none with a task. Under the order, every one ranks above all Next-release work, and the release cannot close while they stay.`
    }] : []),
    {
      q: 'EWS\'s test mailbox needs a Send As permission. Who sets it?',
      c: 'The test on Wed 7 Oct was refused by Microsoft Graph with 403 Send As denied, a recipient permission granted in the Microsoft 365 admin centre and outside NCompass. Exchange Online has blocked EWS since 1 Oct.'
    },
    {
      q: '22219 (BAW) has its pull request in the NCM repository. Should it count as at pull-request stage?',
      c: 'Tier 1 needs an active pull request, and the export reads only NCompass pull requests, so 22219 ranks in tier 2 on David\'s list. Counting every repository would move it up with the other BAW cards.'
    },
    {
      q: `${phTo1118} Next-release pull requests still target releases/1118, the old schema branch. Re-target them?`,
      c: `Of ${phPrs.length} Next-release pull requests, ${phOn1119} target 1119, ${phTo1118} target 1118 and ${phLater} target 1120 or 1121. Each Merge task chooses the release and re-targets the pull request then, so they can stay as they are.`
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. David\'s test is Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted.'
    }
  ],
  footer: `Plan for the rest of Tuesday 27 Oct 2026, a midday refresh built at about ${BUILT}. Read from Azure DevOps at 13:17–13:25: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
