// A run that never starts (sign-in or launch failure, no tokens) is never a verdict: nothing posted, nothing recorded
// (4 Dec 2026 - an expired sign-in overnight posted a "needs a developer" reply on a job Paula never read).
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());
const posts = [], writes = [];
const api = { readJson: () => ({}), writeJson: (f, d) => writes.push(d), appendLine() {}, postEntryRaw: async () => { posts.push(1); return { ok: true }; }, makeEntry: () => ({}) };
let notStarted = 0;
const closing = require('../closing.js')({ api, core, HERE: '.', STATE: '.', log() {}, addToLedger() {}, runEnv: () => process.env, gotJob: () => false, onNotStarted: () => { notStarted++; } });
const cfg = { api: { copilotSupportSalespersonCode: 583 }, tags: {}, queue: { sort: { model: 'x' } }, closingLoop: { sortsPerDay: 10, fullChecksPerDay: 10 }, repoPath: '.', model: 'x' };

test('closed check: a run that cannot even start returns abort, posts nothing and records no verdict', async () => {
  const job = { code: 1, number: '1', tags: [], history: [] };
  const row = { code: 9, statusCode: 59, dateNum: 1, setByCode: 7 };
  const out = await closing.checkClosed(cfg, 'Z:/no/such/claude.exe', job, row, { force: true });
  assert.strictEqual(out, 'abort');
  assert.strictEqual(posts.length, 0);
  assert.strictEqual(notStarted, 1);
  assert.ok(!writes.some(w => w[1] && w[1].outcome), 'no verdict recorded for the job');
});
