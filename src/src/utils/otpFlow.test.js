// ============================================================
// Majaribio ya mtiririko wa OTP, na database bandia.
//
// Database bandia inaiga PostgREST kiasi kinachotosha: vichujio,
// mpangilio, ukomo, na muhimu zaidi — `update(...).is(...).select()`
// inayorudisha safu zilizobadilika PEKEE. Hiyo ndiyo inayozuia
// code au tiketi kutumika mara mbili, kwa hiyo lazima ijaribiwe.
// ============================================================
import {describe,it,expect,beforeEach} from 'vitest';
import {otpFlow,otpKagua} from './otpFlow.js';
import {alamaYaCode,MAJARIBIO_MAX} from './otpSms.js';

const PILIPILI='siri-ya-jaribio';
let hifadhi, smsZilizotumwa, kosaLaAdmin, nenosiriLililowekwa;

function tengenezaSb(){
  let nambari=0;
  const linganisha=(safu,vichujio)=>vichujio.every(([aina,k,v])=>
    aina==='is' ? (safu[k]===null||safu[k]===undefined) : safu[k]===v);

  const swali=(jedwali,op,payload)=>{
    const q={_vichujio:[],_order:null,_limit:null,_select:false};
    const tekeleza=()=>{
      let safu=hifadhi[jedwali].filter(r=>linganisha(r,q._vichujio));
      if(q._order){
        const{col,asc}=q._order;
        safu=[...safu].sort((a,b)=>(a[col]>b[col]?1:a[col]<b[col]?-1:0)*(asc?1:-1));
      }
      if(op==='select'){
        if(q._limit!=null) safu=safu.slice(0,q._limit);
        return{data:safu,error:null};
      }
      if(op==='insert'){
        const mpya={id:'row'+(++nambari),used_at:null,tiketi_used_at:null,
                    tiketi_hash:null,tiketi_expires_at:null,attempts:0,...payload};
        hifadhi[jedwali].push(mpya);
        return{data:[mpya],error:null};
      }
      if(op==='update'){
        safu.forEach(r=>Object.assign(r,payload));
        return{data:safu,error:null};
      }
      if(op==='delete'){
        hifadhi[jedwali]=hifadhi[jedwali].filter(r=>!safu.includes(r));
        return{data:safu,error:null};
      }
      return{data:[],error:null};
    };
    q.eq=(k,v)=>{q._vichujio.push(['eq',k,v]);return q;};
    q.is=(k)=>{q._vichujio.push(['is',k,null]);return q;};
    q.lt=()=>q;
    q.order=(col,o)=>{q._order={col,asc:o?.ascending!==false};return q;};
    q.limit=n=>{q._limit=n;return q;};
    q.select=()=>{q._select=true;return q;};
    q.then=(res,rej)=>Promise.resolve().then(tekeleza).then(res,rej);
    return q;
  };

  return{
    from:(jedwali)=>({
      select:()=>swali(jedwali,'select'),
      insert:(p)=>swali(jedwali,'insert',p),
      update:(p)=>swali(jedwali,'update',p),
      delete:()=>swali(jedwali,'delete'),
    }),
    // Kazi ya database inayolinganisha email bila kujali herufi
    rpc:async(jina,{p_email})=>{
      if(jina!=='dl_tafuta_kwa_email') return{data:null,error:{message:'haipo'}};
      const t=String(p_email||'').trim().toLowerCase();
      const m=hifadhi.users.find(u=>String(u.email).trim().toLowerCase()===t);
      return{data:m?[{id:m.id,email:m.email,phone:m.phone}]:[],error:null};
    },
    auth:{admin:{updateUserById:async(id,{password})=>{
      if(kosaLaAdmin) return{error:{message:kosaLaAdmin}};
      nenosiriLililowekwa={id,password};
      return{error:null};
    }}},
  };
}

const tumaMzuri=async(simu,ujumbe)=>{smsZilizotumwa.push({simu,ujumbe});return{ok:true};};
const tumaMbaya=async()=>({ok:false,error:'Beem imekataa.'});

const SASA=Date.parse('2026-12-28T10:00:00Z');
const piga=(kitendo,body,ziada={})=>otpFlow({
  sb:tengenezaSb(),tuma:ziada.tuma||tumaMzuri,kitendo,body,
  sasa:ziada.sasa||SASA,pilipili:PILIPILI,
});

beforeEach(()=>{
  smsZilizotumwa=[]; kosaLaAdmin=null; nenosiriLililowekwa=null;
  hifadhi={
    users:[
      {id:'u1',email:'ana@duka.com',phone:'0789123770'},
      {id:'u2',email:'Bakari@Duka.com',phone:'0712000111'},
      {id:'u3',email:'hana@duka.com',phone:''},
    ],
    otp_codes:[],
  };
});

