const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));const now=new Date().toISOString();
b.currentItem={id:20272,phase:'fix-round-preparing',branch:'feature/20272-display-of-text-messages-that-have-not-sent',baseBranch:'releases/1118',tier:'opus',pr:3378,startedAt:now,singleCardRun:true};
b.lastItemStartedAt=now;b.runStartedAt=now;b.runCodingVersion='11.18';b.runSchemaBranch='releases/1117';
let it=Array.isArray(b.items)?b.items.find(x=>String(x.id)==='20272'):b.items['20272'];
if(it){it.fixRound={trigger:'description update (green icon on sent, omit on unsent)',startedAt:now,tier:'opus',phase:'preparing',kbInRun:true,drnDecision:'replace'};it.status='fix-round-in-progress';}
fs.writeFileSync(p,JSON.stringify(b,null,2));console.log('state recorded');
