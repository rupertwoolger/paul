// Thursday 22 Oct 2026 - the 6pm weekday rebuild (run Wed 21 Oct ~18:05); board read 18:06-18:20. Built from the 21 Oct midday script (v55). See the block comment above const N.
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

const PACE = 415;   // David: estimated minutes of tests closed per working day, 8 - 21 Oct (actuals.ps1: 4,150 over ten days)
const BUILT = process.argv[2] || '18:30';   // Wednesday evening, read 18:06-18:20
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
  if (s.from === '1118' && s.to === '1119') return `Two docs-only commits from Wednesday afternoon (the knowledge-file notes, 15:40 and 15:44). 1119 must hold them before HR Analytics or anything else is completed into 1119. `;
  if (s.from === '1119' && s.to === '1120') return `Two docs-only commits from Wednesday evening (repo notes, 17:22 and 17:43), after your 15:11 merge-up. The schema version already reads ${sch[1119]} on 1119, 1120 and 1121. `;
  if (s.from === '1120' && s.to === '1121') return ''; 
  return '';
};
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  return {
    id: `p0-joe-train-${s.from}-${s.to}-t22`, who: 'Joe', when: live ? 'first' : 'when convenient', whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: live ? `Every release branch must contain the one before it before a pull request is completed into a later release. ${trainWhy(s)}Keep every schema step and setting number as the older branch has it.`
      : `No open card carries ${dv} (its cards moved to 11.18 on 20 Oct), so nothing waits on this. The commits are the 11.16.01 build's version change and its release notes: check the version change should travel before merging forward.`
  };
};
const trainLive = behind.filter(s => (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);
const ewsBehind = +git(['rev-list', '--count', 'origin/feature/21405-exchange-email-graph..origin/releases/1119']);

// Monday: all four dedicated people are in
const people = [
  { key: 'Joe', label: 'Joe' }, { key: 'Neil', label: 'Neil' }, { key: 'Ian', label: 'Ian' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }
];

const rnCards = (D.rnOnly || []).map(r => r.card);
const ianMergeCards = (D.merges.Ian || []).map(x => x.card);
const nextMergeCards = (D.merges.Ian || []).filter(x => x.ver === PH).map(x => x.card);


// ---------------------------------------------------------------------------------------------------------
// Thursday 22 Oct 2026 - the 6pm weekday rebuild, run Wed 21 Oct ~18:05. Data read 18:06-18:20 (git fetched 18:11).
// All four dedicated people are in: Ian 07:00-15:30, Neil 08:00-16:30 (his last day this week; off Mon 26 - Fri 30 Oct),
// David and Joe 09:00-17:30. Since the 12:16 midday plan (day-events, UK time): Joe reviewed 22848 (22826 order time,
// 13:11), 20848 (13:25), 22887 round 2 (22907, 14:40) and 18785 (14:47, after closing his coding task 19075 at 14:46),
// HR Analytics 22897 (14:57) and 20572's restored window (22912, 17:07); he completed PRs 3755 (22747), 3766 (22826),
// 3779 and 3787 (22887) through their Merge tasks after David P's and David's passes, and merged the train up at 14:07,
// 15:09 and 15:11. Duncan passed 21580 (Reliant, 13:23), so Neil's Merge task 22028 is Ready. Paul added flag help to
// 22452 (PR 3720, no longer in conflict), so Joe's short review 22913 now gates David's called-out Test 22492. Paul
// built the 22898 back-port (PRs 3785 into 1118 and 3786 into 1119: Neil reviews 22900, David tests 22901, Neil merges
// 22902). Ian's 18 Agreement Wizard failures were reworked; he re-tests on his page (21760) and answers decisions 6-8.
// 22886 was removed; task 22873 is Done (see decisions). Steering applied: decisions 79 (22452 first for David, Wed and
// Thu; now behind Joe's 22913), 80 (21183 above the Anywhere reviews, standing), 81 (11.16 live until 22865 is Done,
// with the two-oldest-or-older-than-schema-branch supportVersions rule, scratch config) and 77 (Neil's WAS booking,
// through today, his last day this week).
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const N = {
  titleDate: '',
  planDate: '2026-10-22',
  mastDate: `Thu 22 Oct · all four are in: Ian until 15:30, Neil until 16:30 (his last day this week; Neil and Ian are both off Mon 26 – Fri 30 Oct), David and Joe until 17:30`,
  thesisLead: `<strong>Joe's short review of the HR Analytics flag help (task 22913) comes first: David's called-out test of 22452 waits on it, and Rupert's merge waits on David's pass.</strong> It is Neil's last day this week, so his WAS review comes first, then his 11.18 reviews and the Reliant merge David's and Duncan's work has made ready.`,
  thesis: `HR Analytics (22452) is due today: Paul added the flag help Rupert chose, so Joe's 22913 is a short front-end review, and PR 3720 now merges cleanly into releases/1119. Since the midday plan Joe cleared most of his list: four pull requests completed through their Merge tasks (22747, 22826, and 22887 twice), the train merged up three times, and reviews of 18785, 20848, 22887 and 20572's restored window. Six cards were delivered on Wednesday. Ian's 18 Agreement Wizard failures are reworked and wait for his re-test, and his three tested merges have been ready since Tuesday. Neil and Ian are both off next week, so anything only they can do should be finished or handed over today.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first (11.16 stays live until 22865 is done); then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. Above it: HR Analytics (22452) on David's and Rupert's lists today, and Neil's WAS review. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}). On Wednesday 22729 and 22730 went into 1120, 22747 and 22826 into 1119, 22887 into 1118 and 14913 into the Sync Tool's 11.17 branch.`,
  notes: {
    Neil: 'Your last day this week. The WAS review first, then the 11.18 reviews, the Reliant merge, then the Anywhere reviews.',
    Joe: 'Two quick merge-ups, then the short HR Analytics review David waits on. Then your one other review.',
    Ian: 'In until 15:30, then off all next week. Three tested merges, two reviews David waits on, then the Agreement Wizard re-test.',
    David: 'HR Analytics is first today, once Joe has reviewed the flag help. Until then EWS, then 11.18.',
    Rupert: 'HR Analytics\'s merge, docs review and release note go to the top once David\'s test passes. Until then, release notes.',
    Jordan: '11.16 first, then 11.18, then Next release.',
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
    { who: 'Neil', label: 'Neil', n: '1 + 2 + 1 + 5 + ' + Math.max(0, neilRev - 8), what: `22110 WAS review first (last day this week) · then the two 11.18 reviews, 21183 above Anywhere · the 21580 Reliant merge · the five Anywhere reviews · then ${Math.max(0, neilRev - 8)} more reviews (${neilConf} in conflict)`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · HR Analytics first once Joe has reviewed it, EWS meanwhile` },
    { who: 'Joe', label: 'Joe', n: `${trainLive.length} + ${joeRev.length}`, what: `${trainLive.length} merge-ups (docs only, no conflicts) · ${joeRev.length} reviews (HR Analytics flag help first) · no merge ready` },
    { who: 'Ian', label: 'Ian', n: `${ianMerges} + ${ianRev.length}`, what: `${ianMerges} ready merges (ready since Monday) · ${ianRev.length} reviews (19108 and 17427 gate David) · the 18296 re-test and decisions 6–8 · Paul's questions` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (21 Oct, through Thu 22 Oct)</b>: HR Analytics, ${W(22452)} (Priority 1, PR ${P(3720)}), is to be delivered today. David's Test 22492 comes first on his list, above EWS and every release lane; it now waits on Joe's short review 22913 of the flag help, which comes first on Joe's list after the two merge-ups. When the test passes, Rupert's Merge 22493 (choose the release), Docs Review 22495 and Release notes 22494 go to the top of his list. This call-out lapses after today.`,
    `<b>Applied (standing, 21 Oct)</b>: on Neil's list, ${W(21183)} (Amazon suspend listings, review 22876) comes above the Anywhere reviews. The new 11.18 back-port review ${W(22898)} sits with it, by the standing order, and Neil's ready Reliant merge ${W(21580)} follows them (flagged in the decisions).`,
    `<b>Applied (standing until 22865 is done, 21 Oct)</b>: 11.16 stays in the live release list until ${W(22865)} is merged or closed, so its ${v16.length} open cards rank first; 11.17 has no open cards. The support testers' lists cover the two oldest releases or every release older than the schema branch, whichever is more (11.16, 11.17 and 11.18).`,
    `<b>Applied (20 Oct, through today, Neil's last day this week)</b>: Neil's WAS review of ${W(22110)} (picking bins and trays) comes above all his other work. The other booked card, 20482, was closed on Wednesday. The booking lapses after today; Neil is off Mon 26 – Fri 30 Oct.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). Paul\'s Parts Only fix is in, but David\'s Test task is still To Do; he tests 16933 first among the rest when it is Ready.',
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release. 21820\'s Merge task is To Do behind Ben\'s field check.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1119]} on 1119, 1120 and 1121. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day (8–21 Oct).`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: HR Analytics, Neil\'s WAS review, his 11.18 reviews, the Anywhere reviews, EWS, the Reliant field check',
      sub: 'HR Analytics goes first for David and Rupert today. Neil\'s WAS review leads his last day this week.',
      subList: [
        `${W(22452)} HR Analytics: Joe reviews the flag help, then David tests, then Rupert merges.`,
        `${W(22110)} WAS picking bins and trays: Neil's review is in progress; two tests wait on it.`,
        `${W(21183)} and ${W(22898)}: Neil's 11.18 reviews, above the Anywhere reviews.`,
        `${W(21405)} EWS → Graph: David's called-out test, ready since 16 Oct.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check comes before Joe's merge.`
      ],
      items: [
        ...trainLive,
        {
          id: 'p0-joe-22452-review-t22', who: 'Joe', when: 'after the merge-ups', mins: '15m',
          what: `<strong>Called out:</strong> review the flag help Paul added to ${SCH} ${W(22452)}, HR Analytics (task 22913): a tooltip on every flag chip and "What the flags mean" from the Flags column. PR ${P(3720)} into releases/1119 merges cleanly.`,
          why: 'David\'s test is first on his list today and waits on this short, front-end-only review. You reviewed the rest of the card at 14:57 on Wednesday. Move the Test task to Ready to Start when it passes; do not merge.',
          needs: ['22452|Code Review|Joe', '22452|Test|David']
        },
        {
          id: 'p0-david-22452-t22', who: 'David', mins: '720m',
          what: `<strong>Called out, first today:</strong> ${SCH} ${W(22452)} HR Analytics, test 22492 (Priority 1), on a build of PR ${P(3720)}.`,
          why: 'Upgrade the test database first (SchemaChange). Paul fixed your three points on Wednesday and added the flag help; the steps are on the Test task. On a pass, move Rupert\'s Merge task to Ready to Start.',
          waitsOn: WAITS('Joe', 'his short review of the flag help (task 22913) comes first'),
          needs: ['22452|Test|David', '22452|Code Review|Joe']
        },
        {
          id: 'p0-rupert-22452-t22', who: 'Rupert', mins: 'merge + docs + note',
          what: `<strong>Called out, top of your list once the test passes:</strong> ${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version), Docs Review 22495, Release notes 22494.`,
          why: 'Confirm the migration step is on the branch you merge into before completing. The Docs Review and the release note are already Ready to Start, if you want them done first.',
          waitsOn: WAITS('David', 'his test 22492, which waits on Joe\'s review'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Update release notes|Rupert', '22452|Test|David']
        },
        {
          id: 'p0-neil-22110-t22', who: 'Neil', when: 'first', mins: '600m',
          what: `<strong>Booked this week, last day:</strong> finish your review of ${SCH} ${W(22110)}, WAS picking bins and trays. PR ${P(3691)} into releases/1119 (in progress).`,
          why: 'Above all your other work through today. David P\'s preliminary test and his full test wait on it. If it cannot finish today, note on the card where it stands before your week off. Move the Test task to Ready to Start when it passes; do not merge.',
          needs: ['22110|Code Review|Neil', '22110|Test|David Pinder', '22110|Preliminary|David Pinder']
        },
        {
          id: 'p0-neil-1118-t22', who: 'Neil', when: 'then, above the Anywhere reviews', mins: '',
          what: 'Your two 11.18 reviews, above the Anywhere reviews.',
          why: 'David tests both after you. Move each Test task to Ready to Start when it passes; do not merge.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.18'] }],
          rowNotes: { 21183: 'above the Anywhere reviews (standing); Paul\'s help-text fix, PR 3777', 22898: 'unit-test back-port from 22205: PR 3785 into 1118 and PR 3786 into 1119' },
          needs: ['21183|Code Review|Neil', '21183|Test|David', '22898|Code Review|Neil', '22898|Test|David']
        },
        {
          id: 'p0-neil-merges-t22', who: 'Neil', when: 'then', mins: 'merge + choose',
          what: 'Your ready merge: tested, waiting on you, placed before the Anywhere reviews because you are off next week.',
          why: 'Its card has no release yet, so the merge chooses one. Confirm the migration step is on that branch, then set the Coding Version.',
          queueFrom: ['merges', 'Neil'],
          rowNotes: { 21580: 'Duncan passed it on Wednesday at 13:23; PR 3657 still targets releases/1118, the old schema branch, so re-target it if you choose another release' },
          needs: ['21580|Merge|Neil', '!21580|Test']
        },
        {
          id: 'p0-neil-20104-t20', who: 'Neil', when: 'then', mins: '75m',
          what: `<strong>Anywhere reviews, 1 of 5:</strong> review ${W(20104)}, NCompass Anywhere Projects: the task detail page with full field editing. PR ${P(3336)} (draft) into releases/1120.`,
          why: `${W(22751)} opens this page from an Outlook calendar entry, so it cannot be checked without it. PR 3336 conflicts with releases/1120, so ask for the rebase as part of the review. Move the Test task to Ready to Start when it passes; do not merge.`,
          needs: ['20104|Code Review|Neil', '20104|Test|David', '20104|Merge|Neil']
        },
        {
          id: 'p0-neil-22748-t20', who: 'Neil', when: 'then', mins: '80m',
          what: `<strong>Anywhere reviews, 2 of 5:</strong> review ${W(22748)}, NCompass Anywhere links in overtime emails: the Off / Test / Live setting, opening a request by link, and the tenant check. PR ${P(3750)} (draft) into releases/1119.`,
          why: 'The base of its stack: 22751 is built on this branch, and the other link cards build on its setting (2313, reserved on 1119).',
          needs: ['22748|Code Review|Neil', '22748|Test|David', '22748|Merge|Neil']
        },
        {
          id: 'p0-neil-22749-t20', who: 'Neil', when: 'then', mins: '190m',
          what: `<strong>Anywhere reviews, 3 of 5:</strong> review ${W(22749)}, Holiday approvals and My Requests pages in NCompass Anywhere. PR ${P(3751)} (draft) into feature/22414.`,
          why: `Stacked on ${W(22414)}'s branch (PR ${P(3716)} into releases/1118), so its Merge task waits for PR 3716 to be merged first. The longest of the five reviews.`,
          needs: ['22749|Code Review|Neil', '22749|Merge|Neil', '22414|Test|David', '22414|Merge|Ian']
        },
        {
          id: 'p0-neil-22750-t20', who: 'Neil', when: 'then', mins: '30m',
          what: `<strong>Anywhere reviews, 4 of 5:</strong> review ${W(22750)}, NCompass Anywhere links in holiday emails, and who is notified. PR ${P(3753)} (draft) into feature/22749.`,
          why: 'Built on 22749 with 22748 merged in, so it comes after both. Its Merge task waits for PR 3751 to be merged.',
          needs: ['22750|Code Review|Neil', '22750|Merge|Neil', '22749|Code Review|Neil']
        },
        {
          id: 'p0-neil-22751-t20', who: 'Neil', when: 'then', mins: '20m',
          what: `<strong>Anywhere reviews, 5 of 5:</strong> review ${W(22751)}, Task calendar entries in Outlook link to the task in NCompass Anywhere. PR ${P(3752)} (draft) into feature/22748.`,
          why: 'Stacked on 22748, and its link opens the 20104 page, which must be live before the link is switched to Live. Its Merge task waits for PR 3750.',
          needs: ['22751|Code Review|Neil', '22751|Merge|Neil', '22748|Code Review|Neil', '20104|Code Review|Neil']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'while HR Analytics waits', mins: '480m',
          what: `<strong>Called out, next after HR Analytics:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build (into releases/1119, no conflicts). The card has no release number yet; it stays called out.`,
          why: `Upgrade the test database first (SchemaChange). The branch is ${ewsBehind} commits behind 1119, which does not stop a test. The Send As refusal from 7 Oct may still apply to the test mailbox (see decisions). On a pass, move its Merge task to Ready to Start for Joe.`,
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
        {
          id: 'p0-ben-21820-t21', who: 'Ben', when: 'first', mins: 'check',
          what: `${REL} ${W(21820)} Field Call Import: your check that every field the Stream import needs is present (task 22811).`,
          why: 'Called out since 5 Oct. David passed the test on Tuesday; Joe\'s Merge task went back to To Do behind your check. On a pass, move it to Ready to Start for Joe.',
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
      sub: 'Mostly documentation pages, plus a few old tests and one new query. Ten cards have no tasks.',
      subList: [
        `${W(22865)} Radio Music Store accounts export: Paul is parked on Daniel's answer.`,
        `${W(17360)} Projects, Outlook task title: its Code Review task has no reviewer, so David P's test waits.`
      ],
      items: [
        {
          id: 'p1-daniel-1116-t21', who: 'Daniel', when: 'first', mins: '',
          what: '11.16: the Reliant test, the new query, then two pages.',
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
      sub: 'One fix is ready for David and two wait on Neil\'s reviews. Ian\'s tested merges are ready. One merge waits on a live test.',
      subList: [
        `${W(22834)} NCompass Frozen: Joe reviewed it on Wednesday; David tests.`,
        `${W(21183)} Amazon suspend listings and ${W(22898)} the unit-test back-port: Neil reviews first, then David tests.`,
        `${W(15210)} Amazon Transparency: David passed it; Joe's merge waits on Sam's live test.`,
        `${W(20653)} Service Job AI Summary: Neil reviewed it this morning; Daniel re-tests.`
      ],
      items: [
        {
          id: 'p2-ian-merges-t22', who: 'Ian', when: 'first', mins: '',
          what: 'Your ready merges: tested, waiting on you since Tuesday.',
          why: 'Each test has passed. Complete each pull request, then mark its Merge task Done. You are off next week, so today is best.',
          queueFrom: ['merges', 'Ian'],
          rowNotes: { 22014: 'Chris passed the re-test; the fix is already on 1118', 19065: 'Chris passed it on Tuesday', 15660: 'David passed it on Tuesday' },
          needs: ['19065|Merge|Ian', '22014|Merge|Ian', '15660|Merge|Ian', '!22014|Test', '!19065|Test', '!15660|Test']
        },
        {
          id: 'p2-sam-15210-t21', who: 'Sam', when: 'first', mins: 'live test',
          what: `${SCH} ${W(15210)} Amazon Transparency (11.18): the live test (task 22810).`,
          why: 'David passed it yesterday. Joe\'s Merge task waits on your live test; on a pass, move it to Ready to Start.',
          needs: ['15210|Live Test|Sam', '15210|Merge|Joe']
        },
        {
          id: 'p2-david-1118-t21', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests, in the order shown.',
          why: 'On each pass of a card with a Merge task, move it to Ready to Start.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 22834: 'Joe reviewed it on Wednesday morning', 21183: 'waits on Neil\'s review of Paul\'s help-text fix' },
          needs: ['21183|Test|David', '!21183|Rupert to reactivate']
        },
        {
          id: 'p2-david-22898-wait-t22', who: 'David', mins: '',
          what: `${W(22898)} Back-port of the unit-test fixes from 22205 to 11.18 and 11.19: your test 22901 (PRs ${P(3785)} and ${P(3786)}).`,
          waitsOn: WAITS('Neil', 'his review 22900 comes first; your Test task is still To Do'),
          needs: ['22898|Test|David', '22898|Code Review|Neil']
        },
        {
          id: 'p2-rupert-rn-t22', who: 'Rupert', when: 'then', mins: '',
          what: 'Release notes: the cards whose only open task is the release note.',
          why: 'Four are drafted, so accept and close them; one needs writing. Three were delivered on Wednesday.',
          rowNotes: { 21988: 'needs writing' },
          queueFrom: ['rn', null],
          needs: ['21988|Update release notes|Rupert', '16228|Update release notes|Rupert', '22887|Update release notes|Rupert', '22747|Update release notes|Rupert', '22826|Update release notes|Rupert']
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
          what: 'Then 11.18: your test, the AI Summary re-test once reviewed, then the pages.',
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
        `${W(19108)} high-DPI buttons: Paul's fix is on PR 3730; Ian reviews, then David tests.`,
        `${W(22729)} and ${W(22730)} goods in: Neil completed both into 1120 on Wednesday before their tests (see decisions).`,
        `${W(20034)} sold label printing: the autoallocation question is answered; Neil's review is free to start.`
      ],
      items: [
        {
          id: 'p3-ian-1119-t21', who: 'Ian', when: 'then', mins: '15m',
          what: `Review ${W(19108)}, the Checklist Delete / Remove button hidden at high DPI (11.19). PR ${P(3730)} into releases/1119.`,
          why: 'David found the buttons cut off on 20 Oct and Paul fixed it. David\'s test waits on your review.',
          needs: ['19108|Code Review|Ian', '19108|Test|David', '19108|Merge|Ian']
        },
        {
          id: 'p3-rupert-21249-t21', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'You answered it through the Decision Queue and Paul fixed the gaps on Tuesday; only the task is left open.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-neil-1120-t21m', who: 'Neil', when: 'after the called-out cards', mins: '',
          what: 'Your 11.20 review, after the called-out cards.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['20034|Code Review|Neil']
        },
        {
          id: 'p3-david-rel-t21', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }],
          rowNotes: { 14453: 'its code has been on releases/1118 since 8 Oct (see decisions)', 22729: 'already in 1120 since 08:26 on Wednesday', 22730: 'already in 1120 since 08:06 on Wednesday; test with 22729' },
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David']
        },
        {
          id: 'p3-rupert-22138-t14', who: 'Rupert', when: 'then', mins: '',
          what: 'Your 11.20 review: version details in the generated release notes.',
          queueFrom: ['reviews', 'Rupert', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['22138|Code Review|Rupert']
        },
        {
          id: 'p1-duncan-21618-t21', who: 'Duncan', when: 'then', mins: 'doc',
          what: `Documentation: ${W(21618)} ${BAW}, the summary window on custom reports (11.19): moved to you from Harrison yesterday.`,
          needs: ['21618|Documentation|Duncan']
        },
        {
          id: 'p3-duncan-19740-t21', who: 'Duncan', when: 'then', mins: '',
          what: `Test: ${REL} ${W(19740)}, auto book field calls (11.19): moved to you from Harrison yesterday.`,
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
        `${W(18785)} PDF995 checks: Joe finished his coding and review on Wednesday (wording fix on PR 3679); David tests.`,
        `${W(21580)} Reliant Amazon carrier shipping: Duncan passed it; Neil's merge is on his called-out list.`,
        `${W(17427)} HR Holiday Entitlement AM / PM: Paul built it (PR 3778); Ian reviews, then David tests.`,
        `${W(16933)} Sales Analysis reports: the fix is in, David's test is still To Do; 16934's merge waits on it.`,
        `${W(22865)} accounts export notes: docs-only PR 3773 into 1118 waits while the card is parked on Daniel's answer.`
      ],
      items: [
        {
          id: 'nr-joe-reviews-t22', who: 'Joe', when: 'then', mins: '',
          what: 'Your other Next-release review.',
          why: 'It gates David P\'s test of the Support Maintenance batch completion.',
          queueFrom: ['reviews', 'Joe', { ver: PH }], exclude: [22452],
          rowNotes: { 21204: 'David P\'s test waits on it' },
          needs: ['21204|Code Review|Joe', '21204|Test|David Pinder']
        },
        {
          id: 'nr-joe-queries-wait-t21', who: 'Joe', mins: '',
          what: `Queries on ${W(7370)} (Xero pre-export validation) and ${W(22444)} (documenting the schema step ledger): both set to To Do yesterday.`,
          waitsOn: WAITS('Paul', '7370 continues after 14082 is complete, and 22444 after Paul\'s documentation task'),
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-neil-reviews-t21', who: 'Neil', when: 'then', mins: '',
          what: 'Your other Next-release reviews: BAW first, then the rest in the order shown.',
          why: 'Stacked pull requests are reviewed bottom-up, base first.',
          queueFrom: ['reviews', 'Neil', { ver: PH }], exclude: [20104, 22748, 22749, 22750, 22751, 22730, 22110, 21183, 22898],
          rowNotes: { 19304: 'Paul finished the fix round on Tuesday' },
          needs: ['19304|Code Review|Neil']
        },
        {
          id: 'nr-neil-other-t21', who: 'Neil', when: 'then', mins: '',
          what: `Your other Next-release work: the query on ${W(20622)} (Additional Reports phase 3a), and "Review functionality" on ${W(20866)}.`,
          needs: ['20622|Queries|Neil', '20866|Review functionality|Neil']
        },
        {
          id: 'nr-ian-17427-t21m', who: 'Ian', when: 'then', mins: '30m',
          what: `Review ${W(17427)}, HR Holiday Entitlement window: AM / PM taken and time owed (Next release). PR ${P(3778)} into releases/1119.`,
          why: 'Paul built it on Wednesday from your answers. David\'s test waits on it. Move the Test task to Ready to Start when it passes; do not merge.',
          needs: ['17427|Code Review|Ian', '17427|Test|David']
        },
        {
          id: 'nr-ian-18296-t22', who: 'Ian', when: 'then', mins: 're-test',
          what: `Agreement Wizard, ${W(18296)}: all 18 failures from your checklist test are reworked. Re-test them on your Agreement Wizard page (task 21760) and answer decisions 6–8 there, then your review of the single branch and the setting re-word.`,
          why: 'It has no release number and no customer tag, so it sits in tier 2. Decisions 6–8 are the three deliberate differences from the old screens; your answers decide whether the tests treat them as expected.',
          needs: ['18296|Code Review|Ian', '18296|Test|Ian', '18296|Agreement Wizard|Ian', '18296|Re-word|Ian']
        },
        {
          id: 'nr-ian-questions-t21', who: 'Ian', when: 'then', mins: 'answers',
          what: 'Paul\'s questions waiting on you: answer each as a comment on the card, then mark the Queries task Done.',
          why: 'Each answer lets Paul start coding the card.',
          points: [
            `${W(1255)} Batch Update allows blank entries`,
            `${W(1276)} Service Job 217076: typo in config`,
            `${W(1229)} Service Job 207266: Z Report discrepancies`,
            `${W(17643)} PRC supplier import product feed`,
            `${W(10008)} Hidden sync attribute optimisations`,
            `${W(14703)} Product variation dimensions and features`,
            `${W(16416)} Additional BigCommerce variations`
          ],
          needs: ['1255|Queries|Ian']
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
          id: 'nr-david-tests-t21', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405, 22452],
          rowNotes: { 21708: 'BAW, Priority 1; its pull request conflicts, so check which build carries it', 22471: 'already merged into 1119 (see decisions)', 1291: 'your own task on it (Text Contains error) is still open', 18785: 'Joe finished his coding and review on Wednesday (wording fix on PR 3679)', 20848: 'Joe reviewed it on Wednesday' },
          needs: ['21708|Test|David', '22471|Test|David', '1291|Test|David']
        },
        {
          id: 'nr-david-16933-wait-t21', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (first among your tests once Ready).`,
          waitsOn: WAITS('Ian', 'Paul\'s Parts Only fix is in, but your Test task is still To Do; 16934\'s merge waits on this test'),
          needs: ['16933|Test|David', '16934|Merge|Ian']
        },
        {
          id: 'nr-david-21368-q-t20c', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'answers',
          what: `The query on ${W(21368)}, Block Product Price Updates from Feeds (Next release): moved to you from Ian on Tuesday.`,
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
          rowNotes: { 20572: 'the coverage window is restored on PR 3712; Joe reviewed it on Wednesday at 17:07. SchemaChange: its steps 6460–6467 are on 1119' },
          needs: ['20570|Test|Ben', '20572|Test|Ben', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t22', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release: two Reliant and BAW tests (one in progress), then the pages and a guide.',
          why: 'Upgrade the test database first on SchemaChange cards. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          rowNotes: { 21057: 'moved to you from David on Tuesday', 21580: 'you passed its test on Wednesday; the page is next' },
          needs: ['19744|Test|Duncan', '21057|Test|Duncan', '!21580|Test']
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
          what: 'Next release: the preliminary tests, then a page. The Support Maintenance test waits on Joe\'s review.',
          why: 'Upgrade the test database first on SchemaChange cards. The WAS tray-picking tests wait on Neil\'s review.',
          queueFrom: ['others', 'David Pinder', { ver: PH }],
          rowNotes: { 22110: 'moved to you from Duncan on Tuesday', 21204: 'waits on Joe\'s review' },
          needs: ['!22747|Test', '21742|Preliminary Test|David Pinder', '22110|Documentation|David Pinder']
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
          id: 'p5-stack', who: 'Neil', mins: '−5 · with the reviews',
          what: 'The task-detail chain, bottom-up after your called-out reviews. Each merges through its Merge task once tested.',
          why: 'The base pull request conflicts.',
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
          id: 'p5-notes-t22', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−11 · 30m',
          what: 'Docs-only, version-bump, pipeline and tooling pull requests, for whoever merges docs. Each needs only a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3768)} <span class='c'>#${W(21204)}</span> Docs: the −3 Support Maintenance channel suppression note (into 1118; the 1119–1121 copies were abandoned, the merge-up carries it)`,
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
      q: 'HR Analytics (22452) is due today, and its call-out lapses tonight. If Joe\'s review or David\'s test runs late, does it carry into Friday?',
      c: `Joe reviewed the card at 14:57 on Wednesday; Paul then added the flag help you chose (tooltips and "What the flags mean"), so a short review, 22913, now gates David's Test 22492. PR ${P(3720)} merges cleanly into releases/1119. The page puts 22913 first on Joe's list after two docs-only merge-ups (minutes), and David's test first on his list once it is done, with EWS meanwhile. David's day starts at 09:00 with Joe's, so the test realistically starts mid-morning. The call-out (steering decision 79) expires after today: if the test or your merge is not finished, Friday's plan drops back to the standing order unless you extend it. Your Docs Review 22495 and Release notes 22494 are already Ready to Start.`
    },
    {
      q: 'Neil merged PRs 3748 and 3758 before testing, and says he does this for multi-repo WaS / NCM / Anywhere cards. Accept that as an exception?',
      c: `PR ${P(3748)} (22730) and PR ${P(3758)} (22729) went into releases/1120 on Wednesday at 08:06 and 08:26, with David's Tests 22754 and 22794 still open. On 22873 Neil explained (08:39) that for multi-repo WaS, NCM and Anywhere cards he merges before testing, because keeping the library branches in step costs more than the change. The Decision Queue answer says 22873 was moved back to Ready to Start for him with the two new PRs added, but the board shows task 22873 still Done (Paul's 17:42 change added a comment only), so nothing is on Neil's list for it. Choices: accept the multi-repo exception and record it in the steering, or restate test-then-merge for those cards too (and reopen 22873 if you want his answer on the new pair before his week off).`
    },
    {
      q: 'Neil\'s list now runs: WAS review, 21183 and 22898, the 21580 merge, then the Anywhere reviews. Is that the order you want on his last day this week?',
      c: `Your 21 Oct ruling put 21183 above the Anywhere reviews. The new 11.18 card ${W(22898)} (unit-test back-port, PRs 3785 and 3786, David's test waits on it) sits with 21183 by the standing order, since 11.18 ranks above Next release. ${W(21580)} (Reliant, SchemaChange) passed Duncan's test at 13:23 on Wednesday, so Neil's Merge task 22028 is Ready; it is placed before the Anywhere reviews so that it does not sit through his week off. The merge also chooses the release: PR 3657 still targets releases/1118, the old schema branch. If you want the Anywhere reviews straight after 21183, say so and both move down.`
    },
    {
      q: 'releases/1116 is 3 commits ahead of 1117 (the 11.16.01 build). Merge it forward?',
      c: 'The commits are the 11.16.01 version change in modGlobal and its release notes. 1117 has no open cards and 1117 → 1118 is level, so nothing waits on it. A test merge conflicts in modGlobal.vb (the build version), so it needs a hand decision either way. Listed for Joe as "when convenient".'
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
      c: (D.mergeTwins || []).length ? `${D.mergeTwins.join('; ')}. The retrospective pass did not recognise the older spelling and raised the generated task beside it. Nothing is written from here.` : 'No card carries two merge tasks now: 14913\'s pair closed when it was delivered on Wednesday.'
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
      c: `Of ${phPrs.length} Next-release pull requests, ${phOn1119} target 1119, ${phTo1118} target 1118 and ${phLater} target 1120 or 1121. Each Merge task chooses the release and re-targets the pull request then, so they can stay as they are; 21580's (PR 3657) is the first to reach that point.`
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. David\'s test is Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted.'
    }
  ],
  footer: `Plan for Thursday 22 Oct 2026, built on Wednesday evening at about ${BUILT} by the 6pm weekday job. Read from Azure DevOps and the repository at 18:06–18:20 (git fetched at 18:11): ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.16–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};


fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
