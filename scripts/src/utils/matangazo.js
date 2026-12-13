// ============================================================
// DukaLangu — MATANGAZO YA NDANI YA MFUMO
//
// Banana la matangazo linalozunguka juu ya dashibodi. Si matangazo
// ya kuuza vitu vya watu wengine — ni kumwonyesha mtumiaji kipengele
// cha DukaLangu ambacho HATUMII bado, kwa wakati ambao kinamfaa.
//
// Kanuni tatu zinazoongoza faili hili:
//
//  1. KILA MTUMIAJI ANAONA KILA TANGAZO. Hata kama hatumii huduma
//     hiyo bado — ndiyo njia pekee ya kuijua. Hakuna kuchuja, na
//     hakuna kufuta kadi.
//
//  2. Kila kitufe kinaenda mahali halisi ndani ya mfumo. Kitufe
//     kisichofungua kitu ni uongo mdogo unaorudiwa kila siku.
//     Kurasa ambazo cheo fulani hakiruhusiwi kuzifungua hazipati
//     kitufe — zinapata maelezo mafupi badala yake.
//
//  3. Matangazo ya msimu yanapanda juu msimu wake ukifika, na
//     yanashuka chini ukiisha. Hayafichwi.
//
// Hakuna nembo ya kampuni nyingine popote hapa. Michoro yote ni
// yetu — ukiweka nembo ya Vodacom au CRDB kwenye tangazo lako
// unaonyesha ushirikiano ambao si wako kuusema.
// ============================================================

