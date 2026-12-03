const fs=require("fs"),H=process.env.USERPROFILE+"/.claude/ncompass-backlog/",R=f=>JSON.parse(fs.readFileSync(H+f,"utf8"));
const T=R("config.json").tags,b=R("backlog.json");
console.log("botInProg",R("tick/botinprog.json").count,"inProgCards",R("tick/inprog.json").count);
// The inbox hides tasks the bot changed last, so bot-raised Resume/Failed Testing tasks never reach it (2 Dec 2026). ACTION list: work or re-triage each.
{let br={items:[]};try{br=R("tick/botrts.json")}catch(e){}const ids=(br.items||[]).map(r=>r.id+":"+String(r.title||"").slice(0,45));console.log(ids.length?"BOTRTS ACT>>> "+ids.join(" | "):"BOTRTS none")}
// Inbox items whose parent is a recorded other-repo card (Sync Tool) belong to the other session.
const wrongIds=new Set((b.skippedWrongRepo||[]).map(x=>typeof x==="object"?x.id:x));
const i=R("tick/inbox.json");const mine=(i.items||[]).filter(x=>!(x.parent&&wrongIds.has(x.parent.id))),other=(i.items||[]).filter(x=>x.parent&&wrongIds.has(x.parent.id));
console.log("INBOX",mine.map(x=>x.taskId+" "+x.action+" p"+(x.parent&&x.parent.id)+" "+x.title.slice(0,60)).join(" | ")||"none",other.length?"(other-repo, left for the Sync Tool session: "+other.map(x=>x.taskId+" p"+x.parent.id).join(",")+")":"");
const p=R("tick/prinbox.json");console.log("PRINBOX",p.count,p.checkedAt,(p.items||[]).map(x=>x.pullRequestId+"#"+x.threadId).join(","));
const q=R("query-latest.json");const pre=Object.values(T);
// A kb-documentation card held by the merge gate (kbgate.js KBWAIT) is not untriaged work: keep it out of
// "untagged" so it never triggers an auto-triage batch. kbgate.json is this tick's; a stale one is ignored.
let kbw=new Set();try{const g=R("tick/kbgate.json");if(Date.now()-Date.parse(g.checkedAt)<3600e3)kbw=new Set(g.wait.map(w=>w.id))}catch(e){}
// A paul-questions Task is the testers' fast lane (/backlog-run questions), never queue work: if an edited
// saved query ever returns one, it is neither untriaged nor ready (2 Nov 2026).
q.items=q.items.filter(r=>!(r.tags||[]).includes("paul-questions"));
const untag=q.items.filter(r=>!(r.tags||[]).some(t=>pre.includes(t))&&!kbw.has(r.id));
// A card held in holds.json (holds.js, 30 Nov 2026) is never pickable: it leaves "ready" and shows as "held" until
// the hold is removed. An unreadable holds.json holds nothing back but says so on the line.
let held=new Set(),heldErr="";try{held=new Set(JSON.parse(fs.readFileSync(H+"holds.json","utf8")).map(h=>+h.card))}catch(e){if(e.code!=="ENOENT")heldErr=" (holds.json unreadable: "+e.message+")"}
const rdy=q.items.filter(r=>(r.tags||[]).some(t=>[T.readyOpus,T.readyFable,T.priority].includes(t))).map(r=>r.id);
console.log("QUERY",q.items.length,"untagged",untag.filter(r=>!wrongIds.has(r.id)).map(r=>r.id).join(",")||"none",untag.some(r=>wrongIds.has(r.id))?"(other-repo: "+untag.filter(r=>wrongIds.has(r.id)).map(r=>r.id).join(",")+")":"","ready",rdy.filter(id=>!held.has(id)).join(","),"held",rdy.filter(id=>held.has(id)).join(",")||"none",heldErr);
// QMOVED is an ACTION list, not a status line: every id here changed since the loop last recorded
// lastSeenChangedDate, so read its comments/tasks, act or re-baseline. (21742 sat a day misread as "no change".)
const wrong=new Set((b.skippedWrongRepo||[]).map(x=>typeof x==="object"?x.id:x));
const qs=R("questions-latest.json");const qids=new Set(qs.items.map(r=>r.id).concat(b.watchMergeSchema||[]));
const chk=qs.items.filter(r=>(r.tags||[]).includes("CopilotAuto")&&!wrong.has(r.id)).filter(r=>{const e=b.items[String(r.id)]||{};return !e.lastSeenChangedDate||Date.parse(r.changedDate)>Date.parse(e.lastSeenChangedDate)}).map(r=>r.id);
console.log(chk.length?"QMOVED ACT>>> "+chk.join(","):"QMOVED none");
// A Done Merge Schema task never enters the inbox (Ready to Start only) and does not touch the parent's
// changedDate, so flag any whose parent still carries cocoder-questions: that card is ready to resume.
const msHandled=new Set(b.msdoneHandled||[]);
let ms=[];try{ms=(R("tick/msdone.json").items||[]).filter(x=>x.fields&&qids.has(x.fields["System.Parent"])&&!wrong.has(x.fields["System.Parent"])&&!msHandled.has(x.id))}catch(e){console.log("MSDONE read failed",e.message)}
console.log(ms.length?"MSDONE ACT>>> "+ms.map(x=>x.fields["System.Parent"]+"<-"+x.id+" "+x.changedDate).join(", "):"MSDONE none","lastDoneCheckAt",b.lastDoneCheckAt);
