const {chromium}=require('/opt/npm-tools/node_modules/playwright');
// Tunajaribu dist halisi (index.html iliyojengwa), si harness
const PORT=4700;
(async()=>{
const b=await chromium.launch();
const hali=[
  ['Desemba 2 (msimu)','2026-12-02T09:00:00+03:00',null,true],
  ['Januari 2 (siku ya mwisho)','2027-01-02T09:00:00+03:00',null,true],
  ['Januari 3 (nje ya msimu)','2027-01-03T09:00:00+03:00',null,false],
  ['Julai (nje ya msimu)','2026-07-15T09:00:00+03:00',null,false],
  ['Julai + washa daima','2026-07-15T09:00:00+03:00','on',true],
  ['Desemba + zima','2026-12-02T09:00:00+03:00','off',false],
  // Saa 1 usiku EAT ya Des 1 = bado Nov 30 Marekani
  ['Des 1 saa 1 usiku EAT','2026-12-01T01:00:00+03:00',null,true],
];
let bad=0;
for(const [jina,wakati,chaguo,tarajiwa] of hali){
  const c=await b.newContext({serviceWorkers:'block'});
  const p=await c.newPage();
  await p.addInitScript(({w,ch})=>{
    const T=new Date(w).getTime();
    const RD=Date;
    window.Date=class extends RD{
      constructor(...a){ return a.length?new RD(...a):new RD(T) }
      static now(){return T}
    };
    window.Date.UTC=RD.UTC; window.Date.parse=RD.parse;
    if(ch){try{localStorage.setItem('sikukuu_mapambo',ch)}catch(e){}}
  },{w:wakati,ch:chaguo});
  await p.goto(`http://localhost:${PORT}/`,{waitUntil:'domcontentloaded'});
  await p.waitForTimeout(500);
  const r=await p.evaluate(()=>({
    cls:document.body.classList.contains('sikukuu'),
    balbu:document.querySelectorAll('.kamba-taa .balbu').length,
    inaonekana:(()=>{const e=document.querySelector('.kamba-taa');
      return e?getComputedStyle(e).display!=='none':false})(),
  }));
  const ok=r.inaonekana===tarajiwa && r.balbu===9;
  if(!ok)bad++;
  console.log((ok?'  OK   ':'  FAIL ')+jina+` -> taa ${r.inaonekana?'zipo':'hazipo'} (inatakiwa ${tarajiwa?'zipo':'hazipo'}), balbu ${r.balbu}`);
  await c.close();
}
await b.close();
console.log(bad?`\n${bad} zimeshindwa`:'\nZote ni sawa');
process.exit(bad?1:0);
})();
