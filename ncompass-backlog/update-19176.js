const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 19176,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 117404,
  note: 'Est 100k, actual 117k (1.17x). Subagent confirmed the pre-location was accurate and both briefed traps were real. Sixth data point, consistent with the refined theory: accurate pre-location keeps the ratio near 1, and the modest overrun here is the new RefundIndicator lib class + 9 tests (small scope addition, not wasted effort).'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['19176'] = {
  id: 19176,
  title: 'BAW - Improve Credit Note Visibility',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Product Backlog Item',
  codingVersion: '11.19',
  baseBranch: 'releases/1119',
  branch: 'feature/19176-credit-note-visibility',
  commit: '29ca3a15ce',
  pr: 3421,
  tasks: { coding: 20529, codeReview: 20530, test: 20531, releaseNotes: 20532 },
  estimates: '45 review / 90 test / 100 tokens',
  actualTokens: 117404,
  estimateRatio: 1.17,
  newTests: '9 cases in RefundIndicatorTests.vb',
  kbCheck: 'DONE, no docs task raised. "Sales Enquiry" returns Product/Task Enquiry pages, not a Sales Enquiry one; "credit note refund" returns refund PROCESS guides (825, 826) that do not document this screen\'s columns. 11 pages excluded as Manual Update Only and could not be assessed - flagged in the run report rather than as a task, since no clearly-affected page was found (contrast 18349, where page 294 clearly covered the changed behaviour).',
  designDecision: 'Card was ambiguous (customer wants a column/flag; author mused colour coding). Delivered a COLUMN, not colour - customer\'s literal ask, house convention against styling-alone, and the form has no cell-formatting code at all. Flagged for Paul K to overrule.',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 19176;

d.knownIssues = d.knownIssues || [];
d.knownIssues.push({
  at: new Date().toISOString(),
  issue: 'The known-test-failure baseline is time-dependent and goes stale',
  detail: 'I briefed the subagent to expect FOUR failures (RentalPickup + three TaskPlannerCore midnight flakes). The clock rolled past midnight mid-run, so the three TaskPlannerCore tests PASSED and only one failure remained. The subagent noticed and said so. RULE: state the RentalPickup failure as the only permanent one, and describe the TaskPlannerCore three as conditional on the wall clock rather than as a fixed count.'
});

fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
