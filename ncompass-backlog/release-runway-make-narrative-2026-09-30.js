// Wednesday 30 Sep narrative, built from Tuesday's: unchanged items are copied by id (so their tick keys
// stay stable), changed ones are patched, finished ones are dropped, new ones are minted.
// Every hand-written claim carries `needs`, which build.js checks against tonight's open-tasks.json.
const fs = require('fs');
const M = JSON.parse(fs.readFileSync('narrative-2026-09-29.json', 'utf8'));
const byId = Object.fromEntries(M.lanes.flatMap(L => L.items).map(i => [i.id, i]));
const keep = (id, patch = {}) => {
  if (!byId[id]) throw new Error('no item ' + id + ' in Tuesday\'s narrative');
  const it = JSON.parse(JSON.stringify(byId[id]));
  for (const [k, v] of Object.entries(patch)) { if (v === undefined) delete it[k]; else it[k] = v; }
  return it;
};
const W = n => `<span class='id wi'>${n}</span>`;
const P = n => `<span class='id pr'>${n}</span>`;
const ST = n => `<span class='id pr st'>${n}</span>`;        // Sync Tool repo PR
const REL = "<span class='tag tag-reliant'>Reliant</span>";
const BAW = "<span class='tag tag-baw'>BAW</span>";
const NONE = ['david', null, { card: -1 }];                  // empty source for a pure queueAppend

// David's pace: estimated minutes of the tests he closed per working day, 21-29 Sep (actuals.ps1)
const PACE = 740;
const D = JSON.parse(fs.readFileSync('plan-data.json', 'utf8').replace(/^﻿/, ''));
const readyMins = D.davidTests.filter(t => !t.blocked).reduce((s, t) => s + (t.mins || 0), 0);
const days = m => { const d = Math.round(m / PACE * 2) / 2; return (d % 1 ? Math.floor(d) + '½' : String(d)); };
const BUILT = process.argv[2] || '19:00';

