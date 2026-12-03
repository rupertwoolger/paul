// Plan vs actual for one working day (Rupert, 30 Sep): what the team achieved, and where each
// person's day differed from their running order — "plan was X, you did Y". Reports only: it never
// reorders anything, and a difference is not a fault (a note or a blocker usually explains it).
//   node dayreview.js --page plan-page.html --events day-events.json --narrative narrative-of-that-plan.json
//                     --then open-at-plan.json --now open-now.json --est est-at-plan.json [--pace 740] [--notes notes.json]
// --page    the page that was live that day (copy it BEFORE rebuilding)
// --events  from dayevents.ps1: tasks/cards closed, tasks raised, PRs completed, train merges
// --narrative  that plan's narrative: each hand-written item's `needs` names the task it is about
// --now/--then  open tasks now and at plan time, to spot work started but not finished
// --est     the plan-time estimates (sizes each unit by the person's own role on the card)
// --pace    David's estimated minutes per day (default 740); everyone else is cut at 450
// --notes   the page's plan notes [{who, item, text, at}]
// --prs     fresh pr-detail.json (active PRs): a Merge task closed while the card's PR is still active
//           is listed as closed without a merge
// Test then merge (5 Oct): a card is DELIVERED when its Merge task closes or its PR completes into a
// release branch; a Test task closing is the tester's progress, the card's PR is still open after it.
// Merge tasks closed count as the developer's work; a PR completed with no Merge task closed on its
// cards that day is listed as merged outside the chain (dayevents.ps1 attaches the cards' chain tasks).
// --from    HH:MM the plan went live, when it went out late (Fri 2 Oct: 12:30). Only work from then on
//           is judged against it, and each person's day is cut at the share of their hours left;
//           the "Achieved" totals still cover the whole day.
// --until   HH:MM the plan was replaced, when a second plan went out the same day (Mon 5 Oct: the
//           morning ran on Sunday's build until 14:33). Only work before then is judged against it.
//           Run once per plan, each with its own --page/--narrative/--then; the carry-over counts at
//           most once per day, so the second run never double-counts an item.
// Ticks are NOT evidence (Rupert, 30 Sep): done means a work item closed, a PR merged or a train merge
// landed that day. An item the board cannot show (an admin task, a message sent) reads '?', never done.
// Writes dayreview.md (for the report to Rupert) and dayreview.json.
const fs = require('fs');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const opt = k => { const f = arg(k); return f && fs.existsSync(f) ? rd(f) : null; };
const html = fs.readFileSync(arg('page'), 'utf8');
const evAll = rd(arg('events'));
// A plan that went out late is judged only on what happened after it went out (event times are UK time).
const FROM = arg('from'), UNTIL = arg('until');
const afterPlan = x => (!FROM || String(x.at || '') >= evAll.day + 'T' + FROM) && (!UNTIL || String(x.at || '') < evAll.day + 'T' + UNTIL);
const ev = (FROM || UNTIL) ? { ...evAll, closed: (evAll.closed || []).filter(afterPlan), created: (evAll.created || []).filter(afterPlan),
  removed: (evAll.removed || []).filter(afterPlan), prs: (evAll.prs || []).filter(afterPlan), git: (evAll.git || []).filter(afterPlan) } : evAll;
