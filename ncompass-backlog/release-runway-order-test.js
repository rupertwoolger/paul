// Unit test of the work order engine (release-runway-order.js, card 25144): band numbering, FIFO append, a tier change,
// a person's drag kept, band renumber, task offsets and an instruction lapsing.
// Usage: node release-runway-order-test.js   -> must end ORDER ENGINE OK
const path = require('path');
const E = require(path.join(__dirname, 'release-runway-order.js'));
const { bandOf, taskOffset, seedValues, maintainValues, taskValues, instructionsOf, TIER, SUB, PRIO, GAP } = E;
const fail = [];
const check = (ok, msg) => { if (!ok) fail.push(msg); };
const card = (id, o = {}) => Object.assign({ id, cur: null, ver: '', billing: '', tags: [], title: 'x', sj: '', prio: 2 }, o);

// band numbering: tier x 1e9 + sub-bucket x 1e7 + Priority x 1e6
check(bandOf(card(1, { ver: '11.19', prio: 1 })).base === 2 * TIER + 19 * SUB + 1 * PRIO, 'tier 2, release 11.19, Priority 1');
check(bandOf(card(1, { ver: 'Next Release After Tested OK', prio: 3 })).key === '5.0.3', 'a Next-release card is tier 5');
check(bandOf(card(1, { billing: 'Charge accepted', prio: null })).key === '3.0.5', 'chargeable, unset Priority is band 5');
check(bandOf(card(1, { tags: ['sprint'], ver: '11.19', billing: 'Charge accepted', prio: 3 })).key === '1.0.3', 'a Sprint card is tier 1 at any stage, any tag case');
check(bandOf(card(1, { tags: ['ReliantSprint', 'Sprints'], sj: '123' })).key === '4.0.2', 'Sprint is a whole tag, not a substring');
check(bandOf(card(1, { tags: ['Smiths'], sj: '123' })).key === '4.0.2', 'a customer tag no longer has a bucket of its own');
check(bandOf(card(1, { ver: '11.18' })).base < bandOf(card(2, { ver: '11.19' })).base, 'lower release first');
check(bandOf(card(1, { ver: '11.19', prio: 4 })).base + PRIO <= bandOf(card(2, { ver: '11.20', prio: 1 })).base, 'bands never overlap');

// seed: by card number inside a band, 1000 apart; tier 0 in instruction order
const cards = [card(30, { ver: '11.19' }), card(10, { ver: '11.19' }), card(20, { ver: '11.19' }), card(40, { ver: '11.20' }), card(50)];
const S = seedValues(cards, [50]);
const b19 = bandOf(card(0, { ver: '11.19' })).base;
check(S.get(10).v === b19 + GAP && S.get(20).v === b19 + 2 * GAP && S.get(30).v === b19 + 3 * GAP, 'seed numbers a band by card number');
check(S.get(50).v === GAP && S.get(50).band === '0', 'an instruction card goes to tier 0');
const state = { cards: Object.fromEntries([...S].map(([id, x]) => [id, x])) };
const withCur = cs => cs.map(c => Object.assign({}, c, { cur: (state.cards[c.id] || {}).v ?? null }));

// nothing changed: nothing moves
let M = maintainValues(withCur(cards), state, [50]);
check([...M.values].every(([id, x]) => x.v === state.cards[id].v), 'a run with no change moves nothing');

// FIFO: a new card goes to the END of its band, whatever its number
M = maintainValues(withCur(cards).concat([card(5, { ver: '11.19' })]), state, [50]);
check(M.values.get(5).v === b19 + 4 * GAP && M.appended.join() === '5', 'a new card is appended at the end of its band');

// tier change: a card moving to another band is appended at the end of the new band; nothing else moves
const moved = withCur(cards).map(c => c.id === 10 ? Object.assign(c, { ver: '11.20' }) : c);
M = maintainValues(moved, state, [50]);
const b20 = bandOf(card(0, { ver: '11.20' })).base;
check(M.values.get(10).v === b20 + 2 * GAP, 'a card changing band goes after the last card of its new band: ' + M.values.get(10).v);
check(M.values.get(20).v === state.cards[20].v && M.values.get(30).v === state.cards[30].v, 'the cards left behind do not move');

// a person's drag is kept, not fought
const dragged = withCur(cards).map(c => c.id === 30 ? Object.assign(c, { cur: b19 + 500 }) : c);
M = maintainValues(dragged, state, [50]);
check(M.values.get(30).v === b19 + 500 && M.dragged.join() === '30', 'a dragged value is kept');

