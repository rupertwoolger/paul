const fs = require('fs');
const path = require('path');
const root = 'C:/Work/nc-agent/.devops-link/notes';
const map = {
  'Custom.CodingNotes': 'coding-notes.md',
  'Custom.InternalReleaseNotesandLifecycle': 'internal-release-notes.md',
  'Custom.NotesforTesting': 'testing-notes.md',
};
for (const id of [21813, 21811, 21819, 21801, 21799, 21816, 21804]) {
  const dir = path.win32.join('C:\\Work\\nc-agent\\.devops-link\\notes', String(id));
  const writes = Object.entries(map).map(([field, file]) => ({
    id, field, mode: 'append', format: 'html',
    heading: '2026-10-11 - first delivery (batch 21813)',
    file: path.win32.join(dir, file),
  }));
  for (const w of writes) if (!fs.existsSync(w.file)) throw new Error('missing ' + w.file);
  fs.writeFileSync(`${root}/${id}/manifest.json`, JSON.stringify({ writes }, null, 2));
  console.log(id, writes.length, writes[0].file);
}
