const fs=require('fs');const p=process.argv[2];const b=JSON.parse(fs.readFileSync(p,'utf8'));
let it=Array.isArray(b.items)?b.items.find(x=>String(x.id)==='19741'):b.items['19741'];
if(it){it.fixRound=it.fixRound||{};it.fixRound.kb={bookId:1042,bookName:'Carriers',phase:'drafting',agents:['B:DPD family','C:DX/DHL/Arrow/SGK','D:Amazon/Hermes/APC/RM','E:non-integrated + carrier-types index']};}
b.currentItem=b.currentItem||{};b.currentItem.kbBookId=1042;b.currentItem.phase='fix-round-implementing + kb-drafting';
fs.writeFileSync(p,JSON.stringify(b,null,2));console.log('recorded book 1042');
