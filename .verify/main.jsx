import React from 'react';
import {createRoot} from 'react-dom/client';
import {__db,__cfg,supabase as __sb} from './fakeSupabase';
import * as __offlineDB from '../src/utils/offlineDB';
window.__offlineDB=__offlineDB;

// Njia ya sync inatumia fetch moja kwa moja (si supabase-js).
// Tunaiga PostgREST hapa pia, vinginevyo sync haijaribiwi kamwe.
const _fetch = window.fetch.bind(window);
window.__api = { lookups: [], sms: [] };
window.fetch = async (url, opt = {}) => {
  const u = String(url);
  // Gateway za nje — zinaigwa hapa ili tujaribu bila mtandao
  if (u.includes('action=name_lookup')) {
    const phone = decodeURIComponent((u.match(/phone=([^&]+)/) || [])[1] || '');
    window.__api.lookups.push(phone);
    const fake = (window.__seed && window.__seed.lookup) || null;
    if (!fake) return new Response(JSON.stringify({ success: false, error: 'Haipatikani' }), { status: 200 });
    return new Response(JSON.stringify({ success: true, ...fake }), { status: 200 });
  }
  if (u.includes('/api/send-sms')) {
    try { window.__api.sms.push(JSON.parse(opt.body || '{}')); } catch (_) {}
    // smsJibu: inaruhusu jaribio kuiga Beem ikikataa
    const jibu = window.__seed && window.__seed.smsJibu;
    if (jibu) return new Response(JSON.stringify(jibu), { status: jibu.success ? 200 : 400 });
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }
  // ========================================================
  // /api/payments?action=deni_* — malipo ya madeni
  //
  // Server pekee ndiyo inayogeuza malipo kuwa 'paid'. Hapa
  // tunaiga hivyo: kivinjari kinatuma ombi, "server" inaandika.
  // ========================================================
  // action=deni_arifa — SMS ya deni jipya, inatumwa na server
  if (u.includes('action=deni_arifa')) {
    window.__api.deniArifa = window.__api.deniArifa || [];
    let body = {}; try { body = JSON.parse(opt.body || '{}') } catch (_) {}
    const h = (opt.headers || {}).Authorization || (opt.headers || {}).authorization || '';
    window.__api.deniArifa.push({ body, auth: h });
    if (!h) return new Response(JSON.stringify({ success:false,
      error:'Ingia upya kisha jaribu tena.' }), { status:401 });
    const jibu = window.__seed && window.__seed.deniArifaJibu;
    if (jibu) return new Response(JSON.stringify(jibu), { status: jibu.success ? 200 : 400 });

    const db = window.__db;
    const d = (db.staff_debts || []).find(x => x.id === body.debt_id);
    if (!d) return new Response(JSON.stringify({ success:false, error:'Deni halijapatikana.' }), { status:404 });
    if (d.sms_at) return new Response(JSON.stringify({ success:true, tayari:true,
      message:'SMS tayari imetumwa.' }), { status:200 });
    const mtu = (db.users || []).find(x => x.id === d.user_id);
    if (!mtu?.phone) return new Response(JSON.stringify({ success:true, hakuna_simu:true,
      message:'Hana namba ya simu — hajaarifiwa.' }), { status:200 });
    window.__api.sms = window.__api.sms || [];
    window.__api.sms.push({ phone:mtu.phone, kind:'deni_jipya' });
    d.sms_at = new Date().toISOString();
    return new Response(JSON.stringify({ success:true, message:'SMS imetumwa.' }), { status:200 });
  }

  if (u.includes('action=deni_lipa') || u.includes('action=deni_mkono')) {
    const mkono = u.includes('deni_mkono');
    window.__api.deni = window.__api.deni || [];
    let body = {}; try { body = JSON.parse(opt.body || '{}') } catch (_) {}
    const h = (opt.headers || {}).Authorization || (opt.headers || {}).authorization || '';
    window.__api.deni.push({ mkono, body, auth: h });
    if (!h) return new Response(JSON.stringify({ success:false,
      error:'Ingia upya kisha jaribu tena.' }), { status:401 });
    const jibu = (window.__seed && (mkono ? window.__seed.deniMkonoJibu : window.__seed.deniLipaJibu));
    if (jibu) return new Response(JSON.stringify(jibu), { status: jibu.success ? 200 : 400 });

    const db = window.__db, uid = window.__cfg.uid;
    const d = (db.staff_debts || []).find(x => x.id === body.debt_id);
    if (!d) return new Response(JSON.stringify({ success:false, error:'Deni halijapatikana.' }), { status:404 });
    const kulipwa = (db.staff_debt_payments || [])
      .filter(m => m.debt_id === d.id && m.status === 'paid')
      .reduce((j, m) => j + (Number(m.amount) || 0), 0);
    const salio = Math.max(0, (Number(d.amount) || 0) - kulipwa);
    if (!mkono && d.user_id !== uid)
      return new Response(JSON.stringify({ success:false, error:'Hili si deni lako.' }), { status:403 });
    if (salio <= 0)
      return new Response(JSON.stringify({ success:false, error:'Deni hili limeshalipwa.' }), { status:400 });
    const kiasi = Math.min(Math.round(Number(body.amount) || 0), Math.round(salio));
    if (kiasi < 1)
      return new Response(JSON.stringify({ success:false, error:'Kiasi si sahihi.' }), { status:400 });

    const ref = (mkono ? 'MKONO-' : 'DENI-') + Date.now().toString(36).toUpperCase();
    db.staff_debt_payments.push({ id:'p-'+Math.random().toString(36).slice(2,8),
      debt_id:d.id, user_id:d.user_id, amount:kiasi, phone:body.phone || null,
      njia: mkono ? 'mkono' : 'simu', provider_ref:ref,
      status: mkono ? 'paid' : 'pending',
      paid_at: mkono ? new Date().toISOString() : null,
      recorded_by: mkono ? uid : null,
      recorded_by_name: mkono ? ((db.users||[]).find(x=>x.id===uid)?.name || null) : null,
      created_at:new Date().toISOString() });
    return new Response(JSON.stringify({ success:true, reference:ref, amount:kiasi,
      message: mkono ? 'Malipo yameandikwa na SMS zimetumwa.'
                     : `Angalia simu yako — weka PIN kuthibitisha TZS ${kiasi.toLocaleString('en-US')}.` }),
      { status:200 });
  }

  // Hali ya malipo ya deni — kuiga webhook ikithibitisha
  if (u.includes('action=deni_status')) {
    const ref = decodeURIComponent((/reference=([^&]+)/.exec(u) || [])[1] || '');
    const db = window.__db;
    const lipo = (db.staff_debt_payments || []).find(m => m.provider_ref === ref);
    if (!lipo) return new Response(JSON.stringify({ success:false, error:'Malipo hayajapatikana.' }), { status:404 });
    // __seed.pushJibu: 'paid' | 'failed' | 'pending' — inaiga jibu la mtandao
    const jibu = (window.__seed && window.__seed.pushJibu) || 'paid';
    if (lipo.status === 'pending' && jibu !== 'pending') {
      lipo.status = jibu;
      if (jibu === 'paid') lipo.paid_at = new Date().toISOString();
    }
    const d = (db.staff_debts || []).find(x => x.id === lipo.debt_id) || {};
    const kulipwa = (db.staff_debt_payments || [])
      .filter(m => m.debt_id === lipo.debt_id && m.status === 'paid')
      .reduce((j, m) => j + (Number(m.amount) || 0), 0);
    const salio = Math.max(0, (Number(d.amount) || 0) - kulipwa);
    return new Response(JSON.stringify({ success:true, status:lipo.status,
      amount:lipo.amount, salio, hali: salio <= 0 ? 'paid' : 'partial' }), { status:200 });
  }

  // /api/admin/* — service_role. Tunaiga server ikikagua token.
  if (u.includes('/api/admin/change-email')) {
    window.__api.admin = window.__api.admin || [];
    let body = {}; try { body = JSON.parse(opt.body || '{}') } catch (_) {}
    const h = (opt.headers || {}).Authorization || (opt.headers || {}).authorization || '';
    window.__api.admin.push({ body, auth: h });
    // Bila token, server halisi inarudisha 401 — tuige hivyo
    if (!h) return new Response(JSON.stringify({ success: false,
      error: 'Hauruhusiwi kufanya kitendo hiki. Ingia kama msimamizi.' }), { status: 401 });
    const jibu = (window.__seed && window.__seed.adminJibu) || { success: true, message: 'Amefutwa kabisa.' };
    return new Response(JSON.stringify(jibu), { status: jibu.success ? 200 : 400 });
  }
  // Arifa ya tiketi kwa wafanyakazi — sasa inafanywa na server
  if (u.includes('action=tiketi_arifa')) {
    window.__api.tiketiArifa = window.__api.tiketiArifa || [];
    try { window.__api.tiketiArifa.push(JSON.parse(opt.body || '{}')); } catch (_) {}
    return new Response(JSON.stringify({ success: true, sent: 1 }), { status: 200 });
  }

  if (u.includes('/rest/v1/sales') && (opt.method || 'GET').toUpperCase() === 'POST') {
    let row = {}; try { row = JSON.parse(opt.body || '{}') } catch (_) {}
    const cols = __cfg.schema.sales || [];
    for (const k of Object.keys(row))
      if (!cols.includes(k))
        return new Response(JSON.stringify({ code:'PGRST204',
          message:`Could not find the '${k}' column of 'sales' in the schema cache` }),
          { status:400, headers:{'Content-Type':'application/json'} });
    if (row.offline_id != null && (__db.sales||[]).some(x =>
        x.business_id === row.business_id && x.offline_id === row.offline_id))
      return new Response(JSON.stringify({ code:'23505',
        message:'duplicate key value violates unique constraint' }), { status:409 });
    __db.sales.push({ id:'s-'+Math.random().toString(36).slice(2,9),
      created_at: row.created_at || new Date().toISOString(), ...row });
    return new Response(null, { status:201 });
  }
  return _fetch(url, opt);
};

