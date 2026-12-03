// node seedrel.js <relJson> <mdDir|-> <outDir> <skipIds,csv> <existingPeopleIds,csv>
// Builds ArtifactData writes for a release-notes review page: new `notes` docs (cards not already on the
// page), the full `people` set (deleting people who dropped out) and meta/snapshot. Prints batches of <=50.
const fs = require('fs'), path = require('path');
// Optional 6th argument, a JSON options object:
//   includeAll: every card in the snapshot gets a note doc (not only RN-task and Done cards) - grouped
//               groupDraft / groupNoDraft unless it has your RN task;
//   versionPrefix: prefix titles with "[<Coding Version>] ";  prFile: open-pr-cards.json, to list each card's PRs.
const [relFile, mdDir, outRel, skipCsv, peopleCsv, optJson] = process.argv.slice(2);
const opt = optJson ? JSON.parse(optJson) : {};
const prsFor = {}; if (opt.prFile) for (const c of JSON.parse(fs.readFileSync(opt.prFile, 'utf8').replace(/^﻿/, ''))) prsFor[c.id] = [].concat(c.prs || []);
const label = (r) => (opt.versionPrefix && r.version ? `[${r.version}] ` : '') + r.title;
const outDir = path.resolve(outRel);
const skip = new Set((skipCsv || '').split(',').filter(Boolean).map(Number));
const oldPeople = (peopleCsv || '').split(',').filter(Boolean);
fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
const a = (x) => x == null ? [] : Array.isArray(x) ? x : [x];
const rows = JSON.parse(fs.readFileSync(relFile, 'utf8').replace(/^﻿/, '')); rows.forEach((r) => r.openTasks = a(r.openTasks));
const rn = (t) => /^Update release notes/i.test(t.kind);
const header = [/^\*\*(Cocoder[^*]*|\d{4}-\d{2}-\d{2}[^*]*|\d{4,6}|Draft Release Notes[^*]*)\*\*\s*$/, /^#{1,6}\s+\d{4}-\d{2}-\d{2}.*$/];
function clean(draft) {
  let t = draft.replace(/<br\s*\/?>/gi, '\n').replace(/^AI DRAFT:\s*/, '');
  const lines = t.split('\n'); let stripped = t !== draft;
  while (lines.length && (header.some((h) => h.test(lines[0].trim())) || !lines[0].trim())) { if (lines[0].trim()) stripped = true; lines.shift(); }
  // House style puts the product tag line directly under the heading, with no blank line between.
  const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim().replace(/^(## [^\n]+)\n\n(`[^`\n]+`(?: `[^`\n]+`)*)[ \t]*$/m, '$1\n$2');
  return { text, stripped };
}
const writes = [];
const add = (collection, doc_id, data, op = 'set') => {
  if (op === 'delete') { writes.push({ op, collection, doc_id }); return; }
  const f = path.join(outDir, `${collection}-${doc_id}.json`); fs.writeFileSync(f, JSON.stringify(data)); writes.push({ op, collection, doc_id, file_path: f });
};
for (const r of rows) {
  if (skip.has(r.id) || r.hasContent) continue;
  const task = r.openTasks.find((t) => rn(t) && /Rupert/.test(t.who));
  const doneNoTask = r.state === 'Done' && !r.openTasks.some(rn);
  if (!task && !doneNoTask && !opt.includeAll) continue;
  const mdFile = mdDir !== '-' ? path.join(mdDir, `${r.id}.md`) : '';
  const draft = mdFile && fs.existsSync(mdFile) ? fs.readFileSync(mdFile, 'utf8').trim() : '';
  const { text, stripped } = clean(draft);
  const openCard = !task && !doneNoTask;
  const group = task ? 'Your release-notes task' : openCard ? (draft ? opt.groupDraft : opt.groupNoDraft)
    : draft ? 'Done cards - draft not reviewed' : 'Done cards - no note written';
  const other = r.openTasks.filter((t) => !rn(t)).map((t) => `${t.kind} (${t.who})`).join(', ');
  const meta = [task ? (other ? 'Also open: ' + other : 'This is the only open task on the card')
    : openCard ? `Card is ${r.state}; no release-notes task yet, so only the text is written` + (other ? ' · Open: ' + other : '')
    : draft ? 'Card is Done and has no release-notes task, so only the text is written'
    : 'Card is Done with no draft: write a note, or mark it internal only'];
  if (prsFor[r.id] && prsFor[r.id].length) meta.push(prsFor[r.id].join(', '));
  if (!draft && openCard) meta.push('No draft from Cocoder yet');
  if (!draft && task) meta.push('No draft from Cocoder: write the note, or mark it internal only');
  if (stripped) meta.push("Cocoder's old header removed from the start of the draft");
  add('notes', String(r.id), { card: r.id, task: task ? task.id : 'none', group, title: label(r), otherOpen: meta.join(' · '), draft, text, status: 'pending' });
}
const by = {}; const put = (w, k, v) => { if (/^\(?unassigned\)?$/i.test(w)) w = 'Unassigned'; (by[w] = by[w] || { tasks: [], idle: [] })[k].push(v); };
rows.forEach((r) => r.openTasks.forEach((t) => { if (!rn(t)) put(t.who, 'tasks', { card: r.id, title: label(r), kind: t.kind, state: t.state }); }));
rows.filter((r) => !r.openTasks.length && r.state !== 'Done').forEach((r) => put(r.assigned || 'Unassigned', 'idle', { card: r.id, title: label(r), state: r.state }));
const isU = (n) => /^\(?unassigned\)?$/i.test(n), isR = (n) => /Rupert/.test(n);
const names = Object.keys(by).sort((x, y) => (isR(x) - isR(y)) || (isU(x) - isU(y)) ||
  ((by[y].tasks.length + by[y].idle.length) - (by[x].tasks.length + by[x].idle.length)) || x.localeCompare(y));
const ids = new Set();
names.forEach((n, i) => {
  const p = by[n]; p.tasks.sort((x, y) => x.card - y.card); p.idle.sort((x, y) => x.card - y.card);
  const id = isU(n) ? 'Unassigned' : n.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, ''); ids.add(id);
  add('people', id, { name: isR(n) ? 'You (Rupert Woolger)' : isU(n) ? 'Unassigned' : n, order: i, tasks: p.tasks, idle: p.idle });
});
oldPeople.filter((p) => !ids.has(p)).forEach((p) => add('people', p, null, 'delete'));
add('meta', 'snapshot', { takenAt: fs.statSync(relFile).mtime.toISOString() });
const batches = []; for (let i = 0; i < writes.length; i += 50) batches.push(writes.slice(i, i + 50));
fs.writeFileSync(path.join(outDir, '_batches.json'), JSON.stringify(batches, null, 1));
const notes = writes.filter((w) => w.collection === 'notes');
console.log(`notes ${notes.length}, people ${writes.filter((w) => w.collection === 'people').length}, batches ${batches.length}`);
