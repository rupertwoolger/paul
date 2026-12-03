const fs=require('fs');const p=process.argv[2];const j=JSON.parse(fs.readFileSync(p,'utf8'));
j.items=j.items||{};const it=j.items["22113"]||{};
Object.assign(it,{id:22113,title:"Allens - BigCommerce parity build bugs",repo:"Sync Tool",status:"review",tag:"cocoder-review",branch:"feature/22113-allens-parity-variant-cache-and-cleanup",baseBranch:"feature/20318-allens-bigcommerce-parity",prId:3671,prUrl:"https://findesolutions.visualstudio.com/Magento%20Sync%20Tool/_git/Magento%20Sync%20Tool/pullrequest/3671",tier:"fable",subagentTokens:189576,kb:"skipped - Bug",tester:"Daniel Hudson",completedAt:new Date().toISOString()});
j.items["22113"]=it;fs.writeFileSync(p,JSON.stringify(j,null,2));console.log("ok");