const tidy = s => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+([),.:;!?])/g, '$1').trim();
// a span, or since 20 Oct an <a href> (build.js linkIds): anything between the class and the number (27 Oct 2026)
const wiIds = s => [...s.matchAll(/class=['"]id wi['"][^>]*>(\d+)</g)].map(m => +m[1]);
const prIds = s => [...s.matchAll(/class=['"]id pr(?: st| was)?['"][^>]*>(\d+)</g)].map(m => +m[1]);
const kindOf = t => String(t || '').split(' - ')[0];
// Test then merge (5 Oct 2026): the developer's Merge task is the step that completes the PR once the
// test passes - "Merge after Testing Completed Successfully - <card>", the hand-typed "Merge After
// Testing", or the older "Merge and build" spelling. "Merge Schema Branch" is a different kind.
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
const isMerge = t => MERGE_RE.test(String(t || ''));
const kindLabel = t => isMerge(t) ? 'merge' : kindOf(t).toLowerCase();
const toRelease = tgt => /^(releases\/|v\/)/.test(String(tgt || ''));
const SPECIAL = { 'Chris Weeks': 'Chris', 'Christopher Li': 'Christopher', 'David Pinder': 'Pinder', 'Copilot Coding': 'Cocoder' };
const LABEL = { Chris: 'Chris W', Christopher: 'Chris Li', Pinder: 'David P' };
const keyOf = name => !name ? '' : (SPECIAL[name] || name.split(' ')[0]);
const nameOf = k => LABEL[k] || k;
const short = (s, n = 60) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const onDay = iso => { const d = new Date(iso); if (isNaN(d)) return false; return d.toLocaleDateString('en-CA', { timeZone: 'Europe/London' }) === ev.day; };   // UK day, BST or GMT (26 Oct 2026)
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// 1. each person's running order, as the page showed it
const plan = {};
for (const m of html.matchAll(/<li class="item[^"]*" data-who="(\w+)" data-seq="(\d+)"[^>]*>([\s\S]*?)\n      <\/li>/g)) {
  const [, who, seq, body] = m;
  const id = (body.match(/<input class="tick" type="checkbox" id="([^"]+)"/) || [])[1];
  // the item text is a <div> since 20 Oct (a label wrapping links turned clicks into ticks); older pages used <label>
  const label = (body.match(/<(label|div) class="item-what"[^>]*>([\s\S]*?)<\/\1>/) || [])[2] || '';
  const ol = (body.match(/<ol class="prq">([\s\S]*?)<\/ol>/) || [])[1] || '';
  // the merge-up names a branch AND where it goes ("releases/1118 → 1119"); "targets releases/1119" on a PR row is not it
  const isTrain = s => /releases\/11\d\d\s*(→|->)/.test(tidy(s));
  const rows = [...ol.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(r => ({ text: short(tidy(r[1]), 70), cards: wiIds(r[1]), prs: prIds(r[1]), train: isTrain(r[1]) }));
  const units = rows.length ? rows : [{ text: short(tidy(label), 70), cards: wiIds(label), prs: prIds(label), train: isTrain(label) }];
  // an item the page itself said waits on someone ("when Joe's review is done", "after Duncan answers",
  // merges "as each test passes")
  const when = body.match(/<span class="when([^"]*)">([^<]*)<\/span>/) || [];
  const gated = /\bsoft\b/.test(when[1] || '') && /^(when|after|as each|as soon as|once)\b/i.test((when[2] || '').replace(/&#39;/g, "'").trim());
  (plan[who] = plan[who] || []).push({ seq: +seq, id, label: short(tidy(label), 80), units, fromRows: rows.length > 0, gated });
}
Object.values(plan).forEach(list => list.sort((a, b) => a.seq - b.seq));

// 2. what each person did that day
const did = {};
const bucket = k => (did[k] = did[k] || { closed: [], raised: [], prs: [], started: [], git: [] });
const STANDARD = /^(Test|Code Review|Coding|Update release notes|Documentation|Internal Release Notes|Compile code|Merge|Queries)\b/;
for (const c of ev.closed || []) bucket(keyOf(c.by || c.assigned)).closed.push(c);
for (const c of ev.created || []) if (!STANDARD.test(c.title)) bucket(keyOf(c.by)).raised.push(c);
for (const p of ev.prs || []) bucket(keyOf(p.by)).prs.push(p);
for (const g of ev.git || []) bucket(keyOf(g.by)).git.push(g);
const now = opt('now'), then = opt('then');
if (now && then) {
  const before = new Map(then.items.map(t => [t.id, t.fields['System.State']]));
  for (const t of now.items) {
    const was = before.get(t.id), st = t.fields['System.State'];
    if (st === 'In Progress' && was && was !== 'In Progress') bucket(keyOf(t.fields['System.AssignedTo'] && t.fields['System.AssignedTo'].displayName)).started.push({ id: t.id, parent: t.fields['System.Parent'], title: t.fields['System.Title'] });
  }
}
const notes = opt('notes') || [];

// Which cards does an item actually ask THIS person to move? A hand-written item names its task in
// `needs` ("21472|Code Review|Neil"); a generated queue item is the person's own open task on the
// card at plan time. Anything else on the card (Rupert's release note on the EWS card, say) is not
// what the item was about, so it is not evidence either way — the unit reads '?'.
const narr = opt('narrative');
const needsById = {};
if (narr) for (const L of narr.lanes) for (const it of L.items) needsById[it.id] = it.needs || null;
const ownAtPlan = {};
if (then) for (const t of then.items) {
  const k = keyOf(t.fields['System.AssignedTo'] && t.fields['System.AssignedTo'].displayName);
  (ownAtPlan[k] = ownAtPlan[k] || new Set()).add(t.fields['System.Parent']);
}
const ownCards = (who, it) => {
  const needs = needsById[it.id];
  const own = new Set(needs ? needs.filter(n => !n.startsWith('!')).map(n => n.split('|')).filter(p => p[2] === who).map(p => +p[0]) : []);
  // a queue row is the person's own work when they held a task on its card at plan time; a label with
  // no rows (an admin item) is judged by its needs alone, so an unrelated task on the card is not evidence
  if (!needs || it.fromRows) for (const c of (ownAtPlan[who] || [])) own.add(c);
  return own;
};
const trainMoved = (ev.git || []).length > 0;

// 3. match plan to actual, unit by unit ('?' = the board cannot tell)
const statusOf = (d, u, own) => {
  const hit = x => u.cards.includes(x.parent) || u.cards.includes(x.id);
  if (u.train) return d.git.length ? 'done' : trainMoved ? '?' : '';   // the train is judged by git alone
  if (d.closed.some(hit) || d.prs.some(p => u.prs.includes(p.id) || String(p.wi).split(',').some(w => u.cards.includes(+w)))) return 'done';
  if (d.raised.some(hit)) return 'sent back';
  if (d.started.some(hit)) return 'started';
  return u.cards.some(c => own.has(c)) ? '' : '?';
};

// Sizing: the estimate that applies to a card is the one for the person's OWN task on it at plan
// time (a tester's test minutes, a reviewer's review minutes). Unestimated work counts as an hour when
// cutting a day's worth, and is shown as unestimated rather than guessed in the hours.
const ownKind = {}, ownTask = {};
if (then) for (const t of then.items) {
  const k = keyOf(t.fields['System.AssignedTo'] && t.fields['System.AssignedTo'].displayName);
  const kind = kindOf(t.fields['System.Title']), p = t.fields['System.Parent'], m = (ownKind[k] = ownKind[k] || {});
  if (!m[p] || /^(Test|Code Review)/.test(kind)) { m[p] = kind; (ownTask[k] = ownTask[k] || {})[p] = t; }
}
// A gated item whose own task was To Do when the plan went out and is still To Do now waited on
// someone else all day: it is neither done nor passed over (David's 21582 test on 2 Oct, behind
// Joe's review). Without --now, the plan-time state alone decides.
const nowState = new Map(now ? now.items.map(t => [t.id, t.fields['System.State']]) : []);
const waitedAllDay = (who, u) => u.cards.length > 0 && u.cards.every(c => {
  const t = (ownTask[who] || {})[c];
  if (!t || t.fields['System.State'] !== 'To Do') return false;
  return !now || nowState.get(t.id) === 'To Do';
});
// A unit whose own task was removed that day (after the plan went out) was withdrawn: neither done nor
// missed (21582 on 2 Oct: Joe removed the card and moved the work to 21820). A task closed on a later
// day is NOT withdrawn — on that day it was simply not done.
const removedIds = new Set((ev.removed || []).map(r => r.id));
const leftBoard = (who, u) => u.cards.length > 0 && u.cards.every(c => {
  const t = (ownTask[who] || {})[c];
  return t && removedIds.has(t.id);
});
// A unit whose own plan-time task was closed that day by SOMEONE ELSE moved, but not by this person:
// reassigned and done elsewhere (Joe's 21343 review, done by Neil on 5 Oct) or handed on as the page
// asked (Neil's Queries task on 21708, handed back to Cocoder, which closed it). Neither done nor
// missed for this person; the report names who closed it. A card whose task was removed counts too.
const closedById = new Map((ev.closed || []).map(c => [c.id, c]));
const closedByOther = (who, u) => {
  if (!u.cards.length) return null;
  const by = [];
  for (const c of u.cards) {
    const t = (ownTask[who] || {})[c];
    if (!t) return null;
    const cl = closedById.get(t.id);
    if (cl && keyOf(cl.by) !== who) by.push(nameOf(keyOf(cl.by)));
    else if (!removedIds.has(t.id)) return null;
  }
  return by.length ? [...new Set(by)] : null;
};
const EST = {};
const estFile = opt('est');
if (estFile) for (const x of estFile.items) EST[x.id] = { test: x.fields['Custom.EstimatedTestMins'], cr: x.fields['Custom.EstimatedCodeReviewMins'] };
for (const [id, v] of Object.entries(ev.est || {})) if (!EST[+id]) EST[+id] = v;
const minsFor = (card, kind) => { const e = EST[card] || {}; return /^Test/.test(kind || '') ? (e.test || null) : /^Code Review/.test(kind || '') ? (e.cr || null) : null; };
const unitMins = (who, u) => {
  let sum = 0;
  for (const c of u.cards) sum += minsFor(c, (ownKind[who] || {})[c]) || 0;
  if (sum) return sum;
  const t = u.text.match(/(\d+)m review/) || u.text.match(/·\s*(\d+)m\b/);
  return t ? +t[1] : null;
};
const CAP = { David: +(arg('pace') || 740) };     // a day of estimated minutes: David at his measured pace
const DEFAULT_CAP = 450, UNESTIMATED = 60;
// With --from, a person's day is cut at the share of their working hours left after the plan went out.
const steerEarly = opt('steering');
const hm = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
const dayShare = who => {
  if (!FROM && !UNTIL) return 1;
  const sched = (steerEarly && steerEarly.people && steerEarly.people.schedule) || {};
  const e = Object.entries(sched).find(([k]) => !k.startsWith('_') && keyOf(k) === who);
  const start = hm(e && e[1].start || '09:00'), end = hm(e && e[1].end || '17:30');
  const from = FROM ? Math.max(start, hm(FROM)) : start, until = UNTIL ? Math.min(end, hm(UNTIL)) : end;
  return Math.max(0, Math.min(1, (until - from) / (end - start)));
};

const people = [...new Set([...Object.keys(plan), ...Object.keys(did).filter(k => k && k !== 'Cocoder')])];
const report = people.map(who => {
  const d = did[who] || bucket(who);
  const units = [];
  const items = (plan[who] || []).map(it => {
    const own = ownCards(who, it);
    const us = it.units.map(u0 => {
      // a hand-written item whose label links no card is judged by the cards its `needs` name for this person
      const u = !u0.cards.length && !it.fromRows && needsById[it.id] ? { ...u0, cards: [...own] } : u0;
      let status = statusOf(d, u, own), closer = null;
      if (status === '' && leftBoard(who, u)) status = 'withdrawn';
      else if (status === '' && (closer = closedByOther(who, u))) status = 'handed on';
      else if (status === '' && it.gated && waitedAllDay(who, u)) status = 'waiting';
      return { ...u, seq: it.seq, item: it.label, status, closer, mins: unitMins(who, u) };
    });
    units.push(...us);
    const ASIDE = ['?', 'waiting', 'withdrawn', 'handed on'];
    const known = us.filter(u => !ASIDE.includes(u.status)), moved = known.filter(u => u.status);
    const state = !known.length ? (us.some(u => u.status === 'withdrawn') ? 'withdrawn' : us.some(u => u.status === 'handed on') ? 'handed on' : us.some(u => u.status === 'waiting') ? 'waiting' : 'unknown')
      : known.every(u => u.status === 'done') ? 'done' : moved.length ? 'partly' : 'untouched';
    return { ...it, units: us, state };
  });
  // what the plan expected of this person today: their running order, cut at a day of estimated work
  const cap = Math.round((CAP[who] || DEFAULT_CAP) * dayShare(who));
  let used = 0;
  const expected = [];
  const waiting = units.filter(u => u.status === 'waiting'), withdrawn = units.filter(u => u.status === 'withdrawn'), handedOn = units.filter(u => u.status === 'handed on');
  // a unit that waited on someone else all day, left the board, or was done by someone else takes none of the day: the cut moves on
  for (const u of units) { if (used >= cap) break; if (['waiting', 'withdrawn', 'handed on'].includes(u.status)) continue; expected.push(u); used += u.mins == null ? UNESTIMATED : u.mins; }
  const cutAt = expected.length ? units.indexOf(expected[expected.length - 1]) : -1;
  const inExpected = new Set(expected);
  const achieved = u => u.status === 'done' || u.status === 'sent back';
  const plannedCards = new Set(units.flatMap(u => u.cards));
  const plannedPrs = new Set(units.flatMap(u => u.prs));
  const offPlan = [
    // a card that closes with the person's own task on it is one piece of work, not two
    ...d.closed.filter(c => !plannedCards.has(c.parent) && !plannedCards.has(c.id) && !(c.type !== 'Task' && d.closed.some(t => t.type === 'Task' && t.parent === c.id))).map(c => ({
      label: `${c.parent || c.id} ${c.type === 'Task' ? kindLabel(c.title) : 'closed'}`,
      mins: c.type === 'Task' ? minsFor(c.parent, kindOf(c.title)) : null })),
    ...d.raised.filter(c => !plannedCards.has(c.parent)).map(c => ({
      label: c.parent ? `${c.parent} raised “${short(c.title, 40)}”` : `raised “${short(c.title, 40)}” (no card)`, mins: c.parent ? minsFor(c.parent, (ownKind[who] || {})[c.parent]) : null })),
    ...d.prs.filter(p => !plannedPrs.has(p.id) && !String(p.wi).split(',').some(w => plannedCards.has(+w))).map(p => ({ label: `PR ${p.id} merged`, mins: null }))
  ];
  const movedIdx = items.map((it, i) => ['done', 'partly'].includes(it.state) ? i : -1).filter(i => i >= 0);
  const lastMoved = movedIdx.length ? movedIdx[movedIdx.length - 1] : -1;
  const skipped = items.filter((it, i) => i < lastMoved && it.state === 'untouched')
    .map(it => ({ seq: it.seq, label: it.label, laterMoved: items.filter((x, j) => j > items.indexOf(it) && ['done', 'partly'].includes(x.state)).map(x => x.seq) }));
  return {
    who, items, skipped, waitingAll: waiting, waiting: waiting.filter(u => units.indexOf(u) <= cutAt), withdrawn, handedOn,
    expected, doneOf: expected.filter(achieved), started: expected.filter(u => u.status === 'started'),
    notDone: expected.filter(u => u.status === ''), unseen: items.filter(it => it.state === 'unknown' && expected.some(u => u.seq === it.seq)),
    ahead: units.filter(u => !inExpected.has(u) && achieved(u)),
    offPlan, notes: notes.filter(n => n.who === who),
    quiet: !d.closed.length && !d.raised.length && !d.prs.length && !d.git.length && !d.started.length
  };
}).filter(r => r.items.length || r.offPlan.length);

// 4. the day's totals by kind of work
const byKind = {};
for (const c of evAll.closed || []) {
  const k = c.type === 'Task' ? kindOf(c.title) : 'card closed';
  const g = /^Test/.test(k) ? 'test' : /^Code Review/.test(k) ? 'review' : /^(Update release notes|Internal Release Notes)/.test(k) ? 'release note'
    : isMerge(c.title) ? 'merge task' : /^(Documentation|Update Procedure)/.test(k) ? 'doc' : k === 'card closed' ? 'card closed' : 'other task';
  const who = nameOf(keyOf(c.by || c.assigned));
  (byKind[g] = byKind[g] || {})[who] = (byKind[g][who] || 0) + 1;
}
const WORD = { test: ['test', 'tests'], review: ['review', 'reviews'], 'card closed': ['card closed', 'cards closed'], 'merge task': ['merge task', 'merge tasks'],
  'release note': ['release note', 'release notes'], doc: ['doc', 'docs'], 'other task': ['other task', 'other tasks'] };
const totals = Object.keys(WORD).filter(g => byKind[g]).map(g => {
  const n = Object.values(byKind[g]).reduce((s, x) => s + x, 0);
  return `${n} ${WORD[g][n === 1 ? 0 : 1]} (${Object.entries(byKind[g]).sort((a, b) => b[1] - a[1]).map(([w, x]) => `${w} ${x}`).join(', ')})`;
});
totals.push(plural((evAll.prs || []).length, 'PR') + ' merged');
// 4a. delivery (test then merge, 5 Oct): a card is delivered when its Merge task closes or its PR
// completes into a release branch - a Test task closing is progress on the tester's plan, not delivery.
// A PR completed into a release branch with no Merge task closed on its cards that day was merged
// outside the chain; a Merge task closed while the card's PR is still active was closed without a merge.
const mergeClosed = (evAll.closed || []).filter(c => c.type === 'Task' && isMerge(c.title));
const mergeClosedCards = new Set(mergeClosed.map(c => c.parent).filter(Boolean));
const relPrs = (evAll.prs || []).filter(p => toRelease(p.tgt));
const prCards = p => String(p.wi || '').split(',').filter(Boolean).map(Number);
const delivered = new Set([...mergeClosedCards, ...relPrs.flatMap(prCards)]);
// Judge each merge against the day's own closing and removal times, not the tasks' states tonight:
// on 7 Oct Ian completed PR 3640 (21479) at 13:28 and David's test passed at 15:28, and Neil removed
// 20619's Test task as he completed PR 3433 - a Merge task closed the same day hid both.
const doneAt = new Map((evAll.closed || []).map(c => [c.id, c]));
const goneAt = new Map((evAll.removed || []).map(c => [c.id, c]));
const clock = x => String(x.at || '').slice(11, 16);
const live = x => !/^(Done|Removed)$/.test(x.state);
const chainIssues = p => prCards(p).map(c => {
  const chain = (p.chain || []).filter(t => t.parent === c);   // dayevents.ps1: the cards' Merge and Test tasks
  const m = chain.filter(t => t.kind === 'merge'), t = chain.filter(t => t.kind === 'test');
  const parts = [];
  const mOpen = m.find(live), mGone = m.find(x => goneAt.has(x.id));
  if (!m.length) parts.push('no Merge task');
  else if (mOpen) parts.push(`Merge task ${mOpen.id} still ${mOpen.state}`);
  else if (!m.some(x => doneAt.has(x.id))) parts.push(mGone ? `Merge task removed at ${clock(goneAt.get(mGone.id))}` : 'Merge task closed ' + (m[0].closedAt ? m[0].closedAt.slice(0, 10) : 'another day'));
  const tOpen = t.find(live);
  const tLate = t.map(x => doneAt.get(x.id)).filter(x => x && String(x.at) > String(p.at));
  const tGone = t.map(x => goneAt.get(x.id)).filter(Boolean);
  if (tOpen) parts.push(`test ${tOpen.id} still open — merged before testing`);
  else if (tLate.length) parts.push(`test closed at ${clock(tLate[0])} by ${nameOf(keyOf(tLate[0].by))}, after the merge — merged before testing`);
  else if (tGone.length && !t.some(x => x.state === 'Done')) parts.push(`Test task removed at ${clock(tGone[0])} by ${nameOf(keyOf(tGone[0].by))} — merged without a test`);
  return { c, parts };
});
const outsideChain = relPrs.map(p => ({ p, why: chainIssues(p) })).filter(x => !x.why.length || x.why.some(w => w.parts.length)).map(({ p, why }) => {
  const said = why.filter(w => w.parts.length).map(w => `${w.c}: ${w.parts.join(', ')}`);
  return `PR ${p.id}${p.repo && p.repo !== 'NCompass' ? ' (' + p.repo + ')' : ''} → ${String(p.tgt).replace('releases/', '')} by ${nameOf(keyOf(p.by))} at ${String(p.at).slice(11, 16)}` + (said.length ? ` — ${said.join('; ')}` : ' — no card linked');
});
const activePrs = opt('prs') || [];                            // fresh pr-detail.json: Merge task closed, PR still active
const activeByCard = {};
for (const p of activePrs) for (const c of String(p.wi || '').split(',').filter(Boolean)) (activeByCard[+c] = activeByCard[+c] || []).push(p);
const closedNoMerge = mergeClosed.filter(c => (activeByCard[c.parent] || []).some(p => toRelease(p.tgt)))
  .map(c => `${c.parent} by ${nameOf(keyOf(c.by || c.assigned))} at ${String(c.at).slice(11, 16)} — PR ${activeByCard[c.parent].filter(p => toRelease(p.tgt)).map(p => p.id).join(', ')} still active`);
totals.push(`delivered ${plural(delivered.size, 'card')}` + (delivered.size ? ` (${[...delivered].slice(0, 12).join(', ')}${delivered.size > 12 ? ', …' : ''})` : ''));
totals.push((evAll.git || []).length
  ? 'train: ' + [...evAll.git].sort((a, b) => a.at.localeCompare(b.at)).map(g => `${g.from.replace('releases/', '')} → ${g.branch.replace('releases/', '')} by ${nameOf(keyOf(g.by))} at ${g.at.slice(11, 16)}`).join('; ')
  : 'no train merge');

// 5. who the plan-vs-actual applies to (Rupert, 30 Sep): only the people dedicated to development and
// testing, and only on a day they work. Everyone else fits these tasks around other jobs, so the
// review lists what they did without a "planned X, did Y" judgement.
const steer = opt('steering');
const dedicated = new Set(((steer && steer.people && steer.people.dedicated) || ['Neil Cumpstey', 'Ian Woodcock', 'David Fogarty', 'Joe Fisk']).map(keyOf));
const schedule = (steer && steer.people && steer.people.schedule) || {};
const weekday = new Date(ev.day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
// dated exceptions (people.scheduleExceptions, 14 Oct) beat the normal pattern: 'off' removes the day, 'extra' adds it
const exceptions = ((steer && steer.people && steer.people.scheduleExceptions) || []).filter(x => x && x.who && x.from && ev.day >= x.from && ev.day <= (x.to || x.from));
const working = who => {
  const hit = exceptions.filter(x => keyOf(x.who) === who);
  if (hit.some(x => x.type === 'off')) return false;
  if (hit.some(x => x.type === 'extra')) return true;
  const e = Object.entries(schedule).find(([k]) => !k.startsWith('_') && keyOf(k) === who); return !e || !e[1].days || e[1].days.includes(weekday);
};
const judged = report.filter(r => dedicated.has(r.who) && r.who !== 'Paul' && working(r.who));
const notIn = [...dedicated].filter(w => !working(w));
// Paul, the team's helper bot (Rupert, 20 Oct 2026), is never judged against the plan or listed: his own log is the Run Log
const others = report.filter(r => !dedicated.has(r.who) && r.who !== 'Paul');

// 6. carry-over: a dedicated person's expected item that did not move on a day they moved other work.
// Two such days in a row puts a reminder on the item in the next plan: raise the blocker as a task.
const carryPath = arg('carry');
const carry = carryPath && fs.existsSync(carryPath) ? rd(carryPath) : {};
const unitKey = (who, u) => `${who}|${u.cards.length ? u.cards[0] : u.train ? 'train' : u.item}`;
for (const r of judged) {
  // "other tasks" means work off the plan or from later in the list — working the plan in order is
  // not a miss, however far down the day's cut it reached
  const busyElsewhere = r.ahead.length || r.offPlan.length;
  // a unit that moved, or that waited all day behind someone else's open task (its blocker is on the board), starts again
  for (const u of r.expected.concat(r.ahead, r.waitingAll, r.withdrawn, r.handedOn)) if (u.status && u.status !== '?') delete carry[unitKey(r.who, u)];
  if (!busyElsewhere) continue;
  for (const u of r.notDone) {
    const k = unitKey(r.who, u), c = carry[k] || { count: 0, since: ev.day };
    if (c.last === ev.day) continue;                          // one count per day, however often this runs
    carry[k] = { ...c, count: c.count + 1, last: ev.day, who: r.who, card: u.cards[0] || null, item: short(u.item, 60) };
  }
}
// a task the person closed on the card moves it too, planned or not: Joe reviewed 21096 off the plan on
// 6 Oct, and his open Merge task on the card kept the entry alive past the "holds" check below
for (const c of ev.closed || []) if (c.parent && c.by) delete carry[`${keyOf(c.by)}|${c.parent}`];
for (const [k, c] of Object.entries(carry)) if ((Date.parse(ev.day) - Date.parse(c.last)) / 864e5 > 10) delete carry[k];
// an entry whose person no longer holds an open task on the card is finished business (Joe's 20725
// review closed on 2 Oct before that day's plan went out, so no unit of that plan could clear it)
if (now) {
  const holds = new Set(now.items.map(t => keyOf(t.fields['System.AssignedTo'] && t.fields['System.AssignedTo'].displayName) + '|' + t.fields['System.Parent']));
  for (const [k, c] of Object.entries(carry)) if (c.card && !holds.has(c.who + '|' + c.card)) delete carry[k];
}
if (carryPath) fs.writeFileSync(carryPath, JSON.stringify(carry, null, 2) + '\n');
const reminders = Object.values(carry).filter(c => c.count >= 2);

// 7. write
const hrs = list => { const known = list.filter(x => x.mins != null), m = known.reduce((s, x) => s + x.mins, 0);
  const h = m ? (Math.round(m / 30) / 2) + ' h' : '';
  return list.length ? `${list.length}${h ? ' · ' + h : ''}${known.length < list.length ? (h ? '+' : ' · unestimated') : ''}` : '—'; };
const unitName = u => u.cards.length ? u.cards.slice(0, 2).join('+') : u.train ? 'the merge-up' : short(u.item, 28);
const names = list => list.length ? list.slice(0, 4).map(u => `${unitName(u)} (item ${u.seq})`).join(', ') + (list.length > 4 ? ` +${list.length - 4}` : '') : '—';
const dayName = new Date(ev.day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
const lines = [`**${dayName} — plan vs actual**`, '', `Achieved: ${totals.join(' · ')}.`, ''];
if (outsideChain.length || closedNoMerge.length) {
  lines.push('**Merged outside the test-then-merge chain** (a PR completed with no Merge task closed on its cards that day, completed before its test passed or with its Test task removed, or a Merge task closed with the PR still open)');
  for (const s of outsideChain) lines.push(`- ${s}`);
  for (const s of closedNoMerge) lines.push(`- Merge task closed without a merge: ${s}`);
  lines.push('');
}
if (judged.length) {
  lines.push(`| Dedicated to dev/test | Expected today | Done of that | Done from later in the plan | Off the plan | Expected, not done |`, `|---|---|---|---|---|---|`);
  const sum = { expected: [], doneOf: [], ahead: [], offPlan: [], notDone: [] };
  for (const r of judged) {
    for (const k of Object.keys(sum)) sum[k].push(...r[k]);
    lines.push(`| **${nameOf(r.who)}** | ${hrs(r.expected)} | ${hrs(r.doneOf)}${r.started.length ? ` (+${r.started.length} started)` : ''} | ${hrs(r.ahead)} | ${hrs(r.offPlan)} | ${names(r.notDone)} |`);
  }
  if (judged.length > 1) lines.push(`| **Together** | ${hrs(sum.expected)} | ${hrs(sum.doneOf)} | ${hrs(sum.ahead)} | ${hrs(sum.offPlan)} | ${sum.notDone.length} |`);
  lines.push('', 'Counts are units of planned work (a card, or a PR row); hours are the cards\' own estimates for that person\'s role. "Expected today" is the running order cut at a day: ' +
    `${CAP.David} estimated minutes for David (his recent pace), ${DEFAULT_CAP} for everyone else dedicated.` +
    ((FROM || UNTIL) ? ` This plan was live ${FROM ? 'from ' + FROM : 'from the start of the day'}${UNTIL ? ' until ' + UNTIL : ''}, so the table judges only work in that window, against each person's share of the day inside it: ` +
      judged.map(r => `${nameOf(r.who)} ${Math.round((CAP[r.who] || DEFAULT_CAP) * dayShare(r.who))} minutes`).join(', ') + '. The totals above cover the whole day.' : ''));
}
const waited = judged.filter(r => r.waiting.length);
if (waited.length) lines.push('', 'Waited all day on someone else, so not counted (the page said so, and their task stayed To Do): ' +
  waited.map(r => `${nameOf(r.who)} — ${names(r.waiting)}`).join(' · ') + '.');
const gone = judged.filter(r => r.withdrawn.length);
if (gone.length) {
  const goneCards = new Set(gone.flatMap(r => r.withdrawn.flatMap(u => u.cards)));
  const by = [...new Set((ev.removed || []).filter(x => goneCards.has(x.parent) || goneCards.has(x.id)).map(x => `${nameOf(keyOf(x.by))} at ${x.at.slice(11, 16)}`))];
  lines.push('', 'Withdrawn after the plan went out (the task was removed that day), so not counted: ' +
    gone.map(r => `${nameOf(r.who)} — ${names(r.withdrawn)}`).join(' · ') + (by.length ? ` — removed by ${by.join(', ')}` : '') + '.');
}
const handed = judged.filter(r => r.handedOn.length);
if (handed.length) lines.push('', 'Closed by someone else (reassigned, or handed on as the page asked), so not counted: ' +
  handed.map(r => `${nameOf(r.who)} — ` + r.handedOn.map(u => `${unitName(u)} (item ${u.seq}, by ${u.closer.join(' and ')})`).join(', ')).join(' · ') + '.');
if (notIn.length) lines.push('', `Not working ${dayName.split(' ')[0]}: ${notIn.map(nameOf).join(', ')} — no plan, no review.`);

const expense = judged.filter(r => r.offPlan.length && (r.notDone.length || r.skipped.length));
if (expense.length) {
  lines.push('', '**Off the plan while planned work was left**');
  for (const r of expense) {
    const left = r.notDone.map(u => `${unitName(u)} (item ${u.seq})`);
    const also = r.skipped.filter(sk => !r.notDone.some(u => u.seq === sk.seq)).map(sk => `item ${sk.seq}`);
    const did = `${r.offPlan.slice(0, 5).map(o => o.label).join(', ')}${r.offPlan.length > 5 ? ` and ${r.offPlan.length - 5} more` : ''} (${hrs(r.offPlan)})`;
    const why = left.length ? `while ${left.slice(0, 5).join(', ')}${left.length > 5 ? ` and ${left.length - 5} more` : ''} ${left.length === 1 ? 'was' : 'were'} expected today and not done` : 'while the plan was followed out of order';
    lines.push(`- **${nameOf(r.who)}** did ${did} ${why}${also.length ? `; ${also.join(', ')} ${also.length === 1 ? 'was' : 'were'} also passed over for later items` : ''}${r.ahead.length ? `. ${r.ahead.length} ${r.ahead.length === 1 ? "unit" : "units"} from later in the plan ${r.ahead.length === 1 ? "was" : "were"} done ahead of them (${hrs(r.ahead)})` : ''}.`);
  }
}
const order = judged.filter(r => r.skipped.length && !expense.includes(r));
if (order.length) {
  lines.push('', '**Worked out of order**');
  for (const r of order) lines.push(`- **${nameOf(r.who)}**: ` + r.skipped.slice(0, 3).map(s => `item ${s.seq} (${short(s.label, 34)}) not started while ${s.laterMoved.length === 1 ? 'item' : 'items'} ${s.laterMoved.join(', ')} moved`).join('; ') + '.');
}
if (reminders.length) {
  lines.push('', '**Blocker reminders on the next page** (expected on two or more days running without moving, while other work did)');
  for (const c of reminders) lines.push(`- ${nameOf(c.who)}: ${c.card || c.item} — ${c.count} days since ${c.since}`);
}
const unseen = judged.filter(r => r.unseen.length);
if (unseen.length) lines.push('', `Nothing on the board to judge by (no task of theirs on the card at plan time): ${unseen.map(r => `${nameOf(r.who)} — ${r.unseen.slice(0, 3).map(it => short(it.label, 34)).join('; ')}`).join(' · ')}.`);

// everyone else: what they got done, no judgement
const contributed = others.map(r => {
  const d = did[r.who] || { closed: [], raised: [], prs: [] };
  const kinds = {};
  const KIND = [[/^Test/, 'test'], [/^Code Review/, 'review'], [/^(Update release notes|Internal Release Notes)/, 'release note'], [/^(Documentation|Update Procedure)/, 'doc'], [MERGE_RE, 'merge'], [/^Quer/, 'query'], [/^Coding/, 'coding task']];
  for (const c of d.closed) { const t = kindOf(c.title), k = c.type !== 'Task' ? 'card closed' : ((KIND.find(([re]) => re.test(t)) || [])[1] || 'other task'); kinds[k] = (kinds[k] || 0) + 1; }
  const parts = Object.entries(kinds).map(([k, n]) => n === 1 ? `1 ${k}` : `${n} ${k === 'card closed' ? 'cards closed' : k === 'query' ? 'queries' : k + 's'}`);
  if (d.raised.length) parts.push(`${d.raised.length} raised`);
  if (d.prs.length) parts.push(`${d.prs.length} PR${d.prs.length > 1 ? 's' : ''} merged`);
  return parts.length ? `${nameOf(r.who)} — ${parts.join(', ')}` : null;
}).filter(Boolean);
if (contributed.length) lines.push('', `Also done: ${contributed.join(' · ')}.`);
const withNotes = report.filter(r => r.notes.length);
if (withNotes.length) { lines.push('', '**Their notes**'); for (const r of withNotes) for (const n of r.notes) lines.push(`- ${nameOf(r.who)}: “${n.text}”`); }

fs.writeFileSync('dayreview.md', lines.join('\n') + '\n');
fs.writeFileSync('dayreview.json', JSON.stringify({ day: ev.day, totals, reminders, report: report.map(r => ({ ...r, items: r.items.map(i => ({ seq: i.seq, label: i.label, state: i.state })) })) }, null, 2));
console.log(lines.join('\n'));
