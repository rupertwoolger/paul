const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-15417.md';
let t = fs.readFileSync(p, 'utf8');

t = t.replace(
  'Old `myMsg = Nothing` unhooks were removed and 104 handlers left empty by that deleted. Pre-close unhooks — a deliberate "suppress while saving" idiom — became an explicit `RemoveHandler` rather than being dropped, so behaviour is unchanged.\n\n',
  'Old `myMsg = Nothing` unhooks were removed and 104 handlers left empty by that deleted. Pre-close unhooks — a deliberate "suppress while saving" idiom — became an explicit `RemoveHandler`, so behaviour is unchanged.\n\n'
);

t = t.replace(
  'Two are **out of scope** per "just forms and user controls": `Product.vb` and `NCompassTRX.vb` — though `Product.vb` is a non-UI, potentially long-lived object with exactly the leak shape this card describes, so it is worth its own card.\n\n**Seven forms have a handler that is dead today**: the field is declared `WithEvents` but **never assigned**, so the `Handles` clause has never subscribed anything. Converting them would either throw at `Load` or silently make a handler live for the first time — a behaviour change disguised as a refactor. They need a one-line assignment *if* those handlers are wanted, which is a decision, not a conversion. They are: `frmSurveyReplyEnquiry`, `frmSurveyReplyEnquiry2`, `frmDiscountReasonsAdmin`, `frmEPIProductMaintenance`, `frmCompetitorPricing`, `frmTRXReceiptHFAdmin`, `frmTRXSupport`.',
  'Two are **out of scope** per "just forms and user controls": `Product.vb` and `NCompassTRX.vb` — though `Product.vb` is a non-UI long-lived object with exactly the leak shape this card describes, so it is worth its own card.\n\n**Seven forms have a handler that is dead today**: the field is `WithEvents` but **never assigned**, so the `Handles` clause has never subscribed anything. Converting them would either throw at `Load` or silently make a handler live for the first time — a behaviour change disguised as a refactor. They need a one-line assignment *if* those handlers are wanted, which is a decision rather than a conversion. Named on the card.'
);

t = t.replace(
  '`NCompass.vbproj` exit 0, and the build was run three times — baseline before edits, after each batch — because on a change this shape the compiler is the only automated check there is. Re-run and re-checked independently, along with the two grep audits above.',
  '`NCompass.vbproj` exit 0, built three times — baseline, then after each batch — because on a change this shape the compiler is the only automated check there is. Re-run and re-checked independently, along with the two audits above.'
);

fs.writeFileSync(p, t);
console.log('len=' + t.length);
