// ============================================================
// DukaLangu — SMS ZINAZOJITUMA
//
// Faili hili lina vitu viwili:
//
//  1. DAFTARI la SMS zote ambazo mfumo unatuma wenyewe. Hadi sasa
//     hakuna mahali pamoja pa kujua ni zipi, zinatumwa saa ngapi,
//     na kwa nani. Zimetawanyika kwenye cron nane na vitendo kadhaa
//     vya api/payments.js. Admin alikuwa anabahatisha.
//
//  2. INJINI ya SMS za ziada ambazo admin anaweza kuziunda mwenyewe:
//     anaandika ujumbe, anachagua walengwa, anachagua ratiba, mfumo
//     unatuma. Hakuna kuandika msimbo.
//
// Saa zote hapa ni za Afrika Mashariki (EAT = UTC+3). Vercel inatumia
// UTC, kwa hiyo daftari linaonyesha zote mbili ili mtu asichanganyikiwe.
// ============================================================

// ---------- SAA ----------
export const SAA_TOFAUTI=3;           // EAT = UTC + 3

export function utcKwendaEat(saaUtc,dakika=0){
  const t=((+saaUtc||0)+SAA_TOFAUTI+24)%24;
  return `${String(t).padStart(2,'0')}:${String(+dakika||0).padStart(2,'0')}`;
}

// Siku ya kalenda KWA SAA ZA TANZANIA, bila kujali seva iko wapi.
//
// Hili si jambo dogo. Vercel inakimbiza cron kwa UTC; kompyuta ya
// maendeleo inaweza kuwa kwenye saa nyingine kabisa. Tukitumia
// getDate() au getDay() moja kwa moja, "leo" inakuwa ya seva, si ya
// mfanyabiashara wa Tabora. SMS ya kila mwezi ya tarehe 1 ingetumwa
// tarehe 30 au 2 kutegemea seva iko wapi.
//
// Tunasogeza muda kwa saa tatu kisha tunasoma sehemu za UTC —
// matokeo yake ni kalenda ya Afrika Mashariki, kila mahali.
export function kalendaYaEat(wakati){
  const d=wakati instanceof Date?wakati:new Date(wakati);
  if(isNaN(d.getTime()))return null;
  const e=new Date(d.getTime()+SAA_TOFAUTI*3600e3);
  return {
    iso:   e.toISOString().slice(0,10),
    siku:  e.getUTCDay(),              // 0 = Jumapili
    tarehe:e.getUTCDate(),
    mwezi: e.getUTCMonth(),
    mwaka: e.getUTCFullYear(),
    sikuZaMwezi:new Date(Date.UTC(e.getUTCFullYear(),e.getUTCMonth()+1,0)).getUTCDate(),
  };
}

