// Monday 2 Nov 2026 - the Friday evening refresh, run at ~18:33 Fri 30 Oct. Plans Monday (the next working day).
// Built from the 30 Oct script. All four in: Ian works Mon 2 Nov as a one-off (Rupert, 30 Oct 19:09). Rupert in. Rupert's last focus day (WebUpdate 21700 + Barry).
// Day review: Friday's page (built Thu 18:44) reviewed in full, no --from.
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

const PACE = 397;   // David: the steering file's testerPace (actuals.ps1: 22-29 Oct averages ~400 estimated minutes a working day)
const BUILT = process.argv[2] || '18:45';   // Friday evening refresh, board read ~18:35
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
  return '';
};
const WAITS = (on, why) => ({ on, why });
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-m02`, who: 'Joe', when: 'after your 11.18 review', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. Keep every schema step and setting number as the older branch has it.`
      : `No open card carries ${dv}, so nothing waits on this.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const t1819 = tr('1119');
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);


// Monday 2 Nov: David, Joe, Neil and Ian in (Ian an extra day, normally Wed-Fri). Rupert in, on his WebUpdate + Barry focus.
const people = [
  { key: 'David', label: 'David' }, { key: 'Neil', label: 'Neil' }, { key: 'Joe', label: 'Joe' }, { key: 'Ian', label: 'Ian' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }
];
const neilMerges = D.merges.Neil || [], joeMerges = D.merges.Joe || [];
const anyStack = [20104, 20125, 20124, 20126, 20105, 22748, 22751, 22749, 22750];

// ---------------------------------------------------------------------------------------------------------
// Monday 2 Nov 2026 - built Fri 30 Oct ~18:45 by the evening job. Board read ~18:35, git fetched 18:37.
// Friday (day-events, UK time): David passed 5 Next-release tests (17461, 16004, 14802, 18990, 22003) and raised
// 23376 on 20066 (closed the same day); Paul fixed 22001's three points and 21167's three (back with Joe), round 6 of
// 20066 (review 23362 on Joe), built 23365 (PR 3853), merged 11.19's WebView2 update into 54 branches under test
// (18 conflicted); Rupert closed 19054, 20069, 22747, 22826 and completed PR 3852 (23350) into 1119 before its test.
// Steering applied: Neil and Ian's week off lapsed; Ian works Mon 2 Nov as a one-off (extra day, 30 Oct 19:09); Joe's Friday off lapsed;
// Rupert's Fri/Mon focus (WebUpdate 21700 + Barry, Paul's sidekick for Joe) applies today, its last day;
// Clover hold lapsed on 29 Oct (23298 closed), so Clover (22934, task 23342) is back on Joe's list;
// 21183 above the Anywhere reviews on Neil's list (standing); 16934's merge hold expired 31 Oct with the test still To Do (decision).
// ---------------------------------------------------------------------------------------------------------
const N = {
  titleDate: '',
  planDate: '2026-11-02',
  mastDate: `Mon 2 Nov · David, Neil, Joe, Ian and Rupert in`,
  thesisLead: `<strong>Neil is back with ${neilAll.length} reviews and ${neilMerges.length} ready merges, and Joe has ${joeRev.length} reviews and ${joeMerges.length} ready merges: most of David's next tests wait on those reviews.</strong> Joe's 11.18 review of 20066 comes first, so David can finish 11.18. Ian is in as a one-off: his ${ianMerges.length} ready merges, then his ${ianRev.length} reviews.`,
  thesis: `On Friday David passed five Next-release tests, so ${joeMerges.length} of Joe's merges and ${(D.merges.Ian || []).length} of Ian's are ready. Paul merged the 11.19 WebView2 update into 54 branches under test: <strong>testers need a fresh pull request build before testing any of them</strong> (18 of them needed conflicts resolved; every build passed). ${W(20066)}'s card-payment fix (round 6) is back with Joe for review 23362. Rupert completed ${W(23350)}'s WebUpdate pipeline into 1119 on Friday before its test, and its review and test have nobody assigned yet (see decisions). Ian is in today as a one-off (he normally works Wednesday to Friday): his ${ianMerges.length} ready merges come first, then his ${ianRev.length} reviews.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `${TLJ && !TLJ.empty ? `<b>${tlRel} release timeline (top of the page):</b> realistic ${tlDay('realistic')}, best case ${tlDay('best')}. ` : ''}Order of 27 Oct: a numbered release first, oldest first (11.17 has no open cards, so 11.18 leads); then Reliant, Smiths, BAW and Allens cards with no release yet and a pull request, in that order; then cards with a Service Job number; then the rest. Priority decides inside each group. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete. Neil holds ${neilAll.length} reviews (about ${hours(neilMins)} h estimated, ${neilConf} in conflict), Joe ${joeRev.length}, Ian ${ianRev.length} (in today as a one-off).`,
  notes: {
    David: 'Get a fresh PR build before each test (WebView2 merge). The HR Analytics deploy first, then your tests in release order.',
    Neil: 'Welcome back. Your 11.18 merge and review first, then the other ready merges, then the reviews.',
    Joe: 'Your 11.18 review first, then the merge-up and your ready merges, then the reviews and Clover.',
    Ian: 'In today as a one-off. Your ready merges first, then hand David his Sales Analysis re-test, then your reviews.',
    Rupert: 'WebUpdate and Barry, Paul\'s sidekick for Joe, are today\'s focus; the decisions next, then the rest.',
    Jordan: '11.18 first, then Next release.',
    Daniel: 'Your Reliant test, then the pages, then the Allens pages.',
    Duncan: '11.18 tests and pages first, then Next release.',
    Chris: 'One 11.18 page.',
    Christopher: 'Nothing is assigned to you on these releases today.',
    Sam: 'The Send As permission for the EWS test first, then the live test, then pages and Next release.',
    Ben: 'The Reliant field check first, as Joe\'s merge waits on it. Then your Next-release tests, then pages.',
    Pinder: 'The Next-release preliminary tests, then a page.',
    Charlie: 'One 11.18 page.'
  },
  tiles: [
    { who: 'Neil', label: 'Neil', n: `${neilMerges.length} + ${neilAll.length}`, what: `${neilMerges.length} ready merges · ${neilAll.length} reviews, about ${hours(neilMins)} h estimated, ${neilConf} in conflict · 21183 first (standing)`, bind: true },
    { who: 'Joe', label: 'Joe', n: `${joeRev.length} + ${joeMerges.length}`, what: `${joeRev.length} reviews (20066 first, 11.18) · ${trainLive.length} merge-up${trainLive.length === 1 ? '' : 's'} · ${joeMerges.length} ready merges · Clover is back on his list` },
    { who: 'Ian', label: 'Ian', n: `${ianMerges.length} + ${ianRev.length}`, what: `${ianMerges.length} ready merges (BAW 21333 first) · ${ianRev.length} reviews${ianUnest ? `, ${ianUnest} with no estimate` : ''} · 16934's merge held · in today as a one-off` },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · fresh PR builds needed after Friday's WebView2 merge` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied (28 Oct, Fri 30 Oct and Mon 2 Nov)</b>: Rupert's focus today is streamlining WebUpdate and automatic updates (${W(21700)}) and finishing Barry, Paul's sidekick for Joe. His other items wait, apart from the decisions. This lapses after today.`,
    `<b>Applied (30 Oct)</b>: Ian works Monday 2 Nov as a one-off (he normally works Wednesday to Friday).`,
    `<b>Lapsed (31 Oct)</b>: Neil and Ian's week off, and Joe's Friday off. Neil and Ian are both back today.`,
    `<b>Lapsed (29 Oct)</b>: the Clover hold. Jasmine closed task 23298 on Thursday, so ${W(22934)} is back on Joe's list (task 23342).`,
    `<b>Lapsed (30 Oct)</b>: Rupert taking HR Analytics' Merge 22493 on Friday. David's test 22492 has not passed, so the merge still waits on it.`,
    `<b>Flagged (expired 31 Oct)</b>: 16934's merge is held until 16933's test passes (they share PR 3308). The hold expired with David's test still To Do; it is kept for now and put to Rupert in the decisions.`,
    `<b>Applied (21 Oct, standing)</b>: on Neil's list, ${W(21183)} comes above the Anywhere reviews. Its review is done, so it is now his first merge.`,
    `<b>Applied (27 Oct, standing)</b>: Allens cards are picked up whatever their Coding Version, and their Coding Version is never changed.`,
    `<b>Applied (26 Oct, standing)</b>: the release timeline at the top shows ${tlRel} until Rupert confirms it is released; it never moves on by itself. Capacity and estimate defaults are in the steering file.`,
    `<b>Applied: the priority order of 27 Oct</b>. First, cards with a release number, oldest release first (${RR.versions.join(' → ')}), so the release branches stay clear for release. Then Reliant, Smiths, BAW and Allens cards with a pull request and no release, in that order. Then cards with a Service Job number. Then the rest. Inside each group: Priority, then code already merged, then SchemaChange, then the shortest test or review.`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged.`,
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1118]} on 1118, ${sch[1119]} on 1119, ${sch[1120]} on 1120 and ${sch[1121]} on 1121. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day.`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: the HR Analytics deploy, EWS and the Reliant field check',
      sub: 'Three items carried from last week. Fresh pull request builds first for any test.',
      subList: [
        `${W(22452)} HR Analytics: David's deploy for Sam Woolger, slipped since 23 Oct.`,
        `${W(21405)} EWS → Graph: David's called-out test waits on Sam's Send As permission.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`
      ],
      items: [
        {
          id: 'p0-david-22943-m02', who: 'David', when: 'first', mins: 'deploy',
          what: `${SCH} ${W(22452)} HR Analytics: deploy PR ${P(3720)} for Sam Woolger to retest (task 22943).`,
          why: 'Nothing is in its way, and it has slipped for over a week. If something stops it, raise a task for whoever can unblock it and link it here.',
          needs: ['22452|Deploy|David', '!22452|Code Review']
        },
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
          why: 'Called out since 5 Oct. David passed the test on 20 Oct; Joe\'s Merge task waits behind your check. On a pass, move it to Ready to Start for Joe.',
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
      sub: 'Joe\'s review lets David finish his 11.18 test. Neil\'s merge and review, then support tests and pages.',
      subList: [
        `${W(20066)} closing NCompass with a sale open: Paul's round 6 fixes the card-payment cancel; Joe reviews, then David retests.`,
        `${W(21183)} Amazon suspend listings: tested; Neil's merge is ready.`,
        `${W(22909)} Zebra TC27 decoder: Neil's review is the next step.`,
        `${W(15210)} Amazon Transparency: Joe's merge waits on Sam's live test.`
      ],
      items: [
        {
          id: 'p1-joe-20066-m02', who: 'Joe', when: 'first', mins: '5m',
          what: `Review ${W(20066)}'s round 6 (task 23362): a card-terminal line with a card transaction number counts as taken, so the sale cannot be cancelled. PR ${P(3815)} into releases/1118.`,
          why: 'The only 11.18 review open, and David\'s 11.18 retest waits on it. Move his Test task on when it passes; do not merge.',
          needs: ['20066|Code Review|Joe', '20066|Test|David']
        },
        {
          id: 'p1-neil-merges-m02', who: 'Neil', when: 'first', mins: 'merge',
          what: 'Your ready merges: each test has passed.',
          why: 'The 11.18 one first (standing). Complete each pull request into its release and close the Merge task.',
          queueFrom: ['merges', 'Neil'],
          rowNotes: { 21183: 'above the Anywhere reviews (standing); David passed it on 28 Oct', 21708: 'no release yet: choose it, re-target if not 1119, set the Coding Version' },
          needs: ['21183|Merge|Neil']
        },
        {
          id: 'p1-neil-1118-m02', who: 'Neil', when: 'then', mins: '',
          what: 'Your 11.18 review.',
          why: 'David tests it after you. Move the Test task to Ready to Start when it passes; do not merge.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.18'] }],
          rowNotes: { 22909: 'the WaS and NCM fix for the Android 14 scanners, built on 26 Oct; its Compile code task follows your review' },
          needs: ['22909|Code Review|Neil']
        },
        {
          id: 'p2-david-1118-m02', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests.',
          why: 'On a pass, move the card\'s Merge task to Ready to Start for Joe.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 20066: 'round 6: T7 now adds the Cancel button; you closed 23376 on Friday' },
          needs: ['20066|Test|David']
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
      sub: 'Two merged fixes for David to test, and the forward merge into 11.20.',
      subList: [
        `${W(23350)} and ${W(23351)} WebUpdate publishing and the release-note agent: Rupert's focus cards; their reviews and tests have no owner yet (see decisions).`
      ],
      items: [
        ...trainLive,
        ...(joeMerges.length ? [{
          id: 'p1-joe-merges-m02', who: 'Joe', when: 'then', whenCls: 'soft', mins: 'merge',
          what: 'Your ready merges: David passed each test on Friday.',
          why: 'Each merge chooses the release: re-target the pull request if not 1119, and set the Coding Version.',
          queueFrom: ['merges', 'Joe']
        }] : []),
        {
          id: 'p2-david-1119-m02', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19, in the order shown.',
          why: 'Both are already merged, so a pass closes the card.',
          queueFrom: ['david', null, { ver: ['11.19'] }],
          needs: ['1261|Test|David', '17544|Test|David']
        },
        {
          id: 'p3-rupert-1276-rn-t26', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: 'note',
          what: `Release note for ${W(1276)}, Service Job 217076: typo in config (task 22947). David passed its test on Friday 23 Oct.`,
          why: 'The fix went straight onto releases/1119 on 22 Oct with schema step 6476; the card has no release number, so it is placed here by hand.',
          needs: ['1276|Update release notes|Rupert', '!1276|Test']
        },
        {
          id: 'p4-rupert-guides', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: '8 reviews',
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
      sub: 'Neil\'s review and Rupert\'s query are the only open steps here.',
      subList: [
        `${W(23259)} the five held cards' work sits on one branch and is merged back once all five pass.`,
        `${W(20034)} Sold Label Printing: Rupert's query is the only open item besides Neil's review.`
      ],
      items: [
        {
          id: 'p3-neil-1120-m02', who: 'Neil', when: 'then', mins: '',
          what: 'Your 11.20 review.',
          why: 'David tests it after you. Move the Test task to Ready to Start when it passes; do not merge.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['20034|Code Review|Neil']
        },
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on 20 Oct; only the task is left open. Minutes.',
          needs: ['20034|Query|Rupert']
        },
        {
          id: 'p3-david-rel-t27b', who: 'David', when: 'then', mins: '',
          what: 'Then 11.20 and 11.21: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.20', '11.21'] }],
          needs: []
        },
        {
          id: 'p3-rupert-22138-t14', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: '',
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
        `${W(19744)} Reliant Stream export: Ben's test failed on Friday; the fix task 23375 is Joe's, still To Do.`,
        `${W(21167)} BAW supplier returns: Paul's fixes for David's three points are back with Joe (review 23373).`,
        `${W(22001)} BAW copy email address: Paul fixed David's three points; Joe reviews (23348).`,
        `${W(23365)} service job history in the web: Paul's new fix, PR ${P(3853)}; Joe reviews.`,
        `${W(22110)} WAS trays: Neil's review is in progress; David P's tests wait on it.`
      ],
      items: [
        {
          id: 'nr-neil-21057-m02', who: 'Neil', when: 'then', mins: 'fix',
          what: `Your fix for ${W(21057)} SLAM: printing already generated consignment labels failed testing (task 22950, in progress).`,
          why: 'Duncan\'s retest waits on it. When it is pushed, move his Test task on and say so on the card.',
          needs: ['21057|21057|Neil']
        },
        {
          id: 'nr-neil-22110-m02', who: 'Neil', when: 'then', mins: '600m',
          what: `Finish your review of ${SCH} ${W(22110)}, WAS picking bins and trays (task 22225, in progress). PR ${P(3691)} into releases/1119.`,
          why: 'David P\'s preliminary and full tests wait on it. Move the Test task to Ready to Start when it passes; do not merge.',
          needs: ['22110|Code Review|Neil', '22110|Test|David Pinder']
        },
        {
          id: 'nr-neil-reviews-m02', who: 'Neil', when: 'then', mins: '',
          what: 'Your other Next-release reviews, in the order shown.',
          why: 'Move each Test task to Ready to Start when the review passes; do not merge. The two stacked chains follow in their own item.',
          queueFrom: ['reviews', 'Neil', { ver: PH }], exclude: [22110, ...anyStack],
          rowNotes: { 23189: 'tooling only; Rupert\'s spec review 23190 is also open', 19304: 'Paul finished the fix round on 20 Oct' },
          needs: ['19304|Code Review|Neil', '23189|Code Review|Neil']
        },
        {
          id: 'nr-neil-stack-m02', who: 'Neil', when: 'then', mins: 'stacked',
          what: 'The two stacked Anywhere chains, bottom-up: each base before the pull requests built on it.',
          why: 'Several base pull requests conflict, so ask for the rebase as part of the review.',
          queueFrom: NONE,
          queueAppend: [
            `${W(20104)} task detail page, PR ${P(3336)}: the base of the task-detail chain <em>CONFLICTS</em>`,
            `${W(20125)} checklists, PR ${P(3341)}: on 20104`,
            `${W(20124)} DevOps and Service Job links, PR ${P(3342)}: on 20125`,
            `${W(20126)} dependencies, PR ${P(3343)}: on 20124`,
            `${W(20105)} task notes and URL resources, PR ${P(3344)}: on 20126`,
            `${W(22748)} links in overtime emails, PR ${P(3750)}: base of the links chain <em>CONFLICTS</em>`,
            `${W(22751)} calendar entries link to the task, PR ${P(3752)}: on 22748, needs 20104 live`,
            `${W(22749)} holiday approvals pages, PR ${P(3751)}: on 22414, whose test is still open`,
            `${W(22750)} links in holiday emails, PR ${P(3753)}: on 22749`
          ],
          needs: ['20104|Code Review|Neil', '20125|Code Review|Neil', '20124|Code Review|Neil', '20126|Code Review|Neil', '20105|Code Review|Neil', '22748|Code Review|Neil', '22751|Code Review|Neil', '22749|Code Review|Neil', '22750|Code Review|Neil']
        },
        {
          id: 'nr-neil-other-m02', who: 'Neil', when: 'when convenient', whenCls: 'soft', mins: '',
          what: `Your other Next-release work: the query on ${W(20622)} (Additional Reports phase 3a), and "Review functionality" on ${W(20866)}.`,
          needs: ['20622|Queries|Neil', '20866|Review functionality|Neil']
        },
        {
          id: 'nr-ian-merges-m02', who: 'Ian', when: 'first', mins: 'merge',
          what: 'Your ready merges: each test has passed.',
          why: 'Each merge chooses the release: re-target the pull request if not 1119, and set the Coding Version.',
          queueFrom: ['merges', 'Ian'],
          rowNotes: { 21333: 'BAW: first by the standing order', 14802: 'David passed it on Friday', 17461: 'David passed it on Friday' },
          needs: ['21333|Merge|Ian', '14802|Merge|Ian', '17461|Merge|Ian', '!21333|Test', '!14802|Test', '!17461|Test']
        },
        {
          id: 'nr-ian-16933-m02', who: 'Ian', when: 'then', mins: '5m',
          what: `${W(16933)} Sales Analysis reports returning no lines: check Paul's Parts Only fix and move David's Test task 19930 to Ready to Start.`,
          why: '16934\'s merge is held until this test passes (they share one pull request), so this unlocks both merges.',
          needs: ['16933|Test|David', '16933|Merge|Ian']
        },
        {
          id: 'nr-ian-reviews-m02', who: 'Ian', when: 'then', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Move each Test task to Ready to Start when the review passes; do not merge.',
          queueFrom: ['reviews', 'Ian', { ver: PH }],
          rowNotes: { 18296: 'Agreement Wizard: merge releases/1119 into its branch first (task 22970); the checklist test 21760, the decisions page 22809 and the setting re-word 21715 are yours too' },
          needs: ['22915|Code Review|Ian', '18296|Code Review|Ian', '19999|Code Review|Ian']
        },
        {
          id: 'nr-ian-16934-wait-m02', who: 'Ian', mins: '',
          what: `${W(16934)} Invoice shows when filtering against orders on Sales Analysis: your Merge task (held).`,
          waitsOn: WAITS('David', `16933's test first (they share PR ${P(3308)}); the hold is put to Rupert in the decisions`),
          needs: ['16934|Merge|Ian', '16933|Test|David']
        },
        {
          id: 'nr-joe-reviews-m02', who: 'Joe', when: 'then', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Move each Test task to Ready to Start when the review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          rowNotes: { 4165: 'Paul added your four extra reasons and the Amazon / eBay stop-gap', 21167: 'round 5: Paul\'s fixes for David\'s three points', 22001: 'Paul fixed David\'s three points on Friday', 23365: 'new: PR 3853', 22959: 'Paul asks whether dragging onto an engineer missing a skill should be blocked', 23336: 'Global marketplace settings could not be unset, PR 3850' },
          needs: ['4165|Code Review|Joe', '21167|Code Review|Joe', '22001|Code Review|Joe', '23365|Code Review|Joe']
        },
        {
          id: 'nr-joe-clover-m02', who: 'Joe', when: 'then', mins: 'spec',
          what: `${W(22934)} Clover integration: the spec review (task 23342).`,
          why: 'The hold lapsed on Thursday: Jasmine has the Clover developer account and test terminal. Write what is needed so the card can be scoped.',
          needs: ['22934|Coding|Joe']
        },
        {
          id: 'nr-joe-19744-wait-m02', who: 'Joe', mins: 'fix',
          what: `${REL} ${W(19744)} Stream Field Call CSV export: Ben's failed test (task 23375).`,
          waitsOn: WAITS('Ben', 'Ben raised the fix task To Do on Friday; it goes on your list when it is moved to Ready to Start'),
          needs: ['19744|Coding|Joe']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger).`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-david-tests-m02', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: Reliant and BAW cards with a pull request first.',
          why: 'Get a fresh PR build first. Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405],
          rowNotes: { 22452: 'after your deploy for Sam Woolger (task 22943)', 22935: 'test it on the same build as 22452', 22853: 'PR 3828 covers 22853, 22855 and 22857: one build for all three' },
          needs: ['22452|Test|David', '22853|Test|David']
        },
        {
          id: 'nr-david-16933-wait-t26', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (first among your tests once Ready).`,
          waitsOn: WAITS('Ian', 'Paul\'s Parts Only fix is in, but your Test task is still To Do until Ian hands it over; 16934\'s merge waits on this test'),
          needs: ['16933|Test|David', '16934|Merge|Ian']
        },
        {
          id: 'nr-david-21368-q-t20c', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'answers',
          what: `The query on ${W(21368)}, Block Product Price Updates from Feeds (Next release).`,
          why: 'Paul is asking before he codes it. Reply as a comment on the card, then assign the task back to Copilot Coding or mark it Done.',
          needs: ['21368|Queries|David']
        },
        {
          id: 'nr-rupert-focus-m02', who: 'Rupert', when: 'first', mins: 'focus',
          what: `Your focus today: WebUpdate and automatic updates (${W(21700)}; ${W(23350)} publishing from a pipeline, ${W(23351)} the release-note agent), and Barry, Paul's sidekick for Joe.`,
          why: 'Set for Fri 30 Oct and today. 23350 was completed into 1119 on Friday before its test; who reviews and tests both cards is in the decisions.',
          needs: ['23350|Test', '23351|Test|David']
        },
        {
          id: 'nr-rupert-22452-t30', who: 'Rupert', mins: 'merge + docs + note',
          what: `${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version) and Docs Review 22495.`,
          why: 'Confirm the migration step is on the branch you merge into.',
          waitsOn: WAITS('David', 'the deploy for Sam Woolger (task 22943), then David\'s test 22492'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Test|David']
        },
        {
          id: 'nr-rupert-t21', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert']
        },
        {
          id: 'nr-rupert-23190-t27', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: 'spec review',
          what: `Spec Review 23190: ${W(23189)} WebUI automated tests for the Anywhere and NCompass routes (tooling only, PR ${P(3829)}).`,
          why: 'Neil\'s code review of it is on his list today.',
          needs: ['23189|Spec Review|Rupert']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', when: 'after the focus', whenCls: 'soft', mins: 'coding',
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
          id: 'nr-duncan-m02', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release: the SLAM test once Neil\'s fix is in, the query, then the pages.',
          why: 'Upgrade the test database first on SchemaChange cards. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          waitRows: { 21057: { on: 'Neil', why: 'his fix for the failed test (task 22950) is in progress' } },
          needs: ['21057|Test|Duncan']
        },
        {
          id: 'nr-sam-t30', who: 'Sam', when: 'then', mins: '',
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
          rowNotes: { 14801: 'Ian does its merge after your pass' },
          needs: ['5898|Test|Jordan', '14801|Test|Jordan']
        },
        {
          id: 'nr-daniel-t29', who: 'Daniel', when: 'first', mins: '',
          what: `Next release: the ${REL} test, then the page.`,
          why: 'On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: PH }],
          rowNotes: { 14731: 'its pull request no longer conflicts; get a fresh build' },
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
          id: 'nr-pinder-m02', who: 'Pinder', when: 'first', mins: '',
          what: 'Next release: the preliminary tests, then a page. Two tests wait on reviews.',
          why: 'Upgrade the test database first on SchemaChange cards. The WAS tray-picking tests wait on Neil\'s review, which he resumes today.',
          queueFrom: ['others', 'David Pinder', { ver: PH }],
          rowNotes: { 22110: 'Neil\'s review is in progress', 21204: 'waits on Joe\'s review' },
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
          id: 'p5-notes-m02', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−11 · 30m',
          what: 'Docs-only, version-bump, pipeline and tooling pull requests, for whoever merges docs. Each needs only a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3768)} <span class='c'>#${W(21204)}</span> Docs: the −3 Support Maintenance channel suppression note (into 1119)`,
            `${P(3773)} <span class='c'>#${W(22865)}</span> Docs: accounts export NONE-nominal and zero-value note (into 1118)`,
            `${P(3781)} <span class='c'>#${W(22452)}</span> Docs: merging branches that each rebuilt the ncompass.api tarball (into 1119)`,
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
      q: `${W(23350)} (publishing releases to WebUpdate from a pipeline) was completed into 1119 on Friday before its test, and its review and test, and ${W(23351)}'s review, have nobody assigned. Who reviews and tests them?`,
      c: `PR 3852 was completed at 15:47 on Friday; five more 23350 commits went straight onto releases/1119 afterwards. Test 23354 and Code Reviews 23353 and 23357 are unassigned; 23351's test is David's. Both cards are internal tooling for your WebUpdate focus. Options: Joe reviews and David tests both; you keep both and close them yourself as internal tooling; or leave them until the focus is finished. The page leaves them with nobody.`
    },
    {
      q: `16934's merge is held until 16933's test passes. That hold expired on 31 Oct with the test still To Do. Keep holding it?`,
      c: `Both cards share PR 3308. David's Test 19930 on ${W(16933)} is To Do, and both Merge tasks (21919, 21920) are Ian's. Ian is in today as a one-off and can hand the test to David, so it could pass and release both merges this week. Keeping the hold costs nothing until the test is readied; dropping it lets 16934's merge go ahead on its own, which would carry 16933's untested change with it. The page keeps the hold.`
    },
    {
      q: `${W(19744)} Reliant Stream export failed Ben's test on Friday, and the fix task 23375 is Joe's in To Do. Put it on Joe's list today?`,
      c: `Ben raised task 23375 To Do at 14:07, so it is on nobody's list yet. As a Reliant card with a pull request it ranks first among Joe's Next-release reviews if readied. Ready it now and it goes after Joe's 11.18 review; leave it and it waits until someone moves it. Duncan's query on the card about the Stream export (23296) is still open.`
    }
  ],
  footer: `Plan for Monday 2 Nov 2026, built on Friday evening at about ${BUILT}. Read from Azure DevOps at about 18:35: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order (27 Oct): a release number first, then Reliant, Smiths, BAW and Allens cards with a pull request and no release, then cards with a Service Job number, then the rest; Priority inside each. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
