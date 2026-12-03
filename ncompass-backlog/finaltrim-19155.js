const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-19155.md';
let lines = fs.readFileSync(p, 'utf8').split('\n');

// Drop the two least load-bearing sections' bodies, keeping the headline facts elsewhere.
const dropFrom = lines.findIndex(function (l) { return l.indexOf('### Described, deliberately not done') === 0; });
const dropTo = lines.findIndex(function (l) { return l.indexOf('### Reported, not fixed') === 0; });
if (dropFrom < 0 || dropTo < 0) throw new Error('anchors missing');

const replacement = [
  '### Described, deliberately not done',
  '',
  '**One HWND per column instead of three per call.** The control is only an event, tooltip and menu surface and already renders itself to a bitmap, so owner-drawing the column with one shared `ToolTip` and `ContextMenuStrip` removes ~3 HWNDs and a menu graph per call. **The change most likely to move the needle on a loaded terminal server** — and a redesign of drag/drop, selection and right-click wiring, so not this card.',
  ''
];

lines = lines.slice(0, dropFrom).concat(replacement, lines.slice(dropTo));
let t = lines.join('\n');

t = t.replace('**Per call tile**: **three window handles** — the UserControl, `Panel1`, and a `tooltips_class32` window, because every tile owns its own `ToolTip` — plus an 11-item `ContextMenuStrip` built per call and used only on right-click, and two full-size GDI+ bitmaps. At ~40 calls/day over 7 days that is roughly **900 HWNDs**. HWND creation goes through win32k, the one cost that plausibly worsens under server load.',
  '**Per call tile**: **three window handles** — the UserControl, `Panel1`, and a `tooltips_class32` window, since every tile owns its own `ToolTip` — plus an 11-item `ContextMenuStrip` built per call for right-click only, and two full-size GDI+ bitmaps. At ~40 calls/day over 7 days that is roughly **900 HWNDs**, created through win32k: the one cost that plausibly worsens under server load.');

fs.writeFileSync(p, t);
console.log('len=' + t.length);
