const fs=require('fs');const p=process.argv[2];const j=JSON.parse(fs.readFileSync(p,'utf8'));
j.items=j.items||{};const it=j.items["19065"]||{};
Object.assign(it,{id:19065,title:"WooCommerce Sync Blocking",repo:"Sync Tool",status:"review",tag:"cocoder-review",fixRound:3,sendBackTask:20618,branch:"feature/19065-woo-sync-blocked-if-product-already-exists-but-not-in-cache",baseBranch:"releases/51.11.18",prId:3632,prUrl:"https://findesolutions.visualstudio.com/Magento%20Sync%20Tool/_git/Magento%20Sync%20Tool/pullrequest/3632",tier:"opus",subagentTokens:70246,kb:"skipped - Bug",completedAt:new Date().toISOString()});
j.items["19065"]=it;j.currentItem=null;j.runReleaseBranches=Object.assign(j.runReleaseBranches||{},{"ST 11.18":"releases/51.11.18"});
fs.writeFileSync(p,JSON.stringify(j,null,2));console.log("backlog.json updated; items:",Object.keys(j.items).length);
