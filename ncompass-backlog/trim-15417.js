const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-15417.md';
let L = fs.readFileSync(p, 'utf8').split('\n');

const seg = function (h) { return L.findIndex(function (l) { return l.indexOf(h) === 0; }); };

// Condense the pattern section and the judgement-calls section; both are in full on the card.
const a = seg('### The pattern');
const b = seg('### Two live bugs fixed on the way');
if (a < 0 || b < 0) throw new Error('pattern anchors');
L = L.slice(0, a).concat([
  '### The pattern',
  '',
  '**Forms** — `AddHandler` in `Me.Load`, `RemoveHandler` in `Me.FormClosed`. `FormClosed` rather than `FormClosing` as the requester specified, so a cancelled close does not unsubscribe a form that stays open. Where a handler already existed the line went in as its **first statement**, so an early `Exit Sub` cannot skip it.',
  '',
  '**User controls (11)** — `Me.Disposed` to remove, and on the add side a `RemoveHandler` immediately followed by `AddHandler`: `UserControl.Load` can fire again after a handle re-creation, unlike `Form.Load`. Six assign the messenger in an `Init` that runs after `Load`, so they subscribe at the assignment, guarded for design time.',
  '',
  'Old `myMsg = Nothing` unhooks were removed and 104 handlers left empty by that deleted. Pre-close unhooks — a deliberate "suppress while saving" idiom — became an explicit `RemoveHandler` rather than being dropped, so behaviour is unchanged.',
  ''
], L.slice(b));

const c = seg('### Judgement calls worth a reviewer');
const d = seg('### Verification');
if (c < 0 || d < 0) throw new Error('judgement anchors');
L = L.slice(0, c).concat([
  '### Judgement calls worth a reviewer\'s eye',
  '',
  'Six forms assign the messenger *after* `Load` (in `Shown`, `Load_Renamed`, or after `ShowCentre`), so an `AddHandler` at `Load` would have thrown — the assignment moved into `New()`. Two subscribe at the assignment instead: `MDIContainer` (assigned in `Startup()` after login, so subscribing earlier would change when it starts listening) and `frmProductVariantMatrix`. Field-name variants `Msg`, `myMSG` and `_msg` handled.',
  ''
], L.slice(d));

const t = L.join('\n');
fs.writeFileSync(p, t);
console.log('len=' + t.length);
