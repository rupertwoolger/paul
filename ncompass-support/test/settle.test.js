// Settle check for new queue jobs (Rupert, 7 Dec 2026): a queue job is taken once its newest real entry is quietMinutes
// old, or - with still no real entry - once the job is fallbackMinutes old (then with noDetails). Times are UK local.
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());

const PAULA = 100000583;
const cfg = (settle) => ({ api: { copilotSupportSalespersonCode: PAULA }, queue: { statusCodes: [-1], settle: settle || { enabled: true, quietMinutes: 10, fallbackMinutes: 60 } } });
const D = (iso) => core.isoToDateNum(iso);
const T = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 3600 + m * 60; };
const E = (who, name, text, iso, hhmm) => ({ code: Math.floor(Math.random() * 1e6), authorCode: who, authorName: name, text, dateNum: D(iso), timeNum: T(hhmm) });
const job = (o) => ({ code: 1, fault: 'Printing From PC', description: 'Service Work', startDateNum: D('2026-12-07'), startTimeNum: T('14:03'), entries: [], ...o });
const at = (iso) => new Date(iso); // December: UK local = UTC

test('settle: no entries waits, then is taken with no details after the 60-minute fallback', () => {
  const r1 = core.queueSettled(job(), cfg(), at('2026-12-07T14:10:00Z'));
  assert.strictEqual(r1.ok, false); assert.strictEqual(r1.minutesLeft, 53); assert.match(r1.why, /no real entry yet/);
  const r2 = core.queueSettled(job(), cfg(), at('2026-12-07T15:03:00Z'));
  assert.strictEqual(r2.ok, true); assert.strictEqual(r2.noDetails, true); assert.strictEqual(r2.jobMinutes, 60);
});
test('settle: only the email-integration line does not count; the NCompass AI entry after it does', () => {
  const line = E(100000020, ' Support Inbox', 'New Job created automatically from email integration', '2026-12-07', '14:03');
  const r1 = core.queueSettled(job({ fault: '[Email] Amazon Syncing', entries: [line] }), cfg(), at('2026-12-07T14:30:00Z'));
  assert.strictEqual(r1.ok, false); assert.match(r1.why, /no real entry yet/);
  const ai = E(100000020, ' Support Inbox', 'NCompass AI: Customer seems frustrated.\nThe email is about Amazon syncing.', '2026-12-07', '14:03');
  const r2 = core.queueSettled(job({ fault: '[Email] Amazon Syncing', entries: [line, ai] }), cfg(), at('2026-12-07T14:30:00Z'));
  assert.strictEqual(r2.ok, true); assert.strictEqual(r2.noDetails, false);
});
test("settle: a person's entry 3 minutes old waits; 12 minutes old is taken", () => {
  const j = job({ entries: [E(100000378, 'Harrison Heron', 'Hi, this is Paul calling: my PC keeps printing something.', '2026-12-07', '14:04')] });
  const r1 = core.queueSettled(j, cfg(), at('2026-12-07T14:07:00Z'));
  assert.strictEqual(r1.ok, false); assert.strictEqual(r1.minutesLeft, 7); assert.match(r1.why, /quiet period/);
  const r2 = core.queueSettled(j, cfg(), at('2026-12-07T14:16:00Z'));
  assert.strictEqual(r2.ok, true); assert.strictEqual(r2.noDetails, false);
});
test("settle: Paula's own entries are not real entries (by code or by the Paula author name)", () => {
  const j = job({ entries: [E(PAULA, 'Paula', 'This job has no details.', '2026-12-07', '14:10'), E(-999, ' Paula ', 'Sorted from the queue.', '2026-12-07', '14:11')] });
  const r = core.queueSettled(j, cfg(), at('2026-12-07T14:40:00Z'));
  assert.strictEqual(r.ok, false); assert.match(r.why, /no real entry yet/);
});
test("settle: an entry that only repeats the job's default description (or title), or is blank, is not real", () => {
  const j = job({ entries: [E(100000378, 'Harrison Heron', '<p>Service&nbsp;Work</p>', '2026-12-07', '14:04'), E(100000378, 'Harrison Heron', 'printing from pc', '2026-12-07', '14:05'), E(100000378, 'Harrison Heron', '   ', '2026-12-07', '14:06')] });
  assert.strictEqual(core.queueSettled(j, cfg(), at('2026-12-07T14:40:00Z')).ok, false);
});
test('settle: -999 start times fall back to the earliest entry, and with no entries the job is new', () => {
  const line = E(100000020, ' Support Inbox', 'New Job created automatically from email integration', '2026-12-07', '13:00');
  const r1 = core.queueSettled(job({ startDateNum: -999, startTimeNum: -999, entries: [line] }), cfg(), at('2026-12-07T14:01:00Z'));
  assert.strictEqual(r1.ok, true); assert.strictEqual(r1.noDetails, true);
  const r2 = core.queueSettled(job({ startDateNum: -999, startTimeNum: -999, entries: [line] }), cfg(), at('2026-12-07T13:30:00Z'));
  assert.strictEqual(r2.ok, false); assert.strictEqual(r2.minutesLeft, 30);
  const r3 = core.queueSettled(job({ startDateNum: -999, startTimeNum: -999, entries: [] }), cfg(), at('2026-12-07T23:00:00Z'));
  assert.strictEqual(r3.ok, false); assert.strictEqual(r3.minutesLeft, 60);
  // A start date with no time (-999) uses the earliest entry's time, not midnight.
  const r4 = core.queueSettled(job({ startTimeNum: -999, entries: [line] }), cfg(), at('2026-12-07T13:30:00Z'));
  assert.strictEqual(r4.ok, false);
});
test('settle: ages cross midnight and use UK local time', () => {
  const j = job({ startDateNum: D('2026-12-07'), startTimeNum: T('23:50'), entries: [E(100000378, 'Harrison Heron', 'Customer cannot log in.', '2026-12-07', '23:58')] });
  const r1 = core.queueSettled(j, cfg(), at('2026-12-08T00:05:00Z'));
  assert.strictEqual(r1.ok, false); assert.strictEqual(r1.minutesLeft, 3);
  assert.strictEqual(core.queueSettled(j, cfg(), at('2026-12-08T00:09:00Z')).ok, true);
  assert.strictEqual(core.queueSettled(job({ startTimeNum: T('23:50') }), cfg(), at('2026-12-08T00:51:00Z')).noDetails, true);
  // Summer: 11:00 UTC is 12:00 BST, so an entry at 11:55 UK time is 5 minutes old, not 55 minutes in the future.
  const s = job({ startDateNum: D('2026-07-01'), startTimeNum: T('11:50'), entries: [E(1, 'Sam', 'Till will not print.', '2026-07-01', '11:55')] });
  const r2 = core.queueSettled(s, cfg(), at('2026-07-01T11:00:00Z'));
  assert.strictEqual(r2.ok, false); assert.strictEqual(r2.minutesLeft, 5);
});
test('settle: enabled false takes every job straight away; missing settings use 10 and 60', () => {
  const r = core.queueSettled(job(), cfg({ enabled: false, quietMinutes: 10, fallbackMinutes: 60 }), at('2026-12-07T14:04:00Z'));
  assert.deepStrictEqual([r.ok, r.noDetails], [true, false]);
  const d = { api: { copilotSupportSalespersonCode: PAULA }, queue: {} };
  assert.strictEqual(core.queueSettled(job(), d, at('2026-12-07T15:02:00Z')).ok, false);
  assert.strictEqual(core.queueSettled(job(), d, at('2026-12-07T15:03:00Z')).ok, true);
});