// ---------- DAFTARI LA SMS ZA MFUMO ----------
// `chanzo` ni mahali msimbo ulipo — ili mtu asitafute bure.
// `inazimika` inaonyesha kama admin anaweza kuizima bila msimbo.
export const SMS_ZA_MFUMO=[
  {
    id:'wakala_asubuhi', jina:'Uchambuzi wa asubuhi — uwakala',
    maelezo:'Muhtasari wa float, taslimu na kamisheni za jana.',
    lini:utcKwendaEat(4), ratiba:'Kila siku',
    walengwa:'Wenye maduka yenye uwakala',
    chanzo:'api/cron/wakala-asubuhi.js', inazimika:true, ufunguo:'wakala_asubuhi',
  },
  {
    id:'subscription_reminders', jina:'Ukumbusho wa malipo',
    maelezo:'Leseni inapokaribia kuisha na ikishaisha.',
    lini:utcKwendaEat(6), ratiba:'Kila siku',
    walengwa:'Maduka yanayokaribia kuisha muda',
    chanzo:'api/cron/subscription-reminders.js', inazimika:false,
  },
  {
    id:'daily_reports', jina:'Ripoti ya siku kwa mmiliki',
    maelezo:'Mauzo, faida na stock ya jana.',
    lini:utcKwendaEat(3), ratiba:'Kila siku',
    walengwa:'Wenye maduka wanaolipa',
    chanzo:'api/cron/daily-reports.js', inazimika:false,
  },
  {
    id:'mhasibu_asubuhi', jina:'Asubuhi ya mhasibu',
    maelezo:'Kazi zinazomsubiri. Haitumwi kama hakuna kazi.',
    lini:utcKwendaEat(3,40), ratiba:'Kila siku',
    walengwa:'Mhasibu',
    chanzo:'api/payments.js → mhasibu_asubuhi', inazimika:false,
  },
  {
    id:'mshahara_cron', jina:'Mshahara wa kiotomatiki',
    maelezo:'Mishahara inatumwa, kisha arifa kwa viongozi.',
    lini:utcKwendaEat(2,20), ratiba:'Kila siku (inatuma tarehe uliyoweka)',
    walengwa:'Wafanyakazi na viongozi',
    chanzo:'api/payments.js → mshahara_cron', inazimika:false,
  },
  {
    id:'sikukuu_cron', jina:'Kampeni za sikukuu',
    maelezo:'Jumbe nne za Desemba kwa wateja wa maduka.',
    lini:utcKwendaEat(5,30), ratiba:'Desemba 10, 15, 24, 31',
    walengwa:'Wateja wa maduka (wasiojiondoa)',
    chanzo:'api/payments.js → sikukuu_cron', inazimika:false,
  },
  {
    id:'matumizi_arifa', jina:'Arifa ya matumizi',
    maelezo:'Matumizi yakilipwa, viongozi wanajulishwa.',
    lini:'—', ratiba:'Matumizi yanapolipwa',
    walengwa:'Admin, mhasibu, masoko',
    chanzo:'api/payments.js → matumizi_lipa', inazimika:false,
  },
  {
    id:'tiketi_namba', jina:'Namba ya tiketi',
    maelezo:'Mtu akituma tiketi anapata namba yake.',
    lini:'—', ratiba:'Tiketi inapotumwa',
    walengwa:'Aliyetuma tiketi',
    chanzo:'src/context/AppContext.jsx', inazimika:false,
  },
  {
    id:'risiti_sms', jina:'Risiti kwa mteja',
    maelezo:'Mteja anapokea risiti baada ya kulipa.',
    lini:'—', ratiba:'Mauzo yanapokamilika',
    walengwa:'Mteja wa duka',
    chanzo:'src/pages/office — mauzo', inazimika:true, ufunguo:'sms_risiti',
  },
];

// ---------- WALENGWA ----------
// Kila kundi lina kichujio halisi juu ya jedwali la `businesses`.
// Hakuna kundi la kubuni: kila kimoja kinatumia safu zilizopo.
export const WALENGWA=[
  {id:'wote', jina:'Maduka yote', maelezo:'Kila duka lenye namba ya simu',
   chuja:()=>true},
  {id:'wanaolipa', jina:'Wanaolipa', maelezo:'Leseni hai na haijaisha',
   chuja:(b,leo)=>!!b.token_active&&tareheIpo(b.token_expiry)>leo},
  {id:'majaribio', jina:'Majaribio', maelezo:'Hawajawahi kulipa',
   chuja:b=>!b.token_active},
  {id:'wanaoisha', jina:'Wanaokaribia kuisha', maelezo:'Siku 7 zimebaki au chini',
   chuja:(b,leo)=>{const m=mwishoWa(b); return !!m&&m>leo&&(m-leo)<=7*864e5}},
  {id:'walioisha', jina:'Waliomaliza muda', maelezo:'Leseni au majaribio yameisha',
   chuja:(b,leo)=>{const m=mwishoWa(b); return !!m&&m<leo}},
  {id:'wapya', jina:'Wapya (siku 30)', maelezo:'Wamejisajili ndani ya mwezi',
   chuja:(b,leo)=>tareheIpo(b.created_at)>0&&(leo-tareheIpo(b.created_at))<30*864e5},
  {id:'wakala', jina:'Wenye uwakala', maelezo:'Huduma ya uwakala imewashwa',
   chuja:b=>!!b.wakala_enabled},
  {id:'kimya', jina:'Waliokaa kimya', maelezo:'Hawajafanya mauzo siku 14',
   chuja:(b,leo)=>{const t=tareheIpo(b.mauzo_ya_mwisho); return t>0&&(leo-t)>14*864e5}},
];

