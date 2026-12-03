// Rupert, 14 Oct ~11:15: Allens joins the customer group (Reliant / BAW / Smiths).
const fs = require('fs');
const P = process.env.USERPROFILE + '/.claude/ncompass-backlog/release-runway-steering.json';
const raw = fs.readFileSync(P, 'utf8').replace(/^﻿/, '');
const S = JSON.parse(raw);
fs.writeFileSync(P + '.bak-2026-10-14b', raw);
const o = S.standingPriorityOrder;
o._setBy += '; Allens added to the customer group 2026-10-14 ~11:15';
o.keys = o.keys.map(k => k
  .replace('customer (Reliant / ReliantSprint / BAW / Smiths, one equal group)', 'customer (Reliant / ReliantSprint / BAW / Smiths / Allens, one equal group)')
  .replace('customer cards for BAW, Reliant and Smiths', 'customer cards for BAW, Reliant, Smiths and Allens'));
S.decisions.push({ date: '2026-10-14', status: 'standing', what: 'Allens cards (tag Allens or an "Allens" title prefix) join the customer group with Reliant, BAW and Smiths - one equal group, in tier 1 and in the customer key (Rupert, ~11:15).' });
fs.writeFileSync(P, JSON.stringify(S, null, 2));
console.log(o.keys.join('\n'));
