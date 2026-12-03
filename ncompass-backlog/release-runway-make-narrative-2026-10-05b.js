// Monday 5 Oct, rebuilt mid-afternoon under the new standing order (Rupert, 5 Oct 14:00):
//   finish 11.17, then 11.18; within a release the work already merged comes first; then schema changes;
//   then Reliant / BAW / Smiths (one group); then cards with a Service Job Number; then Priority.
// Called-out cards (EWS 21405, 21820) stay on top. Lanes follow the releases. The queues are already
// sorted by export-plan.ps1's rank; the items here pull slices of them (queueFrom) and add the why.
// Ian works Wed-Fri: no items, no chip, and nothing waits on him today.
// Every hand-written claim carries `needs`, which build.js checks against this afternoon's open-tasks.json.
const fs = require('fs');
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const W = n => `<span class='id wi'>${n}</span>`;
const P = n => `<span class='id pr'>${n}</span>`;
const ST = n => `<span class='id pr st'>${n}</span>`;      // Sync Tool repo PR
const REL = "<span class='tag tag-reliant'>Reliant</span>";
const BAW = "<span class='tag tag-baw'>BAW</span>";
const SMI = "<span class='tag tag-smiths'>Smiths</span>";
const NONE = ['david', null, { card: -1 }];                  // an empty source: hand-written rows only

