const fs = require('fs');
const d = JSON.parse(fs.readFileSync('C:/Users/RupertWoolger/.claude/ncompass-backlog/backlog.json', 'utf8'));
const list = (d.blockedCards || []).filter(function (c) { return c && c.id; });
console.log(JSON.stringify(list.map(function (c) {
  return { id: c.id, lastSeen: c.lastSeenChangedDate || null, reason: (c.reason || '').slice(0, 60) };
}), null, 1));
