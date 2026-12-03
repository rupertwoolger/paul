// Generates the HTML description for every sibling card of 20083.
const fs = require('fs'), path = require('path');
const dir = __dirname;
const a = JSON.parse(fs.readFileSync(path.join(dir, 'cards.json'), 'utf8'));
const b = JSON.parse(fs.readFileSync(path.join(dir, 'cards2.json'), 'utf8'));
const meta = { parent: a.parent, baseBranch: a.baseBranch, codingVersion: a.codingVersion, owner: a.owner };
const cards = a.cards.concat(b.cards);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ul = arr => '<ul>' + arr.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
const parentUrl = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/' + meta.parent;

const FILE_LABELS = {
  angular: 'Angular (both hosts)',
  'abstract-provider': 'Abstract data provider',
  'desktop-route': 'Desktop route (WebView2)',
  'api-route': 'External route (REST)',
  models: 'Shared VB models / library'
};

fs.mkdirSync(path.join(dir, 'desc'), { recursive: true });
const index = [];

for (const c of cards) {
  const isBug = c.type === 'Bug';
  let h = '';
  if (isBug) {
    h += '<p><i>Raised while splitting <a href="' + parentUrl + '">#' + meta.parent +
         ' - NCompass Anywhere - Internal Improvements Projects</a>. These defects are pre-existing on ' + esc(meta.baseBranch) +
         ' and were not introduced by that work, but they block the Status-editing slice of it, so they are raised separately rather than folded into a feature card.</i></p>';
    h += '<h3>Defects</h3>' + ul(c.bullets);
  } else {
    h += '<p><i>Split from <a href="' + parentUrl + '">#' + meta.parent +
         ' - NCompass Anywhere - Internal Improvements Projects</a>, which listed 24 separate requests and asked to be broken into separate cards delivered together. This card carries one slice of that list verbatim; #' + meta.parent +
         ' remains the umbrella. The detail below comes from a code review of ' + esc(meta.baseBranch) + ' done when the split was made.</i></p>';
    h += '<h3>Requirement (verbatim from #' + meta.parent + ')</h3>' + ul(c.bullets);
  }
  h += '<h3>Scope</h3><p>' + esc(c.scope) + '</p>';

  h += '<h3>Where the work lands</h3>';
  if (!isBug) {
    h += '<p><b>This is an NCompass Anywhere (WebUI) card, so it has two transports.</b> The same Angular pages run inside NCompass over WebView2 messages and externally over the NCompass.API REST api. Any change to a data path must land on both or it is silently absent in one host - an unhandled message type falls through to Case Else, and a missing controller action is just a 404. Per the parent card, this area uses the REST api and not the StockSales SOAP api. <b>Before starting, read the linked transport card</b> - the desktop route for this page is currently broken, and the answer there changes how much of the list below applies.</p>';
  } else {
    h += '<p>Server-side only - this is in the shared library and the REST patch definitions, so it needs no Angular change and affects both hosts equally.</p>';
  }
  h += '<ul>' + Object.entries(c.files).map(([k, v]) =>
        '<li><b>' + esc(FILE_LABELS[k] || k) + ':</b> ' + esc(v) + '</li>').join('') + '</ul>';

  h += '<h3>Database</h3><p>' + esc(c.schema) + '</p>';
  h += '<h3>What already exists, and what has to be built</h3><p>' + esc(c.serverData) + '</p>';

  if (c.questions && c.questions.length) {
    h += '<h3>Open questions - please answer before coding starts</h3>';
    h += '<p>These are the points a code review could not settle by reading the code. Until they are answered this card is on <code>cocoder-questions</code> and will not be picked up.</p>';
    h += ul(c.questions);
  } else {
    h += '<h3>Open questions</h3><p>None - this card is self-contained and ready to be worked.</p>';
  }

  h += '<h3>Risk</h3><p>' + esc(c.risk) + '</p>';

  if (!isBug) {
    h += '<h3>Touch parity</h3><p>Per the parent card: this must work on narrow phone screens where touch is the primary input. Horizontal scrolling is acceptable, but any hover state needs a touch alternative - today that is done by giving a task a highlighted state in which the clickable options appear, activated on hover on desktop or by tap on mobile.</p>';
  }

  h += '<h3>Estimates</h3><p>Code review ' + c.review + ' mins, test ' + c.test + ' mins, token load ' + c.tokens + 'k. Suggested tier: ' + esc(c.tier) + '.</p>';

  h += '<p><i>This card was raised automatically when splitting #' + meta.parent +
       '. Two things to be aware of: the Billing field defaults to "No charge" on creation - that was not a decision anyone made, so please set it before treating this as commercially agreed. And the estimates above came from a code review, not a quote. Nothing has been verified against a running application or a live database.</i></p>';

  fs.writeFileSync(path.join(dir, 'desc', c.key + '.html'), h);
  index.push({ key: c.key, type: c.type, tag: c.tag, title: c.title, tier: c.tier,
               review: c.review, test: c.test, tokens: c.tokens,
               questions: (c.questions || []).length, chars: h.length });
}

fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ meta, cards: index }, null, 1));
for (const i of index) {
  console.log(i.key.padEnd(4), String(i.chars).padStart(5), i.tag.padEnd(21),
    ('q' + i.questions).padEnd(3), i.tier.padEnd(6), i.title.slice(0, 62));
}
console.log('\ntotal cards:', index.length,
  '| ready:', index.filter(i => i.tag.startsWith('cocoder-ready')).length,
  '| questions:', index.filter(i => i.tag === 'cocoder-questions').length);
