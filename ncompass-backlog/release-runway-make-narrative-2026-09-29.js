// Tuesday 29 Sep narrative, built from Monday's: unchanged items are copied by id (so their tick keys
// stay stable), changed ones are patched, finished ones are dropped, new ones are minted.
// Every hand-written claim carries `needs`, which build.js checks against tonight's open-tasks.json.
const fs = require('fs');
const M = JSON.parse(fs.readFileSync('narrative-2026-09-28.json', 'utf8'));
const byId = Object.fromEntries(M.lanes.flatMap(L => L.items).map(i => [i.id, i]));
const keep = (id, patch = {}) => {
  if (!byId[id]) throw new Error('no item ' + id + ' in Monday\'s narrative');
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

const N = {
  titleDate: '',
  mastDate: 'Tue 29 Sep · built Mon 28 Sep 18:48 · EWS is blocked from Thursday',
  thesis: `Monday cleared the two things that had been stuck all week: <strong>Joe merged the whole train</strong> (1118 → 1119 → 1120), and David closed both Reliant tests and six more. Tuesday's constraint is the calendar. <strong>Exchange Online starts blocking EWS on Thursday.</strong> The Graph migration (21405) is ready to test, but about two days of Reliant and BAW testing sit ahead of it, so under the standing order David starts it on Thursday itself. <strong>Tuesday is the last day it can be tested and still merge before the block</strong> — decision 1. Either way, three BAW cards on 1118 can be tested on Tuesday for the next point release: 21478 (tested Monday), 21620 (20 minutes) and 20718.`,
  people: M.people,
  ownerLabel: M.ownerLabel,
  notes: {
    Neil: '15221 first — the only Reliant review, and David\'s test waits on it. Then four BAW reviews, 11.18, and the 11.19 chain bottom-up.',
    Ian: '21478 first — David has already tested it, so your review is its last step. Then 19098\'s check, the Sync Tool pair, 11.18 and the 11.19 run.',
    Joe: 'The three-commit merge-up first — ten minutes, clean. Then 20725\'s BAW review, 21500\'s two problems, and merges as each test passes.',
    David: '18435 at 09:00, 15221 once Neil has reviewed it, then three BAW cards for the point release. 21405 (EWS) is decision 1 and may take your whole Tuesday.',
    Rupert: 'EWS first: the prerequisites and the message to customers, before Thursday. Then the decisions, 21478\'s release note and 14196\'s encryption question.',
    Jordan: '21369 first — its review finished on Monday. Then the two 300-minute 11.17 tests, then 11.18.',
    Daniel: '14731 first — its fifth working day ready. Then 16310, then your 11.18 work.',
    Duncan: 'Three Reliant tests, all in progress, then the 11.17 documentation.',
    Chris: 'One Reliant 11.17 test, 300 minutes, then one BAW documentation task.',
    Christopher: 'One Sync Tool test — it ships with the Sync Tool, not with NCompass.',
    Sam: 'The spec review first, then 18998 — its review has no reviewer, so check before testing.',
    Ben: 'Three BAW cards are waiting on your answers — those first. Then 20725\'s documentation.',
    Nathan: 'One 11.18 test, 300 minutes.',
    Charlie: 'One documentation task.',
    Harrison: 'One spec review — the card cannot be coded until it is done. Then 21618\'s documentation.',
    Nicola: 'One documentation task, on a Reliant card.'
  },
  tiles: [
    { who: 'David', label: 'David', n: '60 h', what: 'ready and unblocked · about two days of Reliant and BAW ahead of the 8-hour EWS test', bind: true },
    { who: 'Neil', label: 'Neil', n: '25', what: 'reviews · the one Reliant review (15221) gates David · three BAW reviews new since Friday', bind: true },
    { who: 'Ian', label: 'Ian', n: '34', what: 'reviews · 21478 BAW first — already tested, the review is its last step' },
    { who: 'Joe', label: 'Joe', n: '3 + 2', what: 'reviews + 21500\'s two problems · then seven merges as tests pass' },
    { who: 'Rupert', label: 'Rupert', n: 'EWS', what: 'prerequisites and the customer message before Thursday · 13 drafted release notes' },
    { who: 'Jordan', label: 'Jordan', n: '22 h', what: 'five tests · 12 h of it is half of all the testing left in 11.17' }
  ],
  steering: [
    '<b>Applied</b> — Reliant → BAW → Coding Version ascending → Priority, to every queue. BAW-<em>tagged</em> cards rank as BAW.',
    '<b>Not applied, flagged</b> — the EWS deadline, Thursday 1 October. The standing order is kept; making 21405 David\'s Tuesday 09:00 is decision 1.',
    '<b>Expired</b> — Monday\'s plan. Done: both Reliant tests (1495 and 17977 are closed) and six more of David\'s; the train, merged by Joe at 17:23–17:24 rather than by Neil. Not done: 14731 (Daniel, now five days ready), 18435 (still in progress), 15221 (still unreviewed).',
    '<b>Dropped</b> — Friday\'s decision 2, a task for the train: it was merged without one. Three schema commits from Monday evening are the whole difference now, and they merge clean.',
    '<b>Settled on the board</b> — 15221\'s review moved from Joe to Neil (Joe, Monday 10:10), which answers half of Friday\'s self-review question. 14082\'s PR 2815 now targets releases/1119, not 1116.',
    '<b>Lapsed, not re-asked</b> — the Agreement Wizard deferral; the fifteen PRs stay at the bottom of Ian\'s list. <b>Carried</b> — the Anywhere Projects cluster on 11.19 with PRs into releases/1118; 18620 Reliant back in test.',
    '<b>Corrected</b> — 21369 has a pull request: Sync Tool PR 3569, open since Wednesday 23rd. Friday\'s and Monday\'s pages listed it as “no PR yet”. Sync Tool PRs now link to the Sync Tool repository.',
    '<b>New flags</b> — 15221\'s test was set ahead of its review (decision 2); 19155 and 19173 were reopened at 06:53 on Monday with no tasks, so they sit on nobody\'s list (decision 3); 18998\'s review has no reviewer (decision 4); 21606\'s <em>Compile code</em> task has no owner.'
  ],
  lanes: [
    {
      rank: 'P0', colour: 'stop',
      title: 'One date, and one ten-minute merge',
      sub: 'The EWS prerequisites outrank the customer order because 21405 cannot be tested at all without them, and Thursday is fixed. The merge-up is here because the train went from 8 commits to 58 and three conflicts in a single day last week.',
      items: [
        {
          id: 'p0-rupert-ews', who: 'Rupert', when: 'before 09:00 Tuesday', mins: 'admin',
          what: `EWS → Graph (${W(21405)}): the prerequisites, and the message to Exchange Online customers.`,
          why: 'Still unconfirmed on the board since Friday: Graph <em>Mail.*</em> delegated permissions on both app registrations (0d518c0c… and cb1726c9…), and a test tenant with EWS switched off and admin consent given — David cannot start the 480-minute test without them. And the customer side: even if 21405 is tested on Tuesday and merged on Wednesday, each Exchange Online site still needs the new build installed and admin consent given. What keeps their email sweeps running on Thursday is their tenant admin allow-listing EWS (<em>EWSEnabled</em> plus app 0d518c0c… on the allow list), and that message has to reach them before then.',
          needs: ['21405|Test|David']
        },
        {
          id: 'p0-joe-train-t29', who: 'Joe', when: 'first', mins: '10m',
          what: `Merge <span class='id'>releases/1118</span> → 1119 → 1120 again — three commits, both test-merges clean.`,
          why: 'You merged the train at 17:23 on Monday. Since then Cocoder reserved schema steps 6340–6344 on 1118 for 20725 and 21618, so 1118 reads 6345 while 1119 and 1120 read 6340. After both steps, 1120 must read 6345 with 6340–6344 in order. Last week one day of waiting took this from 8 commits and clean to 58 and three conflicts.'
        }
      ]
    },
    {
      rank: 'P1', colour: 'accent',
      title: 'Reliant first, then BAW — across every release',
      sub: 'Reliant since Friday: 1495 and 17977 are Done; 15221\'s review moved to Neil; 14731 is on its fifth day ready. BAW: 21620 merged into 1118 at 16:45 on Monday, and with 21478 (tested Monday) and 20718 it makes three BAW cards for the next 11.18 point release. Five BAW cards are new since Friday.',
      items: [
        {
          id: 'p1-neil-15221', who: 'Neil', when: 'first', mins: '60m',
          what: `Review ${REL} ${W(15221)} — wrong engineer picked for field calls (PR ${P(3602)}, Joe's own).`,
          why: 'Joe handed it to you at 10:10 on Monday. The task reads <em>To Do</em> because Joe set David\'s test to go first on a feature build; the page keeps review first (decision 2). Cocoder\'s Friday notes on the card list three judgement calls — start there. David\'s Reliant test follows your review.',
          needs: ['15221|Code Review|Neil']
        },
        keep('p1-david-18435', {
          when: '09:00', whenCls: undefined,
          what: `Finish ${BAW}-tagged ${W(18435)} — Pacifica PCE warranty as a new provider.`,
          why: 'In progress since Friday; its code is on releases/1118 (PRs 3432 and 3523, both completed). Nothing else is open on the card, so it waits on nobody — your 09:00 while Neil reviews 15221, the Reliant card the standing order would otherwise put first. If decision 1 comes back yes, 21405 takes this slot and everything below moves a day.'
        }),
        {
          id: 'p1-david-15221', who: 'David', when: 'after Neil\'s review', whenCls: 'soft', mins: '120m',
          what: `Then ${REL} ${W(15221)} — as soon as Neil's review is done, about 10:30.`,
          why: 'Joe asked for this test on the feature build <em>11.18.PR232-feature15221</em>. Try the new days-ahead setting, and the case he describes: preferred carrier free only on day 3, another carrier on day 1. If it books the wrong one, pass it back to Joe with the steps.',
          needs: ['15221|Test|David', '15221|Code Review|Neil']
        },
        keep('p1-daniel-14731', {
          what: `Test ${REL} ${W(14731)} — Market Place Future Dates. <strong>Its fifth working day ready.</strong>`,
          why: 'Its review is done, and Joe merges PR <span class=\'id pr\'>3521</span> once you pass it. David noted on Friday that only B&amp;Q staging can be used — there are no credentials for Tesco staging and the OnBuy account is not active — so test on B&amp;Q and say so in your comment. The documentation task on the same card is yours too.'
        }),
        keep('p1-duncan-reliant', {
          what: `Your three ${REL} tests — all three in progress.`,
          why: '18620 Aftership is the one that dropped out of the release-notes twelve on the 23rd. 19744\'s card still reads <em>Queued for Sprint</em> although you are testing it.'
        }),
        keep('p1-chris-18066', { why: 'Reliant and 11.17 — first on both keys, and the only 11.17 Reliant test not yet started. Unchanged since Tuesday 22nd.' }),
        keep('p1-rupert-20234'),
        keep('p1-ian-baw', {
          mins: '2 items',
          when: '07:00',
          what: `Your two ${BAW} items — 21478 first: David has already tested it.`,
          why: `${W(21478)} has <strong>no pull request</strong>: Joe's fix went straight onto releases/1118 as commit 84c5a56fb7, so review the commit. David closed its test on Monday, so your review is the last step before it goes in the point release. ${W(19098)} merged on Friday, but its test is held on your task — <em>check why the order is not split on field call completion</em>.`,
          queueAppend: [
            `<span class='c'>commit 84c5a56fb7</span> <span class='c'>#${W(21478)}</span> ${BAW} Reports erroring in the Scheduled Task tab <em>11.18 · review the commit · already tested</em>`,
            `<span class='c'>investigation</span> <span class='c'>#${W(19098)}</span> ${BAW} Why is the order not split on field call completion? <em>11.18 · merged Friday · test held</em>`
          ],
          needs: ['21478|Code Review|Ian', '!21478|Test', '19098|Check why|Ian']
        }),
        keep('p1-neil-baw', {
          when: 'after 15221',
          what: `Your four ${BAW} reviews — three are new since Friday.`,
          why: '21606 is Joe\'s (PR 3607, live) and its <em>Compile code</em> task has no owner — say who builds it when you approve. 21618 and 19970 are Cocoder drafts from Monday; 21167 is unchanged since last week.'
        }),
        {
          id: 'p1-joe-baw', who: 'Joe', when: 'then', mins: '90m',
          what: `Review ${BAW} ${W(20725)} — Supplier Returns: assignment, notes and comms (Cocoder's draft, 11.20).`,
          why: 'New on Monday. Its schema steps 6340–6343 are the ones your merge-up carries to 1120.',
          queueFrom: ['reviews', 'Joe', { cust: 1 }],
          needs: ['20725|Code Review|Joe']
        },
        {
          id: 'p1-rupert-bawnotes', who: 'Rupert', when: 'as each test passes', whenCls: 'soft', mins: '4 notes',
          what: `Release notes for the BAW cards in the next 11.18 point release — <strong>21478's is the only one not drafted</strong>.`,
          why: '21620, 20718 and 18944 are drafted: accept and close once David passes them. 21478 has no draft; its task opens when Ian has reviewed the commit.',
          queueAppend: [
            `${W(21478)} ${BAW} Reports erroring in the Scheduled Task tab <em>11.18 · WRITE · after Ian's review</em>`,
            `${W(21620)} ${BAW} Product Balances dates order <em>11.18 · drafted · after David's test</em>`,
            `${W(20718)} ${BAW} Suggest: Company Wide as default <em>11.18 · drafted · after David's test</em>`,
            `${W(18944)} ${BAW} Deallocate PO items from sales <em>11.18 · drafted · after David's test and Joe's merge</em>`
          ],
          queueFrom: NONE,
          needs: ['21478|Update release notes|Rupert', '21620|Update release notes|Rupert', '20718|Update release notes|Rupert', '18944|Update release notes|Rupert']
        },
        {
          id: 'p1-david-baw-t29', who: 'David', when: 'then', mins: '150m',
          what: `Then ${BAW} on 11.18 — three cards for the next point release.`,
          why: '21620 merged into 1118 at 16:45 on Monday and is a 20-minute test. 18944\'s PR 3537 was rebased and reviewed; Joe merges it once you pass it. 20718 has been on 1118 since the 23rd, but Joe changed the company-wide filters at 13:43 on Monday — use a build from after that.',
          queueFrom: ['david', null, { cust: 1, ver: '11.18' }],
          exclude: [18435]
        },
        {
          id: 'p1-david-wed', who: 'David', cls: 'is-later', when: 'Wednesday', whenCls: 'later', mins: '495m',
          what: `<strong>Wednesday — do not start these on Tuesday.</strong> ${BAW} on 11.19 and 11.20.`,
          why: `${W(18677)} joins once you close your question on it (task ${W(21593)}): Rupert answered at 16:50 on Monday — it is expected, because Area Management counts as in use once any area data is set, so no coverage means nobody is available. Set its test back to Ready when you pick it up.`,
          queueFrom: ['david', null, { cust: 1, ver: ['11.19', '11.20'] }],
          queueAppend: [`${W(18677)} ${BAW} New engineer available for all areas by default <em>11.19 · 90m · test To Do until you close 21593</em>`],
          needs: ['18677|Expected outcome|David', '18677|Test|David']
        },
        keep('p1-ben-baw', {
          why: 'Unchanged since Wednesday 23rd. Each is a card that cannot move until you reply.',
          queueAppend: [`${W(20725)} ${BAW} Supplier Returns: assignment, notes and comms <em>11.20 · Documentation · new on Monday</em>`],
          needs: ['20725|Documentation|Ben']
        }),
        keep('p1-harrison', {
          mins: '2 items',
          what: `Spec review — ${W(18895)} ${BAW}: end dates for competitor pricing. Then the documentation for ${W(21618)} ${BAW} (summary window on custom reports), new on Monday.`,
          why: 'The spec review first: 18895 cannot be coded until it is done. Unchanged since Tuesday 22nd.',
          needs: ['18895|Spec Review|Harrison', '21618|Documentation|Harrison']
        }),
        keep('p1-sam-spec'),
        keep('p1-nicola')
      ]
    },
    {
      rank: 'P2', colour: 'accent',
      title: '11.17 — what remains',
      sub: 'No 11.17 code has merged since Wednesday 23rd. What is left: about 1,470 minutes of testing across Jordan, Chris W, Duncan, Daniel and Sam; Ian\'s Sync Tool reviews; and eight cards that are In Progress with nothing open on them.',
      items: [
        keep('p2-ian-synctool', {
          mins: '2 reviews',
          what: 'Your two 11.17 Magento reviews — <strong>Sync Tool cards</strong>, one PR in the Sync Tool repository.',
          why: 'PR 3532 targets the Sync Tool\'s releases/51.11.17, not NCompass. 21265\'s PR 3549 is stacked on 20839\'s branch, so 3532 goes first. Christopher Li holds 20839\'s test; Jordan holds 21265\'s.',
          queueAppend: [
            `${ST(3532)} <span class='c'>#${W(21195)}</span> Magento 2 department sync diverges from the category tree <em>11.17 · 90m review → 180m test</em>`,
            `${ST(3532)} <span class='c'>#${W(20839)}</span> Magento 2 Sync Categorisation <em>11.17 · 30m review · test on Christopher Li</em>`
          ]
        }),
        keep('p2-chrisli-20839', { why: 'A Sync Tool card: test on a Sync Tool build, not NCompass. Ian\'s review of PR 3532 is still open, so check with him which build is current.' }),
        keep('p2-jordan-1117', {
          when: '09:00', mins: '720m',
          what: 'Three 11.17 tests — 21369 first: its review finished on Monday.',
          why: `${W(21369)} (gift-card web sale import) is a Sync Tool card — PR ${ST(3569)} — so test it on a Sync Tool build; Joe merges it once you pass it. 14698's PR <span class='id pr'>3500</span> is live and mergeable. These three are half of the testing left in 11.17.`,
          needs: ['21369|Test|Jordan']
        }),
        keep('p2-daniel-16310'),
        keep('p2-sam-18998', {
          what: `Test ${W(18998)} — IIS concurrency. <strong>Check first:</strong> the card is in Queries and its code review has no reviewer.`,
          why: 'Its code is a linked commit with no pull request, and the Code Review task is unassigned (decision 4). Read the query on the card before spending the 60 minutes.',
          needs: ['18998|Test|Sam', '18998|Code Review|']
        }),
        keep('p2-duncan-docs'),
        {
          id: 'p2-rupert-1117close', who: 'Rupert', mins: '8 cards',
          what: 'Eight more 11.17 cards are In Progress with nothing open on them — close them, or give them a task.',
          why: 'Five are EPRL cards: check whether they ride with 14698\'s PR 3500 (Jordan\'s test) before closing them. 16008 is Reliant. 19262 is BAW and in Queries with no Queries task. 20234 is in P1.',
          queueAppend: [
            `${W(12721)} EPRL_cache not updating <em>11.17 · EPRL</em>`,
            `${W(12750)} EPRL not populating feature when configured <em>11.17 · EPRL</em>`,
            `${W(13419)} EPRL link not using the new regulation label <em>11.17 · EPRL</em>`,
            `${W(13966)} EH Services — products not linking to EPRL <em>11.17 · EPRL</em>`,
            `${W(18347)} Postle — EPRL EAN matching <em>11.17 · EPRL</em>`,
            `${W(16008)} ${REL} eBay requested delivery date <em>11.17</em>`,
            `${W(18359)} Sync Tool Config Editor <em>11.17</em>`,
            `${W(19262)} ${BAW} Fix the pick list by location <em>11.17 · card in Queries</em>`
          ],
          queueFrom: NONE,
          needs: ['!12721', '!12750', '!13419', '!13966', '!18347', '!16008', '!18359', '!19262']
        }
      ]
    },
    {
      rank: 'P3', colour: 'accent',
      title: '11.18 — the rest',
      sub: 'Monday merged 21500, 21235 and 21620 into 1118. The 11.18 card with a date on it is not a customer card: 21405, the EWS migration.',
      items: [
        {
          id: 'p3-david-ews', who: 'David', when: 'DEADLINE Thu 1 Oct', mins: '480m',
          what: `<strong>${W(21405)} — EWS → Graph</strong>, the one with a deadline.`,
          why: 'Under the standing order you reach this on Thursday, the day Exchange Online starts blocking EWS. Decision 1 asks Rupert whether it becomes your Tuesday 09:00 instead; if it does, the page flips and everything above moves a day. It needs a test M365 tenant with EWS switched off and the Graph permissions in Rupert\'s P0 item before it can start at all.',
          queueFrom: ['david', null, { card: 21405 }],
          needs: ['21405|Test|David']
        },
        keep('p3-david-fill', {
          why: '14196 has an open question for Rupert about encryption (Ian\'s task) — leave it until he answers. 21235 merged on Monday.',
          exclude: [21405]
        }),
        {
          id: 'p3-joe-21500b', who: 'Joe', when: 'then', mins: '2 answers',
          what: `${W(21500)} came back from David's test on Monday with two problems — both on you.`,
          why: 'PR 3605 only hid one column in Menu Admin (a one-line change), so neither problem looks like something it caused — more likely existing behaviour. Say so on the tasks or fix them; David re-tests once you answer. The change is already on 1118.',
          queueAppend: [
            `<span class='c'>task</span> ${W(21633)} Cannot add reports or report groups to a menu item <em>raised by David, Monday 16:54</em>`,
            `<span class='c'>task</span> ${W(21634)} Favourites → Customers opens the Additional Reports window instead of the report <em>raised by David, Monday 16:56</em>`
          ],
          queueFrom: NONE,
          needs: ['21500|Unable to add|Joe', '21500|Trying to open|Joe', '21500|Test|David']
        },
        keep('p3-ian-1118', { mins: '3 reviews · 9 cards' }),
        keep('p3-neil-1118', {
          what: 'Your two other 11.18 reviews.',
          queueFrom: ['reviews', 'Neil', { ver: '11.18', cust: 2 }]
        }),
        {
          id: 'p3-rupert-14196', who: 'Rupert', mins: 'review',
          what: `${W(14196)} Support Notes — Ian's task asks you to review its encryption requirements.`,
          why: 'Ian raised it on Friday 25th and marked the card as pending your answer. Since then Joe\'s code review has closed and David\'s 180-minute test has gone ready — decide before David spends it.',
          needs: ['14196|RHW|Rupert', '14196|Test|David']
        },
        keep('p3-joe-merges', {
          mins: '7 merges',
          what: 'Merges waiting on testers — each one is your task, To Do until its test passes.',
          queueAppend: [
            `${P(3521)} <span class='c'>#${W(14731)}</span> ${REL} Market Place Future Dates <em>after Daniel · still a draft</em>`,
            `${P(3578)} <span class='c'>#${W(21405)}</span> EWS → Graph migration <em>after David · still a draft · deadline Thursday</em>`,
            `${P(3537)} <span class='c'>#${W(18944)}</span> ${BAW} Deallocate PO items from sales <em>after David · rebased and reviewed</em>`,
            `${P(3500)} <span class='c'>#${W(14698)}</span> EPRL energy labels <em>11.17 · after Jordan</em>`,
            `${ST(3569)} <span class='c'>#${W(21369)}</span> Gift-card web sale import error <em>11.17 · Sync Tool · after Jordan</em>`,
            `${P(2815)} <span class='c'>#${W(14082)}</span> Finance House refund changes <em>11.19 · after David · now targets releases/1119</em>`,
            `<span class='c'>#${W(19860)}</span> Shopify OAuth store registration <em>11.18 · after Nathan</em>`
          ],
          needs: ['14731|Merge|Joe', '21405|Merge|Joe', '18944|Merge|Joe', '14698|Merge|Joe', '21369|Merge|Joe', '14082|Merge|Joe', '19860|Merge|Joe']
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
      sub: 'Monday merged two BAW cards into 1119 (21290 and 20062, with 1345 stacked on 20062). Cocoder opened four draft PRs into 1119 and 1120 on Monday; they are already in the review queues. Rupert\'s thirteen release notes are all drafted.',
      items: [
        keep('p4-ian-1119', { why: 'All merge clean. PR 3308 covers two cards for one review. 14802 is new — Cocoder\'s draft from Monday.' }),
        keep('p4-neil-1119', {
          only: byId['p4-neil-1119'].only.filter(c => c !== 1345),
          why: `The chain is listed in dependency order, not by cost. ${W(21472)} Stock Move for Bins is your own card and its PR conflicts — decision 4. 20034 conflicts too, and its card is in Queries.`
        }),
        keep('p4-joe-rest', {
          what: 'Your two 11.20 reviews.',
          why: 'Both unchanged since last week.',
          queueFrom: ['reviews', 'Joe', { ver: ['11.19', '11.20'], cust: 2 }]
        }),
        keep('p4-rupert-notes', {
          mins: '13 cards',
          what: 'Thirteen cards need only your release note — all drafted, all accept-and-close. Three of them (21499, 21142, 14536) closed their tests on Monday.'
        }),
        keep('p4-david-later')
      ]
    },
    {
      rank: 'P5', colour: 'accent',
      title: 'Cutting the pull-request list',
      sub: '<strong>101</strong> active — eight merged since Friday, none abandoned, five opened (four of them Cocoder drafts, already in the review queues). Every PR below has its own box, and the counter shrinks as they are ticked.',
      items: [
        keep('p5-donecards', {
          what: `Two PRs whose cards were reopened on Monday — ${W(19155)} and ${W(19173)}, both Bunny Performance.`,
          why: 'You closed both cards on Friday with their PRs still open drafts; they were reopened to In Progress at 06:53 on Monday, but with no tasks, so they sit on nobody\'s list. Merge the PRs if the change is wanted, abandon them if not (decision 3).',
          needs: ['!19155', '!19173']
        }),
        keep('p5-aw', { when: 'no decision since Thursday 24th', why: 'Held to Thursday 24th by the decision of Tuesday 22nd; the date has passed with no call, so they sit at the bottom of your list rather than being asked about again. 3366 conflicts; five of the verification tasks are already Done.' }),
        keep('p5-stack'),
        keep('p5-notes', {
          prs: 13, mins: '−13 · 30m',
          queueAppend: byId['p5-notes'].queueAppend.filter(r => !r.includes('3594'))
        }),
        keep('p5-old', {
          prs: 3, mins: '−3 · your call',
          what: 'The three ancient PRs — two in conflict since the 1118 merge.',
          queueAppend: byId['p5-old'].queueAppend.filter(r => !r.includes('2815'))
        })
      ]
    }
  ],
  decisions: [
    {
      q: 'EWS is blocked from Thursday. Make 21405 David\'s Tuesday 09:00?',
      c: 'Tuesday is the last day it can be tested (480 minutes) and merged on Wednesday, before the block. Under the standing order about two days of Reliant and BAW testing sit ahead of it, so David starts it on Thursday. Moving it first delays 18435, 15221 and the three BAW point-release tests by a day. Either way it needs the Graph permissions and a test tenant first (your P0 item), and Exchange Online customers are safe on Thursday only if their admin allow-lists EWS or they have the new build installed and consented. Say the word and the page flips.'
    },
    {
      q: '15221 — test before review, as Joe asked?',
      c: 'Joe set David\'s test ready on a feature build (11.18.PR232-feature15221) and moved Neil\'s review to To Do behind it. Your rule is review first, so the page has Neil review at the start of his day and David test from about 10:30. If testing a feature build before its review is fine when the developer asks for it, David can start at 09:00 instead.'
    },
    {
      q: '19155 and 19173 — ship or drop?',
      c: 'Ian closed both on Friday with PRs 3422 and 3517 still open drafts; they were reopened to In Progress at 06:53 on Monday, with no tasks, so nobody has them. Give them review and test tasks to ship them, or abandon both PRs and close the cards.'
    },
    {
      q: 'Who reviews 21472 and 18998?',
      c: '21472 is Neil\'s own card with its review on Neil, and PR 3596 conflicts. 18998 is 11.17: its Code Review task has no reviewer and it has no pull request, while Sam\'s test is ready. Joe settled the same question for 15221 on Monday by handing it to Neil.'
    },
    {
      q: '21478 went onto releases/1118 with no pull request. One-off, or should that stop?',
      c: 'Unanswered since Friday. It has now passed David\'s test, so Ian\'s review of the commit is the last step before it ships in the point release — after the change is already on the release branch.'
    }
  ],
  footer: 'Figures read from Azure DevOps and the repository between 18:27 and 18:48 on Monday 28 Sep 2026: 101 active pull requests, 450 cards across 11.17–11.20, 1,677 open child tasks. Compared with Friday 18:42: eight PRs completed, none abandoned, five opened; three cards Done (1495 and 17977 Reliant, 16879 BAW); six cards new to these releases, five of them BAW; David closed eight tests. Nobody has ticked an item since Thursday 24th, so the board is the only progress signal. “Ready” means the child task sits in <em>Ready to Start</em>; “unblocked” means no Coding or Code Review task is still open on the same card.'
};

fs.writeFileSync('narrative.json', JSON.stringify(N, null, 2) + '\n', 'utf8');
const n = N.lanes.flatMap(L => L.items);
console.log('narrative.json: ' + n.length + ' items, ' + n.reduce((s, i) => s + (i.needs || []).length, 0) + ' claims, ' + N.decisions.length + ' decisions');
