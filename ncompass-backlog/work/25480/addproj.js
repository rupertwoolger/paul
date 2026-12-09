// usage: node addproj.js <vbproj> <afterInclude> <newInclude> [<afterInclude> <newInclude> ...]
const fs = require('fs');
const file = process.argv[2];
let s = fs.readFileSync(file, 'utf8');
for (let i = 3; i < process.argv.length; i += 2) {
  const after = '    <Compile Include="' + process.argv[i] + '" />\r\n';
  const line = '    <Compile Include="' + process.argv[i + 1] + '" />\r\n';
  if (!s.includes(after)) throw new Error('not found: ' + process.argv[i]);
  if (s.includes(line)) continue;
  s = s.replace(after, after + line);
}
fs.writeFileSync(file, s);
