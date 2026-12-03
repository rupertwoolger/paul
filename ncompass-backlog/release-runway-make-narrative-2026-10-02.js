// Friday 2 Oct narrative, built late (Thursday evening's refresh did not run) from Thursday's: unchanged
// items are copied by id, changed ones patched, finished ones dropped, new ones minted. Neil is off on
// Fridays, so he has no items and no chip, and nothing on anyone's list may wait on him today.
// Every hand-written claim carries `needs`, which build.js checks against today's open-tasks.json.
const fs = require('fs');
const M = JSON.parse(fs.readFileSync('narrative-2026-10-01.json', 'utf8'));
const byId = Object.fromEntries(M.lanes.flatMap(L => L.items).map(i => [i.id, i]));
const keep = (id, patch = {}) => {
  if (!byId[id]) throw new Error('no item ' + id + ' in Thursday\'s narrative');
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

const PACE = 690;   // David: estimated minutes of tests closed per working day, 23 Sep - 1 Oct (actuals.ps1)
const D = readJson('plan-data.json');
const readyMins = D.davidTests.filter(t => !t.blocked).reduce((s, t) => s + (t.mins || 0), 0);
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const hours = m => Math.round(m / 60) + ' hours';
const BUILT = process.argv[2] || '13:00';

const jordan1117 = (D.others['Jordan Lane'] || []).filter(x => x.kind === 'Test' && x.ver === '11.17').reduce((s, x) => s + (x.mins || 0), 0);

// 11.18 cards nobody has started - the same test as build.js's release table
const CARDS = readJson('cards-by-version.json').items, TASKS = readJson('open-tasks.json').items;
const withTasks = new Set(TASKS.map(t => t.fields['System.Parent']));
const v18 = CARDS.filter(c => c.fields['Custom.CodingVersion'] === '11.18' && !['Done', 'Removed'].includes(c.fields['System.State']));
const notStarted = v18.filter(c => !withTasks.has(c.id) && c.fields['System.State'] !== 'In Progress');
const byState = {};
for (const c of notStarted) byState[c.fields['System.State']] = (byState[c.fields['System.State']] || 0) + 1;
const stateList = Object.entries(byState).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s === 'Queries' ? 'in Queries' : s}`).join(', ');

// Agreement Wizard PR rows: Thursday's, with today's merge state
const prMerge = new Map(D.prs.map(p => [p.id, p.merge]));
const awRows = byId['p5-aw'].queueAppend.map(r => {
  const id = Number((r.match(/id pr'>(\d+)</) || [])[1]);
  let row = r.replace(/ <em>(task Done|NEEDS REBASE)<\/em>/g, '');
  if (prMerge.get(id) === 'conflicts') row += ' <em>NEEDS REBASE</em>';
  return row;
});

const people = M.people.filter(p => p.key !== 'Neil');   // Neil works Mon-Thu

const N = {
  titleDate: '',
  planDate: '2026-10-02',
  mastDate: `Fri 2 Oct · the refresh ran late: built Fri ${BUILT}, for the rest of today · Neil is off on Fridays`,
  thesis: `Thursday evening's refresh did not run, so this page covers the rest of Friday. <strong>21677 and 21582 are to be over the line today</strong>, at the IMPs' request. 21677: David is part-way through its test and sent one defect back to Joe at 11:54, so Joe's fix comes first. 21582: Part 1 (PR 3615) is ready for Joe's review now, while Part 2 waits on Ben's four answers from Tuesday. <strong>EWS (21405) has now waited two days</strong> on David's list; it follows the two cards. The train is level: Joe merged it on Thursday, and all three branches read schema version 6359. Neil is off today, so his two BAW reviews, the 20062 recoding and the 20009 send-backs wait for Monday, and nothing on today's lists waits on him.`,
  people,
  ownerLabel: M.ownerLabel,
  releaseNote: `David's estimates run high: over the last seven working days he closed about ${PACE} estimated minutes of tests a day — read his hours at roughly 1.5× faster.`,
  notes: {
    Ian: '19098\'s check first — David\'s test waits on it. Then the Magento review, 11.18, 1280\'s send-back and the 11.19 run. You are in until 15:30.',
    Joe: '21677 and 21582 are both to be finished today. 21677\'s send-back first (David is mid-test), then 21582\'s Part 1 review, then merge each as David passes it. Then the other merges and your two 11.20 reviews.',
    David: 'Two cards to finish today: carry on with 21677 and re-test Joe\'s fix, then test 21582\'s Part 1 as soon as Joe\'s review is done. Then EWS, which has waited two days; if something blocks it, raise it as a task. Please put the actual minutes in your closing comment: 4 of your last 102 tests have them.',
    Rupert: '21677\'s release note first — the card is to be finished today. Then EWS: David\'s test has not started, and the card still says nothing about the Graph prerequisites. Then two closes and the eight drafted release notes.',
    Jordan: `21369 first. You hold 11.17's critical path: your three ready tests are ${hours(jordan1117)}, and 21265's test (To Do) makes 16.`,
    Daniel: '14731 first — its eighth working day ready. Then 16310, then your 11.18 work.',
    Duncan: '21472\'s question first — David\'s test has waited on it since Wednesday. Then your three Reliant tests, 21747 for BJS, and the documentation.',
    Chris: 'One Reliant 11.17 test, then one BAW documentation task.',
    Christopher: 'The Shopify GraphQL sync (19568) first, then 19860 — both handed to you for testing on Wednesday.',
    Sam: 'Pacifica\'s file format first — David\'s test of 18435 has waited on it since Wednesday. Then the spec review, 20838\'s documentation and 18998.',
    Ben: '21582 is to be finished today: answer its four Part 2 questions now, and review its documentation (KB 986). Then the three BAW queries.',
    Pinder: 'One test, 21713. And 21723\'s "Orders Not being flagged" is assigned to you — if it is a defect, it needs to go to Joe.',
    Charlie: 'One documentation task.',
    Harrison: '21677\'s documentation first — the card is to be finished today. Then the spec review (the card cannot be coded until it is done), then 21618\'s documentation.',
    Nicola: 'One documentation task, on a Reliant card.'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his recent pace · 21677 in progress, 21582 when reviewed, then EWS`, bind: true },
    { who: 'Joe', label: 'Joe', n: '2 today', what: '21677\'s fix, then 21582\'s Part 1 review · merge each as David passes it · then the other merges and two 11.20 reviews', bind: true },
    { who: 'Ian', label: 'Ian', n: String(D.reviews.Ian.length), what: 'reviews · in until 15:30 · 19098\'s check first, then 1280\'s send-back' },
    { who: 'Rupert', label: 'Blockers', n: '6', what: 'tasks a tester waits on: Joe 21677 · Ben 21582 · Duncan 21472 · Sam 18435 · Ian 19098, 1280 — and Neil\'s 20062 and 20009 on Monday' },
    { who: 'Rupert', label: 'Rupert', n: '21677', what: 'its release note first · then the EWS prerequisites · then two closes and eight drafted notes' }
  ],
  steering: [
    '<b>Applied</b> — Reliant → BAW → Coding Version ascending → Priority, to every queue. BAW-<em>tagged</em> cards rank as BAW.',
    '<b>Applied, flagged</b> — 21677 (BAW, Available From Date showing on multiple sales) and 21582 (Reliant, Stream return import and export) are to be over the line today, at the IMPs\' request: reviewed, tested, merged, documented and noted. 21677 was already fast-tracked on Thursday at Sam\'s request. For 21582 the page aims at Part 1 (PR 3615) and asks Ben for the Part 2 answers now (decision 1).',
    '<b>Applied, flagged</b> — 21405 (EWS) follows the two cards on David\'s list, to prioritise the BAW and EWS releases. It has waited two working days while other tests went ahead, so the item asks for its blocker to be raised if there is one.',
    '<b>Applied</b> — working pattern: Neil is off on Fridays, so he has no items today. His BAW reviews (21167, 19970), the 20062 recoding (his PR 3624), the 20009 send-backs and 21742\'s schema merge wait for Monday. Ian is in until 15:30; David and Joe until 17:30.',
    `<b>Applied</b> — no day labels on David's list; it is sized at his measured pace, about ${PACE} estimated minutes a day over the last seven working days.`,
    '<b>Expired</b> — Thursday\'s plan. Done: Joe reviewed 21677 (15:41, after two Cocoder fix rounds) and merged the train (13:33 and 13:35); David closed seven tests (18677, 19755, 16945, 15417, 17467, 21618, 21049). Not done: EWS; 21677\'s test (started on Friday morning); Neil\'s reviews and recoding; Ian\'s 19098 check.',
    '<b>Since Thursday evening</b> — 18944 passed and Joe merged it (PR 3537); Joe reviewed 20725 and merged it into 1120 (PR 3610); Joe closed 15221\'s send-back, so its re-test is ready; Ian closed fifteen Agreement Wizard tasks, replaced by one combined check (21760).',
    '<b>New flags</b> — 21723\'s send-back <em>Orders Not being flagged</em> is assigned to its tester, not a developer; 21677\'s release note is open again (the Product Enquiry default columns change); 15210 still carries Coding Version 11.14 (decision 4); 18998\'s review still has no reviewer (decision 2); Agreement Wizard PR 3353 conflicts.',
    '<b>Lapsed, not re-asked</b> — the Agreement Wizard deferral. <b>Carried</b> — the Anywhere Projects cluster on 11.19 with PRs into releases/1118; 18620 Reliant back in test.'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: '21677 and 21582 over the line today, then EWS',
      sub: 'Flagged at the IMPs\' request: both cards reviewed, tested, merged and documented today. 21677 is part-way through its test, with a defect back with Joe. 21582\'s Part 1 (PR 3615) is ready for review now; its Part 2 waits on Ben\'s answers (decision 1). EWS has been blocked by Exchange Online since Thursday and follows them on David\'s list.',
      items: [
        {
          id: 'p0-joe-21783', who: 'Joe', when: 'now', mins: 'fix',
          what: `<strong>Today:</strong> fix 21677's send-back — <em>Product showing as C/PO (For Stock) but isn't on order</em> (raised by David at 11:54). Then merge PR ${P(3620)} as soon as he passes it.`,
          why: 'Flagged to finish today, at the IMPs\' request (it was fast-tracked on Thursday at Sam\'s), and David is part-way through the test. His note on the task: on NCM11Demo, Product Enquiry shows C/PO (For Stock) 1 for BGL38BA3GB, and the only line he can find is 5163400001 — marked Deleted, on an open, unsubmitted PO that he then cancelled. So check whether deleted or cancelled PO lines still count. PR 3620 is still a draft, and it merges cleanly into releases/1118.',
          needs: ['21677|Product showing|Joe', '21677|Merge|Joe']
        },
        {
          id: 'p0-joe-21582', who: 'Joe', when: 'then', mins: '60m',
          what: `<strong>Today:</strong> review ${REL} ${W(21582)} — Stream return import and export gaps, Part 1 (PR ${P(3615)}, Cocoder's draft). Then merge it as soon as David passes it.`,
          why: 'Flagged to finish today, at the IMPs\' request. Your review task asks for Part 1 only — the six optional columns on Import Tracking Information for Stream\'s run file. It has been To Do since Wednesday, waiting on Ben, but his open questions are about Part 2 (the export), so Part 1 can go through now. The PR merges cleanly into releases/1118.',
          needs: ['21582|Code Review|Joe', '21582|Test|David']
        },
        {
          id: 'p0-david-21677b', who: 'David', when: 'now', mins: 'in progress',
          what: `<strong>Today:</strong> carry on with ${BAW} ${W(21677)} — Available From Date showing on multiple sales — and re-test Joe's fix for the C/PO (For Stock) defect when it lands.`,
          why: 'Flagged to finish today, at the IMPs\' request. Joe finished the review at 15:41 on Thursday, and you started on Friday morning. Work through the other cases in Notes for Testing while Joe looks at the defect. The build is 11.18.PR274-feature21677.',
          needs: ['21677|Test|David']
        },
        {
          id: 'p0-david-21582', who: 'David', when: 'when Joe\'s review is done', whenCls: 'soft', mins: '90m',
          what: `<strong>Today:</strong> test ${REL} ${W(21582)} — Stream return import, Part 1 — as soon as Joe's review is done.`,
          why: 'Flagged to finish today, at the IMPs\' request. Your test task has the cases: an old two-column Order Number / Consignment Number file behaves exactly as before, and a Stream-style file mapped as in the Internal Release Notes completes delivered calls with the right date, time, engineer and van. Part 2, the export, is not built yet.',
          needs: ['21582|Test|David']
        },
        {
          id: 'p0-ben-21582', who: 'Ben', when: 'now', mins: 'answers',
          what: `<strong>Today:</strong> answer the four Part 2 questions on ${REL} ${W(21582)} — then review its documentation (KB 986).`,
          why: 'Flagged at the IMPs\' request. The questions have waited since Tuesday: the carrier in the export (Retailer or Delivery_Method), a default service level, whether Reliant\'s Stream account takes <em>Services</em> or <em>Service</em> (it needs a test upload before go-live), and whether Reliant\'s vans are described by their registration. Reply in a comment on the card, then hand the Queries task to Copilot Coding as it asks, so Part 2 is picked up. The documentation is page 986, refreshed for Part 1.',
          needs: ['21582|Queries|Ben', '21582|Documentation|Ben']
        },
        {
          id: 'p0-harrison-21677doc', who: 'Harrison', when: 'first', mins: 'doc',
          what: `<strong>Today:</strong> review 21677's documentation — the refreshed Product Enquiry columns page (KB 566).`,
          why: 'Flagged to finish today, at the IMPs\' request. It adds the two new field-list options ([Company BO Unallocated] and [Company On Order For Stock]) and drops the LICode warning.',
          needs: ['21677|Documentation|Harrison']
        },
        {
          id: 'p1-rupert-21677rn', who: 'Rupert', when: 'first', mins: 'note',
          what: `<strong>Today:</strong> 21677's release note is open again — it needs the Product Enquiry default-column change (C/BO and C/PO now show the unallocated and For Stock figures) and how to revert it.`,
          why: 'Flagged to finish today, at the IMPs\' request, so the note should be ready when Joe merges it. 21582 has no release-note task; its Internal Release Notes carry the Stream mapping.',
          needs: ['21677|Update release notes|Rupert']
        },
        {
          id: 'p0-rupert-ews-t02', who: 'Rupert', when: 'then', mins: 'admin',
          what: `EWS → Graph (${W(21405)}): Exchange Online has blocked EWS since Thursday, and David's test has not started.`,
          why: 'If the test is waiting on its prerequisites, they are the thing to unblock: the Graph <em>Mail.*</em> delegated permissions on both app registrations (0d518c0c… and cb1726c9…), and a test tenant with EWS switched off and admin consent given. The card still has no comment about either. Until it ships, a site keeps its email sweeps only while its tenant admin allow-lists EWS.',
          needs: ['21405|Test|David']
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: 'Flagged priorities first, then Reliant, then BAW — across every release',
      sub: 'Flagged: EWS follows the two cards on David\'s list, and Christopher Li still has the Shopify GraphQL sync to test. Where someone holds a task that a tester waits on, it is first on their list — four of them have waited since Wednesday or earlier. Reliant: 15221 is fixed and ready to re-test; 14731 is on its eighth day ready with Daniel.',
      items: [
        keep('p3-david-ews', {
          when: 'then', mins: '480m',
          what: `Then <strong>${W(21405)} — EWS → Graph</strong>. Exchange Online has blocked EWS since Thursday.`,
          why: 'Flagged to prioritise the BAW and EWS releases: next after the two cards to finish today. It needs a test M365 tenant with EWS switched off and the Graph permissions in Rupert\'s P0 item.'
        }),
        keep('p1-david-21472', {
          why: 'Neil reviewed it on Wednesday and its code is in 1119 (PR 3596). Your test is To Do behind Duncan\'s <em>Verify expected behaviour</em>, which has been open since Wednesday.'
        }),
        keep('p1-chrisli-shopify'),
        {
          id: 'p1-david-15221', who: 'David', when: 'then', mins: '120m',
          what: `Then re-test ${REL} ${W(15221)} — Joe has closed the alternative-carrier issue you raised on Wednesday.`,
          why: 'Reliant: first in the standing order after the flagged cards. It is Joe\'s PR 3602 (into releases/1118), which he merges after you pass it.',
          needs: ['15221|Test|David', '!15221|Alternative carrier']
        },
        keep('p1-daniel-14731', { what: `Test ${REL} ${W(14731)} — Market Place Future Dates. <strong>Its eighth working day ready.</strong>` }),
        keep('p1-duncan-21472', {
          why: 'Neil raised it on Wednesday after his review, and David\'s test has waited on it since. The card is 11.19, but it holds up the dedicated tester, so it goes ahead of your Reliant tests. The documentation task on the same card is yours too.'
        }),
        keep('p1-duncan-reliant'),
        {
          id: 'p1-duncan-21747', who: 'Duncan', mins: '180m',
          what: `Then ${BAW} ${W(21747)} — item-level consignment labels for BJS (your test is in progress).`,
          why: 'New on Thursday: PR 3625 into releases/1119, which merges cleanly. The documentation task on the card is yours too.',
          needs: ['21747|Test|Duncan']
        },
        keep('p1-chris-18066'),
        {
          id: 'p1-rupert-close-t02', who: 'Rupert', mins: '2 closes',
          what: `Close ${BAW} ${W(21606)} and ${BAW} ${W(18944)} — both tested, and nothing is open on either.`,
          why: '21606 was tested on Wednesday. 18944 passed on Friday morning, and Joe merged its PR 3537.',
          needs: ['!21606', '!18944']
        },
        keep('p1-ian-baw', { when: 'first', why: '19098 merged on Friday 25th, and David\'s test is To Do behind your check.' }),
        keep('p1-david-baw', {
          mins: '90m',
          what: `Then re-test ${W(20718)} — Joe closed your send-back on Wednesday.`,
          why: 'Its code merged into 1118 on 23 Sep (PR 3453), and Joe closed the send-back with no new PR, so read his note on the task first. 18944 passed on Friday morning.',
          only: [20718],
          needs: ['20718|Test|David']
        }),
        keep('p1-david-baw2', {
          mins: '255m',
          why: '21618 and 18677 passed on Thursday. 20725 is new here: Joe reviewed it, and it merged into 1120 on Friday morning (PR 3610).',
          only: [21290, 20726, 20725],
          needs: ['21290|Test|David', '20725|Test|David']
        }),
        keep('p1-sam-18435', { why: 'David raised it on Wednesday and set his test to To Do behind it.' }),
        keep('p1-ben-baw'),
        keep('p1-harrison'),
        keep('p1-sam-spec'),
        keep('p1-nicola')
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: '11.17 — what remains',
      sub: 'Unchanged since Wednesday: Jordan\'s three tests, Chris W, Duncan, Daniel and Sam, and Ian\'s Sync Tool review.',
      items: [
        keep('p2-ian-synctool'),
        keep('p2-jordan-1117'),
        keep('p2-daniel-16310'),
        keep('p2-sam-18998', { why: 'Its code is a linked commit with no pull request, and the Code Review task is unassigned (decision 2). Read the query on the card before spending the 60 minutes.' }),
        keep('p2-duncan-docs'),
        keep('p2-rupert-1117close')
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.18 — the rest',
      sub: 'Since Thursday evening, 18944 passed and merged into 1118 (PR 3537).',
      items: [
        keep('p3-david-fill', {
          mins: '270m',
          why: '14196 is in progress with you, and Rupert\'s encryption review of it is still open. 21183 follows.'
        }),
        keep('p3-pinder-support', {
          mins: '60m',
          what: `Test ${W(21713)} — Support Maintenance defects, merged into 1118 on Wednesday. And on ${W(21723)}: the <em>Orders Not being flagged</em> task you raised on Thursday is assigned to you. If it is a defect, move it to Joe — the card is his — so that it gets fixed.`,
          needs: ['21713|Test|David P', '21723|Orders Not|David P']
        }),
        keep('p3-ian-1118'),
        keep('p3-rupert-14196'),
        keep('p3-joe-merges', {
          mins: '9 merges',
          queueAppend: [
            `${P(3620)} <span class='c'>#${W(21677)}</span> ${BAW} Available From Date on multiple sales <em>today · after David's re-test · still a draft</em>`,
            `${P(3615)} <span class='c'>#${W(21582)}</span> ${REL} Stream return import, Part 1 <em>today · after David · still a draft</em>`,
            `${P(3602)} <span class='c'>#${W(15221)}</span> ${REL} Wrong engineer picked for field calls <em>after David's re-test · your own PR</em>`,
            `${P(3521)} <span class='c'>#${W(14731)}</span> ${REL} Market Place Future Dates <em>after Daniel · still a draft</em>`,
            `${P(3578)} <span class='c'>#${W(21405)}</span> EWS → Graph migration <em>after David · still a draft</em>`,
            `${P(3500)} <span class='c'>#${W(14698)}</span> EPRL energy labels <em>11.17 · after Jordan</em>`,
            `${ST(3569)} <span class='c'>#${W(21369)}</span> Gift-card web sale import error <em>11.17 · Sync Tool · after Jordan</em>`,
            `${P(2815)} <span class='c'>#${W(14082)}</span> Finance House refund changes <em>11.19 · after David · targets releases/1119</em>`,
            `<span class='c'>#${W(19860)}</span> Shopify OAuth store registration <em>11.18 · after Christopher Li</em>`
          ],
          needs: ['21677|Merge|Joe', '14731|Merge|Joe', '21405|Merge|Joe', '14698|Merge|Joe', '21369|Merge|Joe', '14082|Merge|Joe', '19860|Merge|Joe']
        }),
        keep('p3-jordan-1118'),
        keep('p3-daniel-1118'),
        keep('p3-ben-rest', { exclude: [21582] }),
        keep('p3-sam-docs'),
        keep('p3-daniel-docs'),
        keep('p3-chris-doc'),
        keep('p3-charlie')
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: '11.19 and 11.20',
      sub: 'Neil\'s 11.19 chain waits for Monday. Eight cards wait only on a release note, all drafted — up from three on Thursday.',
      items: [
        {
          id: 'p4-ian-1280', who: 'Ian', mins: 'fix',
          what: `Fix 1280's send-back — additional contact email addresses are not validated in the Manf/Supp window (raised by David on Thursday).`,
          why: 'David\'s test of 1280 (sending emails — remove spaces, 11.19) is To Do behind it.',
          needs: ['1280|Not validating|Ian', '1280|Test|David']
        },
        keep('p4-ian-1119', { why: 'All merge clean. PR 3308 covers two cards for one review; 21749 (Supplier Products Report, new on Thursday) is a ten-minute review.' }),
        keep('p4-joe-rest'),
        keep('p4-rupert-notes', { mins: '8 cards', what: 'Eight cards need only your release note — all drafted, accept and close.' }),
        keep('p4-rupert-guides'),
        keep('p4-david-later')
      ]
    },
    {
      rank: 'P5', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: '<strong>95</strong> active. Since Wednesday evening two merged — 3537 (18944) and 3610 (20725) — and three opened: 3623 (21749, Cocoder\'s draft), 3624 (Neil\'s 20062 recoding) and 3625 (21747). Every PR below has its own box.',
      items: [
        keep('p5-aw', {
          why: 'Ian closed fifteen of the fix-round tasks on Friday morning. One combined check (21760, in progress) replaces them, and 21714 (data repair) and 21715 (the HP setting re-word, a schema step) are still open. The fifteen PRs are still open, and 3353 conflicts.',
          queueAppend: awRows,
          needs: ['18296|Agreement Wizard|Ian', '18296|Re-word|Ian']
        }),
        keep('p5-notes'),
        keep('p5-old')
      ]
    }
  ],
  decisions: [
    {
      q: '21582 "fully over the line today": Part 1, or both parts?',
      c: 'Part 1 (the Stream return import, PR 3615) is built and can be reviewed, tested and merged today. Part 2 (the export to Stream) is not built. It waits on Ben\'s four answers from Tuesday, and one of them needs a test upload to Reliant\'s Stream account before go-live. The page gets Part 1 through today and asks Ben for the answers now. Holding PR 3615 until Part 2 is built would mean nothing on 21582 ships today.'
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
      c: 'Joe reviewed it on Wednesday and again on Thursday, and its PR 3616 targets releases/1118. But the card carries Coding Version 11.14, so it appears in no release count and on no one\'s list here. David\'s test, and Rupert\'s release note and documentation, are ready on it.'
    }
  ],
  footer: `Built late, at ${BUILT} on Friday 2 Oct 2026: Thursday evening's refresh did not run. Figures read from Azure DevOps and the repository from 12:15: 95 active pull requests, ${CARDS.filter(c => !['Done', 'Removed'].includes(c.fields['System.State'])).length} open cards across 11.17–11.20, ${TASKS.length.toLocaleString('en-GB')} open child tasks. Compared with the last snapshot (Wednesday 18:29): two PRs merged and three opened; two cards Done; four cards new. On Thursday David closed seven tests. David's pace is the estimated minutes of the tests he closed per working day over 23 Sep–1 Oct. Ticks are not used as evidence of progress; the board is. “Ready” means the child task sits in <em>Ready to Start</em>; “unblocked” means no Coding or Code Review task is still open on the same card.`
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day; 11.18 not started ' + notStarted.length + ' (' + stateList + '), in flight ' + (v18.length - notStarted.length));
