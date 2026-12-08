// ============================================================
// DukaLangu — MATANGAZO YA NDANI YA MFUMO
//
// Banana la matangazo linalozunguka juu ya dashibodi. Si matangazo
// ya kuuza vitu vya watu wengine — ni kumwonyesha mtumiaji kipengele
// cha DukaLangu ambacho HATUMII bado, kwa wakati ambao kinamfaa.
//
// Kanuni tatu zinazoongoza faili hili:
//
//  1. Tangazo lisilomhusu ni kero. Kila tangazo lina `onyesha(h)` —
//     halionekani kama halimfai. Mwenye uwakala haambiwi "washa
//     uwakala"; asiye na deni hahubiriwi kufuatilia madeni.
//
//  2. Kila kitufe kinaenda mahali halisi ndani ya mfumo. Kitufe
//     kisichofungua kitu ni uongo mdogo unaorudiwa kila siku.
//
//  3. Akiliondoa, linaondoka. Haliroudi tena.
//
// Hakuna nembo ya kampuni nyingine popote hapa. Michoro yote ni
// yetu — ukiweka nembo ya Vodacom au CRDB kwenye tangazo lako
// unaonyesha ushirikiano ambao si wako kuusema.
// ============================================================

// ---------- MICHORO (SVG, viewBox 0 0 64 64) ----------
export const MICHORO={
  zawadi:'<rect x="9" y="28" width="46" height="28" rx="3" fill="#fff" opacity=".95"/><rect x="6" y="21" width="52" height="10" rx="3" fill="#fff"/><rect x="27" y="21" width="10" height="35" fill="#F2B705"/><path d="M32 21c-7 0-12-3-12-7 0-4 6-5 8-1l4 7 4-7c2-4 8-3 8 1 0 4-5 7-12 7z" fill="#F2B705"/><path d="M52 4l1.9 4.3L58 10l-4.1 1.7L52 16l-1.9-4.3L46 10l4.1-1.7z" fill="#fff" opacity=".92"/>',
  risiti:'<rect x="16" y="8" width="32" height="44" rx="4" fill="#fff" opacity=".95"/><path d="M16 52l4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4V8H16z" fill="#fff" opacity=".95"/><rect x="22" y="18" width="20" height="3" rx="1.5" fill="#334155"/><rect x="22" y="26" width="14" height="3" rx="1.5" fill="#334155" opacity=".6"/><rect x="22" y="34" width="18" height="3" rx="1.5" fill="#334155" opacity=".6"/><circle cx="48" cy="48" r="11" fill="#F2B705"/><path d="M43 48l3.5 3.5L54 44" stroke="#17231D" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  deni:'<circle cx="26" cy="22" r="10" fill="#fff" opacity=".95"/><path d="M8 54c0-10 8-16 18-16s18 6 18 16z" fill="#fff" opacity=".8"/><circle cx="50" cy="42" r="13" fill="#F2B705"/><path d="M50 35v9" stroke="#17231D" stroke-width="3.2" stroke-linecap="round"/><circle cx="50" cy="49" r="2" fill="#17231D"/>',
  faida:'<rect x="10" y="38" width="10" height="18" rx="2" fill="#fff" opacity=".8"/><rect x="26" y="28" width="10" height="28" rx="2" fill="#fff" opacity=".9"/><rect x="42" y="16" width="10" height="40" rx="2" fill="#F2B705"/><path d="M10 26l14-8 10 6 18-14" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  sms:'<rect x="8" y="14" width="48" height="32" rx="6" fill="#fff" opacity=".95"/><path d="M20 46l-4 10 12-10z" fill="#fff" opacity=".95"/><rect x="16" y="23" width="32" height="3.4" rx="1.7" fill="#334155"/><rect x="16" y="31" width="22" height="3.4" rx="1.7" fill="#334155" opacity=".55"/><circle cx="52" cy="16" r="8" fill="#F2B705"/>',
  // Kibanda cha wakala: ubao wa juu, dirisha la huduma, ukanda wa
  // rangi za watoa huduma chini — umbo halisi, bila nembo za watu.
  uwakala:'<rect x="25" y="4" width="14" height="5" rx="1" fill="#17231D" opacity=".5"/><rect x="6" y="10" width="52" height="11" rx="2" fill="#ffffff"/><rect x="9" y="13.5" width="46" height="4.5" rx="1.2" fill="#C2412D"/><rect x="7" y="21" width="50" height="32" rx="2" fill="#C2412D"/><rect x="7" y="21" width="7" height="32" fill="#1D5B8E"/><path d="M16 27h40l3-5H13z" fill="#ffffff" opacity=".88"/><rect x="20" y="29" width="29" height="13" rx="1.5" fill="#ffffff"/><rect x="7" y="45" width="50" height="8" fill="#ffffff"/><rect x="10" y="46.5" width="10" height="5" rx="1" fill="#C2412D"/><rect x="22" y="46.5" width="10" height="5" rx="1" fill="#1D5B8E"/><rect x="34" y="46.5" width="10" height="5" rx="1" fill="#C2412D"/><rect x="46" y="46.5" width="8" height="5" rx="1" fill="#E8761A"/><rect x="4" y="53" width="56" height="4" rx="1.5" fill="#ffffff" opacity=".65"/>',
  float:'<rect x="6" y="11" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".96"/><circle cx="11.5" cy="15.5" r="2.6" fill="#334155"/><rect x="6" y="23" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".8"/><circle cx="11.5" cy="27.5" r="2.6" fill="#334155"/><rect x="6" y="35" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".64"/><circle cx="11.5" cy="39.5" r="2.6" fill="#334155"/><rect x="6" y="47" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".5"/><circle cx="11.5" cy="51.5" r="2.6" fill="#334155"/><circle cx="49" cy="43" r="13" fill="#F2B705"/><path d="M49 34v18M43 40h12M43 46h12" stroke="#17231D" stroke-width="2.8" stroke-linecap="round"/>',
  shtuko:'<circle cx="30" cy="34" r="20" fill="none" stroke="#fff" stroke-width="4" opacity=".92"/><path d="M30 21v13l9 5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="14" r="10" fill="#F2B705"/><path d="M52 9v6" stroke="#17231D" stroke-width="2.8" stroke-linecap="round"/><circle cx="52" cy="18.6" r="1.8" fill="#17231D"/>',
  funga:'<rect x="12" y="28" width="40" height="28" rx="5" fill="#fff" opacity=".95"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="32" cy="40" r="4.5" fill="#334155"/><rect x="30" y="42" width="4" height="8" rx="2" fill="#334155"/>',
  gharama:'<path d="M14 12h36l-4 44H18z" fill="#fff" opacity=".92"/><rect x="22" y="23" width="20" height="3" rx="1.5" fill="#334155"/><rect x="22" y="31" width="14" height="3" rx="1.5" fill="#334155" opacity=".6"/><rect x="22" y="39" width="17" height="3" rx="1.5" fill="#334155" opacity=".6"/><circle cx="49" cy="49" r="11" fill="#F2B705"/><path d="M44 49h10" stroke="#17231D" stroke-width="3" stroke-linecap="round"/>',
  ripoti:'<rect x="12" y="10" width="40" height="46" rx="5" fill="#fff" opacity=".95"/><rect x="20" y="19" width="24" height="3.4" rx="1.7" fill="#334155"/><rect x="20" y="28" width="16" height="3.4" rx="1.7" fill="#334155" opacity=".55"/><rect x="20" y="37" width="10" height="11" rx="2" fill="#F2B705"/><rect x="34" y="33" width="10" height="15" rx="2" fill="#334155" opacity=".75"/>',
  // Lebo ya bei yenye alama ya swali: bidhaa haijulikani ilinunuliwa bei gani
  bei:'<path d="M6 32L32 6h22a4 4 0 0 1 4 4v22L32 58z" fill="#ffffff" opacity=".95"/><circle cx="46" cy="18" r="5" fill="#334155"/><circle cx="26" cy="38" r="13" fill="#F2B705"/><path d="M22.5 34.5a3.6 3.6 0 1 1 3.9 3.6v2.4" stroke="#17231D" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="26.4" cy="45" r="1.9" fill="#17231D"/>',
  // Float yenye onyo: laini zilezile, lakini alama ya hatari badala ya kuongeza
  float_onyo:'<rect x="6" y="11" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".96"/><circle cx="11.5" cy="15.5" r="2.6" fill="#334155"/><rect x="6" y="23" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".74"/><circle cx="11.5" cy="27.5" r="2.6" fill="#334155"/><rect x="6" y="35" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".5"/><circle cx="11.5" cy="39.5" r="2.6" fill="#334155"/><rect x="6" y="47" width="34" height="9" rx="4.5" fill="#ffffff" opacity=".28"/><circle cx="11.5" cy="51.5" r="2.6" fill="#334155" opacity=".6"/><circle cx="49" cy="43" r="13" fill="#F2B705"/><path d="M49 36v8" stroke="#17231D" stroke-width="3.2" stroke-linecap="round"/><circle cx="49" cy="49.5" r="2" fill="#17231D"/>',
  // Oda: karatasi yenye orodha na alama ya kutimiza
  oda:'<rect x="13" y="8" width="38" height="48" rx="5" fill="#ffffff" opacity=".95"/><rect x="24" y="4" width="16" height="8" rx="2.5" fill="#334155"/><rect x="21" y="22" width="22" height="3.2" rx="1.6" fill="#334155" opacity=".6"/><rect x="21" y="31" width="16" height="3.2" rx="1.6" fill="#334155" opacity=".6"/><rect x="21" y="40" width="19" height="3.2" rx="1.6" fill="#334155" opacity=".6"/><circle cx="48" cy="46" r="12" fill="#F2B705"/><path d="M43 46l3.4 3.4L54 42" stroke="#17231D" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
};

