// ============================================================
// Jaribio la WASIFU WANGU
//
// Baruth aliomba: "kila mmoja update taarifa zake kwenye
// akaunti yake."
//
// Hatari kubwa si fomu kutojaa — ni mtu kutumia fomu hii
// kujipandisha cheo. Ndiyo jaribio la kwanza.
//
//   1. afisa masoko anajaza taarifa zake
//   2. HAWEZI kujibadilishia cheo wala hali ya kazi
//   3. simu mbovu inazuia
//   4. NIDA ya mtu mwingine inakataliwa
//   5. aliyezimwa hawezi kuhifadhi
//   6. SQL haijaendeshwa -> inasema wazi, si "imeshindikana"
// ============================================================
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const MKT='u-mkt',ADM='u-adm';

const watu=()=>[
  {id:ADM,role:'admin',name:'Baruth',email:'ad@x.com',is_active:true,phone:'0628986770',
   nida:'19900101123450000112'},
  {id:MKT,role:'marketing',name:'DAMAS VENAS JANUARY',email:'m@x.com',is_active:true,
   phone:'0629072166',promo_code:null},
];

const db=(o={})=>({
  businesses:[{id:'b-1',name:'Duka',owner_id:'o1',token_active:true}],
  users:o.users||watu(),
  products:[],sales:[],orders:[],returns:[],stock_history:[],customers:[],expenses:[],
  credit_transactions:[],wakala_lines:[],wakala_tx:[],wakala_days:[],wakala_settings:[],
  support_tickets:[],ticket_messages:[],settings:[],
});

async function run(jina,seed,fn){
  const b=await chromium.launch();
  const p=await (await b.newContext()).newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,140)));
  p.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errs.push('console: '+m.text().slice(0,120))});
  await p.addInitScript(s=>{window.__seed=s},seed);
  let ok=true,uj='';
  try{
    await p.goto('http://localhost:4500/',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#ready',{timeout:15000});
    await p.waitForTimeout(700);
    const r=await fn(p);
    if(r&&r.bad){ok=false;uj=r.bad}
  }catch(e){ok=false;uj=e.message.slice(0,160)}
  if(errs.length){ok=false;uj=(uj?uj+' | ':'')+'JS: '+errs.slice(0,2).join(' ; ')}
  console.log((ok?'  OK   ':'  FAIL ')+jina+(uj?' -> '+uj:''));
  await b.close();return ok;
}

const RPC=['dl_wasifu_soma','dl_wasifu_wangu'];
const mbegu=(o={})=>({db:db(o),uid:o.uid||MKT,role:o.role||'marketing',render:'wasifu',
  rpcs:o.rpcs===undefined?RPC:o.rpcs});

const weka=(p,lab,v)=>p.evaluate(({lab,v})=>{
  const l=[...document.querySelectorAll('label')].find(x=>x.innerText.includes(lab));
  const i=l?l.parentElement.querySelector('input'):null;
  if(!i)return false;
  const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
  s.call(i,v);i.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
},{lab,v});

const hifadhi=p=>p.evaluate(()=>
  [...document.querySelectorAll('button')].find(x=>/Hifadhi taarifa/.test(x.innerText))?.click());

