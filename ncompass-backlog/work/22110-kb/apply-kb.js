// Apply the kb-<id>.md passage edits: for each page fetch the live body, replace every Old block
// (each must occur exactly once), write the full new body to body-<id>.html, and print the
// updatedAt to pass as --base-updated-at. Does not write to the KB itself.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dir = __dirname, ids = process.argv.slice(2);
const dl = (args) => {
  const out = execFileSync('devops-link', args, { cwd: 'C:\\Work\\nc-agent', encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(out.split('\n').filter(l => !/Deprecation|trace-deprecation/.test(l)).join('\n'));
};
for (const id of ids) {
  const md = fs.readFileSync(path.join(dir, `kb-${id}.md`), 'utf8');
  const pairs = [...md.matchAll(/Old:\s*```html\n([\s\S]*?)\n```\s*New:\s*```html\n([\s\S]*?)\n```/g)].map(m => [m[1], m[2]]);
  const page = dl(['docs', 'get', id]);
  let body = page.content;
  const imgsBefore = (body.match(/<img/g) || []).length;
  for (const [oldS, newS] of pairs) {
    const n = body.split(oldS).length - 1;
    if (n !== 1) throw new Error(`page ${id}: old passage found ${n} times: ${oldS.slice(0, 80)}`);
    body = body.replace(oldS, () => newS);
  }
  const imgsAfter = (body.match(/<img/g) || []).length;
  if (imgsAfter !== imgsBefore) throw new Error(`page ${id}: image count changed ${imgsBefore} -> ${imgsAfter}`);
  if (/claude/i.test(body)) throw new Error(`page ${id}: body mentions Claude`);
  fs.writeFileSync(path.join(dir, `body-${id}.html`), body);
  console.log(JSON.stringify({ id, name: page.name, format: page.format, updatedAt: page.updatedAt, passages: pairs.length, images: imgsAfter, before: page.content.length, after: body.length }));
}
