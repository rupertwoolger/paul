// Backlog tidy-up, step 2: the cheap model confirms each candidate from tidy-find.js. Read-only - the run's tools
// can only read the job. Writes tidy/state/checked.json; nothing is posted to any job.
//   node tidy/tidy-check.js [--max <n>]
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const HERE = path.join(__dirname, '..'), ST = path.join(__dirname, 'state');
process.env.NCSUPPORT_STATE = process.env.NCSUPPORT_STATE || ST;
const core = require('../lib/core.js');
const api = require('../support-api.js');
const cfg = api.loadConfig();
const sc = cfg.queue.sort;
const args = process.argv.slice(2), max = args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) : Infinity;
const exe = (() => { const c = cfg.claudeExe || ''; if (c && fs.existsSync(c)) return c; const base = path.join(process.env.USERPROFILE, '.vscode', 'extensions'); const d = fs.readdirSync(base).filter(x => x.startsWith('anthropic.claude-code-')).sort().pop(); return path.join(base, d, 'resources', 'native-binary', 'claude.exe'); })();
const cands = JSON.parse(fs.readFileSync(path.join(ST, 'candidates.json'), 'utf8')).candidates;
const outFile = path.join(ST, 'checked.json');
const done = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : {};
const brief = fs.readFileSync(path.join(__dirname, 'tidy-brief.md'), 'utf8');

function run(c) {
  const round = `${c.code}:tidy`;
  const mcpEnv = { NCSUPPORT_RUN: '1', NCSUPPORT_ROUND: round, NCSUPPORT_CONFIG: path.join(HERE, 'config.json'), NCSUPPORT_STATE: ST };
  const a = core.buildClaudeArgs({ here: HERE, repoPath: cfg.repoPath, node: process.execPath, mcpEnv, brief, model: sc.model, effort: sc.effort || 'low', maxTurns: 4 });
  const prompt = `Tidy check for service job code ${c.code} (job ${c.number}). Flagged because: ${c.reasons.map(r => r.why).join('; ')}.` +
    (c.others.length ? ` Other open job(s) named: ${c.others.join(', ')}.` : '') + ` Start with the get_job tool for job ${c.code}.`;
  return new Promise(resolve => {
    const t0 = Date.now();
    const child = spawn(exe, a, { cwd: HERE, env: { ...process.env, ...mcpEnv, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' }, windowsHide: true });
    let out = '', err = ''; child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
    const timer = setTimeout(() => { child.kill(); err += '[timed out]'; }, 5 * 60000);
    child.on('close', () => {
      clearTimeout(timer);
      let json = null; try { json = JSON.parse(out.trim().split(/\r?\n/).filter(Boolean).pop()); } catch (e) { /* none */ }
      const t = (json && json.result) || '';
      const grab = (k) => { const m = new RegExp('^[ \\t*]*' + k + ':[ \\t*]*(.*)$', 'im').exec(t); return m ? m[1].trim() : null; };
      const first = (v) => (v || '').toLowerCase().split(/[\s|]/)[0] || null;
      const keep = /(\d{5,})/.exec(grab('KEEP-JOB') || '');
      resolve({ verdict: first(grab('TIDY')), keepJob: keep ? keep[1] : null, action: first(grab('ACTION')), confidence: first(grab('CONFIDENCE')), why: grab('WHY') || '',
        tokens: core.runTokens(json), seconds: Math.round((Date.now() - t0) / 1000), raw: t || ('[no result] ' + err.slice(-300)) });
    });
    child.stdin.end(prompt);
  });
}
(async () => {
  let n = 0;
  for (const c of cands) {
    if (done[c.code]) continue;
    if (n++ >= max) break;
    const r = await run(c);
    done[c.code] = { ...c, check: r, checkedAt: new Date().toISOString() };
    fs.writeFileSync(outFile, JSON.stringify(done, null, 1));
    console.log(c.number, r.verdict, r.action, r.confidence, r.tokens, '|', (r.why || '').slice(0, 90));
  }
  console.log('DONE', Object.values(done).reduce((s, x) => s + ((x.check && x.check.tokens) || 0), 0));
})();
