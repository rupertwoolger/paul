const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));
const keys=['runCodingVersion','runSchemaBranch','runReleaseBranches','lastDoneCheckAt','pausedUntil','lastRunStartedAt','completedCount','itemsSinceDashboard'];
const o={};for(const k of keys)o[k]=b[k];
o.topLevelKeys=Object.keys(b);
let it;if(b.items){it=Array.isArray(b.items)?b.items.find(x=>String(x.id)==='19741'):b.items['19741'];}
o.item19741=it;
console.log(JSON.stringify(o,null,1));
