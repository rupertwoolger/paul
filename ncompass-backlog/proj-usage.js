const fs=require('fs');const p=process.argv[2];
const lines=fs.readFileSync(p,'utf8').split(/\r?\n/).filter(l=>l.trim());
const now=Date.now();let unparsed=0;let five=0,week=0,fable=0,fableWeek=0;const recent=[];
// weekly window: since last Monday 15:59 local
const d=new Date(now);const day=d.getDay();let back=(day+6)%7; // days since Monday
const mon=new Date(d);mon.setDate(d.getDate()-back);mon.setHours(15,59,0,0);if(mon.getTime()>now)mon.setDate(mon.getDate()-7);
for(const l of lines){let o;try{o=JSON.parse(l)}catch{unparsed++;continue}
const t=Date.parse(o.ts||o.timestamp);if(isNaN(t)){unparsed++;continue}
const tok=Number(o.subagent_tokens||o.tokens||0);
if(now-t<=5*3600e3)five+=tok;
if(t>=mon.getTime()){week+=tok;if(o.tier==='fable')fableWeek+=tok;}
recent.push({t,tok,tier:o.tier,kind:o.kind||o.type,id:o.id||o.workItem});}
recent.sort((a,b)=>b.t-a.t);
console.log(JSON.stringify({unparsed,lines:lines.length,fiveHour:five,weekly:week,fableWeekly:fableWeek,weekStart:mon.toISOString(),last10:recent.slice(0,10).map(r=>({when:new Date(r.t).toISOString(),tok:r.tok,tier:r.tier,kind:r.kind,id:r.id}))},null,1));