const PACE = 625;   // David: estimated minutes of tests closed per working day, 24 Sep - 2 Oct (actuals.ps1)
const D = readJson('plan-data.json');
const readyMins = D.davidTests.filter(t => !t.blocked).reduce((s, t) => s + (t.mins || 0), 0);
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const BUILT = process.argv[2] || '14:30';
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State']));
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const v18 = openCards.filter(c => c.fields['Custom.CodingVersion'] === '11.18');
const notStarted = v18.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
const byState = {};
for (const c of notStarted) byState[c.fields['System.State']] = (byState[c.fields['System.State']] || 0) + 1;
const stateList = Object.entries(byState).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s === 'Queries' ? 'in Queries' : s}`).join(', ');
const conflicts = D.prs.filter(p => p.merge === 'conflicts').length;
const v17 = openCards.filter(c => c.fields['Custom.CodingVersion'] === '11.17');
const mergedOf = new Map(); for (const l of [D.davidTests, ...Object.values(D.reviews), ...Object.values(D.others), D.rnOnly]) for (const r of l) mergedOf.set(r.card, r.merged);
const jordan1117 = (D.others['Jordan Lane'] || []).filter(x => x.kind === 'Test' && x.ver === '11.17').reduce((s, x) => s + (x.mins || 0), 0);

const people = [
  { key: 'Neil', label: 'Neil' }, { key: 'Joe', label: 'Joe' }, { key: 'David', label: 'David' }, { key: 'Rupert', label: 'Rupert' },
  { key: 'Jordan', label: 'Jordan' }, { key: 'Daniel', label: 'Daniel' }, { key: 'Duncan', label: 'Duncan' }, { key: 'Chris', label: 'Chris W' },
  { key: 'Christopher', label: 'Chris Li' }, { key: 'Sam', label: 'Sam' }, { key: 'Ben', label: 'Ben' }, { key: 'Harrison', label: 'Harrison' },
  { key: 'Pinder', label: 'David P', small: true }
];

const N = {
  titleDate: '',
  planDate: '2026-10-05',
  mastDate: `Mon 5 Oct · rebuilt ${BUILT} under the new standing order · Ian is off until Wednesday`,
  thesis: `<strong>The order has changed.</strong> Finish 11.17, then 11.18; within a release, the work whose code is already merged comes first, then schema changes, then Reliant, BAW and Smiths cards, then cards with a Service Job number. Every list below is sorted that way, and each row says why it sits where it does (<b>merged</b>, <b>schema</b>, SJ). Two cards stay called out above it: <strong>EWS (21405)</strong>, which David started this morning, and <strong>21820</strong>, Friday's Reliant import, which Joe reviews after a merge-up that has grown to 30 commits and three conflicts since 09:00. 11.17 has ${v17.length} cards left: Ian's four reviews wait until Wednesday, so today it is tests for Jordan, Daniel, Duncan, Chris W and Sam, and documentation.`,
  people,
  ownerLabel: { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' },
  releaseNote: `David's estimates run high: over the last seven working days he closed about ${PACE} estimated minutes of tests a day — read his hours at roughly 1.4× faster. The release table counts only; the lists below carry the new order.`,
  notes: {
    Neil: 'Two hours left today. The new order puts 20238 (11.18) ahead of your BAW 11.19 reviews — it is a five-hour review, so start it and carry on tomorrow. 21167 and 19970 have waited since Wednesday: if something blocks them, raise it as a task.',
    Joe: 'The merge-up first — 30 commits, three conflicts, and 1120 is a schema step behind 1119. Then 21820, carried from Friday. Then 21096 and 21619 (both BAW, both ten-to-forty-five-minute reviews), 18610, and the merges as tests pass.',
    David: 'Carry on with EWS. Then 11.18, merged work first: 21592, 19098 and 21183, then 21171 and 21343. Break off for 21820 when Joe\'s review is done. 11.19 and 11.20 come after every 11.18 test. Please put the actual minutes in your closing comment: 4 of your last 105 tests have them.',
    Rupert: '14196 first — its code merged on Friday and only your encryption answer and the note are left. Then 21820\'s note once David has tested it, 21517 to close, your two 11.18 codings, 21749\'s review, and the 11.19 notes and guides.',
    Jordan: `11.17 first: 14698 (its code is in 1117; PR 3500 adds to it), 21369 and 15446 — ${Math.round(jordan1117 / 60)} hours. Then 20192 and 14913 in 11.18.`,
    Daniel: '11.17 first: 16310\'s test, then its documentation and three more pages. Then 11.18: 20653 and 17831 (both merged), 14731 Reliant (ninth working day ready), and three pages.',
    Duncan: '11.17 first: 18568\'s test (in progress) and four Reliant pages. Then 11.18: 18620 and 19744 (in progress) and six pages. 21472\'s question for David is in the 11.19 lane — it has waited since Wednesday.',
    Chris: '11.17 only: 18066\'s Reliant test, then 20260\'s documentation. 19065\'s test is yours once Ian reviews it on Wednesday.',
    Christopher: '11.18: the Shopify GraphQL sync (19568, a Sync Tool card) then 19860, then 14913\'s documentation.',
    Sam: '11.17 first: 18998\'s test (read the query first — its review has no reviewer) and two pages. Then 11.18: Pacifica\'s file format — David\'s test of 18435 has waited on it since Wednesday — and 18639\'s page.',
    Ben: '11.17 first: 16209 (Smiths) and 19760 documentation. Then 11.18: 20096\'s test (merged) and five pages. 21582\'s import is now 21820, a Reliant card you own.',
    Pinder: '21713\'s test (11.18, merged). And 21723\'s "Orders Not being flagged" is still assigned to you — if it is a defect, it needs to go to Joe.',
    Harrison: 'One documentation task, 21618 (BAW, 11.19).'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his pace · EWS, then 11.18 merged work first`, bind: true },
    { who: 'Joe', label: 'Joe', n: '30', what: 'commits to merge up, three conflicts, 1120 a schema step behind · then 21820 and two BAW reviews', bind: true },
    { who: 'Neil', label: 'Neil', n: '2 h', what: 'left today · 20238 (11.18, 5 h) now outranks the BAW 11.19 reviews · two of those carry reminders', bind: true },
    { who: 'Rupert', label: '11.17', n: String(v17.length), what: `cards left · ${v17.filter(c => mergedOf.get(c.id)).length} with code merged (tests and pages) · 4 reviews wait for Ian on Wednesday` },
    { who: 'Rupert', label: 'Blockers', n: '3', what: 'raised as tasks a tester waits on: Duncan 21472 · Sam 18435 (both since Wednesday 30 Sep) — and 21171\'s test is Ready with no code to test' }
  ],
  steering: [
    '<b>New standing order (applied to every list)</b> — 11.17 → 11.18 → 11.19 → 11.20; within a release, cards whose code is merged first; then cards with a schema change; then Reliant, BAW and Smiths (one group); then cards with a Service Job number; then Priority; then shortest first. Replaces Reliant → BAW → version → Priority.',
    '<b>Applied, flagged</b> — two cards stay above the order: 21405 (EWS), which David started this morning, and 21820 (Field Call Import), the Reliant card Friday\'s 21582 became. Joe reviews 21820 after the merge-up; David breaks off EWS to test it.',
    '<b>Applied</b> — "merged" means a completed pull request into a release branch (NCompass, Sync Tool, WaS or NCM) with no pull request still open into the card\'s own release. "Schema" is the SchemaChange tag — applied today to 21 cards whose commits reserve a schema step; 24 cards carry it. Smiths is a tag too; no open card has it yet (16209 is matched on its title).',
    '<b>Applied</b> — working pattern: Ian is off until Wednesday, so his reviews (21814, the Magento pair, 21479, 19065, 18939, the 3603 cluster) wait, and nothing below depends on them. Neil is in until 16:30, David and Joe until 17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day.`,
    '<b>Expired</b> — this morning\'s plan (Sunday evening\'s build). Done by 14:15: David closed 21737, 21290, 20718 and 20528 and started EWS; Neil reviewed 21737 and 21290, closed the 20062 recoding and the 20009 send-backs; Joe reviewed 21343 and 19108 and merged 21592, 18895, 21737 and 20062; eight cards Done. Not done: the merge-up (it was two commits at 09:00; it is 30 now), 21820\'s review.',
    '<b>Since Sunday evening</b> — fifteen 11.19 cards moved to 11.20 and seven cards left 11.17–11.20 (19262, 19948, 19952, 20818, 20866, 21225, 14597); six joined (21814 in 11.17; 18610, 21479, 21592, 21619 in 11.18; 21333 in 11.19). Eleven more pull requests now conflict, most of them the re-targeted 11.20 ones.',
    `<b>New flags</b> — the train: 1118 is 12 commits ahead of 1119 (conflicts in PriceService_NCompass.vb and a notes file), 1119 is 18 ahead of 1120 (one conflict), and 1119 carries schema 6361 while 1120 reads 6360. ${conflicts} pull requests conflict. 21171's test is Ready with no pull request and no commit on the branch (decision 1). 21343's fix is Joe's direct commit on 1118 this morning, so it shows as not merged.`,
    '<b>Carried</b> — the Agreement Wizard deferral (Ian is off); 18998\'s review has no reviewer (decision 2); 21582\'s Part 2 has no card (decision 3); 15210 still carries Coding Version 11.14 (decision 5).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'Called out: EWS and 21820 — and a train three conflicts behind',
      sub: 'These sit above the new order. The merge-up is first for Joe because nothing on 1119 or 1120 is shipping the morning\'s merges, and 1120 is a schema step behind 1119.',
      items: [
        {
          id: 'p0-joe-train-t05b', who: 'Joe', when: 'now', mins: '~1 h',
          what: `Merge <span class='id'>releases/1118</span> → 1119 (12 commits, <strong>two conflicts</strong>), then 1119 → 1120 (18 commits, <strong>one conflict</strong>).`,
          why: 'At 09:00 this was two notes commits. This morning\'s merges (21592, 18895, 21737, Joe\'s 21829 fix) are on 1118 only, and Neil\'s 20062 and 20009 merges plus a schema step (1119 reads 6361) are on 1119 only, so 1120 reads 6360 and misses it. Conflicts: <span class=\'id\'>Libraries/NCompassLib/PriceService_NCompass.vb</span> and <span class=\'id\'>NCompass.System/NCompass/CLAUDE.md</span> on the first step (keep both sides of the notes file); <span class=\'id\'>frmReturnToSupplierCredits.Designer.vb</span> on the second — Neil\'s 20009 layout work, so check it with him before 16:30.'
        },
        {
          id: 'p0-joe-21820', who: 'Joe', when: 'then', mins: 'review',
          what: `<strong>Called out:</strong> review ${REL} ${W(21820)} — Field Call Import (PR ${P(3630)}, Cocoder's draft). Then merge it as soon as David passes it.`,
          why: 'The IMPs asked on Friday for 21582 to be over the line; you moved its import to this card and Cocoder built it that evening, with seven confirm-or-change questions on the card ("fine as built" answers any). The PR merges cleanly into releases/1118.',
          needs: ['21820|Code Review|Joe', '21820|Test|David']
        },
        {
          id: 'p3-david-ews', who: 'David', when: 'now', mins: 'in progress',
          what: `<strong>Called out:</strong> carry on with ${W(21405)} — EWS → Graph. You started it this morning.`,
          why: 'Exchange Online has blocked EWS since Thursday. Its code is PR 3578, still a draft into releases/1118 — Joe merges it when you pass it. Break off for 21820 when Joe\'s review is done.',
          needs: ['21405|Test|David', '21405|Merge|Joe']
        },
        {
          id: 'p0-david-21820', who: 'David', when: 'when Joe\'s review is done', whenCls: 'soft', mins: 'test',
          what: `<strong>Called out:</strong> test ${REL} ${W(21820)} — Field Call Import — as soon as Joe's review is done.`,
          why: 'The card\'s Notes for Testing set up a Manual feed in the new Field Call Import category and run a CSV through it. No test estimate on the card.',
          needs: ['21820|Test|David']
        },
        {
          id: 'p0-rupert-21820rn', who: 'Rupert', when: 'after David\'s test', whenCls: 'soft', mins: 'note',
          what: `21820's release note, so the card is over the line when Joe merges it.`,
          needs: ['21820|Update release notes|Rupert']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: `11.17 — finish it: ${v17.length} cards`,
      sub: `Code already merged first (${v17.filter(c => mergedOf.get(c.id)).length} cards: tests for Daniel and Duncan, the rest documentation), then the work still in flight. Ian holds four of its reviews (21814, 21195, 20839 and the Sync Tool build) and is off until Wednesday. Within each list: Reliant, BAW and Smiths cards, then cards with a Service Job number.`,
      items: [
        {
          id: 'p1-jordan-1117-t05', who: 'Jordan', when: 'first', mins: `${jordan1117}m`,
          what: 'Your three 11.17 tests — in the new order.',
          why: '14698\'s code is in 1117 (PR 3229) and PR 3500 is a live follow-up; Joe merges it after you. 21369 is a Sync Tool card — test on the Sync Tool build of PR 3569, and Joe merges after you. 15446 has no pull request: check what to test on before starting.',
          queueFrom: ['others', 'Jordan Lane', { ver: '11.17' }],
          needs: ['14698|Test|Jordan', '21369|Test|Jordan', '15446|Test|Jordan']
        },
        {
          id: 'p1-daniel-1117-t05', who: 'Daniel', when: 'first', mins: '90m + 4 pages',
          what: `Your 11.17 work — 16310's test first (its code is in 1117), then its documentation and three more pages.`,
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.17' }],
          needs: ['16310|Test|Daniel', '16310|Documentation|Daniel', '1523|Documentation|Daniel']
        },
        {
          id: 'p1-duncan-1117-t05', who: 'Duncan', when: 'first', mins: '300m + 5 pages',
          what: `Your 11.17 work — ${REL} 18568's test (in progress) first, then its documentation and four more pages, three of them Reliant.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.17' }],
          needs: ['18568|Test|Duncan', '18679|Documentation|Duncan', '18445|Documentation|Duncan']
        },
        {
          id: 'p1-chris-1117-t05', who: 'Chris', when: 'first', mins: '300m + 1 page',
          what: `Your 11.17 work — ${REL} 18066's test (Sync Tool PR ${ST(3428)}) then 20260's documentation.`,
          why: '18066 is a Sync Tool card: test on the Sync Tool build. 20260\'s code is merged (Sync Tool PR 3375).',
          queueFrom: ['others', 'Chris Weeks', { ver: '11.17' }],
          needs: ['18066|Test|Chris', '20260|Documentation|Chris']
        },
        {
          id: 'p1-sam-1117-t05', who: 'Sam', when: 'first', mins: '60m + 2 pages',
          what: `Your 11.17 work — 18998's test, then two pages (17719, 18745; both merged).`,
          why: '18998 is in Queries and its Code Review task has no reviewer (decision 2): read the query on the card before spending the 60 minutes.',
          queueFrom: ['others', 'Sam Newsome', { ver: '11.17' }],
          needs: ['18998|Test|Sam', '18998|Code Review|', '17719|Documentation|Sam']
        },
        {
          id: 'p1-ben-1117-t05', who: 'Ben', when: 'first', mins: '2 pages',
          what: `Your 11.17 work — ${SMI} 16209's documentation (Smiths TV: email the customer when an item comes off back order), then 19760 (Kit Products).`,
          queueFrom: ['others', 'Ben Barter', { ver: '11.17' }],
          needs: ['16209|Documentation|Ben', '19760|Documentation|Ben']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: `11.18 — then finish this: ${v18.length} cards`,
      sub: `Merged code first: David's 21592, 19098 and 21183; Daniel's 20653 and 17831; Duncan's 18620; Ben's 20096; Jordan's 20192; Pinder's 21713 — and ${v18.filter(c => mergedOf.get(c.id) && TASKS.filter(t => t.fields['System.Parent'] === c.id).every(t => /^(Documentation|Update release notes|Update Procedure)/.test(t.fields['System.Title']))).length} cards that need only documentation or a note. Then the work in flight. Ian's six 11.18 reviews wait for Wednesday.`,
      items: [
        {
          id: 'p2-david-1118-t05', who: 'David', when: 'then', mins: '450m',
          what: 'Then 11.18 — merged code first.',
          why: '21592 merged at 12:22 today (PR 3638, 30 minutes). 19098\'s test was moved to Ready this morning; its code merged on 25 Sep. 21183 merged on 23 Sep. Then the two not yet merged: 21171 is Ready but the card has no pull request and no commit on the branch — check what to test on (decision 1); 21343\'s fix is Joe\'s direct commit on 1118 this morning (PR 3631 is still open), so ask him which build carries it.',
          queueFrom: ['david', null, { ver: '11.18' }], exclude: [21405],
          needs: ['21592|Test|David', '19098|Test|David', '21183|Test|David', '21171|Test|David', '21343|Test|David']
        },
        {
          id: 'p2-joe-1118-t05', who: 'Joe', when: 'then', mins: '235m',
          what: `Then your 11.18 reviews — ${BAW} 21096 and ${BAW} 21619 first (both have Service Job numbers), then 18610.`,
          why: 'All three are Cocoder drafts from this weekend into releases/1118: 21096 is a ten-minute review, 21619 forty-five, 18610 three hours. David\'s tests are To Do behind them.',
          queueFrom: ['reviews', 'Joe', { ver: '11.18' }], exclude: [21820],
          needs: ['21096|Code Review|Joe', '21619|Code Review|Joe', '18610|Code Review|Joe']
        },
        {
          id: 'p2-neil-20238', who: 'Neil', when: 'now', mins: '300m',
          what: `Review ${W(20238)} — HR Overtime: manager-approved overtime is invisible to HR (PR ${P(3368)}). 11.18.`,
          why: 'Under the new order an 11.18 review comes before your BAW 11.19 ones, and this is the only 11.18 review you hold. It is estimated at five hours and you have two left today: start it, and the 11.19 lane picks up tomorrow. David\'s test is To Do behind it.',
          needs: ['20238|Code Review|Neil', '20238|Test|David']
        },
        {
          id: 'p2-pinder-t05', who: 'Pinder', when: 'first', mins: '60m',
          what: `Test ${W(21713)} — Support Maintenance defects (merged on 30 Sep). And on ${W(21723)}: the <em>Orders Not being flagged</em> task you raised on Thursday is still assigned to you — if it is a defect, move it to Joe, whose card it is, so it gets fixed.`,
          queueFrom: ['others', 'David Pinder', {}],
          needs: ['21713|Test|David P', '21723|Orders Not|David P']
        },
        {
          id: 'p2-daniel-1118-t05', who: 'Daniel', when: 'then', mins: '720m + 3 pages',
          what: `Then 11.18 — 20653 and 17831 (both merged) before ${REL} 14731, then three pages.`,
          why: '14731 is Reliant but its code is still a draft (PR 3521, Joe merges after you) — merged work comes first under the new order. It is on its ninth working day ready; test on B&Q staging as David noted on 25 Sep.',
          queueFrom: ['others', 'Daniel Hudson', { ver: '11.18' }],
          needs: ['20653|Test|Daniel', '17831|Test|Daniel', '14731|Test|Daniel', '21222|Documentation|Daniel']
        },
        {
          id: 'p2-duncan-1118-t05', who: 'Duncan', when: 'then', mins: '480m + 6 pages',
          what: `Then 11.18 — ${REL} 18620 (merged, in progress) before ${REL} 19744 (still a draft, in progress), then six pages: 18620, 18895, 20838, 21677, 20272 and 19744.`,
          queueFrom: ['others', 'Duncan Shaw', { ver: '11.18' }],
          needs: ['18620|Test|Duncan', '19744|Test|Duncan', '18895|Documentation|Duncan', '21677|Documentation|Duncan']
        },
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'then', mins: 'reply + 1 page',
          what: `Then 11.18 — confirm the file format with Pacifica on ${BAW} ${W(18435)} (David's test has waited on it since Wednesday 30 Sep), then 18639's page.`,
          queueFrom: ['others', 'Sam Newsome', { ver: '11.18' }],
          needs: ['18435|Confirm file|Sam', '18435|Test|David', '18639|Documentation|Sam']
        },
        {
          id: 'p2-ben-1118-t05', who: 'Ben', when: 'then', mins: '60m + 5 pages',
          what: `Then 11.18 — 20096's test (merged), then five pages.`,
          queueFrom: ['others', 'Ben Barter', { ver: '11.18' }],
          needs: ['20096|Test|Ben', '18225|Documentation|Ben']
        },
        {
          id: 'p2-jordan-1118-t05', who: 'Jordan', when: 'then', mins: '600m',
          what: `Then 11.18 — 20192 (merged) before 14913 (Sync Tool PR ${ST(3501)}, still open).`,
          queueFrom: ['others', 'Jordan Lane', { ver: '11.18' }],
          needs: ['20192|Test|Jordan', '14913|Test|Jordan']
        },
        {
          id: 'p1-chrisli-shopify', who: 'Christopher', when: 'first', mins: '600m + 1 page',
          what: `Test the Shopify GraphQL sync — ${W(19568)} (Sync Tool PR ${ST(3614)}), then ${W(19860)}, the NCompass half; then 14913's documentation.`,
          why: 'Ian handed 19568\'s test to you on 30 Sep after his review; it is a Sync Tool card — PR 3614 into releases/51.11.18 — and the card\'s Notes for Testing has the steps, including the one-shot smoke run. 19860\'s code (PR 3298) is only on feature/1118-Updated-Webview2-10-2026, so ask Joe which NCompass build carries it before testing the NCompass-managed token mode.',
          queueFrom: ['others', 'Christopher Li', {}],
          needs: ['19568|Test|Christopher', '19860|Test|Christopher', '14913|Documentation|Christopher']
        },
        {
          id: 'p3-rupert-14196', who: 'Rupert', when: 'first', mins: 'answer + note',
          what: `${W(14196)} Support Notes — its code merged on Friday (PR ${P(3559)}) and David passed it; your encryption review (Ian's question) and the release note are all that is left.`,
          needs: ['14196|RHW|Rupert', '14196|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-close-t05', who: 'Rupert', mins: '1 card',
          what: `Close ${W(21517)} — Project Tasks: tested, merged, note drafted.`,
          queueFrom: ['rn', null, { ver: '11.18' }],
          needs: ['21517|Update release notes|Rupert']
        },
        {
          id: 'p2-rupert-coding-t05', who: 'Rupert', mins: '2 codings',
          what: `Your own 11.18 coding — ${W(20578)} ARNIE (three draft PRs) and ${W(20661)} Similar Service Jobs (PR ${P(3442)}). Both have their Code Review task unassigned.`,
          why: 'Under the new order they are 11.18 work in flight; naming a reviewer is what moves them.',
          needs: ['20578|Coding|Rupert', '20661|Coding|Rupert', '20578|Code Review|', '20661|Code Review|']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.19 and 11.20 — after that',
      sub: 'The same order inside each release: merged first (David\'s 20062 and 20009, both BAW, merged this morning), then schema, then customer, then Service Job. Neil\'s two BAW reviews carry reminders. Fifteen cards moved from 11.19 to 11.20 this morning, and eleven of their pull requests now conflict.',
      items: [
        {
          id: 'p3-david-later-t05', who: 'David', when: 'then', mins: '',
          what: 'Then 11.19 and 11.20 — merged code first.',
          why: '20062 and 20009 (both BAW) merged into 1119 this morning after Neil\'s recoding and send-back fixes. 18296 is listed but blocked — its review and coding are still open. 13613 and 14082 moved to 11.20 and their pull requests now conflict: test on the feature builds.',
          queueFrom: ['david', null, { ver: ['11.19', '11.20'] }],
          needs: ['20062|Test|David', '20009|Test|David']
        },
        {
          id: 'p1-david-21472', who: 'David', when: 'when Duncan answers', whenCls: 'soft', mins: '180m',
          what: `${W(21472)} — Stock Move for Bins (11.19), once Duncan has answered.`,
          why: 'Its code is in 1119 (PR 3596). Your test is To Do behind Duncan\'s <em>Verify expected behaviour</em>, open since 30 Sep.',
          needs: ['21472|Test|David', '21472|Verify|Duncan']
        },
        {
          id: 'p1-duncan-21472', who: 'Duncan', when: 'today', mins: 'answer',
          what: `Verify the expected behaviour on ${W(21472)} — Stock Move for Bins (11.19). David's test has waited on your answer since Wednesday 30 Sep. Its documentation is yours too.`,
          needs: ['21472|Verify|Duncan', '21472|Documentation|Duncan']
        },
        {
          id: 'p3-neil-later-t05', who: 'Neil', when: 'tomorrow', whenCls: 'soft', mins: '',
          what: 'Your 11.19 and 11.20 reviews — in the new order.',
          why: '14780 carries the SchemaChange tag and a Service Job number, so it leads. 21708 (BAW, Service Job) is Cocoder\'s build of the Delivered Goods report you answered on Friday. 21167 and 19970 (BAW) have waited since 30 Sep. The Anywhere Projects chain stays bottom-up: 3336 first, then 3341 → 3342 → 3343 → 3344. 20619, 20620 and 20034 moved to 11.20 and now conflict.',
          queueFrom: ['reviews', 'Neil', { ver: ['11.19', '11.20'] }],
          needs: ['14780|Code Review|Neil', '21708|Code Review|Neil', '21167|Code Review|Neil', '19970|Code Review|Neil']
        },
        {
          id: 'p3-joe-later-t05', who: 'Joe', mins: '',
          what: 'Your 11.19 and 11.20 reviews.',
          why: '19054 and 18990 are BAW (11.19); 19861 (11.20) has waited since 30 Sep. Then the merges as tests pass.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20'] }],
          needs: ['19054|Code Review|Joe', '18990|Code Review|Joe', '19861|Code Review|Joe']
        },
        {
          id: 'p3-joe-merges-t05', who: 'Joe', when: 'as each test passes', whenCls: 'soft', mins: '8 merges',
          what: 'Merges waiting on testers — each one is your task, To Do until its test passes.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3578)} <span class='c'>#${W(21405)}</span> EWS → Graph migration <em>called out · after David · still a draft</em>`,
            `${P(3630)} <span class='c'>#${W(21820)}</span> ${REL} Field Call Import <em>called out · after David · still a draft</em>`,
            `${P(3500)} <span class='c'>#${W(14698)}</span> EPRL energy labels <em>11.17 · after Jordan</em>`,
            `${ST(3569)} <span class='c'>#${W(21369)}</span> Gift-card web sale import error <em>11.17 · Sync Tool · after Jordan</em>`,
            `${P(3521)} <span class='c'>#${W(14731)}</span> ${REL} Market Place Future Dates <em>11.18 · after Daniel · still a draft</em>`,
            `<span class='c'>#${W(14913)}</span> AF Thomas — Klarna payments through the sync tool <em>11.18 · after Jordan</em>`,
            `<span class='c'>#${W(19860)}</span> Shopify OAuth store registration <em>11.18 · after Christopher Li</em>`,
            `${P(3531)} <span class='c'>#${W(16004)}</span> Booth Scotland — field calls not re-ordering <em>11.20 · after David</em>`
          ],
          needs: ['21405|Merge|Joe', '14698|Merge|Joe', '21369|Merge|Joe', '14731|Merge|Joe', '14913|Merge|Joe', '19860|Merge|Joe', '16004|Merge|Joe']
        },
        {
          id: 'p4-rupert-21749', who: 'Rupert', mins: '15m',
          what: `Review ${W(21749)} — Supplier Products Report (PR ${P(3623)}, Cocoder's draft; 11.20, priority 1).`,
          needs: ['21749|Code Review|Rupert']
        },
        {
          id: 'p3-rupert-notes-t05', who: 'Rupert', mins: '3 cards',
          what: 'Three 11.19 cards need only your release note — all drafted, accept and close.',
          queueFrom: ['rn', null, { ver: '11.19' }]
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
          what: `Documentation — 21618 ${BAW}: the summary window on custom reports (11.19).`,
          needs: ['21618|Documentation|Harrison']
        }
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: `<strong>${D.prCount}</strong> active, <strong>${conflicts}</strong> in conflict — eleven of them since this morning's move of cards from 11.19 to 11.20 re-targeted their pull requests at releases/1120. Ian's fifteen Agreement Wizard pull requests wait for Wednesday.`,
      items: [
        {
          id: 'p5-stack', who: 'Neil', mins: '−5 · with the reviews',
          what: 'The task-detail chain — the same five PRs as your 11.19 list, here as the merge action.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3336)} <span class='c'>#${W(20104)}</span> Task detail page — base, into releases/1118`,
            `${P(3341)} <span class='c'>#${W(20125)}</span> Checklists — into feature/20104`,
            `${P(3342)} <span class='c'>#${W(20124)}</span> DevOps / Service Job linkage — into feature/20125`,
            `${P(3343)} <span class='c'>#${W(20126)}</span> Dependencies — into feature/20124`,
            `${P(3344)} <span class='c'>#${W(20105)}</span> Task notes and URL resources — into feature/20126 <em>SCHEMA</em>`
          ],
          needs: ['20104|Code Review|Neil', '20125|Code Review|Neil']
        },
        {
          id: 'p5-notes', who: 'Rupert', when: 'after each code PR', whenCls: 'soft', mins: '−7 · 20m',
          what: 'Repo-note, version-bump and tooling siblings — each merges on a glance once its code PR is approved. 14196\'s three can go now: its code merged on Friday.',
          queueFrom: NONE,
          queueAppend: [
            `${P(3560)} ${P(3561)} ${P(3562)} <span class='c'>#${W(14196)}</span> Support Notes — repo notes for 1117 / 1119 / 1120 <em>code merged 2 Oct, ready now</em>`,
            `${P(3591)} ${P(3592)} <span class='c'>#${W(20583)}</span> Anywhere version 11.19.0 / 11.20.0 bumps`,
            `${P(3567)} ${P(3572)} ${P(3573)} ${P(3574)} ${P(3575)} <span class='c'>#${W(20583)}</span> DevOps-Link — remove the az login dependency`
          ]
        },
        {
          id: 'p5-old', who: 'Rupert', mins: '−3 · to decide',
          what: 'The three ancient PRs — two in conflict since the 1118 merge.',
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
      q: '21171 — Stock Location History Salesperson (BAW, 11.18): what does David test?',
      c: 'Its Test task went Ready today, but the card has no pull request and no commit naming it on releases/1118, and it is still Queued for Sprint. Either the fix landed under another card (then say which build), or the test is not ready and should go back to To Do.'
    },
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. 11.17 cannot close with it open.'
    },
    {
      q: '21582\'s Part 2 — the export to Stream — is it still needed?',
      c: 'Joe removed 21582 on Friday, moving its import to 21820. Part 2 (the carrier column, a default service level, the Services or Service header, van registrations) went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526), with Duncan\'s test in progress.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. Under the new order they rank last within 11.18, but while they stay the release cannot close; moving the ones it does not need leaves the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: 'Move 15210 (Amazon Transparency) to 11.18?',
      c: 'Its PR 3616 targets releases/1118 and it now carries the SchemaChange tag, but the card\'s Coding Version is 11.14, so it appears in no release count and on no list here. David\'s test and Ben\'s documentation are ready on it.'
    }
  ],
  footer: `Rebuilt at ${BUILT} on Monday 5 Oct 2026 under the new standing order, from Azure DevOps and the repository read at 14:13–14:20: ${D.prCount} active pull requests (${conflicts} in conflict), ${openCards.length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks. "Merged" is a completed pull request into a release branch with none still open into the card's own release; "schema" is the SchemaChange tag; SJ is the card's Service Job number. Compared with Sunday 19:00: eight cards Done, six new, seven moved out of these releases, fifteen moved from 11.19 to 11.20. Ticks are not used as evidence of progress; the board is. "Ready" means the child task sits in Ready to Start; "unblocked" means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.17 ' + v17.length + ' cards; 11.18 ' + v18.length + ' (' + notStarted.length + ' not started: ' + stateList + ')');
