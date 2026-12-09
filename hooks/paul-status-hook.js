// Paul status hook (9 Dec 2026). Appends one small event per hook call to
// ~/.claude/ncompass-backlog/paul-status/events-YYYYMMDD.jsonl; paul-status.js folds them into the
// DEV Status dashboard block. Runs in every session; prints nothing (output would cost tokens).
// Events: busy (turn starts: a prompt or a background wake), idle (turn ends), agent (launch, with
// description), astart/astop (subagent lifecycle), paul (this session runs the backlog watcher).
const fs = require('fs'), path = require('path');
let s = '';
process.stdin.on('data', d => s += d);
process.stdin.on('end', () => {
  try {
    const j = JSON.parse(s), ev = j.hook_event_name, sid = j.session_id, sub = j.agent_id;
    let rec = null;
    if (ev === 'UserPromptSubmit' && !sub) {
      const p = String(j.prompt || '');
      rec = { e: 'busy', src: p.startsWith('<task-notification') || p.includes('<task-notification>') ? 'wake' : 'prompt' };
    } else if (ev === 'Stop' && !sub) rec = { e: 'idle' };
    else if (ev === 'SubagentStart') rec = { e: 'astart', a: sub, t: j.agent_type };
    else if (ev === 'SubagentStop') rec = { e: 'astop', a: sub };
    else if (ev === 'PostToolUse' && j.tool_name === 'Agent') {
      let r = j.tool_response; if (typeof r === 'string') { try { r = JSON.parse(r); } catch { r = {}; } }
      const ti = j.tool_input || {};
      rec = { e: 'agent', a: (r && r.agentId) || null, d: String(ti.description || (r && r.description) || '').slice(0, 120), bg: !!(r && r.isAsync), m: (r && r.resolvedModel) || ti.model || null, by: sub || null };
    } else if (ev === 'PreToolUse' && !sub && j.tool_input && j.tool_input.run_in_background &&
      /node\s+\S*backlog-watch\.js/.test(String(j.tool_input.command || ''))) rec = { e: 'paul' }; // the loop re-arming its watcher
    if (!rec) return;
    rec.at = new Date().toISOString(); rec.s = sid;
    const dir = path.join(process.env.USERPROFILE || '', '.claude', 'ncompass-backlog', 'paul-status');
    fs.mkdirSync(dir, { recursive: true });
    const d = new Date(), day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    fs.appendFileSync(path.join(dir, `events-${day}.jsonl`), JSON.stringify(rec) + '\n');
  } catch (e) { /* never block a session */ }
});
