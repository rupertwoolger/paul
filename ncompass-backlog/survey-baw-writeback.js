// BAW survey write-back (2026-10-11): coding notes, Related links and the duplicate comment.
// Estimates + survey-* tags go through survey-writeback.js --from 300 --tag-standard.
// Default is dry-run; pass --live to write. Runs in ONE process so it costs one permission decision.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const LIVE = process.argv.includes('--live');
const DIR = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/survey';
const rd = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch { return null; } };
const run = (args) => {
  const p = spawnSync('devops-link', args, { encoding: 'utf8', shell: true, env: process.env });
  return { code: p.status, out: (p.stdout || '').trim(), err: (p.stderr || '').trim() };
};
const results = { notes: [], links: [], comments: [] };

// 1. Coding notes: [{id, html}] appended under a dated heading, only when the card's Coding Notes is empty or lacks our marker.
const notes = rd('baw-coding-notes.json') || [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bawnotes-'));
for (const n of notes) {
  const file = path.join(tmp, n.id + '.html');
  fs.writeFileSync(file, '<p><b>Survey recon 2026-10-11 (Cocoder, automated code read - verify before relying on it)</b></p>' + n.html, 'utf8');
  const args = ['update', String(n.id), '--field', 'coding-notes', '--file', file, '--format', 'html', '--mode', 'append'];
  if (!LIVE) { results.notes.push({ id: n.id, dryRun: args.join(' '), chars: n.html.length }); continue; }
  const r = run(args);
  results.notes.push({ id: n.id, code: r.code, ok: r.code === 0, err: r.code ? (r.err || r.out).slice(0, 300) : undefined });
  console.log('notes', n.id, r.code === 0 ? 'ok' : 'FAIL ' + (r.err || r.out).slice(0, 200));
}

// 2. Related links: [{hub, spokes:[...], mesh:boolean, why}] - add-only; link reports alreadyLinked for existing ones.
const links = rd('baw-links.json') || [];
for (const l of links) {
  const spokes = (l.spokes || []).filter((s) => s !== l.hub);
  if (!spokes.length) continue;
  if (spokes.length + 1 > 6) { results.links.push({ hub: l.hub, skipped: 'cluster over cap 6' }); continue; }
  if (l.mesh && spokes.length + 1 > 3) { results.links.push({ hub: l.hub, skipped: 'mesh over 3' }); continue; }
  const args = ['link', String(l.hub), '--related', spokes.join(',')];
  if (l.mesh) args.push('--mesh');
  if (!LIVE) { results.links.push({ hub: l.hub, dryRun: args.join(' '), why: l.why }); continue; }
  const r = run(args);
  results.links.push({ hub: l.hub, spokes, code: r.code, ok: r.code === 0, out: r.out.slice(0, 400), err: r.code ? r.err.slice(0, 300) : undefined });
  console.log('link', l.hub, '->', spokes.join(','), r.code === 0 ? 'ok' : 'FAIL ' + (r.err || r.out).slice(0, 200));
}

// 3. Comments on the adjudicated duplicate pair only: [{id, text}].
const comments = rd('baw-comments.json') || [];
for (const c of comments) {
  const file = path.join(tmp, 'comment-' + c.id + '.txt');
  fs.writeFileSync(file, c.text, 'utf8');
  const args = ['comment', String(c.id), '--file', file];
  if (!LIVE) { results.comments.push({ id: c.id, dryRun: args.join(' '), text: c.text.slice(0, 200) }); continue; }
  const r = run(args);
  results.comments.push({ id: c.id, code: r.code, ok: r.code === 0, err: r.code ? (r.err || r.out).slice(0, 300) : undefined });
  console.log('comment', c.id, r.code === 0 ? 'ok' : 'FAIL ' + (r.err || r.out).slice(0, 200));
}

fs.writeFileSync(path.join(DIR, 'baw-writeback-results' + (LIVE ? '' : '-dryrun') + '.json'), JSON.stringify(results, null, 1));
console.log((LIVE ? 'LIVE' : 'DRY RUN') + ': notes ' + results.notes.length + ', links ' + results.links.length + ', comments ' + results.comments.length);
if (!LIVE) console.log(JSON.stringify(results, null, 1).slice(0, 3000));
