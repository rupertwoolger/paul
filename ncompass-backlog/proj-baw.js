const fs=require('fs');
const q=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
console.log('totalMatched',q.totalMatched);
for(const it of q.items){
  const tags=(it.tags||[]);
  const co=tags.filter(t=>t.toLowerCase().startsWith('cocoder-'));
  console.log([it.id, it.state, it.workItemType.slice(0,3), 'cv='+((it.fields||{})['Custom.CodingVersion']||'-'), (co.length?co.join(','):'** NO COCODER TAG **'), it.title.slice(0,60), it.assignedTo||'-'].join(' | '));
}
