// Write-up re-check is driven by the status history, not the current status (4 Dec 2026: engineers set KB: Write-up
// Added and re-close the job in the same minute, so 9 of 13 write-ups were never re-checked).
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());
const api = { readJson: () => ({}), writeJson() {}, appendLine() {} };
const closing = require('../closing.js')({ api, core, HERE: '.', STATE: '.', log() {}, addToLedger() {}, runEnv: () => process.env, gotJob: () => false });
const cfg = { api: { copilotSupportSalespersonCode: 583 }, closingLoop: { writeUpNeededStatus: 108, writeUpAddedStatus: 109 } };
const H = (code, statusCode, setByCode, timeNum) => ({ code, statusCode, setByCode, setByName: 'Tom', dateNum: 46358, timeNum });

test('Write-up Added then re-closed in the same minute still counts', () => {
  const job = { history: [H(1, 59, 7, 100), H(2, 108, 583, 200), H(3, 109, 7, 300), H(4, 59, 7, 300)] };
  assert.strictEqual(closing.writeUpAddedRow(job, cfg).code, 3);
});
test('a Write-up Added from before Paula\'s latest ask does not count', () => {
  const job = { history: [H(1, 108, 583, 100), H(2, 109, 7, 200), H(3, 108, 583, 300), H(4, 59, 7, 400)] };
  assert.strictEqual(closing.writeUpAddedRow(job, cfg), null);
});
test('no ask and no write-up: nothing to re-check', () => {
  assert.strictEqual(closing.writeUpAddedRow({ history: [H(1, 59, 7, 100)] }, cfg), null);
});
