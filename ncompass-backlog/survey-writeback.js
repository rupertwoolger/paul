// Survey phase-4 write-back: estimates + one survey-* disposition tag per card.
// Runs the whole queue inside ONE process, so it costs one permission decision.
// Usage: node survey-writeback.js [--live]   (default is dry-run)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const LIVE = process.argv.includes('--live');
const DIR = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/survey';
const VALID = new Set(['quick-win','standard','project','needs-spec','possibly-done','duplicate-suspect','stale','not-for-cocoder']);
// The lead has NOT yet approved survey-standard as a board tag. Estimates are advisory and land
// on every card (standing decision, 2026-08-26); the contested TAG is withheld for standard-only
// cards until --tag-standard is passed. Mapping them to survey-project instead would re-create
// the very mislabelling this run uncovered, so it is deliberately not the fallback.
const TAG_STANDARD = process.argv.includes('--tag-standard');

// Collect records from every batch file present.
// --from N limits the pass to batch numbers >= N. Run 1 (batches 2-15) is already written, and
// re-stamping it costs ~542 needless API calls, so run 2 passes --from 200.
const FROM = (() => { const i = process.argv.indexOf("--from"); return i > 0 ? +process.argv[i + 1] : 0; })();
const files = fs.readdirSync(DIR).filter((f) => {
  const m = /^batch-(\d+)-records\.json$/.exec(f);
  return m && +m[1] >= FROM;
}).sort();
let recs = [];
for (const f of files) {
  try {
    const arr = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    if (Array.isArray(arr)) recs.push(...arr.map(r => ({ ...r, _src: f })));
  } catch (e) { console.error('SKIP unreadable', f, e.message); }
}

// Guard rails before any write.
const seen = new Set(), bad = [], todo = [];
for (const r of recs) {
  if (r.error) { bad.push([r.id, 'extraction error']); continue; }
  if (seen.has(r.id)) { bad.push([r.id, 'duplicate record']); continue; }
  seen.add(r.id);
  if (!VALID.has(r.disposition)) { bad.push([r.id, 'bad disposition ' + r.disposition]); continue; }
  const nums = [r.reviewMins, r.testMins, r.tokenLoad];
  if (nums.some(n => !Number.isInteger(n) || n < 0 || n > 5000)) { bad.push([r.id, 'bad estimate ' + nums.join('/')]); continue; }
  todo.push(r);
}

// Apply the re-check pass: it re-read the wave-1 cards that predate deliverableCount and
// re-judged the ones parked in "project" by elimination. Its verdict wins over the batch file.
let overrides = 0;
try {
  const rc = JSON.parse(fs.readFileSync(path.join(DIR, "recheck-records.json"), "utf8"));
  const byId = new Map(rc.map(r => [r.id, r]));
  for (const r of recs) {
    const o = byId.get(r.id);
    if (!o) continue;
    if (o.disposition && o.disposition !== r.disposition) { r._was = r.disposition; r.disposition = o.disposition; overrides++; }
    if (o.deliverableCount !== undefined && r.deliverableCount === undefined) r.deliverableCount = o.deliverableCount;
  }
  console.log(`recheck applied: ${overrides} disposition overrides from ${rc.length} re-read cards`);
} catch (e) { console.log("no recheck-records.json applied -", e.code || e.message); }
console.log(`files ${files.length} | records ${recs.length} | writable ${todo.length} | rejected ${bad.length}`);
if (bad.length) { console.log('REJECTED:'); for (const [id, why] of bad) console.log('  ', id, why); }
if (!LIVE) {
  const d = {}; for (const r of todo) d[r.disposition] = (d[r.disposition] || 0) + 1;
  console.log('dispositions:', JSON.stringify(d, null, 1));
  console.log('\nDRY RUN - no writes. Sample commands:');
  for (const r of todo.slice(0, 3)) {
    console.log(`  devops-link estimate ${r.id} --review-mins ${r.reviewMins} --test-mins ${r.testMins} --token-load ${r.tokenLoad} --overwrite`);
    console.log(`  devops-link tag ${r.id} --add survey-${r.disposition} --remove <other six>`);
  }
  console.log('\nRe-run with --live to write.');
  process.exit(0);
}

const run = (args) => {
  const p = spawnSync('devops-link', args, { encoding: 'utf8', shell: true, env: process.env });
  return { code: p.status, out: (p.stdout || '').trim(), err: (p.stderr || '').trim() };
};

const results = [];
let ok = 0, fail = 0;
for (let i = 0; i < todo.length; i++) {
  const r = todo[i];
  const e = run(['estimate', r.id, '--review-mins', r.reviewMins, '--test-mins', r.testMins, '--token-load', r.tokenLoad, '--overwrite']);
  // estimate silently ignores unrecognised flags and still exits 0 - prove the fields landed.
  let wrote = [];
  try { wrote = (JSON.parse(e.out).written) || []; } catch (_) {}
  // Add the disposition and remove the other six in ONE call, so a card can never carry
  // two survey-* tags and a re-run is idempotent. Removing an absent tag is a no-op.
  const others = [...VALID].filter(d => d !== r.disposition).map(d => 'survey-' + d).join(',');
  const deferred = r.disposition === 'standard' && !TAG_STANDARD;
  const t = deferred ? { code: 0, out: '', err: '', skipped: true }
                     : run(['tag', r.id, '--add', 'survey-' + r.disposition, '--remove', others]);
  const good = e.code === 0 && t.code === 0 && wrote.length === 3;
  good ? ok++ : fail++;
  results.push({ id: r.id, disposition: r.disposition, tagDeferred: !!t.skipped, estimateExit: e.code, wrote, tagExit: t.code, ok: good,
                 err: good ? undefined : [e.err, t.err].filter(Boolean).join(' | ').slice(0, 300) });
  if ((i + 1) % 20 === 0 || i === todo.length - 1) console.log(`  ${i + 1}/${todo.length}  ok=${ok} fail=${fail}`);
}
fs.writeFileSync('survey-writeback-results.json', JSON.stringify(results, null, 1));
console.log(`\nDONE ok=${ok} fail=${fail} -> survey-writeback-results.json`);
if (fail) { console.log('FAILURES:'); for (const r of results.filter(x => !x.ok)) console.log('  ', r.id, r.err || 'exit ' + r.estimateExit + '/' + r.tagExit); }
