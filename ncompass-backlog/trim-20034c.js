const fs = require('fs');
const p = 'pr-20034-description.md';
let s = fs.readFileSync(p, 'utf8');

const start = s.indexOf('### Changes');
const end = s.indexOf('### How this relates to');
if (start < 0 || end < 0) { console.error('markers not found'); process.exit(1); }

const replacement =
`### Changes

Ten files. New setting id + setting type + an \`ncSOLDLabelPrintTrigger\` enum in \`SettingEnums.vb\`; one \`AddSettingToGCE\` line; \`TRX_SOLDLabelPrintTrigger\` in \`clsSettings.vb\` following the \`configOverpaidOrderAction\` pattern exactly, so the Configuration combo comes free and nothing changes in the UI project. The decisions live in a new DB-free \`SoldLabelPrintTriggerRules.vb\` with 30 unit tests. \`Assignments.vb\` prints from \`AddToSale\`/\`SC_AddToSale\` via a guarded private sub, \`Try\`-wrapped with \`SuppressError:=True\` so a label can never block a sale save; \`FieldCalls.vb\` routes \`ProcessLabel\` through \`AllowFieldCallPrint\`.

`;

s = s.slice(0, start) + replacement + s.slice(end);
fs.writeFileSync(p, s);
console.log('chars', s.length);
