const fs=require('fs');
const lines=fs.readFileSync('usage-log.jsonl','utf8').split(/\r?\n/).filter(Boolean);
let unparsed=0; const rows=[];
for(const l of lines){ try{ const o=JSON.parse(l); const t=o.ts||o.timestamp; if(!t){unparsed++;continue;} rows.push({t:new Date(t), tok:o.subagent_tokens||o.tokens||0, tier:o.tier||null, id:o.id||o.workItem||null, kind:o.kind||o.type||null}); }catch(e){unparsed++;} }
rows.sort((a,b)=>a.t-b.t);
const now=new Date();
const h5=new Date(now-5*3600*1000);
// weekly window: Monday 15:59 local
function lastWeeklyReset(d){ const r=new Date(d); // find most recent Monday 15:59
  for(let i=0;i<8;i++){ const c=new Date(d); c.setDate(d.getDate()-i); c.setHours(15,59,0,0); if(c<=d && c.getDay()===1) return c; }
  return new Date(d-7*24*3600*1000); }
const wk=lastWeeklyReset(now);
const sum=(f)=>rows.filter(f).reduce((a,r)=>a+r.tok,0);
console.log(JSON.stringify({
 now: now.toISOString(), unparsed, totalRows: rows.length,
 weeklyResetAt: wk.toISOString(),
 fiveHour: sum(r=>r.t>=h5),
 weekly: sum(r=>r.t>=wk),
 fableWeekly: sum(r=>r.t>=wk && r.tier==='fable'),
 last12: rows.slice(-12).map(r=>({t:r.t.toISOString().slice(5,16), id:r.id, tier:r.tier, kind:r.kind, tok:r.tok}))
},null,1));
