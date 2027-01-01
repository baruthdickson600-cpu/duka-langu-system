import React,{useState,useEffect,useMemo} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {supabase} from '../../config/supabase';
import {Input,Area,Btn,Badge,Empty,IC} from '../../components/UI';
import {API_BASE} from '../../config/api';
import MgawanyoArifa from './MgawanyoArifa';

// ============================================================
// SMS CENTER V2 — Kituo cha Mawasiliano cha Kibiashara
// Beem Africa. API/Secret zimefichwa (server-side).
// ============================================================

const SMS_COST=25; // TZS kwa SMS (makadirio)

// Arifa za uwakala zinazoweza kuzimwa na admin kwa mfumo mzima
const ARIFA_UWAKALA=[
  ['wakala_tofauti',  '🚨 Tofauti',             'Siku ikifungwa na pesa isilingane'],
  ['wakala_float',    '🔋 Float inayoisha',     'Laini ikishuka chini ya kiwango'],
  ['wakala_mkubwa',   '💰 Muamala mkubwa',      'Unaozidi kiwango alichoweka'],
  ['wakala_hitimisho','📊 Hitimisho la siku',   'Siku ikifungwa'],
  ['wakala_asubuhi',  '🌅 Uchambuzi wa asubuhi','Kila siku saa 1 asubuhi'],
  ['wakala_ukaguzi',  '🔍 Ukaguzi wa ghafla',   'Mmiliki anapoomba wakala ahesabu'],
];

const DEFAULT_TEMPLATES=[
  // ===== MALIPO NA USAJILI (backup ya automatic) =====
  {id:'pay_received',cat:'Malipo',name:'Malipo Yamepokelewa',body:'Habari {{jina}},\n\nMalipo yako ya TZS {{kiasi}} yamepokelewa kikamilifu.\n\nSiku {{siku}} zimeongezwa kwenye akaunti yako.\nMfumo wako utaendelea hadi {{tarehe}}.\n\nAsante kwa kuendelea kutumia DukaLangu.\n\nDukaLangu Smart POS'},
  {id:'system_open',cat:'Malipo',name:'Mfumo Umefunguliwa',body:'Habari {{jina}},\n\nMfumo wako umefunguliwa kikamilifu!\n\nSiku {{siku}} zimeongezwa.\nUnaweza kuendelea kutumia huduma zote.\n\nAsante kwa kutuamini.\n\nDukaLangu Smart POS'},
  {id:'gift_days',cat:'Malipo',name:'Zawadi ya Siku',body:'Habari {{jina}},\n\nUmepewa ZAWADI ya siku {{siku}} kutoka DukaLangu!\n\nHii ni bure kabisa - hakuna malipo yanayohitajika.\nMfumo wako utaendelea hadi {{tarehe}}.\n\nAsante kwa kuwa mteja wetu mwaminifu.\n\nDukaLangu Smart POS'},
  {id:'compensation',cat:'Malipo',name:'Fidia ya Usumbufu',body:'Habari {{jina}},\n\nTunaomba radhi kwa usumbufu uliopata.\n\nTumekuongezea siku {{siku}} bure kama fidia.\nMfumo wako utaendelea hadi {{tarehe}}.\n\nTunathamini uvumilivu wako.\n\nDukaLangu Smart POS'},
  {id:'pay_pending',cat:'Malipo',name:'Malipo Yanasubiri',body:'Habari {{jina}},\n\nTumepokea ombi lako la malipo.\n\nMhasibu wetu analithibitisha sasa. Mfumo utafunguka ndani ya muda mfupi.\n\nAsante kwa subira.\n\nDukaLangu Smart POS'},
  {id:'pay_failed',cat:'Malipo',name:'Malipo Hayakukamilika',body:'Habari {{jina}},\n\nMalipo yako hayakukamilika.\n\nTafadhali hakikisha umelipa kiasi sahihi kwenda:\nFungua DukaLangu, bonyeza LIPA SASA, weka namba ya simu na uthibitishe kwa PIN.(DUKALANGU)\n\nKwa msaada: 0617288752\n\nDukaLangu Smart POS'},
  {id:'pay_instructions',cat:'Malipo',name:'Maelekezo ya Malipo',body:'Habari {{jina}},\n\nLipa kwa urahisi:\n\nFungua DukaLangu, bonyeza LIPA SASA, weka namba ya simu na uthibitishe kwa PIN.\n\nBASIC: TZS 15,000/mwezi\nPREMIUM: TZS 25,000/mwezi\n\nBaada ya kulipa, bonyeza "Nimelipa" mfumoni.\n\nDukaLangu Smart POS'},

  // ===== UKUMBUSHO WA USAJILI =====
  {id:'expire_7',cat:'Ukumbusho',name:'Usajili Unaisha (Siku 7)',body:'Habari {{jina}},\n\nUsajili wako wa DukaLangu unaisha baada ya siku 7.\n\nTafadhali fanya malipo mapema ili huduma zisikatike.\n\nLipa: Fungua DukaLangu, bonyeza LIPA SASA, weka namba ya simu na uthibitishe kwa PIN.(DUKALANGU)\n\nAsante.'},
  {id:'expire_3',cat:'Ukumbusho',name:'Usajili Unaisha (Siku 3)',body:'Habari {{jina}},\n\nKUMBUKO: Usajili wako unaisha baada ya siku 3 tu!\n\nLipa sasa ili mfumo usifungwe:\nFungua DukaLangu, bonyeza LIPA SASA, weka namba ya simu na uthibitishe kwa PIN.(DUKALANGU)\n\nDukaLangu Smart POS'},
  {id:'expire_1',cat:'Ukumbusho',name:'Usajili Unaisha KESHO',body:'Habari {{jina}},\n\nONYO: Usajili wako unaisha KESHO!\n\nLipa leo ili biashara yako isisimame:\nFungua DukaLangu, bonyeza LIPA SASA, weka namba ya simu na uthibitishe kwa PIN.(DUKALANGU)\n\nKwa msaada: 0617288752\n\nDukaLangu Smart POS'},
  {id:'expired',cat:'Ukumbusho',name:'Usajili Umeisha',body:'Habari {{jina}},\n\nUsajili wako wa DukaLangu umeisha.\n\nTafadhali fanya malipo ili mfumo ufunguliwe:\nFungua DukaLangu, bonyeza LIPA SASA, weka namba ya simu na uthibitishe kwa PIN.(DUKALANGU)\n\nData zako zote ziko salama.\n\nDukaLangu Smart POS'},

  // ===== KARIBU NA MAFUNZO =====
  {id:'welcome',cat:'Karibu',name:'Karibu Mteja Mpya',body:'Karibu DukaLangu Smart POS!\n\nHabari {{jina}},\n\nTunakukaribisha rasmi kwenye familia ya DukaLangu.\n\nSimamia mauzo, bidhaa, madeni na matumizi popote ulipo.\n\nIngia: dukalangu.com\nMsaada: 0617288752\n\nDukaLangu Smart POS'},
  {id:'training',cat:'Karibu',name:'Mafunzo ya Bure',body:'Habari {{jina}},\n\nUnahitaji msaada kuanza?\n\nTuna video za mafunzo bure mfumoni. Pia unaweza kutupigia simu tukusaidie hatua kwa hatua.\n\nSimu: 0617288752\n\nDukaLangu Smart POS'},
  {id:'tips',cat:'Karibu',name:'Vidokezo vya Kutumia',body:'Habari {{jina}},\n\nVidokezo vya leo:\n\n- Weka stock alert ili ujue bidhaa zinazoisha\n- Angalia ripoti kila jioni kuona faida\n- Rekodi madeni yote ili usisahau\n\nDukaLangu Smart POS'},

  // ===== BIASHARA (kwa wateja wa duka) =====
  {id:'debt_reminder',cat:'Biashara',name:'Ukumbusho wa Deni',body:'Habari {{jina}},\n\nHuu ni ukumbusho wa deni lako la TZS {{kiasi}}.\n\nTafadhali lipa kwa wakati.\n\nAsante kwa biashara nzuri.'},
  {id:'debt_overdue',cat:'Biashara',name:'Deni Limechelewa',body:'Habari {{jina}},\n\nDeni lako la TZS {{kiasi}} limechelewa.\n\nTafadhali lipa haraka iwezekanavyo ili tuendelee kufanya biashara.\n\nAsante.'},
  {id:'debt_paid',cat:'Biashara',name:'Deni Limelipwa',body:'Habari {{jina}},\n\nAsante! Deni lako limelipwa kikamilifu.\n\nTunathamini uaminifu wako.\n\nKaribu tena.'},
  {id:'new_stock',cat:'Biashara',name:'Bidhaa Mpya Zimefika',body:'Habari {{jina}},\n\nBidhaa mpya zimefika dukani!\n\nKaribu uone na uchague unachohitaji.\n\nAsante.'},
  {id:'promo',cat:'Biashara',name:'Ofa Maalum',body:'Habari {{jina}},\n\nOFA MAALUM kwako!\n\nTuna bei nzuri kwa wateja wetu waaminifu. Tembelea duka letu leo.\n\nAsante.'},
  {id:'thanks',cat:'Biashara',name:'Asante kwa Biashara',body:'Habari {{jina}},\n\nAsante kwa kununua kwetu!\n\nTunathamini biashara yako. Karibu tena.\n\nDukaLangu'},

  // ===== SIKUKUU =====
  {id:'holiday',cat:'Sikukuu',name:'Salamu za Sikukuu',body:'Habari {{jina}},\n\nTunakutakia sikukuu njema!\n\nAsante kwa kuwa mteja wetu mwaminifu mwaka huu.\n\nDukaLangu Smart POS'},
  {id:'newyear',cat:'Sikukuu',name:'Mwaka Mpya',body:'Habari {{jina}},\n\nHeri ya Mwaka Mpya!\n\nTunakutakia biashara yenye mafanikio makubwa mwaka huu.\n\nDukaLangu Smart POS'},

  // ===== MFUMO =====
  {id:'maintenance',cat:'Mfumo',name:'Matengenezo ya Mfumo',body:'Habari {{jina}},\n\nTaarifa: Mfumo utafanyiwa matengenezo {{tarehe}}.\n\nHuduma zinaweza kusimama kwa muda mfupi. Data zako ziko salama.\n\nTunaomba radhi kwa usumbufu.\n\nDukaLangu Smart POS'},
  {id:'new_feature',cat:'Mfumo',name:'Kipengele Kipya',body:'Habari {{jina}},\n\nHabari njema! Tumeongeza kipengele kipya kwenye mfumo.\n\nIngia dukalangu.com uone.\n\nDukaLangu Smart POS'},
  {id:'custom',cat:'Mfumo',name:'Ujumbe Binafsi',body:'Habari {{jina}},\n\n[Andika ujumbe wako hapa]\n\nAsante.\n\nDukaLangu Smart POS'},
];

