const fs = require('fs');
const BS = String.fromCharCode(92);
const cfg = JSON.parse(fs.readFileSync('config.json', 'utf8'));
const tagVals = Object.values(cfg.tags);
const d = JSON.parse(fs.readFileSync('synctool-cards-query.json', 'utf8'));
const rows = (d.items || []).map(c => {
  const f = c.fields || {};
  const tags = c.tags || [];
  const iterFull = f['System.IterationPath'] || '';
  return {
    id: c.id,
    type: c.workItemType,
    state: c.state,
    title: c.title,
    cocoder: tags.filter(t => tagVals.includes(t)).join('+') || null,
    auto: tags.includes('CopilotAuto'),
    survey: tags.filter(t => /^survey-/.test(t)).join('+') || null,
    tags: tags.join(';'),
    assigned: c.assignedTo || null,
    changed: (c.changedDate || '').slice(0, 10),
    cv: f['Custom.CodingVersion'] || null,
    billing: f['Custom.Billing'] || null,
    iter: iterFull.split(BS).slice(1).join('/'),
    est: [f['Custom.EstimatedCodeReviewMins'], f['Custom.EstimatedTestMins'], f['Custom.EstimatedTokenLoadinThousands']]
  };
});
fs.writeFileSync('synctool-worklist.json', JSON.stringify(rows, null, 1));
const todo = rows.filter(r => !r.cocoder);
console.log('cards', rows.length, 'untriaged', todo.length);
const byState = {}, bySurvey = {}, byYear = {};
for (const r of todo) {
  byState[r.state] = (byState[r.state] || 0) + 1;
  bySurvey[r.survey || '(none)'] = (bySurvey[r.survey || '(none)'] || 0) + 1;
  byYear[r.changed.slice(0, 4)] = (byYear[r.changed.slice(0, 4)] || 0) + 1;
}
console.log('state', JSON.stringify(byState));
console.log('surveyTag', JSON.stringify(bySurvey));
console.log('lastChangedYear', JSON.stringify(byYear));
console.log('withAllEstimates', todo.filter(r => r.est.every(x => x != null)).length);
