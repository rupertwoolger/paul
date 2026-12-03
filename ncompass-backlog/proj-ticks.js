const fs=require('fs');
const b=JSON.parse(fs.readFileSync('backlog.json','utf8'));
console.log('last 5 ticks:',JSON.stringify(b.ticks.slice(-5),null,1));
console.log('completed:',JSON.stringify(b.completed,null,1));
console.log('pendingUserRequests:',JSON.stringify(b.pendingUserRequests,null,1));
console.log('needsDecision:',JSON.stringify(b.needsDecision,null,1));
console.log('needsManualCard:',JSON.stringify(b.needsManualCard,null,1));
console.log('loop:',JSON.stringify(b.loop,null,1));
console.log('loopStopped:',JSON.stringify(b.loopStopped,null,1));
