// Mon 26 Oct ~10:50 - late-morning refresh: Joe reviewed 23117 (10:06) and 23118 (10:10), plus 22271, 14780, 23142 and
// 22452; David's tests of both Stellisons fixes are ready. Adds the 11.18 completion forecast Rupert asked for.
// Mon 26 Oct ~10:00 - mid-morning refresh at Rupert's request: 23118 and 23117 (Stellisons, 11.18) called out for this
// morning, both being built by Paul in parallel (draft PRs expected late morning), then Joe's review and David's test.
// Data re-read 09:50-09:56. Everything below is the Friday-evening plan, still current.
// Monday 26 Oct 2026 - the 6pm weekday rebuild, run Fri 23 Oct ~18:35. Board read 18:33-18:40, git fetched 18:39.
// Skeleton crew: Neil and Ian off all week (back Mon 2 Nov); Joe on Clover (22934) Mon-Tue above all, off Fri 30 Oct.
// Friday 23 Oct's day review was done first (dayreview.md). See the block comment above const N.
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
const BUILT = process.argv[2] || '10:50';   // Monday late-morning refresh, read 10:43-10:47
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
  if (s.from === '1118' && s.to === '1119') return 'It carries Friday\'s D&G rate test tool (PR 3795); the conflicts are in the Sauron test form and the unit-test project, where 1119 has moved on. ';
  if (s.from === '1119' && s.to === '1120') return `It carries Paul's schema and setting reservations from Friday (steps 6477–6481 for the channel status cache, settings 2316 and 2317) and knowledge notes: 1119 reads ${sch[1119]}, 1120 and 1121 read ${sch[1120]} until it lands. `;
  if (s.from === '1120' && s.to === '1121') return 'It carries Friday\'s BAW supplier-returns fix round (PR 3802). ';
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t26`, who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${trainWhy(s)}Keep every schema step and setting number as the older branch has it. Clover comes first today (see decisions).`
      : `No open card carries ${dv}, so nothing waits on this.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const t1819 = tr('1119');
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);

// Monday: Neil and Ian are off all week (holiday); David and Joe are in, Joe on Clover above all other work
const people = [
  { key: 'David', label: 'David' }, { key: 'Joe', label: 'Joe' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }
];

// ---------------------------------------------------------------------------------------------------------
// Monday 26 Oct 2026 - the 6pm weekday rebuild, run Fri 23 Oct ~18:35. Data read 18:33-18:40 (git fetched 18:39).
// Skeleton crew: Neil and Ian off all week (back Mon 2 Nov); David and Joe 09:00-17:30; Joe on Clover (22934) Mon 26 -
// Tue 27 above all other work, off Fri 30 Oct. Nothing on David's or Joe's list may wait on Neil or Ian as if they were in.
// Friday (day-events, UK time): D&G 22961 went first and was delivered - Joe's review 09:16, David's test 16:30, Joe's merge
// (PR 3795 into 1118) 16:53; only Rupert's release note is left. Joe also merged the train 1119 -> 1120 -> 1121 (10:53),
// closed ten reviews of Paul's Friday PRs, and completed 20725's PRs 3794 (09:09) and 3802 (16:10) into 1120 with
// David's test 21640 still open (merged outside the chain). David tested 22964 (D&G), 22159 and 1276; HR Analytics'
// deploy 22943 and Test 22492 did not happen. Ian was marked off on the page by Rupert (07:04); Rupert closed Ian's
// review 23001. Paul delivered 15 draft PRs.
// Steering applied: 88 (Clover Mon-Tue, card 22934), 89 (Neil/Ian off w/c 26 Oct, Joe off Fri 30), 72 (schedule
// exceptions), 80/81/86 standing, EWS + 21820 carried call-outs. Lapsed: 91 (D&G first - delivered Friday), 85 (HR
// Analytics into Friday - test not run), 87 and 90 (Friday only).
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const N = {
  titleDate: '',
  planDate: '2026-10-26',
  mastDate: `Mon 26 Oct · late-morning refresh`,
  thesisLead: `<strong>This morning the two Stellisons fixes for 11.18 come first: Joe has reviewed both, so David tests them now and Joe merges each after its test.</strong> Otherwise Joe stays on Clover today and Tuesday, and David carries the rest of Monday. Neil and Ian are off until Mon 2 Nov and Joe is off Fri 30 Oct.`,
  thesis: `Refreshed late morning: the two Stellisons cards for 11.18, ${W(23118)} (a critical error after saving an edited sale) and ${W(23117)} (settings to choose the branch and depot for imported Evolution orders), are called out to be delivered this morning. Paul delivered both by 10:00 (PRs ${P(3818)} and ${P(3817)}) and Joe reviewed them by 10:10, so David's two tests are ready now and each comes back to Joe to merge after its test. Joe also cleared the reviews of 22271, 14780, the 11.16 backport 23142 and the HR Analytics adjustment. 11.18 can be finished by Friday 30 Oct at best, but on the current order and absences it runs to mid-November: see the release forecast and decisions. Friday delivered the D&G rate test tool, ${W(22961)}: Joe reviewed it, David passed it and Joe completed PR ${P(3795)} into releases/1118 at 16:53, so only its release note is left. Joe also cleared ten reviews of the fifteen draft pull requests Paul raised on Friday. Monday is a skeleton crew: Neil and Ian are off all week, and Joe gives Monday and Tuesday to Clover (${W(22934)}), still a shell card with no scope. That leaves David as the one dedicated person working the release queue. His list starts with a few minutes' deploy of HR Analytics for Sam Woolger's retest (its Friday call-out lapsed with the test not run, see decisions), then the EWS test called out since 5 Oct, then 11.18. Joe's three merge-ups and his four reviews follow Clover when it allows; the merge-up into 1119 now conflicts in the D&G files. Ian's ${ianRev.length} reviews and Neil's ${neilAll.length} are held until Mon 2 Nov unless moved (see decisions).`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `${TLJ && !TLJ.empty ? `<b>${tlRel} release timeline (top of the page):</b> realistic ${tlDay('realistic')}, best case ${tlDay('best')}. ` : ''}Order of 14 Oct, unchanged: a numbered release first, oldest first (11.16 stays live until 22865 is done); then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}, both Ian's, held until he is back). On Friday 22961 went into 11.18 and 20725's fix rounds into 11.20. Neil holds ${neilAll.length} reviews and Ian ${ianRev.length}; both are off until Mon 2 Nov.`,
  notes: {
    David: 'The two Stellisons tests first; both reviews are done. Then the 11.16 backport, the deploy for Sam, the rest of 11.18, then EWS.',
    Joe: 'Merge each Stellisons fix after David passes it. Otherwise Clover first today and Tuesday; merge-ups and reviews follow.',
    Rupert: 'You are off Wed 28 and Thu 29 Oct; your release notes, decisions, merges and spec reviews wait until Fri 30 Oct.',
    Jordan: '11.16 first, then 11.18, then Next release. Merges after your passes wait for Ian, back Mon 2 Nov.',
    Daniel: '11.16 first, including the query, then 11.18, then Next release and the Allens pages.',
    Duncan: '11.16 pages first, then 11.18, then the Next-release tests and pages.',
    Chris: '11.16 tests and pages first, then one 11.18 page.',
    Christopher: 'One 11.16 test, then move one passed card on.',
    Sam: 'The live test Joe\'s merge waits on comes first, then 11.18 pages, then Next release.',
    Ben: 'The Reliant field check first, as Joe\'s merge waits on it. Then the restored coverage window test, then pages.',
    Pinder: 'The 11.16 Projects tests first, then the Next-release tests and checks.',
    Charlie: 'One 11.16 test, then one 11.18 page.'
  },
  tiles: [
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · the deploy for Sam, then EWS (called out), then 11.18`, bind: true },
    { who: 'Joe', label: 'Joe', n: `Clover`, what: `Clover (22934) all day Mon and Tue, above all other work · then ${trainLive.length} merge-ups (1118→1119 conflicts) and ${joeRev.length} reviews · off Fri 30 Oct` },
    { who: 'Rupert', label: 'Held', n: `${neilAll.length + ianRev.length}`, what: `reviews held until Mon 2 Nov: Neil ${neilAll.length} (about ${hours(neilMins)} h), Ian ${ianRev.length} (about ${hours(ianRevMins)} h${ianUnest ? ', ' + ianUnest + ' unestimated' : ''}) · plus Ian's ${ianMerges.length} ready merges` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied (26 Oct, standing)</b>: the release timeline at the top shows ${tlRel} until Rupert confirms it is released; it never moves on by itself. Capacity and estimate defaults are in the steering file.`,
    '<b>Applied (26 Oct, until Fri 30 Oct)</b>: Rupert is off Wed 28 and Thu 29 Oct. His release notes, decisions, Merge tasks and spec reviews wait until Fri 30 Oct.',
    `<b>Applied (26 Oct, this morning only)</b>: the two Stellisons fixes for 11.18, ${W(23118)} and ${W(23117)}, are called out to be delivered this morning. Paul built both and Joe reviewed both by 10:10; they head the called-out lane with David's tests, then Joe's merges.`,
    `<b>Applied (22 Oct, Mon 26 – Tue 27 Oct)</b>: Joe works on Clover, ${W(22934)}, above all other work. It is item 1 on his list; his merge-ups and reviews follow it.`,
    `<b>Applied (22 Oct, 26 Oct – 2 Nov)</b>: Neil and Ian are off all week and Joe is off Fri 30 Oct. Neither has a list; nothing on David's or Joe's list waits on them as if they were in, and their reviews and merges show as waiting until Mon 2 Nov.`,
    `<b>Lapsed</b>: the D&G call-out (22 Oct, Friday only). ${W(22961)} was reviewed, tested and merged into releases/1118 on Friday; only Rupert's release note remains, at the head of the release notes.`,
    `<b>Lapsed</b>: the HR Analytics call-out (22 Oct, through Fri 23 Oct). Its deploy for Sam and Test 22492 did not happen on Friday. The deploy stays early on David's list because Sam's retest waits on it; the test is back in its standing-order place (see decisions).`,
    `<b>Lapsed</b>: Friday's wet-weather masthead (Friday only).`,
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (standing until 22865 is done, 21 Oct)</b>: 11.16 stays in the live release list until ${W(22865)} is merged or closed (its query is still with Daniel), so its ${v16.length} open cards rank first; 11.17 has no open cards. The support testers' lists cover the two oldest releases or every release older than the schema branch, whichever is more (11.16, 11.17 and 11.18).`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged in the decisions.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). David\'s Test task is still To Do.',
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release. 21820\'s Merge task is To Do behind Ben\'s field check.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1118]} on 1118, ${sch[1119]} on 1119 and ${sch[1120]} on 1120 and 1121 until Joe's merge-up. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day (12–23 Oct).`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: two Stellisons fixes this morning, then Clover, EWS and the Reliant field check',
      sub: 'Skeleton crew: only David and Joe are in, and Joe is on Clover. Nothing here waits on Neil or Ian.',
      subList: [
        `${W(23118)} Stellisons critical error when saving a sale: reviewed, David tests now.`,
        `${W(23117)} Stellisons default branch for Evolution orders: reviewed, David tests now.`,
        `${W(22934)} Clover integration: Joe's focus today and Tuesday, above all other work.`,
        `${W(22452)} HR Analytics: Friday's call-out lapsed; David's deploy for Sam takes minutes (see decisions).`,
        `${W(21405)} EWS → Graph: David's called-out test, ready since 16 Oct.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`
      ],
      items: [
        {
          id: 'p0-david-stellisons-test-t26c', who: 'David', when: 'first, now', mins: '70m',
          what: `<strong>Called out for this morning:</strong> test the two Stellisons fixes, ${W(23118)} (about 30 minutes, PR ${P(3818)}) and ${W(23117)} (about 40 minutes, PR ${P(3817)}). Joe reviewed both by 10:10.`,
          why: 'The steps are in each card\'s Notes for Testing. On a pass, move its Merge task to Ready to Start for Joe.',
          needs: ['23118|Test|David', '23117|Test|David']
        },
        {
          id: 'p0-joe-stellisons-merge-t26c', who: 'Joe', mins: 'merge',
          what: `Complete the two Stellisons pull requests into releases/1118, ${W(23118)} and ${W(23117)}, once David has passed each.`,
          waitsOn: WAITS('David', 'his test of each fix, this morning'),
          needs: ['23118|Merge|Joe', '23117|Merge|Joe']
        },
        {
          id: 'p0-joe-clover-t26', who: 'Joe', when: 'first, all day', mins: 'Clover',
          what: `<strong>Rupert called it out, today and Tuesday:</strong> ${W(22934)} Clover integration, above all other work.`,
          why: 'The card is still a shell (New, no scope, acceptance criteria or release). Write the scope on it as you go, so the time and the work are recorded. The merge-ups and reviews below follow when Clover allows.',
          needs: ['!22934']
        },
        {
          id: 'p0-david-22943-deploy-t26', who: 'David', when: 'first, a few minutes', mins: 'deploy',
          what: `Deploy ${W(22452)} HR Analytics, with ${W(22935)} Record Absence for all staff, for Sam Woolger's retest (task 22943).`,
          why: `No longer a call-out (it lapsed on Friday), but it takes minutes and Sam's retest waits on it. PR ${P(3720)} now conflicts with releases/1119; the branch build still deploys. What to deploy is on the task.`,
          needs: ['22452|Deploy|David']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'then', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build (into releases/1119, no conflicts). The card has no release number yet; it stays called out.`,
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
      title: `11.16: now the oldest live release, ${v16.length} open cards`,
      sub: 'Mostly documentation pages, plus a few old tests and one query. Ten cards have no tasks.',
      subList: [
        `${W(22865)} Radio Music Store accounts export: Paul is parked on Daniel's answer.`,
        `${W(17360)} Projects, Outlook task title: its Code Review task has no reviewer, so David P's test waits.`
      ],
      items: [
        ...((D.merges.Joe || []).length ? [{
          id: 'p1-joe-merges-t26', who: 'Joe', when: 'when Clover allows', mins: 'merge',
          what: 'Your ready merges: the test has passed.',
          why: 'Complete each pull request into its release and close the Merge task. A merge is minutes unless it conflicts.',
          queueFrom: ['merges', 'Joe']
        }] : []),
        {
          id: 'p1-daniel-1116-t21', who: 'Daniel', when: 'first', mins: '',
          what: '11.16: the Reliant test, the query, then two pages.',
          why: 'Answer the query as a comment on the card, then assign the task back to Copilot Coding or mark it Done.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.16'] }],
          rowNotes: { 22865: 'Paul is waiting on this before he codes the fix' },
          needs: ['18485|Test|Daniel', '22865|Queries|Daniel']
        },
        {
          id: 'p1-jordan-1116-t21', who: 'Jordan', when: 'first', mins: '',
          what: 'Your 11.16 test.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.16'] }],
          needs: ['18345|Test|Jordan']
        },
        {
          id: 'p1-chris-1116-t21', who: 'Chris', when: 'first', mins: '',
          what: 'Your 11.16 work: two tests, then three pages.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.16'] }],
          needs: ['17512|Test|Chris', '8159|Test|Chris']
        },
        {
          id: 'p1-christopher-1116-t21', who: 'Christopher', when: 'first', mins: '',
          what: 'Your 11.16 test.',
          queueFrom: ['others', 'Christopher Li', { ver: ['11.16'] }],
          needs: ['18334|Test|Christopher']
        },
        {
          id: 'p1-pinder-1116-t21', who: 'Pinder', when: 'first', mins: '',
          what: '11.16: the Projects tests, then three pages.',
          why: 'They have waited since April. One test waits for a reviewer to be named.',
          queueFrom: ['others', 'David Pinder', { ver: ['11.16'] }],
          waitRows: { 17360: WAITS('a reviewer (none named)', 'its Code Review task has no reviewer') },
          needs: ['17316|Test|David Pinder', '17325|Test|David Pinder', '17352|Test|David Pinder', '17360|Test|David Pinder']
        },
        {
          id: 'p1-charlie-1116-t21', who: 'Charlie', when: 'first', mins: '',
          what: 'Your 11.16 test.',
          queueFrom: ['others', 'Charlie Reeves', { ver: ['11.16'] }],
          needs: ['18699|Test|Charlie']
        },
        {
          id: 'p1-duncan-1116-t21', who: 'Duncan', when: 'first', mins: '',
          what: 'Your 11.16 pages.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.16'] }],
          needs: ['17481|Documentation|Duncan', '16270|Documentation|Duncan']
        },
        {
          id: 'p1-ben-1116-t21', who: 'Ben', when: 'then', mins: '',
          what: 'Your 11.16 pages.',
          queueFrom: ['others', 'Ben Barter', { ver: ['11.16'] }],
          needs: ['16211|Documentation|Ben', '17822|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18: then finish this, ${v18.length} cards (11.17 has none open)`,
      sub: 'Two fixes Joe reviewed on Friday are ready for David. One merge waits on a live test.',
      subList: [
        `${W(22271)} expire products after their last cost price: Paul's PR ${P(3812)}, reviewed by Joe on Friday; David tests.`,
        `${W(20066)} object reference error: Paul's PR ${P(3815)}, reviewed by Joe on Friday; David tests.`,
        `${W(21183)} Amazon suspend listings: Paul's fix round waits on Neil's review, back Mon 2 Nov.`,
        `${W(20065)} customer warning for the delivery customer: Paul's PR ${P(3801)} waits on Ian's review, back Mon 2 Nov.`,
        `${W(15210)} Amazon Transparency: Joe's merge waits on Sam's live test.`
      ],
      items: [
        {
          id: 'p2-sam-15210-t21', who: 'Sam', when: 'first', mins: 'live test',
          what: `${SCH} ${W(15210)} Amazon Transparency (11.18): the live test (task 22810).`,
          why: 'David passed it on 20 Oct. Joe\'s Merge task waits on your live test; on a pass, move it to Ready to Start.',
          needs: ['15210|Live Test|Sam', '15210|Merge|Joe']
        },
        {
          id: 'p2-david-1118-t26', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests.',
          why: 'On a pass, move the card\'s Merge task to Ready to Start; Joe completes it when Clover allows.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 22271: 'Joe reviewed it on Friday (PR 3812)', 20066: 'Joe reviewed it on Friday (PR 3815)' },
          waitRows: { 21183: WAITS('Neil, back Mon 2 Nov', 'his review 23074 of Paul\'s fix round') },
          needs: ['22271|Test|David', '20066|Test|David', '21183|Test|David', '21183|Code Review|Neil']
        },
        {
          id: 'p2-rupert-rn-t26', who: 'Rupert', when: 'then', mins: '',
          what: 'Release notes: the cards whose only open task is the release note.',
          why: 'All seven are drafted, so accept and close them.',
          rowNotes: { 22961: 'delivered on Friday (PR 3795)' },
          queueFrom: ['rn', null],
          needs: ['22961|Update release notes|Rupert', '21988|Update release notes|Rupert', '16228|Update release notes|Rupert', '22887|Update release notes|Rupert', '22747|Update release notes|Rupert', '22826|Update release notes|Rupert', '22834|Update release notes|Rupert']
        },
        {
          id: 'p2-jordan-1118-t26', who: 'Jordan', when: 'then', mins: '',
          what: 'Then 11.18: three tests in the order shown.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 20289: 'its review was closed on Friday', 15446: 'no pull request: check what to test on first', 21265: 'Ian does its merge, back Mon 2 Nov' },
          needs: ['20289|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan']
        },
        {
          id: 'p2-daniel-1118-t21', who: 'Daniel', when: 'then', mins: '',
          what: 'Then 11.18: your test, the AI Summary re-test, then the pages.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.18'] }],
          needs: ['16310|Test|Daniel', '20653|Test|Daniel', '1523|Documentation|Daniel']
        },
        {
          id: 'p2-duncan-1118-t21', who: 'Duncan', when: 'then', mins: '',
          what: `Then 11.18: two tests in progress, then the pages.`,
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '18568|Test|Duncan']
        },
        {
          id: 'p2-chris-1118-t21', who: 'Chris', when: 'then', mins: '',
          what: 'Then one 11.18 page.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.18'] }],
          needs: ['20260|Documentation|Chris']
        },
        {
          id: 'p2-charlie-1118-t26', who: 'Charlie', when: 'then', mins: '',
          what: 'Then one 11.18 page.',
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
        },
        {
          id: 'p2-chrisli-t21', who: 'Christopher', when: 'then', mins: '',
          what: 'Move one passed card\'s Merge task to Ready to Start.',
          why: 'Under test-then-merge, the tester\'s pass is what puts the merge on the developer\'s list.',
          points: [`${W(19860)} ${SCH} passed on Thu 15 Oct: move its "Merge and compile once tested" task (Joe's) from To Do to Ready to Start.`],
          queueFrom: ['others', 'Christopher Li', { ver: ['11.18'] }],
          needs: ['19860|Merge|Joe', '!19860|Test']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.19, 11.20 and 11.21: then these, ${v19.length + v20.length + onVer('11.21').length} cards`,
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number.',
      subList: [
        `${W(14780)} update prompt: Paul's fix round is reviewed; David tests.`,
        `${W(20725)} BAW supplier returns: David's test passed this morning; Ben's documentation is left.`,
        `${W(1232)} and ${W(19108)}: tested on Thursday; their merges are Ian's, back Mon 2 Nov.`,
        `${W(19970)} BAW salespeople and PINs: the fix-round review is Neil's, so David's test waits until Mon 2 Nov.`
      ],
      items: [
        {
          id: 'p3-joe-1119-t26', who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: '',
          what: 'Your 11.19 to 11.21 reviews, if any arrive.',
          why: 'Move the Test task to Ready to Start when a review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['14780|Test|David']
        },
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on 20 Oct; only the task is left open.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-david-rel-t26', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }],
          rowNotes: { 14453: 'its code has been on releases/1118 since 8 Oct (see decisions)', 22729: 'already in 1120 since 21 Oct', 22730: 'already in 1120 since 21 Oct; test with 22729' },
          needs: ['17544|Test|David', '1261|Test|David']
        },
        {
          id: 'p3-rupert-1276-rn-t26', who: 'Rupert', when: 'then', mins: 'note',
          what: `Release note for ${W(1276)}, Service Job 217076: typo in config (task 22947). David passed its test on Friday.`,
          why: 'The fix went straight onto releases/1119 on 22 Oct with schema step 6476; the card has no release number, so it is placed here by hand.',
          needs: ['1276|Update release notes|Rupert', '!1276|Test']
        },
        {
          id: 'p3-rupert-22138-t14', who: 'Rupert', when: 'then', mins: '',
          what: 'Your 11.20 review: version details in the generated release notes.',
          queueFrom: ['reviews', 'Rupert', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['22138|Code Review|Rupert']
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
      rank: 'Next', colour: 'accent',
      title: `Next release: ${vNext.length} cards with no release yet`,
      sub: 'After every numbered release: customer cards with a pull request first, by Priority, then the rest.',
      subList: [
        `${W(4165)} channel status cache: Joe reviews Paul's PR ${P(3814)}; it can merge only after PR ${P(3798)} (${W(22534)}).`,
        `${W(19738)} postcode area and engineer availability: Joe reviews Paul's PR ${P(3800)}.`,
        `${W(22959)} route map and fleet optimisation: Paul is working on Joe's review comments (task 23149); the review resumes after.`,
        `${W(22452)} HR Analytics: David tests after the deploy; Rupert's merge follows, and PR ${P(3720)} now conflicts.`,
        `${W(22915)} Magento two-factor email check: Paul's fix waits on Ian's review, back Mon 2 Nov.`
      ],
      items: [
        {
          id: 'nr-joe-reviews-t26', who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Paul raised all three on Friday. Move each Test task to Ready to Start when the review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          rowNotes: { 4165: 'its merge waits on PR 3798 (22534) completing first', 19738: 'Paul\'s draft PR 3800' },
          needs: ['4165|Code Review|Joe', '19738|Code Review|Joe', '22959|Code Review|Joe']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger).`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-david-tests-t26', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405],
          rowNotes: { 21708: 'BAW, Priority 1; its draft PR 3647 conflicts, so check which build carries it', 22471: 'already merged into 1119 (see decisions)', 22452: 'Friday\'s call-out lapsed; deploy for Sam first (see the top of your list)', 22935: 'test it on the same build as 22452', 22534: '4165\'s merge waits on its PR 3798', 1291: 'your own task on it (Text Contains error) is still open', 17427: 'Ian reviewed it on Thursday' },
          needs: ['21708|Test|David', '22471|Test|David', '22452|Test|David', '22935|Test|David', '22534|Test|David']
        },
        {
          id: 'nr-david-16933-wait-t26', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (first among your tests once Ready).`,
          waitsOn: WAITS('Ian, back Mon 2 Nov', 'Paul\'s Parts Only fix is in, but your Test task is still To Do; 16934\'s merge waits on this test'),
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
          what: `${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version), Docs Review 22495, Release notes 22494.`,
          why: 'Rupert is off Wed 28 and Thu 29 Oct, so whatever is not done by Tuesday waits until Fri 30 Oct. Confirm the migration step is on the branch you merge into. The Docs Review and the release note are already Ready to Start.',
          waitsOn: WAITS('David', 'the deploy for Sam, then his test 22492'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Update release notes|Rupert', '22452|Test|David']
        },
        {
          id: 'nr-rupert-t21', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert']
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
          rowNotes: { 14801: 'Ian does its merge, back Mon 2 Nov' },
          needs: ['5898|Test|Jordan', '14801|Test|Jordan']
        },
        {
          id: 'nr-daniel-t21', who: 'Daniel', when: 'then', mins: '',
          what: `Next release: the ${REL} test, then the page and the card update.`,
          why: 'On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: PH }],
          rowNotes: { 14731: 'draft PR 3521 is in conflict' },
          needs: ['14731|Test|Daniel']
        },
        {
          id: 'nr-daniel-allens-t15', who: 'Daniel', when: 'last', mins: '',
          what: `${ALL}: ${W(22024)} Changes to Out of Stock Listings, its documentation; ${W(19878)} Pre-Order Items, its documentation; and ${W(16438)} variant options on BigCommerce used items, the query.`,
          why: 'None has an active pull request, so they rank after your numbered-release work.',
          needs: ['22024|Documentation|Daniel', '19878|Documentation|Daniel', '16438|Queries|Daniel']
        },
        {
          id: 'nr-pinder-t26', who: 'Pinder', when: 'then', mins: '',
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
          id: 'p5-notes-t22', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−11 · 30m',
          what: 'Docs-only, version-bump, pipeline and tooling pull requests, for whoever merges docs. Each needs only a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3768)} <span class='c'>#${W(21204)}</span> Docs: the −3 Support Maintenance channel suppression note (into 1118; the merge-up carries it)`,
            `${P(3773)} <span class='c'>#${W(22865)}</span> Docs: accounts export NONE-nominal and zero-value note (into 1118) <em>card parked on a query</em>`,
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
    ...(tlChips('notStarted').length ? [{
      q: `${tlRel} cannot finish while ${tlChips('notStarted').length} cards nobody has started stay in it. Move them to the next release?`,
      c: `Not started, no pull request: ${andJoin(tlChips('notStarted'))}${tlChips('queries').length ? `; in Queries: ${andJoin(tlChips('queries'))}` : ''}. They are not on the release timeline, so its dates assume they leave ${tlRel}; keeping them pushes the release past those dates. Suggestion only; nothing is changed from here.`
    }] : []),
    ...((heldBy('Neil Cumpstey', /^Code Review/).length + heldBy('Ian Woodcock', /^Code Review/).length + heldBy('Neil Cumpstey', /^M[ae]rge after testing/i).length + heldBy('Ian Woodcock', /^M[ae]rge after testing/i).length) ? [{
      q: `Neil's and Ian's ${tlRel} reviews and merges wait until they are back. Move them to Joe for Wed 28?`,
      c: `Neil's reviews: ${andJoin(heldBy('Neil Cumpstey', /^Code Review/)) || 'none'}; merges: ${andJoin(heldBy('Neil Cumpstey', /^M[ae]rge after testing/i)) || 'none'}. Ian's reviews: ${andJoin(heldBy('Ian Woodcock', /^Code Review/)) || 'none'}; merges: ${andJoin(heldBy('Ian Woodcock', /^M[ae]rge after testing/i)) || 'none'}. Neil is back Mon 2 Nov and Ian, who works Wednesday to Friday, Wed 4 Nov. The release timeline's best case moves them to Joe.`
    }] : []),
    ...(tlChips('finished').length ? [{
      q: `${tlChips('finished').length} cards in ${tlRel} have their code merged in every repository and no open tasks. Close them?`,
      c: `${andJoin(tlChips('finished'))}: each has a completed pull request, none still open in any repository (Sync Tool, WaS and NCM included), and nothing open, but the card is not Done. Closing them, or adding the missing release-notes task, takes minutes. A card with a pull request still active anywhere is no longer listed here (26 Oct: ${W(22014)}'s Sync Tool PR 3705 was still active).`
    }] : []),
    {
      q: 'The 11.18 documentation pages are the longest tail. Ask for a documentation push this week?',
      c: `${docsN} documentation tasks are open on ${tlRel} cards: ${docsList}. The release timeline shows when they finish at about an hour a day. Alternatively, decide that pages can follow the release rather than block it.`
    },
    {
      q: 'Four 11.18 cards look stuck. Confirm or move them?',
      c: `${W(15446)} (Sync Tool data not syncing): Jordan's 5 h test has waited 146 days. ${W(21265)}: its pull request targets the feature/20839 branch, not a release. ${W(19860)} (Shopify OAuth): its code is merged into feature/1118-Updated-Webview2, which still has to reach releases/1118 at Joe's Merge task. ${W(21988)}: In Progress with no pull request and only a release-notes task. The live tests also sit outside the team: Sam's on ${W(15210)} and Duncan's on ${W(18568)} (59 days) and ${W(18620)}.`
    },
    {
      q: `Ian's review queue is stalled for the week: ${ianRev.length} reviews and ${ianMerges.length} ready merges, with Ian off until Mon 2 Nov. Reassign some, or let them wait?`,
      c: `Ian holds ${ianRev.length} Code Reviews (about ${hours(ianRevMins)} h estimated${ianUnest ? ', ' + ianUnest + ' unestimated' : ''}): eight of Paul's Friday pull requests, all small (${W(21474)} 10m, ${W(21711)} 15m, ${W(22997)} 20m, ${W(20989)}, ${W(21671)} and ${W(21637)} 30m each, ${W(22996)} 45m, ${W(19999)} 60m), ${W(20065)} (11.18, 45m), ${W(22915)} (the Magento two-factor fix; Jordan's test waits) and the 18296 Agreement Wizard single-branch review (240m). He also holds the ready merges for ${W(1232)} and ${W(19108)} (11.19, tested Thursday) and the held 16934 merge. Every one of those reviews gates a test David or Jordan could otherwise run this week. Options, not decided here: (a) move some to Joe for Wed 28 – Thu 29, after Clover (he is off Fri 30 and already holds ${joeRev.length} reviews and the merge-ups); (b) move some to Neil, who is also off all week, so nothing moves before Mon 2 Nov either way; (c) take the short ones yourself; or (d) let them all wait until Mon 2 Nov. The page holds them all as waiting until then.`
    },
    {
      q: `Neil is off all week too, with ${neilAll.length} reviews (${neilConf} in conflict), 21183's review and three of Paul's queries. Hold them all until Mon 2 Nov?`,
      c: `Neil holds ${neilAll.length} reviews (about ${hours(neilMins)} h estimated), among them ${W(21183)} (11.18: Paul's help-text fix round, review 23074; David's test waits), the BAW fix round on ${W(19970)} (David's test waits), BAW ${W(19304)}, ${W(22110)} WAS tray picking (in progress since 20 Oct; David P's tests wait) and the Anywhere link and task-detail reviews. Paul's Queries tasks 23030 (${W(20877)}), 23033 (${W(20879)}) and 23084 (${W(20878)}) are with him too, so those three cards cannot start. The page holds them as "waiting until Mon 2 Nov" (the safer default); moving 21183 and the BAW review to Joe on Wed 28 – Thu 29 is the alternative.`
    },
    {
      q: 'Clover is above all other work for Joe today, but the merge-up into 1119 now conflicts. Let Joe do the three merge-ups first, or keep them after Clover?',
      c: `${train.filter(s => s.n).map(s => `releases/${s.from} → ${s.to}: ${s.n} commit${s.n === 1 ? '' : 's'}, ${confText(s.files.length)}${s.files.length ? ' (' + s.files.map(f => f.split('/').pop()).join(', ') + ')' : ''}`).join('; ')}. The 1118 → 1119 step carries Friday's D&G tool and conflicts in the Sauron test form and the unit-test project; the 1119 → 1120 step carries Paul's schema reservations, so 1120 and 1121 read ${sch[1120]} while 1119 reads ${sch[1119]}. Until they land, no pull request should be completed into 1119 or later, but nothing is ready to merge on Monday (both ready merges are Ian's). The page keeps Clover first, as decided, and puts the merge-ups straight after it.`
    },
    {
      q: 'HR Analytics\'s call-out lapsed on Friday with its test not run. Call it out again for Monday?',
      c: `Steering decision 85 carried ${W(22452)} into Friday and expired. On Friday the deploy for Sam Woolger (task 22943) and David's Test 22492 did not happen: the D&G call-out took the morning. PR ${P(3720)} into releases/1119 now conflicts, so even a pass needs the conflict resolved at Rupert's Merge task 22493. Monday's page keeps the deploy first on David's list (minutes, and Sam's retest waits on it) and puts the test back in its standing-order place among the Next-release tests, after EWS and the numbered releases. Calling it out again would put the 720-minute test straight after the deploy.`
    },
    {
      q: 'Joe completed 20725\'s two fix-round pull requests into 1120 before David\'s test. Accept it?',
      c: `${BAW} ${W(20725)}: PR ${P(3794)} at 09:09 and PR ${P(3802)} at 16:10 on Friday, both into releases/1120, with David's Test 21640 still Ready to Start and no Merge task on the card. It is an NCompass-only card, so it is outside the 22 Oct multi-repo exception, and the day review lists both as merged before testing. The fix is now in 11.20 whether or not David's test passes; a failure means another round on top.`
    },
    {
      q: '4165 (channel status cache) can only merge after PR 3798 (22534). Move 22534\'s test up?',
      c: `Paul's PR ${P(3814)} for ${W(4165)} builds on PR ${P(3798)} for ${W(22534)} (web service: products outside a web site's root department), which must merge first. 22534's test is on David's list in its standing-order place, near the end of the Next-release tests, and Joe has not reviewed 4165 yet. Nothing is reordered here; moving 22534's test up would let 4165 follow it sooner.`
    },
    {
      q: 'Clover still has no scope, and Joe starts on it Monday. Who writes it?',
      c: `PBI ${W(22934)} is still the shell raised on 22 Oct: New, Priority 4, Joe assigned, you as owner, no Coding Version, acceptance criteria or estimate, and no tasks. The page asks Joe to write the scope on it as he goes; if you would rather write it first, tell him before 09:00.`
    },
    {
      q: 'Allens cards carry no runway version. Should the gather pick them up, or should they stay placed by hand?',
      c: 'The open Allens cards carry "n/a", a Sync Tool build name or a feature-branch name, so the queues cannot see them, and Daniel\'s Allens work is placed by hand (his pages and query). Ian\'s 22526 review waits for his return.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (IIS concurrency) moved from 11.17 to 11.20 on 20 Oct. It still has a Code Review task with no reviewer and no pull request, while Sam\'s test waits on it.'
    },
    {
      q: 'Is 21582\'s Part 2, the export to Stream, still needed?',
      c: 'Joe removed 21582 on Fri 2 Oct and moved its import to 21820. Part 2 (the carrier column, a default service level, the Services header, van registrations) went with the card and has no other home. 19744\'s Stream export (Next release) no longer conflicts and Duncan is testing it.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the order, every one ranks above all Next-release work, and the release cannot close while they stay.`
    },
    {
      q: `${(D.mergeTwins || []).length || 'No'} card${(D.mergeTwins || []).length === 1 ? '' : 's'} carry two merge tasks. Remove the hand-typed one?`,
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now.'
    },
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
  footer: `Plan for Monday 26 Oct 2026, refreshed late morning at about ${BUILT} to follow the two Stellisons fixes and add the 11.18 forecast (the rest is the plan built on Friday evening by the 6pm weekday job). Re-read from Azure DevOps at 10:43–10:47: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.16–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
