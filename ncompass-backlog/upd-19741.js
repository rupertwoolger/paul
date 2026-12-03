const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));
const now=new Date().toISOString();
b.currentItem={id:19741,phase:'fix-round-implementing',branch:'feature/19741-panther-service-levels-from-carrier-mappings',baseBranch:'releases/1117',tier:'opus',pr:3274,startedAt:now,singleCardRun:true};
b.lastItemStartedAt=now;
b.runCodingVersion='11.18';b.runSchemaBranch='releases/1117';b.runStartedAt=now;
b.singleCardRunNote_19741='Fix round for 19741 (task 20346 revision to spec) on the EXISTING branch/PR 3274; merge of releases/1117 at 038bb5c302; tier opus by user choice; KB carrier book to be created in-run by explicit user instruction.';
let it;if(Array.isArray(b.items)){it=b.items.find(x=>String(x.id)==='19741');}else{it=b.items['19741'];}
if(it){it.fixRound={trigger:20346,startedAt:now,tier:'opus',mergeCommit:'038bb5c302',phase:'implementing',kbInRun:true};it.status='fix-round-in-progress';it.tags=['cocoder-in-progress'];}
fs.writeFileSync(p,JSON.stringify(b,null,2));
console.log('backlog.json updated; item found:',!!it);
