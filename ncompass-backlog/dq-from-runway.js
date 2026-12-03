// Adds the Release Runway's open decisions to the Cocoder Decision Queue page as cards (Rupert, 27 Oct 2026:
// "there are decisions for Rupert on the release runway which are not on the decision queue page").
// Usage: node dq-from-runway.js <narrative.json> <options.json> <section title>
// options.json: [{ i: <1-based decision index>, key: "k...", opts: [[value, label, action], ...] }]
// A key already on the page is skipped, so re-running after a later runway build adds only the new decisions.
const fs = require('fs');
const H = __dirname + '/cocoder-decisions.html';
const [narrF, optF, title] = process.argv.slice(2);
const N = JSON.parse(fs.readFileSync(narrF, 'utf8'));
const OPTS = JSON.parse(fs.readFileSync(optF, 'utf8'));
let page = fs.readFileSync(H, 'utf8');
const WI = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// runway markup -> plain text with work-item links; PR numbers stay text ("PR 3830")
const toHtml = h => h
  .replace(/<span class='id wi'>(\d+)<\/span>/g, (m, n) => `\u0001${n}\u0002`)
  .replace(/(PR )?<span class='id pr[^']*'>(\d+)<\/span>/g, 'PR $2')
  .replace(/<[^>]+>/g, '')
  .replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c])
  .replace(/\u0001(\d+)\u0002/g, (m, n) => `<a href="${WI}${n}">#${n}</a>`);
const ids = h => [...new Set([...h.matchAll(/<span class='id wi'>(\d+)<\/span>/g)].map(m => m[1]))].slice(0, 4);
const cards = [];
for (const o of OPTS) {
  if (page.includes(`data-key="${o.key}"`)) { console.log('skip (already on page): ' + o.key); continue; }
  const d = N.decisions[o.i - 1];
  if (!d) throw new Error('no decision ' + o.i);
  const links = ids(d.q + d.c).map(n => `<a href="${WI}${n}">#${n}</a>`).join(' · ');
  cards.push(`    <article class="card" data-key="${o.key}">
      <div class="top"><h3>${toHtml(d.q)}</h3><span class="ids">${links}</span></div>
      <p class="ctx">${toHtml(d.c)}</p>
      <fieldset><legend>Answer</legend>
${o.opts.map(([v, l, a]) => `        <label class="opt"><input type="radio" name="${o.key}" value="${esc(v)}"><div><b>${esc(l)}</b><span>${esc(a)}</span></div></label>`).join('\n')}
      </fieldset>
      <textarea id="note-${o.key}" placeholder="Note (optional)"></textarea>
      <div class="row"><span class="state" id="state-${o.key}"></span><button data-save="${o.key}">Save answer</button></div>
    </article>`);
}
if (!cards.length) { console.log('nothing to add'); process.exit(0); }
const anchor = '  <section class="group">';
const at = page.indexOf(anchor);
if (at < 0) throw new Error('no section anchor');
page = page.slice(0, at) + `  <section class="group">\n    <h2>${esc(title)}</h2>\n${cards.join('\n')}\n  </section>\n\n` + page.slice(at);
fs.writeFileSync(H, page);
console.log('added ' + cards.length + ' cards under "' + title + '"');