// ---------- MSIMU ----------
// Desemba 1 hadi Januari 2. Tangazo la Krismasi mwezi Machi ni
// ushahidi kwamba hakuna anayeangalia mfumo huu.
export function niMsimuWaSikukuu(tarehe=new Date()){
  const d=tarehe instanceof Date?tarehe:new Date(tarehe);
  if(isNaN(d.getTime()))return false;
  const m=d.getMonth(), t=d.getDate();
  return m===11 || (m===0 && t<=2);
}

// ---------- MATANGAZO ----------
// `nenda` ni id ya ukurasa (ile ile inayotumika kwenye menyu).
// `kitendo` ni kwa yasiyo na ukurasa — mf. kuomba huduma kwa tiketi.
//
// MUHIMU: `vyeo` lazima vilingane na vyeo vinavyoruhusiwa kufungua
// `nenda`. Kurasa kadhaa (products, wakala_laini, wakala_ripoti) ni za
// mwenye duka pekee — tangazo lake likimfikia muuzaji, kitufe
// kinafungua ukurasa mtupu. Jedwali la KURASA chini linalinda hili,
// na jaribio linathibitisha kila wakati.
// Nani anaruhusiwa kufungua ukurasa gani. Inatoka App.jsx — kurasa
// zenye `role==='office'?<X/>:null` ni za mwenye duka pekee.
export const KURASA={
  products:      ['office'],
  purchases:     ['office'],
  product_profit:['office'],
  sms:           ['office'],
  customers:     ['office','employee'],
  orders:        ['office','employee'],
  expenses:      ['office','employee'],
  wakala:        ['office'],
  wakala_laini:  ['office'],
  wakala_ripoti: ['office'],
  wakala_funga:  ['office','employee'],
  wakala_gharama:['office','employee'],
  wakala_rekodi: ['office','employee'],
};