function tareheIpo(x){ if(!x)return 0; const t=new Date(x).getTime(); return isNaN(t)?0:t; }
function mwishoWa(b){ const m=tareheIpo(b.token_active?b.token_expiry:b.trial_end); return m||0; }

// Namba za simu za Tanzania zinaanza 06 au 07 baada ya msimbo wa nchi.
// Bila kukagua kiambishi, "0812345678" ingekubaliwa na SMS ikatumwa
// kwenye namba isiyopo — gharama ikilipwa bure.
export function simuSahihi(s){
  const n=String(s||'').replace(/\D/g,'');
  if(n.length===10&&/^0[67]/.test(n))return '255'+n.slice(1);
  if(n.length===12&&/^255[67]/.test(n))return n;
  if(n.length===9&&/^[67]/.test(n))return '255'+n;
  return '';
}

// Inarudisha maduka yanayostahili, bila kurudia namba moja mara mbili.
export function chaguaWalengwa(kundi,maduka=[],leo=Date.now()){
  const k=WALENGWA.find(w=>w.id===kundi);
  if(!k)return [];
  const zilizopatikana=new Set();
  const nje=[];
  for(const b of maduka){
    const simu=simuSahihi(b?.phone);
    if(!simu||zilizopatikana.has(simu))continue;
    let inafaa=false;
    try{inafaa=!!k.chuja(b,leo)}catch(_){inafaa=false}
    if(!inafaa)continue;
    zilizopatikana.add(simu);
    nje.push({...b,simu});
  }
  return nje;
}

// ---------- RATIBA ----------
export const MIZUNGUKO=[
  {id:'mara_moja', jina:'Mara moja', maelezo:'Siku moja uliyochagua'},
  {id:'kila_siku', jina:'Kila siku', maelezo:'Kila siku, saa uliyochagua'},
  {id:'kila_wiki', jina:'Kila wiki', maelezo:'Siku moja ya wiki'},
  {id:'kila_mwezi', jina:'Kila mwezi', maelezo:'Tarehe moja ya mwezi'},
];

export const SIKU_ZA_WIKI=['Jumapili','Jumatatu','Jumanne','Jumatano','Alhamisi','Ijumaa','Jumamosi'];

// Je, SMS hii inatakiwa kutumwa leo?
// `mwishoWaKutuma` ni tarehe iliyotumwa mara ya mwisho (ISO au ms) —
// inazuia kutuma mara mbili siku moja kama cron ikikimbia tena.
export function inatakiwaLeo(sms,leo=new Date(),mwishoWaKutuma=null){
  if(!sms||sms.hai===false)return false;
  const k=kalendaYaEat(leo);
  if(!k)return false;

  // Iliyotumwa leo haitumwi tena, hata cron ikikimbia mara mbili.
  if(mwishoWaKutuma){
    const m=kalendaYaEat(mwishoWaKutuma);
    if(m&&m.iso===k.iso)return false;
  }

  if(sms.mzunguko==='mara_moja'){
    if(!sms.tarehe)return false;
    return String(sms.tarehe).slice(0,10)===k.iso;
  }
  if(sms.mzunguko==='kila_siku')return true;
  if(sms.mzunguko==='kila_wiki')return k.siku===(+sms.siku_ya_wiki||0);
  if(sms.mzunguko==='kila_mwezi'){
    const t=+sms.tarehe_ya_mwezi||1;
    // Tarehe 31 kwenye mwezi wa siku 30 inatumwa siku ya mwisho,
    // badala ya kuruka mwezi mzima kimya kimya.
    return k.tarehe===Math.min(t,k.sikuZaMwezi);
  }
  return false;
}

