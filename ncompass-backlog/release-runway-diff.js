// What moved between the Friday 25 Sep 18:42 snapshot (prev/) and tonight's pull.
const fs = require('fs');
// the live versions and the "Next Release After Tested OK" placeholder (printed as "Next release") come from backlog.json via the shared config
const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js' : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');
const RANGE = `${RR.range} / Next release`;
const V = x => RR.label(F(x, 'Custom.CodingVersion'));
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const cN = rd('cards-by-version.json').items, cP = rd('prev/cards-by-version.json').items;
const tN = rd('open-tasks.json').items, tP = rd('prev/open-tasks.json').items;
const pN = rd('pr-detail.json'), pP = rd('prev/pr-detail.json');
const F = (x, k) => x.fields[k];
const who = x => F(x, 'System.AssignedTo') ? F(x, 'System.AssignedTo').displayName : '(unassigned)';
const kind = x => String(F(x, 'System.Title')).split(' - ')[0];
const card = {}; for (const x of cN) card[x.id] = x;
const cardP = {}; for (const x of cP) cardP[x.id] = x;
const cust = x => { const t = String(F(x, 'System.Tags') || '').split(';').map(s => s.trim()); const ti = F(x, 'System.Title');
  return (t.includes('Reliant') || t.includes('ReliantSprint') || /^\s*Reliant/i.test(ti)) ? 'Reliant' : (t.includes('BAW') || /^\s*BAW/i.test(ti)) ? 'BAW' : ''; };
const lbl = id => { const c = card[id] || cardP[id]; return c ? `${V(c)} ${cust(c) ? cust(c) + ' ' : ''}${String(F(c, 'System.Title')).slice(0, 50)}` : `(not a ${RANGE} card)`; };

console.log('=== cards: state or version changes ===');
for (const x of cN) { const p = cardP[x.id]; if (!p) continue;
  const s0 = F(p, 'System.State'), s1 = F(x, 'System.State'), v0 = V(p), v1 = V(x);
  if (s0 !== s1 || v0 !== v1) console.log(`  #${x.id} ${v0 !== v1 ? v0 + '->' + v1 : v1} ${s0} -> ${s1} | ${cust(x)} ${String(F(x, 'System.Title')).slice(0, 55)} | ${who(x)}`); }
console.log(`=== cards new to ${RANGE} ===`);
for (const x of cN) if (!cardP[x.id]) console.log(`  #${x.id} ${V(x)} ${F(x, 'System.State')} | ${cust(x)} ${String(F(x, 'System.Title')).slice(0, 60)} | ${who(x)}`);
console.log(`=== cards gone from ${RANGE} ===`);
for (const x of cP) if (!card[x.id]) console.log(`  #${x.id} was ${V(x)} ${F(x, 'System.State')} ${String(F(x, 'System.Title')).slice(0, 60)}`);

const openN = new Map(tN.map(x => [x.id, x])), openP = new Map(tP.map(x => [x.id, x]));
const closed = tP.filter(x => !openN.has(x.id)), opened = tN.filter(x => !openP.has(x.id));
const moved = tN.filter(x => openP.has(x.id) && (who(openP.get(x.id)) !== who(x) || F(openP.get(x.id), 'System.State') !== F(x, 'System.State')));
const onRel = x => card[F(x, 'System.Parent')] || cardP[F(x, 'System.Parent')];
console.log(`=== tasks closed since Friday on ${RANGE} cards (${closed.filter(onRel).length} of ${closed.length} closed anywhere) ===`);
const byK = {}; for (const x of closed.filter(onRel)) { const k = kind(x); (byK[k] = byK[k] || []).push(x); }
for (const [k, xs] of Object.entries(byK).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`  ${k} (${xs.length}):`);
  for (const x of xs.sort((a, b) => F(a, 'System.Parent') - F(b, 'System.Parent'))) console.log(`     #${F(x, 'System.Parent')} ${lbl(F(x, 'System.Parent'))} | was ${who(x)}`);
}
console.log(`=== tasks opened since Friday on ${RANGE} cards (${opened.filter(onRel).length}) ===`);
for (const x of opened.filter(onRel).sort((a, b) => F(a, 'System.Parent') - F(b, 'System.Parent'))) console.log(`  #${F(x, 'System.Parent')} ${kind(x)} [${F(x, 'System.State')}] ${who(x)} | ${lbl(F(x, 'System.Parent'))}`);
console.log(`=== open tasks that changed assignee or state (${moved.filter(onRel).length}) ===`);
for (const x of moved.filter(onRel).sort((a, b) => F(a, 'System.Parent') - F(b, 'System.Parent'))) { const p = openP.get(x.id);
  console.log(`  #${F(x, 'System.Parent')} ${kind(x)}: ${who(p)} [${F(p, 'System.State')}] -> ${who(x)} [${F(x, 'System.State')}] | ${lbl(F(x, 'System.Parent'))}`); }

const idsN = new Set(pN.map(p => p.id)), idsP = new Set(pP.map(p => p.id));
console.log(`=== PRs: ${pP.length} active Friday -> ${pN.length} tonight ===`);
const gone = pP.filter(p => !idsN.has(p.id));
fs.writeFileSync('gone-prs.txt', gone.map(p => p.id).join('\n'));
console.log('  left the active list (' + gone.length + '): ' + gone.map(p => p.id).join(' '));
console.log('  new (' + pN.filter(p => !idsP.has(p.id)).length + '):');
for (const p of pN.filter(p => !idsP.has(p.id))) console.log(`     PR ${p.id} -> ${p.tgt} ${p.draft ? 'draft' : 'live'} ${p.mergeStatus} wi=${p.wi} by ${p.by} | ${String(p.title).slice(0, 60)}`);
console.log('  merge status changes:');
for (const p of pN) { const q = pP.find(x => x.id === p.id); if (q && q.mergeStatus !== p.mergeStatus) console.log(`     PR ${p.id} ${q.mergeStatus} -> ${p.mergeStatus} wi=${p.wi} | ${String(p.title).slice(0, 50)}`); }
console.log('  conflicts now: ' + pN.filter(p => p.mergeStatus === 'conflicts').map(p => `${p.id}(${p.wi}->${p.tgt.replace('releases/', '')})`).join(' '));
