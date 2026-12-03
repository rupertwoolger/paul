const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 16945,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 87878,
  note: 'Est 60k, actual 88k (1.46x) - BEST ratio of the recent run, vs 2.23x and 2.30x on the previous two. The difference: the pre-location was CORRECT this time, because NCompass.System/NCompass/CLAUDE.md already documented the exact defect class from card 18887. Direct evidence that a good knowledge note pays for itself, and that the estimate gap tracks pre-location accuracy rather than card size.'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['16945'] = {
  id: 16945,
  title: 'Support Panel Not Applying Cache Layout',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Bug',
  codingVersion: '11.19 (written back, was empty)',
  baseBranch: 'releases/1119',
  branch: 'feature/16945-support-panel-cached-layout',
  commit: '534f1633e4',
  pr: 3418,
  tasks: { coding: 20515, codeReview: 20516, test: 20517, releaseNotes: 20518 },
  estimates: '30 review / 45 test / 60 tokens',
  actualTokens: 87878,
  estimateRatio: 1.46,
  kbCheck: 'not needed - Bug, not a PBI',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 16945;
d.cardsRaised = d.cardsRaised || [];
d.cardsRaised.push({
  at: new Date().toISOString(),
  id: 20519,
  type: 'Bug',
  title: 'Support Panel has two independent singletons - background updates go to the instance that is never shown',
  foundWhileWorking: 16945,
  note: 'Code-reading only, NOT reproduced. Billing shows "No charge" as a creation artefact - said so on the card.'
});
d.estimateCalibration = d.estimateCalibration || [];
d.estimateCalibration.push({
  at: new Date().toISOString(),
  observation: '16945 came in at 1.46x against 60k, versus 2.23x (8151) and 2.30x (18349) on cards estimated 60-70k. The distinguishing factor was NOT size but whether the pre-location was correct: 16945 had a documented CLAUDE.md note naming the exact defect class. Revised view: the 60-70k band is fine for cards whose fault site is known; it is the UNLOCATED cards that need ~2x, so the fix is better pre-location rather than a blanket band increase.'
});
fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
