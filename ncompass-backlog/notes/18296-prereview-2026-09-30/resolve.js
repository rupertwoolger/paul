// resolve.js <file> <mode> [dropRegex]
// mode: both   - remove markers, keep both sides in order (HEAD first)
//       theirs - keep only the incoming side
//       ours   - keep only the HEAD side
//       theirs-first - keep both, incoming side first
// dropRegex (optional): lines matching are dropped from the kept output (applied to conflict regions only)
// Preserves the file's bytes/line endings; operates on CRLF or LF.
const fs = require('fs');
const [,, file, mode, dropRe] = process.argv;
const buf = fs.readFileSync(file, 'latin1');
const nl = buf.includes('\r\n') ? '\r\n' : '\n';
const lines = buf.split(nl);
const out = [];
let state = 0, ours = [], theirs = [], n = 0;
const drop = dropRe ? new RegExp(dropRe) : null;
for (const l of lines) {
  if (state === 0 && l.startsWith('<<<<<<< ')) { state = 1; ours = []; theirs = []; continue; }
  if (state === 1 && l === '=======') { state = 2; continue; }
  if (state === 2 && l.startsWith('>>>>>>> ')) {
    state = 0; n++;
    let keep;
    if (mode === 'both') keep = ours.concat(theirs);
    else if (mode === 'theirs') keep = theirs;
    else if (mode === 'ours') keep = ours;
    else if (mode === 'theirs-first') keep = theirs.concat(ours);
    else throw new Error('bad mode');
    if (drop) keep = keep.filter(x => !drop.test(x));
    out.push(...keep);
    continue;
  }
  if (state === 1) ours.push(l); else if (state === 2) theirs.push(l); else out.push(l);
}
if (state !== 0) throw new Error('unterminated conflict');
fs.writeFileSync(file, out.join(nl), 'latin1');
console.log(`${file}: resolved ${n} hunk(s) with mode ${mode}${drop ? ' dropping /' + dropRe + '/' : ''}; nl=${JSON.stringify(nl)}`);
