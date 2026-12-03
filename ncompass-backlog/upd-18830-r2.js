const fs = require('fs');
const p = 'backlog.json';
const b = JSON.parse(fs.readFileSync(p, 'utf8'));

b.items['18830'] = Object.assign({}, b.items['18830'], {
  status: 'review-round2', tier: 'opus', round: 2, fixRound: true,
  branch: 'feature/18830-routing-wait-time-fix', baseBranch: 'releases/1118',
  pr: { id: 3449, url: 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/3449', isDraft: true },
  previousPr: { id: 3384, status: 'completed' },
  inboxTask: 20732,
  tasksRound2: { coding: 20733, codeReview: 20734, test: 20310, releaseNotes: 20735 },
  commit: 'b7fdf6c4f6', tokensRound2: 219982,
  kbCheck: { page: 654, action: 'left alone, flagged on release-notes task', excluded: 4 },
  completedAt: '2026-09-09T09:15:00.000Z',
  note: 'Round-1 defect: the shared timing walk was set-only and the reorder path re-walks the same RouteEntry objects. Arrival times were always correct; only the displayed wait was wrong.'
});

b.items['20732'] = {
  id: 20732, type: 'Task', parent: 18830, state: 'Done',
  title: 'Coding Failed - BAW - Routing by time of Arrival',
  createdBy: 'Duncan Shaw', assignedToBotAt: '2026-09-09T08:47:00.647Z',
  note: 'Titled Coding Failed - ... rather than Coding - Failed Testing - ..., so devops-link does NOT classify it as a send-back: card 18830 gated with openFailedTesting empty. Only the inbox surfaced it, as action brief.',
  inboxGap: 'The inbox returned nothing at 09:34 and 09:46 despite the 08:47 assignment, then listed it at ~09:50. Unexplained. Not enough to call the inbox broken - watch for a repeat.'
};

b.itemsCompleted = (b.itemsCompleted || 0) + 1;
b.itemsSinceDashboard = (b.itemsSinceDashboard || 0) + 1;
b.consecutiveNoopTicks = 0;
b.lastTickAt = new Date().toISOString();
b.lastCompletedItem = { id: 18830, pr: 3449, at: '2026-09-09T09:15:00.000Z' };

fs.writeFileSync(p, JSON.stringify(b, null, 1));
console.log('itemsCompleted', b.itemsCompleted, 'sinceDashboard', b.itemsSinceDashboard);
