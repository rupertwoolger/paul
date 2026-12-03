const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-19155.md';
let t = fs.readFileSync(p, 'utf8');

const cut = function (from, to, replacement) {
  const a = t.indexOf(from);
  const b = t.indexOf(to);
  if (a < 0 || b < 0) throw new Error('anchor missing: ' + from + ' / ' + to);
  t = t.slice(0, a) + replacement + t.slice(b);
};

cut('### What changed', '### Timing instrumentation', [
  '### What changed',
  '',
  '- **`ctlFieldCallGroup.vb`** — `UpdateData` wraps population in `SuspendLayout`/`ResumeLayout(True)`. One layout per column instead of ~N, the same idiom the form already uses for `tlpDays`.',
  '- **`ctlFieldCall.vb`** — removed a placeholder bitmap allocated and immediately replaced without ever being read; dispose the superseded `Graphics` and previous tile bitmap.',
  '- **`frmScheduledCalls3.vb`** — the split-by-engineer branch loads the engineer list **once per render** rather than once per day (twice per day in postcode mode). Both sums preserved verbatim, so the values passed on are bit-identical.',
  '',
  ''
].join('\n'));

cut('### Timing instrumentation', '### Described, deliberately not done', [
  '### Timing instrumentation — the main deliverable if the above is not enough',
  '',
  'One line per render at `ncLogLevel.ncDetailed_Debug_6`, measured with a `Stopwatch` and with elapsed ms **in the message text** (per the repo convention that `wd.AddToLog` timestamps are second-resolution). It splits the render into `cache`, `route status`, `build` (`find calls` / `group init` / `add to panel`), `layout and show` and `total` — answering **"handles versus construction versus layout"** on the customer\'s data, which no amount of code reading can settle from here.',
  '',
  ''
].join('\n'));

cut('### Verification', '🤖 Generated', [
  '### Verification',
  '',
  '`NCompass.vbproj` exit 0. Tests **535 run, 534 passed** — the one failure is the permanent known `CallType_RentalPickup` case. Build and suite re-run and checked independently.',
  '',
  '**Not run, and no speed-up is claimed.** No database, no display, and the customer database named on the card is unavailable, so **nothing was measured**. Every claim above is argued from code. The changes remove provably redundant work; whether that is enough is what the timing line exists to answer.',
  '',
  'A second commit corrects the repo\'s own build note: `NCompassLib.Tests.vbproj` defines only `Debug|AnyCPU`, so `/p:Platform=x86` fails — verified empirically.',
  '',
  ''
].join('\n'));

fs.writeFileSync(p, t);
console.log('len=' + t.length);
