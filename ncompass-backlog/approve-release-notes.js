// Helper for approve-release-notes.ps1: turns each card's Draft Release Notes into the Markdown
// that goes into Release Notes Content (the final field the release merge reads).
//   node approve-release-notes.js <outDir> <cardId> [<cardId> ...]
// Writes <outDir>/<id>.md for every card with a draft and prints a JSON summary to stdout.
// Drafts come in two shapes: older ones are ADO HTML (<ul><li>...), newer ones are Markdown source
// stored in an HTML-format field, which reads back entity-encoded (&quot; &gt;). HTML is converted
// with DevOps-Link's own converter; Markdown is entity-decoded and devops-link update re-escapes
// angle brackets on write (a line-opening "> " callout is left as a blockquote).
const fs = require('fs');
const path = require('path');
const { htmlToMarkdown } = require('C:/Users/RupertWoolger/source/repos/DevOps-Link/out/core/htmlToMarkdown.js');

const [outDir, ...ids] = process.argv.slice(2);
const auth = 'Basic ' + Buffer.from(':' + process.env.DEVOPS_LINK_PAT).toString('base64');
const base = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit';

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&amp;/g, '&');
// A draft edited in DevOps' markdown editor comes back with markdown punctuation backslash-escaped
// (\_word\_, \`tag\`), which would then show literally. Windows paths (C:\ProgramData) are untouched:
// only a backslash before markdown punctuation is removed.
const unescapeMd = (s) => s.replace(/\\([\\`*_{}\[\]()#+\-.!>|])/g, '$1');
const looksHtml =(s) => /^\s*<(p|div|ul|ol|li|h\d|b|strong|br|span|em|i|table)\b/i.test(s);

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const out = [];
  for (const id of ids) {
    const r = await fetch(`${base}/workitems/${id}?api-version=7.1`, { headers: { Authorization: auth } });
    if (!r.ok) { out.push({ id: +id, error: `HTTP ${r.status}` }); continue; }
    const w = await r.json();
    const draft = (w.fields['Custom.DraftReleaseNotes'] || '').trim();
    const content = (w.fields['Custom.ReleaseNotesContent'] || '').trim();
    const md = !draft ? '' : unescapeMd(looksHtml(draft) ? htmlToMarkdown(draft) : decode(draft)).replace(/\r\n/g, '\n').trim();
    const file = md ? path.join(outDir, `${id}.md`) : '';
    if (md) fs.writeFileSync(file, md + '\n', 'utf8');
    out.push({ id: +id, title: w.fields['System.Title'], hasContent: !!content, hasDraft: !!md, file, markdown: md });
  }
  process.stdout.write(JSON.stringify(out));
})().catch((e) => { console.error(e.message); process.exit(1); });
