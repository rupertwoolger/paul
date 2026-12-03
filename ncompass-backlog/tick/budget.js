const fs=require("fs");
const lines=fs.readFileSync("usage-log.jsonl","utf8").split(/\r?\n/).filter(Boolean);
const now=Date.now(); let h5=0,wk=0,fb=0,bad=0; const recent=[];
// weekly reset Monday 15:59 local
const d=new Date(); const r=new Date(d); r.setHours(15,59,0,0); const dow=d.getDay(); let back=(dow+6)%7; r.setDate(d.getDate()-back); if(r>d) r.setDate(r.getDate()-7);
for(const l of lines){let o;try{o=JSON.parse(l)}catch{bad++;continue} const t=Date.parse(o.ts||o.timestamp||o.at); if(isNaN(t)){bad++;continue}
 const n=o.subagent_tokens||o.tokens||0; if(now-t<5*3600e3) h5+=n; if(t>=r.getTime()){wk+=n; if(o.tier==="fable") fb+=n;} recent.push(o);}
const c=JSON.parse(fs.readFileSync("config.json","utf8")).budgets;
console.log(JSON.stringify({weekStart:r.toString().slice(0,21),h5,h5pct:(100*h5/c.fiveHourTokenBudget).toFixed(1),wk,wkpct:(100*wk/c.weeklyTokenBudget).toFixed(1),fb,fbpct:(100*fb/c.fableTokenBudget).toFixed(1),bad}));
console.log(recent.slice(-4).map(o=>JSON.stringify(o).slice(0,160)).join("\n"));
const b=JSON.parse(fs.readFileSync("backlog.json","utf8"));
// runSchemaBranch and runReleaseBranches are the single source of truth for the runway/BAW scripts (release-runway-config.*):
// never re-set them here, or a re-run undoes a schema-branch move. runCodingVersion is gone (placeholder flow, Oct 2026).
b.runStartedAt=new Date().toISOString();
fs.writeFileSync("backlog.json",JSON.stringify(b,null,2));
console.log("rrb",JSON.stringify(b.runReleaseBranches),"lastPrInboxAt",b.lastPrInboxAt,"lastDoneCheckAt",b.lastDoneCheckAt);

