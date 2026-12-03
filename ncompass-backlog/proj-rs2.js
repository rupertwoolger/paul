const fs=require('fs');
const b=JSON.parse(fs.readFileSync('backlog.json','utf8'));
const pick=['budgetCalibration','pacing','currentItem','loop','loopMode','lastTick','consecutiveNoopTicks','runCodingVersionNote','runSchemaBranchSetAt','runCodingVersionSetAt','doneCheckNote','releaseBranchCut','nextUp','queueCensus','readyQueueDepth','triageQueueExhausted','lastTriageRun','singleCardRunNote_20089','runCompleted','loopStoppedAt'];
const out={}; for(const k of pick) if(k in b) out[k]=b[k];
console.log(JSON.stringify(out,null,1).slice(0,6000));
