#!/usr/bin/env node
// BAW Development Status - stage derivation test (test then merge, 5 Oct 2026). Builds a page from
// fixture cards and tasks through baw-status-build.js itself, then reads the stage it gave each card:
//   - only a Merge task open            -> "merge" (Finalising), never "docs" or "done"
//   - Merge task open + Test task open  -> "test"
//   - Merge task open + Code Review open -> "dev"
//   - only docs left (merge closed)     -> "docs" (Docs, 27 Oct 2026)
//   - "Merge Schema Branch" open        -> "dev" (a schema-branch hand-off, not a merge step)
// and the grouping: a "Next Release After Tested OK" card (the placeholder) is grouped as "Next release",
// after the numbered releases and before "Unscheduled", with a group note; the raw value never reaches the page.
// Usage: node baw-status-test.js   -> must end BAW OK
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const here = __dirname;
const dir = path.join(here, 'baw-status-test-tmp');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir);
const NEXT = 'Next Release After Tested OK';
const card = (id, title, ver = '11.18', state = 'In Progress') => ({ id, workItemType: 'Product Backlog Item', state, title, fields: { 'Custom.CodingVersion': ver } });
const task = (id, parent, title, state) => ({ id, title, state, fields: { 'System.Parent': parent } });
const cards = { items: [card(80001, 'merge only'), card(80002, 'merge and test'), card(80003, 'merge and review'), card(80004, 'docs only'), card(80005, 'schema branch'), card(80006, 'hand-typed merge only'),
  card(80007, 'next release, tested', NEXT), card(80008, 'unscheduled', '', 'New'), card(80009, 'on hold', 'DO NOT START', 'New')] };
const tasks = { items: [
  task(81001, 80001, 'Code Review - merge only', 'Done'), task(81002, 80001, 'Test - merge only', 'Done'), task(81003, 80001, 'Merge after Testing Completed Successfully - merge only', 'To Do'), task(81004, 80001, 'Update release notes - merge only', 'To Do'),
  task(81011, 80002, 'Code Review - merge and test', 'Done'), task(81012, 80002, 'Test - merge and test', 'Ready to Start'), task(81013, 80002, 'Merge after Testing Completed Successfully - merge and test', 'To Do'),
  task(81021, 80003, 'Code Review - merge and review', 'Ready to Start'), task(81022, 80003, 'Test - merge and review', 'To Do'), task(81023, 80003, 'Merge after Testing Completed Successfully - merge and review', 'To Do'),
  task(81031, 80004, 'Code Review - docs only', 'Done'), task(81032, 80004, 'Test - docs only', 'Done'), task(81033, 80004, 'Merge after Testing Completed Successfully - docs only', 'Done'), task(81034, 80004, 'Documentation - docs only', 'To Do'),
  task(81041, 80005, 'Coding - schema branch', 'Done'), task(81042, 80005, 'Test - schema branch', 'Done'), task(81043, 80005, 'Merge Schema Branch - schema branch', 'Ready to Start'),
  task(81051, 80006, 'Code Review - hand-typed', 'Done'), task(81052, 80006, 'Test - hand-typed', 'Done'), task(81053, 80006, 'Merge After Testing', 'Ready to Start'),
  task(81071, 80007, 'Code Review - next release', 'Done'), task(81072, 80007, 'Test - next release', 'Done'), task(81073, 80007, 'Merge after Testing Completed Successfully - next release', 'Ready to Start')
] };
const summaries = Object.fromEntries(cards.items.map(c => [String(c.id), 'fixture']));
const W = (n, o) => fs.writeFileSync(path.join(dir, n), JSON.stringify(o));
W('cards.json', cards); W('tasks.json', tasks); W('sum.json', summaries);
const r = spawnSync(process.execPath, [path.join(here, 'baw-status-build.js'), '--cards', path.join(dir, 'cards.json'), '--tasks', path.join(dir, 'tasks.json'), '--summaries', path.join(dir, 'sum.json'), '--out', path.join(dir, 'out.html')], { encoding: 'utf8' });
const fail = [];
if (r.status !== 0) fail.push('baw-status-build.js failed: ' + (r.stderr || r.stdout).trim().split('\n').pop());
else {
  const html = fs.readFileSync(path.join(dir, 'out.html'), 'utf8');
  const items = JSON.parse((html.match(/const ITEMS = (\[[\s\S]*?\]);\n/) || [])[1] || '[]');
  const stage = id => (items.find(i => i[0] === id) || [])[3];
  const group = id => (items.find(i => i[0] === id) || [])[2];
  const want = { 80001: 'merge', 80002: 'test', 80003: 'dev', 80004: 'docs', 80005: 'dev', 80006: 'merge', 80007: 'merge', 80008: 'new', 80009: 'hold' };
  for (const [id, s] of Object.entries(want)) if (stage(+id) !== s) fail.push(`card ${id} (${cards.items.find(c => c.id === +id).title}) reads "${stage(+id)}", expected "${s}"`);
  if (!/merge:\{label:"Finalising"/.test(html)) fail.push('the page has no "Finalising" stage');
  if (!/<dt>Finalising<\/dt>/.test(html)) fail.push('the legend does not explain "Finalising"');
  if (!/--s-merge:/.test(html)) fail.push('no colour token for the merge stage');
  // grouping: the placeholder is "Next release", after the numbered releases and before Unscheduled / On hold
  const order = JSON.parse((html.match(/const ORDER = (\[[\s\S]*?\]);\n/) || [])[1] || '[]');
  if (group(80007) !== 'Next release') fail.push(`the placeholder card 80007 is grouped as "${group(80007)}", expected "Next release"`);
  if (order.join('|') !== '11.18|Next release|Unscheduled|On hold') fail.push('the group order is not "11.18, Next release, Unscheduled, On hold": ' + order.join(', '));
  const note = JSON.parse((html.match(/const GROUP_NOTE = (\{[\s\S]*?\});\n/) || [])[1] || '{}');
  if (!note['Next release']) fail.push('the "Next release" group has no note');
  if (html.includes(NEXT)) fail.push(`the raw Coding Version "${NEXT}" reaches the customer page`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(fail.length ? 'BAW FAIL:\n  ' + fail.join('\n  ') : 'BAW OK');
process.exit(fail.length ? 1 : 0);
