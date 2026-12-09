// Queue jobs get one automatic deeper look when the first look ends low or is stopped (Rupert, 4 Dec 2026).
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());
const parsed = { outcome: 'REPLIED', reply: 'Check the setting.' };
const base = { parsed, tokens: 90000, maxTokens: 100000, isEscalation: false, attempt: 1, remainingToday: 5e6, escalationMaxTokens: 710000, failed: false, queue: true };

test('low confidence on a queue first look -> one deeper look, nothing posted yet', () => {
  const d = core.decideAfterRun({ ...base, confidence: 'low' });
  assert.deepStrictEqual([d.action, d.autoDeep], ['escalate', true]);
});
test('no confidence given counts as low', () => {
  assert.strictEqual(core.decideAfterRun({ ...base, confidence: null }).action, 'escalate');
});
test('a first look stopped at its share -> deeper look', () => {
  const d = core.decideAfterRun({ ...base, parsed: { outcome: 'none' }, failed: true, stopped: true, tokens: 310000 });
  assert.deepStrictEqual([d.action, d.autoDeep], ['escalate', true]);
});
test('medium or high is posted as before', () => {
  assert.strictEqual(core.decideAfterRun({ ...base, confidence: 'medium' }).action, 'post');
});
test('the deeper look itself is never escalated again: a low result is posted as one note', () => {
  assert.strictEqual(core.decideAfterRun({ ...base, isEscalation: true, maxTokens: 710000, confidence: 'low' }).action, 'post');
});
test('jobs sent to Paula (not queue) are unchanged', () => {
  assert.strictEqual(core.decideAfterRun({ ...base, queue: false, confidence: 'low' }).action, 'post');
});
test('not enough budget left today: post the low note as before', () => {
  assert.strictEqual(core.decideAfterRun({ ...base, confidence: 'low', remainingToday: 100000 }).action, 'post');
});
