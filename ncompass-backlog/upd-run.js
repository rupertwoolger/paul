const fs=require('fs');
const p='backlog.json';
const b=JSON.parse(fs.readFileSync(p,'utf8'));
b.runStartedAt='2026-08-27T16:30:00+01:00';
b.runCodingVersion='11.19';
b.runCodingVersionSetAt='2026-08-27T16:30:00+01:00 - user confirmed 11.19 at run start';
b.runSchemaBranch='releases/1117';
b.runSchemaBranchSetAt='2026-08-27T16:30:00+01:00 - user confirmed releases/1117 at run start';
b.runReleaseBranches=Object.assign({},b.runReleaseBranches,{'11.18':'releases/1118'});
b.currentItem={id:20083,phase:'split-review',branch:null,baseBranch:'releases/1118',
  note:'User directed: split into siblings + review all slices in parallel, add queries. No code this tick.'};
b.loopStopped=undefined; b.loopMode='single-tick';
fs.writeFileSync(p,JSON.stringify(b,null,1));
console.log('runCodingVersion',b.runCodingVersion,'| runSchemaBranch',b.runSchemaBranch,'| branches',JSON.stringify(b.runReleaseBranches));
