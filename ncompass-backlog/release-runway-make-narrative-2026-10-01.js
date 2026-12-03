// Thursday 1 Oct narrative, built from Wednesday's: unchanged items are copied by id (so their tick keys
// stay stable), changed ones are patched, finished ones are dropped, new ones are minted.
// Every hand-written claim carries `needs`, which build.js checks against tonight's open-tasks.json.
const fs = require('fs');
const M = JSON.parse(fs.readFileSync('narrative-2026-09-30.json', 'utf8'));
const byId = Object.fromEntries(M.lanes.flatMap(L => L.items).map(i => [i.id, i]));
const keep = (id, patch = {}) => {
  if (!byId[id]) throw new Error('no item ' + id + ' in Wednesday\'s narrative');
  const it = JSON.parse(JSON.stringify(byId[id]));
  for (const [k, v] of Object.entries(patch)) { if (v === undefined) delete it[k]; else it[k] = v; }
  return it;
};
const W = n => `<span class='id wi'>${n}</span>`;
const P = n => `<span class='id pr'>${n}</span>`;
const ST = n => `<span class='id pr st'>${n}</span>`;        // Sync Tool repo PR
const REL = "<span class='tag tag-reliant'>Reliant</span>";
const BAW = "<span class='tag tag-baw'>BAW</span>";
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

const PACE = 720;   // David: estimated minutes of tests closed per working day, 22-30 Sep (actuals.ps1)
const D = readJson('plan-data.json');
const readyMins = D.davidTests.filter(t => !t.blocked).reduce((s, t) => s + (t.mins || 0), 0);
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60) + ' hours';
const BUILT = process.argv[2] || '19:30';
const UPDATED = process.argv[3] || '';   // Thursday-morning update time: 21677 fast-tracked

// Jordan's 11.17 testing, for his header line
const jordan1117 = (D.others['Jordan Lane'] || []).filter(x => x.kind === 'Test' && x.ver === '11.17').reduce((s, x) => s + (x.mins || 0), 0);