const N = {
  titleDate: '',
  planDate: '2026-09-30',   // stamps plan notes: a note belongs to one plan
  mastDate: `Wed 30 Sep · built Tue 29 Sep 18:12, updated ${BUILT} · EWS is blocked from Thursday`,
  thesis: `Tuesday closed <strong>29 cards</strong> — Rupert cleared 24 release-note tasks and seven dormant 11.17 cards — Neil reviewed four cards and the train merged again. Wednesday starts with <strong>four cards flagged for David</strong> to prioritise the BAW and EWS releases: 21606, 20472 and 21222 are merged into 1118 and ready to test, and 21472 waits on Neil's review. 21405 (EWS) comes straight after them, so he reaches it on Wednesday afternoon — <strong>the last day before Exchange Online blocks EWS</strong>. Ian starts with the <strong>Shopify GraphQL sync</strong> so Chris W can test it. New under the tiles: where each release stands. David holds the critical path on 11.18, 11.19 and 11.20.`,
  people: M.people,
  ownerLabel: M.ownerLabel,
  releaseNote: `David's estimates run high: over the last seven working days he closed about ${PACE} estimated minutes of tests a day, so his 69, 104 and 32 hours on 11.18, 11.19 and 11.20 are nearer 5½, 8½ and 2½ working days — over three weeks in all.`,
  notes: {
    Neil: '21472 first — David\'s test of it is one of the four flagged cards. Then 15221 once Joe has fixed it, your two BAW reviews and the 11.19 chain.',
    Ian: 'The Shopify GraphQL sync first — Chris W has capacity to test it, so review 19568 and hand it over as soon as you can. Then 19098\'s check, the Magento pair, 11.18 and the 11.19 run.',
    Joe: 'The three-commit merge-up first — it makes step 6353 run on 1119 and 1120. Then 15221, 21582\'s review, the BAW send-backs, and merges as tests pass.',
    David: 'The four flagged cards, then 21405 (EWS), then straight down — no days, just the order. Please put the actual minutes in your closing comment: only 6 of your last 98 tests have them, and the estimates look high.',
    Rupert: 'EWS first: the customer allow-list message has to go out on Wednesday. Then two BAW closes, 14196\'s encryption question and the User Guide reviews.',
    Jordan: '21369 first. You hold 11.17\'s critical path — 16 hours of its remaining testing.',
    Daniel: '14731 first — its sixth working day ready. Then 16310, then your 11.18 work.',
    Duncan: 'Three Reliant tests, all in progress, then the documentation.',
    Chris: 'The Shopify GraphQL sync is yours as soon as Ian hands it over — work on 18066 while you wait.',
    Christopher: 'One Sync Tool test — it ships with the Sync Tool, not with NCompass.',
    Sam: 'The spec review first, then 20838\'s documentation, then 18998 — its review has no reviewer, so check before testing.',
    Ben: '21582\'s query first — it is Reliant, and Joe reviews it with your answer. Then the three BAW queries.',
    Nathan: 'One 11.18 test, 300 minutes.',
    Charlie: 'One documentation task.',
    Harrison: 'One spec review — the card cannot be coded until it is done. Then 21618\'s documentation.',
    Nicola: 'One documentation task, on a Reliant card.'
  },
  tiles: [
    { who: 'David', label: 'David', n: Math.round(readyMins / 60) + ' h', what: `ready and unblocked · about ${days(readyMins)} days at his recent pace · the critical path on 11.18, 11.19 and 11.20`, bind: true },
    { who: 'Neil', label: 'Neil', n: '20', what: 'reviews · 21472 first: David\'s test of it is one of the four flagged cards', bind: true },
    { who: 'Joe', label: 'Joe', n: '4 + 4', what: 'reviews + four send-backs from David\'s tests · then nine merges as tests pass' },
    { who: 'Ian', label: 'Ian', n: '34', what: 'reviews · the Shopify GraphQL sync first, so Chris W can test it' },
    { who: 'Rupert', label: 'Rupert', n: 'EWS', what: 'the customer allow-list message is all that helps on Thursday · then 8 User Guide reviews' },
    { who: 'Jordan', label: 'Jordan', n: '16 h', what: '11.17\'s critical path — the most testing left in the release' }
  ],
  steering: [
    '<b>Applied</b> — Reliant → BAW → Coding Version ascending → Priority, to every queue. BAW-<em>tagged</em> cards rank as BAW.',
    '<b>Applied, new</b> — four cards flagged to the top of David\'s list (20472, 21222, 21472, 21606) to prioritise the BAW and EWS releases, with the standing order below them and within them: 21606 is BAW, so it leads, and 21472 waits on Neil\'s review.',
    '<b>Applied, new</b> — the Shopify GraphQL sync at the top of Ian\'s list: 19568 to review, with its NCompass half 19860. Chris W tests it as soon as Ian hands it over; he has capacity on Wednesday.',
    `<b>Applied, new</b> — no day labels on David's list: one running order, sized by his measured pace (about ${PACE} estimated minutes a day over the last seven working days) instead of a 450-minute day.`,
    '<b>Applied, new</b> — 21405 (EWS) flagged to second on David\'s list, straight after the four flagged cards, to prioritise the BAW and EWS releases, which settles the EWS question. At his recent pace he reaches it on Wednesday afternoon and finishes on Thursday morning, the day the block starts, so the allow-list message is still what covers customers on Thursday.',
    '<b>Expired</b> — Tuesday\'s plan. Done: 21620 tested and closed; Neil reviewed 20472, 21222, 21606 and 21618; the train merged again (Joe, 14:31); 29 cards closed, seven of them dormant 11.17 ones. Sent back from test: 15221, 18944, 20718 and 14196 to Joe, 21235 to Cocoder. Not done: 18435 (in progress since Friday), 14731 (Daniel, sixth day ready), 21472\'s review.',
    '<b>Settled on the board</b> — 19155 and 19173: PRs abandoned and cards moved out of these releases (Monday\'s decision 3). 15221: David tested it first on Joe\'s build and sent it back, so Monday\'s decision 2 answered itself. 21478: Ian reviewed the commit; the no-PR question is not re-asked.',
    '<b>Lapsed, not re-asked</b> — the Agreement Wizard deferral; the fifteen PRs stay at the bottom of Ian\'s list. <b>Carried</b> — the Anywhere Projects cluster on 11.19 with PRs into releases/1118; 18620 Reliant back in test.',
    '<b>New flags</b> — step 6353 reached 1119 and 1120 without its version bump, so their builds never run it (Joe\'s P0 item fixes it); 13613\'s PR 3613 conflicts; 11.18 still carries 33 cards nobody has started (decision 2).'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'One date, and one ten-minute merge',
      sub: 'The EWS item outranks everything because Thursday is fixed and the allow-list message is the only thing that reaches customers in time. The merge-up is here because it also makes a schema step run on 1119 and 1120.',
      items: [
        keep('p0-rupert-ews', {
          when: 'before 09:00 Wednesday',
          what: `EWS → Graph (${W(21405)}): the message to Exchange Online customers, and the prerequisites for testing.`,
          why: 'No word on the board since Friday about the Graph <em>Mail.*</em> delegated permissions on both app registrations (0d518c0c… and cb1726c9…), or a test tenant with EWS switched off and admin consent given — David cannot start 21405 without them. On Thursday an Exchange Online site keeps its email sweeps only if its tenant admin has allow-listed EWS (<em>EWSEnabled</em> plus app 0d518c0c… on the allow list): no build can reach them sooner. Wednesday is the last day to get that message out.'
        }),
        {
          id: 'p0-joe-train-t30', who: 'Joe', when: 'first', mins: '10m',
          what: `Merge <span class='id'>releases/1118</span> → 1119 → 1120 again — three commits, both test-merges clean — and it makes schema step 6353 run on 1119 and 1120.`,
          why: 'The train was merged at 14:31 on Tuesday. Step 6353 (it removes the old linked-notes setting row) reached 1119 and 1120 without its version bump, so their builds never run it; Cocoder fixed the bump on 1118 at 15:14 and reserved 6354 for 15210. After both steps, 1120 must read 6355 with 6353 and 6354 in place.'
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: 'Flagged priorities first, then Reliant, then BAW — across every release',
      sub: 'Flagged on Tuesday: David tests four cards and then 21405 (EWS) first, to prioritise the BAW and EWS releases; Ian reviews the Shopify GraphQL sync first so Chris W can test it. Reliant: 15221 came back from test to Joe; 21582\'s review is Joe\'s; 14731 is on its sixth day ready with Daniel. BAW: 21620 is Done, and two BAW cards (20838, 21650) share one live PR.',
      items: [
        {
          id: 'p1-ian-shopify', who: 'Ian', when: '07:00', mins: '300m',
          what: `Review the Shopify GraphQL sync first — flagged as a priority: Chris W has capacity on Wednesday to test it, so hand it over to him as soon as you can.`,
          why: `${W(19568)} is the Sync Tool side: PR ${ST(3614)} into the Sync Tool's releases/51.11.18, mergeable, review estimated at 300 minutes. Its Test task sits with Jordan — move it to Chris W when you hand over. ${W(19860)} is the NCompass half you reviewed on 10 Sep: the NCompass-managed token (<em>ShopifyGQL_AuthMode=1</em>) comes from its GetWebSiteOAuthToken WebSync API, but its PR 3298 merged into feature/1118-Updated-Webview2-10-2026 and is on no release branch yet — tell Chris which mode and which NCompass build to test with. Before production, the Calculus app's scope list also needs the two merchant-managed fulfillment-order permissions (19568's Coding Notes).`,
          queueAppend: [
            `${ST(3614)} <span class='c'>#${W(19568)}</span> Shopify — Modernise Integration (GraphQL, SyncHostType 4) <em>Sync Tool 51.11.18 · 300m review · then hand to Chris W</em>`,
            `${P(3298)} <span class='c'>#${W(19860)}</span> NCompass — Shopify OAuth store registration and GetWebSiteOAuthToken <em>11.18 · you reviewed it on 10 Sep · merged to feature/1118-Updated-Webview2-10-2026 only</em>`
          ],
          queueFrom: NONE,
          needs: ['19568|Code Review|Ian', '19568|Test|Jordan', '19860|Test|Nathan', '!19860|Code Review']
        },
        {
          id: 'p1-chris-shopify', who: 'Chris', when: 'after Ian\'s handover', whenCls: 'soft', mins: '300m',
          what: `Test the Shopify GraphQL sync — ${W(19568)}. It is flagged as your main job on Wednesday, as soon as Ian hands it over.`,
          why: 'Ian reviews it first thing (from 07:00; the review is estimated at up to five hours). Until he hands it over, work on 18066 below. The card\'s Notes for Testing has the steps, including a one-shot smoke run (SyncToolTestingApp.exe --test shopifygraphql_smoke). Its Test task is on Jordan until Ian moves it to you.',
          needs: ['19568|Test|Jordan', '19568|Code Review|Ian']
        },
        {
          id: 'p1-neil-21472', who: 'Neil', when: 'first', mins: '150m',
          what: `Review ${W(21472)} — Stock Move for Bins (PR ${P(3596)}, mergeable again). David's test of it is one of the four flagged cards.`,
          why: 'It is your own card (decision 1): if another reviewer is named, this moves to them. Its repo-note PRs merged on Tuesday.',
          needs: ['21472|Code Review|Neil']
        },
        {
          id: 'p1-david-four', who: 'David', when: 'first', mins: '510m+',
          what: 'Test the four flagged cards — the ones Neil reviewed.',
          why: 'Flagged to prioritise the BAW and EWS releases: these go ahead of everything else, and the standing order sets their order — 21606 is BAW, so it leads. The first three merged into 1118 on Tuesday (PRs 3607, 3583, 3548); 21606 has no estimate on the card. 21222 is GLM\'s Royal Mail integration: there is no Royal Mail sandbox, so check with Neil how to test it against GLM\'s live account. 21472 waits on Neil\'s review — his first item.',
          queueFrom: ['david', null, {}],
          only: [21606, 20472, 21222],
          queueAppend: [`${W(21472)} Stock Move for Bins <em>11.19 · 180m · after Neil's review — its test is To Do until then</em>`],
          needs: ['21606|Test|David', '20472|Test|David', '21222|Test|David', '21472|Test|David', '21472|Code Review|Neil']
        },
        keep('p3-david-ews', {
          when: 'DEADLINE Thu 1 Oct',
          what: `Then <strong>${W(21405)} — EWS → Graph</strong>, the one with a deadline: second on your list, straight after the four flagged cards.`,
          why: 'Flagged to prioritise the BAW and EWS releases. At your recent pace you reach it on Wednesday afternoon and finish on Thursday morning — the day Exchange Online starts blocking EWS. If 21472 is still waiting on Neil\'s review when you get here, start this and come back to it. It needs a test M365 tenant with EWS switched off and the Graph permissions in Rupert\'s P0 item before it can start — if they are not in place, carry on down the list and come back to it.'
        }),
        keep('p1-david-18435', {
          when: 'then', whenCls: 'soft',
          what: `Then finish ${BAW}-tagged ${W(18435)} — Pacifica PCE warranty as a new provider.`,
          why: 'In progress since Friday; its code is on releases/1118 (PRs 3432 and 3523), and nothing else is open on the card.'
        }),
        {
          id: 'p1-joe-15221', who: 'Joe', when: 'then', mins: 'fix',
          what: `${REL} ${W(15221)} — David's test found the order is not auto-scheduled, even with the days-ahead setting at 7.`,
          why: 'Raised by David at 12:23 on Tuesday (task 21676), testing your feature build. Neil\'s review follows your fix, then David re-tests.',
          needs: ["15221|Can't see why|Joe"]
        },
        keep('p1-neil-15221', {
          when: 'after Joe\'s fix', whenCls: 'soft', mins: '60m',
          what: `Then review ${REL} ${W(15221)} — PR ${P(3602)}, once Joe has fixed what David found.`,
          why: 'The review task is yours and still To Do: David tested first on Joe\'s feature build and sent it back on Tuesday.',
          needs: ['15221|Code Review|Neil', "15221|Can't see why|Joe"]
        }),
        {
          id: 'p1-joe-21582', who: 'Joe', mins: '60m',
          what: `Review ${REL} ${W(21582)} — Stream return import and export gaps (Cocoder's draft).`,
          why: 'Ben has an open query on the card — read his answer with the review. David\'s test follows.',
          queueFrom: ['reviews', 'Joe', { cust: 0 }],
          needs: ['21582|Code Review|Joe']
        },
        {
          id: 'p1-ben-21582', who: 'Ben', when: 'first', mins: 'reply',
          what: `Answer the query on ${REL} ${W(21582)} — Stream return import and export gaps. Joe reviews it with your answer.`,
          needs: ['21582|Queries|Ben']
        },
        keep('p1-daniel-14731', { what: `Test ${REL} ${W(14731)} — Market Place Future Dates. <strong>Its sixth working day ready.</strong>` }),
        keep('p1-duncan-reliant', { why: '18620 Aftership is the one that dropped out of the release-notes twelve on the 23rd. 19744 is now In Progress, and its documentation moved to you on Tuesday.' }),
        keep('p1-chris-18066', {
          when: 'while you wait', whenCls: 'soft',
          why: 'Reliant and 11.17 — first on the standing order, and the only 11.17 Reliant test not yet started. Work on it until Ian hands over the Shopify sync.'
        }),
        {
          id: 'p1-rupert-baw', who: 'Rupert', mins: '2 closes',
          what: `Two ${BAW} closes — each one unblocks something.`,
          queueAppend: [
            `${W(21478)} ${BAW} Reports erroring in the Scheduled Task tab <em>Ian reviewed the commit on Tuesday and nothing is open — close the card</em>`,
            `${W(21593)} <span class='c'>#${W(18677)}</span> ${BAW} Your question task — you answered it on Monday <em>close it so David can re-test 18677</em>`
          ],
          queueFrom: NONE,
          needs: ['!21478', '18677|Expected outcome|Rupert']
        },
        keep('p1-ian-baw', {
          when: 'then', mins: '1 item',
          what: `Your ${BAW} item — ${W(19098)}: check why the order is not split on field call completion.`,
          why: '19098 merged on Friday 25th, and David\'s test is held on your answer. 21478\'s review is done.',
          queueAppend: [`<span class='c'>investigation</span> <span class='c'>#${W(19098)}</span> ${BAW} Why is the order not split on field call completion? <em>11.18 · merged 25 Sep · test held</em>`],
          needs: ['19098|Check why|Ian']
        }),
        keep('p1-neil-baw', {
          when: 'then',
          what: `Your two ${BAW} reviews.`,
          why: '19970 is Cocoder\'s draft; on Tuesday you added tasks for the WaS and NCM changes it needs. 21167 is unchanged since last week.',
          needs: ['19970|Code Review|Neil']
        }),
        keep('p1-joe-baw', {
          when: 'then', mins: '2 fixes + 90m',
          what: `${BAW}: two send-backs from David's tests, then 20725's review.`,
          why: 'The send-backs first: 18944 and 20718 are 11.18 and their code is already written; 20725 is an 11.20 draft.',
          queueFrom: NONE,
          queueAppend: [
            `<span class='c'>task</span> ${W(21679)} <span class='c'>#${W(18944)}</span> ${BAW} The deallocated-items box grows past the screen and hides its OK button <em>11.18 · David, Tuesday 13:14</em>`,
            `<span class='c'>task</span> ${W(21696)} <span class='c'>#${W(20718)}</span> ${BAW} Suggest: an item only partly covered by a PO is not listed to reorder <em>11.18 · David, Tuesday 15:50</em>`,
            `${P(3610)} <span class='c'>#${W(20725)}</span> ${BAW} Supplier Returns: assignment, notes and comms <em>11.20 · 90m review → 90m test · Cocoder's draft</em>`
          ],
          needs: ['18944|Present display|Joe', '20718|Suggest not showing|Joe', '20725|Code Review|Joe']
        }),
        {
          id: 'p1-david-baw', who: 'David', when: 'then', mins: '35m',
          what: `Then ${W(21650)} and ${W(20838)} — two short ${BAW} tests on one PR.`,
          why: 'They share one live PR (3612) — test them together; Joe merges it after.',
          queueFrom: ['david', null, { cust: 1 }],
          only: [21650, 20838]
        },
        {
          id: 'p1-david-baw2', who: 'David', when: 'then', mins: '585m',
          what: `Then the rest of ${BAW}, oldest release first.`,
          why: '21618 merged into 1119 on Tuesday. 18677 joins once Rupert closes the question you raised; he answered it on Monday.',
          queueFrom: ['david', null, { cust: 1 }],
          only: [21618, 21290, 20062, 20726],
          queueAppend: [`${W(18677)} ${BAW} New engineer available for all areas by default <em>11.19 · 90m · after Rupert closes task 21593</em>`],
          needs: ['18677|Test|David']
        },
        keep('p1-ben-baw', { queueAppend: undefined, needs: undefined }),
        keep('p1-harrison'),
        keep('p1-sam-spec', {
          mins: '2 items',
          what: `Spec review — ${W(20828)} ${BAW}-tagged: next allowed stock location scan (the card is in Queries — read them first). Then the documentation for ${W(20838)} ${BAW} (texts and emails logged against the customer), new on Tuesday.`,
          needs: ['20828|Spec Review|Sam', '20838|Documentation|Sam']
        }),
        keep('p1-nicola')
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: '11.17 — what remains',
      sub: 'Rupert closed seven dormant 11.17 cards on Tuesday. What is left: about 1,470 minutes of testing across Jordan, Chris W, Duncan, Daniel and Sam — Jordan holds the critical path — and Ian\'s Sync Tool reviews.',
      items: [
        keep('p2-ian-synctool'),
        keep('p2-chrisli-20839'),
        keep('p2-jordan-1117', {
          why: `${W(21369)} (gift-card web sale import) is a Sync Tool card — PR ${ST(3569)} — so test it on a Sync Tool build; Joe merges it once you pass it. 14698's PR <span class='id pr'>3500</span> is live and mergeable. These three are half of the testing left in 11.17, and you hold its critical path.`
        }),
        keep('p2-daniel-16310'),
        keep('p2-sam-18998', { why: 'Its code is a linked commit with no pull request, and the Code Review task is unassigned (decision 1). Read the query on the card before spending the 60 minutes.' }),
        keep('p2-duncan-docs'),
        keep('p2-rupert-1117close', {
          mins: '1 card',
          what: 'One card left from Monday\'s 11.17 close-out list — the other seven are closed.',
          why: '19262 is BAW and in Queries, with no Queries task on it.',
          queueAppend: [`${W(19262)} ${BAW} Fix the pick list by location <em>11.17 · card in Queries</em>`],
          needs: ['!19262']
        })
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.18 — the rest',
      sub: 'Tuesday merged 20472, 21606 and 21222 into 1118 — three of the four flagged cards. David holds 11.18\'s critical path. 21405, the EWS migration, is in P1: David takes it straight after the four flagged cards.',
      items: [
        {
          id: 'p3-david-21500', who: 'David', when: 'then', mins: '90m',
          what: `Then re-test ${W(21500)} — Menu Admin; Joe closed both problems you raised.`,
          needs: ['21500|Test|David', '!21500|Unable to add', '!21500|Trying to open']
        },
        keep('p3-david-fill', {
          when: 'then', whenCls: undefined,
          what: 'Then the rest of 11.18.', mins: '540m',
          why: '15666 went ready on Tuesday.',
          exclude: [21405, 21500, 20472, 21222]
        }),
        {
          id: 'p3-joe-14196', who: 'Joe', mins: 'answer',
          what: `${W(14196)} Support Notes — David asks whether edited notes can keep the text they replaced in History.`,
          why: 'Raised on Tuesday (task 21699). Rupert\'s encryption review of the same card is still open — settle both before David re-tests.',
          needs: ['14196|Can we have|Joe']
        },
        keep('p3-ian-1118'),
        keep('p3-rupert-14196', {
          why: 'Ian raised it on Friday 25th and marked the card as pending your answer. David\'s test went back to Joe on Tuesday with a History question, so the re-test waits on both.',
          needs: ['14196|RHW|Rupert']
        }),
        keep('p3-joe-merges', {
          mins: '9 merges',
          queueAppend: [
            `${P(3521)} <span class='c'>#${W(14731)}</span> ${REL} Market Place Future Dates <em>after Daniel · still a draft</em>`,
            `${P(3578)} <span class='c'>#${W(21405)}</span> EWS → Graph migration <em>after David · still a draft · deadline Thursday</em>`,
            `${P(3612)} <span class='c'>#${W(20838)} #${W(21650)}</span> ${BAW} Texts and emails logged against the customer; SMS batch send status <em>after David · live</em>`,
            `${P(3537)} <span class='c'>#${W(18944)}</span> ${BAW} Deallocate PO items from sales <em>after your send-back fix and David's re-test</em>`,
            `${P(3500)} <span class='c'>#${W(14698)}</span> EPRL energy labels <em>11.17 · after Jordan</em>`,
            `${ST(3569)} <span class='c'>#${W(21369)}</span> Gift-card web sale import error <em>11.17 · Sync Tool · after Jordan</em>`,
            `${P(2815)} <span class='c'>#${W(14082)}</span> Finance House refund changes <em>11.19 · after David · targets releases/1119</em>`,
            `<span class='c'>#${W(19860)}</span> Shopify OAuth store registration <em>11.18 · after Nathan</em>`
          ],
          needs: ['14731|Merge|Joe', '21405|Merge|Joe', '20838|Merge|Joe', '21650|Merge|Joe', '18944|Merge|Joe', '14698|Merge|Joe', '21369|Merge|Joe', '14082|Merge|Joe', '19860|Merge|Joe']
        }),
        keep('p3-jordan-1118'),
        keep('p3-daniel-1118'),
        keep('p3-ben-rest'),
        keep('p3-nathan'),
        keep('p3-sam-docs'),
        keep('p3-daniel-docs'),
        keep('p3-chris-doc'),
        keep('p3-charlie')
      ]
    },
    {
      rank: 'P4', colour: 'accent',
      title: '11.19 and 11.20',
      sub: 'Tuesday merged 21618 into 1119. David holds the critical path on both releases. Rupert\'s queue of cards waiting only on a release note is down to one.',
      items: [
        keep('p4-ian-1119'),
        keep('p4-neil-1119', {
          only: byId['p4-neil-1119'].only.filter(c => c !== 21472),
          why: 'The chain is listed in dependency order, not by cost. 20034 conflicts, and its card is in Queries.'
        }),
        keep('p4-joe-rest'),
        keep('p4-rupert-notes', { mins: '1 card', what: 'One card needs only your release note — drafted, accept and close.' }),
        {
          id: 'p4-rupert-guides', who: 'Rupert', mins: '8 reviews',
          what: 'Eight User Guide review tasks went ready on Tuesday (11.19).',
          why: 'The review tasks on the eight User Guide chapters delivered on 14 Sep.',
          queueAppend: [
            `${W(20584)} User Guide: Getting Started`,
            `${W(20585)} User Guide: Sales — orders, invoices, quotations`,
            `${W(20586)} User Guide: Sales — gift cards, loyalty cards`,
            `${W(20592)} User Guide: Products — enquiry, new products, kits`,
            `${W(20593)} User Guide: Products — stock counts, checks, locations`,
            `${W(20594)} User Guide: Products — pricing and price tickets`,
            `${W(20595)} User Guide: Products — ordering, purchase invoicing`,
            `${W(20596)} User Guide: Products — promotions and product management`
          ],
          queueFrom: NONE,
          needs: ['20584|Documentation|Rupert', '20585|Documentation|Rupert', '20586|Documentation|Rupert', '20592|Documentation|Rupert', '20593|Documentation|Rupert', '20594|Documentation|Rupert', '20595|Documentation|Rupert', '20596|Documentation|Rupert']
        },
        keep('p4-david-later', {
          cls: undefined, when: 'then', whenCls: undefined,
          what: 'Then 11.19 and 11.20.',
          why: '13613 (DPD 2026 carrier) went ready on Tuesday, but its PR 3613 conflicts — test on its feature build; it needs a rebase before Joe can merge it. 18296 is listed but blocked: its review and coding are still open.'
        })
      ]
    },
    {
      rank: 'P5', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: '<strong>95</strong> active — eight merged on Tuesday, two abandoned (19155\'s and 19173\'s), four opened. Every PR below has its own box, and the counter shrinks as they are ticked.',
      items: [
        keep('p5-aw'),
        keep('p5-stack'),
        keep('p5-notes', {
          prs: 9, mins: '−9 · 20m',
          queueAppend: byId['p5-notes'].queueAppend.filter(r => !r.includes('3584') && !r.includes('3598'))
        }),
        keep('p5-old')
      ]
    }
  ],
  decisions: [
    {
      q: 'Who reviews 21472 and 18998?',
      c: '21472 is Neil\'s own card, and David\'s test of it is one of the four flagged cards — the page has Neil review it first thing unless you name someone else. 18998 (11.17) still has a Code Review task with no reviewer and no pull request, while Sam\'s test is ready.'
    },
    {
      q: '11.18 still carries 33 cards nobody has started. Keep them in 11.18?',
      c: '19 are Queued for Sprint, 11 New and 3 in Queries, none with a task. While they stay in 11.18 the release cannot close; moving the ones it does not need to a later version leaves the 57 cards actually in flight. 11.19 has 13 more like them.'
    }
  ],
  footer: `Figures read from Azure DevOps and the repository between 17:55 and ${BUILT} on Tuesday 29 Sep 2026: 95 active pull requests, 235 open cards across 11.17–11.20, 1,660 open child tasks. Compared with Monday 18:49: eight PRs merged, two abandoned, four opened; 29 cards Done and three moved out of these releases; two cards new; David closed three tests and sent five back. Updated at ${BUILT} with the Shopify GraphQL sync and 21405 (EWS) flagged as priorities; the board had not changed since 18:13. David's pace is the estimated minutes of the tests he closed per working day over 21–29 Sep. Nobody has ticked an item since Thursday 24th. “Ready” means the child task sits in <em>Ready to Start</em>; “unblocked” means no Coding or Code Review task is still open on the same card.`
};

// "Friday" read on a Wednesday is ambiguous: pin last week's to its date, and name next week's
const FIX = [[/on Friday that only/g, "on 25 Sep that only"], [/In progress since Friday/g, "In progress since 25 Sep"], [/on the board since Friday/g, "on the board since 25 Sep"],
  [/about Friday(?! 2)/g, "about Friday 2 Oct"], [/code merged on Friday/g, "code merged on 25 Sep"], [/code merged Friday, ready now/g, "code merged 25 Sep, ready now"],
  [/siblings were abandoned on Friday/g, "siblings were abandoned on 25 Sep"], [/in progress since Friday\)/g, "in progress since 25 Sep)"], [/to 11\.18 on Friday/g, "to 11.18 on 25 Sep"]];
const walk = o => { for (const k of Object.keys(o)) { if (typeof o[k] === "string") { for (const [re, r] of FIX) o[k] = o[k].replace(re, r); } else if (o[k] && typeof o[k] === "object") walk(o[k]); } };
walk(N);
fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions; David ready ' + readyMins + ' min = ' + days(readyMins) + ' days at ' + PACE + '/day');
