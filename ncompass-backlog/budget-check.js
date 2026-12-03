const fs=require('fs');const cfg=JSON.parse(fs.readFileSync(process.argv[2]+'/config.json','utf8')).budgets;
const rows=fs.readFileSync(process.argv[2]+'/usage-log.jsonl','utf8').split(/\r?\n/).filter(Boolean).map(l=>JSON.parse(l));
const now=new Date();let unparsed=0;
const ts=o=>{const t=o.ts||o.timestamp||o.at;if(!t){unparsed++;return null;}return new Date(t);};
// weekly reset: last Monday 15:59 local
const reset=new Date(now);const day=reset.getDay();const back=(day+6)%7;reset.setDate(reset.getDate()-back);reset.setHours(15,59,0,0);if(reset>now)reset.setDate(reset.getDate()-7);
let five=0,week=0,fable=0;const recent=[];
for(const o of rows){const t=ts(o);if(!t)continue;const tok=o.subagent_tokens||0;if(now-t<5*3600e3)five+=tok;if(t>=reset){week+=tok;if(o.tier==='fable')fable+=tok;}recent.push(o);}
const last10=recent.slice(-10);const avg=last10.reduce((a,o)=>a+(o.subagent_tokens||0),0)/last10.length;
console.log(JSON.stringify({unparsed,weeklyResetAt:reset.toISOString(),fiveHour:{used:five,pct:+(100*five/cfg.fiveHourTokenBudget).toFixed(1)},weekly:{used:week,pct:+(100*week/cfg.weeklyTokenBudget).toFixed(1)},fable:{used:fable,pct:+(100*fable/cfg.fableTokenBudget).toFixed(1)},avgLast10:Math.round(avg),minutesToReset:Math.round((new Date(reset.getTime()+7*86400e3)-now)/60000)},null,1));
