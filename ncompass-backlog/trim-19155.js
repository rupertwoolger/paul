const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-19155.md';
let t = fs.readFileSync(p, 'utf8');

// Condense "Described, deliberately not done" and "Reported, not fixed" — both are in full on the card
const a = t.indexOf('### Described, deliberately not done');
const b = t.indexOf('### Verification');
if (a < 0 || b < 0) throw new Error('anchors missing');
t = t.slice(0, a) + [
  '### Described, deliberately not done',
  '',
  '**One HWND per column instead of three per call.** `ctlFieldCall` already renders itself to a bitmap — the control is only an event, tooltip and menu surface. Owner-drawing the column, with one shared `ToolTip` and `ContextMenuStrip` keyed off the hovered tile, removes ~3 HWNDs and a menu graph per call. **This is the change most likely to move the needle on a loaded terminal server**, and it is a redesign of drag/drop, selection and right-click wiring. Also described but not done: replacing the `Me.CreateGraphics()` field initialiser, left alone because it would silently mis-scale on secondary monitors if PerMonitor v2 is ever enabled.',
  '',
  '### Reported, not fixed',
  '',
  '- **`cbxShowAreaDetail` makes every tile render twice**, and the second render runs `GetAreasCoveredByEngineerByDay` — **a SQL query per call**. Off by default; only the Two Week Planner sets it. **Worth its own card.**',
  '- The staff-leave and cache-updated paths call `UpdateDOW` — a full teardown and rebuild of every HWND — on every FieldCall change broadcast from *any* workstation. A strong candidate for why "under load" hurts the 7-day view specifically. Two smaller findings are on the card.',
  '',
  ''
].join('\n') + t.slice(b);

fs.writeFileSync(p, t);
console.log('len=' + t.length);
