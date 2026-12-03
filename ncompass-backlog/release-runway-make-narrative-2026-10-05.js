// Monday 5 Oct narrative, built on Sunday evening from Friday's (and Thursday's for Neil, who was off
// on Friday): unchanged items are copied by id, changed ones patched or re-minted, finished ones dropped.
// Ian works Wed-Fri, so on Monday he has no items and no chip, and nothing on anyone's list waits on him.
// Every hand-written claim carries `needs`, which build.js checks against tonight's open-tasks.json.
const fs = require('fs');
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const M = readJson('narrative-2026-10-02.json');      // Friday's
const TH = readJson('narrative-2026-10-01.json');     // Thursday's - Neil's items
const byId = Object.fromEntries(M.lanes.flatMap(L => L.items).map(i => [i.id, i]));
const thuById = Object.fromEntries(TH.lanes.flatMap(L => L.items).map(i => [i.id, i]));
const clone = (src, id, patch) => {
  if (!src[id]) throw new Error('no item ' + id);
  const it = JSON.parse(JSON.stringify(src[id]));
  for (const [k, v] of Object.entries(patch || {})) { if (v === undefined) delete it[k]; else it[k] = v; }
  return it;
};
const keep = (id, patch) => clone(byId, id, patch);
const keepThu = (id, patch) => clone(thuById, id, patch);
const W = n => `<span class='id wi'>${n}</span>`;
const P = n => `<span class='id pr'>${n}</span>`;
const ST = n => `<span class='id pr st'>${n}</span>`;      // Sync Tool repo PR
const WAS = n => `<span class='id pr was'>${n}</span>`;    // warehouse app (ncompass.was2) repo PR
const REL = "<span class='tag tag-reliant'>Reliant</span>";
const BAW = "<span class='tag tag-baw'>BAW</span>";

const PACE = 625;   // David: estimated minutes of tests closed per working day, 24 Sep - 2 Oct (actuals.ps1)
const D = readJson('plan-data.json');
const readyMins = D.davidTests.filter(t => !t.blocked).reduce((s, t) => s + (t.mins || 0), 0);
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60) + ' hours';
const BUILT = process.argv[2] || '20:00';

const jordan1117 = (D.others['Jordan Lane'] || []).filter(x => x.kind === 'Test' && x.ver === '11.17').reduce((s, x) => s + (x.mins || 0), 0);

