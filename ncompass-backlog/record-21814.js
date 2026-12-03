const fs=require('fs');const p=process.argv[2];const j=JSON.parse(fs.readFileSync(p,'utf8'));
j.items=j.items||{};const it=j.items["21814"]||{};
Object.assign(it,{id:21814,title:"Appliance Depot - Unable to Populate Serial Numbers on Magento",repo:"Sync Tool",status:"review",tag:"cocoder-review",branch:"feature/21814-appliance-depot-unable-to-populate-serial",baseBranch:"releases/51.11.17",prId:3644,prUrl:"https://findesolutions.visualstudio.com/Magento%20Sync%20Tool/_git/Magento%20Sync%20Tool/pullrequest/3644",tier:"fable",subagentTokens:154748,kb:"skipped - Bug",outcome:"diagnostic - surfaces Magento rejection; not a confirmed fix",completedAt:new Date().toISOString()});
j.items["21814"]=it;j.runReleaseBranches=Object.assign(j.runReleaseBranches||{},{"ST 11.17":"releases/51.11.17"});
fs.writeFileSync(p,JSON.stringify(j,null,2));console.log("ok");