(async()=>{
  const m=[];

  m.push(await run('1. anajaza taarifa zake, zinahifadhiwa',mbegu(),async p=>{
    const t0=await p.evaluate(()=>document.body.innerText);
    if(!/Afisa Masoko/.test(t0))return{bad:'cheo chake hakionyeshwi'};
    if(!/hazijakamilika/.test(t0))return{bad:'onyo la taarifa pungufu halipo'};

    if(!await weka(p,'NIDA','19950320-11122-00002-33'))return{bad:'sehemu ya NIDA haipo'};
    if(!await weka(p,'Tarehe ya kuzaliwa','1995-03-20'))return{bad:'sehemu ya tarehe haipo'};
    if(!await weka(p,'Anwani','Urambo, Tabora'))return{bad:'sehemu ya anwani haipo'};
    await p.waitForTimeout(250);
    await hifadhi(p);await p.waitForTimeout(600);

    const r=await p.evaluate(()=>({
      maandishi:document.body.innerText,
      mtu:(window.__db?.users||[]).find(u=>u.id==='u-mkt')||{},
    }));
    if(!/zimehifadhiwa/.test(r.maandishi))return{bad:'haijasema imehifadhiwa'};
    if(r.mtu.nida!=='19950320111220000233')return{bad:'NIDA haikuhifadhiwa: '+r.mtu.nida};
    if(r.mtu.anwani!=='Urambo, Tabora')return{bad:'anwani haikuhifadhiwa'};
    return{};
  }));

  // ===== HILI NDILO MUHIMU =====
  m.push(await run('2. HAWEZI kujipandisha cheo kupitia fomu hii',mbegu(),async p=>{
    await weka(p,'Anwani','Urambo');
    await p.waitForTimeout(200);
    await hifadhi(p);await p.waitForTimeout(600);

    const r=await p.evaluate(()=>{
      const ombi=(window.__log||[]).filter(x=>x.rpc==='dl_wasifu_wangu');
      const mtu=(window.__db?.users||[]).find(u=>u.id==='u-mkt')||{};
      return {ombi,role:mtu.role,hai:mtu.is_active,promo:mtu.promo_code,email:mtu.email};
    });
    if(!r.ombi.length)return{bad:'function haikuitwa — kuhifadhi kulikwenda moja kwa moja kwenye jedwali'};
    const args=r.ombi[0].args||{};
    for(const k of ['p_role','role','is_active','p_is_active','promo_code'])
      if(args[k]!==undefined)return{bad:'kivinjari kinatuma '+k+' — function ingeweza kuikubali'};
    if(r.role!=='marketing')return{bad:'cheo kimebadilika: '+r.role};
    if(r.hai!==true)return{bad:'hali ya kazi imebadilika'};
    if(r.email!=='m@x.com')return{bad:'email imebadilika'};
    return{};
  }));

  m.push(await run('3. simu mbovu inazuia kuhifadhi',mbegu(),async p=>{
    await weka(p,'Namba ya simu *','06290');
    await p.waitForTimeout(250);
    await hifadhi(p);await p.waitForTimeout(500);
    const r=await p.evaluate(()=>({
      t:document.body.innerText,
      simu:(window.__db?.users||[]).find(u=>u.id==='u-mkt')?.phone,
    }));
    if(!/simu si sahihi/i.test(r.t))return{bad:'haijakataa simu mbovu'};
    if(r.simu!=='0629072166')return{bad:'simu imeharibiwa: '+r.simu};
    return{};
  }));

  m.push(await run('4. NIDA ya mtu mwingine inakataliwa',mbegu(),async p=>{
    await weka(p,'NIDA','19900101-12345-00001-12');   // ya Baruth
    await p.waitForTimeout(250);
    await hifadhi(p);await p.waitForTimeout(600);
    const t=await p.evaluate(()=>document.body.innerText);
    if(!/tayari imesajiliwa/.test(t))return{bad:'imekubali NIDA ya mtu mwingine'};
    return{};
  }));

  // Aliyezimwa haingii mfumoni kabisa — ukurasa haufikiki.
  // Kinga ya function (ona wasifu-wangu.sql, jaribio la 8 la SQL)
  // ni ya ziada kwa session ya zamani iliyobaki wazi.
  m.push(await (async()=>{
    const b=await chromium.launch();
    const p=await (await b.newContext()).newPage();
    await p.addInitScript(s=>{window.__seed=s},
      mbegu({users:watu().map(u=>u.id===MKT?{...u,is_active:false}:u)}));
    await p.goto('http://localhost:4500/',{waitUntil:'domcontentloaded'});
    const ameingia=await p.waitForSelector('#ready',{timeout:4000}).then(()=>true,()=>false);
    console.log((ameingia?'  FAIL ':'  OK   ')+'5. aliyezimwa haingii mfumoni kabisa'
      +(ameingia?' -> ameingia ingawa amezimwa':''));
    await b.close();
    return !ameingia;
  })());

  m.push(await run('6. SQL haijaendeshwa — inasema wazi',mbegu({rpcs:[]}),async p=>{
    await weka(p,'Anwani','Urambo');
    await p.waitForTimeout(200);
    await hifadhi(p);await p.waitForTimeout(600);
    const t=await p.evaluate(()=>document.body.innerText);
    if(!/wasifu-wangu\.sql/.test(t))
      return{bad:'haijaeleza SQL inayokosekana: '+t.slice(0,160).replace(/\n/g,' | ')};
    return{};
  }));

  const bad=m.filter(x=>!x).length;
  console.log(bad?`\n${bad}/${m.length} zimeshindwa`:`\nZote ${m.length} ni sawa`);
  process.exit(bad?1:0);
})();
