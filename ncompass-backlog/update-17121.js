const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 17121,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 76256,
  note: 'Est 70k, actual 76k (1.09x) - BEST ratio of the run. Subagent explicitly confirmed "the pre-location was accurate; nothing cost me time". Third data point for the revised theory: the estimate gap tracks pre-location ACCURACY, not card size. Ratios so far: 8151 2.23x (pre-location wrong), 18349 2.30x (two leads wrong), 16945 1.46x (documented in CLAUDE.md), 17121 1.09x (mechanism fully verified incl. an in-file control case).'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['17121'] = {
  id: 17121,
  title: 'Approving Overtime as Manager in HR does not select the next item in grid once done',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Bug',
  codingVersion: '11.18',
  baseBranch: 'releases/1118',
  branch: 'feature/17121-overtime-approval-next-item',
  commit: 'cf6d17022a',
  pr: 3419,
  tasks: { coding: 20520, codeReview: 20521, test: 20522, releaseNotes: 20523 },
  estimates: '30 review / 45 test / 70 tokens',
  actualTokens: 76256,
  estimateRatio: 1.09,
  kbCheck: 'not needed - Bug, not a PBI',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 17121;

d.knownIssues = d.knownIssues || [];
d.knownIssues.push({
  at: new Date().toISOString(),
  issue: 'Pre-located on the WRONG BRANCH - line numbers were ~15 out',
  detail: 'For 17121 I read frmHR_OvertimeApproval.vb while the worktree was still on feature/16945 (based on releases/1119), but the card bases on releases/1118. The file is 469 lines on 1119 and 490 on 1118, so every line number in the brief was ~15 low. Harmless here because the code was identical, but on a card where the branches genuinely differ it would send the subagent to the wrong code. RULE: check out the card base branch BEFORE pre-locating, or read with git show <base>:<path>.'
});

d.estimateCalibration = d.estimateCalibration || [];
d.estimateCalibration.push({
  at: new Date().toISOString(),
  observation: 'Four data points now support pre-location accuracy (not size) as the driver of the estimate gap: 2.23x and 2.30x where the pre-location was wrong or misleading, 1.46x where CLAUDE.md documented the defect class, 1.09x where the mechanism was fully verified including an in-file control case. Conclusion: do NOT raise the 60-70k band; invest the time in verifying the pre-location before spawning, and say plainly in the brief which leads are unverified.'
});

fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
