const fs=require('fs');
const j=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const rows=Array.isArray(j)?j:(j.items||j.workItems||j.rows||[]);
const F=['Custom.EstimatedCodeReviewMins','Custom.EstimatedTestMins','Custom.EstimatedTokenLoadinThousands'];
const has=v=>v!==undefined&&v!==null&&v!=='';
let surveyed=[],eligible=[],partial=[];
for(const r of rows){
  const f=r.fields||{};
  const n=F.filter(k=>has(f[k])).length;
  if(n===3) surveyed.push(r.id);
  else { eligible.push({id:r.id,title:r.title,type:r.workItemType,state:r.state,tags:r.tags||[],cv:f['Custom.CodingVersion']||null});
         if(n>0) partial.push(r.id); }
}
console.log('rows total      ',rows.length);
console.log('fully surveyed  ',surveyed.length);
console.log('ELIGIBLE        ',eligible.length,'  (of which partially estimated:',partial.length+')');
const cocoder=eligible.filter(e=>e.tags.some(t=>/^cocoder-/i.test(t))).length;
const copauto=eligible.filter(e=>e.tags.some(t=>/CopilotAuto/i.test(t))).length;
console.log('eligible carrying a cocoder-* tag:',cocoder,' | CopilotAuto:',copauto);
const byType={}; for(const e of eligible) byType[e.type]=(byType[e.type]||0)+1;
console.log('by type:',JSON.stringify(byType));
const N=Math.min(320,eligible.length);
const target=eligible.slice(0,N);
fs.writeFileSync('survey-run-target.json',JSON.stringify(target,null,1));
console.log('\nwrote survey-run-target.json with',N,'cards ->',Math.ceil(N/20),'batches of 20');
console.log('first 5:',target.slice(0,5).map(t=>t.id).join(', '));
console.log('last 5 :',target.slice(-5).map(t=>t.id).join(', '));
