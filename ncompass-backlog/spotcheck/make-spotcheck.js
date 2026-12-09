#!/usr/bin/env node
// make-spotcheck.js - builds spotcheck-<card>.sql for a Code Review spot check (Rupert, 9 Dec 2026).
//
//   node make-spotcheck.js <card> <seed.sql | -> <outDir>
//
// spotcheck-<card>.sql = checkpoint-header.sql (save or roll back to the NCompassSpotTest checkpoint) + the card's seed
// (normally the setup-<card>.sql written for the Test task; "-" for a card that needs no data) + a closing summary.
// Also copies rollback-spotcheck.sql (the same for every card) into <outDir>, so both can be attached to the task.
// The seed must run on the shared template's schema as it is BEFORE the card's build upgrades it, and must keep the
// setup-<card>.sql rules (refuse unless the name contains Test, find records by name, idempotent, SQL Server 2012).
const fs = require('fs'), path = require('path');
const [card, seedPath, outDir] = process.argv.slice(2);
if (!/^\d+$/.test(card || '') || !seedPath || !outDir) {
  console.error('usage: node make-spotcheck.js <card> <seed.sql | -> <outDir>');
  process.exit(2);
}
const H = __dirname;
const header = fs.readFileSync(path.join(H, 'checkpoint-header.sql'), 'utf8').replace(/\{CARD\}/g, card);
let seed = seedPath === '-' ? `PRINT N'This card needs no test data.';\n` : fs.readFileSync(seedPath, 'utf8').replace(/^﻿/, '');
// A seed that ends mid-batch must not run into the closing lines.
if (!/\bGO\s*$/i.test(seed.trim())) seed = seed.replace(/\s*$/, '\n') + 'GO\n';
// The Ready line runs only when the checkpoint step succeeded (a failure there leaves NOEXEC on); NOEXEC is reset last.
const footer = `-- ===== End of card ${card} test data =====\nPRINT N'Done. Unless an error shows above, start this card''s build of NCompass on NCompassSpotTest. Run rollback-spotcheck.sql when you have finished.';\nGO\nSET NOEXEC OFF;\n`;
const crlf = s => s.replace(/\r?\n/g, '\r\n');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `spotcheck-${card}.sql`);
fs.writeFileSync(out, crlf(header + seed + footer));
fs.copyFileSync(path.join(H, 'rollback-spotcheck.sql'), path.join(outDir, 'rollback-spotcheck.sql'));
console.log(JSON.stringify({ ok: true, spotcheck: out, rollback: path.join(outDir, 'rollback-spotcheck.sql') }));
