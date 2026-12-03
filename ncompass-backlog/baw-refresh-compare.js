// BAW Development Status: compares a fresh build with the page last published, in one line.
// Usage: node baw-refresh-compare.js <new.html> <published.html>
// Exit 0 = nothing the customer would see has changed (the "Status as at" stamp aside), 1 = changed, 3 = error.
// The line: item count by stage, cards added / removed, cards whose stage or release group moved, and how many
// titles or summaries were reworded. Used by baw-refresh.ps1 (2 Nov 2026: publish only when something changed).
const fs = require('fs');
const [newF, pubF] = process.argv.slice(2);
const LABEL = { new: 'Not started', spec: 'In review', dev: 'Coding', test: 'Testing', merge: 'Finalising', docs: 'Docs', done: 'Done', hold: 'On hold' };
const items = h => { const i = h.indexOf('const ITEMS = '); const j = h.indexOf('];', i); return JSON.parse(h.slice(i + 14, j + 1)); };
const norm = h => h.replace(/Status as at [^<]*?&middot;/, 'Status as at X &middot;').replace(/\r\n/g, '\n');
try {
  const nh = fs.readFileSync(newF, 'utf8');
  const b = items(nh);
  const counts = {};
  for (const r of b) counts[r[3]] = (counts[r[3]] || 0) + 1;
  const stages = Object.keys(LABEL).filter(k => counts[k]).map(k => `${LABEL[k]} ${counts[k]}`).join(', ');
  if (!fs.existsSync(pubF)) {
    console.log(`BAW ${b.length} items (${stages}); no record of the last published page - CHANGED (publish)`);
    process.exit(1);
  }
  const ph = fs.readFileSync(pubF, 'utf8');
  const a = items(ph);
  const A = new Map(a.map(r => [r[0], r])), B = new Map(b.map(r => [r[0], r]));
  const added = b.filter(r => !A.has(r[0])).map(r => r[0]);
  const removed = a.filter(r => !B.has(r[0])).map(r => r[0]);
  const moved = b.filter(r => A.has(r[0]) && (A.get(r[0])[3] !== r[3] || A.get(r[0])[2] !== r[2]))
    .map(r => { const o = A.get(r[0]); return `${r[0]} ${o[2] === r[2] ? '' : o[2] + '->' + r[2] + ' '}${o[3] === r[3] ? '' : (LABEL[o[3]] || o[3]) + '->' + (LABEL[r[3]] || r[3])}`.trim(); });
  const reworded = b.filter(r => A.has(r[0]) && (A.get(r[0])[4] !== r[4] || A.get(r[0])[5] !== r[5] || A.get(r[0])[1] !== r[1])).length;
  const changed = norm(nh) !== norm(ph);
  const cap = (xs, n, sep) => xs.length > n ? xs.slice(0, n).join(sep) + `${sep}and ${xs.length - n} more` : xs.join(sep);
  const parts = [`BAW ${b.length} items (${stages})`, `added ${cap(added, 15, ',') || 'none'}`, `left ${cap(removed, 15, ',') || 'none'}`, `moved ${cap(moved, 10, '; ') || 'none'}`];
  if (reworded) parts.push(`${reworded} reworded`);
  if (changed && !added.length && !removed.length && !moved.length && !reworded) parts.push('page layout changed');
  parts.push(changed ? 'CHANGED (publish)' : 'unchanged (no publish)');
  console.log(parts.join(' | '));
  process.exit(changed ? 1 : 0);
} catch (e) {
  console.log('BAW ERROR compare: ' + e.message);
  process.exit(3);
}
