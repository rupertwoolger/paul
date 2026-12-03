const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';
const b = JSON.parse(fs.readFileSync(dir + 'backlog.json', 'utf8'));
const q = JSON.parse(fs.readFileSync(dir + 'query-latest.json', 'utf8'));
const cfg = JSON.parse(fs.readFileSync(dir + 'config.json', 'utf8'));
const rows = q.workItems || q.items || q.results || q;
const T = cfg.tags;

const tagOf = function (r) {
  const tags = (r.tags || []).map(function (t) { return String(t).trim(); });
  return tags.filter(function (t) { return t.indexOf('cocoder-') === 0; });
};
const counts = {};
rows.forEach(function (r) {
  const t = tagOf(r);
  const key = t.length ? t[0] : 'untagged';
  counts[key] = (counts[key] || 0) + 1;
});

// delivered items
const items = Object.values(b.items || {});
const delivered = items.filter(function (i) { return i.pr; })
  .sort(function (a, c) { return String(c.completedAt || '').localeCompare(String(a.completedAt || '')); });

// ready queue
const ready = rows.filter(function (r) {
  const t = tagOf(r);
  return t.indexOf(T.readyOpus) >= 0 || t.indexOf(T.readyFable) >= 0;
}).map(function (r) {
  const f = r.fields || {};
  return {
    id: r.id, title: r.title,
    tier: tagOf(r).indexOf(T.readyFable) >= 0 ? 'fable' : 'opus',
    ver: f[cfg.codingVersionField] || null,
    rev: f['Custom.EstimatedCodeReviewMins'],
    test: f['Custom.EstimatedTestMins'],
    tok: f['Custom.EstimatedTokenLoadinThousands']
  };
}).sort(function (a, c) {
  if ((a.rev == null) !== (c.rev == null)) return a.rev == null ? 1 : -1;
  return (a.rev - c.rev) || (a.id - c.id);
});

// questions
const questions = rows.filter(function (r) { return tagOf(r).indexOf(T.questions) >= 0; })
  .map(function (r) { return { id: r.id, title: r.title, changed: r.changedDate }; });

// budgets
const usage = fs.readFileSync(dir + 'usage-log.jsonl', 'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const d = new Date(); let reset = new Date(d);
reset.setDate(d.getDate() - ((d.getDay() - 1 + 7) % 7)); reset.setHours(15, 59, 0, 0);
if (reset > d) reset = new Date(reset - 7 * 86400000);
const tOf = function (x) { return new Date(x.ts || x.timestamp).getTime(); };
const sum = function (f) { return usage.filter(f).reduce(function (a, x) { return a + (x.subagent_tokens || 0); }, 0); };
const weekly = sum(function (x) { return tOf(x) >= reset.getTime(); });
const fable = sum(function (x) { return tOf(x) >= reset.getTime() && x.tier === 'fable'; });
const wi = usage.filter(function (x) { return x.kind === 'work-item' && x.subagent_tokens > 0; });
const last10 = wi.slice(-10);

const out = {
  generatedAt: new Date().toISOString(),
  counts: counts,
  totalRows: rows.length,
  delivered: delivered,
  ready: ready,
  questions: questions,
  deferred: b.deferred || [],
  skipped: b.skipped || [],
  cardsRaised: b.cardsRaised || [],
  knownIssues: (b.knownIssues || []).slice(-6),
  enumPoolCollisions: b.enumPoolCollisions || null,
  budgets: {
    weekly: weekly, weeklyBudget: cfg.budgets.weeklyTokenBudget,
    fable: fable, fableBudget: cfg.budgets.fableTokenBudget,
    costPerItem: last10.length ? Math.round(last10.reduce(function (a, x) { return a + x.subagent_tokens; }, 0) / last10.length) : 0,
    minsToReset: Math.round((reset.getTime() + 7 * 86400000 - Date.now()) / 60000)
  },
  estimateAccuracy: wi.filter(function (x) { return x.note && /\dx\)/.test(x.note); }).slice(-8).map(function (x) { return { id: x.id, tokens: x.subagent_tokens, note: x.note.slice(0, 200) }; })
};
fs.writeFileSync(dir + 'dash-data.json', JSON.stringify(out, null, 1));
console.log('rows', rows.length, '| delivered', delivered.length, '| ready', ready.length, '| questions', questions.length);
console.log('counts', JSON.stringify(counts));
console.log('weekly', weekly, 'fable', fable, 'cost/item', out.budgets.costPerItem);
