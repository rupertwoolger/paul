// Tuesday 20 Oct 2026 - MID-DAY REFRESH 2 (built ~11:15 from the board read 10:51-10:58): adds the hero of the day and Paul. See the block comment above const N.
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
const BUILT = process.argv[2] || '11:15';   // Tuesday mid-day, read 10:51-10:58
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
  if (s.from === '1119' && s.to === '1120') return `The commit is Paul's reservation of schema steps 6470–6471 for ${W(20034)} on 1119 at 10:14 today (lngDatabaseSchemaVersion reads ${sch[1119]} on 1119, ${sch[1120]} on 1120 and ${sch[1121]} on 1121). 1120 and 1121 must hold those steps before any card claims the next step number there. `;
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


// ---------------------------------------------------------------------------------------------------------
// Tuesday 20 Oct 2026 - MID-DAY REFRESH of the day in progress (data read 09:52-09:59, git fetched 10:01).
// Three changes from team feedback, 20 Oct:
//  * Neil (steering 2026-10-20, to Thu 22 Oct): 22110 and 20482 above ALL his other work, then the 19 Oct
//    called-out Anywhere reviews in their stated order. 22110's review is in progress and gates two tests, so it
//    leads; 20482 (New, no tasks, no Coding Version) is listed by hand with its card link.
//  * Ian: section intros are one short sentence with no card numbers (build.js refuses otherwise). Items an intro
//    would name go in lane.subList / item.points / item.rowNotes. Running orders number only what the person can
//    progress now; gated rows and items go under "Waiting on others", each naming who (waitRows / waitsOn).
//  * David: every card and PR number is a real <a href target=_blank> in the page source (build.js linkIds).
// This morning so far (day-events, UK time): Ian completed 16194 (PR 3509, 06:50) and 19880 (PR 3299, 06:59, into
// 1119), reviewed 17461 and the six Task Calendar cards (08:08-09:23), removed 7563's test/doc/merge tasks (08:40),
// closed 18994's query and card (09:19), and asked Cocoder to move 22526 to a different branch (09:02). Neil reviewed
// 22487 and completed PR 3744 into 1120 at 08:43 - before David's test (outside the chain). Joe merged 1119 -> 1120
// -> 1121 (09:18-09:19). David passed 21820 at 09:52 (its Merge task is Ready for Joe), sent 16933 back to Cocoder
// (08:44) and raised a task for Rupert to reactivate the Amazon account for 21183 (09:56).
// ---------------------------------------------------------------------------------------------------------
const WAITS = (on, why) => ({ on, why });
const N = {
  titleDate: '',
  planDate: '2026-10-20',
  mastDate: `Tue 20 Oct · mid-day refresh of the day in progress (board read at 10:55) · all four are in: Neil to 16:30, Ian to 15:30 (his extra day), David and Joe to 17:30`,
  thesisLead: `<strong>Mid-day refresh for the rest of Tuesday. Neil's two WAS cards come first all week: his 22110 review, then 20482.</strong> Each list now shows only what you can move now; anything waiting on someone else is folded away under it.`,
  thesis: `The 19 Oct called-out Anywhere reviews follow Neil's WAS cards, in stack order. This morning David passed Reliant 21820, so its Merge task is Joe's first item; Ian finished all eight of his reviews, which put seven more tests on David's list; and Joe brought 1120 and 1121 level with 1119. David's EWS test is still his called-out first item. Two things changed the chain: Neil completed 22487's pull request into 1120 at 08:43 before its test, and 16933 went back to Paul, so 16934's merge waits longer. Since 10:00, Paul closed the Parts Only fix on 16933 (David's Test task is still To Do), the 21368 query moved from Ian to David, and Joe's 14641 review went back to To Do behind a new task for Paul. Paul, the team's helper bot, now has his own name and list. Rupert's new task, reactivating the Amazon account, unblocks David's 21183 test.`,
  people,
  testerPace: PACE,       // the hero of the day sizes David's queue at his pace (build.js)
  // Paul's ready cards that wait on someone (build.js shows them under his "Waiting on others")
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `Order of 14 Oct, unchanged: a numbered release first, oldest first; then BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority; then everything else. Above it this week: Neil's two WAS cards (to Thu 22 Oct), then the 19 Oct called-out Anywhere reviews. The schema branch is releases/1119. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} days at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}). This morning 19880 went into 1119, 16194 into 1119 and 22487 into 1120.`,
  // running-order notes are section intros too: one short sentence, no card numbers (Ian, 20 Oct)
  notes: {
    Neil: 'This week your two WAS cards come first, above all other work; then the called-out Anywhere reviews, bottom-up.',
    Joe: 'The tested Reliant merge first: choose its release. Then your three reviews, your coding and your queries.',
    Ian: 'In until 15:30. Your reviews are all done; the queries and the Agreement Wizard checklist are what you can move now.',
    David: 'EWS first, as called out. Then 11.18, 11.19 and 11.20, merged code first, then Next release with the BAW cards first.',
    Rupert: 'First the Amazon account David needs, then the autoallocation query Neil needs. Then release notes and your fix.',
    Jordan: '11.17 first, then 11.18, then Next release.',
    Daniel: '11.17 first, then 11.18, then the Allens pages and query. One re-test waits on Rupert.',
    Duncan: '11.17 first, then 11.18, then the WAS preliminary test.',
    Chris: '11.17 first, then the 11.18 re-test that is Priority 1.',
    Christopher: 'One passed card needs its Merge task moved on, then one page.',
    Sam: '11.17 pages first, then 11.18, then a re-test and a spec review.',
    Ben: '11.17 first, then the 11.18 pages, then your Next-release tests.',
    Harrison: 'One documentation task.',
    Pinder: 'The query answers first: Neil and Cocoder wait on them. Then a preliminary test, a check and a page.'
  },
  tiles: [
    { who: 'Neil', label: 'Neil', n: '2 + 6 + ' + Math.max(0, neilRev - 7), what: `two WAS cards first all week (22110 review in progress, 20482 new) · then the six called-out Anywhere reviews · then ${Math.max(0, neilRev - 7)} more reviews (${neilConf} in conflict)`, bind: true },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `ready and unblocked · ${hours(relMins)} h of it release-numbered (about ${days(relMins)} days at his pace) · EWS first` },
    { who: 'Joe', label: 'Joe', n: `1 + ${joeRev.length}`, what: `one ready merge (21820, choose its release) · ${joeRev.length} reviews · 18785 and 22634 coding · two queries` },
    { who: 'Ian', label: 'Ian', n: '2', what: 'two items he can move now (queries, the 18296 checklist) · 16934 and 22526 wait on others · capacity to spare (see decisions)' },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete (${readyMerges.map(x => x.card).join(', ') || 'none'}) · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied: the priority order of 14 Oct</b>. Tier 0: cards with a release number, oldest release first (${RR.versions.join(' → ')}). Within a release, code already merged comes first, then SchemaChange, then Reliant / BAW / Smiths / Allens, then a Service Job number, then Priority. Tier 1: BAW, Reliant, Smiths and Allens cards with no release yet and an active pull request, by Priority alone. Tier 2: everything else.`,
    `<b>Applied (new, 20 Oct, to Thu 22 Oct)</b>: Neil is booked this week on ${W(20482)} (Zebra / WAS, scan multiple barcodes) and ${W(22110)} (WAS picking bins and trays: his review and any 22110 work), above all his other work. His 22110 review leads because it is already in progress and two tests wait on it; 20482 is New with no tasks, so it is listed by hand.`,
    `<b>Applied (day-specific, Tuesday 20 Oct)</b>: the six called-out Anywhere reviews (20104, 22748, 22749, 22750, 22751, then 22730) follow Neil's WAS cards, bottom-up; each Merge task waits for its base pull request. Ian's called-out 22414 review was already done on Thursday 15 Oct.`,
    '<b>Applied (standing until done)</b>: 16934\'s merge is held until 16933\'s test passes (they share PR 3308). 16933 went back to Cocoder at 08:44 (Parts Only filter), so both wait on that fix; David tests 16933 first when it returns.',
    '<b>New: hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead (2 more, or 25% more), and never someone off or Paul. Paul, the helper bot (Copilot Coding in DevOps), now has his own name and list.',
    '<b>New: actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now. Work gated on someone else (an open review, test or coding task, a NOT YET merge, an open query or a hold) is folded under "Waiting on others", naming who.',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; Joe's merge-ups at 09:18–09:19 levelled the train; since then Paul reserved schema steps 6470–6471 for 20034 on 1119 at 10:14, so 1119 → 1120 → 1121 is one commit behind again.`,
    `<b>Applied</b>: no day labels on David's list; it is sized at about ${PACE} estimated minutes a day.`,
    '<b>Settled this morning</b>: Ian completed 16194 and 19880 into 1119 and finished his eight reviews; David passed 21820; 7563\'s remaining tasks were removed by Ian; 18994 is Done.'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: Neil\'s WAS cards this week, then the Anywhere reviews; EWS',
      sub: 'Neil\'s two WAS cards come first all week. The called-out Anywhere reviews follow, in stack order.',
      subList: [
        `${W(22110)} WAS picking bins and trays: Neil's review is in progress; two tests wait on it.`,
        `${W(20482)} Zebra multi-barcode scan: new, no tasks yet; booked for Neil this week.`,
        `${W(21820)} Reliant Field Call Import: David passed it at 09:52; Joe's merge is next.`,
        `${W(21405)} EWS → Graph: David's called-out test, ready since Friday.`
      ],
      items: [
        ...trainLive,
        {
          id: 'p0-neil-22110-t20b', who: 'Neil', when: 'now', mins: '600m',
          what: `<strong>This week, 1 of 2:</strong> finish your review of ${SCH} ${W(22110)}, WAS picking bins and trays. PR ${P(3691)} into releases/1119 (in progress).`,
          why: 'Booked for you all week, above all other work. It leads because it is in progress and Duncan\'s and David\'s tests wait on it. Move the Test task to Ready to Start when it passes; do not merge.',
          needs: ['22110|Code Review|Neil', '22110|Test|David', '22110|Preliminary|Duncan']
        },
        {
          id: 'p0-neil-20482-t20b', who: 'Neil', when: 'then', mins: 'this week',
          what: `<strong>This week, 2 of 2:</strong> ${W(20482)}, Zebra / WAS: scan multiple barcodes in a single scan (a test form in WAS). New, assigned to you, no tasks yet.`,
          why: 'Booked for you this week, above all other work. Your coding notes say the TC21 you examined lacks the MultiBarcode licence, so a Zebra evaluation licence may be the first step.',
          needs: ['!20482']
        },
        {
          id: 'p0-neil-20104-t20', who: 'Neil', when: 'then', mins: '75m',
          what: `<strong>Called out, 1 of 6:</strong> review ${W(20104)}, NCompass Anywhere Projects: the task detail page with full field editing. PR ${P(3336)} (draft) into releases/1120.`,
          why: `${W(22751)} opens this page from an Outlook calendar entry, so it cannot be checked without it. PR 3336 conflicts with releases/1120 in ten files, so ask for the rebase as part of the review. Move the Test task to Ready to Start when it passes; do not merge.`,
          needs: ['20104|Code Review|Neil', '20104|Test|David', '20104|Merge|Neil']
        },
        {
          id: 'p0-neil-22748-t20', who: 'Neil', when: 'then', mins: '80m',
          what: `<strong>Called out, 2 of 6:</strong> review ${W(22748)}, NCompass Anywhere links in overtime emails: the Off / Test / Live setting, opening a request by link, and the tenant check. PR ${P(3750)} (draft) into releases/1119.`,
          why: 'The base of its stack: 22751 is built on this branch, and the other link cards build on its setting (2313, reserved on 1119).',
          needs: ['22748|Code Review|Neil', '22748|Test|David', '22748|Merge|Neil', '!22748|Coding']
        },
        {
          id: 'p0-neil-22749-t20', who: 'Neil', when: 'then', mins: '190m',
          what: `<strong>Called out, 3 of 6:</strong> review ${W(22749)}, Holiday approvals and My Requests pages in NCompass Anywhere. PR ${P(3751)} (draft) into feature/22414.`,
          why: `Stacked on ${W(22414)}'s branch (PR ${P(3716)} into releases/1118), so its Merge task waits for PR 3716 to be merged first. The longest of the six reviews.`,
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
          why: 'Stacked on 22748, and its link opens the 20104 page, which must be live before the link is switched to Live. Its Merge task waits for PR 3750.',
          needs: ['22751|Code Review|Neil', '22751|Merge|Neil', '22748|Code Review|Neil', '20104|Code Review|Neil']
        },
        {
          id: 'p0-neil-22730-t20', who: 'Neil', when: 'then', mins: '30m',
          what: `<strong>Called out, 6 of 6:</strong> review ${W(22730)}, WAS goods in: the default Goods In location is looked up by system type. PR ${P(3748)} (draft) into releases/1119.`,
          why: 'Not stacked. It is one of the explanations the query on 22487 is testing, with Bug 22729.',
          needs: ['22730|Code Review|Neil', '22730|Test|David', '22730|Merge|Neil']
        },
        {
          id: 'p0-joe-21820-merge-t20b', who: 'Joe', when: 'first', mins: '',
          what: 'Your ready merge: tested, waiting on you.',
          why: 'Choose the release, re-target the pull request if need be, and set the Coding Version.',
          queueFrom: ['merges', 'Joe'],
          rowNotes: { 21820: 'Reliant, called out: David passed it at 09:52' },
          needs: ['21820|Merge|Joe', '!21820|Test']
        },
        {
          id: 'p0-david-ews-t16', who: 'David', when: 'first', mins: '480m',
          what: `<strong>Called out:</strong> ${W(21405)} ${SCH}, EWS → Graph, on the PR ${P(3578)} build. Joe merged releases/1119 into the branch on Friday and re-targeted the pull request at 1119, so it does not conflict.`,
          why: `Upgrade the test database first (SchemaChange). The branch is ${ewsBehind} commits behind 1119, which does not stop a test. The Send As refusal from 7 Oct may still apply to the test mailbox (see decisions). On a pass, move its Merge task to Ready to Start for Joe.`,
          needs: ['21405|Test|David', '21405|Merge|Joe']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17: finish it, ${v17.length} cards`,
      sub: 'The last 11.17 review has no reviewer. The rest is the support testers\' tests and pages.',
      subList: [`${W(18998)} IIS concurrency: its Code Review task has no reviewer (see decisions).`],
      items: [
        {
          id: 'p1-jordan-1117-t16', who: 'Jordan', when: 'first', mins: '',
          what: 'Your two 11.17 tests, in the order shown.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.17'] }],
          rowNotes: { 15446: 'no pull request: check what to test on first', 21265: 'Ian does its merge' },
          needs: ['15446|Test|Jordan', '21265|Test|Jordan', '21265|Merge|Ian']
        },
        {
          id: 'p1-chris-1117-t20', who: 'Chris', when: 'first', mins: '',
          what: 'Your 11.17 work: one documentation page.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.17'] }],
          needs: ['20260|Documentation|Chris']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '',
          what: '11.17: your test first (its code is in the release), then its page and four more.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.17'] }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel', '19553|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '',
          what: `11.17: your ${REL} test and its page (both in progress), then four more pages.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.17'] }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan', '19741|Documentation|Duncan']
        },
        {
          id: 'p1-sam-1117-t20b', who: 'Sam', when: 'first', mins: '',
          what: '11.17: two pages, both merged.',
          why: 'Your 11.17 test waits for a reviewer to be named.',
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.17'] }],
          waitRows: { 18998: WAITS('a reviewer (none named)', 'its Code Review task has no reviewer; read the query on the card before the 60-minute test') },
          needs: ['18998|Test|Sam', '18998|Code Review|', '17719|Documentation|Sam']
        },
        {
          id: 'p1-ben-1117-t05', who: 'Ben', when: 'first', mins: '',
          what: `11.17: two pages, the ${SMI} one first.`,
          queueFrom: ['others', 'Ben Barter', { ver: ['11.17'] }],
          needs: ['16209|Documentation|Ben', '19760|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18: then finish this, ${v18.length} cards`,
      sub: 'David\'s 11.18 tests come after EWS. One test waits on an account, one fix on a re-test.',
      subList: [
        `${W(21183)} Amazon suspend listings: David's test waits on Rupert reactivating the account.`,
        `${W(22014)} marketing consent: the fix is in 1118; Chris re-tests it.`
      ],
      items: [
        {
          id: 'p2-rupert-21183-t20b', who: 'Rupert', when: 'first', mins: 'admin',
          what: `Reactivate the Amazon account so David can test ${W(21183)}, Amazon: suspend listings instead of deleting (11.18).`,
          why: 'David raised the task at 09:56 and set his test to To Do behind it.',
          needs: ['21183|Rupert to reactivate|Rupert', '21183|Test|David']
        },
        {
          id: 'p2-chris-1118-t19', who: 'Chris', when: 'then', mins: '',
          what: '11.18: re-test the marketing consent fix first (Priority 1), then the WooCommerce test.',
          why: 'On a pass of the consent fix, move its Merge task to Ready to Start for Ian.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.18'] }],
          rowNotes: { 22014: `the fix is already in 1118 (PR ${P(3742)}): test a 1118 build` },
          needs: ['22014|Test|Chris', '22014|Merge|Ian', '!22014|Coding', '!22014|Code Review', '19065|Test|Chris']
        },
        {
          id: 'p2-david-1118-t20b', who: 'David', when: 'then', mins: '',
          what: 'Your 11.18 tests, in the order shown.',
          why: 'On each pass of a card with a Merge task, move it to Ready to Start.',
          queueFrom: ['david', null, { ver: ['11.18'] }],
          rowNotes: { 15210: 'SchemaChange: upgrade the test database first', 21811: 'BAW; Joe reviewed it on Monday' },
          needs: ['15210|Test|David', '21811|Test|David', '21811|Merge|Joe', '!21811|Code Review', '21009|Test|David']
        },
        {
          id: 'p2-david-21183-wait-t20b', who: 'David', mins: '',
          what: `${W(21183)} Amazon: suspend listings instead of deleting (11.18), your test.`,
          waitsOn: WAITS('Rupert', 'the Amazon account must be reactivated first (your task, raised 09:56)'),
          needs: ['21183|Test|David', '21183|Rupert to reactivate|Rupert']
        },
        {
          id: 'p2-david-22147-t19m', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'doc',
          what: `Documentation review: ${BAW} ${W(22147)}, Tradeplace Batch Refresh (11.18).`,
          why: 'You passed its test on Wednesday 14 Oct and its pull request is complete, so this is the card\'s last open task.',
          needs: ['22147|Documentation|David', '!22147|Test']
        },
        {
          id: 'p2-rupert-rn-t20', who: 'Rupert', when: 'then', mins: '',
          what: 'Release notes: the cards whose only open task is the release note.',
          why: 'All are drafted, so accept and close them.',
          queueFrom: ['rn', null],
          needs: ['21988|Update release notes|Rupert', '21813|Update release notes|Rupert', '21816|Update release notes|Rupert', '22411|Update release notes|Rupert', '16228|Update release notes|Rupert', '!21804']
        },
        {
          id: 'p2-rupert-20653-t09', who: 'Rupert', when: 'then', mins: 'fix',
          what: `Fix ${W(20653)} ${SCH}, Service Job AI Summary. Daniel's test failed on Thu 8 Oct because closed or cancelled jobs show. His re-test follows your fix.`,
          needs: ['20653|Coding|Rupert', '20653|Test|Daniel']
        },
        {
          id: 'p2-duncan-1118-t20b', who: 'Duncan', when: 'then', mins: '',
          what: `Then 11.18: two ${REL} tests in progress, then the schema test, then the pages.`,
          why: 'SchemaChange rows need the test database upgraded first. On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          rowNotes: { 21580: 'its Merge task goes to Neil on a pass' },
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '21580|Test|Duncan', '19744|Merge|Joe', '21580|Documentation|Duncan', '21580|Merge|Neil', '!21580|Code Review']
        },
        {
          id: 'p2-daniel-1118-t20b', who: 'Daniel', when: 'then', mins: '',
          what: `Then 11.18: the ${REL} test, on B&Q staging.`,
          why: 'On a pass, move its Merge task to Ready to Start for Joe.',
          queueFrom: ['others', 'Daniel Hudson', { ver: ['11.18'] }],
          rowNotes: { 14731: 'draft PR 3521 is in conflict' },
          needs: ['14731|Test|Daniel', '14731|Merge|Joe', '20653|Test|Daniel']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18: confirm the Pacifica file format (David's test waits on it), then one page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.18'] }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t14', who: 'Ben', when: 'then', mins: '',
          what: 'Then the 11.18 pages.',
          queueFrom: ['others', 'Ben Barter', { ver: ['11.18'] }],
          needs: ['15210|Documentation|Ben', '18225|Documentation|Ben']
        },
        {
          id: 'p2-jordan-1118-t19', who: 'Jordan', when: 'then', mins: '',
          what: 'Then 11.18: the Klarna test on the Sync Tool build; Joe does its merge.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 14913: `Sync Tool PR ${ST(3501)}` },
          needs: ['14913|Test|Jordan', '14913|Merge|Joe']
        },
        {
          id: 'p2-chrisli-t20b', who: 'Christopher', when: 'first', mins: '',
          what: 'Move one passed card\'s Merge task to Ready to Start, then do one page.',
          why: 'Under test-then-merge, the tester\'s pass is what puts the merge on the developer\'s list.',
          points: [`${W(19860)} ${SCH} passed on Thu 15 Oct: move its "Merge and compile once tested" task (Joe's) from To Do to Ready to Start.`],
          queueFrom: ['others', 'Christopher Li', { ver: ['11.18'] }],
          needs: ['19860|Merge|Joe', '!19860|Test', '14913|Documentation|Christopher']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.19 and 11.20: then these, ${v19.length + v20.length} cards`,
      sub: 'The same order inside each release: merged first, then schema, then customer, then Service Job number.',
      subList: [
        `${W(22487)} goods-in location: Neil completed its pull request into 1120 at 08:43, before its test (see decisions).`,
        `${W(20034)} sold label printing: Neil's review waits on Rupert's answer to the autoallocation query.`
      ],
      items: [
        {
          id: 'p3-rupert-20034-t20b', who: 'Rupert', when: 'then', mins: 'answer',
          what: `Answer the autoallocation query on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          why: 'Neil\'s review of it waits on your answer.',
          needs: ['20034|Query|Rupert', '20034|Code Review|Neil']
        },
        {
          id: 'p3-neil-1120-t20b', who: 'Neil', when: 'after the called-out cards', mins: '',
          what: 'Your 11.20 review, after the called-out cards.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20', '11.21'] }],
          waitRows: { 20034: WAITS('Rupert (query)', 'his answer to the autoallocation query on the card comes first') },
          needs: ['20034|Code Review|Neil', '20034|Query|Rupert']
        },
        {
          id: 'p3-david-rel-t20b', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20: merged code first.',
          why: 'A pass on a merged card closes it. SchemaChange rows need the test database upgraded first.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20', '11.21'] }], exclude: [21405],
          rowNotes: { 14453: 'its code has been on releases/1118 since 8 Oct (see decisions)' },
          needs: ['14780|Test|David', '17544|Test|David', '19970|Test|David', '20725|Test|David', '15660|Test|David']
        },
        {
          id: 'p3-sam-20661-t16', who: 'Sam', when: 'then', mins: 're-test',
          what: `Re-test ${SCH} ${W(20661)}, Similar solved Service Jobs (11.19). Joe reviewed Cocoder's fix for the fault you raised on Thursday 15 Oct, so your Test task is Ready.`,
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
          what: 'Your 11.20 review: version details in the generated release notes.',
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
          what: `Documentation: ${W(21618)} ${BAW}, the summary window on custom reports.`,
          needs: ['21618|Documentation|Harrison']
        }
      ]
    },
    {
      rank: 'Next', colour: 'accent',
      title: `Next release: ${vNext.length} cards with no release yet`,
      sub: 'After every numbered release: customer cards with a pull request first, by Priority, then the rest.',
      subList: [
        `${W(16933)} Sales Analysis reports: back with Cocoder after David's finding at 08:44; 16934's merge waits on it.`,
        `${W(22747)} GLM batch field call window: new this morning; Joe reviews it.`,
        `${W(22526)} Allens pre-order listings: Ian asked Cocoder to move it to a different branch before his review.`
      ],
      items: [
        {
          id: 'nr-joe-reviews-t20b', who: 'Joe', when: 'then', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'Cocoder pushed fix rounds to the first two on Monday; each review task has a comment.',
          queueFrom: ['reviews', 'Joe', { ver: PH }],
          rowNotes: { 22747: 'new this morning: the batch field call window runs out of memory' },
          needs: ['19861|Code Review|Joe', '14641|Code Review|Joe', '22747|Code Review|Joe']
        },
        {
          id: 'nr-joe-22634-t20b', who: 'Joe', when: 'then', mins: 'coding',
          what: `Coding on ${W(22634)}, Better Error Handling for Web Order Import: the robustness queries (task 22744) were moved to you at 07:09.`,
          why: 'Its review stays To Do until they are done.',
          needs: ['22634|Coding|Joe', '22634|Code Review|Joe']
        },
        {
          id: 'nr-joe-18785-t14', who: 'Joe', mins: 'coding',
          what: `Coding on ${W(18785)}, Programmatic PDF995 Checks (Next release). Cocoder's draft is PR ${P(3679)}.`,
          needs: ['18785|Coding|Joe']
        },
        {
          id: 'nr-joe-queries-t16', who: 'Joe', mins: 'answers',
          what: `Queries on your cards: ${W(7370)} (Xero pre-export validation), then ${W(22444)} (documenting the schema step ledger for Support).`,
          needs: ['7370|Queries|Joe', '22444|Queries|Joe']
        },
        {
          id: 'nr-neil-reviews-t20b', who: 'Neil', when: 'then', mins: '',
          what: 'Your other Next-release reviews: BAW first, then the rest in the order shown.',
          why: 'Stacked pull requests are reviewed bottom-up, base first.',
          queueFrom: ['reviews', 'Neil', { ver: PH }], exclude: [20104, 22748, 22749, 22750, 22751, 22730, 22110],
          rowNotes: { 19304: 'Cocoder finished the fix round at 07:08', 21057: 'fix round in since Monday' },
          needs: ['19304|Code Review|Neil', '21057|Code Review|Neil', '22471|Code Review|Neil']
        },
        {
          id: 'nr-neil-other-t19', who: 'Neil', when: 'then', mins: '',
          what: `Your other Next-release work: Agreement Wizard ${W(18296)}'s coding, the query on ${W(20622)} (Additional Reports phase 3a), and "Review functionality" on ${W(20866)}.`,
          needs: ['18296|Coding|Neil', '20622|Queries|Neil', '20866|Review functionality|Neil']
        },
        {
          id: 'nr-ian-queries-t20c', who: 'Ian', when: 'first', mins: 'answers',
          what: `The query on your Next-release card ${W(20700)}, Sales Enquiry's Stock Allocated options captioned the wrong way round.`,
          why: 'Paul is asking before he codes it, so an answer starts the work. The 21368 query moved to David this morning.',
          needs: ['20700|Queries|Ian', '!21368|Queries|Ian']
        },
        {
          id: 'nr-david-21368-q-t20c', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'answers',
          what: `The query on ${W(21368)}, Block Product Price Updates from Feeds (Next release): moved to you from Ian this morning.`,
          why: 'Paul is asking before he codes it. Reply as a comment on the card, then assign the task back to Copilot Coding or mark it Done.',
          needs: ['21368|Queries|David']
        },
        {
          id: 'nr-ian-18296-t20', who: 'Ian', when: 'then', mins: 'checklist',
          what: `Agreement Wizard, ${W(18296)}: test the single branch, feature/18296_merge_stage_2026_10_01, against checklist 21760 (in progress). Then repair the data written before the fix round, and re-word the "HP - Next Payment Due Default Day Of Month" setting.`,
          why: 'It has no release number and no customer tag, so it sits in tier 2. David\'s test still waits on your review and Neil\'s coding.',
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian', '18296|Test|David', '18296|Code Review|Ian']
        },
        {
          id: 'nr-ian-16934-wait-t20b', who: 'Ian', mins: '',
          what: `${W(16934)} Invoice shows when filtering against orders on Sales Analysis: your Merge task (held).`,
          waitsOn: WAITS('David', `16933's test first (they share PR ${P(3308)}), and that waits on Cocoder's fix`),
          needs: ['16934|Merge|Ian', '16933|Test|David']
        },
        {
          id: 'nr-ian-22526-wait-t20b', who: 'Ian', mins: '',
          what: `${ALL} ${W(22526)} BigCommerce pre-order listings: your review (Sync Tool PR ${ST(3745)}).`,
          waitsOn: WAITS('Paul', 'his branch move (asked for at 09:02) is closed, but your Code Review task is still To Do'),
          needs: ['22526|Code Review|Ian', '!22526|Coding']
        },
        {
          id: 'nr-david-tests-t20b', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: BAW cards with a pull request first.',
          why: 'Ian\'s reviews this morning made seven more ready: the MDawes card and the six Task Calendar cards.',
          queueFrom: ['david', null, { ver: PH }],
          rowNotes: { 21708: 'BAW, Priority 1; its pull request conflicts, so check which build carries it', 22214: 'SchemaChange: upgrade the test database first', 17461: 'Ian reviewed it at 09:23', 1291: 'your own task on it (Text Contains error) is still open' },
          needs: ['21708|Test|David', '22214|Test|David', '22452|Test|David', '22383|Test|David', '17461|Test|David', '21519|Test|David', '1291|Test|David']
        },
        {
          id: 'nr-david-16933-wait-t20b', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (called out).`,
          waitsOn: WAITS('Paul', 'his Parts Only fix is closed but your Test task is still To Do; test it first when it is Ready, as 16934\'s merge waits on it'),
          needs: ['16933|Test|David', '!16933|Parts Only']
        },
        {
          id: 'nr-rupert-t20b', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          why: 'HR Analytics\' Merge task becomes yours once David passes it.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert', '22452|Merge|Rupert']
        },
        {
          id: 'nr-rupert-coding-t14', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-t20b', who: 'Ben', when: 'then', mins: '',
          what: 'Next release: your tests first, then the query, review, pages and guides.',
          why: 'Check each card for the test-database setup. On a pass, move its Merge task to Ready to Start.',
          queueFrom: ['others', 'Ben Barter', { ver: PH }],
          rowNotes: { 20572: 'SchemaChange: its steps 6460–6467 are on 1119' },
          needs: ['20570|Test|Ben', '20572|Test|Ben', '20572|Merge|Joe', '18224|Test|Ben', '21024|Test|Ben']
        },
        {
          id: 'nr-duncan-t20b', who: 'Duncan', when: 'then', mins: '',
          what: 'Next release: the WAS bins-and-trays preliminary test, then a page and a guide.',
          why: 'Upgrade the test database first: its schema steps are on releases/1119.',
          queueFrom: ['others', 'Duncan Shaw', { ver: PH }],
          needs: ['22110|Preliminary testing|Duncan', '21057|Documentation|Duncan', '20013|Update Procedure|Duncan']
        },
        {
          id: 'nr-sam-t20b', who: 'Sam', when: 'then', mins: '',
          what: `Next release: a ${BAW} spec review, then a query.`,
          queueFrom: ['others', 'Sam Newsome', { ver: PH }],
          needs: ['20828|Spec Review|Sam']
        },
        {
          id: 'nr-jordan-t20b', who: 'Jordan', when: 'then', mins: '',
          what: 'Next release: two tests, then a release note.',
          why: 'On each pass, move the card\'s Merge task to Ready to Start.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          rowNotes: { 14801: 'Ian does its merge' },
          needs: ['5898|Test|Jordan', '14801|Test|Jordan', '14801|Merge|Ian']
        },
        {
          id: 'nr-daniel-allens-t15', who: 'Daniel', when: 'last', mins: '',
          what: `${ALL}: ${W(22024)} Changes to Out of Stock Listings, its documentation; ${W(19878)} Pre-Order Items, its documentation; and ${W(16438)} variant options on BigCommerce used items, the query.`,
          why: 'None has an active pull request, so they rank after your numbered-release work.',
          needs: ['22024|Documentation|Daniel', '19878|Documentation|Daniel', '16438|Queries|Daniel', '!22024|Testing']
        },
        {
          id: 'nr-pinder-22487-t20', who: 'Pinder', when: 'first', mins: 'answers',
          what: `The query on ${W(22487)}, Store location of Fully Tracked items at goods in (11.20): task 22731, four checks on the customer's system. Reply as a comment on card 22487, then assign the task to Copilot Coding or mark it Done.`,
          why: 'The answers decide whether the cause is the Stock Locations settings, an error during goods in (Bug 22729) or WAS choosing the wrong default location (22730).',
          needs: ['22487|Queries|David Pinder']
        },
        {
          id: 'nr-pinder-21742-t20', who: 'Pinder', when: 'then', mins: '',
          what: `Preliminary test: ${W(21742)}, Stock Bins and Bin Count (Next release). Take the newest build.`,
          why: 'David\'s full test of the card stays To Do behind it. Its schema step 6450 is on 1118, 1119 and 1120, so upgrade the test database first.',
          needs: ['21742|Preliminary Test|David Pinder', '21742|Test|David']
        },
        {
          id: 'nr-pinder-21472-t20b', who: 'Pinder', when: 'then', mins: 'check',
          what: `<em>Verify expected behaviour</em> on ${W(21472)}, Stock Move for Bins (11.19): the task is now yours. Its test is closed and the code is on 1118, 1119 and 1120.`,
          needs: ['21472|Verify|David Pinder', '!21472|Test']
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
          id: 'p5-notes-t09', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−8 · 20m',
          what: 'Version-bump, pipeline and tooling pull requests that accompany the code. Each needs only a glance before merging.',
          queueFrom: NONE,
          queueAppend: [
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
      q: '22487\'s pull request was completed into 1120 before its test. Test it on 1120 now, or revert?',
      c: `Neil closed his review of 22487 (store location of Fully Tracked items at goods in, 11.20) and completed PR ${P(3744)} into releases/1120 at 08:43. David's Test task (22725) and Neil's Merge task (22726) are both still To Do, and David Pinder's query (22731) on the customer's system is still open, so the fix ships in 11.20 untested unless reverted. Testing it on a 1120 build once the query is answered gives the same answer a pre-merge test would have. The page lists it as merged outside the chain and changes nothing.`
    },
    {
      q: 'Ian has two items he can move today and finishes at 15:30. Give him some of Neil\'s reviews?',
      c: `Ian closed all eight of his reviews by 09:23. What he can progress now is two queries and the 18296 checklist; 16934's merge and 22526's review wait on others. Neil holds ${neilRev} reviews, and his WAS cards and the six called-out reviews come first all week. Short standalone candidates: 20620 (30m), 22471 (60m), 22606, or 20034 once Rupert answers its query. Nothing has been reassigned.`
    },
    {
      q: '20482 (Zebra multi-barcode scan) has no tasks and no Coding Version. Raise its tasks and pick a release?',
      c: 'It is New and assigned to Neil, with no child tasks, so no queue can see it; the page lists it by hand above his other work this week. Neil\'s coding notes say the TC21 he examined lacks the MultiBarcode licence and suggest talking to Zebra about an evaluation licence. Raising a Coding task (and the standard Review / Test / Merge set) would put it on the board; a Coding Version would place it in a release row.'
    },
    {
      q: '22014\'s fix went into releases/1118 before its re-test. Leave it there for Chris to test, or revert?',
      c: `Joe completed PR ${P(3742)} into releases/1118 at 16:43 on Friday, before Chris's re-test; the merge-ups carried it into 1119, 1120 and 1121. Chris's re-test (22671) is still Ready and the Merge task 22334 (Ian's) is To Do. Testing it there gives the same answer a pre-merge test would have; a revert is only needed if the re-test fails.`
    },
    {
      q: 'Allens cards carry no runway version. Should the gather pick them up, or should they stay placed by hand?',
      c: 'The open Allens cards carry "n/a", a Sync Tool build name or a feature-branch name, so the queues cannot see them, and Ian\'s, Chris\'s and Daniel\'s Allens work is placed by hand. This morning Ian removed 7563\'s remaining test, documentation and merge tasks, and sent 22526 back to Cocoder to move branch.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test waits on it. It is the last review left in 11.17, and the release cannot close while it is open.'
    },
    {
      q: 'Is 21582\'s Part 2, the export to Stream, still needed?',
      c: 'Joe removed 21582 on Fri 2 Oct and moved its import to 21820. Part 2 (the carrier column, a default service level, the Services header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526, in conflict).'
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
      c: `Of ${phPrs.length} Next-release pull requests, ${phOn1119} target 1119, ${phTo1118} target 1118 and ${phLater} target 1120 or 1121. Each Merge task chooses the release and re-targets the pull request then, so they can stay as they are. The page changes nothing.`
    },
    {
      q: '14453 (an 11.20 card) has been on releases/1118 since 8 Oct. Test it against 1118 now?',
      c: 'Joe completed PR 3535 (Dalzells, credit limit warning) into releases/1118 on Thu 8 Oct, before review or test. David\'s test is Ready, in its 11.20 place on his list. It ships with 11.18 unless reverted.'
    }
  ],
  footer: `Mid-day refresh of the plan for Tuesday 20 Oct 2026, built at about ${BUILT}. Read from Azure DevOps and the repository at 10:51–10:58 (git as fetched at 10:01): ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: a release number first, then BAW, Reliant, Smiths and Allens cards with a pull request and no release, then the rest. Each running order is numbered over what that person can move now; work waiting on someone else is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. The SchemaChange tag marks a card whose branch carries a database schema step. Ticks are not used as evidence of progress; the board is.`
};


fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · EWS behind ${ewsBehind} · Next PRs to 1119-1121 ${phPrsOld}/${phPrs.length} (1118: ${phTo1118})`);
