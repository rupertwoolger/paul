// Monday 2 Nov 2026 - rebuilt Saturday 31 Oct (~13:30) after two changes Rupert made that day:
//  1. 11.18 ships on Monday: every 11.18 review, test, merge and the 11.18 train come first for everyone in.
//     Joe's seven open 11.18 tasks (merges 21915, 21964, 22852, 23003, 23109, 23165; review 23362) went to Ian at ~13:25.
//  2. Service Job Website sprint Mon 2, Tue 3 and Thu 5 Nov for Joe, Rupert, Ben and Jordan. Joe: nothing planned.
//     Rupert, Ben and Jordan: only items that unblock 11.18; the rest is after the sprint (Wed 4 Nov).
// Built from the Friday-evening script (release-runway-make-narrative-2026-11-02.js). Day review not redone.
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

const PACE = 397;   // David: the steering file's testerPace
const BUILT = process.argv[2] || '13:30';   // Saturday rebuild, board read ~13:23
const D = readJson('plan-data.json');
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const PREV = readJson('prev/cards-by-version.json').items;
const TLJ = fs.existsSync('timeline.json') ? readJson('timeline.json') : null;
const andJoin = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const tlDay = sc => { if (!TLJ || TLJ.empty) return null; const d = TLJ.days[TLJ.scenarios[sc].last.day]; return `${d.wd} ${d.dom} ${d.mon}`; };
const tlRel = TLJ ? TLJ.release : '11.18';
const relIds18 = new Set(CARDS.filter(c => c.fields['Custom.CodingVersion'] === tlRel && !['Done', 'Removed'].includes(c.fields['System.State'])).map(c => c.id));
const docsBy = {}; for (const x of TASKS) if (/^(Documentation|Update KB|Update Procedure Guides)/.test(x.fields['System.Title']) && relIds18.has(x.fields['System.Parent']) && x.fields['System.AssignedTo']) { const k = x.fields['System.AssignedTo'].displayName.split(' ')[0]; docsBy[k] = (docsBy[k] || 0) + 1; }
const docsList = Object.entries(docsBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
const docsN = Object.values(docsBy).reduce((s, v) => s + v, 0);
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
const conf = r => r.pr && r.pr.merge === 'conflicts';
const ianRev = rev('Ian'), ianUnest = ianRev.filter(r => r.cr == null).length;
const ianMerges = (D.merges.Ian || []);
const ian18Wait = ((D.mergesWaiting || {}).Ian || []).filter(x => x.ver === '11.18');
const neilAll = rev('Neil'), neilConf = neilAll.filter(conf).length, neilMins = sum(neilAll, 'cr');
const joeRev = rev('Joe'), joeMerges = D.merges.Joe || [];

const prevVer = new Map(PREV.map(c => [c.id, c.fields['Custom.CodingVersion']]));
const chosen = openCards.filter(c => prevVer.get(c.id) === PH && /^\d+\.\d+$/.test(c.fields['Custom.CodingVersion'] || ''));
if (chosen.length) console.log('release chosen since the last run: ' + chosen.map(c => c.id + '->' + c.fields['Custom.CodingVersion']).join(', '));
const phIds = new Set(vNext.map(c => String(c.id)));
const phPrs = D.prs.filter(p => String(p.wi || '').split(',').some(w => phIds.has(w)));
const phPrsOld = phPrs.filter(p => /^releases\/11(19|20|21)$/.test(p.tgt)).length;
const phTo1118 = phPrs.filter(p => p.tgt === 'releases/1118').length, phOn1119 = phPrs.filter(p => p.tgt === 'releases/1119').length;

// the merge chain as the board shows it now
const relIds = new Set(openCards.map(c => c.id));
const mergeTasks = TASKS.filter(t => MERGE_RE.test(t.fields['System.Title']) && relIds.has(t.fields['System.Parent']));
const mergeBy = s => mergeTasks.filter(t => t.fields['System.State'] === s).length;
const who1 = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName.split(' ')[0] : 'nobody';
const mergeHolders = {}; for (const t of mergeTasks) mergeHolders[who1(t)] = (mergeHolders[who1(t)] || 0) + 1;
const holderList = Object.entries(mergeHolders).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ');
const readyMerges = Object.values(D.merges || {}).flat();

// the release train, measured now (rev-list + merge-tree, nothing checked out; fetched at ~13:27 Sat)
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
const WAITS = (on, why) => ({ on, why });
// Joe's merge-ups move off him for Monday (sprint): 1118 -> 1119 to Ian, who completes the 11.18 merges; the rest to Neil
const TRAIN_WHO = { '1119': ['Ian', 'after your 11.18 merges, and again after each later one'], '1120': ['Neil', 'after your 11.18 work'], '1121': ['Neil', 'after the 1120 merge-up'] };
const trainItem = s => {
  const dv = s.to.slice(0, 2) + '.' + s.to.slice(2), live = (verOf[dv] || 0) > 0;
  const [who, when] = TRAIN_WHO[s.to] || ['Neil', 'when convenient'];
  return {
    id: `p0-${who.toLowerCase()}-train-${s.from}-${s.to}-m02b`, who, when, whenCls: 'soft', mins: 'merge-up',
    what: `Forward merge: <span class='id'>releases/${s.from}</span> → releases/${s.to} is ${s.n} commit${s.n === 1 ? '' : 's'} behind (${confText(s.files.length)}${s.files.length ? ': ' + fileList(s.files) : ''}).`,
    why: s.to === '1119' ? 'Moved from Joe for the sprint. Every 11.18 merge must reach 1119 before a later pull request is completed. Keep 1118\'s schema steps and setting numbers.'
      : live ? `Moved from Joe for the sprint. Every release branch must contain the one before it. Keep every schema step and setting number as the older branch has it.`
        : `No open card carries ${dv}, so nothing waits on this.`
  };
};
const t1819 = tr('1119');
const train1819 = behind.filter(s => s.to === '1119').map(trainItem);
const trainLive = behind.filter(s => s.to !== '1119' && (verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0).map(trainItem);
const trainLater = behind.filter(s => s.to !== '1119' && !((verOf[s.to.slice(0, 2) + '.' + s.to.slice(2)] || 0) > 0)).map(trainItem);

// Monday 2 Nov: David, Neil and Ian in (Ian an extra day). Joe, Rupert, Ben and Jordan on the Service Job Website sprint.
const SPRINT = WAITS('the sprint, until Wed 4 Nov', 'the Service Job Website sprint runs Mon 2, Tue 3 and Thu 5 Nov; this does not unblock 11.18');
const JOE_WED = (why) => WAITS('Joe, from Wed 4 Nov', `${why}; Joe is on the Service Job Website sprint Mon, Tue and Thu`);
const people = [
  { key: 'David', label: 'David' }, { key: 'Ian', label: 'Ian' }, { key: 'Neil', label: 'Neil' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Sam', label: 'Sam' }, { key: 'Jordan', label: 'Jordan' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Daniel', label: 'Daniel' },
  { key: 'Chris', label: 'Chris W' }, { key: 'Christopher', label: 'Chris Li' }, { key: 'Ben', label: 'Ben' },
  { key: 'Pinder', label: 'David P', small: true }, { key: 'Charlie', label: 'Charlie', small: true }
];
const neilMerges = D.merges.Neil || [];
const anyStack = [20104, 20125, 20124, 20126, 20105, 22748, 22751, 22749, 22750];
const stTests = ['15446', '20289', '21265'];   // Jordan's 11.18 tests: all three are Sync Tool pull requests

const N = {
  titleDate: '',
  planDate: '2026-11-02',
  mastDate: `Mon 2 Nov · ship 11.18 · David, Neil and Ian in`,
  thesisLead: `<strong>11.18 ships today. Ian takes Joe's 11.18 merges and the ${W(20066)} review (first, from 07:00); Neil completes ${W(21183)}'s merge and reviews ${W(22909)}; David's 11.18 retests come first; Sam's live test of ${W(15210)} unlocks the last merge.</strong> Joe, Rupert, Ben and Jordan are on the Service Job Website sprint.`,
  thesis: `The NCompass 11.18 build needs three cards: ${W(20066)} (Ian's 5-minute review, David's 15-minute retest, Ian's merge), ${W(21183)} (Neil's merge, ready now) and ${W(15210)} ${SCH} (Sam's live test, then Ian's merge). That is a few hours of work if both tests pass, so <strong>Monday is achievable for the NCompass build</strong>. ${W(22909)}, the Zebra TC27 fix, is in the WaS and NCM repositories: Neil's review and compile, then David's test, then Ian's merge, also possible on Monday. Jordan's three 11.18 tests (${W(15446)}, ${W(20289)}, ${W(21265)}, about 10 hours estimated) are Sync Tool pull requests, and Jordan is on the sprint, so they will not all pass on Monday; whether 11.18 waits for them is in the decisions. ${docsN} documentation pages are still open on 11.18 (${docsList}); the release timeline shows them as the tail. Ian forward-merges 1118 into 1119 after the 11.18 merges (${t1819.n} commit${t1819.n === 1 ? '' : 's'} behind now). Joe is on the sprint on Monday, Tuesday and Thursday: his Next-release reviews and merges, Clover and the ${W(19744)} fix wait until Wednesday 4 Nov.`,
  people,
  testerPace: PACE,
  paulHolds: { 22415: WAITS('David, then Ian', '22415 builds on 22414, so it starts once 22414 passes its test and is merged') },
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `${TLJ && !TLJ.empty ? `<b>${tlRel} release timeline (top of the page):</b> realistic ${tlDay('realistic')}, best case ${tlDay('best')}; both are driven by the documentation pages and the Sync Tool tests, not the NCompass build. ` : ''}11.18 ships Monday (31 Oct): its reviews, tests, merges and the 1118 → 1119 merge-up come first for everyone in. Then the order of 27 Oct. David has about ${hours(relMins)} hours of release-numbered tests he can start now, about ${days(relMins)} day${days(relMins) === '1' ? '' : 's'} at his pace of ~${PACE} estimated minutes a day. ${mergeTasks.length} Merge tasks are open, ${readyMerges.length} ready to complete. Ian holds ${ian18Wait.length} 11.18 merges (from Joe), Neil ${neilAll.length} reviews (about ${hours(neilMins)} h, ${neilConf} in conflict). Joe's ${joeRev.length} reviews and ${joeMerges.length} ready merges wait until Wed 4 Nov.`,
  notes: {
    David: '11.18 first: your two retests as Ian\'s and Neil\'s reviews land. Then the HR Analytics deploy and your tests in release order.',
    Ian: 'In today as a one-off, holding Joe\'s 11.18 work. Your review first, then each 11.18 merge as its test passes, then the forward merge.',
    Neil: '11.18 first: your ready merge, then the Zebra review and compile. Then the 1119 to 1120 forward merge and your other work.',
    Rupert: 'On the sprint: only the 11.18 release note today. Everything else waits until Wednesday.',
    Sam: 'The 11.18 live test first, as Ian\'s merge waits on it. Then the Send As permission, pages and Next release.',
    Jordan: 'On the sprint: only your three 11.18 tests today. Everything else waits until Wednesday.',
    Duncan: '11.18 tests and pages first, then Next release.',
    Daniel: 'Your Reliant test, then the pages, then the Allens pages.',
    Chris: 'One 11.18 page.',
    Christopher: 'Nothing is assigned to you on these releases today.',
    Ben: 'On the sprint: nothing on your list unblocks 11.18, so it all waits until Wednesday.',
    Pinder: 'The Next-release preliminary tests, then a page.',
    Charlie: 'One 11.18 page.'
  },
  tiles: [
    { who: 'Ian', label: 'Ian', n: `1 + ${ian18Wait.length}`, what: `11.18: the 20066 review first, then ${ian18Wait.length} merges as their tests pass (all moved from Joe on 31 Oct) · the 1118 → 1119 merge-up · then ${ianMerges.length} ready merges and ${ianRev.length - 1} reviews · in today as a one-off`, bind: true },
    { who: 'Neil', label: 'Neil', n: `${neilMerges.length} + ${neilAll.length}`, what: `11.18: 21183 merge, 22909 review and compile · the 1119 → 1120 merge-up (moved from Joe) · ${neilMerges.length} ready merges · ${neilAll.length} reviews, about ${hours(neilMins)} h, ${neilConf} in conflict` },
    { who: 'David', label: 'David', n: hours(readyMins) + ' h', what: `11.18 retests first (20066, then 22909) · ${hours(relMins)} h release-numbered ready (about ${days(relMins)} day${days(relMins) === '1' ? '' : 's'} at his pace) · fresh PR builds after Friday's WebView2 merge` },
    { who: 'Rupert', label: '11.18', n: String(v18.length), what: `open 11.18 cards · NCompass build needs 20066, 21183 and 15210 · 22909 is WaS and NCM · 15446, 20289, 21265 are Sync Tool · ${docsN} pages open` },
    { who: 'Rupert', label: 'Merges', n: String(mergeTasks.length), what: `open Merge tasks · ${readyMerges.length} ready to complete · Ian holds ${mergeHolders.Ian || 0}, Joe ${mergeHolders.Joe || 0}, Neil ${mergeHolders.Neil || 0}, Rupert ${mergeHolders.Rupert || 0}` },
    { who: 'Rupert', label: 'Next release', n: String(vNext.length), what: `open cards with no release yet · ${phOn1119} pull requests target 1119, ${phTo1118} still target 1118` }
  ],
  steering: [
    `<b>Applied (31 Oct, for Mon 2 Nov)</b>: 11.18 ships on Monday. Every 11.18 review, test and merge, and the 1118 → 1119 merge-up, comes first for everyone who is in. Joe's seven open 11.18 tasks were moved to Ian on Saturday (merges 21915, 21964, 22852, 23003, 23109, 23165 and review 23362).`,
    `<b>Applied (31 Oct, until Thu 5 Nov)</b>: the Service Job Website sprint runs Mon 2, Tue 3 and Thu 5 Nov for Joe, Rupert, Ben and Jordan. Nothing is planned for Joe. Rupert, Ben and Jordan keep only what unblocks 11.18; the rest of their lists waits until Wed 4 Nov.`,
    `<b>Moved off Joe for Monday</b>: the 1118 → 1119 merge-up to Ian, the 1119 → 1120 merge-up to Neil. His Next-release reviews and ready merges, Clover (${W(22934)}), the ${W(19744)} fix and the ${W(21820)} merge wait until Wed 4 Nov.`,
    `<b>Flagged (31 Oct)</b>: Rupert's Monday focus on WebUpdate (${W(21700)}) and Barry gives way to the sprint; his WebUpdate items wait with the rest of his list.`,
    `<b>Applied (30 Oct)</b>: Ian works Monday 2 Nov as a one-off (he normally works Wednesday to Friday).`,
    `<b>Flagged (expired 31 Oct)</b>: 16934's merge is held until 16933's test passes (they share PR 3308). The hold expired with David's test still To Do; it is kept for now and put to Rupert in the decisions.`,
    `<b>Applied (21 Oct, standing)</b>: on Neil's list, ${W(21183)} comes above the Anywhere reviews. It is now his first merge, and an 11.18 one.`,
    `<b>Applied (27 Oct, standing)</b>: Allens cards are picked up whatever their Coding Version, and their Coding Version is never changed.`,
    `<b>Applied (26 Oct, standing)</b>: the release timeline at the top shows ${tlRel} until Rupert confirms it is released; it never moves on by itself.`,
    `<b>Applied: the priority order of 27 Oct</b>, after 11.18. Cards with a release number, oldest release first (${RR.versions.join(' → ')}); then Reliant, Smiths, BAW and Allens cards with a pull request and no release; then cards with a Service Job number; then the rest. Inside each group: Priority, then code already merged, then SchemaChange, then the shortest test or review.`,
    `<b>Applied (standing, 22 Oct)</b>: Neil's merge-before-test for multi-repo WaS, NCM and Anywhere cards is accepted for now, but every merge outside the test-then-merge chain is still flagged.`,
    '<b>Carried</b>: EWS (21405) and Reliant 21820 stay called out (5 Oct), although both moved to Next release.',
    '<b>Hero of the day and Paul (20 Oct)</b>: the line under the masthead names the dedicated person whose work unblocks the most open tasks of other people further down the review, test and merge chain, only with a clear lead. Paul is the helper bot (Copilot Coding in DevOps).',
    '<b>Actionable-only running orders (Ian, 20 Oct)</b>: each list is numbered over what the person can move now; work gated on someone else, or on the sprint, is folded under "Waiting on others".',
    '<b>Test, then merge (since 5 Oct)</b>: a pull request is completed only after testing passes, through the developer\'s <em>Merge after Testing Completed Successfully</em> task. Reviewers move the Test task to Ready to Start and do not merge.',
    `<b>Applied</b>: the schema branch is ${RR.schemaBranch}; the schema version reads ${sch[1118]} on 1118, ${sch[1119]} on 1119, ${sch[1120]} on 1120 and ${sch[1121]} on 1121. No day labels on David's list; it is sized at about ${PACE} estimated minutes a day.`
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Ship 11.18 today: the reviews, tests and merges that release it',
      sub: 'Everyone who is in starts here. Each merge follows its test.',
      subList: [
        `${W(20066)} closing NCompass with a sale open: Ian reviews round 6, David retests, Ian merges.`,
        `${W(21183)} Amazon suspend listings: tested; Neil's merge is ready.`,
        `${SCH} ${W(15210)} Amazon Transparency: Sam's live test, then Ian's merge.`,
        `${W(22909)} Zebra TC27 (WaS and NCM): Neil's review and compile, David's test, Ian's merge.`,
        `${W(15446)}, ${W(20289)} and ${W(21265)}: Jordan's Sync Tool tests, then Ian's merges (see decisions).`,
        `${W(21471)} warranties: Rupert's release note.`
      ],
      items: [
        {
          id: 'p0-ian-20066-m02b', who: 'Ian', when: 'first, from 07:00', mins: '5m',
          what: `Review ${W(20066)}'s round 6 (task 23362, moved from Joe): a card-terminal line with a card transaction number counts as taken, so the sale cannot be cancelled. PR ${P(3815)} into releases/1118.`,
          why: 'David\'s 11.18 retest waits on it. Move his Test task to Ready to Start when it passes; do not merge yet.',
          needs: ['20066|Code Review|Ian', '20066|Test|David']
        },
        {
          id: 'p0-neil-21183-m02b', who: 'Neil', when: 'first', mins: 'merge',
          what: 'Your 11.18 merge: the test has passed.',
          why: 'Complete the pull request into releases/1118 and close the Merge task.',
          queueFrom: ['merges', 'Neil', { ver: ['11.18'] }],
          rowNotes: { 21183: 'David passed it on 28 Oct' },
          needs: ['21183|Merge|Neil']
        },
        {
          id: 'p0-neil-22909-m02b', who: 'Neil', when: 'then', mins: '',
          what: 'Your 11.18 review: the Zebra TC27 decoder fix in WaS and NCM.',
          why: 'Then compile it so David can test. Move his Test task to Ready to Start; do not merge.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.18'] }],
          rowNotes: { 22909: 'WaS PR 3822 and NCM PR 3823 into 1118; then your compile task 22925 and the internal release notes 22928' },
          needs: ['22909|Code Review|Neil', '22909|Compile code|Neil']
        },
        {
          id: 'p0-sam-15210-m02b', who: 'Sam', when: 'first', mins: 'live test',
          what: `${SCH} ${W(15210)} Amazon Transparency (11.18): the live test (task 22810).`,
          why: 'David passed it on 20 Oct. Ian\'s merge waits on your live test; on a pass, move it to Ready to Start for Ian.',
          needs: ['15210|Live Test|Sam', '15210|Merge|Ian']
        },
        {
          id: 'p0-david-1118-m02b', who: 'David', when: 'first', mins: '75m',
          what: 'Your two 11.18 retests, each as soon as it is handed to you.',
          why: 'Check for them before starting anything else. On each pass, move the card\'s Merge task to Ready to Start for Ian.',
          points: [
            `${W(20066)} round 6 (task 23108, 15m): after Ian's 5-minute review; Ian starts at 07:00. You closed 23376 on Friday.`,
            `${W(22909)} Zebra TC27, WaS and NCM (task 22927): after Neil's review and his compile.`
          ],
          needs: ['20066|Test|David', '22909|Test|David', '20066|Code Review|Ian', '22909|Code Review|Neil']
        },
        {
          id: 'p0-jordan-1118-m02b', who: 'Jordan', when: 'first', mins: '',
          what: '11.18: your three tests, the shortest first.',
          why: 'All three are Sync Tool pull requests. On each pass, move the card\'s Merge task to Ready to Start for Ian.',
          queueFrom: ['others', 'Jordan Lane', { ver: ['11.18'] }],
          rowNotes: { 15446: 'Sync Tool PR 3764 into releases/51.11.18; waiting since the spring', 21265: 'its Sync Tool PR 3549 targets the 20839 feature branch, not a release' },
          needs: ['20289|Test|Jordan', '15446|Test|Jordan', '21265|Test|Jordan']
        },
        {
          id: 'p0-duncan-1118-m02b', who: 'Duncan', when: 'first', mins: '',
          what: '11.18: two tests in progress, then the pages.',
          why: 'Both cards\' code is already merged, so a pass closes the test.',
          queueFrom: ['others', 'Duncan Shaw', { ver: ['11.18'] }],
          needs: ['18620|Test|Duncan', '18568|Test|Duncan']
        },
        {
          id: 'p0-rupert-21471-m02b', who: 'Rupert', when: 'first', mins: 'note',
          what: `${W(21471)} warranties on invoices from orders (11.18): the release note (task 23304).`,
          why: 'Its code is merged into 1118; the release note is the only task left, so the card can close with the release.',
          needs: ['21471|Update release notes|Rupert']
        },
        {
          id: 'p0-ian-1118merges-m02b', who: 'Ian', when: 'as tests pass', mins: '',
          what: 'Your 11.18 merges, moved from Joe on 31 Oct: complete each as its test passes.',
          why: 'Choose nothing: each targets 1118 (or Sync Tool 51.11.18). Confirm the migration step on SchemaChange rows.',
          queueFrom: ['mergesWaiting', 'Ian', { ver: ['11.18'] }],
          rowNotes: { 21265: 'its Sync Tool PR targets the 20839 feature branch: re-target or merge on, as the card says' },
          needs: ['20066|Merge|Ian', '15210|Merge|Ian', '22909|Merge|Ian']
        },
        ...train1819,
        {
          id: 'p0-chris-1118-m02b', who: 'Chris', when: 'first', mins: '',
          what: 'One 11.18 page.',
          queueFrom: ['others', 'Chris Weeks', { ver: ['11.18'] }],
          needs: ['20260|Documentation|Chris']
        },
        {
          id: 'p0-charlie-1118-m02b', who: 'Charlie', when: 'first', mins: '',
          what: 'One 11.18 page.',
          queueFrom: ['others', 'Charlie Reeves', { ver: ['11.18'] }],
          needs: ['22271|Documentation|Charlie']
        },
        {
          id: 'p0-sam-1118pages-m02b', who: 'Sam', when: 'then', mins: '',
          what: 'Then 11.18: two pages.',
          queueFrom: ['others', 'Sam Newsome', { ver: ['11.18'] }],
          exclude: [15210],
          needs: ['17719|Documentation|Sam', '18745|Documentation|Sam']
        },
        {
          id: 'p0-ben-1118pages-m02b', who: 'Ben', mins: '',
          what: 'Your 11.18 pages.',
          queueFrom: ['others', 'Ben Barter', { ver: ['11.18'] }],
          waitsOn: SPRINT,
          needs: ['15210|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: 'Called out: the HR Analytics deploy, EWS and the Reliant field check',
      sub: 'Three items carried from last week, after 11.18. Fresh pull request builds first for any test.',
      subList: [
        `${W(22452)} HR Analytics: David's deploy for Sam Woolger, slipped since 23 Oct.`,
        `${W(21405)} EWS → Graph: David's called-out test waits on Sam's Send As permission.`,
        `${W(21820)} Reliant Field Call Import: Ben's field check, then Joe's merge, both after the sprint.`
      ],
      items: [
        {
          id: 'p0-david-22943-m02', who: 'David', when: 'after 11.18', mins: 'deploy',
          what: `${SCH} ${W(22452)} HR Analytics: deploy PR ${P(3720)} for Sam Woolger to retest (task 22943).`,
          why: 'Nothing is in its way, and it has slipped for over a week. If something stops it, raise a task for whoever can unblock it and link it here.',
          needs: ['22452|Deploy|David', '!22452|Code Review']
        },
        {
          id: 'p0-sam-23294-t29', who: 'Sam', when: 'after 11.18', mins: 'admin',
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
          id: 'p0-ben-21820-m02b', who: 'Ben', mins: 'check',
          what: `${REL} ${W(21820)} Field Call Import: your check that every field the Stream import needs is present (task 22811).`,
          waitsOn: SPRINT,
          needs: ['21820|Testing|Ben', '21820|Merge|Joe']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.19: then this, ${v19.length} open cards`,
      sub: 'Two merged fixes for David to test, and the forward merge into 11.20.',
      subList: [
        `${W(23350)} and ${W(23351)} WebUpdate publishing and the release-note agent: their reviews and tests have no owner yet (see decisions).`,
        `Joe's three ready Next-release merges wait until Wed 4 Nov.`
      ],
      items: [
        ...trainLive,
        {
          id: 'p2-david-1119-m02', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19, in the order shown.',
          why: 'Both are already merged, so a pass closes the card.',
          queueFrom: ['david', null, { ver: ['11.19'] }],
          needs: ['1261|Test|David', '17544|Test|David']
        },
        {
          id: 'p3-rupert-1276-rn-m02b', who: 'Rupert', mins: 'note',
          what: `Release note for ${W(1276)}, Service Job 217076: typo in config (task 22947). David passed its test on Friday 23 Oct.`,
          waitsOn: SPRINT,
          needs: ['1276|Update release notes|Rupert', '!1276|Test']
        },
        {
          id: 'p4-rupert-guides-m02b', who: 'Rupert', mins: '8 reviews',
          what: 'Eight User Guide review tasks, ready since Tuesday 29 Sep (11.19).',
          queueFrom: NONE,
          queueAppend: [
            `${W(20584)} User Guide: Getting Started`, `${W(20585)} User Guide: Sales — orders, invoices, quotations`, `${W(20586)} User Guide: Sales — gift cards, loyalty cards`,
            `${W(20592)} User Guide: Products — enquiry, new products, kits`, `${W(20593)} User Guide: Products — stock counts, checks, locations`, `${W(20594)} User Guide: Products — pricing and price tickets`,
            `${W(20595)} User Guide: Products — ordering, purchase invoicing`, `${W(20596)} User Guide: Products — promotions and product management`
          ],
          waitsOn: SPRINT,
          needs: ['20584|Documentation|Rupert', '20585|Documentation|Rupert', '20586|Documentation|Rupert', '20592|Documentation|Rupert', '20593|Documentation|Rupert', '20594|Documentation|Rupert', '20595|Documentation|Rupert', '20596|Documentation|Rupert']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: `11.20 and 11.21: then these, ${v20.length + onVer('11.21').length} cards`,
      sub: 'Neil\'s review and merge, then David\'s tests; Rupert\'s items wait for the sprint.',
      subList: [
        `${W(23259)} the five held cards' work sits on one branch and is merged back once all five pass.`,
        `${W(20034)} Sold Label Printing: Rupert's query is the only open item besides Neil's review.`
      ],
      items: [
        {
          id: 'p3-neil-merges-m02b', who: 'Neil', when: 'then', mins: 'merge',
          what: 'Your other ready merges: each test has passed.',
          why: 'Complete each pull request into its release and close the Merge task.',
          queueFrom: ['merges', 'Neil', { ver: ['11.19', '11.20', '11.21', PH] }],
          rowNotes: { 21708: 'no release yet: choose it, re-target if not 1119, set the Coding Version' },
          needs: ['22487|Merge|Neil']
        },
        {
          id: 'p3-neil-1120-m02', who: 'Neil', when: 'then', mins: '',
          what: 'Your 11.20 review.',
          why: 'David tests it after you. Move the Test task to Ready to Start when it passes; do not merge.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20', '11.21'] }],
          needs: ['20034|Code Review|Neil']
        },
        {
          id: 'p3-rupert-21249-m02b', who: 'Rupert', mins: 'admin',
          what: `Close the autoallocation query (task 21249) on ${W(20034)}, Sold Label Printing on Stock Allocation (11.20).`,
          waitsOn: SPRINT,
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
          id: 'p3-rupert-22138-m02b', who: 'Rupert', mins: '',
          what: 'Your 11.20 review: version details in the generated release notes.',
          queueFrom: ['reviews', 'Rupert', { ver: ['11.19', '11.20', '11.21'] }],
          waitsOn: SPRINT,
          needs: ['22138|Code Review|Rupert']
        }
      ]
    },
    {
      rank: 'Next', colour: 'accent',
      title: `Next release: ${vNext.length} cards with no release yet`,
      sub: 'After every numbered release: Reliant, Smiths, BAW and Allens cards with a pull request, then Service Job cards, then the rest.',
      subList: [
        `${W(19744)} Reliant Stream export: the fix task 23375 is Joe's, To Do; it waits until Wed 4 Nov (see decisions).`,
        `${W(21167)}, ${W(22001)}, ${W(23365)} and Joe's other reviews wait until Wed 4 Nov.`,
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
          id: 'nr-ian-merges-m02', who: 'Ian', when: 'after 11.18', mins: 'merge',
          what: 'Your ready Next-release merges: each test has passed.',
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
          id: 'nr-david-tests-m02b', who: 'David', when: 'then', mins: '',
          what: 'Then Next release: Reliant and BAW cards with a pull request first.',
          why: 'Get a fresh PR build first. Upgrade the test database first on SchemaChange rows. On each pass, move the Merge task to Ready to Start.',
          queueFrom: ['david', null, { ver: PH }], exclude: [21405],
          waitRows: { 21167: JOE_WED('his review 23373 of Paul\'s fixes comes first') },
          rowNotes: { 22452: 'after your deploy for Sam Woolger (task 22943)', 22935: 'test it on the same build as 22452', 22853: 'PR 3828 covers 22853, 22855 and 22857: one build for all three' },
          needs: ['22452|Test|David', '22853|Test|David']
        },
        {
          id: 'nr-david-16933-wait-t26', who: 'David', mins: '',
          what: `${W(16933)} Sales Analysis reports in Additional Reporting returning no lines: your re-test (first among your Next-release tests once Ready).`,
          waitsOn: WAITS('Ian', 'Paul\'s Parts Only fix is in, but your Test task is still To Do until Ian hands it over after his 11.18 work; 16934\'s merge waits on this test'),
          needs: ['16933|Test|David', '16934|Merge|Ian']
        },
        {
          id: 'nr-david-21368-q-t20c', who: 'David', when: 'when convenient', whenCls: 'soft', mins: 'answers',
          what: `The query on ${W(21368)}, Block Product Price Updates from Feeds (Next release).`,
          why: 'Paul is asking before he codes it. Reply as a comment on the card, then assign the task back to Copilot Coding or mark it Done.',
          needs: ['21368|Queries|David']
        },
        {
          id: 'nr-rupert-focus-m02b', who: 'Rupert', mins: 'focus',
          what: `WebUpdate and automatic updates (${W(21700)}; ${W(23350)} publishing from a pipeline, ${W(23351)} the release-note agent), and Barry, Paul's sidekick for Joe.`,
          waitsOn: SPRINT,
          needs: ['23350|Test', '23351|Test|David']
        },
        {
          id: 'nr-rupert-22452-m02b', who: 'Rupert', mins: 'merge + docs + note',
          what: `${SCH} ${W(22452)} HR Analytics: Merge 22493 (choose the release, re-target PR ${P(3720)} if not 1119, set the Coding Version) and Docs Review 22495.`,
          waitsOn: WAITS('David, then the sprint', 'the deploy for Sam Woolger (task 22943) and David\'s test 22492 come first; Rupert is on the sprint Mon, Tue and Thu'),
          needs: ['22452|Merge|Rupert', '22452|Documentation|Rupert', '22452|Test|David']
        },
        {
          id: 'nr-rupert-m02b', who: 'Rupert', mins: '',
          what: 'Your Next-release reviews, in the order shown.',
          queueFrom: ['reviews', 'Rupert', { ver: PH }],
          waitsOn: SPRINT,
          needs: ['21986|Code Review|Rupert', '22273|Code Review|Rupert']
        },
        {
          id: 'nr-rupert-23190-m02b', who: 'Rupert', mins: 'spec review',
          what: `Spec Review 23190: ${W(23189)} WebUI automated tests for the Anywhere and NCompass routes (tooling only, PR ${P(3829)}).`,
          waitsOn: SPRINT,
          needs: ['23189|Spec Review|Rupert']
        },
        {
          id: 'nr-rupert-coding-m02b', who: 'Rupert', mins: 'coding',
          what: `Your own coding: ${W(20578)} ARNIE (PR ${P(3431)}), Next release.`,
          waitsOn: SPRINT,
          needs: ['20578|Coding|Rupert']
        },
        {
          id: 'nr-ben-m02b', who: 'Ben', mins: '',
          what: 'Next release: your tests, then the queries, review, pages and guides.',
          queueFrom: ['others', 'Ben Barter', { ver: PH }], exclude: [21820],
          waitsOn: SPRINT,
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
          id: 'nr-jordan-m02b', who: 'Jordan', mins: '',
          what: 'Next release: two tests, then a release note.',
          queueFrom: ['others', 'Jordan Lane', { ver: PH }],
          waitsOn: SPRINT,
          needs: ['5898|Test|Jordan', '14801|Test|Jordan']
        },
        {
          id: 'nr-daniel-m02b', who: 'Daniel', when: 'first', mins: '',
          what: `Next release: the ${REL} test, then the page.`,
          why: 'On a pass, move its Merge task to Ready to Start; Joe completes it from Wed 4 Nov.',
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
          id: 'nr-pinder-m02b', who: 'Pinder', when: 'first', mins: '',
          what: 'Next release: the preliminary tests, then a page. Two tests wait on reviews.',
          why: 'Upgrade the test database first on SchemaChange cards. The WAS tray-picking tests wait on Neil\'s review, which he resumes today.',
          queueFrom: ['others', 'David Pinder', { ver: PH }],
          waitRows: { 21204: JOE_WED('his review comes first') },
          rowNotes: { 22110: 'Neil\'s review is in progress' },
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
          id: 'p5-notes-m02b', who: 'Rupert', mins: '−11 · 30m',
          what: 'Docs-only, version-bump, pipeline and tooling pull requests, for whoever merges docs. Each needs only a glance.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3768)} <span class='c'>#${W(21204)}</span> Docs: the −3 Support Maintenance channel suppression note (into 1119)`,
            `${P(3773)} <span class='c'>#${W(22865)}</span> Docs: accounts export NONE-nominal and zero-value note (into 1118)`,
            `${P(3781)} <span class='c'>#${W(22452)}</span> Docs: merging branches that each rebuilt the ncompass.api tarball (into 1119)`,
            `${P(3674)} ${P(3675)} ${P(3676)} Pipeline: batch CI runs per release branch (1119, 1120, 1121) <em>no card</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps <em>both CONFLICT</em>`,
            `${P(3572)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency <em>3574 and 3575 CONFLICT</em>`
          ],
          waitsOn: SPRINT
        },
        {
          id: 'p5-old-m02b', who: 'Rupert', mins: '−3 · to decide',
          what: 'The three oldest pull requests, two of them in conflict.',
          queueFrom: NONE,
          queueAppend: [
            `${P(2058)} Arnie → releases/1112 <em>Jan 2025</em>`,
            `${P(2925)} <span class='c'>#${W(14624)}</span> Amazon new orders endpoint → releases/1121 <em>CONFLICTS</em>`,
            `${P(3004)} <span class='c'>#${W(17140)}</span> EWS auth change → releases/1116 <em>CONFLICTS · superseded by 21405</em>`
          ],
          waitsOn: SPRINT
        }
      ]
    }
  ],
  decisions: [
    {
      q: `Ship 11.18 on Monday without Jordan's three Sync Tool cards (${W(15446)}, ${W(20289)}, ${W(21265)}) and the open documentation pages?`,
      c: `The NCompass build needs only ${W(20066)}, ${W(21183)} and ${W(15210)}, plus the WaS and NCM fix ${W(22909)}; all can finish on Monday if the tests pass. Jordan's three are Sync Tool pull requests (two into releases/51.11.18, ${W(21265)} into the 20839 feature branch), about 10 hours of testing, and Jordan is on the sprint. ${docsN} pages are open (${docsList}); the 27 Oct question on whether pages may follow the release is still open. Options: ship the NCompass build and let these follow (the Sync Tool cards in their own Sync Tool release); give Jordan's tests to David after his 11.18 retests (about 1½ days at his pace); or hold 11.18 until they pass, after the sprint. The page keeps Jordan's tests on his Monday list and plans the NCompass merges regardless.`
    },
    {
      q: `${W(23350)} (publishing releases to WebUpdate from a pipeline) was completed into 1119 on Friday before its test, and its review and test, and ${W(23351)}'s review, have nobody assigned. Who reviews and tests them?`,
      c: `PR 3852 was completed at 15:47 on Friday; Paul opened a follow-up, PR 3858 into 1119, on Saturday. Test 23354 and Code Reviews 23353 and 23357 are unassigned; 23351's test is David's. Joe is on the sprint on Monday, Tuesday and Thursday, so "Joe reviews" now means Wednesday 4 Nov at the earliest. Options: Joe reviews and David tests both from Wednesday; Neil reviews instead; you keep both and close them yourself as internal tooling. The page leaves them with nobody.`
    },
    {
      q: `16934's merge is held until 16933's test passes. That hold expired on 31 Oct with the test still To Do. Keep holding it?`,
      c: `Both cards share PR 3308. David's Test 19930 on ${W(16933)} is To Do, and both Merge tasks (21919, 21920) are Ian's. Ian is in on Monday as a one-off; after his 11.18 work he can hand the test to David, so it could pass and release both merges this week. Keeping the hold costs nothing until the test is readied; dropping it lets 16934's merge go ahead on its own, which would carry 16933's untested change with it. The page keeps the hold.`
    },
    {
      q: `${W(19744)} Reliant Stream export failed Ben's test on Friday, and the fix task 23375 is Joe's, To Do. Joe is on the sprint until Wednesday: leave it with him, or move it?`,
      c: `Ben raised task 23375 To Do at 14:07 on Friday, so it is on nobody's list. Joe is on the Service Job Website sprint on Monday, Tuesday and Thursday, so with him it waits until Wednesday 4 Nov. Ben, who retests it, is on the sprint too, so a fix on Monday could not be retested before Wednesday either. Moving it to Neil or Ian would put it after their 11.18 work. Duncan's query on the card (23296) is still open. The page leaves it with Joe, waiting until Wed 4 Nov.`
    }
  ],
  footer: `Plan for Monday 2 Nov 2026, rebuilt on Saturday 31 Oct at about ${BUILT} after two changes: 11.18 ships on Monday, and Joe, Rupert, Ben and Jordan are on the Service Job Website sprint on 2, 3 and 5 Nov. Read from Azure DevOps at about 13:20: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.21 and Next release, and ${TASKS.length.toLocaleString('en-GB')} open child tasks, ${mergeTasks.length} of them Merge tasks on those cards (${readyMerges.length} ready). Order: 11.18 first; then a release number, then Reliant, Smiths, BAW and Allens cards with a pull request and no release, then cards with a Service Job number, then the rest; Priority inside each. Each running order is numbered over what that person can move now; work waiting on someone else, or on the sprint, is folded under "Waiting on others". "Merged" means a completed pull request into a release branch. Ticks are not used as evidence of progress; the board is.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min (' + relMins + ' release-numbered = ' + days(relMins) + ' days at ' + PACE + '/day); 11.17 ' + v17.length + ' · 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ') · 11.19 ' + v19.length + ' · 11.20 ' + v20.length + ' · Next ' + vNext.length);
console.log(`merge tasks open: ${mergeTasks.length} (To Do ${mergeBy('To Do')}, Ready ${mergeBy('Ready to Start')}, In Progress ${mergeBy('In Progress')}) · holders ${holderList} · ready ${readyMerges.map(x => x.card).join(',') || 'none'} · Ian 11.18 waiting ${ian18Wait.map(x => x.card).join(',')}`);
console.log(`train: ${train.map(s => `${s.from}->${s.to} ${s.n} commits, conflicts ${s.files.join(', ') || 'none'}`).join(' · ')} · schema ${RR.digits.map(d => `${d} ${sch[d]}`).join(' ')} · docs ${docsN} (${docsList})`);
