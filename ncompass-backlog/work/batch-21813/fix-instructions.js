// Replace the "GetAsBoolean(id, True)" rule in copilot-instructions with the general helper rule (#21804 review).
const fs = require('fs');
const f = 'C:/Work/nc-schema/.github/copilot-instructions.md';
const text = fs.readFileSync(f, 'utf8');
const eol = text.includes('\r\n') ? '\r\n' : '\n';
const lines = text.split(/\r?\n/);
const i = lines.findIndex(l => l.startsWith('- A yes/no setting that must default to Yes reads `GetAsBoolean(id, True)`'));
if (i < 0) throw new Error('rule line not found');
if (!lines[i + 1].includes('makes the unset `-999` behave as Yes')) throw new Error('second line not as expected: ' + lines[i + 1]);
lines.splice(i, 2,
  '- A `clsSettings` accessor property is one line through the typed helper - `Return GetAsBoolean(id, False)`',
  '  (or `GetAsLong`/`GetAsDecimal`) - never a hand-copied `clsSetting` load and `-999` test (#21804 review).',
  '  A yes/no setting that must default to Yes passes `True`: that is what makes the unset `-999` behave as Yes.');
fs.writeFileSync(f, lines.join(eol), 'utf8');
console.log('replaced at line', i + 1, 'eol', JSON.stringify(eol));
