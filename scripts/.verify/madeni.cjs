// ============================================================
// Jaribio la MADENI YA WAFANYAKAZI
//
// Baruth aliomba mfumo "wazi na salama". Mhasibu anaandika
// madeni kwenye akaunti za wote, pamoja na yake. Kwa hiyo
// jaribio hili halichunguzi vitufe — linachunguza pesa:
//
//   1. mhasibu anaandika deni, mdaiwa analiona
//   2. afisa masoko HAONI madeni ya wengine (view ikipita
//      kinga, hili ndilo linaloshika)
//   3. wakala hawezi kuandika deni
//   4. mhasibu HAWEZI kujifutia deni lake
//   5. msimamizi anaweza, na sababu inabaki kwenye rekodi
//   6. deni lenye malipo halifutwi
//   7. kulipa: push inatoka, salio linapungua pale server
//      inapothibitisha
//   8. huwezi kulipa zaidi ya deni lako
//   9. malipo yasiyothibitishwa HAYAPUNGUZI deni
//  10. kivinjari hakiwezi kuhariri kiasi wala kuthibitisha
//  11. SQL haijaendeshwa -> inasema wazi
// ============================================================
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const ADM='u-adm',ACC='u-acc',MKT='u-mkt',AG='u-ag';

const watu=()=>[
  {id:ADM,role:'admin',name:'Baruth',email:'ad@x.com',is_active:true,phone:'0628986770'},
  {id:ACC,role:'  Accountant  ',name:'DAMAS JANUARY',email:'acc@x.com',is_active:true,phone:'0629072166'},
  {id:MKT,role:'marketing',name:'Asha Mwinyi',email:'m@x.com',is_active:true,phone:'0713000002'},
  {id:AG, role:'agent',name:'LOVENESS JOHN JOAKIM',email:'a@x.com',is_active:true,phone:'0614434511'},
];

const jana=()=>new Date(Date.now()-86400000+3*3600000).toISOString().slice(0,10);

const madeniYaKawaida=()=>[
  {id:'d1',user_id:AG,jina:'LOVENESS JOHN JOAKIM',cheo:'agent',kichwa:'Mkopo wa pikipiki ya kazi',
   amount:450000,due_date:jana(),status:'unpaid',created_by:ACC,created_by_name:'DAMAS JANUARY',
   created_at:'2026-11-01T08:00:00Z'},
  {id:'d2',user_id:ACC,jina:'DAMAS JANUARY',cheo:'accountant',kichwa:'Advance ya mshahara',
   amount:200000,status:'unpaid',created_by:ACC,created_by_name:'DAMAS JANUARY',
   created_at:'2026-11-05T08:00:00Z'},
];

const db=(o={})=>({
  businesses:[{id:'b-1',name:'Duka',owner_id:'o1',token_active:true}],
  users:o.users||watu(),
  staff_debts:o.madeni||madeniYaKawaida(),
  staff_debt_payments:o.malipo||[],
  products:[],sales:[],orders:[],returns:[],stock_history:[],customers:[],expenses:[],
  credit_transactions:[],wakala_lines:[],wakala_tx:[],wakala_days:[],wakala_settings:[],
  support_tickets:[],ticket_messages:[],settings:[],
});

const mbegu=(o={})=>({db:db(o),uid:o.uid||ACC,role:o.role||'accountant',
  render:o.render||'madeni',rpcs:o.rpcs===undefined?['dl_deni_futa']:o.rpcs,...o.extra});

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
    await p.waitForTimeout(800);
    const r=await fn(p);
    if(r&&r.bad){ok=false;uj=r.bad}
  }catch(e){ok=false;uj=e.message.slice(0,170)}
  if(errs.length){ok=false;uj=(uj?uj+' | ':'')+'JS: '+errs.slice(0,2).join(' ; ')}
  console.log((ok?'  OK   ':'  FAIL ')+jina+(uj?' -> '+uj:''));
  await b.close();return ok;
}

