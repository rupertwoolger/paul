const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));const now=new Date().toISOString();
let it=Array.isArray(b.items)?b.items.find(x=>String(x.id)==='20089'):b.items['20089'];
if(it){Object.assign(it,{status:'handed-over',outcome:'pr-created',prId:3395,pr:'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/3395',commit:'8aac9e198a',tokens:228074,tier:'fable',completedAt:now,buildVerified:true,testsRun:true,testResult:'443 total, 442 pass; 1 pre-existing failure (FieldCallWeightCalculatorTests) also present on untouched releases/1117',schemaChange:false,notesApplied:true,kbCheck:'skipped - Bug',tasks:{coding:20386,codeReview:20387,test:20388,releaseNotes:20389},tags:['cocoder-review']});}
b.currentItem=null;b.runCompleted=now;b.lastTick=now;
b.singleCardRunNote_20089='COMPLETE 2026-09-02: Bug 20089 fixed on a fresh branch off releases/1117, draft PR 3395, card cocoder-review, four child tasks created. 228,074 fable subagent tokens.';
fs.writeFileSync(p,JSON.stringify(b,null,2));console.log('backlog.json finalised for 20089');
