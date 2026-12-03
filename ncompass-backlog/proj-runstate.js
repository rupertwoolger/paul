const fs=require('fs');
const b=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const out={keys:Object.keys(b)};
for (const k of ['runCodingVersion','runSchemaBranch','runReleaseBranches','pausedUntil','lastDoneCheckAt','lastSeenChangedDate','lastTickAt','itemsCompleted','dashboardLastAt','scarceResource']) if(k in b) out[k]=b[k];
if (Array.isArray(b.items)) out.itemsArrayLen=b.items.length;
if (b.items && !Array.isArray(b.items)) out.itemsObjKeys=Object.keys(b.items).length;
console.log(JSON.stringify(out,null,1));