// Kutuma code na kurudisha ile iliyotumwa kwa SMS
async function tumaNaSoma(email='ana@duka.com',ziada={}){
  const r=await piga('otp_tuma',{email},ziada);
  const code=(smsZilizotumwa.at(-1)?.ujumbe||'').match(/\b(\d{6})\b/)?.[1];
  return{r,code};
}

describe('kutuma code',()=>{
  it('mwenye simu anapata SMS, na namba inafichwa kiasi',async()=>{
    const{r,code}=await tumaNaSoma();
    expect(r.status).toBe(200);
    expect(r.payload).toEqual({ok:true,njia:'sms',simu:'0789 *** 770'});
    expect(smsZilizotumwa).toHaveLength(1);
    expect(smsZilizotumwa[0].simu).toBe('255789123770');
    expect(code).toMatch(/^\d{6}$/);
  });

  it('code HAIRUDISHWI kwa kivinjari',async()=>{
    const{r,code}=await tumaNaSoma();
    expect(JSON.stringify(r.payload)).not.toContain(code);
  });

  it('code haihifadhiwi wazi kwenye database',async()=>{
    const{code}=await tumaNaSoma();
    const safu=hifadhi.otp_codes[0];
    expect(safu.code_hash).toBe(alamaYaCode(code,PILIPILI));
    expect(safu.code_hash).not.toContain(code);
    expect(JSON.stringify(safu)).not.toContain(code);
  });

  it('asiye na simu anarudishwa kwenye email',async()=>{
    const r=await piga('otp_tuma',{email:'hana@duka.com'});
    expect(r.payload).toEqual({ok:true,njia:'email',sababu:'hana-simu'});
    expect(smsZilizotumwa).toHaveLength(0);
  });

  it('email isiyosajiliwa inajibu vilevile — haifichui nani yupo',async()=>{
    const geni=await piga('otp_tuma',{email:'sijui@popote.com'});
    const hana=await piga('otp_tuma',{email:'hana@duka.com'});
    expect(geni.payload).toEqual(hana.payload);
    // Sababu kamili ipo, lakini NJE ya jibu linalokwenda kwa kivinjari
    expect(geni.siri).toBe('hakuna-mtumiaji');
    expect(hana.siri).toBe('simu-haikubaliki');
    expect(JSON.stringify(geni.payload)).not.toContain('hakuna-mtumiaji');
    expect(JSON.stringify(hana.payload)).not.toContain('simu-haikubaliki');
  });

  it('kosa la database linaonekana, halifichwi kama "hana simu"',async()=>{
    // Hii ndiyo hitilafu iliyotupotezea muda: ruhusa ikikataliwa,
    // jibu lilikuwa "njia: email" na hakuna aliyejua kwa nini.
    const sb=tengenezaSb();
    delete sb.rpc;
    const kweli=sb.from;
    sb.from=(t)=>t==='users'
      ? {select:()=>({eq:()=>({limit:async()=>({data:null,error:{message:'permission denied for table users'}})})})}
      : kweli(t);
    const r=await otpFlow({sb,tuma:tumaMzuri,kitendo:'otp_tuma',
      body:{email:'ana@duka.com'},sasa:SASA,pilipili:PILIPILI});
    expect(r.status).toBe(500);
    expect(r.payload.ok).toBe(false);
    expect(r.payload.sababu).toBe('database');
    expect(r.payload.kosa).toContain('permission denied');
    expect(smsZilizotumwa).toHaveLength(0);
  });

  it('email inapatikana hata herufi kubwa zikitofautiana',async()=>{
    const r=await piga('otp_tuma',{email:'bakari@duka.com'});
    expect(r.payload.njia).toBe('sms');
    expect(r.payload.simu).toBe('0712 *** 111');
  });

  it('inafanya kazi hata kama SQL ya dl_tafuta_kwa_email haijaendeshwa',async()=>{
    const sb=tengenezaSb();
    delete sb.rpc;                       // kama ilivyo kabla ya SQL kuendeshwa
    const r=await otpFlow({sb,tuma:tumaMzuri,kitendo:'otp_tuma',
      body:{email:'ana@duka.com'},sasa:SASA,pilipili:PILIPILI});
    expect(r.payload.njia).toBe('sms');
  });

  it('email tupu inakataliwa',async()=>{
    expect((await piga('otp_tuma',{email:'   '})).status).toBe(400);
  });

  it('SMS ikishindikana, mtu anaambiwa — hatujifanyi imefanikiwa',async()=>{
    const r=await piga('otp_tuma',{email:'ana@duka.com'},{tuma:tumaMbaya});
    expect(r.status).toBe(502);
    expect(r.payload.ok).toBe(false);
  });
});