export const MATANGAZO=[
  // ===== MWENYE DUKA =====
  {
    id:'uwakala', uzito:85, mpya:true, vyeo:['office'],
    kuu:'Simamia uwakala wa PayPoint',
    ndogo:'Float, taslimu na kamisheni sasa vinakaa ndani ya DukaLangu.',
    kitufe:'Niwashie uwakala', kitendo:'omba_wakala',
    a:'#7A3E9D', b:'#3F1E55', m:'uwakala',
    onyesha:h=>!h.wakalaOn,
  },
  {
    id:'sikukuu', uzito:80, vyeo:['office'],
    kuu:'Msimu wa sikukuu umeanza',
    ndogo:'Angalia bidhaa zinazokaribia kuisha kabla ya wiki ya Krismasi.',
    kitufe:'Ona zinazoisha', nenda:'products',
    a:'#C2412D', b:'#8E2F20', m:'zawadi',
    onyesha:h=>h.msimu&&h.bidhaa>0,
  },
  {
    id:'risiti', uzito:55, vyeo:['office'],
    kuu:'Risiti kwa SMS',
    ndogo:'Mteja apokee risiti kwenye simu yake mara tu baada ya kulipa.',
    kitufe:'Washa sasa', nenda:'sms',
    a:'#3F3D9E', b:'#24225F', m:'risiti',
    onyesha:h=>h.mauzo>=5,
  },
  {
    id:'deni', uzito:90, vyeo:['office'],
    kuu:'Fuatilia madeni',
    ndogo:'Jua nani anadaiwa nini, na mkumbushe kwa SMS bila kupiga simu.',
    kitufe:'Ona madeni', nenda:'customers',
    a:'#B45309', b:'#7C3908', m:'deni',
    onyesha:h=>h.deni>0,
  },
  {
    id:'faida', uzito:50, vyeo:['office'],
    kuu:'Faida kwa kila bidhaa',
    ndogo:'Jua inayokuingizia, na inayokula nafasi ya rafu bila faida.',
    kitufe:'Ona uchambuzi', nenda:'product_profit',
    a:'#BE3455', b:'#7A1C38', m:'faida',
    onyesha:h=>h.bidhaa>=5&&h.mauzo>=10,
  },
  {
    id:'bando', uzito:60, vyeo:['office'],
    kuu:'Bando la SMS',
    ndogo:'Nunua bando ili risiti na ukumbusho visikatike katikati ya mwezi.',
    kitufe:'Nunua bando', nenda:'sms',
    a:'#1D5B8E', b:'#133D60', m:'sms',
    onyesha:h=>h.mauzo>=10,
  },
  // Bila bei ya kununua, faida yote unayoiona ni uongo. Hili ndilo
  // tangazo muhimu kuliko yote — ndiyo maana halina sharti la mauzo.
  {
    id:'bei_kununua', uzito:100, vyeo:['office'],
    kuu:'Bidhaa bila bei ya kununua',
    ndogo:'Faida haiwezi kuhesabiwa bila bei uliyonunulia. Ziongeze.',
    kitufe:'Weka bei', nenda:'purchases',
    a:'#0E7490', b:'#07475A', m:'bei',
    onyesha:h=>h.bilaBei>0,
  },
  {
    id:'oda', uzito:30, vyeo:['office','employee'],
    kuu:'Pokea oda za wateja',
    ndogo:'Mteja aagize leo, achukue kesho — bila kuandika kwenye karatasi.',
    kitufe:'Fungua oda', nenda:'orders',
    a:'#0F766E', b:'#07443F', m:'oda',
    onyesha:h=>h.mauzo>=20,
  },

  // ===== WAKALA WA PESA =====
  {
    id:'wk_sikukuu', uzito:82, vyeo:['office'],
    kuu:'Sikukuu: float inaisha haraka',
    ndogo:'Ongeza mapema. Wiki ya Krismasi watu wanatoa pesa mara mbili ya kawaida.',
    kitufe:'Ona laini zako', nenda:'wakala_laini',
    a:'#C2412D', b:'#8E2F20', m:'float_onyo',
    onyesha:h=>h.wakalaOn&&h.msimu,
  },
  {
    id:'wk_float', uzito:48, vyeo:['office'],
    kuu:'Kila laini na float yake',
    ndogo:'Kila mtandao unahesabiwa peke yake — float yake, kamisheni yake.',
    kitufe:'Panga laini', nenda:'wakala_laini',
    a:'#0E7490', b:'#07475A', m:'float',
    onyesha:h=>h.wakalaOn,
  },
  {
    id:'wk_shtuko', uzito:40, vyeo:['office'],
    kuu:'Hesabu ya kushtukiza',
    ndogo:'Bonyeza ukiwa popote. Wakala anahesabu float na taslimu sasa hivi.',
    kitufe:'Jaribu sasa', nenda:'wakala',
    a:'#7A3E9D', b:'#4E2566', m:'shtuko',
    onyesha:h=>h.wakalaOn,
  },
  {
    id:'wk_funga', uzito:70, vyeo:['office','employee'],
    kuu:'Funga siku kwa uhakika',
    ndogo:'Tofauti kati ya ulichonacho na kinachotakiwa inajionyesha yenyewe.',
    kitufe:'Funga siku', nenda:'wakala_funga',
    a:'#1D5B8E', b:'#133D60', m:'funga',
    onyesha:h=>h.wakalaOn,
  },
  {
    id:'wk_gharama', uzito:45, vyeo:['office','employee'],
    kuu:'Gharama za uwakala',
    ndogo:'Vocha, usafiri, kodi ya kibanda — zitolewe kabla ya kuhesabu faida.',
    kitufe:'Andika gharama', nenda:'wakala_gharama',
    a:'#B45309', b:'#7C3908', m:'gharama',
    onyesha:h=>h.wakalaOn,
  },
  {
    id:'wk_ripoti', uzito:38, vyeo:['office'],
    kuu:'Ripoti ya uwakala',
    ndogo:'Kamisheni, miamala na faida halisi ya wiki kwa mtazamo mmoja.',
    kitufe:'Ona ripoti', nenda:'wakala_ripoti',
    a:'#3F3D9E', b:'#24225F', m:'ripoti',
    onyesha:h=>h.wakalaOn,
  },
];