window.__db=__db; window.__cfg=__cfg; window.__log=__cfg.log;
window.__sb=__sb;
// Weka data ya jaribio KABLA ya React kuanza
const seed=window.__seed;
if(seed){
  Object.entries(seed.db||{}).forEach(([t,rows])=>{__db[t]=rows});
  if(seed.schemaDrop)seed.schemaDrop.forEach(([t,c])=>{__cfg.schema[t]=__cfg.schema[t].filter(x=>x!==c)});
  if(seed.schemaAdd)seed.schemaAdd.forEach(([t,c])=>{if(!__cfg.schema[t].includes(c))__cfg.schema[t].push(c)});
  if(seed.rpcs)seed.rpcs.forEach(r=>__cfg.rpcs.add(r));
  if(seed.dropWakala)['wakala_lines','wakala_tx','wakala_days','wakala_settings'].forEach(t=>__cfg.missing.add(t));
  if(seed.dropMadeni)['staff_debts','staff_debt_payments'].forEach(t=>__cfg.missing.add(t));
  if(seed.dropTiketi)['support_tickets','ticket_messages','arifa_wapokeaji'].forEach(t=>__cfg.missing.add(t));
  __cfg.rls=!!seed.rls; __cfg.views=!!seed.views; __cfg.role=seed.role||'office'; __cfg.uid=seed.uid||null;
}
// Risiti haitegemei AppContext — inapokea data tu, kwa hiyo
// tunaiangalia peke yake (ndivyo mtu asiyeingia mfumoni anavyoiona).
if(seed?.render==='risiti'){
  Promise.all([import('../src/components/Risiti'),import('../src/utils/risiti')])
    .then(([R,U])=>{
      const r=U.risitiKutoka(seed.row||{},seed.biz||{});
      createRoot(document.getElementById('root')).render(
        <div id="ready" style={{padding:24,background:'linear-gradient(170deg,#F6F8F7,#EAF3ED)',minHeight:'100vh',fontFamily:"'Inter',system-ui,sans-serif"}}>
          <R.default r={r} hadhara={!!seed.hadhara}/>
        </div>);
    });
}else if(seed?.render==='tiketibar'){
  Promise.all([import('../src/context/AppContext'),import('../src/components/Tiketi')])
    .then(([{AppProvider,useApp},T])=>{
      function Probe(){
        const app=useApp(); window.__app=app;
        if(!app.user)return <div id="waiting">waiting</div>;
        return <div style={{padding:16,maxWidth:900,margin:'0 auto',background:'#F6F8F7',minHeight:'100vh',fontFamily:"'Inter',system-ui,sans-serif"}}>
          <div id="ready">ready</div><T.TiketiBar/>
        </div>;
      }
      createRoot(document.getElementById('root')).render(<AppProvider><Probe/></AppProvider>);
    });
}else if(seed?.render==='tiketi'||seed?.render==='mgawanyo'||seed?.render==='wafanyakazi'||seed?.render==='wakaladash'||seed?.render==='watejawote'||seed?.render==='tiketibar2'||seed?.render==='wasifu'||seed?.render==='madeni'||seed?.render==='denilangu'){
  // Kurasa za tiketi/wafanyakazi — zinahitaji AppContext halisi
  Promise.all([
    import('../src/context/AppContext'),
    seed.render==='tiketi'?import('../src/pages/shared/TiketiPage')
      :seed.render==='wafanyakazi'?import('../src/pages/admin/WafanyakaziPage')
      :seed.render==='wakaladash'?import('../src/pages/supervisor/AgentPages')
      :seed.render==='watejawote'?import('../src/pages/supervisor/WatejaWotePage')
      :seed.render==='tiketibar2'?import('../src/components/TiketiKaziBar')
      :seed.render==='wasifu'?import('../src/pages/shared/WasifuPage')
      :seed.render==='madeni'?import('../src/pages/shared/MadeniPage')
      :seed.render==='denilangu'?import('../src/pages/shared/MadeniYanguPage')
      :import('../src/pages/admin/MgawanyoArifa'),
  ]).then(([{AppProvider,useApp},P])=>{
    function Probe(){
      const app=useApp(); window.__app=app;
      if(!app.user)return <div id="waiting">waiting</div>;
      const C=seed.render==='wakaladash'?P.AgentDashboard:P.default;
      return <div style={{padding:16,maxWidth:980,margin:'0 auto',background:'#F6F8F7',minHeight:'100vh',fontFamily:"'Inter',system-ui,sans-serif"}}>
        <div id="ready">ready</div><C/>
      </div>;
    }
    createRoot(document.getElementById('root')).render(<AppProvider><Probe/></AppProvider>);
  });
}else
Promise.all([
  import('../src/context/AppContext'),
  seed?.render ? import('../src/pages/office/WakalaPages') : Promise.resolve(null),
  seed?.render==='comms' ? import('../src/pages/admin/CommsCenter') : Promise.resolve(null),
  seed?.render ? import('../src/hooks/useWakala') : Promise.resolve(null),
]).then(([{AppProvider,useApp},WP,CC,WH])=>{
  function Probe(){ const app=useApp(); window.__app=app; return <div id="ready">ready</div>; }

  // Kurasa halisi za uwakala — kwa jaribio la kugusa na picha
  function WakalaProbe(){
    const app=useApp(); window.__app=app;
    const wk=WH.default(); window.__wk=wk;
    if(seed.render==='comms'){const C=CC.default; return <div id="ready" style={{padding:16,background:'#F6F8F7',minHeight:'100vh',fontFamily:"'Inter',system-ui,sans-serif"}}><C/></div>;}
    const P={dash:WP.WakalaDash,rekodi:WP.WakalaRecordPage,funga:WP.WakalaClosePage,gharama:WP.WakalaGharamaPage,
             ripoti:WP.WakalaReportPage,laini:WP.WakalaLinesPage}[seed.render]||WP.WakalaDash;
    if(!app.user)return <div id="waiting">waiting</div>;
    return <div style={{padding:16,maxWidth:900,margin:'0 auto',background:'#F6F8F7',minHeight:'100vh',fontFamily:"'Inter',system-ui,sans-serif"}}>
      <div id="ready">ready</div><P/>
    </div>;
  }

  createRoot(document.getElementById('root')).render(
    <AppProvider>{seed?.render?<WakalaProbe/>:<Probe/>}</AppProvider>);
});
