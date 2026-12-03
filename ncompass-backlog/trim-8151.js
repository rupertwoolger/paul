const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-8151.md';
let t = fs.readFileSync(p, 'utf8');
const start = t.indexOf('### Fixed as a side effect');
const end = t.indexOf('### Verification');
if (start < 0 || end < 0) throw new Error('anchors missing');
const replacement = [
  '### Also in this change',
  '',
  'Two old sites could throw `DivideByZeroException`, and when the amount took the price to exactly 0.00 the result-based guard *failed* and the percentage box silently kept a stale value. Four further pre-existing defects around the discount ceiling were found and **reported rather than fixed** — they are listed in full in the Coding Notes on the card.',
  '',
  ''
].join('\n');
t = t.slice(0, start) + replacement + t.slice(end);
fs.writeFileSync(p, t);
console.log('len=' + t.length);
