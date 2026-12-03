const H=process.env.USERPROFILE+"/.claude/ncompass-backlog/";const c=require(H+"tick/c21742.json");const g=require(H+"tick/g21742.json");const q=require(H+"query-latest.json");
console.log(JSON.stringify({title:c.title,type:c.workItemType,state:c.state,tags:c.tags,assigned:c.assignedTo&&(c.assignedTo.displayName||c.assignedTo),area:c.areaPath,cv:c.codingVersion,route:c.route&&c.route.verdict,routeReason:c.route&&c.route.reason,billing:c.billing,stage:c.stage,stageReason:c.stageReason,workable:c.workable,est:c.estimates,tasks:(c.tasks.tasks||[]).map(x=>x.id+' '+x.state+' '+x.title),openQ:c.tasks.openQueries,prs:c.pullRequests},null,1));
console.log("FIELDS",JSON.stringify(g.fields));
console.log("IN QUERY:",q.items.some(r=>r.id===21742),"rows",q.items.length);
