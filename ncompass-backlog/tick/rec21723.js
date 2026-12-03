const fs=require("fs"),H=process.env.USERPROFILE+"/.claude/ncompass-backlog/";
const raw=fs.readFileSync(H+"tick/g21716.json","utf8");const m=raw.match(/"System\.ChangedDate":\s*"([^"]+)"/);
const q=JSON.parse(fs.readFileSync(H+"tick/q1.json","utf8"));const b=JSON.parse(fs.readFileSync(H+"backlog.json","utf8"));
Object.assign(b.items["21723"],{status:"awaiting-answers",category:"questions",tag:"cocoder-questions",queriesTask:q.id,lastSeenChangedDate:m&&m[1],planWrittenAt:new Date().toISOString()});
fs.writeFileSync(H+"backlog.json",JSON.stringify(b,null,2));console.log("changed",m&&m[1],"queries",q.id);

