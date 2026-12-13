// ============================================================
// KUMBUKUMBU YA MALIPO YALIYOANZISHWA
//
// Mteja anaweka PIN, kisha anafunga app kabla uthibitisho haujafika.
// Kivinjari kilichokuwa kikisubiri kinakufa pamoja na ukurasa, na
// muamala unabaki umekwama. Mteja amelipa, lakini amefungiwa nje.
//
// Tunahifadhi reference ya muamala kwenye kifaa chake. Akirudi,
// mfumo unauliza mara moja: "huu ulikamilika?" Ukiwa umekamilika,
// mfumo unajifungua papo hapo.
//
// Hii ni mkanda wa pili. Wa kwanza ni webhook ya Snippe, wa tatu ni
// cron inayopitia miamala yote iliyokwama. Malipo ni pesa ya mtu —
// hayapaswi kutegemea njia moja pekee.
// ============================================================

export const FUNGUO='dl_malipo_yanayosubiri';

// Siku 7: baada ya hapo Snippe mwenyewe ameshafuta muamala, kwa hiyo
// kuuliza tena ni kupoteza muda wa mteja bila faida.
export const SIKU_ZA_KUKUMBUKA=7;

export function hifadhi(st,ref,ziada={}){
  if(!st||!ref)return false;
  try{
    st.setItem(FUNGUO,JSON.stringify({ref:String(ref),wakati:Date.now(),...ziada}));
    return true;
  }catch(_){return false}
}

export function soma(st,sasa=Date.now()){
  if(!st)return null;
  let v;
  try{ v=JSON.parse(st.getItem(FUNGUO)||'null'); }catch(_){ return null }
  if(!v||typeof v!=='object'||!v.ref)return null;
  const wakati=+v.wakati||0;
  if(!wakati||sasa-wakati>SIKU_ZA_KUKUMBUKA*864e5)return null;
  return v;
}

export function futa(st){
  if(!st)return;
  try{ st.removeItem(FUNGUO) }catch(_){}
}

// Je, hali iliyorudishwa na seva inamaanisha tumemaliza na ref hii?
// 'paid' na 'failed' zote mbili ni mwisho — tofauti ni nini kinachofuata.
export function imekamilika(hali){
  return hali==='paid'||hali==='failed';
}
