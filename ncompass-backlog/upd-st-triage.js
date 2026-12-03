const fs=require('fs');
const p='backlog.json';
const b=JSON.parse(fs.readFileSync(p,'utf8'));
b.items=b.items||{};
const now='2026-09-02';
const recs={
 '20289':{title:'Magento order download (salesOrderList) is not written to the API detail log',repo:'Sync Tool',category:'ready',tier:'opus',tag:'cocoder-ready-opus',status:'ready',confidence:'high',codingVersion:'11.18',estimates:{codeReviewMins:20,testMins:45,tokenLoadThousands:60},estimatesPrevious:{codeReviewMins:null,testMins:null,tokenLoadThousands:null},notes:'Verified in repo on releases/51.11.18: salesOrderList allocates NextWebsiteCallId("MG") but has zero LogWebsiteCall calls. Card lacks the BAW tag so it will NOT appear in the saved run query.'},
 '17785':{title:'Magento 2 2FA Support/Migration',repo:'Sync Tool',category:'other-dev',tier:null,tag:'cocoder-other-dev',status:'other-dev',confidence:'high',codingVersion:'51.11.16',estimates:{codeReviewMins:120,testMins:240,tokenLoadThousands:60},estimatesPrevious:{codeReviewMins:null,testMins:null,tokenLoadThousands:null},notes:'Coding Done and human-verified by IW; remaining work is live-Magento retest (task 20220) plus review/release-notes/procedure-guide docs. Comment posted with reasons.'},
 '20236':{title:'WooCommerce - Add Support in Sync Tool For Order Change Date rather than Order Creation Date',repo:'Sync Tool',category:'delivered-awaiting-test',tier:null,tag:null,status:'delivered-awaiting-test',confidence:'high',codingVersion:'51.11.17',estimates:{codeReviewMins:45,testMins:120,tokenLoadThousands:100},notes:'Cocoder-delivered 2026-09-01; Coding + Code Review tasks Done, Testing 20254 and Docs 20255 Ready to Start. No board tag written - no terminal tag exists for this state.'}
};
for(const [id,r] of Object.entries(recs)){
  b.items[id]=Object.assign({},b.items[id]||{},r,{triagedOn:now,triageSession:'sync-tool',batch:'synctool-1'});
}
b.lastQueryRun=now;
b.knownIssues=b.knownIssues||[];
const issue='2026-09-02: the saved triage query (bed6d905) requires BOTH CopilotAuto AND BAW tags and excludes In Progress cards with an assignee, so it surfaces NO Sync Tool cards. Sync Tool triage must run its own WIQL over area "NCompass Advanced Retail\\Sync Tool" gated on CopilotAuto.';
if(!b.knownIssues.some(x=>String(x).includes('bed6d905) requires BOTH'))) b.knownIssues.push(issue);
fs.writeFileSync(p,JSON.stringify(b,null,1));
console.log('written. items now',Object.keys(b.items).length,'knownIssues',b.knownIssues.length);
