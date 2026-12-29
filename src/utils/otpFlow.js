// ============================================================
// otpFlow.js — Mtiririko wa OTP ya kusahau nenosiri
//
// Hapa ndipo penye maamuzi yote: nani apate code, code ipi
// inakubaliwa, tiketi inatumika mara ngapi. Ndiyo sehemu ambayo
// hitilafu ingeumiza zaidi, kwa hiyo imetenganishwa na seva ili
// ijaribiwe kikamilifu.
//
// Haijui chochote kuhusu Vercel wala Beem. Inapewa:
//   sb   — mteja wa database (service_role)
//   tuma — kazi ya kutuma SMS: (simu, ujumbe) => {ok, error}
// na inarudisha {status, payload}. Seva inabadilisha hiyo kuwa
// jibu la HTTP.
// ============================================================

import {
  tengenezaCode, alamaYaCode, alamaZinalingana, tengenezaTiketi,
  sanifishaSimu, fichaSimu, nenosiriSahihi, ujumbeWaCode,
  anawezaKutuma, codeHai, tiketiHai,
  MUDA_WA_CODE, MUDA_WA_TIKETI, MAJARIBIO_MAX,
} from './otpSms.js';

export const VITENDO=['otp_tuma','otp_thibitisha','otp_weka_nenosiri','otp_kagua'];

// ---------- UKAGUZI WA SEVA ----------
// Inajibu swali moja: ni nini hasa kinachozuia SMS kutumwa?
// Inarudisha ndiyo/hapana na maelezo mafupi — haitoi ufunguo,
// email, wala namba ya simu ya mtu yeyote.
export async function otpKagua({sb,env={}}){
  const matokeo=[];
  const weka=(jina,sawa,maelezo='')=>matokeo.push({jina,sawa,maelezo:String(maelezo).slice(0,140)});

  weka('ufunguo wa seva (SUPABASE_SERVICE_ROLE_KEY)',!!env.service,
       env.service?'':'HAIPO — bila huu, seva inatumia ufunguo wa kivinjari');
  weka('Beem imewekwa',!!(env.beemKey&&env.beemSecret),
       (env.beemKey?'':'BEEM_API_KEY haipo. ')+(env.beemSecret?'':'BEEM_SECRET_KEY haipo.'));

  if(!sb){ weka('muunganisho wa database',false,'haujaundwa'); return matokeo; }

  // Je, `users` inasomeka?
  try{
    const{error}=await sb.from('users').select('id').limit(1);
    weka('kusoma jedwali la users',!error,error?.message||'');
  }catch(e){ weka('kusoma jedwali la users',false,e?.message||String(e)); }

  // Je, kazi ya kutafuta inaitika?
  if(typeof sb.rpc==='function'){
    try{
      const{error}=await sb.rpc('dl_tafuta_kwa_email',{p_email:'__kagua__@mfano.invalid'});
      weka('kazi dl_tafuta_kwa_email',!error,
           error?(/schema cache|PGRST202|could not find/i.test(error.message||'')
                  ?'HAIONEKANI — endesha otp-sms.sql tena (ina NOTIFY ya kuonyesha kazi mpya)'
                  :error.message):'');
    }catch(e){ weka('kazi dl_tafuta_kwa_email',false,e?.message||String(e)); }
  }

  // Je, `otp_codes` inasomeka? (Ndiyo jedwali tunalohifadhi code.)
  try{
    const{error}=await sb.from('otp_codes').select('id').limit(1);
    weka('kusoma jedwali la otp_codes',!error,error?.message||'');
  }catch(e){ weka('kusoma jedwali la otp_codes',false,e?.message||String(e)); }

  return matokeo;
}

