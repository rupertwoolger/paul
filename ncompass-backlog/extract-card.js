// Print a compact view of a devops-link card JSON: the fields that decide a classification.
const fs = require('fs');
const LIMIT = parseInt(process.env.LIMIT || '1800', 10);
const KEEP = ['Description', 'Repro Steps', 'Acceptance Criteria', 'Coding Notes'];

for (const id of process.argv.slice(2)) {
  const path = `card-${id}.json`;
  if (!fs.existsSync(path)) { console.log(`### ${id} — NOT FETCHED`); continue; }
  const d = JSON.parse(fs.readFileSync(path, 'utf8'));
  const tasks = ((d.tasks && d.tasks.tasks) || []).map(t => `${t.title.split(' - ')[0]}:${t.state}`).join(', ');
  console.log(`\n### ${d.id} — ${d.title}`);
  console.log(`type=${d.workItemType} state=${d.state} cv=${d.codingVersion} billing=${(d.billing || {}).value} route=${(d.route || {}).verdict} images=${JSON.stringify(d.imageFields)} related=${JSON.stringify(d.relatedIds)}`);
  if (tasks) console.log(`tasks: ${tasks}`);
  const md = d.markdown || '';
  for (const field of KEEP) {
    const re = new RegExp(`<<<CARD-DATA field="${field}"[^>]*>>>([\\s\\S]*?)<<<END-CARD-DATA>>>`);
    const m = md.match(re);
    if (!m) continue;
    let body = m[1].trim();
    if (!body || body === '(empty)') continue;
    body = body.replace(/\n{3,}/g, '\n\n');
    if (body.length > LIMIT) body = body.slice(0, LIMIT) + `\n…[truncated, ${body.length} chars total]`;
    console.log(`-- ${field}:\n${body}`);
  }
}
