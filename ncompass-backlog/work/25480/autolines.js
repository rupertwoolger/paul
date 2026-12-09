// Card 25480: add the pre-review Automated lines and the "What is left for a person" section to the Test Script.
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const when = '(passed 7 Dec 2026)';
const auto = {
  T2: 'fully - the feed was run on a three-order file and all three orders were created ' + when,
  T3: 'fully - each order was invoiced to the test account, delivered to the file\'s customer, and that customer linked to the account as a delivery site ' + when,
  T4: 'fully - status, category, Assigned To and the note with the file name and import time were checked on each order ' + when,
  T5: 'fully - the 350WH with no free stock was swapped at the file\'s price, with the swap line in the notes ' + when,
  T6: 'fully - a model with free stock kept its model ' + when,
  T7: 'fully - stock given to an earlier order in the same file was not offered again ' + when,
  T8: 'fully - with nothing in the group in stock the ordered model went on back order ' + when,
  T9: 'fully - with Model Swap off nothing was swapped ' + when,
  T11: 'fully - a feed with nothing set imported as before ' + when,
  T12: 'fully - with "Request Stock by Default from Branch" set to another branch, a model whose only free unit was already on back order was swapped ' + when,
};
for (const [id, text] of Object.entries(auto)) {
  const re = new RegExp('(### ' + id + ' [^\\n]*\\nEvidence: [^\\n]*\\n(?:Assumption: [^\\n]*\\n)?)');
  if (!re.test(s)) throw new Error('test not found: ' + id);
  s = s.replace(re, '$1Automated: ' + text + '\n');
}
const left = `## What is left for a person
The computer ran the feed on made-up files against a test database and checked every order it made (49 checks, all passed on 7 Dec 2026). What it cannot do is look at the windows.

1. T1 - the new settings box on the Order Import tab (5 min).
2. T10 - a file imported by hand through Import New Orders (8 min).
3. T3, T4 and T5 - look at the assumptions shown on them and say whether each is what is wanted (5 min each).
4. Set-up: the attached setup script and sample file (about 19 min).

`;
s = s.replace('## Before you start', left + '## Before you start');
s = s.replace(/About \d+ min \(set-up included\)/, 'About 47 min (set-up included)');
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
