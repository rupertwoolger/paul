// PR 3703 thread 13624: make the two 21804 setting properties use GetAsBoolean.
// clsSettings.vb is Windows-1252, so read and write as latin1 to keep every byte.
const fs = require('fs');
const f = 'C:/Work/nc-agent/Libraries/NCompassLib/clsSettings.vb';
let s = fs.readFileSync(f, 'latin1');
const eol = s.includes('\r\n') ? '\r\n' : '\n';
for (const name of ['Sales_LockLineDiscountPercentage', 'Sales_LockLineDiscountAmount']) {
  const id = 'config' + name;
  const re = new RegExp(
    `(    ReadOnly Property ${name}\\(\\) As Boolean\\r?\\n        Get\\r?\\n)[\\s\\S]*?(        End Get\\r?\\n    End Property)`
  );
  const m = s.match(re);
  if (!m) throw new Error('property not found: ' + name);
  if (!m[0].includes(`st.Load(${id})`)) throw new Error('unexpected body: ' + name);
  s = s.replace(re, `$1            Return GetAsBoolean(${id}, False)${eol}$2`);
  console.log('rewrote', name);
}
fs.writeFileSync(f, s, 'latin1');
