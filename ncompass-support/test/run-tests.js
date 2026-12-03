'use strict';
// node test/run-tests.js  - runs every *.test.js in this folder. No framework.
const fs = require('fs');
const path = require('path');
const tests = [];
global.test = (name, fn) => tests.push({ name, fn });
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort();
for (const f of files) { global.__file = f; require(path.join(__dirname, f)); }
(async () => {
  let pass = 0, fail = 0;
  for (const t of tests) {
    try { await t.fn(); pass++; } catch (e) { fail++; console.log(`FAIL ${t.name}\n     ${e.message}`); }
  }
  console.log(`${pass} passed, ${fail} failed (${files.length} files)`);
  process.exitCode = fail ? 1 : 0;
})();
