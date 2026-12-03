const fs=require("fs"),H=process.env.USERPROFILE+"/.claude/ncompass-backlog/";
const i=JSON.parse(fs.readFileSync(H+"tick/inbox2.json","utf8"));console.log("INBOX",(i.items||[]).length,(i.items||[]).map(x=>x.taskId+" "+x.action+" "+(x.parent&&x.parent.id)).join("|"));
const q=JSON.parse(fs.readFileSync(H+"questions-latest.json","utf8"));const b=JSON.parse(fs.readFileSync(H+"backlog.json","utf8"));
const chk=[];for(const r of q.items){if(!(r.tags||[]).includes("CopilotAuto"))continue;const e=b.items[String(r.id)]||{};const base=e.lastSeenChangedDate;if(!base||Date.parse(r.changedDate)>Date.parse(base))chk.push(r.id+" base="+(base||"none")+" changed="+r.changedDate)}
console.log("QCARDS",q.items.length,"CHECK",chk.length);console.log(chk.join("\n"));
const d=JSON.parse(fs.readFileSync(H+"tick/donecheck.json","utf8"));console.log("DONECHECK",JSON.stringify(d).slice(0,600));
