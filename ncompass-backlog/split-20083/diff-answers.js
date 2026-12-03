// Extracts what changed in each card description since the split wrote it.
const fs = require('fs'), path = require('path');
const dir = __dirname;
const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cards;
const made = JSON.parse(fs.readFileSync(path.join(dir, 'created.json'), 'utf8'));
const byId = Object.fromEntries(made.filter(m => m.id).map(m => [m.id, m.key]));

// crude HTML -> text, preserving list-item boundaries
const text = h => String(h || '')
  .replace(/<\/(li|p|h3|ol|ul|tr|div)>/gi, '\n')
  .replace(/<li>/gi, '- ')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .split('\n').map(s => s.trim()).filter(Boolean);

for (let id = 20096; id <= 20108; id++) {
  const key = byId[id];
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'answers', 'meta-' + id + '.json'), 'utf8'));
  const orig = fs.readFileSync(path.join(dir, 'desc', key + '.html'), 'utf8');

  const a = new Set(text(orig));
  const now = text(meta.description);
  const added = now.filter(l => !a.has(l));

  console.log('\n===== ' + id + ' [' + key + '] rev' + meta.rev + ' =====');
  if (!added.length) { console.log('  (no textual change detected)'); continue; }
  for (const l of added) console.log('  + ' + l);
}
