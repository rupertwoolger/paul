const fs = require('fs');
const p = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/pr-desc-18349.md';
let t = fs.readFileSync(p, 'utf8');

// Drop the "Why the exclusion is safe" section (fully preserved in the Coding Notes)
const a = t.indexOf('### Why the exclusion is safe');
const b = t.indexOf('### Reported, not fixed');
if (a < 0 || b < 0) throw new Error('safety-section anchors missing');
t = t.slice(0, a) + t.slice(b);

// Condense the setup-warning section to one sentence
const c = t.indexOf('### Setup warning');
const d = t.indexOf('### Reported, not fixed');
if (c < 0) throw new Error('setup anchor missing');
t = t.slice(0, c) + '### Setup warning\n\n`frmAssociatedProductsForDepartment` gains `ProductIsInThisDepartmentOrASubDepartment(LICode)`; `myProductSelectorForLink_SelectedLI` is now a single `If/ElseIf/Else` per house style, warning with a Yes/No box **defaulting to No** and letting the user proceed. The exclusion is safe for `LinkWorksBothWays` and soft bundles: both resolvers match only `MasterLICode`, so the predicate can only drop rows where master and linked are the same product.\n\n' + t.slice(d);

fs.writeFileSync(p, t);
console.log('len=' + t.length);
