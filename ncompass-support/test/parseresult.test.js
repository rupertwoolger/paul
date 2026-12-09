// CONFIDENCE/BUCKET written above REPLY: still count (4 Dec 2026: a second look on SJ 265464 posted nothing).
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());
test('control lines above REPLY: reach the queue extras', () => {
  const out = 'I have finished.\n\nCONFIDENCE: medium - the next step is clear\nBUCKET: needs-info - call the customer\n\nREPLY:\nCall the customer.\n\nRESULT: REPLIED';
  const p = core.parseRunResult(out);
  const x = core.parseQueueExtras(p.reply);
  assert.strictEqual(x.confidence, 'medium');
  assert.strictEqual(x.bucket, 'needs-info');
  assert.strictEqual(x.text, 'Call the customer.');
});
test('the usual layout (control lines inside the reply) is unchanged', () => {
  const p = core.parseRunResult('REPLY:\nDo this.\n\nBUCKET: ready\nCONFIDENCE: high\nRESULT: REPLIED');
  const x = core.parseQueueExtras(p.reply);
  assert.deepStrictEqual([x.bucket, x.confidence, x.text], ['ready', 'high', 'Do this.']);
});
