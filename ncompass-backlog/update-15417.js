const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

fs.appendFileSync(dir + 'usage-log.jsonl', JSON.stringify({
  timestamp: new Date().toISOString(),
  id: 15417,
  tier: 'fable',
  kind: 'work-item',
  subagent_tokens: 333330,
  note: 'Est 200k, actual 333k (1.67x) for 224 files - about 1500 tokens/file, so the estimate was simply too low for the file count rather than anything going wrong. The WithEvents-drop trick (a missed Handles becomes a compile error) is the reusable idea here.'
}) + '\n');

const p = dir + 'backlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
d.items = d.items || {};
d.items['15417'] = {
  id: 15417,
  title: 'Change the way event handlers are attached to iCssTransceiver',
  status: 'delivered-awaiting-review',
  tier: 'fable',
  type: 'Bug',
  codingVersion: '11.19 (written back, was empty)',
  baseBranch: 'releases/1119',
  branch: 'feature/15417-icsstransceiver-handler-lifetime',
  commits: ['27d21adf76', '0591bb3447'],
  pr: 3423,
  tasks: { coding: 20537, codeReview: 20538, test: 20539, releaseNotes: 20540 },
  estimates: '240 review / 240 test / 200 tokens',
  actualTokens: 333330,
  estimateRatio: 1.67,
  filesChanged: 224,
  conversions: 215,
  kbCheck: 'not needed - Bug, and no user-visible behaviour change',
  liveBugsFixed: 'frmListEdit was double-firing (both AddHandler and Handles); frmReportDefinition\'s Load handler was declared Handles Me.Closing so never attached until closing',
  deliberatelyNotConverted: '9 files - Product.vb and NCompassTRX.vb out of scope per "just forms and user controls"; plus 7 forms whose field is WithEvents but NEVER ASSIGNED, so converting would silently switch a dead handler on for the first time',
  completedAt: new Date().toISOString()
};
delete d.currentItem;
d.lastCompletedItem = 15417;

d.cardsWorthRaising = d.cardsWorthRaising || [];
d.cardsWorthRaising.push({
  at: new Date().toISOString(),
  from: 15417,
  what: 'Product.vb (and NCompassTRX.vb, ReceiptClasses.vb:21) hold WithEvents transceiver subscriptions on non-UI long-lived objects - exactly the leak shape 15417 describes, but out of scope per the requester answer. NOT raised as a card yet; flagged to the user instead, since the scope answer was theirs.'
});
d.cardsWorthRaising.push({
  at: new Date().toISOString(),
  from: 15417,
  what: 'Seven forms have a transceiver handler that has never fired (field never assigned): frmSurveyReplyEnquiry, frmSurveyReplyEnquiry2, frmDiscountReasonsAdmin, frmEPIProductMaintenance, frmCompetitorPricing, frmTRXReceiptHFAdmin, frmTRXSupport. Whether to switch them on is a product decision.'
});

fs.writeFileSync(p, JSON.stringify(d, null, 2));
console.log('state written');
