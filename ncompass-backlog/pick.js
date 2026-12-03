const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';
const q = JSON.parse(fs.readFileSync(dir + 'query-latest.json', 'utf8'));
const cfg = JSON.parse(fs.readFileSync(dir + 'config.json', 'utf8'));
const T = cfg.tags;
const rows = q.workItems || q.items || q.results || (Array.isArray(q) ? q : []);
// Cards this run has already established belong to the other repo. They are deliberately left
// UNTAGGED on the board so the parallel Sync Tool run still finds them, which means they would
// otherwise sit at the head of this queue forever. Remembered locally instead.
const backlog = JSON.parse(fs.readFileSync(dir + 'backlog.json', 'utf8'));
const deferredIds = new Set((backlog.deferred || []).map(function (x) { return x.id; }));
if (deferredIds.size) console.log('excluding deferred cards (awaiting a user decision):', Array.from(deferredIds).join(', '));
const otherRepoSkips = new Set((backlog.skipped || []).filter(function (s) { return /other-repo/.test(s.reason || ''); }).map(function (s) { return s.id; }));
if (otherRepoSkips.size) console.log('excluding known other-repo cards:', Array.from(otherRepoSkips).join(', '));
console.log('rows:', rows.length);

const F = function (r, n) { return (r.fields || {})[n]; };
const cat = { priority: [], ready: [], questions: [], otherDev: [], inProgress: [], review: [], skip: [], untagged: [], other: [] };

rows.filter(function (r) { return !otherRepoSkips.has(r.id) && !deferredIds.has(r.id); }).forEach(function (r) {
  const tags = (r.tags || []).map(function (t) { return String(t).trim(); });
  const has = function (t) { return tags.indexOf(t) >= 0; };
  const rec = {
    id: r.id,
    title: (r.title || '').slice(0, 70),
    state: r.state,
    tags: tags.filter(function (t) { return t.indexOf('cocoder-') === 0; }),
    ver: F(r, cfg.codingVersionField) || null,
    rev: F(r, 'Custom.EstimatedCodeReviewMins'),
    test: F(r, 'Custom.EstimatedTestMins'),
    tok: F(r, 'Custom.EstimatedTokenLoadinThousands')
  };
  if (has(T.skip)) cat.skip.push(rec);
  else if (has(T.priority)) cat.priority.push(rec);
  else if (has(T.inProgress)) cat.inProgress.push(rec);
  else if (has(T.review)) cat.review.push(rec);
  else if (has(T.readyOpus) || has(T.readyFable)) cat.ready.push(rec);
  else if (has(T.questions)) cat.questions.push(rec);
  else if (has(T.otherDev)) cat.otherDev.push(rec);
  else if (rec.tags.length === 0) cat.untagged.push(rec);
  else cat.other.push(rec);
});

Object.keys(cat).forEach(function (k) { console.log(k + ':', cat[k].length); });

console.log('\n--- cocoder-priority ---');
cat.priority.forEach(function (r) { console.log(r.id, '|', r.state, '|', r.tags.join(','), '| v' + r.ver, '| rev', r.rev, 'test', r.test, 'tok', r.tok, '|', r.title); });

console.log('\n--- ready queue (review-mins asc; unestimated last) ---');
const ready = cat.ready.slice().sort(function (a, b) {
  const ae = a.rev == null, be = b.rev == null;
  if (ae !== be) return ae ? 1 : -1;
  if (!ae && a.rev !== b.rev) return a.rev - b.rev;
  const af = a.tags.indexOf(T.readyFable) >= 0, bf = b.tags.indexOf(T.readyFable) >= 0;
  if (af !== bf) return af ? -1 : 1;
  return a.id - b.id;
});
ready.forEach(function (r) { console.log(r.id, '|', r.state, '|', r.tags.join(','), '| v' + r.ver, '| rev', r.rev, 'test', r.test, 'tok', r.tok, '|', r.title); });

console.log('\n--- in-progress (step 0 recovery check) ---');
cat.inProgress.forEach(function (r) { console.log(r.id, '|', r.state, '|', r.tags.join(','), '|', r.title); });

console.log('\n--- review backlog count (threshold ' + cfg.reviewBacklogThreshold + ') ---');
console.log(cat.review.length);

console.log('\n--- untagged (candidates for triage) ---');
console.log(cat.untagged.map(function (r) { return r.id; }).join(' '));
