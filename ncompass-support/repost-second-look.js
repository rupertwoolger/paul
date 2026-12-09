// Post a second look from its saved run output, without re-running it (4 Dec 2026: the run put CONFIDENCE/BUCKET above
// REPLY:, which the parser then missed, so a medium-confidence answer was recorded as "no confidence" and not posted).
//   node repost-second-look.js <jobCode> [--dry-run]
// Same rules as a live second look: medium or high confidence only, the guards must pass, the job must still be a
// queue job nobody has touched (postQueueReply re-checks the queue rules), posted as <code>:Q2.
const fs = require('fs'), path = require('path');
const api = require('./support-api'), core = require('./lib/core');
(async () => {
  const code = Number(process.argv[2]), dry = process.argv.includes('--dry-run');
  const cfg = api.loadConfig();
  const key = `${code}:Q2`, dir = path.join(api.STATE, 'run-output');
  if (api.readJson(path.join(api.STATE, 'replied.json'), {})[key]) { console.log('already posted'); return; }
  const f = fs.readdirSync(dir).filter(x => x.startsWith(code + '-') && x.includes('-esc-')).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))[0];
  if (!f) { console.log('no second-look output'); return; }
  const p = core.parseRunResult(fs.readFileSync(path.join(dir, f), 'utf8'));
  const x = core.parseQueueExtras(p.reply);
  const names = core.settingEnumNames(fs.readFileSync(path.join(cfg.repoPath, 'Libraries', 'NCompassLib', 'Enums', 'SettingEnums.vb'), 'utf8'));
  const problems = [p.outcome !== 'REPLIED' && 'outcome ' + p.outcome, !x.text && 'no reply text', !x.bucket && 'no bucket',
    !core.confidenceAtLeast(x.confidence, 'medium') && 'confidence ' + x.confidence,
    core.disclosureIn(x.text) && 'disclosure', x.draft && core.disclosureIn(x.draft) && 'draft disclosure',
    core.conversationIn(x.text) && 'asks Support something', core.settingCodeIn(x.text + '\n\n' + (x.draft || ''), names) && 'setting code'].filter(Boolean);
  console.log(JSON.stringify({ file: f, bucket: x.bucket, confidence: x.confidence, draft: !!x.draft, problems }));
  if (problems.length || dry) return;
  const upd = core.queueUpdate(cfg, x.bucket, x.confidence);
  const res = await api.postQueueReply(cfg, code, x.text, { statusCode: upd.statusCode, assignToCode: upd.assignToCode, ifAssignedTo: upd.ifAssignedTo, categoryCode: upd.categoryCode, priorityCode: upd.priorityCode, tagCodes: upd.tagCodes, secondLook: true, roundKey: key, draft: x.draft, bucket: x.bucket, confidence: x.confidence });
  console.log(JSON.stringify(res));
  if (res.ok) {
    const sl = api.readJson(path.join(api.STATE, 'second-looks.json'), {});
    if (sl[key]) { sl[key].posted = true; sl[key].postedLater = new Date().toISOString(); api.writeJson(path.join(api.STATE, 'second-looks.json'), sl); }
    api.appendLine(path.join(api.STATE, 'watch.log'), `${new Date().toISOString()} job ${code} (second look, posted from saved output): reply posted (entry ${res.savedRecordCode}; bucket ${x.bucket}, confidence ${x.confidence}${res.statusSetTo != null ? ', status set to ' + res.statusSetTo : ''}${res.reassignedTo != null ? ', reassigned to ' + res.reassignedTo : ''}${res.draftEntry ? ', draft email entry ' + res.draftEntry : ''})`);
  }
})().catch(e => { console.log('ERROR ' + e.message); process.exitCode = 1; });