// the Sprint tag added: the card moves to the end of the Sprint band; removed: back to the end of its natural band
const bSprint = bandOf(card(0, { tags: ['Sprint'] })).base;
M = maintainValues(withCur(cards).map(c => c.id === 20 ? Object.assign(c, { tags: ['Sprint'] }) : c), state, [50]);
check(M.values.get(20).v === bSprint + GAP && M.appended.join() === '20', 'tagging Sprint moves the card into the Sprint band: ' + M.values.get(20).v);
const st2 = { cards: Object.assign({}, state.cards, { 20: { v: bSprint + GAP, band: bandOf(card(0, { tags: ['Sprint'] })).key } }) };
const back = withCur(cards).map(c => c.id === 20 ? Object.assign(c, { cur: bSprint + GAP }) : c);
M = maintainValues(back, st2, [50]);
check(M.values.get(20).v === b19 + 4 * GAP && M.appended.join() === '20', 'removing the tag appends the card to the end of its natural band: ' + M.values.get(20).v);

// instruction lapse: the card goes back to the END of its natural band
M = maintainValues(withCur(cards), state, []);
check(M.values.get(50).v === bandOf(card(50)).base + GAP && M.appended.includes(50), 'a lapsed instruction is appended to its natural band');
// a new instruction order moves cards into tier 0 in the order given
M = maintainValues(withCur(cards), state, [30, 50]);
check(M.values.get(30).v === GAP && M.values.get(50).v === 2 * GAP, 'tier 0 follows the instruction order');

// band renumber: only when the band's room runs out, and only that band
const k19 = bandOf(card(0, { ver: '11.19' })).key, k20 = bandOf(card(0, { ver: '11.20' })).key;
const full = { cards: { 1: { v: b19 + PRIO - 1500, band: k19 }, 2: { v: b19 + PRIO - 600, band: k19 }, 3: { v: b20 + GAP, band: k20 } } };
const fc = [card(1, { ver: '11.19', cur: b19 + PRIO - 1500 }), card(2, { ver: '11.19', cur: b19 + PRIO - 600 }), card(3, { ver: '11.20', cur: b20 + GAP }), card(4, { ver: '11.19' })];
M = maintainValues(fc, full, []);
check(M.renumbered.join() === k19, 'a full band is renumbered: ' + M.renumbered.join());
check(M.values.get(1).v < M.values.get(2).v && M.values.get(2).v < M.values.get(4).v && M.values.get(4).v < b19 + PRIO, 'renumbering keeps the order and the new card last, inside the band');
check(M.values.get(3).v === b20 + GAP, 'another band is not renumbered');

// task offsets, and the bot's tasks are never written
check(['Coding - x', 'Queries - x', 'Spec Review - x', 'Code Review - x', 'Test - x', 'Merge after testing - x', 'Update release notes - x', 'Documentation - x'].map(taskOffset).join() === '5,5,5,10,20,30,40,50', 'task offsets');
const TV = taskValues([{ id: 1, card: 10, title: 'Test - a', who: 'David Fogarty', cur: null }, { id: 2, card: 10, title: 'Coding - a', who: 'Copilot Coding' }, { id: 3, card: 99, title: 'Test - b', who: 'X' }], S, ['Copilot Coding']);
check(TV.length === 1 && TV[0].to === S.get(10).v + 20, 'a task is its card value plus its offset; the bot\'s tasks and cards without a value are skipped');

// instructions: the P0 lane and Called out items, then live steering topCards; expired and other statuses ignored
const N = { lanes: [{ rank: 'P1', items: [{ what: "<strong>Called out:</strong> test <span class='id wi'>300</span>" }, { what: "<span class='id wi'>400</span> not called out" }] },
  { rank: 'P0', items: [{ what: "<span class='id wi'>100</span> first, then <span class='id wi'>200</span>" }, { what: 'queue', only: [500] }] }] };
const ST = { decisions: [{ status: 'active', topCards: [600, 100] }, { status: 'active', expires: '2026-11-30', topCards: [700] }, { status: 'standing', topCards: [800] }] };
check(instructionsOf(N, ST, '2026-12-01').join() === '300,100,200,500,600', 'instructions: ' + instructionsOf(N, ST, '2026-12-01').join());

if (fail.length) { console.log('ORDER ENGINE FAILED:\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('ORDER ENGINE OK (bands, Sprint in and out, seed, FIFO append, tier change, drag kept, instruction lapse, band renumber, task offsets, instructions)');
