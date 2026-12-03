// Paul as helper (Rupert, 20 Oct 2026): which of the hero's actionable cards Paul has already pushed fixes to TODAY,
// from the cards' own comments. Reads hero-cards.json (written by build.js when hero.json is beside it), runs
// `devops-link comments <id>` per card (read-only), and writes paul-help.json for the next build:
//   { date, verb: "pushed fixes to", cards: [...], evidence: { card: "first words of the comment" } }
// Only a Copilot Coding comment dated today (UK) that says it fixed / committed / pushed something counts; anything
// less certain is left out, and with no such card the hero line says nothing about Paul.
// Copy it into the scratch folder as paul-help.js; run it after a first build, then build again.
const fs = require('fs');
const { execFileSync } = require('child_process');
const H = JSON.parse(fs.readFileSync('hero-cards.json', 'utf8'));
const ukDay = iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });   // UK day, BST or GMT (26 Oct 2026)
const env = Object.assign({}, process.env, {
  Path: ['C:\\Program Files\\nodejs', process.env.APPDATA + '\\npm', process.env.LOCALAPPDATA + '\\Programs\\Git\\cmd', process.env.Path || process.env.PATH].join(';')
});
const FIXED = /\b(fix(ed|es)?|fix round|commit(ted)?|pushed)\b/i;
const out = { date: H.date, who: H.who, verb: 'pushed fixes to', cards: [], evidence: {}, checked: 0, failed: [] };
for (const id of H.cards || []) {
  let j;
  try { j = JSON.parse(execFileSync('devops-link.cmd', ['comments', String(id)], { env, encoding: 'utf8', shell: true, stdio: ['ignore', 'pipe', 'ignore'] })); }
  catch (e) { out.failed.push(id); continue; }
  out.checked++;
  const hit = (j.comments || []).filter(c => c.author === 'Copilot Coding' && ukDay(c.createdDate) === H.date && FIXED.test(c.text || ''));
  if (hit.length) { out.cards.push(id); out.evidence[id] = String(hit[hit.length - 1].text).replace(/\s+/g, ' ').slice(0, 140); }
}
fs.writeFileSync('paul-help.json', JSON.stringify(out, null, 2));
console.log(`paul-help.json: ${out.checked} of ${(H.cards || []).length} cards read, ${out.cards.length} with a fix from Paul today: ${out.cards.join(', ') || 'none'}${out.failed.length ? ' · unreadable ' + out.failed.join(', ') : ''}`);
