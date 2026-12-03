const fs = require('fs');
const p = 'pr-20034-description.md';
let s = fs.readFileSync(p, 'utf8');

s = s.replace(
  '`devops-link schema next` reports `nextValue 2200`, **which is wrong**: card 20035 (PR 3396, delivered earlier the same day) took 2200 and 2201 but could not reserve them, because `schema commit` refuses `SettingEnums.vb` (its allowed-list glob `**/Enums/*.vb` does not match a nested path). So this card took **`configTRX_SOLDLabelPrintTrigger = 2202`**, with a comment in the file recording why. It also needed a **second** pool: `ncSettingType.configSOLDLabelPrintTrigger = -71` (next after `configOverpaidOrderAction = -70`). 20035 added no `ncSettingType`, so -71 should be clear, but it is the other place a collision could show.',
  '`devops-link schema next` reports `nextValue 2200`, **which is wrong**: card 20035 (PR 3396, same day) took 2200/2201 but could not reserve them — `schema commit` refuses `SettingEnums.vb` (its glob `**/Enums/*.vb` does not match a nested path). So this card took **`configTRX_SOLDLabelPrintTrigger = 2202`**, with a comment in the file recording why, plus a second pool: `ncSettingType.configSOLDLabelPrintTrigger = -71` (after `configOverpaidOrderAction = -70`). 20035 added no `ncSettingType`, so -71 should be clear — but it is the other place a collision could show.');

s = s.replace(
  '\n\n**Not verified**: nothing ran against a live database and no label was printed. Setting rendering, label content and copy counts, printer behaviour and the 589 interaction are untested. Also note: on a site with `Sales_ForceOrdersUndeliveredInvoicesDelivered` YES, an invoice with no scheduled delivery is delivery-complete and so is deliberately not labelled at allocation.',
  '\n\n**Not verified**: nothing ran against a live database and no label was printed. Setting rendering, label content and copy counts, printer behaviour and the 589 interaction are untested. Note also: with `Sales_ForceOrdersUndeliveredInvoicesDelivered` YES, an invoice with no scheduled delivery is delivery-complete and so is deliberately not labelled at allocation.');

s = s.replace(
  'Three exist: Field Call save (`FieldCallEntry.ProcessLabel`), Goods In when a received item is already assigned to a sale (the back-order case the card calls inconsistent), and manual reprint from `frmSelectLabelStyle`.\n\n',
  'Three exist: Field Call save (`FieldCallEntry.ProcessLabel`), Goods In when a received item is already assigned to a sale (the back-order case the card calls inconsistent), and manual reprint.\n\n');

s = s.replace(
  '**It answers a different question and is untouched.** 589 does not decide *whether* a label is triggered — it decides *where and when an already-triggered label is physically produced* when the stock is at another branch: if it is YES and `POICodeIfPending` finds an open inter-branch request, the label is queued into `PendingLabels` and printed at the supplying branch. The new setting sits above it and the two compose unchanged — allocation-triggered labels for other-branch stock still defer exactly as before.',
  '**It answers a different question and is untouched.** 589 does not decide *whether* a label is triggered — it decides *where and when an already-triggered label is physically produced* when the stock is at another branch (queued into `PendingLabels` and printed at the supplying branch). The new setting sits above it; the two compose unchanged, so allocation-triggered labels for other-branch stock still defer as before.');

fs.writeFileSync(p, s);
console.log('chars', s.length);
