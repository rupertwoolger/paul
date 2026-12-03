const fs=require('fs');
const p='backlog.json';
const b=JSON.parse(fs.readFileSync(p,'utf8'));
console.log('dashboard block:', JSON.stringify(b.dashboard).slice(0,400));
b.itemsCompleted=(b.itemsCompleted||0)+1;
b.currentItem=null;
b.lastTick=new Date().toISOString();
b.consecutiveNoopTicks=0;
if(!b.items) b.items={};
b.items['20035']=Object.assign({},b.items['20035']||{},{
 id:20035,tier:'opus',outcome:'delivered',
 baseBranch:'releases/1119',branch:'feature/20035-separate-goods-in-label-copy-configuration-to',
 pr:'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/3396',
 prId:3396,tag:'cocoder-review',subagentTokens:145144,
 tasks:{coding:20391,codeReview:20392,test:20393,releaseNotes:20394},
 kb:{pageId:489,pageName:'Goods In',action:'named-not-edited',excludedCustomerCopies:6,
     note:'Page covers the module and will be stale once this ships; pointer written into task 20394.'},
 enumRisk:'2200/2201 allocated from releases/1117 but NOT reserved there - schema commit refused SettingEnums.vb (allowed-list glob **/Enums/*.vb does not match nested paths). Collision risk flagged in PR 3396.',
 completedAt:new Date().toISOString()});
b.knownIssues=b.knownIssues||[];
b.knownIssues.push({at:'2026-09-02',issue:'devops-link schema commit refuses Libraries/NCompassLib/Enums/SettingEnums.vb although its allowed list contains **/Enums/*.vb - the glob does not match a nested path. Effect: setting-enum values cannot be RESERVED on the schema branch, only read. Seen on card 20035.'});
b.knownIssues.push({at:'2026-09-02',issue:'done-check --fix cannot move 16116 and 16167 (HTTP 400, twice running). Almost certainly the board rule requiring Custom.CodingVersion on the In Progress transition. Needs a person to set the version.'});
fs.writeFileSync(p,JSON.stringify(b,null,1));
console.log('itemsCompleted now',b.itemsCompleted);
