const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 19155,
  tier: 'fable',
  kind: 'work-item',
  subagent_tokens: 350804,
  note: 'FIRST FABLE-TIER card of the run - charges fableTokenBudget. Est 220k, actual 351k (1.59x). Performance investigation on a 4522-line form with no database and no display. Overrun is scope, not waste: it corrected the card premise (1-day views are a DataGridView, not the tile renderer), made three fixes, added Stopwatch instrumentation, and described the big change without doing it. My two eliminated hypotheses were confirmed useful by the subagent.'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['19155'] = {
  id: 19155,
  title: 'Bunny Performance - Scheduled Call Window',
  status: 'delivered-awaiting-review',
  tier: 'fable',
  type: 'Product Backlog Item',
  codingVersion: '11.19 (written back, was empty)',
  baseBranch: 'releases/1119',
  branch: 'feature/19155-scheduled-call-window-performance',
  commits: ['100ce830a8', 'e2d254efc8'],
  pr: 3422,
  tasks: { coding: 20533, codeReview: 20534, test: 20535, releaseNotes: 20536 },
  estimates: '120 review / 240 test / 220 tokens',
  actualTokens: 350804,
  estimateRatio: 1.59,
  kbCheck: 'DONE, no docs task. "Scheduled Calls" returns pages on the manifest report, routing/planning and default engineer - none documents rendering internals, and the change has no visible behaviour. The Support-facing bit (the new Debug_6 timing line) is carried in the Internal Release Notes instead. 5 pages excluded as Manual Update Only.',
  keyFinding: 'The card premise is WRONG: 1-day views route to a DataGridView, not the tile renderer, so this is grid-vs-controls, not per-day scaling. No slow query to find.',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 19155;

d.knownIssues = d.knownIssues || [];
d.knownIssues.push({
  at: new Date().toISOString(),
  issue: 'PR descriptions are being drafted far too long and cost many turns to trim',
  detail: 'The 4000-char cap is hard. 19155 took ELEVEN trim round-trips (started 5540). 1280 took six. RULE: draft PR descriptions at ~3200 characters, not 4000 - leave headroom rather than trimming to fit. Put the full detail in Coding Notes, which have no cap, and keep the PR description to premise/cause/change/verification.'
});
d.knownIssues.push({
  at: new Date().toISOString(),
  issue: 'Root CLAUDE.md was wrong about NCompassLib.Tests being x86',
  detail: 'It said "(NCompassLib.Tests *is* x86, so the two are easy to confuse)". The tests vbproj defines only Debug|AnyCPU with PlatformTarget x86 inside, so /p:Platform=x86 FAILS with "BaseOutputPath/OutputPath property is not set". Verified empirically this run. The x86 belongs only on the vstest /Platform:x86 switch. Corrected on the 19155 branch (commit e2d254efc8). MY MEMORY FILE ncompass-build-test-infra.md carries the same wrong claim and needs the same fix.'
});

fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
