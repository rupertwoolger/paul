const fs=require('fs');
const q=JSON.parse(fs.readFileSync('query-latest.json','utf8'));
const items=q.items||q.workItems||q.results||[];
const T={ready:['cocoder-ready-opus','cocoder-ready-fable'],prio:'cocoder-priority',inprog:'cocoder-in-progress',rev:'cocoder-review',qn:'cocoder-questions',other:'cocoder-other-dev',skip:'cocoder-skip'};
const cnt={};
const rows=items.map(it=>{
  const tags=(it.tags||[]).map(String);
  for(const t of tags) if(/^cocoder-/.test(t)) cnt[t]=(cnt[t]||0)+1;
  const f=it.fields||{};
  return {id:it.id,type:it.workItemType,state:it.state,title:(it.title||'').slice(0,70),tags:tags.filter(t=>/^cocoder-/.test(t)),
    cv:f['Custom.CodingVersion']??null, rev:f['Custom.EstimatedCodeReviewMins']??null, test:f['Custom.EstimatedTestMins']??null, tok:f['Custom.EstimatedTokenLoadinThousands']??null,
    changed:it.changedDate||f['System.ChangedDate']||null};
});
const ready=rows.filter(r=>r.tags.some(t=>T.ready.includes(t)));
const prio=rows.filter(r=>r.tags.includes(T.prio));
const inprog=rows.filter(r=>r.tags.includes(T.inprog));
const untag=rows.filter(r=>r.tags.length===0);
console.log(JSON.stringify({total:items.length,totalMatched:q.totalMatched,tagCounts:cnt,
 priority:prio, inProgress:inprog,
 ready:ready.sort((a,b)=>(a.rev??9999)-(b.rev??9999)),
 untaggedCount:untag.length, untagged:untag.map(r=>({id:r.id,type:r.type,state:r.state,title:r.title}))},null,1));
