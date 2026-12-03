const fs = require('fs');
const p = 'pr-20034-description.md';
let s = fs.readFileSync(p, 'utf8');

// Drop the two longest explanatory sentences that the Coding Notes on the card already carry in full.
s = s.replace(
  ' — in `NCompassTRX.PrintLabel_Sold`, if it is YES and `POICodeIfPending` finds an open inter-branch request, the label is queued into `PendingLabels` and printed at the supplying branch',
  ': if it is YES and `POICodeIfPending` finds an open inter-branch request, the label is queued into `PendingLabels` and printed at the supplying branch');

s = s.replace(
  'A database flag was rejected: it needs a schema column and still cannot answer for pre-existing rows.',
  'A database flag was rejected: it needs a schema column and still cannot answer for pre-existing rows.\n');

s = s.replace(
  '**Goods In was not changed** — the card does not ask for it. Under the new option it stops being an oddity anyway, since back-ordered stock is then labelled at the point it becomes allocatable.\n\n',
  '**Goods In was not changed** — the card does not ask for it, and under the new option it stops being an oddity anyway.\n\n');

s = s.replace(
  '- `clsSettings.vb` — `TRX_SOLDLabelPrintTrigger` via `GetAsEnum(..., FieldCall)`, plus the four `ncSettingType` touchpoints. Follows the `configOverpaidOrderAction` pattern exactly, so the Configuration combo comes free — no bespoke list class and nothing in the UI project.',
  '- `clsSettings.vb` — `TRX_SOLDLabelPrintTrigger` via `GetAsEnum(..., FieldCall)`, plus the four `ncSettingType` touchpoints. Follows `configOverpaidOrderAction` exactly, so the Configuration combo comes free — nothing in the UI project.');

s = s.replace(
  '- `Assignments.vb` — `AddToSale` and `SC_AddToSale` each end with a guarded private sub that prints the label, both `Try`-wrapped with `SuppressError:=True` so a label can never block a sale save.',
  '- `Assignments.vb` — `AddToSale` and `SC_AddToSale` each print via a guarded private sub, `Try`-wrapped with `SuppressError:=True` so a label can never block a sale save.');

fs.writeFileSync(p, s);
console.log('chars', s.length);
