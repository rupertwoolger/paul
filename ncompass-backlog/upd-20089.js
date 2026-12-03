const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));const now=new Date().toISOString();
b.currentItem={id:20089,phase:'implementing',branch:'feature/20089-webcustomeraccountdeliverysite-webaddressid',baseBranch:'releases/1117',tier:'fable',type:'Bug',startedAt:now,singleCardRun:true,fixRound:false,codingHandBack:'Ready to Start (fresh)'};
b.lastItemStartedAt=now;b.runStartedAt=now;b.runCodingVersion='11.18';b.runSchemaBranch='releases/1117';
if(!b.items)b.items={};
const rec={id:20089,title:'Creating New WebCustomerAccountDeliverySite not assgining WebAddressIds for new customers',type:'Bug',status:'in-progress',tier:'fable',baseBranch:'releases/1117',branch:'feature/20089-webcustomeraccountdeliverysite-webaddressid',startedAt:now,run:'single-card 2026-09-02',estimatesAlreadySet:{reviewMins:90,testMins:300,tokenLoad:150}};
if(Array.isArray(b.items)){const i=b.items.findIndex(x=>String(x.id)==='20089');if(i>=0)b.items[i]=Object.assign(b.items[i],rec);else b.items.push(rec);}else{b.items['20089']=Object.assign(b.items['20089']||{},rec);}
fs.writeFileSync(p,JSON.stringify(b,null,2));console.log('state recorded for 20089');
