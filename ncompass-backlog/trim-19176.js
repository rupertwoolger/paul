const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-19176.md';
let t = fs.readFileSync(p, 'utf8');

// Condense the "Reported, not fixed" list — full text lives on the card's Coding Notes
const a = t.indexOf('### Reported, not fixed');
const b = t.indexOf('### Verification');
if (a < 0 || b < 0) throw new Error('anchors missing');
t = t.slice(0, a) + [
  '### Reported, not fixed',
  '',
  '- **`Update_Items_GridSize`\'s `displayOrder` targets hidden columns.** 11 of its 22 entries name raw backing properties (`Quantity`, `TotalInc`, …) while the *visible* columns are the `…String` wrappers, so `DisplayIndex` is assigned to columns the `Case Else` has hidden. The sales grid\'s equivalent list is correct — items-grid only.',
  '- **The sale-level test inherits the card\'s own blind spot.** An exchange netting positive (return £200, buy £320) is not flagged on the sales tab, though the returned line still is on the items tab. **Worth putting back to Paul K.** A third, pre-existing issue is noted on the card.',
  '',
  ''
].join('\n') + t.slice(b);

fs.writeFileSync(p, t);
console.log('len=' + t.length);
