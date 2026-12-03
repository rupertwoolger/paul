const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));const now=new Date().toISOString();
let it=Array.isArray(b.items)?b.items.find(x=>String(x.id)==='20272'):b.items['20272'];
if(it){it.status='handed-over-r2';it.fixRound=Object.assign(it.fixRound||{},{phase:'complete',completedAt:now,commit:'ab1c39fb75',mergeCommit:'25debe2c55',codeTokens:113942,kbTokens:378218,tier:'opus',build:'NCompass.vbproj exit 0; NCompassLib untouched, tests not run',drn:'replaced (user choice)',kb:{bookId:5,pages:{twoWeekPlanner:1061,fieldCallEnquiry:1062},docsReviewTask:'see items md'},kbCard19676:'commented with page 1062'});}
b.currentItem=null;b.runCompleted=now;b.lastTick=now;
b.singleCardRunNote_20272='COMPLETE 2026-09-02: spec-update fix round pushed to PR 3378 (releases/1118); card cocoder-review; KB pages 1061 + 1062 in NCompass System book; docs-review task raised. 492,160 opus subagent tokens (code 113,942 + KB 378,218).';
fs.writeFileSync(p,JSON.stringify(b,null,2));console.log('backlog.json finalised for 20272');
