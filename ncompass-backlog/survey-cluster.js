// Phase 2: build the surface-token index mechanically. Judgement stays with the two gates;
// normalisation, exclusion and capping are deterministic and cost no agent tokens.
const fs = require('fs'), path = require('path');
const DIR = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/survey';

// Grab-bag files that everything touches - never a shared surface (rubric.md).
const EXCLUDE = new Set(['fieldcalls.vb','generalclasses.vb','modglobal.vb','clssettings.vb','schemachanges.vb']);
// Team abbreviations, expanded before comparison so one surface never reads as three.
const ALIAS = [[/\bpo\b/g,'purchase order'],[/\bso\b/g,'sales order'],[/\bdd\b/g,'direct debit'],
               [/\bsla\b/g,'stock location administration'],[/\bbaw\b/g,'book a while'],
               [/\bwas\b/g,'warehouse app'],[/\bpim\b/g,'product information management']];

const norm = (s) => {
  let t = String(s).toLowerCase().trim()
    .replace(/^frm/,'')                    // form class <-> menu caption are synonyms
    .replace(/\.(vb|cs|aspx|asmx)$/,'')
    .replace(/[_\-]+/g,' ')
    .replace(/\(s\)$/,'')
    .replace(/\s+/g,' ');
  for (const [re, to] of ALIAS) t = t.replace(re, to);
  return t.replace(/s\b/g,'').replace(/\s+/g,' ').trim();  // collapse plurals
};

const files = fs.readdirSync(DIR).filter(f => /^batch-\d+-records\.json$/.test(f));
let recs = [];
for (const f of files) recs.push(...JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8')));
// Apply the re-check overrides so clustering sees corrected dispositions.
try {
  const byId = new Map(JSON.parse(fs.readFileSync(path.join(DIR,'recheck-records.json'),'utf8')).map(r=>[r.id,r]));
  for (const r of recs) { const o = byId.get(r.id); if (o?.disposition) r.disposition = o.disposition; }
} catch {}

const index = new Map();
for (const r of recs) {
  for (const raw of (r.surfaceTokens || [])) {
    const k = norm(raw);
    if (!k || k.length < 3 || EXCLUDE.has(String(raw).toLowerCase())) continue;
    if (!index.has(k)) index.set(k, []);
    if (!index.get(k).some(x => x.id === r.id)) index.get(k).push(r);
  }
}

const stop = new Set(['a','the','of','and','to','in','on','not','no','is','are','it','for','when','with','that','this','be']);
const words = (s) => new Set(String(s||'').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length>3 && !stop.has(w)));
const symptomOverlap = (a,b) => { const A=words(a.symptomPhrase),B=words(b.symptomPhrase);
  if(!A.size||!B.size) return 0; let n=0; for(const w of A) if(B.has(w)) n++;
  return n / Math.min(A.size,B.size); };

const related = [], dupCandidates = [], oversized = [];
for (const [surface, members] of [...index].sort((a,b)=>b[1].length-a[1].length)) {
  if (members.length < 2) continue;
  if (members.length > 6) { oversized.push({surface, n: members.length, ids: members.map(m=>m.id)}); continue; }
  related.push({surface, ids: members.map(m=>m.id)});
  for (let i=0;i<members.length;i++) for (let j=i+1;j<members.length;j++) {
    const ov = symptomOverlap(members[i], members[j]);
    if (ov >= 0.5) dupCandidates.push({ a: members[i].id, b: members[j].id, surface, symptomOverlap: +ov.toFixed(2),
        aSym: members[i].symptomPhrase, bSym: members[j].symptomPhrase });
  }
}
const out = { recordsSeen: recs.length, distinctSurfaces: index.size,
              relatedClusters: related.length, duplicateCandidates: dupCandidates.length,
              oversizedReportedNotLinked: oversized, related, dupCandidates };
fs.writeFileSync(path.join(DIR,'clusters-computed.json'), JSON.stringify(out,null,1));
console.log(`records ${recs.length} | distinct surfaces ${index.size}`);
console.log(`related clusters (2-6 members): ${related.length}`);
console.log(`duplicate candidates (shared surface AND symptom overlap >=0.5): ${dupCandidates.length}`);
console.log(`oversized (>6, reported not linked): ${oversized.length}`);
for (const o of oversized) console.log('   OVERSIZED:', o.surface, '->', o.n, 'cards');
console.log('\ntop shared surfaces:');
for (const r of related.slice(0,12)) console.log('  ', r.surface.padEnd(38), r.ids.join(', '));
console.log('\nduplicate candidates:');
for (const d of dupCandidates) console.log(`   ${d.a} <-> ${d.b}  [${d.surface}] overlap ${d.symptomOverlap}`);
