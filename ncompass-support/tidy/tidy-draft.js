// Backlog tidy-up: draft one chase email for each stale proposal that waits on the customer (read-only run).
// Adds check.waitingOn / check.what / check.draft to tidy/state/checked.json.
//   node tidy/tidy-draft.js
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const HERE = path.join(__dirname, '..'), ST = path.join(__dirname, 'state');
process.env.NCSUPPORT_STATE = process.env.NCSUPPORT_STATE || ST;
const core = require('../lib/core.js');
const api = require('../support-api.js');
const cfg = api.loadConfig();
const sc = cfg.queue.sort;
const exe = (() => { const base = path.join(process.env.USERPROFILE, '.vscode', 'extensions'); const d = fs.readdirSync(base).filter(x => x.startsWith('anthropic.claude-code-')).sort().pop(); return path.join(base, d, 'resources', 'native-binary', 'claude.exe'); })();
const file = path.join(ST, 'checked.json');
const checked = JSON.parse(fs.readFileSync(file, 'utf8'));
const brief = fs.readFileSync(path.join(__dirname, 'chase-brief.md'), 'utf8');

function run(c) {
  const round = `${c.code}:chase`;
  const mcpEnv = { NCSUPPORT_RUN: '1', NCSUPPORT_ROUND: round, NCSUPPORT_CONFIG: path.join(HERE, 'config.json'), NCSUPPORT_STATE: ST };
  const a = core.buildClaudeArgs({ here: HERE, repoPath: cfg.repoPath, node: process.execPath, mcpEnv, brief, model: sc.model, effort: sc.effort || 'low', maxTurns: 3 });
  return new Promise(resolve => {
    const child = spawn(exe, a, { cwd: HERE, env: { ...process.env, ...mcpEnv, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' }, windowsHide: true });
    let out = '', err = ''; child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
    const timer = setTimeout(() => { child.kill(); }, 5 * 60000);
    child.on('close', () => {
      clearTimeout(timer);
      let json = null; try { json = JSON.parse(out.trim().split(/\r?\n/).filter(Boolean).pop()); } catch (e) { /* none */ }
      const t = (json && json.result) || '';
      const grab = (k) => { const m = new RegExp('^[ \\t*]*' + k + ':[ \\t*]*(.*)$', 'im').exec(t); return m ? m[1].trim() : null; };
      const waitingOn = ((grab('WAITING-ON') || '').toLowerCase().split(/[\s|]/)[0]) || null;
      const dm = /^[ \t]*DRAFT-EMAIL:[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*END-DRAFT-EMAIL/m.exec(t);
      let draft = dm ? dm[1].trim() : '';
      if (draft && core.disclosureIn(draft)) draft = '';                       // never offer an email that leaks how it was written
      resolve({ waitingOn, what: grab('WHAT') || '', draft: waitingOn === 'customer' ? draft : '', tokens: core.runTokens(json), raw: t || ('[no result] ' + err.slice(-300)) });
    });
    child.stdin.end(`Chase check for service job code ${c.code} (job ${c.number}). Start with the get_job tool for job ${c.code}.`);
  });
}
(async () => {
  let total = 0;
  for (const c of Object.values(checked)) {
    if (!c.check || c.check.verdict !== 'stale' || c.check.waitingOn) continue;
    const r = await run(c);
    c.check.waitingOn = r.waitingOn; c.check.what = r.what; c.check.draft = r.draft; c.check.draftTokens = r.tokens; total += r.tokens;
    fs.writeFileSync(file, JSON.stringify(checked, null, 1));
    console.log(c.number, r.waitingOn, r.draft ? 'draft ' + r.draft.split(/\s+/).length + ' words' : '-', r.tokens, '|', r.what.slice(0, 70));
  }
  console.log('DONE', total);
})();
