// Minimal markdown -> HTML for ADO rich-text fields
// (headings, ul/ol lists, GFM tables, bold, inline code, paragraphs).
const fs = require('fs');
function conv(md) {
  const lines = md.split(/\r?\n/);
  const out = [];
  let inList = false, listTag = 'ul';
  const inline = s => s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  const cells = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  const isSep = l => /^\s*\|?[\s:-]*-[\s|:-]*\|?\s*$/.test(l) && l.includes('-');
  const closeList = () => { if (inList) { out.push('</' + listTag + '>'); inList = false; } };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trimEnd();
    // GFM table: a pipe row followed by a separator row
    if (l.trim().startsWith('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      closeList();
      const head = cells(l);
      out.push('<table><thead><tr>' + head.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>');
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        out.push('<tr>' + cells(lines[i]).map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>');
        i++;
      }
      i--;
      out.push('</tbody></table>');
      continue;
    }
    const mH = l.match(/^(#{1,4})\s+(.*)/);
    const mUL = l.match(/^\s*-\s+(.*)/);
    const mOL = l.match(/^\s*\d+\.\s+(.*)/);
    if (mUL || mOL) {
      const tag = mUL ? 'ul' : 'ol';
      if (!inList) { out.push('<' + tag + '>'); inList = true; listTag = tag; }
      out.push('<li>' + inline((mUL || mOL)[1]) + '</li>');
      continue;
    }
    closeList();
    if (mH) { const n = Math.min(mH[1].length + 1, 4); out.push('<h' + n + '>' + inline(mH[2]) + '</h' + n + '>'); continue; }
    if (l.trim() === '') continue;
    out.push('<p>' + inline(l) + '</p>');
  }
  closeList();
  return out.join('\n');
}
const [inF, outF] = process.argv.slice(2);
fs.writeFileSync(outF, conv(fs.readFileSync(inF, 'utf8')));
console.log(outF, fs.statSync(outF).size);