describe('kikomo cha kutuma',()=>{
  it('ya pili ndani ya sekunde 60 inazuiwa',async()=>{
    await tumaNaSoma();
    const r=await piga('otp_tuma',{email:'ana@duka.com'},{sasa:SASA+20*1000});
    expect(r.status).toBe(429);
    expect(r.payload.subiri).toBe(40);
  });

  it('ya nne ndani ya saa moja inazuiwa',async()=>{
    for(let i=0;i<3;i++)
      await piga('otp_tuma',{email:'ana@duka.com'},{sasa:SASA+i*5*60*1000});
    const r=await piga('otp_tuma',{email:'ana@duka.com'},{sasa:SASA+20*60*1000});
    expect(r.status).toBe(429);
    expect(r.payload.error).toContain('saa moja');
  });

  it('kikomo ni cha kila mtu peke yake',async()=>{
    await tumaNaSoma('ana@duka.com');
    const r=await piga('otp_tuma',{email:'bakari@duka.com'},{sasa:SASA+5*1000});
    expect(r.status).toBe(200);
  });
});

describe('kuthibitisha code',()=>{
  it('code sahihi inatoa tiketi',async()=>{
    const{code}=await tumaNaSoma();
    const r=await piga('otp_thibitisha',{email:'ana@duka.com',code},{sasa:SASA+5000});
    expect(r.status).toBe(200);
    expect(r.payload.tiketi).toMatch(/^[0-9a-f]{64}$/);
  });

  it('code moja haitumiki mara mbili',async()=>{
    const{code}=await tumaNaSoma();
    await piga('otp_thibitisha',{email:'ana@duka.com',code},{sasa:SASA+5000});
    const pili=await piga('otp_thibitisha',{email:'ana@duka.com',code},{sasa:SASA+6000});
    expect(pili.payload).toEqual({ok:false,error:'expired'});
  });

  it('code mbaya inaongeza majaribio na kuonyesha yaliyobaki',async()=>{
    await tumaNaSoma();
    const r=await piga('otp_thibitisha',{email:'ana@duka.com',code:'000001'},{sasa:SASA+5000});
    expect(r.status).toBe(400);
    expect(r.payload.error).toContain(String(MAJARIBIO_MAX-1));
    expect(hifadhi.otp_codes[0].attempts).toBe(1);
  });

  it(`baada ya majaribio ${MAJARIBIO_MAX} code inakufa hata ikiwa sahihi`,async()=>{
    const{code}=await tumaNaSoma();
    for(let i=0;i<MAJARIBIO_MAX;i++)
      await piga('otp_thibitisha',{email:'ana@duka.com',code:'000001'},{sasa:SASA+5000});
    const r=await piga('otp_thibitisha',{email:'ana@duka.com',code},{sasa:SASA+6000});
    expect(r.status).toBe(429);
    expect(r.payload.error).toContain('mara nyingi');
  });

  it('code iliyopita dakika 10 inakataliwa',async()=>{
    const{code}=await tumaNaSoma();
    const r=await piga('otp_thibitisha',{email:'ana@duka.com',code},{sasa:SASA+11*60*1000});
    expect(r.payload).toEqual({ok:false,error:'expired'});
  });

  it('code ya mtu mmoja haifanyi kazi kwa mwingine',async()=>{
    const{code}=await tumaNaSoma('ana@duka.com');
    await piga('otp_tuma',{email:'bakari@duka.com'},{sasa:SASA+1000});
    const r=await piga('otp_thibitisha',{email:'bakari@duka.com',code},{sasa:SASA+5000});
    expect(r.payload.ok).toBe(false);
  });

  it('umbo lisilo la tarakimu linakataliwa kabla ya kugusa database',async()=>{
    await tumaNaSoma();
    for(const mbaya of ['abcdef','12','','12345678901',' 123456;drop ']){
      expect((await piga('otp_thibitisha',{email:'ana@duka.com',code:mbaya})).status).toBe(400);
    }
    expect(hifadhi.otp_codes[0].attempts).toBe(0);
  });
});

