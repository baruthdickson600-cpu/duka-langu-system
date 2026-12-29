// ============================================================
// otpSms.js — Misingi ya code ya kusahau nenosiri kwa SMS
//
// Faili hili lina HESABU pekee — hakuna database, hakuna mtandao.
// Ndiyo maana linaweza kujaribiwa. Seva (api/send-sms.js) ndiyo
// inayotumia misingi hii.
//
// KANUNI YA USALAMA:
//   Code haihifadhiwi popote ikiwa wazi. Tunahifadhi alama yake
//   (SHA-256 + siri ya seva). Mtu akiiba database hawezi kurudisha
//   code, kama ilivyo kwa nenosiri.
// ============================================================

import crypto from 'node:crypto';

export const URefu_WA_CODE   = 6;                 // tarakimu
export const MUDA_WA_CODE    = 10 * 60 * 1000;    // dakika 10
export const MUDA_WA_TIKETI  = 10 * 60 * 1000;    // dakika 10
export const MAJARIBIO_MAX   = 5;                 // kabla code haijafa
export const KIKOMO_CHA_SAA  = 3;                 // code ngapi kwa saa
export const PUMZIKO         = 60 * 1000;         // sekunde 60 kati ya code

// ---------- Kutengeneza code ----------
// crypto.randomInt ni ya bahati ya kweli, si Math.random.
// Code ya tarakimu 6 ina uwezekano milioni moja; pamoja na kikomo
// cha majaribio 5, nafasi ya kubahatisha ni 1 kwa 200,000.
export function tengenezaCode(randomInt=crypto.randomInt){
  let s='';
  for(let i=0;i<URefu_WA_CODE;i++) s+=String(randomInt(0,10));
  return s;
}

// ---------- Alama ya code ----------
// `pilipili` ni siri ya seva. Bila yake, mtu mwenye database
// angeweza kujaribu code zote milioni kwa sekunde chache.
export function alamaYaCode(code,pilipili){
  return crypto.createHash('sha256').update(String(pilipili||'')+':'+String(code)).digest('hex');
}

// Ulinganishi usiovuja muda — hauonyeshi ni tarakimu ngapi
// zimelingana kwa kupima muda wa kujibu.
export function alamaZinalingana(a,b){
  const x=Buffer.from(String(a||''),'utf8');
  const y=Buffer.from(String(b||''),'utf8');
  if(x.length!==y.length) return false;
  return crypto.timingSafeEqual(x,y);
}

export function tengenezaTiketi(){
  return crypto.randomBytes(32).toString('hex');
}

// ---------- Namba ya simu ----------
// Tanzania: 255 + [6 au 7] + tarakimu 8.
export function sanifishaSimu(simu){
  if(!simu) return null;
  let d=String(simu).trim().replace(/[\s\-()]/g,'').replace(/^\+/,'');
  if(d.startsWith('0')&&d.length===10) d='255'+d.slice(1);
  else if(d.length===9&&/^[67]/.test(d)) d='255'+d;
  return /^255[67]\d{8}$/.test(d)?d:null;
}

// 255789123770 -> "0789 *** 770"
// Tunaonyesha kiasi tu: mtu akiiona anajua ni simu yake, lakini
// asiyeijua hapati namba kamili.
export function fichaSimu(simu){
  const d=sanifishaSimu(simu);
  if(!d) return '';
  const ndani='0'+d.slice(3);            // 0789123770
  return ndani.slice(0,4)+' *** '+ndani.slice(-3);
}

// ---------- Nenosiri ----------
export function nenosiriSahihi(pw){
  const s=String(pw||'');
  if(s.length<6) return{ok:false,error:'Nenosiri liwe na herufi 6 au zaidi.'};
  if(s.length>72) return{ok:false,error:'Nenosiri ni refu mno.'};
  return{ok:true};
}

// ---------- Ujumbe wa SMS ----------
// Mfupi kwa makusudi: GSM-7 inachukua herufi 160 kwa SMS moja.
// Ukizidi, inakatwa vipande viwili na gharama inaongezeka maradufu.
export function ujumbeWaCode(code){
  return `Code yako ya DukaLangu ni ${code}. Itaisha baada ya dakika 10. Usimpe mtu yeyote.`;
}

// ---------- Kikomo cha kutuma ----------
// `historia` = nyakati za code zilizotumwa kwa email hii, mpya kwanza.
export function anawezaKutuma(historia,sasa=Date.now()){
  const nyakati=(historia||[])
    .map(t=>new Date(t).getTime())
    .filter(t=>Number.isFinite(t))
    .sort((a,b)=>b-a);

  if(nyakati.length){
    const tangu=sasa-nyakati[0];
    if(tangu<PUMZIKO){
      const sekunde=Math.ceil((PUMZIKO-tangu)/1000);
      return{ok:false,subiri:sekunde,
        error:`Subiri sekunde ${sekunde} kabla ya kuomba code nyingine.`};
    }
  }

  const ndaniYaSaa=nyakati.filter(t=>sasa-t<60*60*1000).length;
  if(ndaniYaSaa>=KIKOMO_CHA_SAA){
    return{ok:false,subiri:null,
      error:'Umeomba code mara nyingi. Jaribu tena baada ya saa moja.'};
  }
  return{ok:true};
}

// ---------- Je, code bado hai? ----------
export function codeHai(safu,sasa=Date.now()){
  if(!safu) return{ok:false,sababu:'haipo'};
  if(safu.used_at) return{ok:false,sababu:'imetumika'};
  const mwisho=new Date(safu.expires_at).getTime();
  if(!Number.isFinite(mwisho)||sasa>mwisho) return{ok:false,sababu:'imeisha'};
  if((safu.attempts||0)>=MAJARIBIO_MAX) return{ok:false,sababu:'majaribio'};
  return{ok:true};
}

export function tiketiHai(safu,sasa=Date.now()){
  if(!safu) return{ok:false,sababu:'haipo'};
  if(safu.tiketi_used_at) return{ok:false,sababu:'imetumika'};
  const mwisho=new Date(safu.tiketi_expires_at).getTime();
  if(!Number.isFinite(mwisho)||sasa>mwisho) return{ok:false,sababu:'imeisha'};
  return{ok:true};
}
