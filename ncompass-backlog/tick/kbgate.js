// KB merge gate (Rupert, 2026-10-18). A kb-documentation card flows only once every PR of the feature
// card it documents is completed. Feature card = a Related PBI/Bug, or a #<id> in the KB card's Description.
// Checks every untagged kb-documentation card in query-latest.json (user-guide chapters included since 2026-10-19).
// Prints KBWAIT <id>:<pr>[,<pr>] (#feature) or KBREADY <id>; writes tick/kbgate.json for tickproj.js.
const fs=require("fs"),{execSync}=require("child_process"),H=process.env.USERPROFILE+"/.claude/ncompass-backlog/",R=f=>JSON.parse(fs.readFileSync(H+f,"utf8"));
const pre=Object.values(R("config.json").tags),q=R("query-latest.json");
const card=id=>{let out;try{out=execSync("devops-link card "+id,{encoding:"utf8",stdio:["ignore","pipe","ignore"],maxBuffer:64e6})}catch(e){if(e.status!==2)throw new Error("card "+id+" exit "+e.status);out=e.stdout}return JSON.parse(out)};
const cache={},get=id=>cache[id]||(cache[id]=card(id));
const res={checkedAt:new Date().toISOString(),wait:[],ready:[],errors:[]};
for(const r of q.items.filter(r=>(r.tags||[]).includes("kb-documentation")&&!(r.tags||[]).some(t=>pre.includes(t)))){
  try{
    const c=get(r.id),desc=((c.markdown||"").match(/<<<CARD-DATA field="Description"[^>]*>>>([\s\S]*?)<<<END-CARD-DATA>>>/)||[])[1]||"";
    const named=[...desc.matchAll(/#(\d{4,6})\b/g)].map(m=>+m[1]);
    const ids=[...new Set([...(c.relatedIds||[]),...named])].filter(id=>id!==r.id);
    const waits=[];
    for(const id of ids){const f=get(id);if(!named.includes(id)&&!["Product Backlog Item","Bug"].includes(f.workItemType))continue;
      const act=(f.pullRequests||[]).filter(p=>p.status==="active").map(p=>p.id);if(act.length)waits.push({feature:id,prs:act})}
    if(waits.length){res.wait.push({id:r.id,waits});console.log("KBWAIT "+r.id+":"+waits.flatMap(w=>w.prs).join(",")+" ("+waits.map(w=>"#"+w.feature).join(",")+")")}
    else{res.ready.push(r.id);console.log("KBREADY "+r.id)}
  }catch(e){res.errors.push({id:r.id,error:e.message});console.log("KBERR "+r.id+" "+e.message)}
}
if(!res.wait.length&&!res.ready.length&&!res.errors.length)console.log("KBGATE none");
fs.writeFileSync(H+"tick/kbgate.json",JSON.stringify(res,null,2));