// ---------- UCHAGUZI ----------
// `hali` ni hali halisi ya mtumiaji sasa hivi. Chaguo-msingi ni
// hali tupu ili tangazo lolote lisijionyeshe kwa bahati mbaya.
export function haliYaMtumiaji(x={}){
  return {
    cheo:   x.cheo||'office',
    wakalaOn:!!x.wakalaOn,
    deni:   Math.max(0,+x.deni||0),
    bidhaa: Math.max(0,+x.bidhaa||0),
    bilaBei:Math.max(0,+x.bilaBei||0),   // bidhaa zisizo na bei ya kununua
    mauzo:  Math.max(0,+x.mauzo||0),
    msimu:  x.msimu===undefined?niMsimuWaSikukuu():!!x.msimu,
  };
}

// Banana linaloonyesha matangazo 13 halisomwi na mtu. Sekunde 5 kila
// moja ni zaidi ya dakika — mtumiaji atakuwa ameshaondoka. Tunachukua
// machache yenye uzito mkubwa, na mengine yatakuja yale yakishughulikiwa.
export const KIKOMO=5;

export function yanayofaa(hali,zilizofichwa=[],kikomo=KIKOMO){
  const h=haliYaMtumiaji(hali);
  const kuficha=new Set(zilizofichwa||[]);
  const yote=MATANGAZO.filter(t=>{
    if(kuficha.has(t.id))return false;
    if(!t.vyeo.includes(h.cheo))return false;
    try{return !!t.onyesha(h)}catch(_){return false}
  });
  // Uzito mkubwa kwanza; yenye uzito sawa zinabaki kwa mpangilio wa orodha.
  const n=Math.max(0,+kikomo||0);
  return yote
    .map((t,i)=>({t,i}))
    .sort((a,b)=>(b.t.uzito-a.t.uzito)||(a.i-b.i))
    .slice(0,n||yote.length)
    .map(x=>x.t);
}

