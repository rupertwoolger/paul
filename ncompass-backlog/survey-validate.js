// Schema + rubric gate for run-3 extraction records. Cheap, and it catches an agent that
// drifted from the record contract before 148 cards of bad estimates reach the board.
const fs=require('fs'),path=require('path');
const DIR='C:/Users/RupertWoolger/.claude/ncompass-backlog/survey';
const FROM=+(process.argv[2]||300);
const VALID=new Set(['quick-win','standard','project','needs-spec','possibly-done','duplicate-suspect','stale','not-for-cocoder']);
const need=['id','summary','surfaceTokens','symptomPhrase','module','testability','disposition','deliverableCount','confidence','reviewMins','testMins','tokenLoad'];
const files=fs.readdirSync(DIR).filter(f=>{const m=/^batch-(\d+)-records\.json$/.exec(f);return m&&+m[1]>=FROM}).sort();
let all=[],problems=[];
for(const f of files){
  let a;try{a=JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'))}catch(e){problems.push([f,'unreadable: '+e.message]);continue}
  if(!Array.isArray(a)){problems.push([f,'not an array']);continue}
  for(const r of a){
    if(r.error){problems.push([f,r.id+' extraction error: '+r.error]);continue}
    for(const k of need) if(r[k]===undefined) problems.push([f,r.id+' missing '+k]);
    if(!VALID.has(r.disposition)) problems.push([f,r.id+' bad disposition '+r.disposition]);
    if([r.reviewMins,r.testMins,r.tokenLoad].some(n=>!Number.isInteger(n)||n<0||n>5000)) problems.push([f,r.id+' bad estimate']);
    // The rubric rule added 28 Aug after 37.5% of the "project" label proved an artefact.
    if(r.disposition==='project'&&!(r.deliverableCount>=2||r.tokenLoad>=400)) problems.push([f,r.id+' project without 2+ deliverables or >=400 load']);
    all.push({...r,_f:f});
  }
}
const ids=all.map(r=>r.id), dupes=ids.filter((x,i)=>ids.indexOf(x)!==i);
if(dupes.length) problems.push(['-','duplicate ids across batches: '+[...new Set(dupes)].join(',')]);
const d={};for(const r of all)d[r.disposition]=(d[r.disposition]||0)+1;
console.log('files',files.length,'| records',all.length,'| problems',problems.length);
console.log('dispositions',JSON.stringify(d));
console.log('credentialRisk:',all.filter(r=>r.credentialRisk).map(r=>r.id).join(',')||'none');
const t=k=>all.reduce((s,r)=>s+(r[k]||0),0);
console.log('totals: review',t('reviewMins')+'m  test',t('testMins')+'m  tokens',t('tokenLoad')+'k');
if(problems.length){console.log('PROBLEMS:');for(const [f,p] of problems)console.log('  ',f,p)}
