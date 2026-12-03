const fs=require('fs');
const cfg=JSON.parse(fs.readFileSync('C:/Users/RupertWoolger/.claude/ncompass-backlog/config.json','utf8'));
const prefix='cocoder-';
const q=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
console.log('totalMatched',q.totalMatched,'count',q.count);
const byState={};
const untagged=[];
for(const it of q.items){
  byState[it.state]=(byState[it.state]||0)+1;
  const tags=Array.isArray(it.tags)?it.tags:[];
  const co=tags.filter(t=>t.toLowerCase().startsWith(prefix));
  if(co.length===0) untagged.push({id:it.id,state:it.state,type:it.workItemType,cv:it.fields&&it.fields['Custom.CodingVersion'],changed:it.changedDate,title:it.title,tags:tags.join('|')});
}
console.log('states',JSON.stringify(byState));
console.log('untagged(by query tags):',untagged.length);
fs.writeFileSync('C:/Users/RupertWoolger/.claude/ncompass-backlog/untagged-candidates.json',JSON.stringify(untagged,null,1));
for(const u of untagged) console.log(u.id, '|', u.state, '|', u.type, '|cv='+(u.cv||'-'), '|', u.title.slice(0,70), '|tags:'+u.tags);
