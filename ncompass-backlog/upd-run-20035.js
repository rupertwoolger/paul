const fs=require('fs');
const p='backlog.json';
const b=JSON.parse(fs.readFileSync(p,'utf8'));
b.runCodingVersion="11.19";
b.runCodingVersionSetAt="2026-09-02T20:35:00Z";
b.runCodingVersionNote="Set by /loop /backlog-run on 2026-09-02: user specified 11.19 for new coding, 11.17 for schema. Previous value 11.18 (single-card run of 20347).";
b.runSchemaBranch="releases/1117";
b.runSchemaBranchSetAt="2026-09-02T20:35:00Z";
b.loopMode="running-2026-09-02T20:35Z";
b.budgetCalibration={
  validatedAt:"2026-09-02T21:35:00+01:00",
  method:"User supplied a screenshot of the real /usage panel mid-run.",
  loggedSubagentTokens:{fiveHour:228074,weeklySinceMon1559:5689507,fableWeekly:2029223},
  reported:{fiveHour:"2%",weekly:"22%",fable:"30%"},
  computedAgainstOldBudgets:{fiveHour:"5.7%",weekly:"60.5%",fable:"54.1%"},
  verdict:"OLD BUDGETS WERE FAR TOO LOW. Weekly understated ~2.75x, fable ~1.8x. The 2026-08-25 calibration no longer holds - limits went UP, not down as the expiring-promo note predicted.",
  impliedLimits:{weekly:"~25.9M (5.69M logged == 22%, and the real 22% also includes main-loop tokens not in the log, so the true limit is higher still)",fable:"~6.8M (2.03M == 30%)",fiveHour:"not derivable - the real 5h window began ~17:03 local and contains no logged subagent rows"},
  appliedBudgets:{weeklyTokenBudget:25000000,fableTokenBudget:6500000,fiveHourTokenBudget:4000000},
  caution:"Applied values are rounded DOWN from the implied figures for headroom. fiveHourTokenBudget left unchanged - this reading could not calibrate it."
};
b.currentItem={id:20035,tier:"opus",phase:"gated",startedAt:"2026-09-02T20:35:00Z",baseBranch:"releases/1119",branch:"feature/20035-separate-goods-in-label-copy-configuration-to"};
b.lastItemStartedAt="2026-09-02T20:35:00Z";
b.savedQueryScopeChange={observedAt:"2026-09-02T20:32:00Z",totalMatched:54,previous:"BAW-scoped, 16 items (2026-09-02 12:35)",note:"Deliberate user steering - reported, not worked around."};
b.doneCheckNote="2026-09-02 20:33 sweep (30d): only 16116 and 16167 found, BOTH failed 400 again (same two as 2026-09-01). Persistent - likely the board rule requiring Custom.CodingVersion on the In Progress transition. lastDoneCheckAt still unset (exit 3). Needs a person.";
fs.writeFileSync(p,JSON.stringify(b,null,1));
console.log('written; runCodingVersion='+b.runCodingVersion+' runSchemaBranch='+b.runSchemaBranch);