// 11.18 cards nobody has started - the same test as build.js's release table
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const v18 = CARDS.filter(c => c.fields['Custom.CodingVersion'] === '11.18' && !['Done', 'Removed'].includes(c.fields['System.State']));
const notStarted = v18.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
const byState = {};
for (const c of notStarted) byState[c.fields['System.State']] = (byState[c.fields['System.State']] || 0) + 1;
const stateList = Object.entries(byState).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s === 'Queries' ? 'in Queries' : s}`).join(', ');
const openCards = CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State'])).length;

// Monday: Neil is back, Ian is off; Charlie's and Nicola's documentation moved to Duncan on Saturday
const people = [{ key: 'Neil', label: 'Neil' }].concat(M.people.filter(p => !['Ian', 'Charlie', 'Nicola'].includes(p.key)));

const N = {
  titleDate: '',
  planDate: '2026-10-05',   // stamps plan notes: a note belongs to one plan
  mastDate: `Mon 5 Oct · built Sun 4 Oct ${BUILT} · Neil is back · Ian is off until Wednesday`,
  thesis: `Friday got one of the IMPs' two cards over the line: <strong>21677 was tested and merged</strong> by 14:49. The other, 21582, was removed by Joe at 16:46, and its import moved to a new card, <strong>21820 (Field Call Import)</strong>, which Cocoder built that evening. Its review is Joe's first item after a ten-minute merge-up, and David tests it as soon as the review is done. <strong>EWS (21405) has now gone three working days without being started</strong>: it is David's first item, with a reminder to raise whatever is blocking it. Neil is back to two BAW reviews that have waited since Wednesday, the 20062 recoding, and Cocoder's questions on two more BAW cards. Ian is off until Wednesday, so his reviews wait.`,
  people,
  ownerLabel: Object.assign({}, M.ownerLabel),
  releaseNote: `David's estimates run high: over the last seven working days he closed about ${PACE} estimated minutes of tests a day — read his hours at roughly 1.4× faster.`,
  notes: {
    Neil: 'Welcome back. 21737\'s review first — fifteen minutes, and David\'s test waits on it. Then Cocoder\'s questions on 21708 and 21225, the 20062 recoding, and your BAW reviews. 21167 and 19970 have waited since Wednesday. That is more than a day: 20238, 21742 and the 11.19 chain are at risk.',
    Joe: 'The merge-up first — two commits, one conflict in a notes file. Then 21820, carried from Friday\'s request, and merge it once David passes it. Then 20719, 21343, the merges as tests pass, and your 11.19/11.20 reviews.',
    David: 'EWS first: it has gone three working days without being started — if something is blocking it, raise it as a task (see the item). Break off for 21820 when Joe\'s review is done. Then the BAW tests, the ones waiting on Neil and Joe as their reviews finish, and straight down. Please put the actual minutes in your closing comment: 4 of your last 105 tests have them.',
    Rupert: 'EWS first: the card still says nothing about the Graph prerequisites, and David\'s test has not started. Then 19098 — Cocoder\'s findings are in, but David\'s test is still To Do — two closes, 14196\'s encryption answer and 21749\'s review.',
    Jordan: `21369 first. You hold 11.17's critical path: your three ready tests are ${hours(jordan1117)}, and 21265's test (To Do, behind Ian's review) makes 16.`,
    Daniel: '14731 first — its ninth working day ready. Then 16310, then your 11.18 work.',
    Duncan: '21472\'s question first — David\'s test has waited on it since Wednesday. Then your three Reliant tests, 20719 once Joe has reviewed it, and the documentation: four pages moved to you on Saturday.',
    Chris: 'One Reliant 11.17 test, then one BAW documentation task. 19065\'s test is yours once Ian has reviewed it — he is back on Wednesday.',
    Christopher: 'The Shopify GraphQL sync (19568) first, then 19860. Then 14913\'s documentation, which moved to you on Saturday.',
    Sam: 'Pacifica\'s file format first — David\'s test of 18435 has waited on it since Wednesday. Then the spec review and 18998.',
    Ben: 'The three BAW queries first. 21582 was removed on Friday: its return import moved to 21820, a Reliant card you own.',
    Pinder: 'One test, 21713. And 21723\'s "Orders Not being flagged" is still assigned to you — if it is a defect, it needs to go to Joe.',
    Harrison: 'One documentation task: 21618 (BAW).'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his recent pace · EWS first, 21820 when reviewed`, bind: true },
    { who: 'Joe', label: 'Joe', n: String(D.reviews.Joe.length), what: 'reviews · the merge-up first, then 21820 · ten merges waiting on testers', bind: true },
    { who: 'Neil', label: 'Neil', n: '9', what: 'BAW items — four reviews, two send-backs, two sets of questions, one recoding — plus 20238 and the 11.19 chain: more than a day', bind: true },
    { who: 'Rupert', label: 'Blockers', n: '4', what: 'raised as tasks a tester waits on: Duncan 21472 · Sam 18435 · Neil 20062 (all since Wednesday 30 Sep) · Neil 20009 (since Thursday 1 Oct) — and 19098\'s test, never moved to Ready' },
    { who: 'Rupert', label: 'Rupert', n: 'EWS', what: 'the Graph prerequisites · 19098\'s next step · two closes · 21749\'s review' }
  ],
  steering: [
    '<b>Applied</b> — Reliant → BAW → Coding Version ascending → Priority, to every queue. BAW-<em>tagged</em> cards rank as BAW.',
    '<b>Carried, flagged</b> — the IMPs asked on Friday for 21677 and 21582 to be over the line that day. 21677 was tested and merged. 21582 was removed by Joe at 16:46 and its import moved to 21820 (Field Call Import), so 21820 goes first for Joe after the merge-up, and David breaks off EWS to test it (decision 1).',
    '<b>Applied, flagged</b> — 21405 (EWS) first on David\'s list, to prioritise the BAW and EWS releases: the four flagged cards before it are tested, or waiting on Duncan (21472). It has gone three working days without being started, so the item carries a reminder.',
    '<b>Applied</b> — working pattern: Ian is off on Mondays and Tuesdays, so he has no items, and nothing on today\'s lists waits on him — his reviews (1280, 19065, the Magento pair) gate tests that are To Do. Neil is in until 16:30, David and Joe until 17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day over the last seven working days.`,
    '<b>Expired</b> — Friday\'s plan. Done after it went out at 12:30: 21677 tested (14:44) and merged (14:49); 15221, 14196 and 21747 tested and merged; Joe\'s 21677 fix; the train (17:02 and 17:04). Not done: EWS, and Ian\'s 19098 check and Magento reviews. Withdrawn: 21582, removed at 16:46 and replaced by 21820.',
    '<b>Since Friday evening</b> — on Saturday 36 release-note tasks were closed, and Ian\'s 19098 check and 1280 send-back went to Cocoder, which closed both. Four documentation tasks moved to Duncan; three reviews moved — 20866 to Joe, 20238 to Neil, 21749 to Rupert. Cocoder put two knowledge-file notes on releases/1118 (the merge-up below).',
    '<b>New flags</b> — 19098 has nothing open except David\'s To Do test (Rupert\'s item); 21290\'s fix is WaS PR 3636, in the warehouse app\'s own repository; 21723\'s send-back is still on its tester; 21582\'s Part 2 has no card (decision 2); 18998\'s review still has no reviewer (decision 3); 15210 still carries Coding Version 11.14 (decision 5); Agreement Wizard PR 3353 conflicts.',
    '<b>Lapsed, not re-asked</b> — the Agreement Wizard deferral (Ian is off until Wednesday). <b>Carried</b> — the Anywhere Projects cluster on 11.19 with PRs into releases/1118.'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'A small merge-up, then 21820 — and EWS on its fourth day',
      sub: 'The merge-up is ten minutes and keeps the train level. 21820 carries Friday\'s request: it is the card 21582 became. EWS has been blocked by Exchange Online since Thursday 1 Oct, and its test has not started.',
      items: [
        {
          id: 'p0-joe-train-t05', who: 'Joe', when: '09:00', mins: '~15m',
          what: `Merge <span class='id'>releases/1118</span> → 1119 (two commits), then 1119 → 1120.`,
          why: 'Both commits are Cocoder\'s knowledge-file notes from Saturday (for 19108 and 20719). They conflict in <span class=\'id\'>NCompass.System/NCompass/CLAUDE.md</span> only — keep both sides. Schema is level: all three branches read 6360.'
        },
        {
          id: 'p0-joe-21820', who: 'Joe', when: 'then', mins: 'review',
          what: `<strong>Carried from Friday:</strong> review ${REL} ${W(21820)} — Field Call Import (PR ${P(3630)}, Cocoder's draft). Then merge it as soon as David passes it.`,
          why: 'Flagged: the IMPs asked on Friday for 21582 to be over the line that day, and you moved its import to this card. Cocoder built it at 17:17 and posted seven questions on the card: the tracking-number field, rejecting cancelled or completed calls, overwriting an exported consignment, IsCompleted = N, strict parsing, the customer and engineer emails, and the template headings. "Fine as built" answers any of them. The card has no estimates, and the PR merges cleanly into releases/1118.',
          needs: ['21820|Code Review|Joe', '21820|Test|David']
        },
        keep('p3-david-ews', {
          when: '09:00', mins: '480m',
          what: `<strong>${W(21405)} — EWS → Graph</strong>. Exchange Online has blocked EWS since Thursday 1 Oct, and the test has gone three working days without being started.`,
          why: 'Flagged to prioritise the BAW and EWS releases: your first item, now that three of the four flagged cards are tested and the fourth (21472) waits on Duncan. It needs a test M365 tenant with EWS switched off and the Graph permissions in Rupert\'s item. Break off for 21820 when Joe\'s review is done.'
        }),
        {
          id: 'p0-david-21820', who: 'David', when: 'when Joe\'s review is done', whenCls: 'soft', mins: 'test',
          what: `<strong>Carried from Friday:</strong> test ${REL} ${W(21820)} — Field Call Import — as soon as Joe's review is done. Break off EWS for it.`,
          why: 'Flagged: it replaced 21582, which the IMPs asked to be over the line on Friday. The card\'s Notes for Testing set up a Manual feed in the new Field Call Import category and run a CSV through it. The card has no test estimate.',
          needs: ['21820|Test|David']
        },
        {
          id: 'p0-rupert-ews-t05', who: 'Rupert', when: 'first', mins: 'admin',
          what: `EWS → Graph (${W(21405)}): David's test has not started in three working days, and the card still says nothing about its prerequisites.`,
          why: 'If the test waits on them, they are what to unblock: the Graph <em>Mail.*</em> delegated permissions on both app registrations (0d518c0c… and cb1726c9…), and a test tenant with EWS switched off and admin consent given. Until it ships, a site keeps its email sweeps only while its tenant admin allow-lists EWS.',
          needs: ['21405|Test|David']
        },
        {
          id: 'p0-rupert-21820rn', who: 'Rupert', when: 'after David\'s test', whenCls: 'soft', mins: 'note',
          what: `21820's release note — so the card is fully over the line when Joe merges it.`,
          needs: ['21820|Update release notes|Rupert']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: 'Flagged priorities first, then Reliant, then BAW — across every release',
      sub: 'Where someone holds a task that a tester waits on, it is first on their list: Duncan\'s and Sam\'s have waited since Wednesday 30 Sep. Neil is back to nine BAW items, four of which gate David. Reliant: 14731 is on its ninth day ready with Daniel.',
      items: [
        keep('p1-david-21472', {
          why: 'Neil reviewed it on Wednesday 30 Sep and its code is in 1119 (PR 3596). Your test is To Do behind Duncan\'s <em>Verify expected behaviour</em>, open since then.'
        }),
        keep('p1-chrisli-shopify', {
          why: 'Flagged: you have capacity for it, and Ian handed 19568\'s test to you on Wednesday 30 Sep after his review. It is a Sync Tool card — PR 3614 into the Sync Tool\'s releases/51.11.18 — and the card\'s Notes for Testing has the steps, including a one-shot smoke run (SyncToolTestingApp.exe --test shopifygraphql_smoke). 19860\'s code (PR 3298) is only on feature/1118-Updated-Webview2-10-2026, so ask Joe which NCompass build carries it (Ian is off until Wednesday) before you test the NCompass-managed token mode (<em>ShopifyGQL_AuthMode=1</em>).'
        }),
        keep('p1-daniel-14731', { what: `Test ${REL} ${W(14731)} — Market Place Future Dates. <strong>Its ninth working day ready.</strong>` }),
        keep('p1-duncan-21472', {
          why: 'Neil raised it on Wednesday 30 Sep after his review, and David\'s test has waited on it since. The card is 11.19, but it holds up the dedicated tester, so it goes ahead of your Reliant tests. The documentation task on the same card is yours too.'
        }),
        keep('p1-duncan-reliant', { why: '18620 Aftership is the one that dropped out of the release-notes twelve on 23 Sep. 19744\'s documentation moved to you on Tuesday 29 Sep, and 18620\'s on Saturday.' }),
        {
          id: 'p1-duncan-20719', who: 'Duncan', when: 'when Joe\'s review is done', whenCls: 'soft', mins: '30m',
          what: `Then test ${BAW} ${W(20719)} — Purchase Ordering Suggest: snap the Sales History window to the reordering screen — once Joe has reviewed it.`,
          why: 'Cocoder\'s draft, PR 3635 into releases/1119; Joe\'s review is estimated at 20 minutes.',
          needs: ['20719|Test|Duncan', '20719|Code Review|Joe']
        },
        keep('p1-chris-18066'),
        {
          id: 'p1-neil-21737', who: 'Neil', when: '08:00', mins: '15m',
          what: `Review ${BAW} ${W(21737)} — unable to remove items from a picking list (PR ${P(3628)}, Cocoder's draft). David's 30-minute test waits on it.`,
          why: 'BAW, 11.18 and priority 1 — first on the standing order, and the cheapest review on your list.',
          needs: ['21737|Code Review|Neil', '21737|Test|David']
        },
        {
          id: 'p1-neil-queries', who: 'Neil', when: 'then', mins: '2 answers',
          what: `Answer Cocoder's questions on ${BAW} ${W(21708)} — Delivered Goods Stock Report (11.18) — and ${BAW} ${W(21225)} — Load Carrier Date Selection (11.19).`,
          why: 'Both are BAW priority 1, raised on Friday at 13:11. Cocoder builds them once you have answered: reply on the card, then hand the Queries task back as it asks.',
          needs: ['21708|Queries|Neil', '21225|Queries|Neil']
        },
        keepThu('p1-neil-20062', {
          when: 'then',
          why: 'You raised the recoding task on Wednesday 30 Sep, and your PR 3624 (into releases/1119) has been open since Thursday 1 Oct. David\'s test is To Do behind it — close the Recoding task when it is ready to re-test.'
        }),
        {
          id: 'p1-neil-baw-t05', who: 'Neil', when: 'then', mins: '2 reviews',
          what: `Your two ${BAW} 11.19 reviews — 21290, then 21167.`,
          why: '21290 is Cocoder\'s fix for David\'s Friday send-back (scanning another salesperson\'s barcode in the warehouse app). It is WaS PR 3636, in the warehouse app\'s own repository. Shortest test first: David\'s re-test of 21290 is 90 minutes, of 21167 180.',
          queueFrom: ['david', null, { card: -1 }],   // an empty source: build.js renders queueAppend only behind a queueFrom
          queueAppend: [
            `${WAS(3636)} <span class='c'>#${W(21290)}</span> ${BAW} Separate password field for apps <em>11.19 · 60m review → 90m test · WaS repository</em>`,
            `${P(3551)} <span class='c'>#${W(21167)}</span> ${BAW} Supplier Returns Visibility — PDF/Emailing <em>11.19 · 120m review → 180m test</em>`
          ],
          needs: ['21290|Code Review|Neil', '21167|Code Review|Neil']
        },
        {
          id: 'p1-neil-20009', who: 'Neil', when: 'then', mins: '2 fixes',
          what: `${BAW} ${W(20009)} — Supplier Returns Visibility: the two send-backs David raised on Thursday 1 Oct — the status dropdown and Outstanding tick box clash with the supplier dropdown, and the Complete status should include a cancelled return.`,
          why: 'David\'s re-test is To Do behind them.',
          needs: ['20009|Status dropdown|Neil', '20009|Complete status|Neil', '20009|Test|David']
        },
        {
          id: 'p1-neil-19970', who: 'Neil', when: 'then', mins: '120m',
          what: `Review ${BAW} ${W(19970)} — Salespeople &amp; Pin Management (11.20).`,
          why: 'Cocoder\'s draft, PR 3608 into releases/1120. Its two WaS and NCM salesperson-role tasks are yours too. After 21167 only because it is 11.20.',
          needs: ['19970|Code Review|Neil']
        },
        {
          id: 'p1-joe-20719', who: 'Joe', when: 'then', mins: '20m',
          what: `Review ${BAW} ${W(20719)} — Purchase Ordering Suggest: snap the Sales History window to the reordering screen (PR ${P(3635)}, Cocoder's draft). Duncan tests it.`,
          needs: ['20719|Code Review|Joe']
        },
        {
          id: 'p1-david-baw-t05', who: 'David', when: 'then', mins: '90m+',
          what: `Then the ${BAW} 11.18 tests: ${W(18895)} — End Dates for Competitor Pricing — and the re-test of ${W(20718)}.`,
          why: '18895 is new since Friday: Joe did its spec review and its code review, and PR 3629 is live — Joe merges it after you pass it. It has no test estimate. Joe closed your 20718 send-back on Wednesday 30 Sep with no new PR, so read his note on the task first.',
          queueFrom: ['david', null, { cust: 1 }], only: [18895, 20718],
          needs: ['18895|Test|David', '20718|Test|David']
        },
        {
          id: 'p1-david-21737', who: 'David', when: 'when Neil\'s review is done', whenCls: 'soft', mins: '30m',
          what: `Then ${BAW} ${W(21737)} — unable to remove items from a picking list — when Neil's review is done (his first item).`,
          needs: ['21737|Test|David', '21737|Code Review|Neil']
        },
        {
          id: 'p1-david-21290', who: 'David', when: 'when Neil\'s review is done', whenCls: 'soft', mins: '90m',
          what: `Re-test ${BAW} ${W(21290)} — separate password field for apps — once Neil has reviewed Cocoder's fix for your send-back (WaS PR ${WAS(3636)}).`,
          needs: ['21290|Test|David', '21290|Code Review|Neil']
        },
        {
          id: 'p1-david-baw2-t05', who: 'David', when: 'then', mins: '165m',
          what: `Then the ${BAW} 11.20 tests — 20726 and 20725.`,
          why: '20725 merged into 1120 on Friday morning (PR 3610).',
          queueFrom: ['david', null, { cust: 1 }], only: [20726, 20725],
          needs: ['20726|Test|David', '20725|Test|David']
        },
        {
          id: 'p1-rupert-19098', who: 'Rupert', mins: 'decide',
          what: `${BAW} ${W(19098)} — blank order splitting: Cocoder's investigation of Ian's check closed on Saturday, but David's test is still To Do, and nothing else is open on the card.`,
          why: 'It could not reach the support database, so its findings are from the 11.18 code, with the queries to run listed at the end of its comment. Either have the queries run, or move David\'s test to Ready.',
          needs: ['19098|Test|David', '!19098|Check why']
        },
        keep('p1-rupert-close-t02', {
          why: '21606 was tested on Wednesday 30 Sep. 18944 passed on Friday morning, and Joe merged its PR 3537.'
        }),
        keep('p1-sam-18435', { why: 'David raised it on Wednesday 30 Sep and set his test to To Do behind it.' }),
        keep('p1-ben-baw'),
        {
          id: 'p1-sam-20828', who: 'Sam', mins: 'spec',
          what: `Spec review — 20828 ${BAW}-tagged: next allowed stock location scan (the card is in Queries — read them first).`,
          needs: ['20828|Spec Review|Sam']
        },
        {
          id: 'p1-harrison-t05', who: 'Harrison', mins: 'doc',
          what: `Documentation — 21618 ${BAW}: the summary window on custom reports.`,
          needs: ['21618|Documentation|Harrison']
        }
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: '11.17 — what remains',
      sub: 'Jordan\'s three tests, Chris W, Duncan, Daniel and Sam. Ian\'s two Sync Tool reviews wait for Wednesday.',
      items: [
        keep('p2-jordan-1117', { what: 'Three 11.17 tests — 21369 first: its review finished on Monday 28 Sep.' }),
        keep('p2-daniel-16310'),
        keep('p2-sam-18998', { why: 'Its code is a linked commit with no pull request, and the Code Review task is unassigned (decision 3). Read the query on the card before spending the 60 minutes.' }),
        keep('p2-duncan-docs', {
          what: 'Documentation, after the tests — four pages moved to you on Saturday (18620, 20272, 20838, 21677).',
          queueAppend: [
            `${W(21747)} ${BAW} Item-level consignment labels (for BJS) <em>11.19 · Documentation</em>`,
            `${W(21472)} Stock Move for Bins <em>11.19 · Documentation</em>`
          ]
        }),
        keep('p2-rupert-1117close', { what: 'One card left from the 11.17 close-out list of Monday 28 Sep — the other seven are closed.' })
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.18 — the rest',
      sub: 'On Friday, 15221 (Reliant), 14196, 18944 and 21677 merged into 1118. 21820, 21343 and 21737 are new Cocoder drafts waiting on review.',
      items: [
        keep('p3-david-fill', {
          mins: '90m',
          why: '21183 is the only other 11.18 test ready; 21343 follows once Joe has reviewed it.'
        }),
        {
          id: 'p3-david-21343', who: 'David', when: 'when Joe\'s review is done', whenCls: 'soft', mins: '30m',
          what: `Then ${W(21343)} — D&amp;G warranty not offered when a Term rate exists but no Monthly rate (11.18, priority 1) — once Joe has reviewed it.`,
          needs: ['21343|Test|David', '21343|Code Review|Joe']
        },
        {
          id: 'p3-joe-21343', who: 'Joe', when: 'then', mins: '20m',
          what: `Review ${W(21343)} — D&amp;G warranty not offered when a Term rate exists but no Monthly rate (PR ${P(3631)}, Cocoder's draft; 11.18, priority 1).`,
          needs: ['21343|Code Review|Joe']
        },
        {
          id: 'p3-neil-20238', who: 'Neil', mins: '240m',
          what: `Review ${W(20238)} — HR Overtime: manager-approved overtime is invisible to HR (PR ${P(3368)}). It was assigned to you on Saturday.`,
          why: 'The longest review on your list, and not a customer card, so the BAW items come first: at risk today.',
          needs: ['20238|Code Review|Neil']
        },
        keep('p3-pinder-support', {
          what: `Test ${W(21713)} — Support Maintenance defects, merged into 1118 on Wednesday 30 Sep. And on ${W(21723)}: the <em>Orders Not being flagged</em> task you raised on Thursday 1 Oct is assigned to you. If it is a defect, move it to Joe — the card is his — so that it gets fixed.`
        }),
        keep('p3-rupert-14196', {
          what: `14196 Support Notes — David's test passed on Friday and Joe merged PR ${P(3559)}. Your encryption review (Ian's question) and the release note are all that is left.`,
          why: undefined,
          needs: ['14196|RHW|Rupert', '14196|Update release notes|Rupert']
        }),
        keep('p3-joe-merges', {
          mins: '10 merges',
          queueAppend: [
            `${P(3630)} <span class='c'>#${W(21820)}</span> ${REL} Field Call Import <em>carried from Friday · after David's test · still a draft</em>`,
            `${P(3629)} <span class='c'>#${W(18895)}</span> ${BAW} End dates for competitor pricing <em>after David</em>`,
            `${P(3521)} <span class='c'>#${W(14731)}</span> ${REL} Market Place Future Dates <em>after Daniel · still a draft</em>`,
            `${P(3578)} <span class='c'>#${W(21405)}</span> EWS → Graph migration <em>after David · still a draft</em>`,
            `${P(3500)} <span class='c'>#${W(14698)}</span> EPRL energy labels <em>11.17 · after Jordan</em>`,
            `${ST(3569)} <span class='c'>#${W(21369)}</span> Gift-card web sale import error <em>11.17 · Sync Tool · after Jordan</em>`,
            `<span class='c'>#${W(14913)}</span> AF Thomas — Klarna payments through the sync tool <em>11.18 · after Jordan</em>`,
            `<span class='c'>#${W(19860)}</span> Shopify OAuth store registration <em>11.18 · after Christopher Li</em>`,
            `${P(2815)} <span class='c'>#${W(14082)}</span> Finance House refund changes <em>11.19 · after David · targets releases/1119</em>`,
            `${P(3531)} <span class='c'>#${W(16004)}</span> Booth Scotland — field calls not re-ordering <em>11.20 · after David</em>`
          ],
          needs: ['18895|Merge|Joe', '14731|Merge|Joe', '21405|Merge|Joe', '14698|Merge|Joe', '21369|Merge|Joe', '14913|Merge|Joe', '19860|Merge|Joe', '14082|Merge|Joe', '16004|Merge|Joe']
        }),
        keep('p3-jordan-1118'),
        keep('p3-daniel-1118'),
        keep('p3-ben-rest'),
        keep('p3-sam-docs', { exclude: undefined }),
        keep('p3-daniel-docs'),
        keep('p3-chris-doc'),
        {
          id: 'p3-chrisli-14913', who: 'Christopher', mins: 'doc',
          what: `Documentation — ${W(14913)} AF Thomas: Klarna payments through the sync tool. It moved to you from Daniel on Saturday.`,
          needs: ['14913|Documentation|Christopher']
        }
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: '11.19 and 11.20',
      sub: 'Neil\'s 11.19 chain is at risk today behind his BAW items. Five cards wait only on a release note, all drafted.',
      items: [
        {
          id: 'p4-neil-21742', who: 'Neil', mins: 'merge',
          what: `Merge the schema branch for ${W(21742)} — Stock Bins and Bin Count (11.19, priority 1).`,
          why: 'Its only open task. At risk today behind the BAW items.',
          needs: ['21742|Merge Schema|Neil']
        },
        keepThu('p4-neil-1119', { why: 'The chain is listed in dependency order, not by cost. 20034 conflicts, and its card is in Queries. At risk today behind the BAW items.' }),
        keep('p4-joe-rest', {
          what: 'Your 11.19 and 11.20 reviews.',
          why: '19108\'s PR says its Remove button was already fixed — a fifteen-minute check. 20866 moved to you from Neil on Saturday. 19861 has waited since Wednesday 30 Sep.'
        }),
        {
          id: 'p4-rupert-21749', who: 'Rupert', mins: '10m',
          what: `Review ${W(21749)} — Supplier Products Report (PR ${P(3623)}, Cocoder's draft; 11.20, priority 1). The review moved to you on Saturday.`,
          needs: ['21749|Code Review|Rupert']
        },
        keep('p4-rupert-notes', { mins: '5 cards', what: 'Five cards need only your release note — all drafted, accept and close.' }),
        keep('p4-rupert-guides', { what: 'Eight User Guide review tasks, ready since Tuesday 29 Sep (11.19).' }),
        keep('p4-david-later', {
          why: '16004 (Booth Scotland, 11.20) went ready on Friday after Joe\'s review. 13613 (DPD 2026 carrier) has a PR in conflict — test on its feature build; it needs a rebase before Joe can merge it. 18296 is listed but blocked: its review and coding are still open.'
        })
      ]
    },
    {
      rank: 'P5', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: `<strong>${D.prCount}</strong> active. Since Friday 12:15, four merged — 3620 (21677), 3602 (15221), 3625 (21747) and 3559 (14196) — 3615 (21582) was abandoned, and six opened, all Cocoder's: 3628 (21737), 3629 (18895), 3630 (21820), 3631 (21343), 3634 (1280) and 3635 (20719). Every PR below has its own box. The Agreement Wizard fifteen wait for Ian on Wednesday.`,
      items: [
        keepThu('p5-stack'),
        keep('p5-notes'),
        keep('p5-old')
      ]
    }
  ],
  decisions: [
    {
      q: '21820: carry Friday\'s request into Monday?',
      c: 'The page does. Joe reviews it after the merge-up, and David breaks off EWS to test it when the review is done. The cost is EWS again: it has gone three working days without being started. The other order is EWS first and 21820 after it — about a day later at David\'s pace.'
    },
    {
      q: '21582\'s Part 2 — the export to Stream — is it still needed?',
      c: 'Joe removed 21582 on Friday, moving "most of this behaviour" to 21820, which is the return import. Part 2 — the export gaps Ben\'s four questions were about (the carrier column, a default service level, the Services or Service header, van registrations) — went with the card and has no other home. 19744\'s Stream export is still a draft (PR 3526), with Duncan\'s test in progress.'
    },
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
      c: 'Joe reviewed it twice last week, and its PR 3616 targets releases/1118. But the card carries Coding Version 11.14, so it appears in no release count and on no one\'s list here. David\'s test and Ben\'s documentation are ready on it.'
    }
  ],
  footer: `Figures read from Azure DevOps and the repository at 19:00 on Sunday 4 Oct 2026: ${D.prCount} active pull requests, ${openCards} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks. Compared with Friday 12:15: four PRs merged, one abandoned and six opened; 15221, 15417, 21049 and 21650 Done; 21582 removed; four cards new. On Friday David closed four tests. David's pace is the estimated minutes of the tests he closed per working day over 24 Sep–2 Oct. Ticks are not used as evidence of progress; the board is. “Ready” means the child task sits in <em>Ready to Start</em>; “unblocked” means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.18 not started ' + notStarted.length + ' (' + stateList + '), in flight ' + (v18.length - notStarted.length));