// Kumtafuta mtumiaji kwa email.
// Tunajaribu jinsi alivyoandika, kisha kwa herufi ndogo.
// Hatutumii `ilike` kwa sababu `_` kwenye email — ni halali, na ni
// ya kawaida — ingelingana na herufi yoyote, na tungeweza
// kumbadilishia nenosiri mtu mwingine kabisa.
// Kumtafuta mtumiaji kwa email.
//
// Inarudisha {mtu, kosa}. `kosa` ni muhimu kuliko inavyoonekana:
// toleo la kwanza la msimbo huu lilikuwa linatupa makosa ya
// database kimya kimya. Ruhusa ikikataliwa, jibu lilikuwa
// "mtumiaji hana simu" — mtu anapelekwa kwenye email bila mtu
// yeyote kujua kwa nini. Hilo lilitupotezea saa kadhaa.
//
// Sasa kosa la database linaonekana, na linatofautishwa na
// "mtumiaji hayupo kabisa". Hizo ni hali mbili tofauti kabisa.
async function tafutaMtumiaji(sb,email){
  const raw=String(email||'').trim();
  if(!raw) return{mtu:null,kosa:null,njia:'tupu'};

  // Njia kuu: kazi ya database inayolinganisha bila kujali herufi
  // kubwa au ndogo. Email zilihifadhiwa jinsi mtu alivyoziandika
  // ("Bakari@Duka.com"), lakini Supabase humwingiza bila kujali.
  let kosaLaRpc=null;
  if(typeof sb.rpc==='function'){
    try{
      const{data,error}=await sb.rpc('dl_tafuta_kwa_email',{p_email:raw});
      if(error) kosaLaRpc=error.message||String(error);
      else if(Array.isArray(data)&&data[0]) return{mtu:data[0],kosa:null,njia:'rpc'};
      else if(data&&!Array.isArray(data)) return{mtu:data,kosa:null,njia:'rpc'};
    }catch(e){ kosaLaRpc=e?.message||String(e); }
  }

  // Njia ya akiba, ikiwa SQL haijaendeshwa au kazi haipatikani.
  // Hatutumii `ilike`: `_` kwenye email ni halali na ya kawaida,
  // nayo ingelingana na herufi yoyote — tungeweza kumbadilishia
  // nenosiri mtu mwingine kabisa.
  let kosaLaJedwali=null;
  const jaribu=async v=>{
    const{data,error}=await sb.from('users').select('id,email,phone').eq('email',v).limit(1);
    if(error){kosaLaJedwali=error.message||String(error);return null;}
    return (data&&data[0])||null;
  };

  const mtu=(await jaribu(raw))||(await jaribu(raw.toLowerCase()));
  if(mtu) return{mtu,kosa:null,njia:'jedwali'};

  // Hakuna mtu. Je, ni kwa sababu hayupo, au kwa sababu database
  // imekataa? Njia zote mbili zikikataa, ni kosa la mfumo.
  if(kosaLaJedwali) return{mtu:null,kosa:kosaLaJedwali,njia:'jedwali'};
  if(kosaLaRpc&&!/schema cache|does not exist|PGRST202|could not find/i.test(kosaLaRpc))
    return{mtu:null,kosa:kosaLaRpc,njia:'rpc'};

  return{mtu:null,kosa:null,njia:'hakuna'};
}

