// Saves each card (DECODED: < > " ' & as plain characters)'s Test Script (decoded) to scripts/<id>.md. Usage: node fetch-scripts.js <id> ...
'use strict';
const fs = require('fs');
const path = require('path');
const ORG = 'https://findesolutions.visualstudio.com';
const auth = 'Basic ' + Buffer.from(':' + (process.env.DEVOPS_LINK_PAT || '')).toString('base64');
const dir = path.join(__dirname, 'scripts');
fs.mkdirSync(dir, { recursive: true });
(async () => {
  for (const id of process.argv.slice(2)) {
    const r = await fetch(`${ORG}/NCompass%20Advanced%20Retail/_apis/wit/workitems/${id}?fields=Custom.TestScript&api-version=7.0`, { headers: { Authorization: auth } });
    const j = await r.json();
    const md = String((j.fields || {})['Custom.TestScript'] || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
    fs.writeFileSync(path.join(dir, id + '.md'), md);
    console.log(id, md.length);
  }
})();