// 11.18 cards nobody has started - the same test as build.js's release table
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const v18 = CARDS.filter(c => c.fields['Custom.CodingVersion'] === '11.18' && !['Done', 'Removed'].includes(c.fields['System.State']));
const notStarted = v18.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
const byState = {};
for (const c of notStarted) byState[c.fields['System.State']] = (byState[c.fields['System.State']] || 0) + 1;
const stateList = Object.entries(byState).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s === 'Queries' ? 'in Queries' : s}`).join(', ');

// Agreement Wizard PR rows: Wednesday's, with tonight's task and merge state
const prMerge = new Map(D.prs.map(p => [p.id, p.merge]));
const awRows = byId['p5-aw'].queueAppend.map(r => {
  const id = Number((r.match(/id pr'>(\d+)</) || [])[1]);
  let row = r.replace(/ <em>(task Done|NEEDS REBASE)<\/em>/g, '');
  if (prMerge.get(id) === 'conflicts') row += ' <em>NEEDS REBASE</em>';
  return row;
});

const people = M.people.filter(p => p.key !== 'Nathan').concat([{ key: 'Pinder', label: 'David P', small: true }]);

const N = {
  titleDate: '',
  planDate: '2026-10-01',   // stamps plan notes: a note belongs to one plan
  mastDate: `Thu 1 Oct · built Wed 30 Sep ${BUILT}${UPDATED ? ` · updated Thu ${UPDATED}: 21677 fast-tracked` : ''} · Exchange Online blocks EWS from today`,
  thesis: `<strong>21677 is fast-tracked today</strong>, at Sam's request: Joe reviews it first thing, David tests it as soon as the review is done, and Joe merges it. Wednesday closed <strong>seven cards</strong> and David closed ten tests — three of the four flagged cards are tested, and the fourth (21472) waits on Duncan, who now holds its question. <strong>From today Exchange Online blocks EWS</strong>: 21405 is David's first item, and the allow-list message is what keeps customers' email sweeps running today. <strong>The train went backwards</strong>: 1118 is 24 commits ahead of 1119 and conflicts in two field-call files, so 1119 and 1120 do not run schema steps 6353–6356 until it is merged. And the blockers are visible as tasks now: Sam, Duncan, Ben, Ian and Neil each hold something a tester waits on.`,
  people,
  ownerLabel: Object.assign({}, M.ownerLabel, { Pinder: 'David P' }),
  releaseNote: `David's estimates run high: over the last seven working days he closed about ${PACE} estimated minutes of tests a day — read his hours at roughly 1.6× faster.`,
  notes: {
    Neil: '20062\'s recoding first — David\'s BAW test waits on it. Then your two BAW reviews, 1345\'s recoding and the 11.19 chain. Joe may need you for the 1119 side of the train conflict.',
    Ian: '19098\'s check first — David\'s test waits on it. Then the Magento review, 11.18, the 11.19 run and the Agreement Wizard PRs.',
    Joe: '21677\'s review first — it is fast-tracked today, and you merge it as soon as David passes it. Then the merge-up — it now conflicts, so check the FieldCalls.vb side with Neil. Then 15221\'s send-back, 20725\'s review, and merges as tests pass.',
    David: 'EWS first — Exchange Online blocks it from today. Break off for 21677 as soon as Joe\'s review is done: it is fast-tracked today. Then 21472 when Duncan answers, the BAW re-tests, and straight down; no days, just the order. Please put the actual minutes in your closing comment: 6 of your last 102 tests have them.',
    Rupert: 'EWS first: today is the block — the customer message and the test prerequisites. Then close 21606, 14196\'s encryption answer and the User Guide reviews.',
    Jordan: `21369 first. You hold 11.17's critical path: your three ready tests are ${hours(jordan1117)}, and 21265's test (To Do) makes 16.`,
    Daniel: '14731 first — its seventh working day ready. Then 16310, then your 11.18 work.',
    Duncan: '21472\'s question first — David\'s test waits on it. Then your three Reliant tests and the documentation.',
    Chris: 'One Reliant 11.17 test, then one BAW documentation task. The Shopify testing is with Christopher Li.',
    Christopher: 'The Shopify GraphQL sync (19568) first, then 19860 — both handed to you for testing.',
    Sam: '21677 is fast-tracked today: Joe reviews it first thing and David tests it once the review is done. Pacifica\'s file format first — David\'s test of 18435 waits on it. Then the spec review, 20838\'s documentation and 18998.',
    Ben: '21582\'s query first — Joe\'s review waits on it. Then the three BAW queries.',
    Pinder: 'Two Support Maintenance tests — 21723 is already in progress.',
    Charlie: 'One documentation task.',
    Harrison: 'One spec review — the card cannot be coded until it is done. Then 21618\'s documentation.',
    Nicola: 'One documentation task, on a Reliant card.'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his recent pace · EWS first, 21677 as soon as Joe's review is done`, bind: true },
    { who: 'Joe', label: 'Joe', n: '21677', what: 'fast-tracked review first, merge after David\'s test · then the merge-up (24 commits, two conflicts) · then 15221\'s send-back', bind: true },
    { who: 'Neil', label: 'Neil', n: '2 + 19', what: 'two recodes David\'s tests wait on (20062, 1345) · then 19 reviews' },
    { who: 'Ian', label: 'Ian', n: String(D.reviews.Ian.length), what: 'reviews · 19098\'s check first · then the Agreement Wizard PRs' },
    { who: 'Rupert', label: 'Blockers', n: '6', what: 'raised as tasks a tester waits on: Sam 18435 · Duncan 21472 · Ben 21582 · Ian 19098 · Neil 20062, 1345' },
    { who: 'Rupert', label: 'Rupert', n: 'EWS', what: 'today is the block: the customer message · then 14196\'s encryption answer' }
  ],
  steering: [
    '<b>Applied</b> — Reliant → BAW → Coding Version ascending → Priority, to every queue. BAW-<em>tagged</em> cards rank as BAW.',
    '<b>Applied, flagged</b> — 21677 (BAW, Available From Date showing on multiple sales) is fast-tracked today, at Sam\'s request: Joe\'s review first, David\'s test as soon as it is done (he breaks off EWS for it), then Joe merges PR 3620. The merge-up moves to second on Joe\'s list.',
    '<b>Applied, flagged</b> — David\'s four flagged cards, then 21405 (EWS), to prioritise the BAW and EWS releases. Three of the four were tested on Wednesday and the fourth (21472) waits on Duncan, so EWS is now his first item.',
    '<b>Applied</b> — the Shopify GraphQL sync: Ian reviewed 19568 on Wednesday and handed its test to Christopher Li; 19860\'s test is his too.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day over the last seven working days.`,
    '<b>Applied</b> — working pattern: Neil 08:00–16:30 Mon–Thu, Ian 07:00–15:30 Wed–Fri, David and Joe 09:00–17:30 Mon–Fri. All four are in on Thursday; Neil is off on Friday.',
    '<b>Expired</b> — Wednesday\'s plan. Done: 21606, 20472 and 21222 tested; 19568, 15221 and 21472 reviewed; the 18944 and 20718 send-backs closed; ten tests closed by David and seven cards closed. Not done: the merge-up (the train went from 3 clean commits to 24 and two conflicts), the EWS test, and Neil\'s two BAW reviews.',
    '<b>New on the board</b> — blockers raised as tasks: 18435 → Sam (Pacifica file format), 21472 → Duncan (verify expected behaviour), 1345 and 20062 → Neil (recoding). With Ben\'s query on 21582 and Ian\'s check on 19098, each is first on its holder\'s list below.',
    '<b>Corrected</b> — the Shopify testing belongs to Christopher Li, not Chris Weeks: the pages of Tuesday evening and Wednesday put it on Chris W.',
    '<b>Lapsed, not re-asked</b> — the Agreement Wizard deferral. <b>Carried</b> — the Anywhere Projects cluster on 11.19 with PRs into releases/1118; 18620 Reliant back in test.',
    '<b>New flags</b> — the train regressed with conflicts (P0); Agreement Wizard PR 3353 now conflicts; 15210 (Amazon Transparency) is worked on 1118 but carries Coding Version 11.14 (decision 3); 18998\'s review still has no reviewer (decision 1).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'EWS is blocked from today, 21677 is fast-tracked, and the train went backwards',
      sub: 'The EWS item outranks everything because the date has arrived. 21677 is flagged to go through review, test and merge today, so its review is Joe\'s first item. The merge-up follows straight after: nothing on 1119 or 1120 runs the newest schema steps until it lands — and it got harder by waiting a day.',
      items: [
        {
          id: 'p0-rupert-ews-t01', who: 'Rupert', when: 'first thing', mins: 'admin',
          what: `EWS → Graph (${W(21405)}): Exchange Online blocks EWS from today.`,
          why: 'If the allow-list message has not gone to Exchange Online customers, it goes first: a site keeps its email sweeps today only if its tenant admin has allow-listed EWS (<em>EWSEnabled</em> plus app 0d518c0c… on the allow list). For David\'s test, now his first item: the Graph <em>Mail.*</em> delegated permissions on both app registrations (0d518c0c… and cb1726c9…) and a test tenant with EWS switched off and admin consent given. The card still has no comment about either.',
          needs: ['21405|Test|David']
        },
        {
          id: 'p0-joe-21677', who: 'Joe', when: '09:00', mins: '120m',
          what: `<strong>Fast-tracked today:</strong> review ${BAW} ${W(21677)} — Available From Date showing on multiple sales (PR ${P(3620)}, Cocoder's draft). Then merge it as soon as David passes it.`,
          why: 'Flagged to go through review, test and merge today, at Sam\'s request. It follows your answers to Cocoder\'s questions on 30 Sep (free PO stock dates every unallocated back order; allocated lines stop counting; the new CBO (u/a) and CPO (For Stock) columns; the Stock Due In allocation column). David\'s test goes to Ready when you finish. The PR is still a draft and merges cleanly into releases/1118. It also changes the free-stock figures sent to the website, apps and marketplace feeds, so read that part of the change with care.',
          needs: ['21677|Code Review|Joe', '21677|Test|David']
        },
        {
          id: 'p0-joe-train-t01', who: 'Joe', when: 'after 21677\'s review', whenCls: 'soft', mins: '~1 h',
          what: `Merge <span class='id'>releases/1118</span> → 1119 (24 commits, <strong>two conflicts</strong>), then 1119 → 1120 (10 commits, clean).`,
          why: 'Straight after 21677\'s review. On Tuesday evening this was three clean commits. Now <span class=\'id\'>FieldCalls.vb</span> conflicts — 1118 changed about 150 lines of it for 21713 and 21723 (Support Maintenance, your cards), 1119 about 370 through its own merges — and so does <span class=\'id\'>frmFieldCall.vb</span>; check the 1119 side with Neil. Until it lands, 1119 and 1120 do not run schema steps 6353–6356 (1118 reads 6357; 1119 and 1120 read 6353). Afterwards 1120 must read 6357, with 6353–6356 in order.'
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: 'Flagged priorities first, then Reliant, then BAW — across every release',
      sub: 'Flagged: David tests EWS first, then 21472 when Duncan answers; Christopher Li tests the Shopify GraphQL sync. Where someone holds a task that a tester waits on, it is first on their list. Reliant: 15221 came back from test to Joe again; 14731 is on its seventh day ready with Daniel.',
      items: [
        keep('p3-david-ews', {
          when: '09:00', mins: '480m',
          what: `<strong>${W(21405)} — EWS → Graph</strong>. Exchange Online blocks EWS from today.`,
          why: 'Flagged to prioritise the BAW and EWS releases, and now your first item: three of the four flagged cards were tested on Wednesday, and the fourth (21472) waits on Duncan. It needs a test M365 tenant with EWS switched off and the Graph permissions in Rupert\'s P0 item — if they are not in place when you start, carry on down the list and come back to it.'
        }),
        {
          id: 'p1-david-21677', who: 'David', when: 'when Joe\'s review is done (~11:00)', whenCls: 'soft', mins: '180m',
          what: `<strong>Fast-tracked today:</strong> test ${BAW} ${W(21677)} — Available From Date showing on multiple sales. Break off EWS for it as soon as Joe's review is done.`,
          why: 'Flagged to go through review, test and merge today, at Sam\'s request. Joe reviews PR 3620 from 09:00 (a 120-minute estimate); your test task goes to Ready when he finishes, and he merges once you pass it. The card\'s Notes for Testing has seven cases on an NCM11Demo/Bunny-style database, plus regression areas: delivery booking dates, free stock in the website, API and marketplace feeds, and the Stock Due In tab that 21606 also changed.',
          needs: ['21677|Test|David', '21677|Code Review|Joe']
        },
        {
          id: 'p1-david-21472', who: 'David', when: 'when Duncan answers', whenCls: 'soft', mins: '180m',
          what: `Then ${W(21472)} — Stock Move for Bins, the last of the four flagged cards, once Duncan has answered.`,
          why: 'Neil reviewed it on Wednesday and its code is in 1119 (PR 3596). Neil also raised <em>Verify expected behaviour</em> for Duncan, and your test is To Do behind it.',
          needs: ['21472|Test|David', '21472|Verify|Duncan']
        },
        {
          id: 'p1-chrisli-shopify', who: 'Christopher', when: 'first', mins: '600m',
          what: `Test the Shopify GraphQL sync — ${W(19568)} (Sync Tool PR ${ST(3614)}), then ${W(19860)}, the NCompass half.`,
          why: 'Flagged: you have capacity for it, and Ian handed 19568\'s test to you on Wednesday after his review. It is a Sync Tool card — PR 3614 into the Sync Tool\'s releases/51.11.18 — and the card\'s Notes for Testing has the steps, including a one-shot smoke run (SyncToolTestingApp.exe --test shopifygraphql_smoke). 19860\'s code (PR 3298) is only on feature/1118-Updated-Webview2-10-2026, so ask Ian which NCompass build carries it before you test the NCompass-managed token mode (<em>ShopifyGQL_AuthMode=1</em>).',
          needs: ['19568|Test|Christopher', '19860|Test|Christopher']
        },
        {
          id: 'p1-joe-15221b', who: 'Joe', when: 'then', mins: 'fix',
          what: `${REL} ${W(15221)} — back from David's test again: an alternative carrier is picked for an earlier delivery than the preferred carrier on its next available day.`,
          why: 'David raised it at 17:17 on Wednesday, after Neil\'s review of PR 3602 and your answer to the first send-back. His re-test follows your fix.',
          needs: ['15221|Alternative carrier|Joe', '15221|Test|David']
        },
        keep('p1-ben-21582', { why: 'Joe\'s review of 21582 has been To Do since Wednesday, waiting on your answer.' }),
        keep('p1-daniel-14731', { what: `Test ${REL} ${W(14731)} — Market Place Future Dates. <strong>Its seventh working day ready.</strong>` }),
        {
          id: 'p1-duncan-21472', who: 'Duncan', when: 'first', mins: 'answer',
          what: `Verify the expected behaviour on ${W(21472)} — Stock Move for Bins. David's test waits on your answer.`,
          why: 'Neil raised it on Wednesday after his review. The card is 11.19, but it holds up the dedicated tester, so it goes ahead of your Reliant tests. The documentation task on the same card is yours too.',
          needs: ['21472|Verify|Duncan']
        },
        keep('p1-duncan-reliant'),
        keep('p1-chris-18066', { when: undefined, whenCls: undefined, why: 'Reliant and 11.17 — first on both keys, and the only 11.17 Reliant test not yet started. Unchanged since Tuesday 22nd.' }),
        {
          id: 'p1-rupert-close-t01', who: 'Rupert', mins: '1 close',
          what: `Close ${BAW} ${W(21606)} — Stock Due In Dates: David tested it on Wednesday, and nothing is open on it.`,
          needs: ['!21606']
        },
        keep('p1-ian-baw', { when: '07:00', why: '19098 merged on Friday 25th, and David\'s test is To Do behind your check.' }),
        {
          id: 'p1-neil-20062', who: 'Neil', when: '08:00', mins: 'recode',
          what: `Recode ${BAW} ${W(20062)} — the API must require an explicit salesperson/engineer. David's test waits on it.`,
          why: 'You raised the recoding task on Wednesday morning and David\'s test went to To Do behind it, so the blocker is visible. 1345\'s recoding is in your 11.19 work below.',
          needs: ['20062|Recoding|Neil', '20062|Test|David']
        },
        keep('p1-neil-baw', { when: 'then' }),
        keep('p1-joe-baw', {
          mins: '90m',
          what: `Your other ${BAW} review — 20725.`,
          why: 'A Cocoder draft (PR 3610, 11.20); 21677, the other BAW review, is fast-tracked to your first item. The two send-backs from David\'s tests (18944, 20718) were closed on Wednesday.',
          queueFrom: ['reviews', 'Joe', { cust: 1 }], queueAppend: undefined, exclude: [21677],
          needs: ['20725|Code Review|Joe']
        }),
        keep('p1-david-baw', {
          mins: '130m',
          what: `Then re-test ${W(18944)} and ${W(20718)} — both send-backs were closed on Wednesday.`,
          why: '18944: Cocoder\'s fix was reviewed by Joe on Wednesday; it is PR 3537, which Joe merges after your re-test. 20718\'s code merged into 1118 on 23 Sep (PR 3453), and Joe closed your send-back with no new PR, so read his note on the task first.',
          only: [18944, 20718],
          needs: ['18944|Test|David', '20718|Test|David']
        }),
        keep('p1-david-baw2', {
          mins: '345m',
          why: '18677\'s question was closed on Wednesday. 21618 merged into 1119 on Tuesday.',
          only: [21618, 21290, 18677, 20726], queueAppend: undefined,
          needs: ['18677|Test|David']
        }),
        {
          id: 'p1-sam-18435', who: 'Sam', when: 'first', mins: 'reply',
          what: `Confirm the file format with Pacifica — ${BAW} ${W(18435)}. David's test waits on it.`,
          why: 'David raised it on Wednesday and set his test to To Do behind it.',
          needs: ['18435|Confirm file|Sam', '18435|Test|David']
        },
        keep('p1-ben-baw'),
        keep('p1-harrison'),
        keep('p1-sam-spec'),
        keep('p1-nicola')
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: '11.17 — what remains',
      sub: 'Christopher Li closed 20839\'s test on Wednesday. What is left: Jordan\'s three tests, Chris W, Duncan, Daniel and Sam, and Ian\'s Sync Tool review.',
      items: [
        keep('p2-ian-synctool', {
          why: 'PR 3532 targets the Sync Tool\'s releases/51.11.17, not NCompass. 21265\'s PR 3549 is stacked on 20839\'s branch, so 3532 goes first. Christopher Li closed 20839\'s test on Wednesday; Jordan holds 21265\'s.',
          queueAppend: [
            byId['p2-ian-synctool'].queueAppend[0],
            byId['p2-ian-synctool'].queueAppend[1].replace('test on Christopher Li', 'tested on Wednesday')
          ]
        }),
        keep('p2-jordan-1117'),
        keep('p2-daniel-16310'),
        keep('p2-sam-18998'),
        keep('p2-duncan-docs', { what: 'Documentation, after the three tests.', mins: undefined }),
        keep('p2-rupert-1117close')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.18 — the rest',
      sub: 'Wednesday merged 20838/21650 (PR 3612), 21235 (PR 3619) and the Support Maintenance pair (PRs 3621, 3622) into 1118; 20472, 21235 and 21500 are Done.',
      items: [
        keep('p3-david-fill', {
          mins: '270m',
          why: '14196 is in progress with you: Joe had the History change made and reviewed on Wednesday, and Rupert\'s encryption review is still open. 21183 follows.',
          exclude: [21405]
        }),
        {
          id: 'p3-pinder-support', who: 'Pinder', mins: '150m',
          what: `Two Support Maintenance tests — ${W(21713)} and ${W(21723)} (already in progress). Both merged into 1118 on Wednesday.`,
          queueFrom: ['others', 'David Pinder', { kind: 'Test' }],
          needs: ['21713|Test|David P', '21723|Test|David P']
        },
        keep('p3-ian-1118'),
        keep('p3-rupert-14196', { why: 'Ian marked the card as pending your answer on 25 Sep. David is testing it now, so your answer decides whether that test stands.' }),
        keep('p3-joe-merges', {
          mins: '8 merges',
          queueAppend: [
            `${P(3620)} <span class='c'>#${W(21677)}</span> ${BAW} Available From Date on multiple sales <em>fast-tracked today · as soon as David passes it · still a draft</em>`,
            `${P(3521)} <span class='c'>#${W(14731)}</span> ${REL} Market Place Future Dates <em>after Daniel · still a draft</em>`,
            `${P(3578)} <span class='c'>#${W(21405)}</span> EWS → Graph migration <em>after David · still a draft · the block starts today</em>`,
            `${P(3537)} <span class='c'>#${W(18944)}</span> ${BAW} Deallocate PO items from sales <em>after David's re-test</em>`,
            `${P(3500)} <span class='c'>#${W(14698)}</span> EPRL energy labels <em>11.17 · after Jordan</em>`,
            `${ST(3569)} <span class='c'>#${W(21369)}</span> Gift-card web sale import error <em>11.17 · Sync Tool · after Jordan</em>`,
            `${P(2815)} <span class='c'>#${W(14082)}</span> Finance House refund changes <em>11.19 · after David · targets releases/1119</em>`,
            `<span class='c'>#${W(19860)}</span> Shopify OAuth store registration <em>11.18 · after Christopher Li</em>`
          ],
          needs: ['14731|Merge|Joe', '21405|Merge|Joe', '18944|Merge|Joe', '14698|Merge|Joe', '21369|Merge|Joe', '14082|Merge|Joe', '19860|Merge|Joe']
        }),
        keep('p3-jordan-1118'),
        keep('p3-daniel-1118'),
        keep('p3-ben-rest'),
        keep('p3-sam-docs', { exclude: [20838] }),
        keep('p3-daniel-docs'),
        keep('p3-chris-doc'),
        keep('p3-charlie')
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: '11.19 and 11.20',
      sub: 'Wednesday merged 21472 into 1119 (PR 3596). Three cards wait only on a release note, all drafted.',
      items: [
        keep('p4-ian-1119', { why: 'All merge clean. PR 3308 covers two cards for one review.' }),
        {
          id: 'p4-neil-1345', who: 'Neil', mins: 'recode',
          what: `Recode ${W(1345)} — the token has a default salesperson when it should not. David's test waits on it.`,
          why: 'You raised it on Wednesday morning with 20062\'s. It is 11.19 priority 2, so it goes ahead of the chain below.',
          needs: ['1345|Recoding|Neil', '1345|Test|David']
        },
        keep('p4-neil-1119'),
        keep('p4-joe-rest'),
        keep('p4-rupert-notes', { mins: '3 cards', what: 'Three cards need only your release note — all drafted, accept and close.' }),
        keep('p4-rupert-guides'),
        keep('p4-david-later')
      ]
    },
    {
      rank: 'P5', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: '<strong>94</strong> active. Five merged on Wednesday — 3612 (20838/21650), 3596 (21472), 3619 (21235), and 3621 and 3622 (the Support Maintenance pair) — and one opened: Cocoder\'s draft for 21677 (3620). Every PR below has its own box, and the counter shrinks as they are ticked.',
      items: [
        keep('p5-aw', {
          why: 'Held to Thursday 24th by the decision of Tuesday 22nd; the date has passed with no call, so they sit at the bottom of your list rather than being asked about again. 3353 now conflicts (3366 no longer does). The five verification tasks that were Done are open again, and Cocoder added two on Wednesday: 21714 (repair data written before the fix round) and 21715 (the HP setting re-word, a schema step).',
          queueAppend: awRows,
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian']
        }),
        keep('p5-stack'),
        keep('p5-notes'),
        keep('p5-old', { mins: '−3 · to decide' })
      ]
    }
  ],
  decisions: [
    {
      q: 'Who reviews 18998?',
      c: '18998 (11.17, IIS concurrency) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready. 11.17 cannot close with it open.'
    },
    {
      q: `11.18 still carries ${notStarted.length} cards nobody has started. Keep them in 11.18?`,
      c: `${stateList}, none with a task. While they stay in 11.18 the release cannot close; moving the ones it does not need to a later version leaves the ${v18.length - notStarted.length} cards actually in flight.`
    },
    {
      q: 'Move 15210 (Amazon Transparency) to 11.18?',
      c: 'Joe reviewed it and Cocoder coded two changes on Wednesday, and its PR 3616 targets releases/1118 — but the card carries Coding Version 11.14, so it appears in no release count and on no one\'s list here. David\'s test and Rupert\'s release note and documentation are ready on it.'
    }
  ],
  footer: `${UPDATED ? `Updated at ${UPDATED} on Thursday 1 Oct only to fast-track 21677 (its tasks and PR re-read then); the rest is as built on Wednesday evening. ` : ''}Figures read from Azure DevOps and the repository between 18:27 and ${BUILT} on Wednesday 30 Sep 2026: 94 active pull requests, 232 open cards across 11.17–11.20, 1,650 open child tasks. Compared with Tuesday 18:13: five PRs merged and one opened; eight cards Done; five cards new. On Wednesday David closed ten tests. David's pace is the estimated minutes of the tests he closed per working day over 22–30 Sep. Ticks are not used as evidence of progress; the board is. “Ready” means the child task sits in <em>Ready to Start</em>; “unblocked” means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; Jordan 11.17 ' + jordan1117 + ' min; 11.18 not started ' + notStarted.length + ' (' + stateList + '), in flight ' + (v18.length - notStarted.length));
