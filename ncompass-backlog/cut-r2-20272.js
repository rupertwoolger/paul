const fs=require('fs');const n=process.argv[2];const out=process.argv[3];
function cut(file,marker){const s=fs.readFileSync(n+'/'+file,'utf8');const i=s.indexOf(marker);if(i<0)throw new Error('marker not found in '+file);return s.slice(i);}
const cn=cut('coding-notes.html','<p><b>2 September 2026 &mdash; fix round');
const tn=cut('testing-notes.html','<p><b>2 September 2026 &mdash; re-test');
const irn=cut('internal-release-notes.html','<p>Following a change of requirement');
fs.writeFileSync(out+'/coding-notes-r2.html',cn);fs.writeFileSync(out+'/testing-notes-r2.html',tn);fs.writeFileSync(out+'/internal-release-notes-r2.html',irn);
console.log('r2 sections:',cn.length,tn.length,irn.length);
const h='2026-09-02 - Fix round (spec update): green envelope on calls whose text has sent';
fs.writeFileSync(out+'/apply-20272-r2.json',JSON.stringify({writes:[
{id:20272,field:'Custom.CodingNotes',mode:'append',format:'html',heading:h,file:out+'/coding-notes-r2.html'},
{id:20272,field:'Custom.InternalReleaseNotesandLifecycle',mode:'append',format:'html',heading:h,file:out+'/internal-release-notes-r2.html'},
{id:20272,field:'Custom.NotesforTesting',mode:'append',format:'html',heading:h,file:out+'/testing-notes-r2.html'},
{id:20272,field:'Custom.DraftReleaseNotes',mode:'overwrite',file:n+'/draft-release-notes.html'}]},null,1));
