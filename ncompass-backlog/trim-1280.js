const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-1280.md';
let t = fs.readFileSync(p, 'utf8');

// Condense "Reported, not fixed" — full list is on the card's Coding Notes
const a = t.indexOf('### Reported, not fixed');
const b = t.indexOf('### Verification');
if (a < 0 || b < 0) throw new Error('anchors missing');
t = t.slice(0, a) + [
  '### Reported, not fixed',
  '',
  '**`NCompass.System/NCompass/modGlobal.vb:742` `IsValidEmail` is a fake** — it returns True for any non-empty string, and its sole caller `frmFieldCallEPOD.vb:89` gates sending an electronic proof of delivery on it believing it validates. **Raised separately.** Three further findings are on the card: `ValidateEmail` and `IsValidMailbox` are the same check written twice (and `IsValidEmailAddress` had no callers at all before this commit); `frmProductFeedAdmin.vb:1733` declares a form-local `ValidateEmail` that shadows the library one file-wide; and `frmEmailConfirmAddress.GetEmail` duplicates the `<...>` unwrap the new helper does.',
  '',
  ''
].join('\n') + t.slice(b);

fs.writeFileSync(p, t);
console.log('len=' + t.length);
