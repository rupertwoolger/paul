// Tuesday 27 Oct 2026 - the 6pm weekday rebuild, run late (Mon 26 Oct ~20:05, deferred from 18:02 by a usage pause).
// Board read 20:04-20:10 (UK time is GMT from 25 Oct), git fetched ~20:12.
// Skeleton crew: Neil and Ian off all week (back Mon 2 Nov); Joe on Clover (22934) Tue, his second and last Clover day,
// then off Fri 30 Oct; Rupert in Tue, off Wed 28 - Thu 29.
// Monday 26 Oct's day review was done first, once per plan (Friday's build until 11:29, the late-morning refresh from 11:29).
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
const BUILT = process.argv[2] || '20:20';   // Monday evening rebuild for Tuesday, board read 20:04-20:10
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
  if (s.from === '1118' && s.to === '1119') return 'It carries Monday\'s 11.18 deliveries: 22271 (PR 3812, setting 2316) and the Stellisons branch and depot settings for 23117 (PR 3817, settings 2318 and 2319). The 14780 merge into 1119 should follow it. ';
  if (s.from === '1119' && s.to === '1120') return 'It carries the splash-screen fix 23205 (PR 3827) and two repo-notes commits; the only conflict is the WebUI knowledge file, not code. ';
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
// Tuesday 27 Oct 2026 - the 6pm weekday rebuild, run late on Mon 26 Oct (~20:05). Data read 20:04-20:10 (git ~20:12).
// Skeleton crew: Neil and Ian off all week (back Mon 2 Nov); David and Joe 09:00-17:30; Joe on Clover (22934) for the
// second and last day (decision 88), off Fri 30 Oct; Rupert in, then off Wed 28 - Thu 29.
// Monday (day-events, UK time): the Stellisons call-out was delivered - 23118 (review 10:09, test 12:33, PR 3818 13:06)
// and 23117 (review 10:05, test 14:41, PR 3817 16:09), both into 1118 by Joe. Also delivered: 22271 (PR 3812 16:08),
// the 11.16 backport 23142 (PR 3819 11:42), 1232 and 19108 (Ian's ready merges, completed by Rupert, PRs 3730/3731
// 14:11), 23205 (Joe's own review, test and merge at 17:00, PR 3827 into 1119) and 22014 (Sync Tool PR 3705 by Rupert
// 13:03, its Merge task closed on 22 Oct - merged outside the chain). Joe: 14 reviews, 5 merges and twelve forward
// merges (three rounds 11:21-15:01). David: tests of 20725, 23142, both Stellisons, 22271, 22978 and 14780 (17:03);
// the HR Analytics deploy 22943 and test 22492 did not happen for the second day. Rupert closed 64 release-note tasks.
// New for Joe: staff analytics PR 3828 (one review for 22853/22855/22857), 22959 rounds 4-5 done (review 23035 ready),
// 23189 (PR 3829, tooling), 14780's Merge 23227 (ready 17:03). Clover's card 22934 is still the shell from 22 Oct.
// Steering applied: 88 (Clover Mon-Tue, card 22934 - last day), 89 (Neil/Ian off w/c 26 Oct, Joe off Fri 30), 72
// (schedule exceptions), Rupert off Wed-Thu (dated, to 30 Oct), timelineRelease 11.18 (standing), 80/81/86 standing,
// EWS + 21820 carried call-outs. Lapsed: the Stellisons call-out (Monday morning only - both delivered).
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const N = {
  titleDate: '',
  planDate: '2026-10-27',
  mastDate: `Tue 27 Oct · skeleton crew, Joe on Clover`,
  thesisLead: `<strong>Joe is the only reviewer and merger in this week and gives today to Clover, so after it he does the merge-ups, the 14780 merge and one review of the staff analytics pull request; David works the ready tests, starting with the HR Analytics deploy that has waited two days.</strong> Rupert is off Wednesday and Thursday, so his decisions are best answered today.`,
  thesis: `Monday delivered eight cards. The two Stellisons fixes called out for the morning went all the way: ${W(23118)} was reviewed by 10:09, passed by David at 12:33 and merged into releases/1118 at 13:06, and ${W(23117)} followed (merged 16:09). ${W(22271)} (expire products after their last cost price) and the 11.16 backport ${W(23142)} were merged too, Rupert completed Ian's two ready merges (${W(1232)} and ${W(19108)}) and the Sync Tool fix for ${W(22014)}, and Joe reviewed, tested and merged the splash-screen fix ${W(23205)} himself at 17:00. Joe also closed fourteen reviews and ran the forward merges three times; tonight 1118 → 1119 is seven commits behind with no conflicts and 1119 → 1120 four, with one conflict in a WebUI knowledge file. David passed seven tests, ending with ${W(14780)} at 17:03, so its Merge task is ready for Joe. The HR Analytics deploy for Sam Woolger (${W(22452)}) and its test did not happen for the second day running. New on Joe's list: the staff analytics pull request ${P(3828)}, one review for three cards (${W(22853)}, ${W(22855)}, ${W(22857)}); Paul's last two rounds on the route map ${W(22959)}, so its review 23035 is ready; and the WebUI test tooling ${W(23189)} (${P(3829)}). The Projects WebUI build (${W(23168)}) is in its final parity review, and its single pull request follows. Tuesday is Joe's second and last Clover day, and the Clover card ${W(22934)} is still the shell raised on 22 Oct. Neil and Ian are off until Mon 2 Nov (Ian works Wednesday to Friday, so Wed 4 Nov), Rupert is off Wed 28 and Thu 29 Oct, and Joe is off Fri 30 Oct.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `${TLJ && !TLJ.empty ? `<b>${tlRel} release timeline (top of the page):</b> realistic ${tlDay('realistic')}, best case ${tlDay('best')}. ` : ''}Order of 14 Oct, unchanged: a numbered release first, oldest first (11.16 stays live until 22865 is done); then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}). On Monday 23118, 23117 and 22271 went into 11.18, 23142 into 11.16, and 1232, 19108 and 23205 into 11.19. Neil holds ${neilAll.length} reviews and Ian ${ianRev.length}; both are off until Mon 2 Nov.`,
  notes: {
    David: 'The HR Analytics deploy for Sam first, then EWS, then the two reviewed 11.18 fixes, 11.19 to 11.20 and Next release.',
    Joe: 'Clover first again today. Then the two merge-ups, the 14780 merge, and one review of the staff analytics pull request.',
    Rupert: 'You are off Wed 28 and Thu 29 Oct: answer today what you can; notes, merges and spec reviews otherwise wait until Fri 30.',
    Jordan: '11.16 first, then 11.18, then the Sync Tool test for 11.19, then Next release.',
    Daniel: '11.16 first, including the query, then 11.18, then Next release and the Allens pages.',
    Duncan: '11.16 pages first, then 11.18, then the Next-release tests and pages.',
    Chris: '11.16 tests and pages first, then one 11.18 page.',
    Christopher: 'One 11.16 test, then move one passed card on.',
    Sam: 'The live test Joe\'s merge waits on comes first, then 11.18 pages, then Next release.',
    Ben: 'The Reliant field check first, as Joe\'s merge waits on it. Then the coverage window test, then pages.',
    Pinder: 'The 11.16 Projects tests first, then the Next-release tests and checks.',
    Charlie: 'One 11.16 test, then one 11.18 page.'
  },
  tiles: [
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · the deploy for Sam, then EWS (called out), then 11.18`, bind: true },
    { who: 'Joe', label: 'Joe', n: `Clover`, what: `Clover (22934) all day Tuesday, above all other work · then ${trainLive.length} merge-ups, the 14780 merge and ${joeRev.length} review tasks (PR 3828 counts three) · off Fri 30 Oct` },
    { who: 'Rupert', label: 'Held', n: `${neilAll.length + ianRev.length}`, what: `reviews held until Mon 2 Nov: Neil ${neilAll.length} (about ${hours(neilMins)} h), Ian ${ianRev.length} (about ${hours(ianRevMins)} h${ianUnest ? ', ' + ianUnest + ' unestimated' : ''})` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied (26 Oct, standing)</b>: the release timeline at the top shows ${tlRel} until Rupert confirms it is released; it never moves on by itself. Capacity and estimate defaults are in the steering file.`,
    '<b>Applied (26 Oct, until Fri 30 Oct)</b>: Rupert is off Wed 28 and Thu 29 Oct. His release notes, decisions, Merge tasks and spec reviews wait until Fri 30 Oct.',
    `<b>Applied (22 Oct, Mon 26 – Tue 27 Oct)</b>: Joe works on Clover, ${W(22934)}, above all other work. Tuesday is the last day; it is item 1 on his list and his merge-ups, merge and reviews follow it.`,
    `<b>Applied (22 Oct, 26 Oct – 2 Nov)</b>: Neil and Ian are off all week and Joe is off Fri 30 Oct. Neither has a list; nothing on David's or Joe's list waits on them as if they were in, and their reviews and merges show as waiting until Mon 2 Nov.`,
    `<b>Lapsed</b>: the Stellisons call-out (26 Oct, Monday morning only). ${W(23118)} and ${W(23117)} were reviewed, tested and merged into releases/1118 on Monday; only their documentation is left.`,
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (standing until 22865 is done, 21 Oct)</b>: 11.16 stays in the live release list until ${W(22865)} is merged or closed (its query is still with Daniel), so its ${v16.length} open cards rank first; 11.17 has no open cards. The support testers' lists cover the two oldest releases or every release older than the schema branch, whichever is more (11.16, 11.17 and 11.18).`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged in the decisions.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). David\'s Test task is still To Do.',
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release. 21820\'s Merge task is To Do behind Ben\'s field check.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1118]} on 1118 and ${sch[1119]} on 1119, 1120 and 1121. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day (12–23 Oct).`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: Clover, EWS and the Reliant field check',
      sub: 'Skeleton crew: David, Joe and Rupert are in, and Joe is on Clover. Nothing here waits on Neil or Ian.',
      subList: [
        `${W(22934)} Clover integration: Joe's focus today, the second and last day, above all other work.`,
        `${W(22452)} HR Analytics: David's deploy for Sam takes minutes and has waited two days (see decisions).`,
        `${W(21405)} EWS → Graph: David's called-out test, ready since 16 Oct.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`
      ],
      items: [
        {
          id: 'p0-joe-clover-t27', who: 'Joe', when: 'first, all day', mins: 'Clover',
          what: `<strong>Rupert called it out, Monday and today:</strong> ${W(22934)} Clover integration, above all other work.`,
          why: 'The card is still the shell from 22 Oct (New, no scope, acceptance criteria or release). Write what you did and what is left on it today, so the work is recorded before your Friday off. The merge-ups, the merge and the review below follow when Clover allows.',
          needs: ['!22934']
        },
        {
          id: 'p0-david-22943-deploy-t26', who: 'David', when: 'first, a few minutes', mins: 'deploy',
          what: `Deploy ${W(22452)} HR Analytics, with ${W(22935)} Record Absence for all staff, for Sam Woolger's retest (task 22943).`,
          why: `Not a call-out, but it takes minutes and Sam's retest has waited since Thursday. PR ${P(3720)} merges cleanly into releases/1119 again. What to deploy is on the task.`,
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
          id: 'p1-joe-merges-t27', who: 'Joe', when: 'after the merge-ups', whenCls: 'soft', mins: 'merge',
          what: 'Your ready merges: the test has passed.',
          why: 'Complete each pull request into its release after the 1118 to 1119 merge-up, and close the Merge task. A merge is minutes unless it conflicts.',
          rowNotes: { 14780: 'David passed it at 17:03 on Monday; SchemaChange, so confirm the migration step is on 1119' },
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
      sub: 'Two fixes Joe reviewed on Monday are ready for David. One merge waits on a live test.',
      subList: [
        `${W(20066)} object reference error: Paul's PR ${P(3815)}, reviewed by Joe on Monday; David tests.`,
        `${W(21183)} Amazon suspend listings: Joe reviewed Paul's fix round on Monday; David tests, and the merge is Neil's.`,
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
          id: 'p2-david-1118-t27', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests.',
          why: 'On a pass, move the card\'s Merge task to Ready to Start for its developer.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 20066: 'Joe reviewed it on Monday (PR 3815)', 21183: 'Joe reviewed the fix round on Monday; its merge is Neil\'s, back Mon 2 Nov' },
          needs: ['20066|Test|David', '21183|Test|David', '!21183|Code Review']
        },
        {
          id: 'p2-rupert-rn-t27', who: 'Rupert', when: 'then', mins: '',
          what: 'Release notes: the cards whose only open task is the release note.',
          why: 'Both are drafted, so accept and close them.',
          rowNotes: { 23142: 'delivered on Monday (PR 3819, 11.16)', 22978: 'Joe fixed, reviewed and compiled it on Monday; David passed it' },
          queueFrom: ['rn', null],
          needs: ['23142|Update release notes|Rupert', '22978|Update release notes|Rupert']
        },
        {
          id: 'p2-jordan-1118-t26', who: 'Jordan', when: 'then', mins: '',
          what: 'Then 11.18: three tests in the order shown.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 20289: 'Ian does its merge, back Wed 4 Nov', 15446: 'no pull request: check what to test on first', 21265: 'Ian does its merge, back Wed 4 Nov' },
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
        `${W(14780)} update prompt: David passed it on Monday; Joe merges it into 1119.`,
        `${W(23198)} Sync Tool build warnings and certificate trust: Joe reviewed it on Monday; Jordan tests.`,
        `${W(20725)} BAW supplier returns: David passed it on Monday; Ben's documentation is left.`,
        `${W(19970)} BAW salespeople and PINs: the fix-round review is Neil's, so David's test waits until Mon 2 Nov.`
      ],
      items: [
        {
          id: 'p3-joe-1119-t26', who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: '',
          what: 'Your 11.19 to 11.21 reviews, if any arrive.',
          why: 'Move the Test task to Ready to Start when a review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20', '11.21'] }]
        },
        {
          id: 'p3-jordan-23198-t27', who: 'Jordan', when: 'then', mins: 'test',
          what: `Test: ${W(23198)} Sync Tool, clear the build warnings and stop trusting every HTTPS certificate (11.19, task 23200).`,
          why: 'Joe reviewed it on Monday. On a pass, move its Merge task to Ready to Start for Joe.',
          needs: ['23198|Test|Jordan', '23198|Merge|Joe']
        },
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on 20 Oct; only the task is left open. Minutes, before your two days off.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-david-rel-t27', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }],
          rowNotes: { 14453: 'its code has been on releases/1118 since 8 Oct (see decisions)', 22729: 'already in 1120 since 21 Oct', 22730: 'already in 1120 since 21 Oct; test with 22729' },
          needs: ['17544|Test|David', '1261|Test|David']
        },
        {
          id: 'p3-rupert-1276-rn-t26', who: 'Rupert', when: 'then', mins: 'note',
          what: `Release note for ${W(1276)}, Service Job 217076: typo in config (task 22947). David passed its test on Friday 23 Oct.`,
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
        `${W(22853)}, ${W(22855)} and ${W(22857)} staff analytics: one pull request, ${P(3828)}; Joe reviews it once and closes all three tasks.`,
        `${W(22959)} route map: Paul finished rounds 4 and 5 on Monday, so Joe's review 23035 is ready.`,
        `${W(23189)} WebUI automated tests: tooling only (${P(3829)}); Joe reviews, Rupert's spec review is open.`,
        `${W(23168)} Projects in the WebUI: Paul's final parity review is running; its one pull request follows.`,
        `${W(22452)} HR Analytics: David tests after the deploy; Rupert's merge follows the pass.`,
        `${W(22915)} Magento two-factor email check: Paul's fix waits on Ian's review, back Mon 2 Nov.`
      ],
      items: [
        {
          id: 'nr-joe-reviews-t27', who: 'Joe', when: 'after Clover', whenCls: 'soft', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Move each Test task to Ready to Start when the review passes; do not merge.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          rowNotes: { 4165: 'its merge waits on PR 3798 (22534) completing first', 19738: 'Paul\'s draft PR 3800', 22853: 'PR 3828 covers 22853, 22855 and 22857: review it once, close all three tasks', 22855: 'the same PR 3828', 22857: 'the same PR 3828', 22959: 'rounds 4 and 5 are in; Paul asks whether drag should be blocked (see decisions)', 23189: 'tooling only, no product code (PR 3829)' },
          needs: ['4165|Code Review|Joe', '19738|Code Review|Joe', '22959|Code Review|Joe', '22853|Code Review|Joe', '22855|Code Review|Joe', '22857|Code Review|Joe', '23189|Code Review|Joe']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger).`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-david-tests-t27', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405],
          rowNotes: { 21708: 'BAW, Priority 1; its draft PR 3647 conflicts, so check which build carries it', 22471: 'already merged into 1119', 22452: 'deploy for Sam first (see the top of your list); two days waiting', 22935: 'test it on the same build as 22452', 22534: '4165\'s merge waits on its PR 3798', 1291: 'your own task on it (Text Contains error) is still open', 17427: 'Ian reviewed it on 22 Oct', 23177: 'Joe reviewed it on Monday (PR 3824)' },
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
          what: `${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version) and Docs Review 22495.`,
          why: 'You are off Wed 28 and Thu 29 Oct, so whatever is not done today waits until Fri 30 Oct. Confirm the migration step is on the branch you merge into. The Docs Review is already Ready to Start.',
          waitsOn: WAITS('David', 'the deploy for Sam, then his test 22492'),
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
          why: 'Paul built it on Monday; Joe reviews the code. The three defects it found are in the decisions.',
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
    {
      q: 'Staff analytics: fifteen definition questions on 22853 wait on you, and you are off Wednesday and Thursday. Answer them today?',
      c: `Paul posted them on ${W(22853)} at 16:46 on Monday, before PR ${P(3828)} (one pull request for ${W(22853)}, ${W(22855)} and ${W(22857)}). None blocks Joe's review; they are definitions David needs for his tests, such as how a refund is signed, whether timer-only minutes count, and who may edit a branch target. Answered today, they are in place before the review finishes; otherwise they wait until Fri 30 Oct.`
    },
    {
      q: 'The new WebUI tests found three 11.19 defects. Raise a bug card for each?',
      c: `PR ${P(3829)} (${W(23189)}, tooling only) runs Anywhere and NCompass routes against a resettable test database. Three expected failures mark real defects on 11.19: the HR overtime pages and Add Task on the NCompass route, and About on the Anywhere route. Nothing is raised from here; raising them puts three small fixes on Joe's review list next week.`
    },
    {
      q: 'NCompass Today says "Agreement Debit Cycle has not run since 07/04/1897". Fix it as a bug?',
      c: 'Found in Monday\'s automated test runs (session report; not yet on a card). The check looks only for a run today, so with no run on record it formats the unset date as 1897. It is a display bug in the check, not a failed debit cycle. A bug card would put a small fix on Joe\'s review list.'
    },
    {
      q: 'Add a Debug-only switch so the test runner stops repointing the per-user ODBC data source?',
      c: `PR ${P(3829)} notes that NCompass re-registers the per-user data source NCompass_100_Data when it starts, so after a desktop test run it points at the test database until the developer's own NCompass starts again. A small Debug-only switch would stop that. Proposed separately; nothing is changed from here.`
    },
    {
      q: 'Move the HR Analytics exports (22452) onto the shared exporter used by PR 3828?',
      c: `PR ${P(3828)} builds the three staff analytics pages on one shared core, Excel export included, copying the HR Analytics pattern. ${W(22452)} (PR ${P(3720)}) still has its own export code. Moving it now means another review round on 22452 before David's test; leaving it means two export paths until a later card.`
    },
    {
      q: 'Projects WebUI: should deleting a task also remove its Outlook event and To Do link?',
      c: `Raised by the ${W(23168)} build (session report; not on the card). The parity review is running and its single pull request follows tonight or tomorrow, so the answer decides whether that pull request carries the clean-up or leaves the linked items behind.`
    },
    {
      q: 'Joe: should dragging a pin onto an engineer missing a skill be blocked on the route map (22959)?',
      c: `Paul finished rounds 4 and 5 on ${W(22959)} (PR ${P(3803)}) on Monday. An engineer missing a skill is listed under "Not available", but dragging the pin onto their route still asks to confirm, following Joe's 22 Oct rule. Joe's answer can go into his review 23035, which is ready.`
    },
    ...(tlChips('notStarted').length ? [{
      q: `${tlRel} cannot finish while ${tlChips('notStarted').length} cards nobody has started stay in it. Move them to the next release?`,
      c: `Not started, no pull request: ${andJoin(tlChips('notStarted'))}${tlChips('queries').length ? `; in Queries: ${andJoin(tlChips('queries'))}` : ''}. They are not on the release timeline, so its dates assume they leave ${tlRel}; keeping them pushes the release past those dates. Suggestion only; nothing is changed from here.`
    }] : []),
    ...((heldBy('Neil Cumpstey', /^Code Review/).length + heldBy('Ian Woodcock', /^Code Review/).length + heldBy('Neil Cumpstey', /^M[ae]rge after testing/i).length + heldBy('Ian Woodcock', /^M[ae]rge after testing/i).length) ? [{
      q: `Neil's and Ian's ${tlRel} reviews and merges wait until they are back. Move them to Joe for Wed 28?`,
      c: `Neil's reviews: ${andJoin(heldBy('Neil Cumpstey', /^Code Review/)) || 'none'}; merges: ${andJoin(heldBy('Neil Cumpstey', /^M[ae]rge after testing/i)) || 'none'}. Ian's reviews: ${andJoin(heldBy('Ian Woodcock', /^Code Review/)) || 'none'}; merges: ${andJoin(heldBy('Ian Woodcock', /^M[ae]rge after testing/i)) || 'none'}. Neil is back Mon 2 Nov and Ian, who works Wednesday to Friday, Wed 4 Nov. Joe took Neil's ${W(21183)} review on Monday, so David can test it now, but its merge is still Neil's. The release timeline's best case moves the rest to Joe.`
    }] : []),
    ...(tlChips('finished').length ? [{
      q: `${tlChips('finished').length} cards in ${tlRel} have their code merged in every repository and no open tasks. Close them?`,
      c: `${andJoin(tlChips('finished'))}: each has a completed pull request, none still open in any repository (Sync Tool, WaS and NCM included), and nothing open, but the card is not Done. Closing them, or adding the missing release-notes task, takes minutes.`
    }] : []),
    {
      q: 'HR Analytics: the deploy for Sam and David\'s test have now slipped two days. Call them out for Tuesday?',
      c: `${W(22452)}: the deploy (task 22943) and Test 22492 were expected on Friday and Monday and did not happen; David tested seven other cards on Monday, including both called-out Stellisons fixes. PR ${P(3720)} now merges cleanly into releases/1119. The page keeps the deploy first on David's list (minutes, and Sam's retest waits on it) and the 720-minute test in its standing-order place among the Next-release tests. Calling it out would put the test straight after the deploy, ahead of EWS and 11.18. Your Merge 22493, Docs Review 22495 and release note follow the pass; with you off Wednesday and Thursday they wait until Friday.`
    },
    {
      q: 'Joe reviewed, tested and merged 23205 himself. Accept a developer\'s own test for a one-line fix?',
      c: `${W(23205)} (splash screen showing "&lt;Version&gt;", 11.19): its Code Review, Test and Merge tasks were all Joe's and all closed at 17:00 on Monday, with PR ${P(3827)} completed into releases/1119 at the same time. The chain was followed on the board, but no tester saw it. It is a cosmetic fix; the alternative is to ask David to look at it on the next 1119 build.`
    },
    {
      q: '22014\'s Sync Tool pull request was completed four days after its Merge task closed. Anything to change?',
      c: `${W(22014)} (marketing consent): its Merge task was closed on 22 Oct with Sync Tool PR ${ST(3705)} still active, and Rupert completed the pull request on Monday at 13:03, so the day review lists it as merged outside the chain. The card is now Done. Nothing is left to do on it; it is listed so the chain stays honest.`
    },
    {
      q: 'The 11.18 documentation pages are the longest tail. Ask for a documentation push this week?',
      c: `${docsN} documentation tasks are open on ${tlRel} cards: ${docsList}. The release timeline shows when they finish at about an hour a day. Alternatively, decide that pages can follow the release rather than block it.`
    },
    {
      q: 'Three 11.18 cards look stuck. Confirm or move them?',
      c: `${W(15446)} (Sync Tool data not syncing): Jordan's 5 h test has waited since the spring. ${W(21265)}: its pull request targets the feature/20839 branch, not a release. ${W(19860)} (Shopify OAuth): its code is merged into feature/1118-Updated-Webview2, which still has to reach releases/1118 at Joe's Merge task. The live tests also sit outside the team: Sam's on ${W(15210)} and Duncan's on ${W(18568)} and ${W(18620)}.`
    },
    {
      q: `Ian's review queue is stalled for the week: ${ianRev.length} reviews, with Ian off until Wed 4 Nov. Reassign some, or let them wait?`,
      c: `Ian holds ${ianRev.length} Code Reviews (about ${hours(ianRevMins)} h estimated${ianUnest ? ', ' + ianUnest + ' unestimated' : ''}): eight of Paul's small pull requests from 23 Oct (${W(21474)} 10m, ${W(21711)} 15m, ${W(22997)} 20m, ${W(20989)}, ${W(21671)} and ${W(21637)} 30m each, ${W(22996)} 45m, ${W(19999)} 60m), ${W(20065)} (11.18, 45m), ${W(22915)} (the Magento two-factor fix; Jordan's test waits) and the 18296 Agreement Wizard single-branch review (240m). Rupert completed his two ready merges (1232 and 19108) on Monday. Options, not decided here: (a) move some to Joe for Wed 28 – Thu 29, after Clover (he is off Fri 30 and already holds ${joeRev.length} review tasks and the merge-ups); (b) take the short ones yourself today; or (c) let them all wait. The page holds them all as waiting until he is back.`
    },
    {
      q: `Neil is off all week too, with ${neilAll.length} reviews (${neilConf} in conflict) and two of Paul's queries. Hold them all until Mon 2 Nov?`,
      c: `Neil holds ${neilAll.length} reviews (about ${hours(neilMins)} h estimated), among them the new 11.18 Zebra TC27 hotfix ${W(22909)} (WaS and NCM), the BAW fix round on ${W(19970)} (David's test waits), BAW ${W(19304)}, ${W(22110)} WAS tray picking (in progress since 20 Oct; David P's tests wait) and the Anywhere link and task-detail reviews. Joe took his ${W(21183)} review on Monday. Paul's Queries tasks 23033 (${W(20879)}) and 23084 (${W(20878)}) are with him too, so those cards cannot start. The page holds them as "waiting until Mon 2 Nov" (the safer default); moving 22909 and the BAW review to Joe on Wed 28 – Thu 29 is the alternative.`
    },
    {
      q: 'Clover is above all other work for Joe today. Do the two merge-ups first, or keep them after Clover?',
      c: `${train.filter(s => s.n).map(s => `releases/${s.from} → ${s.to}: ${s.n} commit${s.n === 1 ? '' : 's'}, ${confText(s.files.length)}${s.files.length ? ' (' + s.files.join(', ') + ')' : ''}`).join('; ')}. The 1118 → 1119 step carries Monday's 11.18 deliveries and their settings 2316, 2318 and 2319; the 1119 → 1120 conflict is in the WebUI knowledge file only. Joe's ready merge of ${W(14780)} goes into 1119, so the 1118 → 1119 step should land before it. The page keeps Clover first, as decided, and puts the merge-ups and then the merge straight after it.`
    },
    {
      q: 'Clover still has no scope after Joe\'s first day on it. Who writes it?',
      c: `PBI ${W(22934)} has not changed since 22 Oct: New, Priority 4, Joe assigned, you as owner, no Coding Version, acceptance criteria, estimate or tasks. Monday's board shows fourteen reviews and five merges from Joe and nothing recorded against Clover. The page asks Joe to write the scope and what is left on the card today; with him off Friday and you off Wednesday and Thursday, today is the last chance this week to agree it together.`
    },
    {
      q: '4165 (channel status cache) can only merge after PR 3798 (22534). Move 22534\'s test up?',
      c: `Paul's PR ${P(3814)} for ${W(4165)} builds on PR ${P(3798)} for ${W(22534)} (web service: products outside a web site's root department), which must merge first. 22534's test is on David's list in its standing-order place, near the end of the Next-release tests, and Joe has not reviewed 4165 yet. Nothing is reordered here; moving 22534's test up would let 4165 follow it sooner.`
    },
    {
      q: 'Allens cards carry no runway version. Should the gather pick them up, or should they stay placed by hand?',
      c: 'The open Allens cards carry "n/a", a Sync Tool build name or a feature-branch name, so the queues cannot see them, and Daniel\'s Allens work is placed by hand (his pages and query). Ian\'s 22526 review waits for his return.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (IIS concurrency, 11.20) is in Queries with a Code Review task that has no reviewer and no pull request, while Sam\'s test waits on it.'
    },
    {
      q: 'Is 21582\'s Part 2, the export to Stream, still needed?',
      c: 'Joe removed 21582 on Fri 2 Oct and moved its import to 21820. Part 2 (the carrier column, a default service level, the Services header, van registrations) went with the card and has no other home. 19744\'s Stream export (Next release) no longer conflicts and Duncan is testing it.'
    },
    ...(notStarted.length ? [{
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the order, every one ranks above all Next-release work, and the release cannot close while they stay.`
    }] : []),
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
  footer: `Plan for Tuesday 27 Oct 2026, built by the 6pm weekday job, which ran late at about ${BUILT} on Monday. Read from Azure DevOps at 20:04–20:10: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.16–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
