const fs=require('fs');const p=process.argv[2];
let s=fs.readFileSync(p,'utf8');const before=s;
s=s.replace(/<<<<<<< [^\r\n]*\r?\n([\s\S]*?)=======\r?\n([\s\S]*?)>>>>>>> [^\r\n]*\r?\n/g,(m,a,b)=>a+b);
fs.writeFileSync(p,s);
console.log('resolved:',(before.match(/<<<<<<< /g)||[]).length,'remaining markers:',(s.match(/^(<<<<<<<|=======|>>>>>>>)/mg)||[]).length);
const inc=[...s.matchAll(/<Compile Include="([^"]+)"/g)].map(m=>m[1]);const dup=inc.filter((x,i)=>inc.indexOf(x)!==i);console.log('compile includes:',inc.length,'duplicates:',JSON.stringify(dup));
