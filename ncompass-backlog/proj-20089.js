const fs=require('fs');const b=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
let it=Array.isArray(b.items)?b.items.find(x=>String(x.id)==='20089'):b.items['20089'];
console.log(JSON.stringify({runCodingVersion:b.runCodingVersion,runSchemaBranch:b.runSchemaBranch,runReleaseBranches:b.runReleaseBranches,currentItem:b.currentItem,item20089:it},null,1));
