// Write a valid three-write notes manifest: node mk-manifest.js <worktree> <id> "<heading>"
// Subagents hand-write manifest.json and repeatedly leave unescaped Windows backslashes in the paths.
const fs = require('fs');
const path = require('path');
const [worktree, id, heading] = process.argv.slice(2);
if (!worktree || !id || !heading) throw new Error('usage: mk-manifest.js <worktree> <id> "<heading>"');
const dir = path.win32.join(worktree.replace(/\//g, '\\'), '.devops-link', 'notes', String(id));
const map = {
  'Custom.CodingNotes': 'coding-notes.md',
  'Custom.InternalReleaseNotesandLifecycle': 'internal-release-notes.md',
  'Custom.NotesforTesting': 'testing-notes.md',
};
const writes = Object.entries(map).map(([field, file]) => ({
  id: Number(id), field, mode: 'append', format: 'markdown', heading, file: path.win32.join(dir, file),
}));
for (const w of writes) if (!fs.existsSync(w.file)) throw new Error('missing ' + w.file);
fs.writeFileSync(path.win32.join(dir, 'manifest.json'), JSON.stringify({ writes }, null, 2));
console.log('manifest ok', id, writes.length);
