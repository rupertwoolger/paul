// Apply ORIGINAL -> REPLACEMENT pairs from the *-replacement.txt drafts to a saved page body.
const fs = require('fs');
const [pageId, ...drafts] = process.argv.slice(2);
let body = fs.readFileSync(`page-${pageId}.html`, 'utf8');
const before = body.length;
const imgsBefore = (body.match(/<img/g) || []).length;
for (const d of drafts) {
  const t = fs.readFileSync(d, 'utf8').replace(/\r\n/g, '\n');
  const re = /--- ORIGINAL \d+ ---\n([\s\S]*?)\n--- REPLACEMENT \d+ ---\n([\s\S]*?)(?=\n\n--- ORIGINAL|\s*$)/g;
  let m, n = 0;
  while ((m = re.exec(t))) {
    const [orig, repl] = [m[1], m[2].trimEnd()];
    const count = body.split(orig).length - 1;
    if (count !== 1) throw new Error(`${d}: original found ${count} times: ${orig.slice(0, 80)}`);
    body = body.replace(orig, () => repl);
    n++;
  }
  if (!n) throw new Error(`${d}: no pairs parsed`);
  console.log(d, 'pairs', n);
}
const imgsAfter = (body.match(/<img/g) || []).length;
if (imgsAfter !== imgsBefore) throw new Error('image count changed');
fs.writeFileSync(`page-${pageId}-new.html`, body);
console.log(pageId, 'length', before, '->', body.length, 'imgs', imgsAfter);
