const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-19155.md';
let lines = fs.readFileSync(p, 'utf8').split('\n');

// The "What changed" bullets are the one section fully reproduced in the Coding Notes.
const a = lines.findIndex(function (l) { return l.indexOf('### What changed') === 0; });
const b = lines.findIndex(function (l) { return l.indexOf('### Timing instrumentation') === 0; });
if (a < 0 || b < 0) throw new Error('anchors missing');

const replacement = [
  '### What changed',
  '',
  '`ctlFieldCallGroup.UpdateData` now wraps population in `SuspendLayout`/`ResumeLayout(True)` — one layout per column instead of ~N, the idiom the form already uses for `tlpDays`. `ctlFieldCall` no longer allocates a placeholder bitmap that was immediately replaced without ever being read, and disposes the superseded `Graphics` and previous tile bitmap. `frmScheduledCalls3` loads the split-by-engineer list once per render rather than once per day (twice per day in postcode mode), with both sums preserved verbatim so the values passed on are bit-identical.',
  ''
];

lines = lines.slice(0, a).concat(replacement, lines.slice(b));
fs.writeFileSync(p, lines.join('\n'));
console.log('len=' + lines.join('\n').length);
