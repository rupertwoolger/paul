const fs=require('fs');
const cfg=JSON.parse(fs.readFileSync('config.json','utf8'));
const tagVals=Object.values(cfg.tags);
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const items=d.items||[];
const counts={};
let untriaged=[];
for(const it of items){
  const tags=it.tags||[];
  const has=tags.filter(t=>tagVals.includes(t));
  const key=has.length?has.join('+'):'(none)';
  counts[key]=(counts[key]||0)+1;
  if(!has.length) untriaged.push({id:it.id,type:it.workItemType,state:it.state,title:it.title,tags:tags.join(','),area:(it.fields||{})['System.AreaPath'],billing:(it.fields||{})['Custom.Billing'],cv:(it.fields||{})['Custom.CodingVersion']});
}
console.log('total',items.length,'totalMatched',d.totalMatched);
console.log(JSON.stringify(counts,null,1));
console.log('untriaged',untriaged.length);
fs.writeFileSync('synctool-untriaged.json',JSON.stringify(untriaged,null,1));
const byType={},byState={};
for(const u of untriaged){byType[u.type]=(byType[u.type]||0)+1;byState[u.state]=(byState[u.state]||0)+1;}
console.log('byType',JSON.stringify(byType));
console.log('byState',JSON.stringify(byState));