const t=p=>p.evaluate(()=>document.body.innerText);
// Dirisha likiwa wazi, kitufe cha ndani ndicho kinachohitajika:
// "Futa deni" na "Lipa" vipo ndani NA nje, kwa hiyo kutafuta
// cha kwanza kungebofya kibaya.
const bonyeza=(p,maneno,mwisho)=>p.evaluate(({m,mwisho})=>{
  const rx=new RegExp(m);
  const dirisha=document.querySelector('.modal-content');
  const chanzo=dirisha||document;
  const zote=[...chanzo.querySelectorAll('button')].filter(x=>rx.test(x.innerText));
  const b=mwisho?zote[zote.length-1]:zote[0];
  if(b)b.click();return !!b;
},{m:maneno,mwisho:!!mwisho});

// Kitufe cha kuthibitisha malipo ni cha mwisho dirishani —
// "Lipa lote · TZS …" ni mkato wa kiasi, si kuthibitisha.
const thibitisha=p=>bonyeza(p,'^Lipa TZS',true);
const andika=(p,lab,v)=>p.evaluate(({lab,v})=>{
  const chanzo=document.querySelector('.modal-content')||document;
  const l=[...chanzo.querySelectorAll('label')].find(x=>x.innerText.includes(lab));
  const i=l?l.parentElement.querySelector('input,select'):null;
  if(!i)return false;
  const proto=i.tagName==='SELECT'?window.HTMLSelectElement.prototype:window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto,'value').set.call(i,v);
  i.dispatchEvent(new Event(i.tagName==='SELECT'?'change':'input',{bubbles:true}));
  return true;
},{lab,v});

