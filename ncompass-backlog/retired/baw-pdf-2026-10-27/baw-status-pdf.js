// Customer-facing PDF of outstanding BAW development items, grouped by status.
//   node baw-status-pdf.js [outFile]
// Run baw-status-gather.ps1 then baw-status-build.js first: ITEMS comes from baw-status.html and the
// service job numbers from baw-cards.json (Custom.ServiceJob). Uses pdfmake from tools\pdfmake
// (headless Edge --print-to-pdf silently produces nothing on this machine).
const fs = require('fs'), path = require('path');
const B = __dirname;
const PdfPrinter = require(path.join(B, 'tools', 'pdfmake', 'node_modules', 'pdfmake'));
const vfs = require(path.join(B, 'tools', 'pdfmake', 'node_modules', 'pdfmake', 'build', 'vfs_fonts.js'));
const font = (f) => Buffer.from(vfs[f], 'base64');
const printer = new PdfPrinter({ Roboto: { normal: font('Roboto-Regular.ttf'), bold: font('Roboto-Medium.ttf'), italics: font('Roboto-Italic.ttf'), bolditalics: font('Roboto-MediumItalic.ttf') } });

const items = JSON.parse(fs.readFileSync(path.join(B, 'baw-status.html'), 'utf8').match(/const ITEMS = (\[.*?\]);\s*\n/)[1]); // [id, type, group, stage, title, summary]
const cardsRaw = JSON.parse(fs.readFileSync(path.join(B, 'baw-cards.json'), 'utf8').replace(/^﻿/, ''));
const sj = {};
for (const c of [].concat(cardsRaw.items || cardsRaw)) {
  const v = (c.fields || {})['Custom.ServiceJob'];
  if (v) sj[c.id] = [...new Set(String(v).split(/[\s,;\/]+/).map((s) => s.trim()).filter(Boolean))].join(', ');
}
const STATUS = [ // order shown; completed items are left out
  ['test', 'Testing', 'Built and being tested before release.'],
  ['merge', 'Finalising', 'Tested; being merged into a release.'],
  ['docs', 'Docs', 'Built and tested; documentation being completed.'],
  ['dev', 'Coding', 'In development or code review.'],
  ['spec', 'In review', 'Requirements or questions being reviewed before development starts.'],
  ['new', 'Not started', 'Logged and waiting to be started.'],
  ['hold', 'On hold', 'Paused, usually waiting on information or a decision.']
];
const open = items.filter((i) => i[3] !== 'done');
// Target only when the card has an actual version number; otherwise blank (Rupert, 27 Oct 2026)
const rel = (g) => /^\d+(\.\d+)+$/.test(g) ? 'Release ' + g : /^Sync Tool \d/.test(g) ? g : '';
const today = new Date();
const dateText = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const INK = '#1d2330', MUTED = '#5d6677', ACCENT = '#1f5f7a', LINE = '#dde1e8';

const content = [
  { text: 'BAW - Outstanding Development Items', style: 'h1' },
  { text: `Status as at ${dateText}. ${open.length} items outstanding.`, color: MUTED, margin: [0, 2, 0, 8] },
  { text: STATUS.map(([k, l]) => [l, open.filter((i) => i[3] === k).length]).filter(([, n]) => n).map(([l, n]) => `${l}: ${n}`).join('     '), margin: [0, 0, 0, 6] }
];
for (const [k, label, note] of STATUS) {
  const rows = open.filter((i) => i[3] === k).sort((a, b) => a[0] - b[0]);
  if (!rows.length) continue;
  content.push({ text: [label, { text: `  ${rows.length}`, color: MUTED, bold: false }], style: 'h2', margin: [0, 12, 0, 1] });
  content.push({ text: note, color: MUTED, margin: [0, 0, 0, 4] });
  content.push({
    table: {
      headerRows: 1, dontBreakRows: true, widths: [42, '*', 70],
      body: [
        ['Dev Ref', 'Item', 'Target'].map((t) => ({ text: t.toUpperCase(), style: 'th' })),
        ...rows.map((i) => [
          { text: String(i[0]), color: MUTED },
          { stack: [{ text: i[4], bold: true }, { text: i[5], color: '#39404d', margin: [0, 1, 0, 0] }] },
          { text: rel(i[2]) }
        ])
      ]
    },
    layout: { hLineWidth: (r, n) => (r === 0 ? 0 : r === 1 ? 0.8 : 0.4), vLineWidth: () => 0, hLineColor: (r) => (r === 1 ? '#c9ced8' : LINE), paddingTop: () => 3, paddingBottom: () => 3, paddingLeft: () => 3, paddingRight: () => 3 }
  });
}
content.push({ text: 'Target shows the release an item is planned for, where one has been set.', color: MUTED, fontSize: 8, margin: [0, 14, 0, 0] });

const doc = {
  pageSize: 'A4', pageMargins: [36, 40, 36, 40], content,
  defaultStyle: { font: 'Roboto', fontSize: 8.5, color: INK, lineHeight: 1.15 },
  styles: { h1: { fontSize: 16, bold: true }, h2: { fontSize: 11.5, bold: true, color: ACCENT }, th: { fontSize: 7, color: MUTED, characterSpacing: 0.4 } },
  footer: (page, pages) => ({ text: `BAW - Outstanding Development Items  ·  ${dateText}  ·  Page ${page} of ${pages}`, alignment: 'center', fontSize: 7, color: MUTED, margin: [0, 12, 0, 0] }),
  info: { title: 'BAW - Outstanding Development Items', author: 'Calculus Software Solutions' }
};
const out = process.argv[2] || path.join(B, 'triage-tmp', `BAW-Outstanding-Development-Items-${today.toISOString().slice(0, 10)}.pdf`);
const pdf = printer.createPdfKitDocument(doc);
pdf.pipe(fs.createWriteStream(out)).on('finish', () => console.log(`wrote ${out}: ${open.length} outstanding`));
pdf.end();