describe('kuweka nenosiri',()=>{
  async function hadiTiketi(){
    const{code}=await tumaNaSoma();
    const r=await piga('otp_thibitisha',{email:'ana@duka.com',code},{sasa:SASA+5000});
    return r.payload.tiketi;
  }

  it('tiketi halali inabadilisha nenosiri',async()=>{
    const tiketi=await hadiTiketi();
    const r=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi,password:'nenosiri-jipya'},{sasa:SASA+6000});
    expect(r.status).toBe(200);
    expect(nenosiriLililowekwa).toEqual({id:'u1',password:'nenosiri-jipya'});
  });

  it('tiketi haitumiki mara mbili',async()=>{
    const tiketi=await hadiTiketi();
    await piga('otp_weka_nenosiri',{email:'ana@duka.com',tiketi,password:'ya-kwanza'},{sasa:SASA+6000});
    nenosiriLililowekwa=null;
    const pili=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi,password:'ya-pili'},{sasa:SASA+7000});
    expect(pili.payload.ok).toBe(false);
    expect(nenosiriLililowekwa).toBeNull();
  });

  it('tiketi ya mtu mmoja haibadilishi nenosiri la mwingine',async()=>{
    const tiketi=await hadiTiketi();
    const r=await piga('otp_weka_nenosiri',
      {email:'bakari@duka.com',tiketi,password:'nenosiri-jipya'},{sasa:SASA+6000});
    expect(r.payload.ok).toBe(false);
    expect(nenosiriLililowekwa).toBeNull();
  });

  it('tiketi ya kubuni haikubaliwi',async()=>{
    await hadiTiketi();
    const r=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi:'f'.repeat(64),password:'nenosiri-jipya'},{sasa:SASA+6000});
    expect(r.payload.ok).toBe(false);
    expect(nenosiriLililowekwa).toBeNull();
  });

  it('tiketi iliyopita dakika 10 inakataliwa',async()=>{
    const tiketi=await hadiTiketi();
    const r=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi,password:'nenosiri-jipya'},{sasa:SASA+11*60*1000});
    expect(r.payload.ok).toBe(false);
  });

  it('nenosiri fupi linakataliwa BILA kuteketeza tiketi',async()=>{
    const tiketi=await hadiTiketi();
    const fupi=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi,password:'123'},{sasa:SASA+6000});
    expect(fupi.payload.ok).toBe(false);
    // Mtu arekebishe nenosiri aendelee — asianze upya kwa kosa dogo
    const tena=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi,password:'nenosiri-zuri'},{sasa:SASA+7000});
    expect(tena.status).toBe(200);
  });

  it('akaunti ya kuingia ikikosekana, mtu anaelekezwa kwa msimamizi',async()=>{
    const tiketi=await hadiTiketi();
    kosaLaAdmin='User not found';
    const r=await piga('otp_weka_nenosiri',
      {email:'ana@duka.com',tiketi,password:'nenosiri-jipya'},{sasa:SASA+6000});
    expect(r.payload.ok).toBe(false);
    expect(r.payload.error).toContain('0628 986 770');
  });
});

describe('kitendo kisichojulikana',()=>{
  it('kinakataliwa',async()=>{
    expect((await piga('otp_futa_kila_kitu',{email:'ana@duka.com'})).status).toBe(400);
  });
});

describe('ukaguzi wa seva (otp_kagua)',()=>{
  it('unaonyesha ufunguo wa seva ukikosekana',async()=>{
    const r=await otpKagua({sb:tengenezaSb(),env:{service:false,beemKey:true,beemSecret:true}});
    const u=r.find(x=>x.jina.includes('ufunguo wa seva'));
    expect(u.sawa).toBe(false);
    expect(u.maelezo).toContain('HAIPO');
  });

  it('unaonyesha Beem ikikosekana',async()=>{
    const r=await otpKagua({sb:tengenezaSb(),env:{service:true,beemKey:true,beemSecret:false}});
    const b=r.find(x=>x.jina.includes('Beem'));
    expect(b.sawa).toBe(false);
    expect(b.maelezo).toContain('BEEM_SECRET_KEY');
  });

  it('unaonyesha kazi ya kutafuta isipoonekana kwa PostgREST',async()=>{
    const sb=tengenezaSb();
    sb.rpc=async()=>({data:null,error:{message:'Could not find the function in the schema cache'}});
    const r=await otpKagua({sb,env:{service:true,beemKey:true,beemSecret:true}});
    const k=r.find(x=>x.jina.includes('dl_tafuta_kwa_email'));
    expect(k.sawa).toBe(false);
    expect(k.maelezo).toContain('otp-sms.sql');
  });

  it('unaonyesha jedwali lisiposomeka',async()=>{
    const sb=tengenezaSb();
    sb.from=()=>({select:()=>({limit:async()=>({data:null,error:{message:'permission denied'}})})});
    const r=await otpKagua({sb,env:{service:true,beemKey:true,beemSecret:true}});
    expect(r.find(x=>x.jina.includes('users')).sawa).toBe(false);
    expect(r.find(x=>x.jina.includes('otp_codes')).sawa).toBe(false);
  });

  it('kila kitu kikiwa sawa, vyote vinapita',async()=>{
    const r=await otpKagua({sb:tengenezaSb(),env:{service:true,beemKey:true,beemSecret:true}});
    expect(r.every(x=>x.sawa)).toBe(true);
  });

  it('haitoi ufunguo wala taarifa za mtu',async()=>{
    const r=await otpKagua({sb:tengenezaSb(),env:{service:true,beemKey:true,beemSecret:true}});
    const t=JSON.stringify(r);
    expect(t).not.toContain('@duka.com');
    expect(t).not.toContain('0789');
  });
});