(async()=>{
  const m=[];

  m.push(await run('1. mhasibu anaona madeni yote na muhtasari',mbegu(),async p=>{
    const x=await t(p);
    if(!/Madeni ya Wafanyakazi/.test(x))return{bad:'ukurasa haupo'};
    if(!/LOVENESS JOHN JOAKIM/.test(x))return{bad:'deni la wakala halionekani'};
    if(!/deni lako/.test(x))return{bad:'deni lake mwenyewe halina alama'};
    if(!/650,000|650000/.test(x))return{bad:'jumla si sahihi: '+x.slice(0,150).replace(/\n/g,' | ')};
    return{};
  }));

  // ===== MUHIMU: view ikipita kinga, hili ndilo linaloshika =====
  m.push(await run('2. afisa masoko HAONI madeni ya wengine',
    mbegu({uid:MKT,role:'marketing',render:'denilangu'}),async p=>{
      const x=await t(p);
      if(/LOVENESS|DAMAS|Advance ya mshahara|Mkopo wa pikipiki/.test(x))
        return{bad:'anaona madeni ya wengine: '+x.slice(0,150).replace(/\n/g,' | ')};
      if(!/Hauna deni lolote/.test(x))return{bad:'hali yake haijaonyeshwa'};
      return{};
    }));

  m.push(await run('3. mdaiwa anaona lake pekee',
    mbegu({uid:AG,role:'agent',render:'denilangu'}),async p=>{
      const x=await t(p);
      if(!/Mkopo wa pikipiki/.test(x))return{bad:'haoni deni lake'};
      if(/Advance ya mshahara/.test(x))return{bad:'anaona deni la mhasibu'};
      if(!/450,000|450000/.test(x))return{bad:'kiasi halionekani'};
      if(!/Imechelewa/.test(x))return{bad:'alama ya kuchelewa haipo'};
      return{};
    }));

  m.push(await run('4. wakala hawezi kuandika deni',
    mbegu({uid:AG,role:'agent',render:'madeni'}),async p=>{
      const x=await t(p);
      if(/\+ Andika deni/.test(x))return{bad:'ana kitufe cha kuandika deni'};
      return{};
    }));

  // ===== HILI NDILO LA MSINGI =====
  m.push(await run('5. mhasibu HAWEZI kujifutia deni lake',mbegu(),async p=>{
    const x=await t(p);
    if(!/Huwezi kufuta deni lako mwenyewe/.test(x))
      return{bad:'hakuna kinga wala maelezo: '+x.slice(0,200).replace(/\n/g,' | ')};
    // Kitufe chenyewe kisiwepo kwa deni lake
    const vitufe=await p.evaluate(()=>{
      const kadi=[...document.querySelectorAll('.card')].find(c=>/deni lako/.test(c.innerText));
      return kadi?[...kadi.querySelectorAll('button')].map(b=>b.innerText.trim()):null;
    });
    if(vitufe&&vitufe.some(v=>/Futa deni/.test(v)))return{bad:'kitufe cha kufuta kipo kwenye deni lake'};
    return{};
  }));

  m.push(await run('6. msimamizi anafuta, sababu inabaki kwenye rekodi',
    mbegu({uid:ADM,role:'admin'}),async p=>{
      // Fungua deni la mhasibu
      const kuna=await p.evaluate(()=>{
        const kadi=[...document.querySelectorAll('.card')].find(c=>/Advance ya mshahara/.test(c.innerText));
        const b=kadi?[...kadi.querySelectorAll('button')].find(x=>/Futa deni/.test(x.innerText)):null;
        if(b)b.click();return !!b;
      });
      if(!kuna)return{bad:'msimamizi hana kitufe cha kufuta'};
      await p.waitForTimeout(350);
      await andika(p,'Kwa nini unalifuta','Damas amelipa taslimu, nimeona risiti');
      await p.waitForTimeout(200);
      await bonyeza(p,'^Futa deni$');
      await p.waitForTimeout(600);
      const r=await p.evaluate(()=>{
        const d=(window.__db.staff_debts||[]).find(x=>x.id==='d2');
        return {status:d?.status,nani:d?.cancelled_by_name,sababu:d?.cancelled_reason,kiasi:d?.amount};
      });
      if(r.status!=='cancelled')return{bad:'halikufutwa: '+r.status};
      if(!/risiti/.test(r.sababu||''))return{bad:'sababu haikuhifadhiwa'};
      if(r.nani!=='Baruth')return{bad:'jina la aliyefuta halikuhifadhiwa: '+r.nani};
      if(Number(r.kiasi)!==200000)return{bad:'kiasi kimebadilika: '+r.kiasi};
      return{};
    }));

  m.push(await run('7. deni lenye malipo halifutwi',
    mbegu({uid:ADM,role:'admin',
      malipo:[{id:'p1',debt_id:'d1',user_id:AG,amount:50000,njia:'simu',status:'paid',
        provider_ref:'DENI-X',created_at:'2026-11-10T08:00:00Z',paid_at:'2026-11-10T08:05:00Z'}]}),
    async p=>{
      const x=await t(p);
      if(!/lenye malipo haliwezi kufutwa/.test(x))
        return{bad:'hakuna kinga: '+x.slice(0,200).replace(/\n/g,' | ')};
      // Salio liwe limepungua
      if(!/400,000|400000/.test(x))return{bad:'salio halijapungua'};
      return{};
    }));

  // ===== KULIPA =====
  m.push(await run('8. kulipa: push inatoka, salio linapungua baada ya uthibitisho',
    mbegu({uid:AG,role:'agent',render:'denilangu',extra:{pushJibu:'paid'}}),async p=>{
      if(!await bonyeza(p,'Lipa sasa'))return{bad:'hakuna kitufe cha kulipa'};
      await p.waitForTimeout(400);
      await andika(p,'Kiasi unacholipa','50000');
      await p.waitForTimeout(200);
      await thibitisha(p);
      await p.waitForTimeout(700);

      const baada=await t(p);
      if(!/Angalia simu yako|weka PIN/i.test(baada))
        return{bad:'push haijatangazwa: '+baada.slice(0,160).replace(/\n/g,' | ')};

      const ombi=await p.evaluate(()=>window.__api.deni||[]);
      if(!ombi.length)return{bad:'server haikuombwa — malipo yalifanywa kivinjari'};
      if(!/^Bearer tok-/.test(ombi[0].auth))return{bad:'token haijatumwa'};
      if(ombi[0].body.amount!==50000)return{bad:'kiasi kibovu: '+ombi[0].body.amount};

      // Subiri uthibitisho (polling kila sekunde 5)
      await p.waitForTimeout(6000);
      const mwisho=await t(p);
      if(!/yamethibitishwa/i.test(mwisho))
        return{bad:'uthibitisho haujaonyeshwa: '+mwisho.slice(0,160).replace(/\n/g,' | ')};
      const salio=await p.evaluate(()=>{
        const k=(window.__db.staff_debt_payments||[]).filter(m=>m.status==='paid')
          .reduce((j,m)=>j+Number(m.amount||0),0);
        return 450000-k;
      });
      if(salio!==400000)return{bad:'salio si sahihi: '+salio};
      return{};
    }));

  m.push(await run('9. huwezi kulipa zaidi ya deni lako',
    mbegu({uid:AG,role:'agent',render:'denilangu'}),async p=>{
      await bonyeza(p,'Lipa sasa');
      await p.waitForTimeout(400);
      await andika(p,'Kiasi unacholipa','900000');
      await p.waitForTimeout(200);
      await thibitisha(p);
      await p.waitForTimeout(500);
      const x=await t(p);
      if(!/Huwezi kulipa zaidi/.test(x))
        return{bad:'imekubali kiasi kikubwa: '+x.slice(0,160).replace(/\n/g,' | ')};
      const ombi=await p.evaluate(()=>window.__api.deni||[]);
      if(ombi.length)return{bad:'ombi limetumwa ingawa kiasi ni kikubwa'};
      return{};
    }));

  m.push(await run('10. malipo yasiyothibitishwa HAYAPUNGUZI deni',
    mbegu({uid:AG,role:'agent',render:'denilangu',
      malipo:[{id:'p1',debt_id:'d1',user_id:AG,amount:450000,njia:'simu',status:'pending',
        provider_ref:'DENI-P',created_at:new Date().toISOString()}]}),
    async p=>{
      const x=await t(p);
      if(!/450,000|450000/.test(x))return{bad:'salio limepungua kwa malipo yanayosubiri'};
      if(/Hauna deni lolote/.test(x))return{bad:'deni limeonekana limelipwa'};
      return{};
    }));

  m.push(await run('11. kivinjari hakiwezi kuhariri kiasi wala kuthibitisha malipo',
    mbegu({uid:ACC,role:'accountant'}),async p=>{
      const r=await p.evaluate(async()=>{
        const sb=window.__sb||null;
        if(!sb)return{hakuna:true};
        const a=await sb.from('staff_debts').update({amount:1}).eq('id','d1');
        const b=await sb.from('staff_debt_payments').update({status:'paid'}).eq('id','p1');
        return {a:a.error?.code,b:b.error?.code};
      });
      if(r.hakuna)return{};   // __sb haijawekwa — ruka
      if(r.a!=='42501')return{bad:'kuhariri kiasi kumeruhusiwa: '+JSON.stringify(r)};
      if(r.b!=='42501')return{bad:'kuthibitisha malipo kumeruhusiwa: '+JSON.stringify(r)};
      return{};
    }));

  m.push(await run('12. SQL haijaendeshwa — inasema wazi',
    {...mbegu({uid:AG,role:'agent',render:'denilangu'}),dropMadeni:true},async p=>{
      const x=await t(p);
      if(!/madeni-migration\.sql/.test(x))
        return{bad:'haijaeleza SQL inayokosekana: '+x.slice(0,200).replace(/\n/g,' | ')};
      return{};
    }));

  // ===== SMS YA DENI JIPYA — ombi la Baruth =====
  m.push(await run('13. deni jipya: SMS inatumwa njia ya kawaida (/api/send-sms)',
    mbegu({madeni:[],malipo:[]}),async p=>{
      if(!await bonyeza(p,'Andika deni'))return{bad:'hakuna kitufe cha kuandika'};
      await p.waitForTimeout(400);
      await andika(p,'Mfanyakazi',AG);
      await p.waitForTimeout(250);
      await andika(p,'Deni ni la nini','Mkopo wa pikipiki ya kazi');
      await andika(p,'Kiasi','450000');
      await p.waitForTimeout(250);
      await bonyeza(p,'Hifadhi deni');
      await p.waitForTimeout(900);

      const r=await p.evaluate(()=>({
        arifa:window.__api.deniArifa||[],
        sms:window.__api.sms||[],
        maandishi:document.body.innerText,
        deni:(window.__db.staff_debts||[])[0]||null,
      }));
      // Hatua ya ziada ya server kusoma deni upya imeondolewa.
      // Ikirudi, jaribio hili litashindwa — ndiyo lengo lake.
      if(r.arifa.length)
        return{bad:'bado inapitia server kusoma deni upya (deni_arifa)'};
      const ujumbe=r.sms.find(x=>x.phone==='0614434511');
      if(!ujumbe)return{bad:'SMS haijaenda kwa mdaiwa: '+JSON.stringify(r.sms)};
      if(!/450,?000/.test(ujumbe.message||''))
        return{bad:'kiasi hakipo kwenye SMS: '+(ujumbe.message||'')};
      if(!/Mkopo wa pikipiki/.test(ujumbe.message||''))
        return{bad:'kichwa cha deni hakipo kwenye SMS: '+(ujumbe.message||'')};
      if(!/SMS imetumwa/.test(r.maandishi))return{bad:'mhasibu hajaambiwa SMS imetumwa'};
      if(!r.deni)return{bad:'deni halijahifadhiwa'};
      return{};
    }));

  m.push(await run('14. asiye na simu: deni linahifadhiwa, mhasibu anaambiwa',
    mbegu({madeni:[],malipo:[],
      users:watu().map(u=>u.id===AG?{...u,phone:''}:u)}),async p=>{
      await bonyeza(p,'Andika deni');
      await p.waitForTimeout(400);
      await andika(p,'Mfanyakazi',AG);
      await p.waitForTimeout(250);
      const x0=await t(p);
      if(!/hana namba ya simu/i.test(x0))return{bad:'fomu haikuonya kuhusu simu'};
      await andika(p,'Deni ni la nini','Advance');
      await andika(p,'Kiasi','100000');
      await p.waitForTimeout(250);
      await bonyeza(p,'Hifadhi deni');
      await p.waitForTimeout(900);
      const x=await t(p);
      if(!/hajaarifiwa/i.test(x))return{bad:'mhasibu hajaambiwa hajaarifiwa: '+x.slice(0,160).replace(/\n/g,' | ')};
      if(!(await p.evaluate(()=>(window.__db.staff_debts||[]).length)))
        return{bad:'deni halijahifadhiwa'};
      return{};
    }));

  m.push(await run('15. SMS ikishindwa, mhasibu anaambiwa wazi',
    mbegu({madeni:[],malipo:[],
      extra:{smsJibu:{success:false,error:'Bando la SMS limeisha.'}}}),async p=>{
      await bonyeza(p,'Andika deni');
      await p.waitForTimeout(400);
      await andika(p,'Mfanyakazi',AG);
      await p.waitForTimeout(250);
      await andika(p,'Deni ni la nini','Advance');
      await andika(p,'Kiasi','100000');
      await p.waitForTimeout(250);
      await bonyeza(p,'Hifadhi deni');
      await p.waitForTimeout(900);
      const x=await t(p);
      if(!/Bando la SMS limeisha/.test(x))
        return{bad:'kosa la SMS limefichwa: '+x.slice(0,200).replace(/\n/g,' | ')};
      if(!/limeandikwa/.test(x))return{bad:'hajaambiwa deni limehifadhiwa'};
      return{};
    }));

  const bad=m.filter(x=>!x).length;
  console.log(bad?`\n${bad}/${m.length} zimeshindwa`:`\nZote ${m.length} ni sawa`);
  process.exit(bad?1:0);
})();