// ---------- MICHORO (SVG, viewBox 0 0 130 104) ----------
// Duara mbili za nyuma huchorwa na Matangazo.jsx, si hapa — hivyo
// kila mchoro unabaki na somo lake pekee na kivuli chake, na zote
// zinalingana bila kurudia msimbo uleule mara 14.
export const MICHORO={

uwakala:`<ellipse cx="66" cy="95" rx="44" ry="5" fill="#000" opacity=".3"/>
<rect x="28" y="78" width="78" height="16" rx="1.6" fill="#8E2F20"/>
<rect x="28" y="36" width="78" height="43" rx="1.6" fill="#C2412D"/>
<rect x="28" y="36" width="10" height="43" fill="#1D5B8E"/>
<rect x="22" y="22" width="90" height="15" rx="2.4" fill="#fff"/>
<rect x="26" y="26" width="82" height="7" rx="2" fill="#C2412D" opacity=".9"/>
<path d="M39 47h66l7-10H31z" fill="#fff" opacity=".93"/>
<rect x="46" y="50" width="46" height="20" rx="1.6" fill="#190A2A" opacity=".62"/>
<rect x="46" y="50" width="46" height="20" rx="1.6" fill="none" stroke="#fff" stroke-width="2"/>
<circle cx="60" cy="59" r="4.6" fill="#F2B705"/><path d="M53 70c0-4.4 3.2-7 7-7s7 2.6 7 7z" fill="#F2B705"/>
<rect x="28" y="70" width="78" height="8" fill="#fff"/>
<rect x="31" y="72" width="15" height="4.2" rx="1.2" fill="#C2412D"/>
<rect x="48" y="72" width="15" height="4.2" rx="1.2" fill="#1D5B8E"/>
<rect x="65" y="72" width="15" height="4.2" rx="1.2" fill="#E8761A"/>
<rect x="82" y="72" width="12" height="4.2" rx="1.2" fill="#0E7490"/>
<rect x="65" y="15" width="3.2" height="8" fill="#190A2A" opacity=".5"/>`,

deni:`<ellipse cx="62" cy="94" rx="44" ry="5" fill="#000" opacity=".28"/>
<path d="M16 86V48c11-4.6 22-4.6 31 0v38c-9-4.6-20-4.6-31 0z" fill="#fff"/>
<path d="M78 86V48c-11-4.6-22-4.6-31 0v38c9-4.6 20-4.6 31 0z" fill="#E6EDE9"/>
<path d="M47 48v38" stroke="#C3D1CA" stroke-width="1.8"/>
<g stroke="#9DB0A6" stroke-width="2" stroke-linecap="round"><path d="M22 58h19M22 65h14M22 72h17"/><path d="M54 58h19M54 65h16"/></g>
<rect x="54" y="70" width="15" height="4.4" rx="2.2" fill="#C2412D"/>
<g transform="translate(76,54)">
<ellipse cx="16" cy="34" rx="16" ry="5.6" fill="#B8870B"/>
<rect x="0" y="25" width="32" height="9" fill="#D9A514"/><ellipse cx="16" cy="25" rx="16" ry="5.6" fill="#F2B705"/>
<rect x="0" y="16" width="32" height="9" fill="#D9A514"/><ellipse cx="16" cy="16" rx="16" ry="5.6" fill="#F2B705"/>
<rect x="0" y="7" width="32" height="9" fill="#D9A514"/><ellipse cx="16" cy="7" rx="16" ry="5.6" fill="#F2B705"/>
<ellipse cx="16" cy="7" rx="7.6" ry="2.6" fill="#17231D" opacity=".16"/></g>
<g transform="translate(82,10)"><circle cx="14" cy="14" r="14" fill="#fff"/>
<path d="M14 5.6c-3.7 0-6 2.6-6 6v3.7L6 18.6h16L20 15.3v-3.7c0-3.4-2.3-6-6-6z" fill="#C2412D"/>
<path d="M11.8 20.4a2.2 2.2 0 0 0 4.4 0" fill="#C2412D"/></g>`,

bei:`<ellipse cx="60" cy="96" rx="40" ry="5" fill="#000" opacity=".28"/>
<path d="M24 54l36-14 36 14v33l-36 13-36-13z" fill="#C98A4B"/>
<path d="M60 40l36 14-36 13-36-13z" fill="#E0A869"/>
<path d="M60 67v33l36-13V54z" fill="#A86F38"/>
<rect x="51" y="60" width="18" height="5" rx="1.6" fill="#8C5A2B" opacity=".55"/>
<g transform="rotate(-16 92 44)">
<path d="M76 30h30a4.6 4.6 0 0 1 4.6 4.6v18.8A4.6 4.6 0 0 1 106 58H76L64 44z" fill="#fff"/>
<circle cx="72" cy="44" r="3.6" fill="#107A8C"/>
<text x="92" y="52" font-family="Inter,sans-serif" font-size="20" font-weight="900" fill="#107A8C" text-anchor="middle">?</text></g>
<path d="M72 32c-4-4-9-5.6-15-5.6" stroke="#F2B705" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,

zawadi:`<path d="M106 10l3.4 7.6L117 21l-7.6 3.4L106 32l-3.4-7.6L95 21l7.6-3.4z" fill="#F2B705"/>
<circle cx="22" cy="20" r="2.2" fill="#fff" opacity=".45"/><circle cx="84" cy="9" r="1.6" fill="#fff" opacity=".4"/>
<ellipse cx="62" cy="94" rx="44" ry="5" fill="#000" opacity=".26"/>
<rect x="14" y="74" width="100" height="5.4" rx="1.6" fill="#F3F7F5"/>
<rect x="14" y="79.4" width="100" height="3" fill="#000" opacity=".2"/>
<rect x="20" y="54" width="15" height="20" rx="1.6" fill="#F2B705"/><rect x="23" y="58" width="9" height="3.6" rx="1" fill="#fff" opacity=".6"/>
<rect x="39" y="48" width="12" height="26" rx="1.6" fill="#F3F7F5"/><rect x="42" y="53" width="7" height="3.6" rx="1" fill="#C2412D" opacity=".5"/>
<rect x="55" y="57" width="16" height="17" rx="1.6" fill="#0E7490"/><rect x="59" y="61" width="9" height="3.6" rx="1" fill="#fff" opacity=".55"/>
<rect x="76" y="58" width="17" height="16" rx="1.6" fill="#17231D" opacity=".22" stroke="#F2B705" stroke-width="1.6" stroke-dasharray="3.2 2.8"/>
<g transform="translate(78,82)"><rect x="0" y="4.4" width="25" height="12" rx="1.8" fill="#fff"/>
<rect x="0" y="1" width="25" height="5" rx="1.6" fill="#F2B705"/><rect x="9.5" y="1" width="6" height="15.4" fill="#C2412D"/>
<path d="M12.5 1C9 1 6.6-.4 6.6-2.5c0-2 2.9-2.6 4-.6L12.5 1l1.9-4.1c1.1-2 4-1.4 4 .6C18.4-.4 16 1 12.5 1z" fill="#C2412D"/></g>
<rect x="22" y="84" width="12" height="14" rx="1.6" fill="#F3F7F5"/>
<rect x="38" y="80" width="14" height="18" rx="1.6" fill="#F2B705"/>
<rect x="56" y="86" width="13" height="12" rx="1.6" fill="#F3F7F5" opacity=".75"/>`,

// Risiti ndefu ikitoka kwenye mashine, na kiputo cha ujumbe
risiti:`<ellipse cx="58" cy="96" rx="38" ry="5" fill="#000" opacity=".28"/>
<path d="M34 30h48v58l-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5z" fill="#fff"/>
<g stroke="#9DB0A6" stroke-width="2.4" stroke-linecap="round">
<path d="M42 42h26M42 51h18M42 60h22"/></g>
<rect x="42" y="68" width="30" height="5" rx="2.5" fill="#107A8C" opacity=".35"/>
<rect x="26" y="78" width="64" height="16" rx="3" fill="#CBD8D1"/>
<rect x="26" y="78" width="64" height="7" rx="3" fill="#E6EDE9"/>
<rect x="32" y="22" width="52" height="9" rx="2.5" fill="#9DB0A6"/>
<g transform="translate(78,12)">
<path d="M4 0h38a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H16l-9 8 1.6-8H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill="#F2B705"/>
<path d="M10 11l6.5 6.5L31 4" stroke="#17231D" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,

// Nguzo zinazopanda na mshale
faida:`<ellipse cx="62" cy="94" rx="42" ry="5" fill="#000" opacity=".26"/>
<rect x="20" y="88" width="88" height="3.4" rx="1.7" fill="#fff" opacity=".45"/>
<rect x="24" y="66" width="16" height="22" rx="2" fill="#fff" opacity=".4"/>
<rect x="45" y="56" width="16" height="32" rx="2" fill="#fff" opacity=".6"/>
<rect x="66" y="44" width="16" height="44" rx="2" fill="#fff" opacity=".82"/>
<rect x="87" y="28" width="16" height="60" rx="2" fill="#F2B705"/>
<path d="M26 44l20-8 18 6 30-24" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M84 16h12v12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="46" cy="36" r="3.4" fill="#fff"/><circle cx="64" cy="42" r="3.4" fill="#fff"/>`,

// Bahasha zinazoruka na alama ya kuongeza
sms:`<ellipse cx="60" cy="94" rx="40" ry="5" fill="#000" opacity=".26"/>
<g opacity=".4"><rect x="16" y="50" width="48" height="32" rx="3" fill="#fff"/>
<path d="M16 54l24 16 24-16" stroke="#9DB0A6" stroke-width="2.6" fill="none"/></g>
<g opacity=".7" transform="translate(10,-8)"><rect x="16" y="50" width="48" height="32" rx="3" fill="#fff"/>
<path d="M16 54l24 16 24-16" stroke="#9DB0A6" stroke-width="2.6" fill="none"/></g>
<g transform="translate(22,-24)"><rect x="16" y="50" width="48" height="32" rx="3" fill="#fff"/>
<path d="M16 54l24 16 24-16" stroke="#107A8C" stroke-width="2.6" fill="none"/></g>
<g transform="translate(80,56)"><circle cx="20" cy="20" r="20" fill="#F2B705"/>
<path d="M20 9v22M9 20h22" stroke="#17231D" stroke-width="4.4" stroke-linecap="round"/></g>`,

// Karatasi ya oda yenye tiki, na kasha dogo
oda:`<ellipse cx="58" cy="95" rx="40" ry="5" fill="#000" opacity=".28"/>
<rect x="22" y="20" width="56" height="70" rx="4" fill="#fff"/>
<rect x="38" y="14" width="24" height="11" rx="3" fill="#9DB0A6"/>
<g stroke="#9DB0A6" stroke-width="2.4" stroke-linecap="round"><path d="M32 40h30M32 52h22M32 64h26"/></g>
<circle cx="34" cy="76" r="4.4" fill="#F2B705"/>
<g transform="translate(70,48)">
<path d="M0 14l20-8 20 8v22l-20 8-20-8z" fill="#C98A4B"/>
<path d="M20 6l20 8-20 8L0 14z" fill="#E0A869"/>
<path d="M20 22v22l20-8V14z" fill="#A86F38"/></g>
<g transform="translate(76,8)"><circle cx="15" cy="15" r="15" fill="#F2B705"/>
<path d="M8 15l5 5 9-10" stroke="#17231D" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,

// Kipimo cha float kinachoisha, na nyota ya msimu
float_onyo:`<path d="M108 12l3.2 7.2L118.4 22l-7.2 3.2L108 32l-3.2-6.8L97.6 22l7.2-2.8z" fill="#F2B705"/>
<ellipse cx="58" cy="94" rx="40" ry="5" fill="#000" opacity=".26"/>
<rect x="18" y="38" width="76" height="34" rx="7" fill="#fff"/>
<rect x="94" y="48" width="7" height="14" rx="2.4" fill="#fff" opacity=".8"/>
<rect x="24" y="44" width="16" height="22" rx="3" fill="#C2412D"/>
<rect x="43" y="44" width="16" height="22" rx="3" fill="#E6EDE9"/>
<rect x="62" y="44" width="16" height="22" rx="3" fill="#E6EDE9"/>
<path d="M58 78v12M52 85l6 6 6-6" stroke="#F2B705" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<g transform="translate(84,66)"><circle cx="15" cy="15" r="15" fill="#C2412D"/>
<path d="M15 7v9" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="15" cy="21.5" r="2.2" fill="#fff"/></g>`,

// Laini nne, kila moja na alama yake, pamoja na sarafu
float:`<ellipse cx="60" cy="95" rx="42" ry="5" fill="#000" opacity=".26"/>
<rect x="12" y="20" width="62" height="14" rx="7" fill="#fff"/><circle cx="21" cy="27" r="4" fill="#C2412D"/>
<rect x="12" y="38" width="62" height="14" rx="7" fill="#fff" opacity=".88"/><circle cx="21" cy="45" r="4" fill="#1D5B8E"/>
<rect x="12" y="56" width="62" height="14" rx="7" fill="#fff" opacity=".74"/><circle cx="21" cy="63" r="4" fill="#E8761A"/>
<rect x="12" y="74" width="62" height="14" rx="7" fill="#fff" opacity=".6"/><circle cx="21" cy="81" r="4" fill="#0E7490"/>
<g stroke="#9DB0A6" stroke-width="2.6" stroke-linecap="round" opacity=".55">
<path d="M31 27h22M31 45h18M31 63h20M31 81h15"/></g>
<g transform="translate(74,42)">
<ellipse cx="18" cy="36" rx="18" ry="6.2" fill="#B8870B"/>
<rect x="0" y="26" width="36" height="10" fill="#D9A514"/><ellipse cx="18" cy="26" rx="18" ry="6.2" fill="#F2B705"/>
<rect x="0" y="16" width="36" height="10" fill="#D9A514"/><ellipse cx="18" cy="16" rx="18" ry="6.2" fill="#F2B705"/>
<ellipse cx="18" cy="16" rx="8.4" ry="2.9" fill="#17231D" opacity=".16"/></g>`,

// Saa ya kengele na noti za kuhesabu
shtuko:`<ellipse cx="58" cy="95" rx="40" ry="5" fill="#000" opacity=".28"/>
<rect x="20" y="62" width="58" height="26" rx="3" fill="#F2B705"/>
<rect x="26" y="56" width="58" height="26" rx="3" fill="#FFD147"/>
<rect x="32" y="50" width="58" height="26" rx="3" fill="#fff"/>
<circle cx="61" cy="63" r="8" fill="#F2B705"/>
<g transform="translate(26,6)">
<path d="M12 10l-6-5M52 10l6-5" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="32" cy="27" r="22" fill="#fff"/><circle cx="32" cy="27" r="17" fill="none" stroke="#9DB0A6" stroke-width="2"/>
<path d="M32 15v12l8 5" stroke="#17231D" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M14 8a9 9 0 0 1 13 0M37 8a9 9 0 0 1 13 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,

// Kufuli iliyofungwa na alama ya kukamilika
funga:`<ellipse cx="62" cy="95" rx="38" ry="5" fill="#000" opacity=".28"/>
<path d="M44 48V34a18 18 0 0 1 36 0v14" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
<rect x="30" y="46" width="64" height="46" rx="7" fill="#fff"/>
<circle cx="62" cy="64" r="7" fill="#17231D" opacity=".7"/>
<rect x="59" y="68" width="6" height="12" rx="3" fill="#17231D" opacity=".7"/>
<g transform="translate(84,56)"><circle cx="15" cy="15" r="15" fill="#F2B705"/>
<path d="M8 15l5 5 9-10" stroke="#17231D" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,

// Ankara yenye alama ya kutoa, na sarafu
gharama:`<ellipse cx="58" cy="95" rx="38" ry="5" fill="#000" opacity=".28"/>
<path d="M24 16h50l-5 72H29z" fill="#fff"/>
<g stroke="#9DB0A6" stroke-width="2.4" stroke-linecap="round"><path d="M34 32h30M34 43h22M34 54h26"/></g>
<rect x="34" y="64" width="24" height="5" rx="2.5" fill="#C2412D" opacity=".5"/>
<g transform="translate(70,36)">
<ellipse cx="16" cy="30" rx="16" ry="5.6" fill="#B8870B"/>
<rect x="0" y="21" width="32" height="9" fill="#D9A514"/><ellipse cx="16" cy="21" rx="16" ry="5.6" fill="#F2B705"/>
<ellipse cx="16" cy="21" rx="7.6" ry="2.6" fill="#17231D" opacity=".16"/></g>
<g transform="translate(76,6)"><circle cx="15" cy="15" r="15" fill="#C2412D"/>
<path d="M8 15h14" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></g>`,

// Karatasi ya ripoti yenye chati na kalamu
ripoti:`<ellipse cx="58" cy="95" rx="40" ry="5" fill="#000" opacity=".28"/>
<rect x="22" y="14" width="60" height="76" rx="5" fill="#fff"/>
<g stroke="#9DB0A6" stroke-width="2.4" stroke-linecap="round"><path d="M32 28h34M32 38h24"/></g>
<rect x="32" y="62" width="11" height="18" rx="2" fill="#9DB0A6" opacity=".6"/>
<rect x="47" y="54" width="11" height="26" rx="2" fill="#9DB0A6" opacity=".8"/>
<rect x="62" y="46" width="11" height="34" rx="2" fill="#F2B705"/>
<path d="M32 50h42" stroke="#E6EDE9" stroke-width="2"/>
<g transform="rotate(38 96 50)">
<rect x="88" y="18" width="13" height="48" rx="2.4" fill="#F2B705"/>
<rect x="88" y="18" width="13" height="8" rx="2.4" fill="#D9A514"/>
<path d="M88 66h13l-6.5 11z" fill="#fff"/><path d="M92.5 73.5h4l-2 3.5z" fill="#17231D"/></g>`,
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
    id:'uwakala', uzito:85, mpya:true, fungua:['office'],
    kuu:'Simamia uwakala wako',
    ndogo:'Float, taslimu na kamisheni za PayPoint ndani ya DukaLangu.',
    kitufe:'Niwashie uwakala', kitendo:'omba_wakala',
    a:'#5A2480', b:'#2E1049', m:'uwakala',
  },
  {
    id:'sikukuu', uzito:80, fungua:['office'],
    kuu:'Msimu wa sikukuu umeanza',
    ndogo:'Angalia zinazokaribia kuisha kabla ya Krismasi.',
    kitufe:'Ona zinazoisha', nenda:'products',
    a:'#C2412D', b:'#7A2118', m:'zawadi',
    msimu:true,
  },
  {
    id:'risiti', uzito:55, fungua:['office'],
    kuu:'Risiti kwa SMS',
    ndogo:'Mteja apokee risiti mara tu baada ya kulipa.',
    kitufe:'Washa sasa', nenda:'sms',
    a:'#3F3D9E', b:'#201E52', m:'risiti',
  },
  {
    id:'deni', uzito:90, fungua:['office'],
    kuu:'Fuatilia madeni',
    ndogo:'Jua nani anadaiwa nini, mkumbushe kwa SMS.',
    kitufe:'Ona madeni', nenda:'customers',
    a:'#A85009', b:'#642D05', m:'deni',
  },
  {
    id:'faida', uzito:50, fungua:['office'],
    kuu:'Faida kwa kila bidhaa',
    ndogo:'Jua inayokuingizia, na inayokula rafu bure.',
    kitufe:'Ona uchambuzi', nenda:'product_profit',
    a:'#BE3455', b:'#6E1833', m:'faida',
  },
  {
    id:'bando', uzito:60, fungua:['office'],
    kuu:'Bando la SMS',
    ndogo:'Risiti na ukumbusho visikatike katikati ya mwezi.',
    kitufe:'Nunua bando', nenda:'sms',
    a:'#1D5B8E', b:'#103552', m:'sms',
  },
  // Bila bei ya kununua, faida yote unayoiona ni uongo. Hili ndilo
  // tangazo muhimu kuliko yote — ndiyo maana halina sharti la mauzo.
  {
    id:'bei_kununua', uzito:100, fungua:['office'],
    kuu:'Bidhaa bila bei ya kununua',
    ndogo:'Faida haiwezi kuhesabiwa bila bei uliyonunulia. Ziongeze.',
    kitufe:'Weka bei', nenda:'purchases',
    a:'#107A8C', b:'#06404C', m:'bei',
  },
  {
    id:'oda', uzito:30, fungua:['office','employee'],
    kuu:'Pokea oda za wateja',
    ndogo:'Mteja aagize leo, achukue kesho.',
    kitufe:'Fungua oda', nenda:'orders',
    a:'#0F766E', b:'#063C38', m:'oda',
  },

  // ===== WAKALA WA PESA =====
  {
    id:'wk_sikukuu', uzito:82, fungua:['office'],
    kuu:'Sikukuu: float inaisha haraka',
    ndogo:'Ongeza mapema. Watu wanatoa mara mbili ya kawaida.',
    kitufe:'Ona laini', nenda:'wakala_laini',
    a:'#C2412D', b:'#7A2118', m:'float_onyo',
    msimu:true,
  },
  {
    id:'wk_float', uzito:48, fungua:['office'],
    kuu:'Kila laini na float yake',
    ndogo:'Kila mtandao unahesabiwa peke yake.',
    kitufe:'Panga laini', nenda:'wakala_laini',
    a:'#0E7490', b:'#06424F', m:'float',
  },
  {
    id:'wk_shtuko', uzito:40, fungua:['office'],
    kuu:'Hesabu ya kushtukiza',
    ndogo:'Wakala anahesabu float na taslimu sasa hivi.',
    kitufe:'Jaribu sasa', nenda:'wakala',
    a:'#7A3E9D', b:'#43215A', m:'shtuko',
  },
  {
    id:'wk_funga', uzito:70, fungua:['office','employee'],
    kuu:'Funga siku kwa uhakika',
    ndogo:'Tofauti kati ya ulichonacho na kinachotakiwa.',
    kitufe:'Funga siku', nenda:'wakala_funga',
    a:'#1D5B8E', b:'#103552', m:'funga',
  },
  {
    id:'wk_gharama', uzito:45, fungua:['office','employee'],
    kuu:'Gharama za uwakala',
    ndogo:'Vocha, usafiri, kodi — zitolewe kabla ya faida.',
    kitufe:'Andika gharama', nenda:'wakala_gharama',
    a:'#B45309', b:'#6B320A', m:'gharama',
  },
  {
    id:'wk_ripoti', uzito:38, fungua:['office'],
    kuu:'Ripoti ya uwakala',
    ndogo:'Kamisheni, miamala na faida halisi ya wiki.',
    kitufe:'Ona ripoti', nenda:'wakala_ripoti',
    a:'#3F3D9E', b:'#201E52', m:'ripoti',
  },
];

// ---------- ORODHA YA MTUMIAJI ----------
// Kila mtumiaji anapata matangazo YOTE. Kinachobadilika ni mpangilio
// tu: muhimu kwanza, na ya msimu zinapanda juu msimu wake ukifika.
//
// Nje ya msimu hatuyafichi — yanashuka chini ya orodha, mahali ambapo
// hayamtangulii mtu kwa ujumbe wa Krismasi mwezi Machi.
export const ADHABU_YA_NJE_YA_MSIMU=1000;

export function orodhaYa(cheo='office',msimu){
  const ni=msimu===undefined?niMsimuWaSikukuu():!!msimu;
  const pointi=t=>t.msimu?(ni?t.uzito+ADHABU_YA_NJE_YA_MSIMU:t.uzito-ADHABU_YA_NJE_YA_MSIMU):t.uzito;
  return MATANGAZO
    .map((t,i)=>({t,i}))
    .sort((a,b)=>(pointi(b.t)-pointi(a.t))||(a.i-b.i))
    .map(x=>({...x.t, naKitufe:(x.t.fungua||[]).includes(cheo)}));
}

// Cheo kisichoruhusiwa kufungua ukurasa hakipati kitufe kinachodanganya.
// Kinapata maelezo — tangazo bado linaonekana, na mtu anajua la kufanya.
export const MAELEZO_BILA_KITUFE='Mwenye duka ndiye anaifungua';

// ---------- MZUNGUKO ----------
export function ifuatayo(sasa,jumla){
  if(!Number.isFinite(jumla)||jumla<=0)return 0;
  const i=Number.isFinite(sasa)?sasa:0;
  return ((i+1)%jumla+jumla)%jumla;
}

export const MUDA_WA_KUBADILI=5000;

// Baada ya kusogea kwenye nakala ya kadi ya kwanza, tunasubiri
// uhuishaji wa kuteleza umalize kabla ya kurukia kadi ya kweli.
// Ukiwa mfupi mno mtu anaona mrukio; ukiwa mrefu mno kadi ya kwanza
// inakaa zaidi ya sekunde 5 zake.
export const MUDA_WA_KURUKA=520;
