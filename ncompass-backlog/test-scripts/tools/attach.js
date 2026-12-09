// Attach local files to a work item with the bot PAT (DEVOPS_LINK_PAT; never printed).
// Skips a file whose name is already attached (idempotent). Usage: node attach.js <workItemId> <file> [<file> ...]
'use strict';
const fs = require('fs');
const path = require('path');
const ORG = 'https://findesolutions.visualstudio.com';
const PROJ = 'NCompass%20Advanced%20Retail';
const auth = 'Basic ' + Buffer.from(':' + (process.env.DEVOPS_LINK_PAT || '')).toString('base64');
(async () => {
  const [id, ...files] = process.argv.slice(2);
  const wi = await (await fetch(`${ORG}/${PROJ}/_apis/wit/workitems/${id}?$expand=relations&api-version=7.0`, { headers: { Authorization: auth } })).json();
  const have = new Set((wi.relations || []).filter((r) => r.rel === 'AttachedFile').map((r) => (r.attributes || {}).name));
  for (const f of files) {
    const name = path.basename(f);
    if (have.has(name)) { console.log('already attached:', name); continue; }
    const up = await fetch(`${ORG}/${PROJ}/_apis/wit/attachments?fileName=${encodeURIComponent(name)}&api-version=7.0`, {
      method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/octet-stream' }, body: fs.readFileSync(f) });
    if (!up.ok) { console.log('upload failed', name, up.status); process.exitCode = 1; continue; }
    const { url } = await up.json();
    const patch = await fetch(`${ORG}/${PROJ}/_apis/wit/workitems/${id}?api-version=7.0`, {
      method: 'PATCH', headers: { Authorization: auth, 'Content-Type': 'application/json-patch+json' },
      body: JSON.stringify([{ op: 'add', path: '/relations/-', value: { rel: 'AttachedFile', url, attributes: { comment: 'Sample file for testing (made-up content)' } } }]) });
    console.log(patch.ok ? 'attached: ' + name : 'link failed ' + name + ' ' + patch.status);
    if (!patch.ok) process.exitCode = 1;
  }
})();
