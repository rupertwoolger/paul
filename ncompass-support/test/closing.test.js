// Closing side: which closure counts (Rupert, 3 Dec 2026).
const assert = require('assert');
const core = require('../lib/core');
const closing = require('../closing.js')({ api: { readJson: () => ({}), writeJson() {}, appendLine() {} }, core, HERE: '.', STATE: '.', log() {}, addToLedger() {}, runEnv: () => ({}), gotJob: () => true });
const tests = [];
const test = global.test || ((n, f) => tests.push([n, f]));
const row = (code, statusCode, dateNum, setByCode) => ({ code, statusCode, dateNum, timeNum: 0, setByCode });
const CLOSED = new Set([59, 67]);

test('closingRow: the latest time the job became closed, not an earlier closure', () => {
  const job = { history: [row(1, -1, 100, 5), row(2, 59, 101, 7), row(3, 100000108, 102, 583), row(4, 67, 103, 8)] };
  assert.strictEqual(closing.closingRow(job, CLOSED).code, 4);
});
test('closingRow: a later status change while still closed does not move the closure', () => {
  const job = { history: [row(1, -1, 100, 5), row(2, 59, 101, 7), row(3, 67, 102, 9)] };
  assert.strictEqual(closing.closingRow(job, CLOSED).code, 2);
});
test('closingRow: an open job has none', () => {
  assert.strictEqual(closing.closingRow({ history: [row(1, -1, 100, 5)] }, CLOSED), null);
});

let pass = 0, fail = 0;
for (const [n, f] of tests) { try { f(); pass++; } catch (e) { fail++; console.log('FAIL ' + n + '\n     ' + e.message.split('\n')[0]); } }
module.exports = { pass, fail };
if (require.main === module) { console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0; }
test('answer tag typed in an entry counts (SJ 267480: "AnswerRight - closing", "Answer right.")', () => {
  assert.strictEqual(core.answerTagInText('AnswerRight - closing'), 'right');
  assert.strictEqual(core.answerTagInText('Answer right.'), 'right');
  assert.strictEqual(core.answerTagInText('answer partly right, missed the setting'), 'partial');
  assert.strictEqual(core.answerTagInText('AnswerWrong'), 'wrong');
  assert.strictEqual(core.answerTagInText('Closing per email.'), null);
  assert.strictEqual(core.answerTagInText('the right answer was to update'), null);   // not the tag phrase
});
