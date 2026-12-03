// Build one run-log entry JSON per card for batch 21813.
const fs = require('fs');
const notes = id => f => fs.readFileSync(`C:/Work/nc-agent/.devops-link/notes/${id}/${f}`, 'utf8').trim();
const out = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/work/batch-21813/runlog';
fs.mkdirSync(out, { recursive: true });
const pr = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/3703';
const cards = {
  21813: ['BAW - Confirmation Options for Sending PDF When Saving Sale', 22281, null, 191405 / 2],
  21811: ['BAW - Editing Sale More Visible', 22296, null, 191405 / 2],
  21819: ['BAW - Purchase Order Number on Back Order Items on Invoice', 22301, 'KB page 1123 refreshed', 181561],
  21801: ['BAW - Create Deliver To Using Primary Customer', 22286, 'KB page 1123 refreshed', 148955],
  21799: ['BAW - What3Words', 22311, 'KB page 1066 refreshed', 170039 / 2],
  21816: ['BAW - View Items Stock Level screen', 22306, null, 170039 / 2],
  21804: ['BAW - Discount Reason Positioning/ Tab Index', 22291, 'Owner decisions assumed', 176157],
};
const at = new Date().toISOString();
const stamp = '20261011-2330';
const files = [];
for (const [id, [title, review, flag, tokens]] of Object.entries(cards)) {
  const n = notes(id);
  const data = {
    at, kind: 'delivered', cardId: Number(id), cardTitle: title,
    cardUrl: `https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/${id}`,
    repo: 'NC',
    outcome: `Delivered with the other six BAW cards in one draft PR 3703 (feature/21813-baw-sale-window-batch -> releases/1118). Code Review with Joe, Test with David. ${pr}`,
    summary: n('coding-notes.md').slice(0, 2900),
    internalReleaseNotes: n('internal-release-notes.md'),
    testingNotes: n('testing-notes.md'),
    prUrl: pr, prId: 3703, branch: 'feature/21813-baw-sale-window-batch', target: 'releases/1118',
    handedTo: `Joe (Code Review ${review})`, tier: 'opus', tokens: Math.round(tokens),
    flags: ['Batch of 7 cards, one PR', ...(flag ? [flag] : []), ...(id === '21804' ? ['Settings 2291/2292 reserved on 1118'] : [])],
  };
  const f = `${out}/${id}.json`;
  fs.writeFileSync(f, JSON.stringify(data));
  files.push({ op: 'set', collection: 'entries', doc_id: `${stamp}-${id}`, file_path: f.replace(/\//g, '\\') });
}
console.log(JSON.stringify(files));
