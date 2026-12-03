// Which OPEN cards (any Coding Version) carry a schema change? Until the SchemaChange tag is in use
// (Rupert, 5 Oct), the signal is the repository: this repo reserves every schema step on the release
// branch in a commit that names the card ("18895: reserve schema step 6359 ..."), so a card named by a
// commit touching SchemaChanges.vb on a live release branch has a schema change. Merge commits are
// skipped, and 4-digit release numbers / step numbers are not card ids.
// Needs DEVOPS_LINK_PAT in the environment. Writes schema-cards.json: [{id, ver, state, title, tags, testTasks:[...]}]
const fs = require('fs');
const { execFileSync } = require('child_process');
const GIT = process.env.LOCALAPPDATA + '\\Programs\\Git\\cmd\\git.exe';
const REPO = 'C:\\Work\\nc-agent';
const PAT = process.env.DEVOPS_LINK_PAT;
if (!PAT) { console.error('DEVOPS_LINK_PAT not set'); process.exit(1); }
const auth = 'Basic ' + Buffer.from(':' + PAT).toString('base64');
// the live release branches come from backlog.json via the shared config (beside this script when copied there)
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');

const ids = new Set();
for (const b of RR.digits) {
  const out = execFileSync(GIT, ['-C', REPO, 'log', `origin/releases/${b}`, '--since=2026-08-01', '--format=%s', '--', 'Libraries/NCompassLib/DatabaseMigration/SchemaChanges.vb'], { encoding: 'utf8' });
  for (const line of out.split('\n')) {
    if (!line.trim() || /^Merge /.test(line)) continue;
    for (const m of line.matchAll(/(?<!\d)(\d{4,5})(?!\d)/g)) {
      const n = +m[1];
      if (n >= 1000 && !(n >= 1100 && n <= 1130) && !(n >= 6000 && n <= 6999)) ids.add(n);
    }
  }
}
console.log('card ids named in schema commits: ' + ids.size);

(async () => {
  const all = [...ids].sort((a, b) => a - b);
  const rows = [];
  for (let i = 0; i < all.length; i += 100) {
    const body = { ids: all.slice(i, i + 100), fields: ['System.Id', 'System.WorkItemType', 'System.State', 'System.Title', 'System.Tags', 'Custom.CodingVersion'], errorPolicy: 'omit' };
    const r = await fetch('https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit/workitemsbatch?api-version=7.0', {
      method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) { console.error('batch failed ' + r.status + ' ' + (await r.text()).slice(0, 200)); process.exit(1); }
    rows.push(...(await r.json()).value);
  }
  const tasks = JSON.parse(fs.readFileSync(__dirname + '/open-tasks.json', 'utf8').replace(/^\uFEFF/, '')).items;
  const open = rows.filter(w => w.fields['System.WorkItemType'] !== 'Task' && !['Done', 'Removed'].includes(w.fields['System.State']))
    .map(w => ({ id: w.id, ver: w.fields['Custom.CodingVersion'] || '', state: w.fields['System.State'], title: w.fields['System.Title'], tags: w.fields['System.Tags'] || '',
      testTasks: tasks.filter(t => t.fields['System.Parent'] === w.id && /^Test\b/i.test(t.fields['System.Title'])).map(t => ({ id: t.id, state: t.fields['System.State'], who: t.assignedTo || '' })) }))
    .sort((a, b) => a.ver.localeCompare(b.ver) || a.id - b.id);
  fs.writeFileSync(__dirname + '/schema-cards.json', JSON.stringify(open, null, 2));
  console.log(`OPEN cards with a schema commit: ${open.length}`);
  for (const c of open) console.log(`  ${c.id} [${RR.label(c.ver) || '-'}] ${c.state} | ${c.tags.replace(/CopilotAuto;?\s*|cocoder-[a-z-]+;?\s*|survey-[a-z-]+;?\s*/g, '').trim() || '-'} | ${c.title.slice(0, 58)} | tests: ${c.testTasks.map(t => t.id + '[' + t.state + ':' + t.who.split(' ')[0] + ']').join(' ') || 'none open'}`);
  console.log('closed (not tagged): ' + rows.filter(w => ['Done', 'Removed'].includes(w.fields['System.State'])).map(w => w.id).join(', '));
  console.log('no such work item: ' + all.filter(id => !rows.some(w => w.id === id)).join(', '));
})();
