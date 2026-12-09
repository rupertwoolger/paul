// Team 1 first (Rupert, 4 Dec 2026): preferred assignees lead within new jobs and within the sweep; new still before sweep.
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());
const J = (code, d, who) => ({ code, startDateNum: d, startTimeNum: 0, assignedToCode: who });
test('preferred assignee leads each group; new jobs still before the sweep', () => {
  const jobs = [J(1, 100, 2), J(2, 101, 1), J(3, 200, 2), J(4, 201, 1), J(5, 99, 2)];
  assert.deepStrictEqual(core.queueOrder(jobs, 200, [1]).map(j => j.code), [4, 3, 2, 5, 1]);
  assert.deepStrictEqual(core.queueOrder(jobs, 200).map(j => j.code), [3, 4, 5, 1, 2]);
});
test('the preference lapses after its until date', () => {
  const cfg = { queue: { preferAssignedTo: { codes: [7], until: '2026-12-04' } } };
  assert.deepStrictEqual(core.preferredAssignees(cfg, '2026-12-04'), [7]);
  assert.deepStrictEqual(core.preferredAssignees(cfg, '2026-12-05'), []);
});
