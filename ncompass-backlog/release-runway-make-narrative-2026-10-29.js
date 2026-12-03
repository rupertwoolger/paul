// Thursday 29 Oct 2026 - the Wednesday evening refresh, run at ~18:40 Wed 28 Oct (on time). Plans Thursday.
// Built from the 28 Oct script. Skeleton crew: David and Joe only. Neil and Ian off all week (Neil back Mon 2 Nov, Ian Wed 4 Nov),
// Rupert off Wed 28 - Thu 29, Joe off Fri 30 Oct. Clover (22934) on hold until Jasmine's task 23298 is Done (steering, 28 Oct).
// Day review: this morning's page (v72, live from 09:45) reviewed with --from 09:45 --now.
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

const PACE = 344;   // David: estimated minutes of tests closed per working day, 15 - 28 Oct (actuals.ps1: 3,440 over ten days)
const BUILT = process.argv[2] || '18:50';   // Wednesday evening refresh, board read ~18:40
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
  if (s.from === '1118' && s.to === '1119') return '';
  if (s.from === '1119' && s.to === '1120') return 'It carries Wednesday afternoon\'s 20069 (PR 3821, merged at 16:30) and knowledge notes. ';
  if (s.from === '1120' && s.to === '1121') return 'It carries Wednesday\'s 1119 merge (1ff7f50759), with schema step 6506 for 21471, so 11.21 reads an older schema version until it lands. ';
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t29`, who: 'Joe', when: 'then', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${trainWhy(s)}Keep every schema step and setting number as the older branch has it. `
      : `No open card carries ${dv}, so nothing waits on this.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const t1819 = tr('1119');
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);

// Thursday: Neil and Ian are off all week (holiday) and Rupert is off today; David and Joe are in. Clover is on hold (Jasmine's task).
const people = [
  { key: 'David', label: 'David' }, { key: 'Joe', label: 'Joe' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }, { key: 'Jasmine', label: 'Jasmine', small: true }
];


// ---------------------------------------------------------------------------------------------------------
// Thursday 29 Oct 2026 - built Wed 28 Oct ~18:45 by the evening job. Board read ~18:30-18:40, git fetched ~18:35.
// Skeleton crew: David and Joe 09:00-17:30. Neil and Ian off all week (Neil back Mon 2 Nov, Ian Wed 4 Nov); Rupert off
// Wed 28 - Thu 29; Joe off Fri 30 Oct.
// Wednesday (day-events, UK time): Joe merged 14453 (PR 3534 into 1120, 09:10), 19860 (PR 3847, 1118 WebView2, 09:51),
// 22534 (PR 3798 into 1119, 11:34, after David's test), 23239 (PR 3831, 13:09) and 20069 (PR 3821, 16:30, after test 23158);
// merged 1118 -> 1119 -> 1120 -> 1121 at 13:38-13:42; reviewed 20066, 22452, 23168 and four of Ian's short reviews
// (21474, 21637, 21671, 21711). David tested 22534, 23239, 20069, 20065, 21183, 22487, 18435, 20726. Cocoder closed six
// finished 11.18 cards and moved Ian's 11.18 merges (20289, 21265) to Joe (Decision Queue, 27 Oct).
// Paul: 21471 (PR 3848 into 1118, repair step 6506 on 1119, 94dff32153), 23313 (PR 3849), fix tasks on 23168, 23238, 20065,
// 22855, 20069, 4165; merged 1119 into 1120 (1ff7f50759, 15:21).
// Steering applied: Clover on hold until 23298 is Done (standing, 28 Oct); Rupert off to 29 Oct (dated, to 30 Oct); Rupert's
// Fri 30 Oct / Mon 2 Nov focus (dated, to 2 Nov: shown as coming, not applied today); Neil/Ian off w/c 26 Oct; Allens cards
// never re-versioned; the 22534 call-out LAPSED (tested and merged Wednesday).
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const N = {
  titleDate: '',
  planDate: '2026-10-29',
  mastDate: `Thu 29 Oct · David and Joe in; Rupert off`,
  thesisLead: `<strong>David's work comes first, starting with the HR Analytics deploy for Sam Woolger and the new 11.18 warranty fix; Joe's reviews keep them coming, with 4165 now free to follow 22534.</strong> Only David and Joe are in today, and Joe is off tomorrow.`,
  thesis: `On Wednesday Joe completed five deliveries (${W(14453)}, ${W(19860)}, ${W(22534)}, ${W(23239)} and ${W(20069)}) and merged the release train up to 11.21, and David passed eight tests. ${W(22534)} is in 11.19, so its call-out has lapsed and Paul's ${P(3814)} for ${W(4165)} can follow it. Joe's reviews of ${W(22452)} and ${W(23168)} are done, so David can deploy HR Analytics for Sam Woolger and test both. Rupert chose on Wednesday to stop asking "close NCompass?" once a sale refuses to close (${W(20066)}); Paul changes ${P(3815)} before David retests it. The EWS test (${W(21405)}) now waits on Sam's Send As permission (task 23294). Neil is off until Mon 2 Nov, Ian until Wed 4 Nov, Rupert today, and Joe tomorrow. Clover (${W(22934)}) stays on hold until Jasmine has the developer account and test terminal.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `${TLJ && !TLJ.empty ? `<b>${tlRel} release timeline (top of the page):</b> realistic ${tlDay('realistic')}, best case ${tlDay('best')}. ` : ''}Order of 27 Oct: a numbered release first, oldest first (11.17 has no open cards, so 11.18 leads); then Reliant, Smiths, BAW and Allens cards with no release yet and a pull request, in that order; then cards with a Service Job number; then the rest. Priority decides inside each group. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete, all held by people who are off. Neil holds ${neilAll.length} reviews and Ian ${ianRev.length}; both are off until next week.`,
  notes: {
    David: 'The HR Analytics deploy for Sam Woolger first, then the 11.18 warranty fix, 11.19 and Next release.',
    Joe: 'The merge-ups first, then your reviews in the order shown. You are off tomorrow.',
    Rupert: 'You are off today: nothing here needs you before Friday.',
    Jordan: '11.18 first, then Next release.',
    Daniel: 'Your Next-release Reliant test, then the pages, then the Allens pages.',
    Duncan: '11.18 tests and pages first, then the Next-release tests, query and pages.',
    Chris: 'One 11.18 page.',
    Christopher: 'Nothing is assigned to you on these releases today.',
    Sam: 'The Send As permission for the EWS test first, then the live test, then pages and Next release.',
    Ben: 'The Reliant field check first, as Joe\'s merge waits on it. Then your Next-release tests, then pages.',
    Pinder: 'The Next-release preliminary tests, then a page. One test waits on Joe\'s review.',
    Charlie: 'One 11.18 page.',
    Jasmine: 'The Clover developer account and test terminal: Clover work waits on it.'
  },
  tiles: [
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · 11.18 first, then the HR Analytics deploy`, bind: true },
    { who: 'Joe', label: 'Joe', n: `${joeRev.length}`, what: `review tasks (PR 3828 counts three) · the only reviewer this week · off Fri 30 Oct` },
    { who: 'Rupert', label: 'Held', n: `${neilAll.length + ianRev.length}`, what: `reviews held until next week: Neil ${neilAll.length} (about ${hours(neilMins)} h), Ian ${ianRev.length} (about ${hours(ianRevMins)} h${ianUnest ? ', ' + ianUnest + ' unestimated' : ''})` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Lapsed (28 Oct)</b>: the call-out on David's ${W(22534)} test. He passed it and Joe merged ${P(3798)} into releases/1119 on Wednesday, so ${W(4165)}'s pull request can now follow it.`,
    `<b>Applied (28 Oct, standing)</b>: Clover (${W(22934)}) is on hold until Jasmine has a Clover developer account and a test terminal (task 23298). It is off Joe's list; Jasmine's task is on hers.`,
    `<b>Coming (28 Oct, Fri 30 Oct and Mon 2 Nov)</b>: Rupert's focus on those two days is streamlining WebUpdate and automatic updates (${W(21700)}) and finishing Paul's sidekick for Joe. His other items wait. Not applied today; he is off.`,
    '<b>Applied (26 Oct, until Fri 30 Oct)</b>: Rupert is off Wed 28 and Thu 29 Oct. His release notes, decisions, Merge tasks and spec reviews wait until Fri 30 Oct.',
    `<b>Applied (22 Oct, 26 Oct – 2 Nov)</b>: Neil and Ian are off all week and Joe is off Fri 30 Oct. Neither has a list; nothing on David's or Joe's list waits on them as if they were in, and their reviews and merges show as waiting until they are back.`,
    `<b>Applied (27 Oct, standing)</b>: Allens cards are picked up whatever their Coding Version, and their Coding Version is never changed. Decision Queue answers of 27 Oct applied on Wednesday: six finished 11.18 cards closed, Ian's two 11.18 merges moved to Joe.`,
    `<b>Applied (26 Oct, standing)</b>: the release timeline at the top shows ${tlRel} until Rupert confirms it is released; it never moves on by itself. Capacity and estimate defaults are in the steering file.`,
    `<b>Applied: the priority order of 27 Oct</b>. First, cards with a release number, oldest release first (${RR.versions.join(' → ')}), so the release branches stay clear for release. Then Reliant, Smiths, BAW and Allens cards with a pull request and no release, in that order. Then cards with a Service Job number. Then the rest. Inside each group: Priority, then code already merged, then SchemaChange, then the shortest test or review.`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged in the decisions.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). David\'s Test task is still To Do.',
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release. 21820\'s Merge task is To Do behind Ben\'s field check.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1118]} on 1118, ${sch[1119]} on 1119, ${sch[1120]} on 1120 and ${sch[1121]} on 1121. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day.`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: the release train, EWS and the Reliant field check',
      sub: 'Skeleton crew: David and Joe are in. Nothing here waits on Neil, Ian or Rupert.',
      subList: [
        `${W(22452)} HR Analytics: Joe's review is done, so David deploys it for Sam Woolger to retest.`,
        `${W(21405)} EWS → Graph: David's called-out test waits on Sam's Send As permission.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`
      ],
      items: [
        {
          id: 'p0-david-22943-t29', who: 'David', when: 'first', mins: 'deploy',
          what: `${SCH} ${W(22452)} HR Analytics: deploy PR ${P(3720)} for Sam Woolger to retest (task 22943).`,
          why: 'Joe finished the export review on Wednesday, which was the last thing the deploy waited for. Sam has waited since last Thursday. Your own test 22492 follows in its Next-release place.',
          needs: ['22452|Deploy|David', '!22452|Code Review']
        },
        ...trainLive,
        {
          id: 'p0-sam-23294-t29', who: 'Sam', when: 'first', mins: 'admin',
          what: `${W(21405)} EWS → Graph: grant Send As on the test mailbox (task 23294).`,
          why: 'Microsoft Graph refused the 7 Oct test with "Send As denied". Once it is granted, comment on 21405 so David can rerun his called-out test.',
          needs: ['21405|Queries|Sam']
        },
        {
          id: 'p0-david-ews-wait-t29', who: 'David', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build (into releases/1119).`,
          waitsOn: WAITS('Sam', 'the Send As permission on the test mailbox (task 23294); the 7 Oct test was refused without it'),
          needs: ['21405|Test|David', '21405|Queries|Sam']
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
        },
        {
          id: 'p0-jasmine-23298-t29', who: 'Jasmine', when: 'first', mins: 'admin',
          what: `${W(22934)} Clover integration: obtain a Clover developer account and a test terminal (task 23298).`,
          why: 'Clover work is on hold until this is done; then it goes back on Joe\'s list.',
          needs: ['22934|Clover|Jasmine']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.18: the oldest live release, ${v18.length} open cards`,
      sub: 'Two fixes for David, one waiting on a change Rupert asked for. The rest is held merges, a live test and pages.',
      subList: [
        `${W(21471)} warranties invoiced from orders marked as submitted: Paul's PR ${P(3848)}; the repair step for existing warranties is on 11.19.`,
        `${W(20066)} closing NCompass with a sale open: Paul changes PR ${P(3815)} to Rupert's answer before David retests.`,
        `${W(21183)} Amazon suspend listings: David passed it on Wednesday; its merge is Neil's, back Mon 2 Nov.`,
        `${W(15210)} Amazon Transparency: Joe's merge waits on Sam's live test.`
      ],
      items: [
        ...((D.merges.Joe || []).length ? [{
          id: 'p1-joe-merges-t29', who: 'Joe', when: 'when a test passes', whenCls: 'soft', mins: 'merge',
          what: 'Your ready merges: the test has passed.',
          why: 'Complete each pull request into its release after the merge-ups, and close the Merge task. A merge is minutes unless it conflicts.',
          queueFrom: ['merges', 'Joe']
        }] : []),
        {
          id: 'p2-david-1118-t29', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests.',
          why: 'On a pass, move the card\'s Merge task to Ready to Start for Joe.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 21471: 'Paul\'s new fix (PR 3848); the repair for existing warranties is schema step 6506 on 11.19, not in this build' },
          waitRows: { 20066: WAITS('Paul', 'Rupert chose on Wednesday to stop asking "close NCompass?" once a sale refuses; Paul changes PR 3815 and the Test Script first') },
          needs: ['21471|Test|David', '20066|Test|David']
        },
        {
          id: 'p2-sam-15210-t21', who: 'Sam', when: 'then', mins: 'live test',
          what: `${SCH} ${W(15210)} Amazon Transparency (11.18): the live test (task 22810).`,
          why: 'David passed it on 20 Oct. Joe\'s Merge task waits on your live test; on a pass, move it to Ready to Start.',
          needs: ['15210|Live Test|Sam', '15210|Merge|Joe']
        },
        {
          id: 'p2-jordan-1118-t29', who: 'Jordan', when: 'first', mins: '',
          what: '11.18: three tests in the order shown.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 15446: 'no pull request: check what to test on first' },
          needs: ['20289|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan']
        },
        {
          id: 'p2-duncan-1118-t27b', who: 'Duncan', when: 'first', mins: '',
          what: `11.18: two tests in progress, then the pages.`,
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
          needs: ['15210|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.19: then this, ${v19.length} open cards`,
      sub: 'Three cards were delivered into 11.19 on Wednesday. One fix is ready to test; one merge waits for Ian.',
      subList: [
        `${W(23238)} HR overtime pages inside NCompass: Paul pushed two fixes to PR ${P(3833)} on Wednesday; David tests.`,
        `${W(20065)} customer warning for the delivery customer: David passed it on Wednesday; its merge is Ian's, back Wed 4 Nov (see decisions).`,
        `${W(22534)}, ${W(23239)} and ${W(20069)}: merged into 1119 on Wednesday; only release notes are left.`
      ],
      items: [
        {
          id: 'p3-joe-1119-t27b', who: 'Joe', when: 'then', whenCls: 'soft', mins: '',
          what: 'Your 11.19 to 11.21 reviews, if any arrive.',
          why: 'Move the Test task to Ready to Start when a review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20', '11.21'] }]
        },
        {
          id: 'p2-david-1119-t29', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19, in the order shown.',
          why: 'On a pass, move the Merge task to Ready to Start for Joe.',
          queueFrom: ['david', null, { ver: ['11.19'] }],
          rowNotes: { 23238: 'Paul pushed two fixes on Wednesday (tasks 23308 and 23309)' },
          needs: ['23238|Test|David']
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
      sub: 'One Dalzells fix was delivered into 11.20 on Wednesday. The rest waits on Neil or on the held branch.',
      subList: [
        `${W(14453)} Dalzells credit limit warning: Daniel passed it and Joe completed PR ${P(3534)} into 1120 on Wednesday.`,
        `${W(23259)} the five held cards' work sits on one branch and is merged back once all five pass.`,
        `${W(20034)} Sold Label Printing: Rupert's query is the only open item before Neil's review.`
      ],
      items: [
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on 20 Oct; only the task is left open. Minutes, when you are back.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-david-rel-t27b', who: 'David', when: 'then', mins: '',
          what: 'Then 11.20 and 11.21: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.20', '11.21'] }],
          needs: []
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
      sub: 'After every numbered release: Reliant, Smiths, BAW and Allens cards with a pull request, then Service Job cards, then the rest.',
      subList: [
        `${W(22452)} HR Analytics: Joe's review is done; David deploys it for Sam Woolger, then tests.`,
        `${W(23168)} Projects in the WebUI: Joe's review is done and Paul fixed two points (PR ${P(3830)}); David tests.`,
        `${W(4165)} channel status cache: ${W(22534)} is merged, so Joe's review of PR ${P(3814)} can now lead to a merge; it carries Joe's Amazon and eBay stop-gap.`,
        `${W(22853)}, ${W(22855)} and ${W(22857)} staff analytics: one pull request, ${P(3828)}; Rupert asked on Wednesday evening for the Search button on the Sales and Field overviews too.`,
        `${W(23313)} Queue Position in Service Job Enquiry: new, PR ${P(3849)}; David tests.`,
        `${W(23273)} DevOps stage sync for service jobs: Joe reviews.`,
        `${W(23189)} WebUI automated tests: its review is Neil's, back Mon 2 Nov.`
      ],
      items: [
        {
          id: 'nr-joe-reviews-t29', who: 'Joe', when: 'then', whenCls: 'soft', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Move each Test task to Ready to Start when the review passes; do not merge. You are off tomorrow.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          rowNotes: { 4165: '22534 merged on Wednesday, so this can follow it; Paul added your Amazon and eBay stop-gap (task 23324)', 19738: 'Paul\'s draft PR 3800', 22853: 'PR 3828 covers 22853, 22855 and 22857: review it once, close all three tasks. Rupert asked at 18:32 for the Search button here too, so check Paul\'s next push', 22855: 'the same PR 3828; your Search button request is done (task 23323)', 22857: 'the same PR 3828; the Search button is being added here too', 22959: 'Paul asks whether drag onto an engineer missing a skill should be blocked' },
          needs: ['4165|Code Review|Joe', '19738|Code Review|Joe', '22959|Code Review|Joe', '22853|Code Review|Joe', '22855|Code Review|Joe', '22857|Code Review|Joe']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger).`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-david-tests-t29', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405],
          rowNotes: { 21708: 'BAW, Priority 1; its draft PR 3647 conflicts, so check which build carries it', 22452: 'after your deploy for Sam Woolger (task 22943)', 22935: 'test it on the same build as 22452', 23168: 'Joe reviewed it on Wednesday; Paul fixed two points', 23313: 'new on Wednesday (PR 3849)' },
          needs: ['21708|Test|David', '22452|Test|David', '23168|Test|David', '23313|Test|David']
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
          id: 'nr-rupert-22452-t29', who: 'Rupert', mins: 'merge + docs + note',
          what: `${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version) and Docs Review 22495.`,
          why: 'Confirm the migration step is on the branch you merge into. The Docs Review is already Ready to Start. Your Fri/Mon focus would hold the merge until Tue 3 Nov (see decisions).',
          waitsOn: WAITS('David', 'the deploy for Sam Woolger (task 22943), then David\'s test 22492'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Test|David']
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
          why: 'Its code review is Neil\'s, back Mon 2 Nov. Two of the defects it found are now fixed cards.',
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
          id: 'nr-duncan-t29', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release: two Reliant and BAW tests (one in progress), a query, then the pages.',
          why: 'Upgrade the test database first on SchemaChange cards. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          needs: ['19744|Test|Duncan', '21057|Test|Duncan']
        },
        {
          id: 'nr-sam-t29', who: 'Sam', when: 'then', mins: '',
          what: 'Next release: a re-test, two spec reviews, then two queries.',
          why: 'On a pass of the re-test, move its Merge task to Ready to Start for Rupert.',
          queueFrom: ['others', 'Sam Newsome', { ver: PH }], exclude: [21405],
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
          id: 'nr-daniel-t29', who: 'Daniel', when: 'first', mins: '',
          what: `Next release: the ${REL} test, then the page.`,
          why: 'On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: PH }],
          rowNotes: { 14731: 'draft PR 3521 is in conflict' },
          needs: ['14731|Test|Daniel']
        },
        {
          id: 'nr-daniel-allens-t29', who: 'Daniel', when: 'last', mins: '',
          what: `${ALL}: the two Allens pages.`,
          why: 'Allens cards live on their own branch and keep their own version.',
          queueFrom: ['others', 'Daniel Hudson'], only: [19878, 22526],
          needs: ['19878|Documentation|Daniel', '22526|Documentation|Daniel']
        },
        {
          id: 'nr-pinder-t26', who: 'Pinder', when: 'first', mins: '',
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
          id: 'p5-notes-t27b', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−11 · 30m',
          what: 'Docs-only, version-bump, pipeline and tooling pull requests, for whoever merges docs. Each needs only a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3768)} <span class='c'>#${W(21204)}</span> Docs: the −3 Support Maintenance channel suppression note (into 1118; the merge-up carries it)`,
            `${P(3773)} <span class='c'>#${W(22865)}</span> Docs: accounts export NONE-nominal and zero-value note (into 1118)`,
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
      q: `20065 passed its test on Wednesday, and its Merge task is Ian's, who is back Wed 4 Nov. Move the merge to Joe for Thursday?`,
      c: `Merge 23028 on ${W(20065)} (customer warning for the delivery customer, 11.19, PR ${P(3801)}) is Ready to Start. Ian's two 11.18 merges went to Joe on Wednesday at your 27 Oct answer, but that answer covered 11.18 only. Joe is in today and off tomorrow, so moving it means a merge today; leaving it means it waits five working days. The page leaves it with Ian.`
    },
    {
      q: `22452's merge is yours, and your Fri 30 Oct and Mon 2 Nov focus holds your other items. Should HR Analytics wait until Tue 3 Nov?`,
      c: `Merge 22493 and Docs Review 22495 on ${W(22452)} are yours. David deploys for Sam Woolger today, then tests (720 estimated minutes), so the merge cannot come before Friday. Under the Fri/Mon focus decision it would wait until Tue 3 Nov. Alternatives: take the merge on Friday anyway, or hand it to Joe on Mon 2 Nov. The page keeps it with you, behind the focus.`
    }
  ],
  footer: `Plan for Thursday 29 Oct 2026, built on Wednesday evening at about ${BUILT}. Read from Azure DevOps at about 18:40: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order (27 Oct): a release number first, then Reliant, Smiths, BAW and Allens cards with a pull request and no release, then cards with a Service Job number, then the rest; Priority inside each. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
