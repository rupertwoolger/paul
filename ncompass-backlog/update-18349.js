const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 18349,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 138061,
  note: 'Est 60k, actual 138k (2.30x). Pre-location was mostly right (data model, clsProducts.vb resolver, ProductFeatureProvider parallel join, setup form) but TWO leads were wrong: 15647/15747 were bad line numbers AND, more importantly, not resolvers at all - they are dirty-flagging sweeps where adding the exclusion would have been an active bug. The subagent caught this because the brief said leads-to-verify not answers. Second consecutive ~2.2-2.3x overrun on an opus card estimated at 60-70k: the 60-70k tokenLoad band looks systematically optimistic for defects needing cross-file tracing.'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['18349'] = {
  id: 18349,
  title: 'JBP - Product setup as Associated Product of itself',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Product Backlog Item',
  codingVersion: '11.18',
  baseBranch: 'releases/1118',
  branch: 'feature/18349-product-associated-with-itself',
  commit: '74636a5d84',
  pr: 3417,
  tasks: { coding: 20508, codeReview: 20509, test: 20510, releaseNotes: 20511, docsReview: 20512 },
  estimates: '25 review / 45 test / 60 tokens',
  actualTokens: 138061,
  estimateRatio: 2.30,
  kbCheck: 'NEEDED - KB page 294 "Linq Filters On Associated Products In GetProductFeatures" (book 18) documents this exact behaviour incl. Department Setup. docs-review task 20512 raised, assigned dhudson. 7 further pages excluded as Manual Update Only - flagged in the task for a by-hand check.',
  cardsWorthRaising: 'ProductFeatureProvider.vb column-alias mismatch (:421 emits LIWCShortDescription1, ~:707 reads LIWCShortDescription) - soft bundles only, looks like a live crash. NOT yet raised.',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 18349;
d.estimateCalibration = d.estimateCalibration || [];
d.estimateCalibration.push({
  at: new Date().toISOString(),
  observation: 'Two consecutive opus cards estimated 60-70k tokenLoad came in at 156k and 138k (2.23x, 2.30x). Both needed cross-file tracing to find the real site. The 60-70k band appears systematically optimistic for defects where the fault site is not named in the card.'
});
fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