// ---------- UJUMBE ----------
export const NAFASI=[
  {alama:'{jina}',  maelezo:'Jina la duka'},
  {alama:'{mmiliki}',maelezo:'Jina la mmiliki'},
  {alama:'{siku}',  maelezo:'Siku zilizobaki za leseni'},
  {alama:'{simu}',  maelezo:'Namba ya simu'},
];

export function jazaNafasi(maandishi,duka={},leo=Date.now()){
  const m=mwishoWa(duka);
  const siku=m?Math.max(0,Math.ceil((m-leo)/864e5)):0;
  return String(maandishi||'')
    .replace(/\{jina\}/g,duka.name||'duka lako')
    .replace(/\{mmiliki\}/g,duka.owner_name||duka.name||'')
    .replace(/\{siku\}/g,String(siku))
    .replace(/\{simu\}/g,duka.phone||'');
}

// ---------- GHARAMA ----------
// GSM-7 inaruhusu herufi 160 kwa SMS moja, 153 zikiwa nyingi.
// Herufi zisizo za GSM-7 (mfano emoji) zinabadilisha SMS kuwa
// UCS-2: 70 kwa moja, 67 zikiwa nyingi. Admin aone ukweli kabla
// hajatuma kwa maduka 400.
const GSM7=/^[A-Za-z0-9@£$¥èéùìòÇØøÅåÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà \r\n^{}\\[~\]|€]*$/;

export function vipandeVyaSms(maandishi){
  const t=String(maandishi||'');
  if(!t.length)return {herufi:0,vipande:0,aina:'GSM-7',kikomo:160};
  const niGsm=GSM7.test(t);
  const moja=niGsm?160:70, nyingi=niGsm?153:67;
  const vipande=t.length<=moja?1:Math.ceil(t.length/nyingi);
  return {herufi:t.length,vipande,aina:niGsm?'GSM-7':'UCS-2',kikomo:moja};
}

export function gharamaYa(maandishi,idadiYaWalengwa,bei=20){
  const{vipande}=vipandeVyaSms(maandishi);
  return vipande*Math.max(0,+idadiYaWalengwa||0)*Math.max(0,+bei||0);
}

// ---------- UTHIBITISHO ----------
export function thibitisha(fomu={}){
  const makosa={};
  if(!String(fomu.jina||'').trim())makosa.jina='Ipe jina ili uitambue baadaye.';
  const ujumbe=String(fomu.ujumbe||'').trim();
  if(ujumbe.length<10)makosa.ujumbe='Ujumbe ni mfupi mno (angalau herufi 10).';
  if(ujumbe.length>640)makosa.ujumbe='Ujumbe ni mrefu mno (zaidi ya SMS 4).';
  if(!WALENGWA.find(w=>w.id===fomu.walengwa))makosa.walengwa='Chagua walengwa.';
  if(!MIZUNGUKO.find(m=>m.id===fomu.mzunguko))makosa.mzunguko='Chagua ratiba.';
  if(fomu.mzunguko==='mara_moja'&&!fomu.tarehe)makosa.tarehe='Chagua tarehe.';
  if(fomu.mzunguko==='kila_wiki'){
    const s=+fomu.siku_ya_wiki;
    if(!(s>=0&&s<=6))makosa.siku_ya_wiki='Chagua siku ya wiki.';
  }
  if(fomu.mzunguko==='kila_mwezi'){
    const t=+fomu.tarehe_ya_mwezi;
    if(!(t>=1&&t<=31))makosa.tarehe_ya_mwezi='Chagua tarehe kati ya 1 na 31.';
  }
  const saa=String(fomu.saa||'');
  if(fomu.mzunguko!=='mara_moja'&&!/^\d{2}:\d{2}$/.test(saa))makosa.saa='Chagua saa.';
  return {sawa:Object.keys(makosa).length===0,makosa};
}

export const FOMU_MPYA={
  jina:'', ujumbe:'', walengwa:'wote', mzunguko:'kila_mwezi',
  tarehe:'', siku_ya_wiki:1, tarehe_ya_mwezi:1, saa:'09:00', hai:true,
};