// Vikundi vya wateja
// Vikundi vya wafanyakazi wa DukaLangu
const STAFF_GROUPS=[
  {id:'all',label:'Wote',icon:'👥'},
  {id:'accountant',label:'Wahasibu',icon:'💼'},
  {id:'agent',label:'Mawakala',icon:'🤝'},
  {id:'marketing',label:'Masoko',icon:'📣'},
];

const GROUPS=[
  {id:'all',label:'Wote',icon:'👥'},
  {id:'active',label:'Wanaolipa',icon:'✅'},
  {id:'expired',label:'Waliomaliza',icon:'⏰'},
  {id:'new',label:'Wapya (siku 30)',icon:'🆕'},
  {id:'trial',label:'Majaribio',icon:'🎁'},
];

export default function CommsCenterPage(){
  const{t}=useLugha();
  const{businesses,broadcastNotif,updateSetting,settings}=useApp();
  const[tab,setTab]=useState('dashboard');
  const[wkCfg,setWkCfg]=useState({});    // mipangilio ya kila duka
  const[wkSms,setWkSms]=useState([]);    // kutoka sms_log, SI sms_logs
  const[wkLoading,setWkLoading]=useState(false);
  const[channel,setChannel]=useState('sms'); // sms | email | notif
  const[subject,setSubject]=useState('');
  const[notifType,setNotifType]=useState('info');
  const[emailSaved,setEmailSaved]=useState(false);
  const[staff,setStaff]=useState([]);
  const[audience,setAudience]=useState('customers'); // customers | staff
  const[message,setMessage]=useState('');
  const[phone,setPhone]=useState('');
  const[sending,setSending]=useState(false);
  const[result,setResult]=useState(null);
  const[history,setHistory]=useState([]);
  const[loading,setLoading]=useState(true);
  const[group,setGroup]=useState('all');
  const[custSearch,setCustSearch]=useState('');
  const[selectedCust,setSelectedCust]=useState([]);
  const[progress,setProgress]=useState({sent:0,failed:0,total:0});
  const[templates,setTemplates]=useState(DEFAULT_TEMPLATES);
  const[tplModal,setTplModal]=useState(null);
  const[tplForm,setTplForm]=useState({name:'',body:''});
  const[tplSearch,setTplSearch]=useState('');
  const[tplCat,setTplCat]=useState('all');
  const[histSearch,setHistSearch]=useState('');
  const[histFilter,setHistFilter]=useState('all');
  const[histDate,setHistDate]=useState('');
  const[page,setPage]=useState(1);
  const[showPreview,setShowPreview]=useState(false);
  const[balance,setBalance]=useState(null);
  const[balLoading,setBalLoading]=useState(false);
  const[balError,setBalError]=useState(null);
  // Settings (zinahifadhiwa kwenye settings table)
  const[cfg,setCfg]=useState({sms_signature:'',sms_footer:'',auto_sms_enabled:'true',auto_reminder_7:'true',auto_reminder_3:'true',auto_reminder_1:'true',auto_expired:'true',auto_welcome:'true',auto_payment:'true',wakala_sms_enabled:'true',email_reports_enabled:'true',staff_reports_enabled:'true'});
  const[savingCfg,setSavingCfg]=useState(false);
  const PER_PAGE=15;

  const withPhone=(businesses||[]).filter(b=>b.phone&&b.phone.trim());

  // ===== Customer Groups =====
  const getGroupCustomers=(g)=>{
    const now=Date.now();
    if(g==='active')return withPhone.filter(b=>b.token_active&&new Date(b.token_expiry||0)>now);
    if(g==='expired')return withPhone.filter(b=>{const end=b.token_active?b.token_expiry:b.trial_end;return end&&new Date(end)<now;});
    if(g==='new')return withPhone.filter(b=>b.created_at&&(now-new Date(b.created_at))<30*86400000);
    if(g==='trial')return withPhone.filter(b=>!b.token_active);
    return withPhone;
  };
  const groupCustomers=getGroupCustomers(group);

  // Wafanyakazi kwa kikundi
  const getGroupStaff=(g)=>{
    if(g==='accountant')return staff.filter(s=>s.role==='accountant');
    if(g==='agent')return staff.filter(s=>s.role==='agent'||s.role==='supervisor');
    if(g==='marketing')return staff.filter(s=>s.role==='marketing');
    return staff;
  };
  const groupStaff=getGroupStaff(group);

  // Chagua chanzo: wateja au wafanyakazi
  const sourceList=audience==='staff'?groupStaff:groupCustomers;
  const searchedCustomers=sourceList.filter(c=>!custSearch||(c.name||'').toLowerCase().includes(custSearch.toLowerCase())||(c.phone||'').includes(custSearch));
  const allSource=audience==='staff'?staff:withPhone;
  const targets=selectedCust.length?allSource.filter(c=>selectedCust.includes(c.id)):sourceList.filter(c=>c.phone&&c.phone.trim());

  // ===== Load =====
  const loadHistory=async()=>{
    setLoading(true);
    try{const{data}=await supabase.from('sms_logs').select('*').order('created_at',{ascending:false}).limit(1000);setHistory(data||[]);}catch(e){}
    try{const{data:tpls}=await supabase.from('sms_templates').select('*').order('created_at',{ascending:false});if(tpls&&tpls.length)setTemplates([...tpls,...DEFAULT_TEMPLATES.filter(d=>!tpls.find(t=>t.name===d.name))]);}catch(e){}
    setLoading(false);
  };

  // Pakia wafanyakazi wa DukaLangu (accountant, agent, supervisor, marketing)
  const loadStaff=async()=>{
    try{
      const{data}=await supabase.from('users').select('id,name,email,phone,role')
        .in('role',['accountant','agent','supervisor','marketing','admin']);
      setStaff(data||[]);
    }catch(e){console.warn('[staff]',e?.message);}
  };

  // Pata salio la SMS kutoka Beem
  const loadBalance=async()=>{
    setBalLoading(true);setBalError(null);
    try{
      const r=await fetch(API_BASE+'/api/sms-balance');
      const d=await r.json();
      if(d.success&&d.balance!==null)setBalance(d.balance);
      else setBalError(d.error||'Imeshindwa kupata salio');
    }catch(e){setBalError(t('Tatizo la mtandao'));}
    setBalLoading(false);
  };

  // Soma settings kutoka database
  const loadSettings=async()=>{
    try{
      const{data}=await supabase.from('settings').select('key,value');
      if(data){
        const s={};data.forEach(r=>{if(r.key?.startsWith('sms_')||r.key?.startsWith('auto_')||r.key?.startsWith('wakala_')||r.key?.startsWith('email_reports')||r.key?.startsWith('staff_reports'))s[r.key]=r.value;});
        setCfg(p=>({...p,...s}));
      }
    }catch(e){}
  };

  // Hifadhi settings
  const saveSettings=async()=>{
    setSavingCfg(true);
    try{
      for(const[k,v]of Object.entries(cfg)){
        await supabase.from('settings').upsert({key:k,value:String(v)},{onConflict:'key'});
      }
      setResult({ok:true,text:'✅ Mipangilio imehifadhiwa!'});
    }catch(e){setResult({ok:false,text:'❌ Imeshindwa kuhifadhi: '+e.message});}
    setSavingCfg(false);
  };

  // ===== ARIFA ZA UWAKALA =====
  const loadWakala=async()=>{
    setWkLoading(true);
    try{
      const{data}=await supabase.from('wakala_settings')
        .select('business_id,alert_phone,arifa_tofauti,arifa_float,arifa_mkubwa,arifa_hitimisho,arifa_asubuhi');
      const m={};(data||[]).forEach(r=>{m[r.business_id]=r;});
      setWkCfg(m);
    }catch(e){/* SQL ya uwakala haijaendeshwa */}
    // ⚠️ Arifa za uwakala zinaandikwa na api/send-sms.js kwenye `sms_log`
    //    (umoja). Tabo ya Historia inasoma `sms_logs` (wingi) — jedwali
    //    tofauti kabisa. Tukisoma pale, kila namba hapa ingekuwa sifuri.
    try{
      const mwanzo=new Date(); mwanzo.setDate(1); mwanzo.setHours(0,0,0,0);
      const{data}=await supabase.from('sms_log').select('business_id,kind,status,created_at')
        .like('kind','wakala_%').gte('created_at',mwanzo.toISOString()).limit(5000);
      setWkSms(data||[]);
    }catch(e){setWkSms([]);}
    setWkLoading(false);
  };

  useEffect(()=>{loadHistory();loadBalance();loadSettings();loadStaff();loadWakala();},[]);

  // ===== Dashboard stats =====
  const stats=useMemo(()=>{
    const today=new Date().toISOString().slice(0,10);
    const month=new Date().toISOString().slice(0,7);
    const sent=history.filter(h=>h.status?.includes('sent'));
    const failed=history.filter(h=>h.status?.includes('failed'));
    const total=sent.length+failed.length;
    return{
      today:history.filter(h=>h.created_at?.startsWith(today)).length,
      month:history.filter(h=>h.created_at?.startsWith(month)).length,
      sent:sent.length,
      failed:failed.length,
      pending:history.filter(h=>h.status==='pending').length,
      rate:total>0?Math.round((sent.length/total)*100):100,
      last:history[0]||null,
    };
  },[history]);

  const smsCount=Math.max(1,Math.ceil(message.length/160));
  const estCost=targets.length*smsCount*SMS_COST;

  const logSMS=async(to,msg,status)=>{
    const row={recipient:to,message:(msg||'').slice(0,500),status};
    try{
      let{error}=await supabase.from('sms_logs').insert(row);
      let t=0;
      while(error&&error.message?.includes('column')&&t<5){
        const m=error.message.match(/column "?([a-z_]+)"?/i);
        if(m&&m[1]&&row[m[1]]!==undefined){delete row[m[1]];t++;({error}=await supabase.from('sms_logs').insert(row));}else break;
      }
    }catch(e){}
  };

  // ===== Tuma Email =====
  const sendEmailBulk=async()=>{
    if(!subject.trim()||!message.trim())return alert(t('Jaza kichwa na ujumbe!'));
    const withEmail=targets.filter(t=>t.email);
    if(!withEmail.length)return alert(t('Hakuna wateja wenye email!'));
    if(!window.confirm(`Tuma email kwa wateja ${withEmail.length}?`))return;
    setSending(true);setResult(null);setProgress({sent:0,failed:0,total:withEmail.length});
    let sent=0,failed=0;
    for(const c2 of withEmail){
      const body=message.replace(/\{\{jina\}\}/g,c2.name||t('Mteja'));
      // HTML nzuri - branding inaongezwa server-side
      const htmlBody=`<p style="margin:0 0 14px;">${body.replace(/\n\n/g,'</p><p style="margin:0 0 14px;">').replace(/\n/g,'<br>')}</p>`;
      try{
        const r=await fetch(API_BASE+'/api/send-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:c2.email,subject:subject.trim(),html:htmlBody,text:body})});
        const d=await r.json();
        if(d.success)sent++;else failed++;
      }catch(e){failed++;}
      setProgress({sent,failed,total:withEmail.length});
      await new Promise(r=>setTimeout(r,200));
    }
    setResult({ok:sent>0,text:`✅ Email zimetumwa: ${sent} | ❌ Zimeshindwa: ${failed}`});
    setSending(false);setSelectedCust([]);
  };

  // ===== Tuma Arifa (in-app) =====
  const sendNotif=async()=>{
    if(!subject.trim()||!message.trim())return alert(t('Jaza kichwa na ujumbe!'));
    if(!window.confirm(t('Tuma arifa kwa wateja wote?')))return;
    setSending(true);
    try{
      await broadcastNotif(notifType,subject.trim(),message.trim());
      setResult({ok:true,text:'✅ Arifa imetumwa kwa wateja wote!'});
      setSubject('');setMessage('');
    }catch(e){setResult({ok:false,text:'❌ Imeshindwa: '+e.message});}
    setSending(false);
  };

  // Tuma kulingana na channel iliyochaguliwa
  const sendByChannel=()=>{
    if(channel==='email')return sendEmailBulk();
    if(channel==='notif')return sendNotif();
    return sendBulk();
  };

  // ===== Send =====
  const sendOne=async()=>{
    if(!phone.trim()||!message.trim())return alert(t('Jaza namba na ujumbe!'));
    setSending(true);setResult(null);
    try{
      const r=await fetch(API_BASE+'/api/send-sms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:phone.trim(),message:message.trim()})});
      const d=await r.json();
      if(d.success){setResult({ok:true,text:`✅ SMS imetumwa kwa ${phone}`});logSMS(phone,message,'sent');setPhone('');}
      else{setResult({ok:false,text:`❌ ${d.error||'Imeshindwa'}`});logSMS(phone,message,'failed');}
    }catch(e){setResult({ok:false,text:'❌ Tatizo la mtandao'});}
    setSending(false);loadHistory();
  };

  const sendBulk=async()=>{
    if(!message.trim())return alert(t('Andika ujumbe!'));
    if(!targets.length)return alert(t('Hakuna wateja!'));
    if(!window.confirm(`Tuma SMS kwa wateja ${targets.length}?\nGharama: ~TZS ${estCost.toLocaleString()}`))return;
    setSending(true);setResult(null);setProgress({sent:0,failed:0,total:targets.length});
    let sent=0,failed=0;
    const footer=cfg.sms_footer?`\n\n${cfg.sms_footer}`:'';
    for(const c of targets){
      let msg=message.replace(/\{\{jina\}\}/g,c.name||t('Mteja'));
      if(footer&&!msg.includes(cfg.sms_footer))msg+=footer;
      try{
        const r=await fetch(API_BASE+'/api/send-sms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:c.phone,message:msg})});
        const d=await r.json();
        if(d.success){sent++;logSMS(c.phone,msg,'sent');}else{failed++;logSMS(c.phone,msg,'failed');}
      }catch(e){failed++;}
      setProgress({sent,failed,total:targets.length});
      await new Promise(r=>setTimeout(r,300));
    }
    setResult({ok:sent>0,text:`✅ Zimetumwa: ${sent} | ❌ Zimeshindwa: ${failed}`});
    setSending(false);setSelectedCust([]);loadHistory();
  };

  // Resend failed
  const resendFailed=async(h)=>{
    if(!window.confirm(`Tuma tena kwa ${h.recipient}?`))return;
    setSending(true);
    try{
      const r=await fetch(API_BASE+'/api/send-sms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:h.recipient,message:h.message})});
      const d=await r.json();
      if(d.success){alert('✅ SMS imetumwa!');logSMS(h.recipient,h.message,'sent');}
      else alert(`❌ ${d.error}`);
    }catch(e){alert('❌ Tatizo la mtandao');}
    setSending(false);loadHistory();
  };

  // ===== Templates CRUD =====
  const saveTpl=async()=>{
    if(!tplForm.name.trim()||!tplForm.body.trim())return alert(t('Jaza jina na ujumbe!'));
    try{
      if(tplModal==='edit'&&tplForm.id&&!DEFAULT_TEMPLATES.find(d=>d.id===tplForm.id))
        await supabase.from('sms_templates').update({name:tplForm.name,body:tplForm.body}).eq('id',tplForm.id);
      else await supabase.from('sms_templates').insert({name:tplForm.name,body:tplForm.body});
      setTplModal(null);setTplForm({name:'',body:''});loadHistory();
    }catch(e){alert('Templates table haipo. Run SQL kwanza.');}
  };
  const delTpl=async(t)=>{
    if(DEFAULT_TEMPLATES.find(d=>d.id===t.id))return alert(t('Huwezi kufuta template ya msingi.'));
    if(!window.confirm(t('Futa template hii?')))return;
    try{await supabase.from('sms_templates').delete().eq('id',t.id);loadHistory();}catch(e){}
  };
  const useTpl=(t)=>{setMessage(t.body);setTab('send');setResult({ok:true,text:`Template "${t.name}" imewekwa.`});};

  // ===== History filters =====
  const filteredHist=useMemo(()=>{
    let h=history;
    if(histFilter==='sent')h=h.filter(x=>x.status?.includes('sent'));
    if(histFilter==='failed')h=h.filter(x=>x.status?.includes('failed'));
    if(histDate)h=h.filter(x=>x.created_at?.startsWith(histDate));
    if(histSearch)h=h.filter(x=>(x.recipient||'').includes(histSearch)||(x.message||'').toLowerCase().includes(histSearch.toLowerCase()));
    return h;
  },[history,histFilter,histSearch,histDate]);
  const pagedHist=filteredHist.slice((page-1)*PER_PAGE,page*PER_PAGE);
  const totalPages=Math.ceil(filteredHist.length/PER_PAGE);
  const TPL_CATS=['all',t('Malipo'),'Ukumbusho',t('Karibu'),t('Biashara'),'Sikukuu',t('Mfumo')];
  const filteredTpls=templates.filter(t=>{
    const matchCat=tplCat==='all'||t.cat===tplCat;
    const matchSearch=!tplSearch||t.name.toLowerCase().includes(tplSearch.toLowerCase())||t.body.toLowerCase().includes(tplSearch.toLowerCase());
    return matchCat&&matchSearch;
  });

  // Export CSV
  const exportCSV=()=>{
    const rows=[['Mpokeaji',t('Ujumbe'),t('Hali'),'Tarehe'],...filteredHist.map(h=>[h.recipient,(h.message||'').replace(/[\n,]/g,' '),h.status,new Date(h.created_at).toLocaleString('sw')])];
    const csv=rows.map(r=>r.map(c=>`"${c}"`).join(',')).join('\n');
    const b=new Blob([csv],{type:'text/csv'});const a=document.createElement('a');
    a.href=URL.createObjectURL(b);a.download=`sms-history-${new Date().toISOString().slice(0,10)}.csv`;a.click();
  };

  const TABS=[['dashboard','📊 Dashibodi'],['send','📤 Tuma SMS'],['templates','📝 Templates'],['history','📋 Historia'],['uwakala','📲 Uwakala'],['mgawanyo','📣 Arifa za Wafanyakazi'],['settings','⚙️ Mipangilio']];

  return <div className="page-enter">
    <div style={{marginBottom:16}}>
      <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>💬 Kituo cha Mawasiliano</h2>
      <p style={{fontSize:12,color:'#5C6A62',margin:0}}>SMS • Email • Arifa — mahali pamoja</p>
    </div>

    <div style={{display:'flex',gap:6,marginBottom:16,flexWrap:'wrap'}}>
      {TABS.map(([id,label])=>(
        <button key={id} onClick={()=>{setTab(id);setResult(null)}} style={{padding:'8px 14px',borderRadius:10,border:'none',fontWeight:700,fontSize:12.5,cursor:'pointer',background:tab===id?'#0A6E47':'#F6F8F7',color:tab===id?'#fff':'#5C6A62'}}>{label}</button>
      ))}
    </div>

    {result&&<div style={{background:result.ok?'#E6F2EC':'#FBECE9',color:result.ok?'#15803D':'#B91C1C',padding:'12px 16px',borderRadius:12,marginBottom:16,fontWeight:600,fontSize:14,borderLeft:`4px solid ${result.ok?'#0A6E47':'#C2412D'}`}}>{result.text}</div>}

    {/* ===== DASHBOARD ===== */}
    {tab==='dashboard'&&<div>
      {/* ===== HERO: SALIO ===== */}
      <div style={{
        background:'linear-gradient(135deg,#064E2B 0%,#0A6E47 55%,#16A34A 100%)',
        borderRadius:20,padding:'22px 24px',marginBottom:14,color:'#fff',
        position:'relative',overflow:'hidden',
        boxShadow:'0 8px 24px -8px rgba(11,122,59,0.45)',
      }}>
        <div style={{position:'absolute',top:-40,right:-30,width:160,height:160,borderRadius:'50%',background:'rgba(255,255,255,0.07)'}}/>
        <div style={{position:'absolute',bottom:-50,right:60,width:110,height:110,borderRadius:'50%',background:'rgba(255,255,255,0.05)'}}/>

        <div style={{position:'relative',display:'flex',justifyContent:'space-between',alignItems:'flex-end',flexWrap:'wrap',gap:14}}>
          <div>
            <div style={{fontSize:11,opacity:0.75,fontWeight:700,letterSpacing:1.2,marginBottom:6}}>{t('SALIO LA SMS')}</div>
            {balLoading?
              <div style={{height:38,width:170,background:'rgba(255,255,255,0.15)',borderRadius:8,animation:'pulse 1.5s infinite'}}/>
            :balError?
              <div style={{fontSize:13,opacity:0.9,maxWidth:280}}>⚠️ {balError}</div>
            :balance!==null?<>
              <div style={{display:'flex',alignItems:'baseline',gap:6}}>
                <span style={{fontSize:14,opacity:0.7,fontWeight:600}}>TZS</span>
                <span style={{fontSize:36,fontWeight:900,letterSpacing:-1,lineHeight:1}}>{balance.toLocaleString()}</span>
              </div>
              <div style={{fontSize:12,opacity:0.75,marginTop:6,display:'flex',alignItems:'center',gap:5}}>
                <span style={{width:5,height:5,borderRadius:'50%',background:balance<5000?'#FCA5A5':'#86EFAC'}}/>
                ≈ SMS {Math.floor(balance/SMS_COST).toLocaleString()} zinabaki
              </div>
            </>:<div style={{fontSize:24,fontWeight:800,opacity:0.5}}>—</div>}
          </div>

          <button onClick={loadBalance} disabled={balLoading} style={{
            padding:'8px 15px',background:'rgba(255,255,255,0.16)',color:'#fff',
            border:'1px solid rgba(255,255,255,0.25)',borderRadius:10,
            fontWeight:700,fontSize:12,cursor:'pointer',backdropFilter:'blur(8px)',
            display:'flex',alignItems:'center',gap:5,
          }}>
            <span style={{display:'inline-block',transform:balLoading?'rotate(180deg)':'none',transition:'transform 0.4s'}}>🔄</span>
            {balLoading?'Inapakia':'Sasisha'}
          </button>
        </div>

        {balance!==null&&balance<5000&&<div style={{
          marginTop:14,padding:'9px 13px',background:'rgba(239,68,68,0.25)',
          border:'1px solid rgba(255,255,255,0.2)',borderRadius:10,fontSize:12,fontWeight:600,
          display:'flex',alignItems:'center',gap:7,
        }}>
          <span>⚠️</span> Salio ni ndogo — ongeza salio Beem ili SMS zisisimame.
        </div>}
      </div>

      {/* ===== STATS: mstari mmoja mwembamba ===== */}
      <div style={{
        display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(105px,100%),1fr))',
        gap:0,marginBottom:14,background:'#fff',borderRadius:16,
        border:'1px solid #EEF2F6',overflow:'hidden',
        boxShadow:'0 1px 3px rgba(16,24,40,0.04)',
      }}>
        {[
          {l:t('Leo'),v:stats.today,c:'#0A6E47'},
          {l:t('Mwezi'),v:stats.month,c:'#3B82F6'},
          {l:'Zimefika',v:stats.sent,c:'#16A34A'},
          {l:'Zimeshindwa',v:stats.failed,c:'#C2412D'},
          {l:'Ufikishaji',v:`${stats.rate}%`,c:'#8B5CF6'},
        ].map((s,i,arr)=>(
          <div key={i} style={{
            padding:'14px 12px',textAlign:'center',
            borderRight:i<arr.length-1?'1px solid #F3F4F6':'none',
          }}>
            <div style={{fontSize:20,fontWeight:900,color:s.c,lineHeight:1.1,letterSpacing:-0.5}}>{s.v}</div>
            <div style={{fontSize:10,color:'#98A2B3',fontWeight:600,marginTop:3,textTransform:'uppercase',letterSpacing:0.4}}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* ===== SHUGHULI + OTOMATIKI (safu mbili) ===== */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(280px,100%),1fr))',gap:12}}>

        {/* Shughuli */}
        <div style={{background:'#fff',borderRadius:16,border:'1px solid #EEF2F6',padding:16,boxShadow:'0 1px 3px rgba(16,24,40,0.04)'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <span style={{fontSize:13,fontWeight:800,color:'#17231D'}}>{t('Shughuli za Hivi Karibuni')}</span>
            {history.length>0&&<button onClick={()=>setTab('history')} style={{background:'none',border:'none',color:'#0A6E47',fontSize:11.5,fontWeight:700,cursor:'pointer'}}>Zote →</button>}
          </div>
          {!history.length?
            <div style={{textAlign:'center',padding:'22px 0',color:'#98A2B3'}}>
              <div style={{fontSize:26,marginBottom:6,opacity:0.5}}>📭</div>
              <div style={{fontSize:12.5}}>{t('Hakuna SMS bado')}</div>
            </div>
          :<div style={{display:'flex',flexDirection:'column',gap:2}}>
            {history.slice(0,5).map((h,i)=>(
              <div key={h.id} style={{
                display:'flex',alignItems:'center',gap:10,padding:'9px 0',
                borderBottom:i<4&&i<history.length-1?'1px solid #F9FAFB':'none',
              }}>
                <span style={{
                  width:7,height:7,borderRadius:'50%',flexShrink:0,
                  background:h.status?.includes('sent')?'#16A34A':'#C2412D',
                }}/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12.5,fontWeight:600,color:'#344054'}}>{h.recipient}</div>
                  <div style={{fontSize:11,color:'#98A2B3',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{h.message}</div>
                </div>
                <span style={{fontSize:10.5,color:'#D0D5DD',flexShrink:0}}>
                  {new Date(h.created_at).toLocaleDateString('sw',{day:'numeric',month:'short'})}
                </span>
              </div>
            ))}
          </div>}
        </div>

        {/* SMS za Otomatiki */}
        <div style={{background:'#fff',borderRadius:16,border:'1px solid #EEF2F6',padding:16,boxShadow:'0 1px 3px rgba(16,24,40,0.04)'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <span style={{fontSize:13,fontWeight:800,color:'#17231D'}}>{t('SMS za Otomatiki')}</span>
            <span style={{
              fontSize:10,fontWeight:800,padding:'3px 9px',borderRadius:20,
              background:cfg.auto_sms_enabled==='false'?'#FEF3F2':'#ECFDF3',
              color:cfg.auto_sms_enabled==='false'?'#B42318':'#027A48',
            }}>
              {cfg.auto_sms_enabled==='false'?'ZIMEZIMWA':t('ZINAFANYA KAZI')}
            </span>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:7}}>
            {[
              [t('Karibu mteja mpya'),'auto_welcome'],
              [t('Malipo yamepokelewa'),'auto_payment'],
              ['Ukumbusho (7/3/1)','auto_reminder_7'],
              ['Usajili umeisha','auto_expired'],
            ].map(([label,key])=>{
              const on=cfg.auto_sms_enabled!=='false'&&cfg[key]!=='false';
              return <div key={key} style={{display:'flex',alignItems:'center',gap:8}}>
                <span style={{
                  width:15,height:15,borderRadius:'50%',flexShrink:0,
                  display:'flex',alignItems:'center',justifyContent:'center',
                  background:on?'#ECFDF3':'#F2F4F7',
                  color:on?'#16A34A':'#D0D5DD',fontSize:9,fontWeight:900,
                }}>{on?'✓':'○'}</span>
                <span style={{fontSize:12.5,color:on?'#344054':'#98A2B3',fontWeight:on?600:500}}>{label}</span>
              </div>;
            })}
          </div>
          <button onClick={()=>setTab('settings')} style={{
            marginTop:13,width:'100%',padding:'8px',background:'#F9FAFB',
            border:'1px solid #EAECF0',borderRadius:9,color:'#475467',
            fontSize:11.5,fontWeight:700,cursor:'pointer',
          }}>
            ⚙️ Badilisha Mipangilio
          </button>
        </div>
      </div>
    </div>}

    {/* ===== SEND SMS ===== */}
    {tab==='send'&&<div>
      {/* ===== CHANNEL SELECTOR ===== */}
      <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
        {[
          {id:'sms',icon:'📱',label:'SMS',desc:'Beem',color:'#0A6E47'},
          {id:'email',icon:'✉️',label:'Email',desc:'Gmail',color:'#3B82F6'},
          {id:'notif',icon:'🔔',label:t('Arifa'),desc:t('Ndani ya mfumo'),color:'#8B5CF6'},
        ].map(ch=>(
          <button key={ch.id} onClick={()=>{setChannel(ch.id);setResult(null)}} style={{
            flex:1,minWidth:100,padding:'12px 14px',borderRadius:14,cursor:'pointer',
            border:channel===ch.id?`2px solid ${ch.color}`:'1.5px solid #EAECF0',
            background:channel===ch.id?`${ch.color}0A`:'#fff',
            textAlign:'left',transition:'all 0.2s',
          }}>
            <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:2}}>
              <span style={{fontSize:17}}>{ch.icon}</span>
              <span style={{fontSize:13.5,fontWeight:800,color:channel===ch.id?ch.color:'#344054'}}>{ch.label}</span>
            </div>
            <div style={{fontSize:10.5,color:'#98A2B3',fontWeight:600}}>{ch.desc}</div>
          </button>
        ))}
      </div>

      {/* Customer Groups */}
      <div className="card" style={{marginBottom:12}}>
        {/* CHAGUA: WATEJA au WAFANYAKAZI */}
        <div style={{display:'flex',gap:6,marginBottom:12,padding:4,background:'#F4F6F8',borderRadius:11}}>
          {[
            {id:'customers',icon:'🏪',label:t('Wateja'),n:withPhone.length},
            {id:'staff',icon:'👔',label:'Wafanyakazi wa DukaLangu',n:staff.filter(s=>s.phone).length},
          ].map(a=>(
            <button key={a.id} onClick={()=>{setAudience(a.id);setGroup('all');setSelectedCust([]);setCustSearch('')}} style={{
              flex:1,padding:'9px 12px',borderRadius:8,border:'none',cursor:'pointer',
              background:audience===a.id?'#fff':'transparent',
              color:audience===a.id?'#0A6E47':'#667085',
              fontWeight:audience===a.id?800:600,fontSize:12.5,
              boxShadow:audience===a.id?'0 1px 3px rgba(16,24,40,0.1)':'none',
              transition:'all 0.2s',
            }}>
              {a.icon} {a.label} ({a.n})
            </button>
          ))}
        </div>

        <label style={{fontSize:12,fontWeight:700,color:'#3A4A42',display:'block',marginBottom:8}}>
          {audience==='staff'?'👔 Chagua Kikundi cha Wafanyakazi':'👥 Chagua Kikundi cha Wateja'}
        </label>
        <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10}}>
          {(audience==='staff'?STAFF_GROUPS:GROUPS).map(g=>{
            const n=audience==='staff'?getGroupStaff(g.id).filter(s=>s.phone).length:getGroupCustomers(g.id).length;
            return <button key={g.id} onClick={()=>{setGroup(g.id);setSelectedCust([])}} style={{padding:'7px 12px',borderRadius:9,border:group===g.id?'2px solid #0A6E47':'1.5px solid #D6E2DB',background:group===g.id?'#E6F2EC':'#fff',color:group===g.id?'#0A6E47':'#5C6A62',fontWeight:600,fontSize:12,cursor:'pointer'}}>
              {g.icon} {g.label} ({n})
            </button>;
          })}
        </div>

        {/* Customer search + select */}
        <Input placeholder={audience==='staff'?"🔍 Tafuta mfanyakazi...":"🔍 Tafuta mteja (jina au namba)..."} value={custSearch} onChange={e=>setCustSearch(e.target.value)} style={{marginBottom:8}}/>
        {custSearch&&<div style={{maxHeight:150,overflowY:'auto',border:'1px solid #D6E2DB',borderRadius:8,marginBottom:8}}>
          {searchedCustomers.slice(0,20).map(c=>(
            <div key={c.id} onClick={()=>setSelectedCust(p=>p.includes(c.id)?p.filter(x=>x!==c.id):[...p,c.id])} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 10px',borderBottom:'1px solid #F6F8F7',cursor:'pointer',background:selectedCust.includes(c.id)?'#E6F2EC':'#fff'}}>
              <div><div style={{fontSize:12.5,fontWeight:600}}>{c.name}{audience==='staff'&&c.role&&<span style={{marginLeft:6,fontSize:10,padding:'1px 6px',borderRadius:6,background:'#E6F2EC',color:'#0A6E47',fontWeight:700}}>{c.role}</span>}</div><div style={{fontSize:11,color:'#9AA5A0'}}>{c.phone}</div></div>
              {selectedCust.includes(c.id)&&<span style={{color:'#0A6E47',fontWeight:800}}>✓</span>}
            </div>
          ))}
        </div>}
        {selectedCust.length>0&&<div style={{fontSize:12,color:'#0A6E47',fontWeight:600}}>✓ Wateja {selectedCust.length} wamechaguliwa <button onClick={()=>setSelectedCust([])} style={{marginLeft:8,background:'none',border:'none',color:'#C2412D',cursor:'pointer',fontSize:11}}>Ondoa</button></div>}
      </div>

      {/* Message */}
      <div className="card">
        {/* Kichwa - kwa email na arifa pekee */}
        {(channel==='email'||channel==='notif')&&<Input label="Kichwa" value={subject} onChange={e=>setSubject(e.target.value)} placeholder={channel==='email'?'Kichwa cha email':t('Kichwa cha arifa')}/>}

        {/* Aina ya arifa */}
        {channel==='notif'&&<div style={{marginBottom:12}}>
          <label style={{fontSize:12,fontWeight:600,color:'#475569',display:'block',marginBottom:6}}>{t('Aina ya Arifa')}</label>
          <div style={{display:'flex',gap:6}}>
            {[['info','ℹ️ Taarifa','#3B82F6'],['warning','⚠️ Onyo','#F2B705'],['success','✅ Mafanikio','#0A6E47']].map(([id,l,col])=>(
              <button key={id} onClick={()=>setNotifType(id)} style={{flex:1,padding:'8px',borderRadius:9,border:notifType===id?`2px solid ${col}`:'1.5px solid #EAECF0',background:notifType===id?`${col}0A`:'#fff',color:notifType===id?col:'#5C6A62',fontWeight:600,fontSize:12,cursor:'pointer'}}>{l}</button>
            ))}
          </div>
        </div>}

        <Area label={t('Ujumbe')} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Andika ujumbe... Tumia {{jina}} kuweka jina la mteja." rows={5}/>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#9AA5A0',marginBottom:10,flexWrap:'wrap',gap:8}}>
          <span>Herufi: {message.length}{channel==='sms'&&` • SMS: ${smsCount}`}</span>
          <span>
            Watapokea: <b style={{color:'#0A6E47'}}>{channel==='email'?targets.filter(t=>t.email).length:channel==='notif'?'Wote':targets.length}</b>
            {channel==='sms'&&<> • Gharama: <b style={{color:'#EA580C'}}>~TZS {estCost.toLocaleString()}</b></>}
            {channel==='email'&&<> • <b style={{color:'#0A6E47'}}>{t('Bure')}</b></>}
            {channel==='notif'&&<> • <b style={{color:'#0A6E47'}}>{t('Bure')}</b></>}
          </span>
        </div>

        {message&&<button onClick={()=>setShowPreview(!showPreview)} style={{marginBottom:10,padding:'6px 12px',background:'#F6F8F7',border:'none',borderRadius:8,fontSize:12,cursor:'pointer',color:'#475569',fontWeight:600}}>
          {showPreview?'🙈 Ficha':'👁️ Onyesho la Awali'}
        </button>}
        {showPreview&&<div style={{background:'#F6F8F7',border:'1px solid #D6E2DB',borderRadius:10,padding:12,marginBottom:10,fontSize:12.5,whiteSpace:'pre-wrap',color:'#3A4A42'}}>
          {message.replace(/\{\{jina\}\}/g,targets[0]?.name||t('Mteja'))}
        </div>}

        {sending&&progress.total>0&&<div style={{marginBottom:10}}>
          <div style={{fontSize:12,color:'#5C6A62',marginBottom:4}}>Inatuma... {progress.sent+progress.failed}/{progress.total}</div>
          <div style={{height:8,background:'#F6F8F7',borderRadius:4,overflow:'hidden'}}><div style={{height:'100%',background:'#0A6E47',width:`${((progress.sent+progress.failed)/progress.total)*100}%`,transition:'width 0.3s'}}/></div>
        </div>}

        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <Btn onClick={sendByChannel} disabled={sending} style={{flex:2,justifyContent:'center',minWidth:160}}>
            {sending?'Inatuma...':
             channel==='email'?`✉️ Tuma Email kwa ${targets.filter(t=>t.email).length}`:
             channel==='notif'?'🔔 Tuma Arifa kwa Wote':
             `📱 Tuma SMS kwa ${targets.length} ${audience==='staff'?'Wafanyakazi':t('Wateja')}`}
          </Btn>
        </div>

        {channel!=='notif'&&<div style={{borderTop:'1px solid #F6F8F7',marginTop:14,paddingTop:14}}>
          <div style={{fontSize:12,fontWeight:700,color:'#3A4A42',marginBottom:8}}>👤 Au tuma kwa {channel==='email'?'email':'namba'} moja:</div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <Input placeholder="0712345678" value={phone} onChange={e=>setPhone(e.target.value)} style={{marginBottom:0,flex:1,minWidth:140}}/>
            <Btn onClick={sendOne} disabled={sending} style={{minWidth:110,justifyContent:'center'}}>Tuma</Btn>
          </div>
        </div>}
      </div>
    </div>}

    {/* ===== TEMPLATES ===== */}
    {tab==='templates'&&<div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10,gap:8,flexWrap:'wrap'}}>
        <Input placeholder="🔍 Tafuta template..." value={tplSearch} onChange={e=>setTplSearch(e.target.value)} style={{marginBottom:0,flex:1,minWidth:180}}/>
        <Btn onClick={()=>{setTplForm({name:'',body:''});setTplModal('new')}}>{IC.plus} Mpya</Btn>
      </div>

      {/* Maelezo ya placeholders */}
      <div style={{padding:'10px 13px',background:'#E6F2EC',border:'1px solid #C2DED1',borderRadius:10,marginBottom:12,fontSize:11.5,color:'#15803D'}}>
        💡 <b>Tumia:</b> <code style={{background:'#fff',padding:'1px 5px',borderRadius:4,fontSize:11}}>{'{{jina}}'}</code> (jina la mteja) •
        <code style={{background:'#fff',padding:'1px 5px',borderRadius:4,fontSize:11,marginLeft:4}}>{'{{kiasi}}'}</code> •
        <code style={{background:'#fff',padding:'1px 5px',borderRadius:4,fontSize:11,marginLeft:4}}>{'{{siku}}'}</code> •
        <code style={{background:'#fff',padding:'1px 5px',borderRadius:4,fontSize:11,marginLeft:4}}>{'{{tarehe}}'}</code>
      </div>

      {/* Vikundi */}
      <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
        {TPL_CATS.map(cat=>{
          const n=cat==='all'?templates.length:templates.filter(t=>t.cat===cat).length;
          const icons={all:'📋',Malipo:'💰',Ukumbusho:'⏰',Karibu:'👋',Biashara:'🏪',Sikukuu:'🎉',Mfumo:'⚙️'};
          return <button key={cat} onClick={()=>setTplCat(cat)} style={{
            padding:'7px 13px',borderRadius:9,cursor:'pointer',fontWeight:600,fontSize:12,
            border:tplCat===cat?'2px solid #0A6E47':'1.5px solid #D6E2DB',
            background:tplCat===cat?'#E6F2EC':'#fff',
            color:tplCat===cat?'#0A6E47':'#5C6A62',
          }}>
            {icons[cat]} {cat==='all'?'Zote':cat} ({n})
          </button>;
        })}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(250px,100%),1fr))',gap:12}}>
        {filteredTpls.map(t=>(
          <div key={t.id} className="card" style={{padding:14}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6,gap:6}}>
              <b style={{fontSize:13.5,color:'#0A6E47',flex:1}}>{t.name}</b>
              {t.cat&&<span style={{fontSize:9.5,padding:'2px 7px',borderRadius:6,background:'#F6F8F7',color:'#5C6A62',fontWeight:700,flexShrink:0}}>{t.cat}</span>}
            </div>
            <div style={{fontSize:11.5,color:'#5C6A62',lineHeight:1.5,marginBottom:10,minHeight:60,whiteSpace:'pre-wrap',overflow:'hidden',maxHeight:80}}>{t.body}</div>
            <div style={{display:'flex',gap:6}}>
              <button onClick={()=>useTpl(t)} style={{flex:1,padding:'7px',background:'#0A6E47',color:'#fff',border:'none',borderRadius:8,fontSize:12,fontWeight:700,cursor:'pointer'}}>Tumia</button>
              <button onClick={()=>{setTplForm(t);setTplModal('edit')}} style={{padding:'7px 10px',background:'#F6F8F7',border:'none',borderRadius:8,fontSize:12,cursor:'pointer'}}>{IC.gear}</button>
              {!DEFAULT_TEMPLATES.find(d=>d.id===t.id)&&<button onClick={()=>delTpl(t)} style={{padding:'7px 10px',background:'#FBECE9',color:'#C2412D',border:'none',borderRadius:8,fontSize:12,cursor:'pointer'}}>{IC.del}</button>}
            </div>
          </div>
        ))}
      </div>
    </div>}

    {/* ===== HISTORY ===== */}
    {tab==='history'&&<div>
      <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
        <Input placeholder="🔍 Tafuta..." value={histSearch} onChange={e=>{setHistSearch(e.target.value);setPage(1)}} style={{marginBottom:0,flex:1,minWidth:150}}/>
        <Input type="date" value={histDate} onChange={e=>{setHistDate(e.target.value);setPage(1)}} style={{marginBottom:0,minWidth:130}}/>
        <div style={{display:'flex',gap:6}}>
          {[['all','Zote'],['sent','✅'],['failed','❌']].map(([id,l])=>(
            <button key={id} onClick={()=>{setHistFilter(id);setPage(1)}} style={{padding:'8px 12px',borderRadius:8,border:histFilter===id?'2px solid #0A6E47':'1px solid #D6E2DB',background:histFilter===id?'#E6F2EC':'#fff',color:histFilter===id?'#0A6E47':'#5C6A62',fontWeight:600,fontSize:12,cursor:'pointer'}}>{l}</button>
          ))}
        </div>
        <button onClick={exportCSV} style={{padding:'8px 14px',borderRadius:8,border:'1px solid #0A6E47',background:'#fff',color:'#0A6E47',fontWeight:700,fontSize:12,cursor:'pointer'}}>📥 Excel</button>
      </div>

      <div style={{fontSize:12,color:'#5C6A62',marginBottom:8}}>Jumla: {filteredHist.length} SMS</div>

      {loading?<div className="card"><div style={{height:60,background:'#F6F8F7',borderRadius:8,animation:'pulse 1.5s infinite'}}/></div>:
       !pagedHist.length?<div className="card"><Empty icon="📭" text="Hakuna historia"/></div>:
       <>
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          {pagedHist.map(h=>(
            <div key={h.id} className="card" style={{padding:'12px 14px'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:10,flexWrap:'wrap'}}>
                <div style={{flex:1,minWidth:150}}>
                  <div style={{fontWeight:600,fontSize:13,marginBottom:2}}>{h.recipient}</div>
                  <div style={{fontSize:12,color:'#5C6A62',whiteSpace:'pre-wrap'}}>{h.message}</div>
                </div>
                <div style={{textAlign:'right'}}>
                  <Badge color={h.status?.includes('sent')?'#0A6E47':'#C2412D'}>{h.status?.includes('sent')?'Imetumwa':'Imeshindwa'}</Badge>
                  <div style={{fontSize:10,color:'#9AA5A0',marginTop:4}}>{new Date(h.created_at).toLocaleString('sw',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</div>
                  {h.status?.includes('failed')&&<button onClick={()=>resendFailed(h)} disabled={sending} style={{marginTop:6,padding:'4px 10px',background:'#0A6E47',color:'#fff',border:'none',borderRadius:6,fontSize:11,fontWeight:700,cursor:'pointer'}}>🔄 Tuma Tena</button>}
                </div>
              </div>
            </div>
          ))}
        </div>
        {totalPages>1&&<div style={{display:'flex',justifyContent:'center',gap:8,marginTop:12,alignItems:'center'}}>
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} style={{padding:'6px 12px',borderRadius:8,border:'1px solid #D6E2DB',background:'#fff',cursor:page===1?'default':'pointer',opacity:page===1?0.5:1}}>←</button>
          <span style={{fontSize:13,color:'#5C6A62'}}>{page}/{totalPages}</span>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} style={{padding:'6px 12px',borderRadius:8,border:'1px solid #D6E2DB',background:'#fff',cursor:page===totalPages?'default':'pointer',opacity:page===totalPages?0.5:1}}>→</button>
        </div>}
       </>}
    </div>}

    {/* ===== MGAWANYO WA ARIFA ===== */}
    {tab==='mgawanyo'&&<MgawanyoArifa/>}

    {/* ===== SETTINGS ===== */}
    {/* ===== UWAKALA ===== */}
    {tab==='uwakala'&&(()=>{
      const kwaAina={}; wkSms.forEach(h=>{kwaAina[h.kind]=(kwaAina[h.kind]||0)+1;});
      const zilizoshindwa=wkSms.filter(h=>h.status==='failed').length;
      const maduka=(businesses||[]).filter(b=>b.wakala_enabled);
      const zimeOn=k=>cfg[k+'_enabled']!=='false';
      const mfumoOn=cfg.wakala_sms_enabled!=='false';

      return <div>
        {/* Swichi kuu */}
        <div className="card" style={{marginBottom:12,background:mfumoOn?'#fff':'#FBECE9',
          border:mfumoOn?'1px solid #D6E2DB':'2px solid #C2412D'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
            <div>
              <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 3px'}}>📲 Arifa zote za uwakala</h3>
              <p style={{fontSize:12,color:'#5C6A62',margin:0,maxWidth:430}}>
                Ukizima hapa, hakuna arifa ya uwakala itakayotoka kwa duka lolote —
                hata kama mmiliki ameziwasha. Kizuizi kiko server, si kwenye app.
              </p>
            </div>
            <button onClick={()=>setCfg(p=>({...p,wakala_sms_enabled:mfumoOn?'false':'true'}))}
              style={{padding:'11px 20px',borderRadius:10,border:'none',cursor:'pointer',fontWeight:800,
                fontSize:13,background:mfumoOn?'#C2412D':'#0A6E47',color:'#fff'}}>
              {mfumoOn?'Zima zote':'Washa zote'}
            </button>
          </div>
        </div>

        {/* Takwimu */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(140px,100%),1fr))',gap:10,marginBottom:12}}>
          {[[t('SMS mwezi huu'),wkSms.length],
            ['Gharama',`TZS ${(wkSms.length*SMS_COST).toLocaleString()}`],
            ['Zilizoshindwa',zilizoshindwa],
            ['Maduka yenye uwakala',maduka.length],
            [t('Yaliyowasha arifa'),Object.values(wkCfg).filter(c=>c.arifa_tofauti||c.arifa_float||c.arifa_mkubwa||c.arifa_hitimisho||c.arifa_asubuhi).length]]
            .map(([l,v])=><div key={l} className="card" style={{padding:'13px 10px',textAlign:'center'}}>
              <div style={{fontSize:9.5,color:'#5C6A62',fontWeight:700,textTransform:'uppercase',letterSpacing:.5}}>{l}</div>
              <div style={{fontSize:19,fontWeight:900,color:'#0A6E47',marginTop:3}}>{v}</div>
            </div>)}
        </div>

        {/* Aina za arifa */}
        <div className="card" style={{marginBottom:12}}>
          <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 4px'}}>{t('Aina za arifa')}</h3>
          <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 12px'}}>
            Zima aina moja kama inagharimu kuliko inavyosaidia. Mmiliki ataendelea
            kuiona imewashwa kwake, lakini SMS haitatoka.
          </p>
          {ARIFA_UWAKALA.map(([k,jina,maelezo])=>{
            const on=zimeOn(k)&&mfumoOn;
            return <div key={k} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',
              borderRadius:10,marginBottom:7,background:on?'#F6F8F7':'#FBECE9',opacity:mfumoOn?1:.55}}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:800,color:'#17231D'}}>{jina}</div>
                <div style={{fontSize:11,color:'#5C6A62'}}>{maelezo}</div>
              </div>
              <span style={{fontSize:12,fontWeight:800,color:'#5C6A62',whiteSpace:'nowrap'}}>
                {kwaAina[k]||0}
              </span>
              <button disabled={!mfumoOn} onClick={()=>setCfg(p=>({...p,[k+'_enabled']:zimeOn(k)?'false':'true'}))}
                style={{padding:'7px 13px',borderRadius:8,border:'none',fontSize:11.5,fontWeight:800,
                  cursor:mfumoOn?'pointer':'not-allowed',background:on?'#E6F2EC':'#FBECE9',
                  color:on?'#0A6E47':'#C2412D'}}>
                {zimeOn(k)?'IMEWASHWA':'IMEZIMWA'}
              </button>
            </div>;
          })}
          <Btn onClick={saveSettings} disabled={savingCfg} style={{marginTop:6}}>
            {savingCfg?'Inahifadhi...':t('Hifadhi mipangilio')}
          </Btn>
        </div>

        {/* Kila duka */}
        <div className="card" style={{overflowX:'auto'}}>
          <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 12px'}}>Maduka yenye uwakala ({maduka.length})</h3>
          {wkLoading?<div style={{fontSize:13,color:'#5C6A62'}}>Inapakia...</div>
          :maduka.length===0?<Empty icon="📲" text={t('Hakuna duka lenye uwakala bado.')}/>
          :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12.5,minWidth:560}}>
            <thead><tr style={{background:'#E6F2EC'}}>
              {[t('Duka'),t('Aina'),t('Namba ya arifa'),t('Arifa'),'SMS'].map((h,i)=>
                <th key={i} style={{padding:'9px 10px',textAlign:i>2?'right':'left',fontSize:10.5,
                  color:'#06502F',fontWeight:800}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {maduka.map(b=>{
                const c=wkCfg[b.id]||{};
                const on=ARIFA_UWAKALA.filter(([k])=>c['arifa_'+k.replace('wakala_','')]).length;
                const idadi=wkSms.filter(h=>h.business_id===b.id).length;
                return <tr key={b.id} style={{borderTop:'1px solid #D6E2DB'}}>
                  <td style={{padding:'9px 10px',fontWeight:700}}>{b.name}</td>
                  <td style={{padding:'9px 10px',color:'#5C6A62'}}>
                    {b.akaunti_aina==='uwakala'?'📲 Uwakala pekee':'🏪📲 Vyote'}
                  </td>
                  <td style={{padding:'9px 10px',color:(c.alert_phone||b.phone)?'#17231D':'#C2412D'}}>
                    {c.alert_phone||b.phone||'hakuna'}
                  </td>
                  <td style={{padding:'9px 10px',textAlign:'right',fontWeight:800,
                    color:on?'#0A6E47':'#9AA5A0'}}>{on} / 5</td>
                  <td style={{padding:'9px 10px',textAlign:'right',fontWeight:800}}>{idadi}</td>
                </tr>;
              })}
            </tbody>
          </table>}
          <div style={{fontSize:11,color:'#9AA5A0',marginTop:8}}>
            Idadi ni za mwezi huu, kutoka jedwali la sms_log.
          </div>
        </div>
      </div>;
    })()}

    {tab==='settings'&&<div>
      {/* Hali ya Muunganisho */}
      <div className="card" style={{marginBottom:12}}>
        <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 12px'}}>🔌 Hali ya Muunganisho</h3>
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 14px',background:'#F6F8F7',borderRadius:10}}><span style={{fontSize:13,color:'#5C6A62',fontWeight:600}}>Mtoa Huduma</span><span style={{fontSize:13,fontWeight:700,color:'#0A6E47'}}>Beem Africa</span></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 14px',background:'#F6F8F7',borderRadius:10}}><span style={{fontSize:13,color:'#5C6A62',fontWeight:600}}>Sender ID</span><span style={{fontSize:13,fontWeight:700,color:'#17231D'}}>Imewekwa (Vercel)</span></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 14px',background:'#F6F8F7',borderRadius:10}}><span style={{fontSize:13,color:'#5C6A62',fontWeight:600}}>{t('Hali ya API')}</span><Badge color={balError?'#C2412D':'#0A6E47'}>{balError?'● Tatizo':'● Imeunganishwa'}</Badge></div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'11px 14px',background:'#F6F8F7',borderRadius:10}}><span style={{fontSize:13,color:'#5C6A62',fontWeight:600}}>Salio</span><span style={{fontSize:13,fontWeight:800,color:balance!==null&&balance<5000?'#C2412D':'#0A6E47'}}>{balance!==null?`TZS ${balance.toLocaleString()}`:'—'}</span></div>
          <div style={{padding:'11px 14px',background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:10,fontSize:12,color:'#9A3412'}}>🔒 API Key na Secret zimefichwa kwa usalama. Ili kubadilisha Sender ID, nenda Vercel → Environment Variables → BEEM_SENDER_ID.</div>
        </div>
      </div>

      {/* SMS Signature & Footer */}
      <div className="card" style={{marginBottom:12}}>
        <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 12px'}}>✍️ Sahihi na Kifuatisho</h3>
        <Input label={t('Sahihi ya SMS (mwanzo)')} value={cfg.sms_signature} onChange={e=>setCfg({...cfg,sms_signature:e.target.value})} placeholder="Mfano: DukaLangu"/>
        <Area label={t('Kifuatisho (mwisho wa kila SMS)')} value={cfg.sms_footer} onChange={e=>setCfg({...cfg,sms_footer:e.target.value})} placeholder="Mfano: DukaLangu Smart POS - Simamia Biashara Yako Kidijitali." rows={2}/>
        <div style={{fontSize:11,color:'#9AA5A0',marginBottom:10}}>💡 Hivi vitaongezwa kwenye SMS za otomatiki. Kumbuka: maandishi marefu = SMS nyingi = gharama zaidi.</div>
      </div>

      {/* Automatic SMS Controls */}
      <div className="card" style={{marginBottom:12}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12,flexWrap:'wrap',gap:8}}>
          <h3 style={{fontSize:15,fontWeight:800,margin:0}}>🤖 SMS za Otomatiki</h3>
          <button onClick={()=>setCfg({...cfg,auto_sms_enabled:cfg.auto_sms_enabled==='true'?'false':'true'})} style={{padding:'7px 16px',borderRadius:20,border:'none',background:cfg.auto_sms_enabled==='true'?'#0A6E47':'#CBD5E1',color:'#fff',fontWeight:800,fontSize:12,cursor:'pointer'}}>
            {cfg.auto_sms_enabled==='true'?'● IMEWASHWA':'○ IMEZIMWA'}
          </button>
        </div>

        {cfg.auto_sms_enabled==='true'?<div style={{display:'flex',flexDirection:'column',gap:8}}>
          {[
            ['auto_welcome','👋 Karibu Mteja Mpya',t('Mteja anapojisajili')],
            ['auto_payment','💰 Malipo Yamepokelewa',t('Malipo yanapothibitishwa')],
            ['auto_reminder_7','📅 Ukumbusho — Siku 7',t('Siku 7 kabla ya kuisha')],
            ['auto_reminder_3','📅 Ukumbusho — Siku 3',t('Siku 3 kabla ya kuisha')],
            ['auto_reminder_1','⚠️ Ukumbusho — Siku 1',t('Siku 1 kabla ya kuisha')],
            ['auto_expired','🔴 Usajili Umeisha',t('Siku ya kuisha')],
          ].map(([key,label,desc])=>(
            <div key={key} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 12px',background:cfg[key]==='true'?'#E6F2EC':'#FAFBFC',borderRadius:10,border:`1px solid ${cfg[key]==='true'?'#C2DED1':'#F6F8F7'}`}}>
              <div style={{flex:1}}>
                <div style={{fontSize:13,fontWeight:700,color:'#3A4A42'}}>{label}</div>
                <div style={{fontSize:11,color:'#9AA5A0'}}>{desc}</div>
              </div>
              <button onClick={()=>setCfg({...cfg,[key]:cfg[key]==='true'?'false':'true'})} style={{width:44,height:24,borderRadius:12,border:'none',background:cfg[key]==='true'?'#0A6E47':'#CBD5E1',cursor:'pointer',position:'relative',flexShrink:0}}>
                <span style={{position:'absolute',top:2,left:cfg[key]==='true'?22:2,width:20,height:20,borderRadius:'50%',background:'#fff',transition:'left 0.2s'}}/>
              </button>
            </div>
          ))}
          <div style={{padding:'10px 12px',background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:10,fontSize:11.5,color:'#9A3412'}}>
            💡 Makadirio: wateja {withPhone.length} × ukumbusho 3 ≈ TZS {(withPhone.length*3*SMS_COST).toLocaleString()}/mwezi
          </div>
        </div>:
        <div style={{padding:'14px',background:'#FBECE9',border:'1px solid #F0D9D4',borderRadius:10,fontSize:12.5,color:'#B91C1C'}}>
          ⚠️ SMS zote za otomatiki zimezimwa. Wateja hawatapokea ukumbusho wala karibu.
        </div>}

        <Btn onClick={saveSettings} disabled={savingCfg} style={{width:'100%',justifyContent:'center',marginTop:12}}>
          {savingCfg?'Inahifadhi...':'💾 Hifadhi Mipangilio'}
        </Btn>
      </div>

      {/* Ripoti za Email */}
      <div className="card" style={{marginBottom:12}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12,flexWrap:'wrap',gap:8}}>
          <div>
            <h3 style={{fontSize:15,fontWeight:800,margin:0}}>📧 Ripoti za Email</h3>
            <div style={{fontSize:11.5,color:'#9AA5A0',marginTop:2}}>{t('Kila siku saa 8:00 asubuhi')}</div>
          </div>
          <button onClick={()=>setCfg({...cfg,email_reports_enabled:cfg.email_reports_enabled==='false'?'true':'false'})} style={{padding:'7px 16px',borderRadius:20,border:'none',background:cfg.email_reports_enabled!=='false'?'#0A6E47':'#CBD5E1',color:'#fff',fontWeight:800,fontSize:12,cursor:'pointer'}}>
            {cfg.email_reports_enabled!=='false'?'● IMEWASHWA':'○ IMEZIMWA'}
          </button>
        </div>
        {cfg.email_reports_enabled!=='false'?<div style={{display:'flex',flexDirection:'column',gap:7}}>
          {['📊 Mauzo ya jana (kila siku)','📅 Muhtasari wa wiki (Jumatatu)','📆 Muhtasari wa mwezi (tarehe 1)','📦 Bidhaa zinazoisha','💰 Madeni na waliochelewa','🔑 Hali ya usajili'].map((l,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',gap:8}}>
              <span style={{width:15,height:15,borderRadius:'50%',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',background:'#ECFDF3',color:'#16A34A',fontSize:9,fontWeight:900}}>✓</span>
              <span style={{fontSize:12.5,color:'#344054',fontWeight:600}}>{l}</span>
            </div>
          ))}
          <div style={{padding:'10px 12px',background:'#E6F2EC',border:'1px solid #C2DED1',borderRadius:10,fontSize:11.5,color:'#15803D',marginTop:4}}>
            💡 Email moja kamili kwa kila mteja. <b>{t('Bure')}</b> — hakuna gharama.
          </div>
        </div>:
        <div style={{padding:'14px',background:'#FBECE9',border:'1px solid #F0D9D4',borderRadius:10,fontSize:12.5,color:'#B91C1C'}}>
          ⚠️ Ripoti za email zimezimwa. Wateja hawatapokea ripoti za kila siku.
        </div>}
      </div>

      {/* Ripoti za Wafanyakazi */}
      <div className="card" style={{marginBottom:12}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12,flexWrap:'wrap',gap:8}}>
          <div>
            <h3 style={{fontSize:15,fontWeight:800,margin:0}}>👔 Ripoti za Wafanyakazi</h3>
            <div style={{fontSize:11.5,color:'#9AA5A0',marginTop:2}}>Kila mmoja anapata inayomhusu — saa 8:00</div>
          </div>
          <button onClick={()=>setCfg({...cfg,staff_reports_enabled:cfg.staff_reports_enabled==='false'?'true':'false'})} style={{padding:'7px 16px',borderRadius:20,border:'none',background:cfg.staff_reports_enabled!=='false'?'#0A6E47':'#CBD5E1',color:'#fff',fontWeight:800,fontSize:12,cursor:'pointer'}}>
            {cfg.staff_reports_enabled!=='false'?'● IMEWASHWA':'○ IMEZIMWA'}
          </button>
        </div>
        {cfg.staff_reports_enabled!=='false'?<div style={{display:'flex',flexDirection:'column',gap:9}}>
          {[
            {r:'💼 Mhasibu',d:'Malipo yanayosubiri • Aliyothibitisha • Mapato'},
            {r:'🤝 Wakala/Msimamizi',d:'Wateja wake • Wanaokaribia kuisha • Waliomaliza'},
            {r:'📣 Masoko',d:'Wateja wapya • Kiwango cha ubadilishaji'},
          ].map((x,i)=>(
            <div key={i} style={{padding:'10px 12px',background:'#F9FAFB',borderRadius:10,border:'1px solid #F2F4F7'}}>
              <div style={{fontSize:12.5,fontWeight:700,color:'#344054',marginBottom:2}}>{x.r}</div>
              <div style={{fontSize:11,color:'#98A2B3'}}>{x.d}</div>
            </div>
          ))}
          <div style={{padding:'10px 12px',background:'#E6F2EC',border:'1px solid #C2DED1',borderRadius:10,fontSize:11.5,color:'#15803D'}}>
            💡 Wafanyakazi {staff.filter(s=>s.email).length} watapokea ripoti. <b>{t('Bure')}</b>.
          </div>
        </div>:
        <div style={{padding:'14px',background:'#FBECE9',border:'1px solid #F0D9D4',borderRadius:10,fontSize:12.5,color:'#B91C1C'}}>
          ⚠️ Ripoti za wafanyakazi zimezimwa.
        </div>}
      </div>

      {/* Test SMS */}
      <div className="card">
        <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 12px'}}>🧪 Jaribio</h3>
        <Input label={t('Namba ya Kupima')} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="0712345678"/>
        <Btn onClick={()=>{if(!phone.trim())return alert(t('Weka namba!'));setMessage('Hii ni SMS ya majaribio kutoka DukaLangu Smart POS. Beem inafanya kazi!');setTimeout(sendOne,100)}} disabled={sending} style={{width:'100%',justifyContent:'center'}}>
          {sending?'Inatuma...':'🧪 Tuma SMS ya Majaribio'}
        </Btn>
      </div>
    </div>}

    {/* Template Modal */}
    {tplModal&&<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={()=>setTplModal(null)}>
      <div onClick={e=>e.stopPropagation()} style={{background:'#fff',borderRadius:16,padding:20,maxWidth:460,width:'100%',maxHeight:'85vh',overflowY:'auto'}}>
        <h3 style={{fontSize:16,fontWeight:800,margin:'0 0 14px'}}>{tplModal==='edit'?'✏️ Hariri Template':'➕ Template Mpya'}</h3>
        <Input label={t('Jina')} value={tplForm.name} onChange={e=>setTplForm({...tplForm,name:e.target.value})} placeholder={t('Mfano: Karibu Mteja')}/>
        <Area label="Ujumbe (tumia {{jina}} kwa jina la mteja)" value={tplForm.body} onChange={e=>setTplForm({...tplForm,body:e.target.value})} rows={6}/>
        <div style={{fontSize:11,color:'#9AA5A0',marginBottom:8}}>Herufi: {tplForm.body.length} • SMS: {Math.max(1,Math.ceil(tplForm.body.length/160))}</div>
        <div style={{display:'flex',gap:8}}>
          <button onClick={()=>setTplModal(null)} style={{flex:1,padding:11,background:'#F6F8F7',color:'#5C6A62',border:'none',borderRadius:10,fontWeight:700,cursor:'pointer'}}>Ghairi</button>
          <button onClick={saveTpl} style={{flex:2,padding:11,background:'#0A6E47',color:'#fff',border:'none',borderRadius:10,fontWeight:800,cursor:'pointer'}}>{t('Hifadhi')}</button>
        </div>
      </div>
    </div>}

    <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
  </div>;
}
