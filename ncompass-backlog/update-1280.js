const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 1280,
  tier: 'opus',
  kind: 'work-item',
  subagent_tokens: 148149,
  note: 'Est 70k, actual 148k (2.12x). REFINES the pre-location theory rather than contradicting it: the subagent confirmed the pre-location was accurate, and the overrun came from genuine SCOPE - a new NCompassLib helper + 32 unit tests + three forms, plus it found frmEmailContent.vb (the real send form, which I had missed) and that frmEmailDocument_ConfirmAddress is dead code. So: pre-location accuracy governs WASTED effort; card scope governs the rest. 70k was simply too low for a card that needed a new library file and tests.'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['1280'] = {
  id: 1280,
  title: 'Sending emails - remove spaces',
  status: 'delivered-awaiting-review',
  tier: 'opus',
  type: 'Bug',
  codingVersion: '11.19 (written back, was empty)',
  baseBranch: 'releases/1119',
  branch: 'feature/1280-email-strip-spaces-validate',
  commit: 'd49b62de96',
  pr: 3420,
  tasks: { coding: 20524, codeReview: 20525, test: 20526, releaseNotes: 20527 },
  estimates: '35 review / 60 test / 70 tokens',
  actualTokens: 148149,
  estimateRatio: 2.12,
  kbCheck: 'not needed - Bug, not a PBI',
  newTests: '32 cases in EmailAddressTextTests.vb',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 1280;

d.cardsRaised = d.cardsRaised || [];
d.cardsRaised.push({
  at: new Date().toISOString(),
  id: 20528,
  type: 'Bug',
  title: 'modGlobal.IsValidEmail validates nothing - ePOD screen sends to any non-empty text',
  foundWhileWorking: 1280,
  note: 'Code-reading only, NOT reproduced. Asks the reader to decide warn-vs-block rather than guessing. Billing "No charge" is a creation artefact - said so on the card.'
});

d.estimateCalibration = d.estimateCalibration || [];
d.estimateCalibration.push({
  at: new Date().toISOString(),
  observation: 'Fifth data point (1280, 2.12x) refines rather than breaks the theory. Pre-location was accurate; the overrun was SCOPE - a new library helper, 32 tests and three forms. Two separate drivers: (a) wrong pre-location wastes effort - 8151 2.23x, 18349 2.30x; (b) genuine scope beyond the estimate - 1280 2.12x. Where both were right, ratios were 1.09x and 1.46x. Practical rule: keep the band, but when a card implies a NEW shared helper plus tests, treat the estimate as covering the fix only and expect roughly double.'
});

fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