// ---------- KUFICHA ----------
// Kila mtumiaji na orodha yake. Bila `uid` hatuhifadhi kitu —
// bora tangazo lirudi kuliko kuficha la mtu mwingine.
export const FUNGUO='dl_matangazo_yaliyofichwa';

export function funguoLa(uid){ return uid?`${FUNGUO}:${uid}`:''; }

export function soma(hifadhi,uid){
  const k=funguoLa(uid); if(!k||!hifadhi)return [];
  try{
    const v=JSON.parse(hifadhi.getItem(k)||'[]');
    return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];
  }catch(_){return []}
}

export function ficha(hifadhi,uid,id){
  const k=funguoLa(uid); if(!k||!hifadhi||!id)return soma(hifadhi,uid);
  const sasa=soma(hifadhi,uid);
  if(sasa.includes(id))return sasa;
  const mpya=[...sasa,id];
  try{hifadhi.setItem(k,JSON.stringify(mpya))}catch(_){}
  return mpya;
}

// ---------- MZUNGUKO ----------
export function ifuatayo(sasa,jumla){
  if(!Number.isFinite(jumla)||jumla<=0)return 0;
  const i=Number.isFinite(sasa)?sasa:0;
  return ((i+1)%jumla+jumla)%jumla;
}

export const MUDA_WA_KUBADILI=5000;