export async function otpFlow({sb,tuma,kitendo,body={},sasa=Date.now(),pilipili='dl-otp'}){
  const email=String(body.email||'').trim();
  if(!email) return{status:400,payload:{ok:false,error:'Email inahitajika.'}};

  // ---------- 1. KUTUMA ----------
  if(kitendo==='otp_tuma'){
    const{mtu,kosa}=await tafutaMtumiaji(sb,email);

    // Database imekataa. Hii SI "mtumiaji hana simu" — ni hitilafu
    // ya mfumo, na lazima ionekane. Ikifichwa kama email, kila mtu
    // anaonekana hana simu na hakuna anayejua kwa nini.
    if(kosa){
      return{status:500,payload:{ok:false,njia:'sms',sababu:'database',
        error:'Mfumo umeshindwa kusoma taarifa zako. Wasiliana na msimamizi.',
        kosa:String(kosa).slice(0,160)}};
    }

    const simu=sanifishaSimu(mtu?.phone);

    // Hana akaunti, au hana simu sahihi -> njia ya email ya zamani.
    // `sababu` inarudishwa ili tatizo lionekane bila kufichua
    // chochote cha siri: haitaji email wala namba.
    // Jibu moja kwa hali zote mbili — "hayupo" na "hana simu inayofaa".
    // Zikitofautishwa, mtu yeyote angeweza kuandika email na kujua
    // kama imesajiliwa. Sababu kamili inakwenda kwenye kumbukumbu za
    // seva (`siri`), si kwa kivinjari.
    if(!mtu||!simu){
      return{status:200,payload:{ok:true,njia:'email',sababu:'hana-simu'},
        siri:mtu?'simu-haikubaliki':'hakuna-mtumiaji'};
    }

    const{data:historia}=await sb.from('otp_codes')
      .select('created_at').eq('email',mtu.email).eq('njia','sms')
      .order('created_at',{ascending:false}).limit(10);

    const ruhusa=anawezaKutuma((historia||[]).map(h=>h.created_at),sasa);
    if(!ruhusa.ok)
      return{status:429,payload:{ok:false,error:ruhusa.error,subiri:ruhusa.subiri,njia:'sms'}};

    const code=tengenezaCode();
    const{error:eIns}=await sb.from('otp_codes').insert({
      email:mtu.email,phone:simu,njia:'sms',
      code_hash:alamaYaCode(code,pilipili),
      expires_at:new Date(sasa+MUDA_WA_CODE).toISOString(),
      attempts:0,
      // Tunaandika wenyewe badala ya kutegemea `DEFAULT now()`.
      // Kikomo cha kutuma kinapima kwa safu hii; saa ya seva na saa
      // ya database zikitofautiana hata kidogo, kikomo kingelegea.
      created_at:new Date(sasa).toISOString(),
    });
    if(eIns) return{status:500,payload:{ok:false,njia:'sms',sababu:'kuhifadhi',
      error:'Imeshindwa kuandaa code. Jaribu tena.',
      kosa:String(eIns.message||eIns).slice(0,160)}};

    const t=await tuma(simu,ujumbeWaCode(code));
    if(!t.ok) return{status:502,payload:{ok:false,njia:'sms',sababu:'beem',
      error:t.error||'Imeshindwa kutuma SMS.',kosa:String(t.kosa||'').slice(0,160)}};

    // Code YENYEWE hairudishwi. Ikirudishwa, mtu yeyote angeweza
    // kuiomba kwa email ya mtu mwingine na kuisoma kwenye jibu.
    return{status:200,payload:{ok:true,njia:'sms',simu:fichaSimu(simu)}};
  }

  // ---------- 2. KUTHIBITISHA ----------
  if(kitendo==='otp_thibitisha'){
    const code=String(body.code||'').trim();
    if(!/^\d{4,8}$/.test(code)) return{status:400,payload:{ok:false,error:'Code si sahihi.'}};

    const{mtu}=await tafutaMtumiaji(sb,email);
    if(!mtu) return{status:400,payload:{ok:false,error:'expired'}};

    const{data:safu}=await sb.from('otp_codes')
      .select('*').eq('email',mtu.email).eq('njia','sms').is('used_at',null)
      .order('created_at',{ascending:false}).limit(1);

    const row=(safu||[])[0];
    const hai=codeHai(row,sasa);
    if(!hai.ok){
      if(hai.sababu==='majaribio')
        return{status:429,payload:{ok:false,error:'Umejaribu mara nyingi. Omba code mpya.'}};
      return{status:400,payload:{ok:false,error:'expired'}};
    }

    if(!alamaZinalingana(row.code_hash,alamaYaCode(code,pilipili))){
      const mpya=(row.attempts||0)+1;
      await sb.from('otp_codes').update({attempts:mpya}).eq('id',row.id);
      const zilizobaki=MAJARIBIO_MAX-mpya;
      return{status:400,payload:{ok:false,
        error:zilizobaki>0?`Code si sahihi. Umebakiza majaribio ${zilizobaki}.`:'Code si sahihi.'}};
    }

    // Sahihi. Code inakufa hapa hapa, na mtu anapewa tiketi ya muda
    // mfupi. Bila tiketi, code moja ingeweza kutumika mara mbili.
    //
    // Tunashika safu kwa `.is('used_at',null)` kisha `.select()`:
    // kama hakuna safu iliyorudi, mwingine ameitumia kabla yetu.
    const tiketi=tengenezaTiketi();
    const{data:dai}=await sb.from('otp_codes')
      .update({
        used_at:new Date(sasa).toISOString(),
        tiketi_hash:alamaYaCode(tiketi,pilipili),
        tiketi_expires_at:new Date(sasa+MUDA_WA_TIKETI).toISOString(),
      })
      .eq('id',row.id).is('used_at',null).select();

    if(!dai||!dai.length) return{status:400,payload:{ok:false,error:'expired'}};
    return{status:200,payload:{ok:true,tiketi}};
  }

  // ---------- 3. KUWEKA NENOSIRI ----------
  if(kitendo==='otp_weka_nenosiri'){
    const tiketi=String(body.tiketi||'');
    const pw=String(body.password||'');
    const kosaLaMuda={status:400,payload:{ok:false,error:'Muda umeisha. Anza upya.'}};
    if(!tiketi) return kosaLaMuda;

    const sahihi=nenosiriSahihi(pw);
    if(!sahihi.ok) return{status:400,payload:{ok:false,error:sahihi.error}};

    const{mtu}=await tafutaMtumiaji(sb,email);
    if(!mtu) return kosaLaMuda;

    const{data:safu}=await sb.from('otp_codes')
      .select('*').eq('email',mtu.email).eq('tiketi_hash',alamaYaCode(tiketi,pilipili))
      .is('tiketi_used_at',null).order('created_at',{ascending:false}).limit(1);

    const row=(safu||[])[0];
    if(!tiketiHai(row,sasa).ok) return kosaLaMuda;

    // Shika kabla ya kubadilisha. Mtu akibonyeza mara mbili, ya pili
    // haipati safu na haibadilishi chochote.
    const{data:dai}=await sb.from('otp_codes')
      .update({tiketi_used_at:new Date(sasa).toISOString()})
      .eq('id',row.id).is('tiketi_used_at',null).select();
    if(!dai||!dai.length) return kosaLaMuda;

    const{error}=await sb.auth.admin.updateUserById(mtu.id,{password:pw});
    if(error){
      // Safu zilizokosewa zamani — kitambulisho kisicho na akaunti ya
      // kuingia — zitafika hapa. Mtu anahitaji msaada wa mkono.
      return{status:400,payload:{ok:false,
        error:'Imeshindwa kubadilisha nenosiri. Wasiliana na msimamizi: 0628 986 770.'}};
    }
    return{status:200,payload:{ok:true,email:mtu.email}};
  }

  return{status:400,payload:{ok:false,error:'Kitendo hakijulikani.'}};
}
