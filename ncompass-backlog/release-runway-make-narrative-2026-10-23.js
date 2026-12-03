// Friday 23 Oct 2026 - rebuilt Thu 22 Oct ~19:05 (after v57 of ~18:17) for Rupert's 19:00 decision: the D&G rate test tool,
// PBI 22961 (draft PR 3795 into releases/1118), goes first on Friday. Board re-read 19:03-19:06, git fetched 19:06.
// Thursday's day review was done for v57 and is not repeated. See the block comment above const N.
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

const PACE = 403;   // David: estimated minutes of tests closed per working day, 9 - 22 Oct (actuals.ps1: 4,030 over ten days)
const BUILT = process.argv[2] || '19:10';   // Thursday evening, read 18:05-18:15
const D = readJson('plan-data.json');
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const PREV = readJson('prev/cards-by-version.json').items;
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const onVer = v => openCards.filter(c => [].concat(v).includes(c.fields['Custom.CodingVersion']));
const v16 = onVer('11.16'), v17 = onVer('11.17'), v18 = onVer('11.18'), v19 = onVer('11.19'), v20 = onVer('11.20'), vNext = onVer(PH);
const notStarted16 = v16.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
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

// the release train, measured now (rev-list + merge-tree, nothing checked out; fetched at 18:10)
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
  if (s.from === '1119' && s.to === '1120') return `Your 1276 config fix (14:36 on Thursday, with schema step 6476) and one docs note (17:23). 1119 reads ${sch[1119]} and 1120 and 1121 read ${sch[1120]} until it lands, so carry it on into releases/1121 straight after (level now, so it is a second short step). `;
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t23`, who: 'Joe', when: live ? 'after the D&G review' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${trainWhy(s)}Keep every schema step and setting number as the older branch has it.`
      : `No open card carries ${dv} (its cards moved to 11.18 on 20 Oct), so nothing waits on this. The commits are the 11.16.01 build's version change and its release notes: check the version change should travel before merging forward.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);

// Friday: Neil is off (he works Mon-Thu), so he has no chip and no items; Ian, David and Joe are in
const people = [
  { key: 'Joe', label: 'Joe' }, { key: 'Ian', label: 'Ian' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }
];

const rnCards = (D.rnOnly || []).map(r => r.card);
const ianMergeCards = (D.merges.Ian || []).map(x => x.card);
const nextMergeCards = (D.merges.Ian || []).filter(x => x.ver === PH).map(x => x.card);



// ---------------------------------------------------------------------------------------------------------
// Friday 23 Oct 2026 - the 6pm weekday rebuild, run Thu 22 Oct ~18:05. Data read 18:05-18:15 (git fetched 18:10).
// Neil is off (Mon-Thu pattern); Ian 07:00-15:30, David and Joe 09:00-17:30. Neil and Ian are both off all week
// 26-30 Oct and Joe is off Fri 30 Oct; Joe is on Clover (22934, raised Thursday as a shell) Mon 26 - Tue 27 Oct.
// Thursday (day-events, UK time): Joe merged the train up twice (13:41-14:06, 1116 through 1121), committed the 1276
// config fix with schema step 6476 straight to releases/1119 (14:36), reviewed HR Analytics round 2 (22933) and
// 22935 Record Absence (22938); David tested 14024, 22834, 19108 and 1232; Ian merged 19065, 22014 and 15660 and
// reviewed 19108 and 17427; Neil reviewed 21183 and 22898, then completed 22898's PRs 3785/3786 at 12:42 and closed its
// test at 12:56, and completed 21580's merge. HR Analytics' Test 22492 has NOT passed: Rupert asked for the round to be
// deployed for Sam Woolger's retest (David's task 22943), so decision k1022hrfriday carries the call-out into Friday.
// Steering applied: 85 (22452 into Friday), 80 (21183 above Anywhere: its review is now done), 81 (11.16 live until
// 22865), 76 (16934 hold), 86 (multi-repo merge-first accepted, still flagged), 87 (wet-weather theme, Friday only),
// 88 (Clover Mon-Tue, card 22934), 89 (who is off w/c 26 Oct). Lapsed: 77 (Neil's WAS booking, through Thu 22 Oct).
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const neilAll = rev('Neil');
const N = {
  titleDate: '',
  planDate: '2026-10-23',
  mastDate: `Fri 23 Oct · forecast very wet, so bring an umbrella and keep the builds dry · Neil is off today (he works Mon–Thu) · Ian until 15:30, David and Joe until 17:30 · Coming up: Neil and Ian are off all next week (Mon 26 – Fri 30 Oct) and Joe is off Fri 30 Oct; Joe is on Clover (card 22934) on Mon 26 and Tue 27, above all other work`,
  thesisLead: `<strong>Umbrellas up, and the D&G rate test tool (22961) goes first: Joe reviews it (22963) at 09:00, David deploys HR Analytics for Sam while the review runs, then tests 22961 (22964) as soon as the review is done.</strong> After David's pass Joe merges it and Rupert closes its release note; HR Analytics' test follows.`,
  thesis: `Rupert called out the D&G rate test tool, ${W(22961)}, on Thursday evening: a Sauron tool that sweeps the D&G pricing API across every rate table band and guarantee length (draft PR ${P(3795)} into releases/1118, no conflicts). It is the first thing processed on Friday, ahead of the merge-ups and HR Analytics: Joe\'s Code Review 22963, David\'s Test 22964 straight after it, then Joe\'s Merge 22965 and Rupert\'s release note 22966. If it is not finished on Friday it carries to Monday, when Joe is on Clover (see decisions). HR Analytics (22452) did not reach its test on Thursday: Rupert asked for a second round of changes, Paul built them, and Joe reviewed both that round and the Record Absence card (22935) merged into the same branch. Test 22492 is still open, so the call-out carries into Friday. With Neil out today and Neil and Ian both away next week, anything only Ian can do should be finished before 15:30: his two tested 11.19 merges, the Magento two-factor review Jordan's test waits on, and the Agreement Wizard re-test. After the D&G review Joe has one short merge-up to bail out (his own 1276 fix with a schema step, which 1120 and 1121 do not yet have), then the BAW review David waits on. Neil's reviews, including the WAS tray-picking review he started, stay with him until Mon 2 Nov unless they are moved (see decisions). Thursday delivered six cards: 19065, 22014, 15660, 21580, 22834 and 22898.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first (11.16 stays live until 22865 is done); then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. Above it: HR Analytics (22452) on David's and Rupert's lists again today. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}). On Thursday 19065, 22014, 21580, 22834 and 22898 went into 11.18 and 15660 into 11.19. Neil holds ${neilAll.length} reviews that wait for his return on Mon 2 Nov.`,
  notes: {
    Joe: 'Rupert called out the D&G tool: review it first, then the merge-up and the BAW review. Its merge comes back after David passes it.',
    Ian: 'In until 15:30, then off all next week. Two tested merges, the Magento review Jordan waits on, then the Agreement Wizard re-test.',
    David: 'Rupert called out the D&G tool: deploy for Sam while Joe reviews it, test it next, then HR Analytics, then EWS.',
    Rupert: 'The D&G release note once Joe merges it. HR Analytics\'s merge, docs review and note after David\'s pass. Release notes meanwhile.',
    Jordan: '11.16 first, then 11.18, then Next release. The Magento test waits on Ian\'s review.',
    Daniel: '11.16 first, including the query, then 11.18, then Next release and the Allens pages.',
    Duncan: '11.16 pages first, then 11.18, then the Next-release tests and pages.',
    Chris: '11.16 tests and pages first, then one 11.18 page.',
    Christopher: 'One 11.16 test, then move one passed card on.',
    Sam: 'The live test Joe\'s merge waits on comes first, then 11.18 pages, then Next release.',
    Ben: 'The Reliant field check first, as Joe\'s merge waits on it. Then the restored coverage window test, then pages.',
    Pinder: 'The 11.16 Projects tests first, then the Next-release tests and checks.',
    Charlie: 'One 11.16 test.'
  },
  tiles: [
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · the HR Analytics deploy, then the D&G test after Joe's review, then HR Analytics, EWS next`, bind: true },
    { who: 'Joe', label: 'Joe', n: `${joeRev.length} + ${trainLive.length}`, what: `${joeRev.length} reviews (the D&G tool first, called out; then BAW, David waits on both) · ${trainLive.length} merge-up (his 1276 schema step into 1120, then 1121) · the D&G merge after David's pass · Clover from Monday` },
    { who: 'Ian', label: 'Ian', n: `${ianMerges} + ${ianRev.length}`, what: `${ianMerges} ready merges (11.19) · ${ianRev.length} reviews (the Magento fix first, Jordan waits on it) · the 18296 re-test · off all next week` },
    { who: 'Rupert', label: 'Next week', n: '1 dev', what: `Neil and Ian off Mon 26 – Fri 30 Oct · Joe on Clover Mon–Tue, off Fri 30 · Neil's ${neilAll.length} reviews and Ian's wait until Mon 2 Nov unless moved` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied (22 Oct ~19:00, Fri 23 Oct only)</b>: Rupert called out the D&G rate test tool, ${W(22961)} (draft PR ${P(3795)} into releases/1118), to be processed first: Joe's Code Review 22963 is his first item, ahead of the merge-ups; David does the quick 22943 deploy for Sam while it runs, then Test 22964 as soon as it is done; then Joe's Merge 22965 and Rupert's release note 22966. The card and its tasks are Priority 1. This page rebuilds v57 for that decision; Thursday's day review is not repeated.`,
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (22 Oct, carried into Fri 23 Oct)</b>: HR Analytics, ${W(22452)}, stays called out because Test 22492 has not passed. David deploys the branch for Sam Woolger's retest (task 22943) and tests it first, with ${W(22935)} on the same build; then Rupert's Merge 22493, Docs Review 22495 and Release notes 22494 head his list. The call-out expires after today (see decisions).`,
    `<b>Applied (22 Oct, today only)</b>: Friday is forecast very wet, so the masthead carries a rain theme. It is dropped on every other day.`,
    `<b>Applied (22 Oct, 26 Oct – 2 Nov)</b>: Neil and Ian are off all week from Mon 26 Oct and Joe is off Fri 30 Oct. Joe works on Clover, ${W(22934)}, on Mon 26 and Tue 27 above all other work (the card was raised on Thursday, so it replaces "no card yet"). Nothing may wait on Neil or Ian that week; their reviews and merges show as waiting until Mon 2 Nov.`,
    `<b>Applied (standing, 21 Oct)</b>: ${W(21183)} above the Anywhere reviews on Neil's list. Neil closed its review on Thursday, so only David's test and Neil's merge remain.`,
    `<b>Lapsed</b>: Neil's WAS booking (20 Oct, through Thu 22 Oct). His review of ${W(22110)} is still in progress and waits for his return on Mon 2 Nov.`,
    `<b>Applied (standing until 22865 is done, 21 Oct)</b>: 11.16 stays in the live release list until ${W(22865)} is merged or closed (its query is still with Daniel), so its ${v16.length} open cards rank first; 11.17 has no open cards. The support testers' lists cover the two oldest releases or every release older than the schema branch, whichever is more (11.16, 11.17 and 11.18).`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged in the decisions.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). David\'s Test task is still To Do; he tests 16933 first among the rest when it is Ready.',
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release. 21820\'s Merge task is To Do behind Ben\'s field check.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1119]} on 1119 and ${sch[1120]} on 1120 and 1121 until Joe's merge-up. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day (9–22 Oct).`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: the D&G rate test tool, HR Analytics, EWS, the Reliant field check',
      sub: 'The D&G tool goes first for Joe, David and Rupert today. Neil is off, so nothing here waits on him.',
      subList: [
        `${W(22961)} D&G rate test tool: Joe reviews, David tests, Joe merges, Rupert closes the release note.`,
        `${W(22452)} HR Analytics: David deploys it for Sam Woolger's retest, tests it, then Rupert merges.`,
        `${W(22935)} Record Absence for all staff: on the same branch, tested alongside.`,
        `${W(21405)} EWS → Graph: David's called-out test, ready since 16 Oct.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`,
        `${W(22110)} WAS picking bins and trays: Neil's review waits for his return on Mon 2 Nov.`
      ],
      items: [
        {
          id: 'p0-joe-22961-review-t23', who: 'Joe', when: 'first, 09:00', mins: '150m',
          what: `<strong>Rupert called it out, first today:</strong> ${W(22961)} D&G rate test tool in Sauron: your Code Review 22963 of draft PR ${P(3795)} into releases/1118 (no conflicts).`,
          why: 'It sweeps the D&G pricing API across every rate table band and guarantee length. David tests it as soon as you finish: move Test 22964 to Ready to Start when it passes; do not merge. The merge-ups follow it.',
          needs: ['22961|Code Review|Joe', '22961|Test|David']
        },
        {
          id: 'p0-david-22943-deploy-t23', who: 'David', when: 'first, while Joe reviews', mins: 'deploy',
          what: `<strong>Rupert called it out:</strong> the quick deploy of ${W(22452)} HR Analytics, with ${W(22935)} Record Absence, for Sam Woolger's retest (task 22943).`,
          why: 'Do it while Joe reviews the D&G tool: it does not delay that test. What to deploy and what changed are on task 22943.',
          needs: ['22452|Deploy|David']
        },
        {
          id: 'p0-david-22961-test-t23', who: 'David', when: "as soon as Joe's review is done", mins: '180m',
          what: `<strong>Rupert called it out, next:</strong> ${W(22961)} D&G rate test tool in Sauron: your Test 22964 on the PR ${P(3795)} build (releases/1118).`,
          why: 'Joe reviews it from 09:00 (about 2½ hours estimated) and moves your Test task to Ready to Start. If HR Analytics is under way by then, break off for this. On a pass, move Joe\'s Merge task 22965 to Ready to Start.',
          needs: ['22961|Test|David', '22961|Merge|Joe']
        },
        {
          id: 'p0-joe-22961-merge-t23', who: 'Joe', mins: 'merge',
          what: `<strong>Rupert called it out:</strong> ${W(22961)} D&G rate test tool: your Merge 22965, completing PR ${P(3795)} into releases/1118.`,
          why: 'It comes straight after David\'s pass, ahead of the rest of your list.',
          waitsOn: WAITS('David', 'his Test 22964, which follows your review'),
          needs: ['22961|Merge|Joe', '22961|Test|David']
        },
        {
          id: 'p0-rupert-22961-rn-t23', who: 'Rupert', mins: 'note',
          what: `<strong>Rupert called it out:</strong> ${W(22961)} D&G rate test tool: your release note 22966, once Joe has merged it.`,
          waitsOn: WAITS('Joe', 'his Merge 22965, after David\'s test passes'),
          needs: ['22961|Update release notes|Rupert', '22961|Merge|Joe']
        },
        ...trainLive,
        {
          id: 'p0-david-22452-test-t23b', who: 'David', when: 'after the deploy, around the D&G test', mins: '720m',
          what: `<strong>Called out:</strong> ${SCH} ${W(22452)} HR Analytics: your test 22492 on the build you deployed for Sam Woolger, with ${W(22935)} Record Absence for all staff (test 22939) alongside.`,
          why: 'Joe reviewed both on Thursday (22933 and 22938). The build adds one setting, created when NCompass starts. Upgrade the test database first (SchemaChange). The D&G test comes first once Joe\'s review is done. On a pass, move Rupert\'s Merge task 22493 and Joe\'s 22940 to Ready to Start.',
          needs: ['22452|Test|David', '22935|Test|David', '22452|Merge|Rupert', '!22452|Code Review']
        },
        {
          id: 'p0-rupert-22452-t23', who: 'Rupert', mins: 'merge + docs + note',
          what: `<strong>Called out, top of your list once the test passes:</strong> ${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version), Docs Review 22495, Release notes 22494.`,
          why: 'Confirm the migration step is on the branch you merge into before completing. The D&G release note comes first if it is ready. The Docs Review and the release note are already Ready to Start, if you want them done first. One Decision Queue question on its part-day leave fix is still open.',
          waitsOn: WAITS('David', 'his D&G test and his test 22492 come first'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Update release notes|Rupert', '22452|Test|David']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'after HR Analytics', mins: '480m',
          what: `<strong>Called out, next after the D&G tool and HR Analytics:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build (into releases/1119, no conflicts). The card has no release number yet; it stays called out.`,
          why: `Upgrade the test database first (SchemaChange). The branch is ${ewsBehind} commits behind 1119, which does not stop a test. The Send As refusal from 7 Oct may still apply to the test mailbox (see decisions). On a pass, move its Merge task to Ready to Start for Joe.`,
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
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
          what: '11.16: the Projects tests (one in progress), then three pages.',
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
      sub: 'One reviewed fix is ready for David. One merge waits on a live test. Five cards were delivered on Thursday.',
      subList: [
        `${W(21183)} Amazon suspend listings: Neil reviewed Paul's help-text fix on Thursday; David tests, then Neil merges after his week off.`,
        `${W(15210)} Amazon Transparency: David passed it; Joe's merge waits on Sam's live test.`,
        `${W(20653)} Service Job AI Summary: Daniel re-tests.`
      ],
      items: [
        {
          id: 'p2-sam-15210-t21', who: 'Sam', when: 'first', mins: 'live test',
          what: `${SCH} ${W(15210)} Amazon Transparency (11.18): the live test (task 22810).`,
          why: 'David passed it on 20 Oct. Joe\'s Merge task waits on your live test; on a pass, move it to Ready to Start.',
          needs: ['15210|Live Test|Sam', '15210|Merge|Joe']
        },
        {
          id: 'p2-david-1118-t23', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 test.',
          why: 'On a pass, move its Merge task to Ready to Start; Neil completes it when he is back on Mon 2 Nov.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 21183: 'Neil reviewed Paul\'s help-text fix on Thursday' },
          needs: ['21183|Test|David', '!21183|Code Review']
        },
        {
          id: 'p2-rupert-rn-t23', who: 'Rupert', when: 'then', mins: '',
          what: 'Release notes: the cards whose only open task is the release note.',
          why: 'Five are drafted, so accept and close them; one needs writing. One was delivered on Thursday.',
          rowNotes: { 21988: 'needs writing', 22834: 'delivered on Thursday' },
          queueFrom: ['rn', null],
          needs: ['21988|Update release notes|Rupert', '16228|Update release notes|Rupert', '22887|Update release notes|Rupert', '22747|Update release notes|Rupert', '22826|Update release notes|Rupert', '22834|Update release notes|Rupert']
        },
        {
          id: 'p2-jordan-1118-t21', who: 'Jordan', when: 'then', mins: '',
          what: 'Then 11.18: two tests in the order shown.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 15446: 'no pull request: check what to test on first', 21265: 'Ian does its merge' },
          needs: ['15446|Test|Jordan', '21265|Test|Jordan']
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
        `${W(1232)} and ${W(19108)}: David passed both on Thursday; Ian completes them before his week off.`,
        `${W(20725)} BAW supplier returns: Paul's fix round is on PR 3794; Joe reviews, then David tests.`,
        `${W(19970)} BAW salespeople and PINs: its fix-round review is Neil's, so David's test waits until Mon 2 Nov.`,
        `${W(1276)} config typo: Joe's fix went straight onto releases/1119 on Thursday; David tests it (see decisions).`
      ],
      items: [
        {
          id: 'p3-ian-merges-t23', who: 'Ian', when: 'first', mins: '',
          what: 'Your ready merges: tested, waiting on you.',
          why: 'Each test passed on Thursday. Complete each pull request, then mark its Merge task Done. You are off next week, so today is best.',
          queueFrom: ['merges', 'Ian'],
          rowNotes: { 1232: 'David passed it on Thursday at 12:18', 19108: 'David passed it on Thursday at 11:55' },
          needs: ['1232|Merge|Ian', '19108|Merge|Ian', '!1232|Test', '!19108|Test']
        },
        {
          id: 'p3-joe-1120-t23', who: 'Joe', when: 'after the merge-up', mins: '',
          what: 'Your BAW review: the fix round on the supplier returns card.',
          why: 'David\'s test waits on it. Move the Test task to Ready to Start when it passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20', '11.21'] }],
          rowNotes: { 20725: 'Paul\'s fix round, draft PR 3794 into releases/1120' },
          needs: ['20725|Code Review|Joe', '20725|Test|David']
        },
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on 20 Oct; only the task is left open.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-david-rel-t21', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }],
          rowNotes: { 14453: 'its code has been on releases/1118 since 8 Oct (see decisions)', 22729: 'already in 1120 since 21 Oct', 22730: 'already in 1120 since 21 Oct; test with 22729', 20725: 'waits on Joe\'s review of the fix round (PR 3794)' },
          needs: ['14780|Test|David', '17544|Test|David', '20725|Test|David']
        },
        {
          id: 'p3-david-1276-t23', who: 'David', when: 'then', mins: '',
          what: `Test ${W(1276)}, Service Job 217076: typo in config (task 22948). Joe's fix is already on releases/1119 (commit 8900831b19, with schema step 6476).`,
          why: 'The card has no release number, so it is placed here by hand. The fix deletes the mistyped setting so it is recreated correctly: upgrade an older test database to see it.',
          needs: ['1276|Test|David']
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
        `${W(22915)} Magento two-factor email check: Paul's fix is on PR 3791; Ian reviews, then Jordan tests.`,
        `${W(17427)} HR Holiday Entitlement AM / PM: Ian reviewed it on Thursday; David tests.`,
        `${W(16933)} Sales Analysis reports: the fix is in, David's test is still To Do; 16934's merge waits on it.`,
        `${W(22934)} Clover integration: Joe's focus on Monday and Tuesday, above all other work.`
      ],
      items: [
        {
          id: 'nr-ian-22915-t23', who: 'Ian', when: 'then', mins: '30m',
          what: `Review ${W(22915)}, the Magento 2 email-in-use check that still used the admin login and fails with Magento admin two-factor (Next release). PR ${P(3791)} into releases/1119.`,
          why: 'Jordan\'s test waits on it, and you are off next week. It carries schema steps 6472–6475, already reserved on 1119. Move the Test task to Ready to Start when it passes; do not merge.',
          needs: ['22915|Code Review|Ian', '22915|Test|Jordan']
        },
        {
          id: 'nr-ian-18296-t23', who: 'Ian', when: 'then', mins: 're-test',
          what: `Agreement Wizard, ${W(18296)}: all eight decisions on your page are settled (6 and 7 as built; 8 reversed, so the confirmation is back on Save). Run the new test and the four save tests again (task 21760), then your review of the single branch and the setting re-word.`,
          why: 'It has no release number and no customer tag, so it sits in tier 2. Two further questions on it (commission test 51, an orphan journal correction) are with Rupert.',
          needs: ['18296|Code Review|Ian', '18296|Test|Ian', '18296|Agreement Wizard|Ian', '18296|Re-word|Ian']
        },
        {
          id: 'nr-ian-questions-t23', who: 'Ian', when: 'then', mins: 'answers',
          what: 'Paul\'s questions waiting on you: answer each as a comment on the card, then mark the Queries task Done.',
          why: 'Each answer lets Paul start coding the card.',
          points: [
            `${W(10008)} Hidden sync attribute optimisations`,
            `${W(14703)} Product variation dimensions and features`,
            `${W(16416)} Additional BigCommerce variations`
          ],
          needs: ['10008|Queries|Ian', '14703|Queries|Ian', '16416|Queries|Ian']
        },
        {
          id: 'nr-ian-16934-wait-t20b', who: 'Ian', mins: '',
          what: `${W(16934)} Invoice shows when filtering against orders on Sales Analysis: your Merge task (held).`,
          waitsOn: WAITS('David', `16933's test first (they share PR ${P(3308)})`),
          needs: ['16934|Merge|Ian', '16933|Test|David']
        },
        {
          id: 'nr-ian-22526-wait-t20b', who: 'Ian', mins: '',
          what: `${ALL} ${W(22526)} BigCommerce pre-order listings: your review (Sync Tool PR ${ST(3745)}).`,
          waitsOn: WAITS('Paul', 'his branch move is closed, but your Code Review task is still To Do'),
          needs: ['22526|Code Review|Ian']
        },
        {
          id: 'nr-joe-22960-t23', who: 'Joe', when: 'then', mins: 'spec review',
          what: `Spec Review 22960 on ${W(22959)}, Routing: route management map and fleet optimisation (prospective). Raised on Thursday with mock-ups and open questions.`,
          why: 'It has no release number, so it follows your review. Answer the open questions on the card.',
          needs: ['22959|Spec Review|Joe']
        },
        {
          id: 'nr-joe-clover-t23', who: 'Joe', when: 'before Monday', whenCls: 'soft', mins: 'prep',
          what: `Clover integration, ${W(22934)}: your focus on Mon 26 and Tue 27 Oct, above all other work. The card is a shell (New, no scope, acceptance criteria or release yet).`,
          why: 'The card asks Joe or Rupert to fill in the scope, acceptance criteria and target release, so a few minutes today makes Monday a clean start.',
          needs: ['!22934']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger).`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-david-tests-t23', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405, 22452, 22935],
          rowNotes: { 21708: 'BAW, Priority 1; its pull request conflicts, so check which build carries it', 22471: 'already merged into 1119 (see decisions)', 1291: 'your own task on it (Text Contains error) is still open', 18785: 'Joe finished his coding and review on 21 Oct (wording fix on PR 3679)', 17427: 'Ian reviewed it on Thursday', 17606: 'its review closed on Thursday' },
          needs: ['21708|Test|David', '22471|Test|David', '1291|Test|David', '17427|Test|David']
        },
        {
          id: 'nr-david-16933-wait-t21', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (first among your tests once Ready).`,
          waitsOn: WAITS('Ian', 'Paul\'s Parts Only fix is in, but your Test task is still To Do; 16934\'s merge waits on this test'),
          needs: ['16933|Test|David', '16934|Merge|Ian']
        },
        {
          id: 'nr-david-21368-q-t20c', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'answers',
          what: `The query on ${W(21368)}, Block Product Price Updates from Feeds (Next release).`,
          why: 'Paul is asking before he codes it. Reply as a comment on the card, then assign the task back to Copilot Coding or mark it Done.',
          needs: ['21368|Queries|David']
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
          id: 'nr-sam-t21', who: 'Sam', when: 'then', mins: '',
          what: 'Next release: a re-test, a spec review, then a query.',
          why: 'On a pass of the re-test, move its Merge task to Ready to Start for Rupert.',
          queueFrom: ['others', 'Sam Newsome', { ver: PH }],
          needs: ['20661|Test|Sam', '20828|Spec Review|Sam']
        },
        {
          id: 'nr-jordan-t21', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release: two tests, then a release note.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          rowNotes: { 14801: 'Ian does its merge' },
          needs: ['5898|Test|Jordan', '14801|Test|Jordan']
        },
        {
          id: 'nr-daniel-t21', who: 'Daniel', when: 'then', mins: '',
          what: `Next release: the ${REL} test, then the card update.`,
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
          id: 'nr-pinder-t22', who: 'Pinder', when: 'then', mins: '',
          what: 'Next release: the preliminary tests, then a page. Two tests wait on reviews.',
          why: 'Upgrade the test database first on SchemaChange cards. The WAS tray-picking tests wait on Neil\'s review, back on Mon 2 Nov.',
          queueFrom: ['others', 'David Pinder', { ver: PH }],
          rowNotes: { 22110: 'Neil\'s review is in progress; he is back on Mon 2 Nov', 21204: 'waits on Joe\'s review' },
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
    {
      q: 'If the D&G rate test tool is not finished on Friday, it carries to Monday, when Joe is on Clover. Which comes first for Joe on Monday?',
      c: `${W(22961)} was called out on Thursday evening for Friday only. Its chain is Joe's review 22963 (about 150 minutes estimated), David's test 22964 (about 180), Joe's merge 22965 and your release note 22966. If the review or test slips, Monday's Merge task lands on Joe while he works on Clover (${W(22934)}) above all other work on Mon 26 and Tue 27, and Neil and Ian are both off that week, so nobody else can complete it. Not resolved here: Monday's plan keeps Clover first unless you say otherwise.`
    },
    {
      q: 'The D&G test is numbered 2 on David\'s list although it waits on Joe\'s review.',
      c: 'The running order normally numbers only what someone can start now. Your call-out puts the test straight after the deploy, as soon as the review is done, so it is item 2 with the wait stated on it rather than folded under "Waiting on others". Joe\'s merge and your release note on it are folded, because each waits on the test.'
    },
    {
      q: 'Neil is off today and all next week, and Ian is off next week. Hold their reviews until Mon 2 Nov, or move some to Joe?',
      c: `Neil holds ${neilAll.length} reviews, among them ${W(22110)} WAS tray picking (in progress since 20 Oct; David P's two tests wait on it), the BAW fix round on ${W(19970)} (David's test waits), BAW ${W(19304)}, ${W(20034)} (11.20) and the five Anywhere link and task-detail reviews (${W(20104)}, ${W(22748)}, ${W(22749)}, ${W(22750)}, ${W(22751)}; PR 3750 now conflicts). He also holds the Merge tasks for ${W(21183)} and others that come due as tests pass. Ian holds the 18296 single-branch review, and ${W(22915)}'s if he does not finish it today. Joe is the only developer in next week, on Clover Mon–Tue and off Fri 30 Oct. The page holds them all as "waiting until Mon 2 Nov" (the safer default); moving the BAW reviews to Joe for Wed 28 – Thu 29 is the alternative.`
    },
    {
      q: 'HR Analytics\'s call-out expires after today. If the test or your merge is not finished on Friday, does it carry into Monday?',
      c: `Test 22492 has not passed: on Thursday you asked for a second round (adjustments 1–6), Paul built it with ${W(22935)} Record Absence merged into the same branch, and Joe reviewed both (22933, 22938) at about 12:28. David's task 22943 deploys the branch so Sam Woolger can retest, and the page puts it first on his list, then 22492 and 22939. PR ${P(3720)} targets releases/1119. One Decision Queue card on it is still open (part-day leave, adjustment 7), which may change the build Sam sees. Steering decision 85 expires after Fri 23 Oct; Monday's plan drops back to the standing order unless you extend it.`
    },
    {
      q: 'Joe committed the 1276 config fix straight to releases/1119, with a schema step and no pull request. Accept it?',
      c: `Commit 8900831b19 (Thu 14:36) adds a step to SchemaChanges.vb that deletes the mistyped setting so it is recreated, and moves releases/1119 to ${sch[1119]}; 1120 and 1121 read ${sch[1120]} until Joe's merge-up, which is first on his list. Card ${W(1276)} has no Coding Version; David's Test 22948 and your release-note task were raised after the commit. So it is in 11.19 before any test, outside the pull-request chain. Choices: accept it (as a one-line config fix) and let David's test confirm it, or ask for such fixes to go through a pull request in future.`
    },
    {
      q: 'Neil completed 22898\'s two pull requests at 12:42, and its test was closed by Neil at 12:56. Is that inside the multi-repo exception?',
      c: `${W(22898)} is an NCompass-only back-port of 22205's unit-test fixes (PR ${P(3785)} into 1118, PR ${P(3786)} into 1119). The 22 Oct exception covers multi-repo WaS, NCM and Anywhere cards, so the day review lists both as merged before testing, as the standing note asks. David's Test 22901 was closed by Neil, not David.`
    },
    {
      q: 'Clover now has a card, 22934, but no scope. Who fills it in before Monday?',
      c: `PBI ${W(22934)} was raised on Thursday from your Decision Queue answer: New, Priority 4, Joe assigned, you as owner, no Coding Version, acceptance criteria or estimate. Joe works on it on Mon 26 and Tue 27 above all other work. The page puts a short "before Monday" item at the foot of Joe's Friday list; if you would rather write the scope yourself, it comes off his list.`
    },
    {
      q: 'Three Decision Queue cards wait on you.',
      c: 'HR Analytics part-day leave (how a leave that starts after the normal start time counts, adjustment 7 on 22452); Agreement Wizard test 51 (is rental commission applicable to the sites Ian tests for, 18296); and whether a refused silent HP agreement from the data-migration import, which leaves an orphan journal correction, needs a bug raising (18296, existing in 11.19). Ian is off next week, so the two 18296 answers help most today.'
    },
    {
      q: 'Allens cards carry no runway version. Should the gather pick them up, or should they stay placed by hand?',
      c: 'The open Allens cards carry "n/a", a Sync Tool build name or a feature-branch name, so the queues cannot see them, and Ian\'s and Daniel\'s Allens work is placed by hand (22526\'s review, Daniel\'s pages and query).'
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
      c: `Of ${phPrs.length} Next-release pull requests, ${phOn1119} target 1119, ${phTo1118} target 1118 and ${phLater} target 1120 or 1121. Each Merge task chooses the release and re-targets the pull request then, so they can stay as they are; 21580's Merge task chose 11.18 on Thursday.`
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. David\'s test is Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted.'
    }
  ],
  footer: `Plan for Friday 23 Oct 2026, rebuilt on Thursday evening at about ${BUILT} for the D&G call-out (first built at 18:17 by the 6pm weekday job). Read from Azure DevOps and the repository at 19:03–19:08 (git fetched at 19:07): ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.16–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};



fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
