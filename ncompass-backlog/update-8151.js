const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 8151,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 155783,
  note: 'Retry after the 2x HTTP 500 abandonment earlier today; spawns had recovered. Est 70k, actual 156k (2.23x) - the pre-location was PARTLY MISLEADING, which is the likely cause of the overrun: the three division sites it named were red herrings (they format "0.0" so can never trip the ceiling) and the real fault was 4 other sites plus unrounded VAT stripping. Estimate gap here argues pre-location only closes the gap when it is CORRECT.'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['8151'] = {
  id: 8151,
  title: 'Discount Issue When Price 0.00',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Bug',
  codingVersion: '11.19',
  baseBranch: 'releases/1119',
  branch: 'feature/8151-discount-issue-when-price-0-00',
  commit: '2f6165ef54',
  pr: 3416,
  tasks: { coding: 20503, codeReview: 20504, test: 20505, releaseNotes: 20506 },
  estimates: '20 review / 45 test / 70 tokens',
  actualTokens: 155783,
  estimateRatio: 2.23,
  completedAt: new Date().toISOString(),
  retryOf: 'tick abandoned 2026-09-03 14:40 to two API 500s'
};
d.items['19304'] = Object.assign({}, d.items['19304'] || {}, {
  id: 19304,
  title: 'Additional Reports - Extend support for very large data',
  status: 'answered-requeued',
  answeredBy: 'Neil Cumpstey',
  answeredAt: '2026-09-03T13:53:01.813Z',
  lastSeenChangedDate: '2026-09-03T13:53:01.813Z',
  retaggedTo: 'cocoder-ready-fable',
  firstActionIsSplit: true,
  openQuestionBackToUs: 'Q6: do we know how to change @calculus/ncompass.api? Neil says Rupert will supply instructions. We do not have them. Blocks the streamed-export phase only.'
});
delete d.currentItem;
d.lastCompletedItem = 8151;
d.knownIssues = d.knownIssues || [];
d.knownIssues.push({
  at: new Date().toISOString(),
  issue: 'done-check --fix cannot reopen a card with no Custom.CodingVersion',
  detail: 'Cards 16116 and 16167 (both Bugs, Done, no Coding Version, each with one To Do child task) fail the Done->In Progress transition with a 400 because a board rule requires Coding Version on that transition. This will fail on EVERY tick until a human sets a version or closes the child task. lastDoneCheckAt deliberately left unset so the retry keeps happening, but it will keep failing - needs a person.'
});
fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
