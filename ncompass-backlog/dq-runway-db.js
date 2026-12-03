// Release Runway decisions -> Decision Queue store (collection runwayDecisions), 2 Nov 2026.
// Replaces dq-from-runway.js's read-then-republish of cocoder-decisions.html: the page renders these
// documents itself, so a runway run writes them with ONE ArtifactData batch and never reads or
// republishes the page.
//
// Usage: node dq-runway-db.js <narrative.json> <options.json> "<group title>" <outDir> [--existing <dir>]
//   options.json: [{ i: <1-based decision index>, key: "k<MMDD><slug>", opts: [[value, label, action], ...], rec?: value }]
//   --existing: where `ArtifactData list runwayDecisions` was saved with out_dir (the dir itself or its
//               runwayDecisions/ subfolder); keys found there are skipped, retired ones included.
// Writes <outDir>/<key>.json per new decision and prints ONE line on stdout: the `writes` array for
// ArtifactData batch ([{op:"set",collection:"runwayDecisions",doc_id,file_path}]), or [] when nothing is new.
// Keys already written into cocoder-decisions.html as static cards are skipped too.
// Document: {key, group, q, c, ids:[n...], opts:[[value,label,action]...], rec?, from:"runway", planDate, createdAt}
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
const exIdx = argv.indexOf('--existing');
const existingDir = exIdx >= 0 ? argv[exIdx + 1] : null;
const [narrF, optF, title, outDirArg] = argv.filter((a, i) => exIdx < 0 || (i !== exIdx && i !== exIdx + 1));
const warn = m => process.stderr.write(m + '\n');
if (!narrF || !optF || !title || !outDirArg) {
  warn('usage: node dq-runway-db.js <narrative.json> <options.json> "<group title>" <outDir> [--existing <dir>]');
  process.exit(1);
}
const N = JSON.parse(fs.readFileSync(narrF, 'utf8'));
const OPTS = JSON.parse(fs.readFileSync(optF, 'utf8'));
if (!Array.isArray(OPTS)) { warn('options.json must be an array'); process.exit(1); }
const page = fs.readFileSync(path.join(__dirname, 'cocoder-decisions.html'), 'utf8');

const seen = new Set();
if (existingDir) {
  for (const d of [path.join(existingDir, 'runwayDecisions'), existingDir]) {
    if (!fs.existsSync(d) || !fs.statSync(d).isDirectory()) continue;
    for (const f of fs.readdirSync(d)) if (f.endsWith('.json')) seen.add(f.slice(0, -5));
  }
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', mdash: '—', ndash: '–', rarr: '→', larr: '←', hellip: '…', pound: '£', times: '×', frac12: '½' };
// runway markup -> plain text: work items become "#n" tokens (the page links them), PR numbers stay "PR n"
const toText = h => String(h || '')
  .replace(/<span class=['"]id wi['"]>(\d+)<\/span>/g, '#$1')
  .replace(/(PR )?<span class=['"]id pr[^'"]*['"]>(\d+)<\/span>/g, 'PR $2')
  .replace(/<br\s*\/?>/gi, ' ')
  .replace(/<[^>]+>/g, '')
  .replace(/&(#\d+|#x[0-9a-f]+|[a-z0-9]+);/gi, (m, e) => e[0] === '#'
    ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
    : (ENT[e.toLowerCase()] ?? m))
  .replace(/\s+/g, ' ').trim();
const idsOf = h => [...new Set([...String(h || '').matchAll(/<span class=['"]id wi['"]>(\d+)<\/span>/g)].map(m => Number(m[1])))].slice(0, 6);

// absolute long path (ArtifactData refuses the 8.3 short form, e.g. RUPERT~1)
fs.mkdirSync(outDirArg, { recursive: true });
let outDir = path.resolve(outDirArg);
try { outDir = fs.realpathSync.native(outDir); } catch (e) { /* keep resolved path */ }
if (/~\d/.test(outDir)) warn('warning: output path still has a short (8.3) segment: ' + outDir);

const writes = [];
const now = new Date().toISOString();
for (const o of OPTS) {
  if (!o || !/^[A-Za-z0-9_-]{1,80}$/.test(o.key || '')) { warn('skip: bad key ' + JSON.stringify(o && o.key)); continue; }
  if (page.includes(`data-key="${o.key}"`)) { warn('skip (static card on the page): ' + o.key); continue; }
  if (seen.has(o.key)) { warn('skip (already in the store): ' + o.key); continue; }
  const d = (N.decisions || [])[o.i - 1];
  if (!d) { warn('no decision ' + o.i + ' for ' + o.key); process.exit(1); }
  if (!Array.isArray(o.opts) || !o.opts.length) { warn('no options for ' + o.key); process.exit(1); }
  const doc = {
    key: o.key, group: title, q: toText(d.q), c: toText(d.c), ids: idsOf((d.q || '') + (d.c || '')),
    opts: o.opts.map(([v, l, a]) => [String(v), toText(l), toText(a)]),
    from: 'runway', planDate: N.planDate || null, createdAt: now
  };
  if (o.rec != null) doc.rec = String(o.rec);
  const fp = path.join(outDir, o.key + '.json');
  fs.writeFileSync(fp, JSON.stringify(doc, null, 1));
  writes.push({ op: 'set', collection: 'runwayDecisions', doc_id: o.key, file_path: fp });
}
process.stdout.write(JSON.stringify(writes) + '\n');
