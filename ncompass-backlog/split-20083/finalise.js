const fs = require('fs');
const dir = 'C:\\Users\\RupertWoolger\\.claude\\ncompass-backlog';
const sdir = dir + '\\split-20083';

const created = JSON.parse(fs.readFileSync(sdir + '\\created.json', 'utf8'));
const qtasks = JSON.parse(fs.readFileSync(sdir + '\\queries-tasks.json', 'utf8'));
const idx = JSON.parse(fs.readFileSync(sdir + '\\index.json', 'utf8')).cards;
const byKey = Object.fromEntries(idx.map(c => [c.key, c]));
const qByCard = Object.fromEntries(qtasks.filter(t => t.task).map(t => [t.card, t.task]));

const children = created.map(c => ({
  key: c.key, id: c.id, title: c.title, tag: byKey[c.key].tag, tier: byKey[c.key].tier,
  review: byKey[c.key].review, test: byKey[c.key].test, tokens: byKey[c.key].tokens,
  questions: byKey[c.key].questions, queriesTask: qByCard[c.id] || null
}));

const p = dir + '\\backlog.json';
const b = JSON.parse(fs.readFileSync(p, 'utf8'));

b.currentItem = null;
b.lastTick = '2026-08-27T17:45:00+01:00';
b.split20083 = {
  at: '2026-08-27T17:45:00+01:00',
  parent: 20083,
  parentTag: 'cocoder-skip (umbrella - work now lives in the children)',
  baseBranch: 'releases/1118',
  cardsCreated: children.length,
  ready: children.filter(c => c.tag.startsWith('cocoder-ready')).map(c => c.id),
  blocked: children.filter(c => c.tag === 'cocoder-questions').map(c => c.id),
  queriesTasks: qtasks.filter(t => t.task).map(t => t.task),
  openQuestions: children.reduce((s, c) => s + (c.tag === 'cocoder-questions' ? c.questions : 0), 0),
  reviewTokens: 513728,
  children,
  gatingCard: 20096,
  note: 'No code written this tick - user directed a split-and-review rather than an implementation. 4 fable review agents read releases/1118. Findings in split-20083/findings/raw-*.md.'
};

b.ticks.push({
  at: '2026-08-27T17:45:00+01:00',
  outcome: 'Split 20083 (NCompass Anywhere Projects, 24 requests) into 13 Related cards 20096-20108 ' +
           'after a 4-agent parallel code review of releases/1118 (513,728 fable tokens). 2 ready to code ' +
           '(20097 nav/reload, 20108 bug), 11 blocked on 31 questions, each with a Queries task in Ready ' +
           'to Start (20110-20120) assigned to Neil Cumpstey. Parent tagged cocoder-skip as the umbrella. ' +
           'Key finding: the desktop WebView2 route for this page is already broken 4 ways (card 20096 gates ' +
           'the rest). Also caught ncSettingID 2200 colliding with card 5954/PR 3330 shipped earlier today.'
});

// queue: the two newly workable cards
b.queue = [
  { id: 20097, tier: 'fable', reason: 'split from 20083; nav/instant-reload, no blocking question' },
  { id: 20108, tier: 'opus', reason: 'split from 20083; two live defects in the task state PATCH path' }
];
b.readyQueueDepth = 2;

fs.writeFileSync(p, JSON.stringify(b, null, 1));
console.log('cards:', children.length,
  '| ready:', b.split20083.ready.join(','),
  '| blocked:', b.split20083.blocked.length,
  '| queries tasks:', b.split20083.queriesTasks.length,
  '| open questions:', b.split20083.openQuestions);
