const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

// --- usage log ---
const entry = {
  timestamp: new Date().toISOString(),
  id: 20467,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 0,
  main_loop_tokens_estimate: 210000,
  note: 'IMPLEMENTED IN THE MAIN LOOP, not a subagent - four consecutive spawn failures (2x HTTP 500, 2x HTTP 529 Overloaded) made the subagent path unavailable. subagent_tokens is therefore 0 and this card is INVISIBLE to the budget projection; the ~210k is a rough main-loop estimate from context growth, not a measured figure. Est 250k token load, so roughly on estimate. Do not read the weekly percentage as covering this card.'
};
fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify(entry) + '\n');

// --- backlog.json ---
const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['20467'] = {
  id: 20467,
  title: 'Disconnect NCompass Today from WinForms',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Product Backlog Item',
  codingVersion: '11.19',
  baseBranch: 'releases/1119',
  branch: 'feature/20467-disconnect-ncompass-today-from-winforms',
  commit: 'dcbea7dc39',
  pr: 3415,
  tasks: { coding: 20498, codeReview: 20499, test: 20500, releaseNotes: 20501 },
  estimatesWritten: '120 review / 120 test / 250 tokens (all three were null)',
  kbCheck: 'not needed - KB pages on NCompass Today cover configuration options and notifications only; no user-facing behaviour, setting or screen changed',
  implementedBy: 'main loop (subagent spawns failed 4x)',
  completedAt: new Date().toISOString(),
  requestedBy: 'user - do immediately then return to the loop'
};
delete d.currentItem;
d.lastCompletedItem = 20467;
fs.writeFileSync(p, JSON.stringify(d, null, 2));

const delivered = Object.values(d.items).filter(function (i) { return i.status === 'delivered-awaiting-review'; }).length;
console.log('backlog.json updated; delivered-awaiting-review count =', delivered);
