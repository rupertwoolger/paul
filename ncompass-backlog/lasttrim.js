const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-19155.md';
let t = fs.readFileSync(p, 'utf8');
t = t.replace(
  "Performance work on the Scheduled Calls multi-day tile views, plus per-phase timing so the customer's real bottleneck can be measured on site.",
  "Performance work on the Scheduled Calls multi-day tile views, plus per-phase timing so the real bottleneck can be measured on site."
);
t = t.replace(
  'The existing "add in batches of 30" comment shows someone had hit this and half-fixed it.',
  'The existing "add in batches of 30" comment shows someone had hit this before and half-fixed it.'
);
t = t.replace(
  '### Timing instrumentation — the main deliverable if that is not enough',
  '### Timing instrumentation — the main deliverable if that is not enough\n'
).replace('\n\n\n', '\n\n');
fs.writeFileSync(p, t);
console.log('len=' + t.length);
