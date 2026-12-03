// Release Runway steering edits in one call (2 Nov 2026): backs up release-runway-steering.json once a day, applies
// the change, keeps the file's 2-space JSON format, and copies it into the run folder so the build sees it.
// Usage (from anywhere):
//   node release-runway-steer.js add '<decision json>' [--run <run folder>]     append {date, status, expires?, what, by, heldCards?}
//   node release-runway-steer.js lapse <n> [<n> ...] [--run <run folder>]       set status "lapsed" on decisions #n (1-based, as the digest numbers them)
//   node release-runway-steer.js status <n> <status> [--run <run folder>]
// Prints one line. Never touches anything but the steering file (and its copy in the run folder).
const fs = require('fs');
const path = require('path');
const F = path.join(__dirname, 'release-runway-steering.json');
const argv = process.argv.slice(2);
const ri = argv.indexOf('--run');
const run = ri >= 0 ? argv[ri + 1] : null;
const args = ri >= 0 ? argv.slice(0, ri).concat(argv.slice(ri + 2)) : argv;
const [cmd, ...rest] = args;
const raw = fs.readFileSync(F, 'utf8');
const s = JSON.parse(raw.replace(/^﻿/, ''));
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' }).replace(/-/g, '');
const bak = `${F}.bak-${today}`;
if (!fs.existsSync(bak)) fs.writeFileSync(bak, raw);
let msg;
if (cmd === 'add') {
  const d = JSON.parse(rest.join(' '));
  if (!d.date || !d.status || !(d.what || d.decision)) { console.log('STEER ERROR: a decision needs date, status and what'); process.exit(2); }
  s.decisions.push(d);
  msg = `added decision #${s.decisions.length} (${d.status}${d.expires ? ' to ' + d.expires : ''})`;
} else if (cmd === 'lapse' || cmd === 'status') {
  const st = cmd === 'lapse' ? 'lapsed' : rest[1];
  const ns = cmd === 'lapse' ? rest.map(Number) : [Number(rest[0])];
  for (const n of ns) { const d = s.decisions[n - 1]; if (!d) { console.log(`STEER ERROR: no decision #${n}`); process.exit(2); } d.status = st; }
  msg = `set ${st} on #${ns.join(', #')}`;
} else { console.log('STEER ERROR: usage add|lapse|status'); process.exit(2); }
const out = JSON.stringify(s, null, 2) + '\n';
fs.writeFileSync(F, out);
if (run) fs.writeFileSync(path.join(run, 'steering.json'), out);
console.log(`steering: ${msg}; backup ${path.basename(bak)}${run ? '; run copy updated' : ''}`);
