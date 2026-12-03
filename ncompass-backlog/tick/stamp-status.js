// Run after writing both status pages (Run Log status/queue, Cocoder Now status/now) - the tick's QUERY-STATUS line reports it.
const fs = require('fs');
const f = process.env.USERPROFILE + '/.claude/ncompass-backlog/tick/statuspages.json';
fs.writeFileSync(f, JSON.stringify({ at: new Date().toISOString() }));
console.log('status pages stamped', new Date().toISOString());
