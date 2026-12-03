// Rebuild survey/batch-300-records.json (run 3, 30 Aug 2026) from a saved copy of the published
// survey dashboard, after the BAW run of 2026-10-11 overwrote the original file.
// Usage: node survey-recover-batch300.js <path to saved dashboard html>
const fs = require('fs');
const src = process.argv[2];
const ids = require('./survey/_run3-batches.json').find((b) => b.batch === 300).ids;
const html = fs.readFileSync(src, 'utf8').replace(/\r?\n/g, ' ');
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&rsquo;/g, "'").replace(/&lsquo;/g, "'").replace(/&mdash;/g, '-').replace(/&ndash;/g, '-').replace(/&nbsp;/g, ' ');
const out = [], missing = [];
for (const id of ids) {
  const re = new RegExp('<tr data-rev="(\\d+)" data-test="(\\d+)" data-tok="(\\d+)"><td class="id"><a href="[^"]*edit/' + id + '"[^>]*>' + id + '</a></td><td class="sum">([^<]*)</td><td><span class="chip [a-z]*">([a-z-]+)</span>');
  const m = re.exec(html);
  if (!m) { missing.push(id); continue; }
  out.push({ id, summary: dec(m[4]), surfaceTokens: [], symptomPhrase: '', module: '', testability: '', deliverableCount: 1, disposition: m[5], confidence: 'unknown', reviewMins: +m[1], testMins: +m[2], tokenLoad: +m[3], hasImages: false,
    _recovered: 'rebuilt 2026-10-11 from the published survey dashboard (31 Aug) after the original batch-300-records.json was overwritten by the BAW run; surfaces, symptom and module were not recoverable - the card itself holds the estimates and survey tag' });
}
if (out.length) fs.writeFileSync('./survey/batch-300-records.json', JSON.stringify(out, null, 1));
console.log('rebuilt', out.length, 'of', ids.length, missing.length ? 'missing ' + missing.join(',') : '');
