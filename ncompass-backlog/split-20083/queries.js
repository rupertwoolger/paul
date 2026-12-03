// Writes one HTML questions file per blocked card, for its Queries task description.
const fs = require('fs'), path = require('path');
const dir = __dirname;
const a = JSON.parse(fs.readFileSync(path.join(dir, 'cards.json'), 'utf8'));
const b = JSON.parse(fs.readFileSync(path.join(dir, 'cards2.json'), 'utf8'));
const cards = a.cards.concat(b.cards);
const made = JSON.parse(fs.readFileSync(path.join(dir, 'created.json'), 'utf8'));
const byKey = Object.fromEntries((Array.isArray(made) ? made : [made]).map(m => [m.key, m]));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const out = [];
fs.mkdirSync(path.join(dir, 'queries'), { recursive: true });

for (const c of cards) {
  if (!c.questions || !c.questions.length) continue;
  // Only cards actually parked on cocoder-questions get a Queries task. A card tagged ready has
  // at most a cosmetic detail left open, which a coder settles and a reviewer adjusts - raising a
  // task for that would put noise in someone's work list.
  if (c.tag !== 'cocoder-questions') continue;
  const m = byKey[c.key];
  if (!m || !m.id) continue;

  let h = '<p>This card is blocked on the questions below. They came out of a code review of ' +
    esc(a.baseBranch) + ' done when work item ' + a.parent +
    ' was split, and they are the points the review could not settle by reading the code.</p>';
  h += '<p>While they are open the card carries the <code>cocoder-questions</code> tag and will not be picked up for coding. Answering them in a comment on the card is enough - please do not close this task until the card itself is unblocked.</p>';
  h += '<ol>' + c.questions.map(q => '<li>' + esc(q) + '</li>').join('') + '</ol>';
  h += '<p><b>Also worth a decision:</b> the Billing field on this card defaulted to "No charge" when it was raised automatically. Nobody chose that value, so please set it deliberately before the card is treated as commercially agreed.</p>';

  const f = path.join(dir, 'queries', c.key + '.html');
  fs.writeFileSync(f, h);
  out.push({ key: c.key, id: m.id, title: c.title, file: f, count: c.questions.length });
}

fs.writeFileSync(path.join(dir, 'queries.json'), JSON.stringify(out, null, 1));
console.log('blocked cards needing a Queries task:', out.length);
console.log('total open questions:', out.reduce((s, x) => s + x.count, 0));
for (const o of out) console.log(' ', o.key.padEnd(4), o.id, 'q' + o.count);
