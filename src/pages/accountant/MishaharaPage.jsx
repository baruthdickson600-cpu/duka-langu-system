import React,{useState,useEffect,useMemo,useCallback} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {ombiLaMalipo} from '../../config/api';
import {PageHead,GBtn,SumCard} from '../../components/Page';
import {IC,Badge,Empty,Input,Sel,Btn,Modal} from '../../components/UI';
import {CHEO_ZA_KAZI,cheoCha,cheoLab} from '../../utils/tiketi';
import {
  mweziHuu,tarehehYaKulipa,netiYa,makatoYanayopendekezwa,makatoNiMakubwa,
  simuSahihi,haliLab,haliRangi,anawezaKuandaa,anawezaKuidhinisha,anawezaKutuma,
  idhiniZilizobaki,sababuYaKutolipwa,hesabuZaMzunguko,
  KIASI_CHA_CHINI,unaweezaKuhaririwa,inawezaKujaribiwaTena,safuImefungwa,
  NJIA,njiaYa,lengoLaMalipo,
} from '../../utils/mishahara';

const G1='#0A6E47',INK='#17231D',MUT='#5C6A62',LINE='#D6E2DB';
const NYEKUNDU='#C2412D',MANJANO='#B45309';
const fm=v=>`TZS ${Math.round(+v||0).toLocaleString('en-US')}`;

// ============================================================
// MISHAHARA
//
// Mpangilio: mhasibu ANAANDAA, msimamizi na afisa masoko
// WANAIDHINISHA, seva INATUMA tarehe ikifika. Hakuna mtu
// anayehitajika kuwepo usiku wa malipo.
//
// Mfanyakazi anachaguliwa kwenye orodha, haandikwi. Namba ya
// simu inatoka kwenye wasifu wake — fomu hii haiiulizi, kwa
// sababu namba iliyoandikwa kwa haraka hupeleka pesa kwa mtu
// asiye sahihi na hairudi.
// ============================================================
export default function MishaharaPage(){
  const{t}=useLugha();
  const{supabase,user}=useApp();
  const[mwezi,setMwezi]=useState(mweziHuu());
  const[siku,setSiku]=useState(28);
  const[run,setRun]=useState(null);
  const[safu,setSafu]=useState([]);
  const[watu,setWatu]=useState([]);
  const[madeni,setMadeni]=useState({});
  const[inasoma,setInasoma]=useState(true);
  const[kosa,setKosa]=useState('');
  const[habari,setHabari]=useState('');
  const[busy,setBusy]=useState('');
  const[ongeza,setOngeza]=useState(false);
  const[hariri,setHariri]=useState(null);
  const TUPU={user_id:'',salary:'',bonus:'0',allowance:'0',deductions:'0',
    njia:'mobile',bank_code:'',namba_ya_akaunti:''};
  const[f,setF]=useState(TUPU);

  const naweza=anawezaKuandaa(user);
  const tarehe=tarehehYaKulipa(mwezi,siku);
  const hesabu=useMemo(()=>hesabuZaMzunguko(safu),[safu]);

  // ---------- KUSOMA ----------
  const soma=useCallback(async()=>{
    if(!supabase)return;
    setInasoma(true);setKosa('');
    try{
      const[{data:st},{data:wa,error:we},{data:mz,error:me}]=await Promise.all([
        supabase.from('system_settings').select('value').eq('key','siku_ya_mshahara').maybeSingle(),
        supabase.from('users').select('id,name,email,phone,role,is_active'),
        supabase.from('payroll_runs').select('*').eq('mwezi',mwezi).maybeSingle(),
      ]);
      if(st?.value)setSiku(parseInt(st.value,10)||28);
      if(we)throw new Error('Wafanyakazi: '+we.message);
      if(me)throw new Error('Mzunguko: '+me.message);

      const kazi=(wa||[]).filter(u=>CHEO_ZA_KAZI.includes(cheoCha(u))&&u.is_active!==false);
      setWatu(kazi);
      setRun(mz||null);

      if(mz){
        const{data:sf,error:se}=await supabase.from('payroll').select('*').eq('run_id',mz.id);
        if(se)throw new Error('Mishahara: '+se.message);
        setSafu(sf||[]);
      }else setSafu([]);

      // Madeni yaliyobaki, kwa makato ya kiotomatiki
      // Madeni ni ya kurahisisha makato tu. Yakishindikana
      // kusomwa, mzunguko mzima usisimame — mhasibu ataandika
      // makato kwa mkono. Ndiyo maana kila ombi lina kinga yake.
      const d={};
      await Promise.all(kazi.map(async u=>{
        try{
          const{data,error}=await supabase.rpc('dl_deni_lililobaki',{p_user:u.id});
          d[u.id]=error?0:(+data||0);
        }catch(_){d[u.id]=0}
      }));
      setMadeni(d);
    }catch(e){setKosa(e.message||t('Imeshindikana kusoma.'))}
    setInasoma(false);
  },[supabase,mwezi]);

  useEffect(()=>{soma()},[soma]);

  // ---------- KUANDAA MZUNGUKO ----------
  const andaa=async()=>{
    setBusy('andaa');setKosa('');setHabari('');
    const{data,error}=await supabase.from('payroll_runs').insert({
      mwezi,tarehe_ya_kulipa:tarehe,hali:'rasimu',imeandaliwa_na:user?.id||null,
    }).select().single();
    setBusy('');
    if(error){setKosa('Imeshindikana: '+error.message);return}
    setRun(data);setHabari(`Mzunguko wa ${mwezi} umeandaliwa. Ongeza wafanyakazi.`);
  };

  // ---------- NAKILI MWEZI ULIOPITA ----------
  // Mishahara haibadiliki kila mwezi. Kuandika watu kumi upya kila
  // mwezi ni kazi inayozaa makosa. Hii inaleta orodha ileile —
  // mishahara, makato, na njia za malipo — tayari kuhakikiwa.
  const nakili=async()=>{
    setBusy('nakili');setKosa('');setHabari('');
    try{
      const[y,m]=mwezi.split('-').map(Number);
      const uliopita=new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7);
      const{data:rz}=await supabase.from('payroll_runs')
        .select('id').eq('mwezi',uliopita).maybeSingle();
      if(!rz){setKosa(`Hakuna mzunguko wa ${uliopita} wa kunakili.`);setBusy('');return}
      const{data:za}=await supabase.from('payroll').select('*').eq('run_id',rz.id);
      const tayariWapo=new Set(safu.map(s=>s.user_id));
      const wapya=(za||[]).filter(s=>s.user_id&&!tayariWapo.has(s.user_id));
      if(!wapya.length){setKosa(t('Hakuna wa kunakili — wote tayari wapo.'));setBusy('');return}
      const{data,error}=await supabase.from('payroll').insert(
        wapya.map(s=>({
          run_id:run.id,user_id:s.user_id,employee_name:s.employee_name,
          role:s.role,phone:s.phone,
          salary:s.salary,bonus:s.bonus||0,allowance:s.allowance||0,
          // Makato hayanakiliwi: deni la mwezi uliopita si la mwezi huu.
          deductions:0,net_pay:netiYa({...s,deductions:0}),
          njia:s.njia||'mobile',bank_code:s.bank_code,namba_ya_akaunti:s.namba_ya_akaunti,
          month:mwezi,status:'pending',pay_status:'inasubiri',mlolongo:1,
        }))
      ).select();
      if(error)throw new Error(error.message);
      setSafu(p=>[...p,...(data||[])]);
      setHabari(`Wamenakiliwa ${data?.length||0} kutoka ${uliopita}. Hakiki makato kabla ya kuidhinisha.`);
    }catch(e){setKosa('Imeshindikana kunakili: '+(e.message||''))}
    setBusy('');
  };

  // ---------- KUONGEZA MFANYAKAZI ----------
  const mtuAliyechaguliwa=watu.find(u=>u.id===f.user_id);
  const deniLake=madeni[f.user_id]||0;

  const fungua=()=>{
    setHariri(null);setF(TUPU);setOngeza(true);
  };

  const funguaKuhariri=(s)=>{
    setHariri(s);
    setF({user_id:s.user_id||'',salary:String(s.salary||''),bonus:String(s.bonus||0),
      allowance:String(s.allowance||0),deductions:String(s.deductions||0),
      njia:njiaYa(s),bank_code:s.bank_code||'',namba_ya_akaunti:s.namba_ya_akaunti||''});
    setOngeza(true);
  };

  const chagua=(id)=>{
    const deni=madeni[id]||0;
    setF(p=>({...p,user_id:id,deductions:String(makatoYanayopendekezwa(deni,p.salary))}));
  };

  const wekaMshahara=(v)=>{
    setF(p=>({...p,salary:v,deductions:String(makatoYanayopendekezwa(madeni[p.user_id]||0,v))}));
  };

  const hifadhi=async()=>{
    if(!f.user_id){setKosa(t('Chagua mfanyakazi.'));return}
    if(!(+f.salary>0)){setKosa(t('Weka mshahara wa msingi.'));return}
    if(f.njia==='bank'){
      if(!f.bank_code.trim()){setKosa(t('Weka msimbo wa benki (mfano CRDB).'));return}
      if(!f.namba_ya_akaunti.trim()){setKosa(t('Weka namba ya akaunti ya benki.'));return}
    }
    const neti=netiYa(f);
    if(neti<KIASI_CHA_CHINI){
      setKosa(`Atakachopokea ni ${fm(neti)} — chini ya kiwango cha chini cha ${fm(KIASI_CHA_CHINI)}. Mtoa huduma hatatuma.`);
      return;
    }

    // Kuhariri safu iliyopo
    if(hariri){
      setBusy('hifadhi');setKosa('');
      const{data,error}=await supabase.from('payroll').update({
        salary:+f.salary,bonus:+f.bonus||0,allowance:+f.allowance||0,deductions:+f.deductions||0,
        net_pay:neti,
        njia:f.njia,
        bank_code:f.njia==='bank'?f.bank_code.trim().toUpperCase():null,
        namba_ya_akaunti:f.njia==='bank'?f.namba_ya_akaunti.trim():null,
        // Safu iliyoshindwa inarudi kwenye foleni baada ya kurekebishwa
        ...(hariri.pay_status==='imeshindwa'
          ?{payout_id:null,pay_status:'inasubiri',pay_error:null,status:'pending'}:{}),
      }).eq('id',hariri.id).select().single();
      setBusy('');
      if(error){setKosa('Imeshindikana: '+error.message);return}
      setSafu(p=>p.map(x=>x.id===hariri.id?data:x));
      setOngeza(false);setHariri(null);
      setHabari(`${data.employee_name} amesahihishwa.`);
      return;
    }

    const u=mtuAliyechaguliwa;
    setBusy('hifadhi');setKosa('');
    const{data,error}=await supabase.from('payroll').insert({
      run_id:run.id,user_id:u.id,
      employee_name:u.name||u.email,
      role:cheoCha(u),department:null,
      phone:u.phone||null,
      salary:+f.salary,bonus:+f.bonus||0,allowance:+f.allowance||0,deductions:+f.deductions||0,
      net_pay:netiYa({salary:f.salary,bonus:f.bonus,allowance:f.allowance,deductions:f.deductions}),
      month:mwezi,status:'pending',pay_status:'inasubiri',
      njia:f.njia,
      bank_code:f.njia==='bank'?f.bank_code.trim().toUpperCase():null,
      namba_ya_akaunti:f.njia==='bank'?f.namba_ya_akaunti.trim():null,
      // Namba ya mlolongo: malipo ya ngapi kwa mtu huyu mwezi huu
      mlolongo:safu.filter(s=>s.user_id===u.id).length+1,
    }).select().single();
    setBusy('');
    if(error){
      setKosa(/payroll_mtu_mara_moja/.test(error.message)
        ?`${u.name||u.email} ameshawekwa kwenye mzunguko wa ${mwezi}.`
        :'Imeshindikana: '+error.message);
      return;
    }
    setSafu(p=>[...p,data]);setOngeza(false);
    setHabari(`${u.name||u.email} ameongezwa.`);

    // Mzunguko ulikuwa umekamilika, sasa kuna mtu mpya ndani yake.
    // Unarudi kwenye hali ya kutumika ili kitufe cha kutuma kirudi.
    // Idhini iliyopo inabaki — haitolewi upya.
    if(run.hali==='imelipwa'){
      await supabase.from('payroll_runs')
        .update({hali:'imeidhinishwa'}).eq('id',run.id).then(()=>{},()=>{});
      setRun(r=>({...r,hali:'imeidhinishwa'}));
    }
  };

  // Pesa haikutoka — mtoa huduma aliikataa. Tunafuta alama ya
  // malipo ili kinga ya kulipa mara mbili isiizuie milele.
  const jaribuTena=async(s)=>{
    setBusy('jaribu'+s.id);setKosa('');
    const{error}=await supabase.from('payroll').update({
      payout_id:null,pay_status:'inasubiri',pay_error:null,status:'pending',
    }).eq('id',s.id);
    setBusy('');
    if(error){setKosa('Imeshindikana: '+error.message);return}
    setHabari(`${s.employee_name} amerudishwa kwenye foleni. Bonyeza "Tuma mishahara sasa".`);
    soma();
  };

  const ondoa=async(s)=>{
    if(!window.confirm(`Ondoa ${s.employee_name} kwenye mzunguko wa ${mwezi}?`))return;
    const{error}=await supabase.from('payroll').delete().eq('id',s.id);
    if(error){setKosa('Imeshindikana kuondoa: '+error.message);return}
    setSafu(p=>p.filter(x=>x.id!==s.id));
  };

  // ---------- IDHINI ----------
  const pelekaKwaIdhini=async()=>{
    setBusy('peleka');setKosa('');
    const{error}=await supabase.from('payroll_runs').update({
      hali:'inasubiri_idhini',
      jumla:hesabu.jumlaTayari,idadi:hesabu.tayari,
      tarehe_ya_kulipa:tarehe,
    }).eq('id',run.id);
    setBusy('');
    if(error){setKosa('Imeshindikana: '+error.message);return}
    setHabari('Imepelekwa kwa Msimamizi na Afisa Masoko kwa idhini.');
    soma();
  };

  const idhinisha=async()=>{
    setBusy('idhini');setKosa('');setHabari('');
    // Hifadhi jumla na tarehe kabla ya kuidhinisha, ili kumbukumbu
    // ionyeshe kilichoidhinishwa hasa — si kilichokuwepo mwanzoni.
    await supabase.from('payroll_runs').update({
      jumla:hesabu.jumlaTayari,idadi:hesabu.tayari,tarehe_ya_kulipa:tarehe,
    }).eq('id',run.id).then(()=>{},()=>{});
    const d=await ombiLaMalipo(supabase,'mshahara_idhinisha',{run_id:run.id});
    setBusy('');
    if(!d?.success){setKosa(d?.error||t('Imeshindikana.'));return}
    setHabari(d.message||'Umeidhinisha.');
    soma();
  };

  const tumaSasa=async()=>{
    if(!window.confirm(`Tuma mishahara ya ${mwezi} SASA? Pesa itatoka mara moja.`))return;
    setBusy('tuma');setKosa('');setHabari('');
    const d=await ombiLaMalipo(supabase,'mshahara_tuma',{run_id:run.id});
    setBusy('');
    if(!d?.success){setKosa(d?.error||t('Imeshindikana.'));return}
    setHabari(`Wamelipwa ${d.wamelipwa||0}${d.wameshindwa?`, wameshindwa ${d.wameshindwa}`:''}.`);
    soma();
  };

  const badiliSiku=async(v)=>{
    const s=Math.min(Math.max(parseInt(v,10)||1,1),31);
    setSiku(s);
    await supabase.from('system_settings')
      .upsert({key:'siku_ya_mshahara',value:String(s),updated_at:new Date().toISOString()},{onConflict:'key'});
    if(run&&['rasimu','inasubiri_idhini'].includes(run.hali)){
      await supabase.from('payroll_runs')
        .update({tarehe_ya_kulipa:tarehehYaKulipa(mwezi,s)}).eq('id',run.id);
    }
  };

  // Mtu mwenye malipo ambayo BADO hayajatoka hawezi kuongezwa tena —
  // hiyo ingekuwa safu mbili zinazosubiri, na angelipwa mara mbili.
  // Mwenye malipo yaliyokwisha toka anaweza kuongezwa kwa NYONGEZA:
  // alilipwa sehemu, anadai salio.
  const yanayosubiri=new Set(safu.filter(s=>!safuImefungwa(s)).map(s=>s.user_id));
  const walioshalipwa=new Map();
  safu.filter(safuImefungwa).forEach(s=>{
    walioshalipwa.set(s.user_id,(walioshalipwa.get(s.user_id)||0)+(+s.net_pay||0));
  });
  const wanaopatikana=watu.filter(u=>!yanayosubiri.has(u.id));
  const naidhini=anawezaKuidhinisha(user,run);
  const kusubiri=idhiniZilizobaki(run);
  const imefungwa=!unaweezaKuhaririwa(run);

  return(
    <div>
      <PageHead icon="💵" title="Mishahara"
        sub="Mhasibu anaandaa · Msimamizi na Masoko wanaidhinisha · Seva inatuma tarehe ikifika"/>

      {kosa&&<div style={{background:'#FDECEA',border:`1px solid ${NYEKUNDU}`,color:NYEKUNDU,
        padding:12,borderRadius:10,marginBottom:12,fontSize:14}}>{kosa}</div>}
      {habari&&<div style={{background:'#E6F2EC',border:`1px solid ${LINE}`,color:G1,
        padding:12,borderRadius:10,marginBottom:12,fontSize:14}}>{habari}</div>}

      {/* Mwezi na tarehe */}
      <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'flex-end',marginBottom:16}}>
        <Input label={t('Mwezi')} type="month" value={mwezi}
          onChange={e=>setMwezi(e.target.value)} style={{maxWidth:170}}/>
        <Input label={t('Tarehe ya kulipa (kila mwezi)')} type="number" min="1" max="31" value={siku}
          onChange={e=>badiliSiku(e.target.value)} disabled={!naweza||imefungwa} style={{maxWidth:200}}/>
        <div style={{fontSize:13,color:MUT,paddingBottom:10}}>
          Mishahara itatumwa <strong style={{color:INK}}>{tarehe||'—'}</strong>
        </div>
      </div>

      {inasoma?<Empty icon="⏳" text="Inasoma…"/>:!run?(
        <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:12,padding:24,textAlign:'center'}}>
          <div style={{fontSize:40,marginBottom:8}}>📋</div>
          <div style={{fontWeight:700,color:INK,marginBottom:4}}>Hakuna mzunguko wa {mwezi}</div>
          <div style={{fontSize:14,color:MUT,marginBottom:16}}>
            Andaa mzunguko, kisha ongeza wafanyakazi watakaolipwa.
          </div>
          {naweza
            ?<GBtn onClick={andaa} disabled={busy==='andaa'}>
               {busy==='andaa'?'Inaandaa…':'+ Andaa mzunguko wa '+mwezi}
             </GBtn>
            :<div style={{fontSize:13,color:MUT}}>Mhasibu ndiye anayeandaa mzunguko.</div>}
        </div>
      ):(
        <>
          {/* Hali */}
          <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:12,
            padding:16,marginBottom:14,display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
            <Badge color={haliRangi(run.hali)}>{haliLab(run.hali)}</Badge>
            {kusubiri.length>0&&['rasimu','inasubiri_idhini'].includes(run.hali)&&
              <span style={{fontSize:13,color:MANJANO}}>Inasubiri idhini ya: {kusubiri.join(' na ')}</span>}
            {run.admin_ameidhinisha&&
              <span style={{fontSize:12,color:MUT}}>✓ {run.admin_jina||'Msimamizi'}</span>}
            {run.masoko_ameidhinisha&&
              <span style={{fontSize:12,color:MUT}}>✓ {run.masoko_jina||'Afisa Masoko'}</span>}
            {run.maelezo&&<span style={{fontSize:12,color:MUT,width:'100%'}}>{run.maelezo}</span>}
          </div>

          {/* Kutuma kwa tarehe. Mzunguko ukiidhinishwa na tarehe
              bado haijafika, seva itatuma yenyewe asubuhi ya siku
              hiyo — hakuna anayehitajika kuwepo. */}
          {run.hali==='imeidhinishwa'&&hesabu.tayari>0&&(
            <div style={{background:'#E6F2EC',border:`1px solid ${LINE}`,borderRadius:12,
              padding:14,marginBottom:14,fontSize:14,color:INK}}>
              {tarehe>new Date(Date.now()+3*3600*1000).toISOString().slice(0,10)
                ?<>⏱ Imeidhinishwa. Seva itatuma <strong>{fm(hesabu.jumlaTayari)}</strong> kwa
                   watu <strong>{hesabu.tayari}</strong> asubuhi ya <strong>{tarehe}</strong> bila
                   wewe kufanya kitu. Usipotaka kusubiri, bonyeza "Tuma mishahara sasa".</>
                :<>⏱ Tarehe imeshafika. Seva itatuma asubuhi ijayo, au bonyeza
                   "Tuma mishahara sasa" kumaliza leo.</>}
            </div>
          )}

          {/* Hesabu */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',
            gap:10,marginBottom:16}}>
            <SumCard label={t('Jumla itakayotumwa')} value={fm(hesabu.jumlaTayari)} color={G1}/>
            <SumCard label="Watakaolipwa" value={hesabu.tayari}/>
            <SumCard label="Wenye tatizo" value={hesabu.zenyeTatizo}
              color={hesabu.zenyeTatizo?NYEKUNDU:MUT}/>
            <SumCard label="Tarehe" value={tarehe||'—'}/>
          </div>

          {/* Vitendo */}
          <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:16}}>
            {naweza&&!imefungwa&&
              <GBtn onClick={fungua} disabled={!wanaopatikana.length}>+ Ongeza mfanyakazi</GBtn>}
            {naweza&&!imefungwa&&
              <Btn v="ghost" onClick={nakili} disabled={busy==='nakili'}>
                {busy==='nakili'?'Inanakili…':t('Nakili mwezi uliopita')}
              </Btn>}
            {naidhini&&hesabu.tayari>0&&
              <Btn onClick={idhinisha} disabled={busy==='idhini'}>
                {busy==='idhini'?'Inaidhinisha…':'✓ Idhinisha mishahara hii'}
              </Btn>}
            {naweza&&run.hali==='rasimu'&&hesabu.tayari>0&&
              <Btn v="ghost" onClick={pelekaKwaIdhini} disabled={busy==='peleka'}>
                {busy==='peleka'?'Inapeleka…':t('Peleka kwa mwingine aidhinishe')}
              </Btn>}
            {anawezaKutuma(user)&&run.hali==='imeidhinishwa'&&
              <Btn v="danger" onClick={tumaSasa} disabled={busy==='tuma'}>
                {busy==='tuma'?'Inatuma…':'💸 Tuma mishahara sasa'}
              </Btn>}
            {anawezaKutuma(user)&&['inatumwa','imeidhinishwa'].includes(run.hali)&&hesabu.zenyeTatizo===0&&
              <Btn v="ghost" onClick={soma} disabled={inasoma}>{t('Hakiki hali ya malipo')}</Btn>}
          </div>

          {/* Orodha */}
          {!safu.length?<Empty icon="👥" text="Hakuna mfanyakazi kwenye mzunguko huu bado"/>:(
            <div style={{display:'grid',gap:10}}>
              {safu.map(s=>{
                const tatizo=sababuYaKutolipwa(s);
                return(
                  <div key={s.id} style={{background:'#fff',border:`1px solid ${tatizo?NYEKUNDU:LINE}`,
                    borderLeft:`4px solid ${tatizo?NYEKUNDU:G1}`,borderRadius:12,padding:14}}>
                    <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
                      <div style={{minWidth:200}}>
                        <div style={{fontWeight:700,color:INK}}>
                          {s.employee_name} <Badge>{cheoLab(s.role)}</Badge>
                        </div>
                        <div style={{fontSize:13,color:MUT,marginTop:2}}>
                          {njiaYa(s)==='bank'?'🏦 ':'📱 '}
                          {lengoLaMalipo(s)||t('hana namba')} · msingi {fm(s.salary)}
                          {+s.deductions>0&&` · makato ${fm(s.deductions)}`}
                        </div>
                        {tatizo&&<div style={{fontSize:13,color:NYEKUNDU,marginTop:4}}>⚠ {tatizo}</div>}
                        {s.pay_error&&<div style={{fontSize:13,color:NYEKUNDU,marginTop:4}}>
                          Malipo yameshindwa: {s.pay_error}</div>}
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div style={{fontWeight:800,color:tatizo?MUT:G1,fontSize:17}}>{fm(netiYa(s))}</div>
                        {s.pay_status&&s.pay_status!=='inasubiri'&&
                          <div style={{fontSize:12,color:MUT}}>{s.pay_status}</div>}
                        {naweza&&!imefungwa&&!safuImefungwa(s)&&
                          <div style={{marginTop:6,display:'flex',gap:10,justifyContent:'flex-end'}}>
                            {inawezaKujaribiwaTena(s)&&
                              <button onClick={()=>jaribuTena(s)} disabled={busy==='jaribu'+s.id}
                                style={{background:'none',border:'none',color:G1,fontSize:13,
                                  cursor:'pointer',padding:0,fontWeight:700}}>{t('Jaribu tena')}</button>}
                            <button onClick={()=>funguaKuhariri(s)} style={{background:'none',
                              border:'none',color:G1,fontSize:13,cursor:'pointer',padding:0}}>
                              Badilisha
                            </button>
                            <button onClick={()=>ondoa(s)} style={{background:'none',
                              border:'none',color:NYEKUNDU,fontSize:13,cursor:'pointer',padding:0}}>
                              Ondoa
                            </button>
                          </div>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Fomu ya kuongeza */}
      <Modal open={ongeza} onClose={()=>{setOngeza(false);setHariri(null)}}
        title={hariri?`Badilisha mshahara — ${hariri.employee_name}`:t('Ongeza mfanyakazi')}>
        {!hariri&&
          <Sel label={t('Mfanyakazi')} value={f.user_id} onChange={e=>chagua(e.target.value)}
            options={[{value:'',label:'— Chagua —'},
              ...wanaopatikana.map(u=>({value:u.id,
              label:walioshalipwa.has(u.id)
                ?`${u.name||u.email} — NYONGEZA (ameshalipwa ${fm(walioshalipwa.get(u.id))})`
                :`${u.name||u.email} (${cheoLab(cheoCha(u))})`}))]}/>}

        {!hariri&&f.user_id&&walioshalipwa.has(f.user_id)&&
          <div style={{background:'#FFF7E6',border:`1px solid ${MANJANO}`,borderRadius:10,
            padding:12,margin:'10px 0',fontSize:13,color:MANJANO}}>
            Ameshalipwa <strong>{fm(walioshalipwa.get(f.user_id))}</strong> mwezi huu.
            Kiasi utakachoweka hapa ni <strong>nyongeza</strong>, si mshahara mzima —
            kitatumwa juu ya kile alichokwisha pokea.
          </div>}

        {mtuAliyechaguliwa&&(
          <div style={{background:'#F6F8F7',border:`1px solid ${LINE}`,borderRadius:10,
            padding:12,margin:'10px 0',fontSize:13,color:MUT}}>
            <div>{t('Namba ya simu:')}<strong style={{color:simuSahihi(mtuAliyechaguliwa.phone)?INK:NYEKUNDU}}>
              {mtuAliyechaguliwa.phone||t('hana namba')}</strong></div>
            {f.njia==='mobile'&&!simuSahihi(mtuAliyechaguliwa.phone)&&
              <div style={{color:NYEKUNDU,marginTop:4}}>
                Namba hii haitapokea pesa. Irekebishe kwenye wasifu wake kwanza.
              </div>}
            {f.njia==='bank'&&
              <div style={{marginTop:4}}>
                Pesa itaenda benki. Simu hii itatumika kumtumia SMS ya taarifa pekee.
              </div>}
            {deniLake>0&&<div style={{marginTop:6}}>{t('Deni lililobaki:')}<strong style={{color:MANJANO}}>{fm(deniLake)}</strong>
            </div>}
          </div>
        )}

        <Sel label="Atalipwa wapi?" value={f.njia}
          onChange={e=>setF(p=>({...p,njia:e.target.value}))}
          options={Object.entries(NJIA).map(([v,l])=>({value:v,label:l}))}/>
        {f.njia==='bank'&&(
          <div style={{display:'grid',gridTemplateColumns:'1fr 1.4fr',gap:10}}>
            <Input label={t('Msimbo wa benki')} placeholder="CRDB" value={f.bank_code}
              onChange={e=>setF(p=>({...p,bank_code:e.target.value}))}/>
            <Input label={t('Namba ya akaunti')} value={f.namba_ya_akaunti}
              onChange={e=>setF(p=>({...p,namba_ya_akaunti:e.target.value}))}/>
          </div>
        )}

        <Input label={t('Mshahara wa msingi (TZS)')} type="number" value={f.salary}
          onChange={e=>wekaMshahara(e.target.value)}/>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
          <Input label="Bonus" type="number" value={f.bonus}
            onChange={e=>setF(p=>({...p,bonus:e.target.value}))}/>
          <Input label="Posho" type="number" value={f.allowance}
            onChange={e=>setF(p=>({...p,allowance:e.target.value}))}/>
        </div>
        <Input label={t('Makato (deni)')} type="number" value={f.deductions}
          onChange={e=>setF(p=>({...p,deductions:e.target.value}))}/>
        {makatoNiMakubwa(f.deductions,f.salary)&&
          <div style={{fontSize:13,color:MANJANO,marginTop:-4,marginBottom:8}}>
            Makato yamezidi nusu ya mshahara. Mfanyakazi atabaki na kidogo mno mwezi huu.
          </div>}

        <div style={{background:netiYa(f)&&netiYa(f)<KIASI_CHA_CHINI?'#FDECEA':'#E6F2EC',
          borderRadius:10,padding:12,margin:'10px 0',
          display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span style={{color:MUT,fontSize:14}}>Atakachopokea</span>
          <strong style={{color:netiYa(f)&&netiYa(f)<KIASI_CHA_CHINI?NYEKUNDU:G1,fontSize:19}}>
            {fm(netiYa(f))}
          </strong>
        </div>
        {netiYa(f)>0&&netiYa(f)<KIASI_CHA_CHINI&&
          <div style={{fontSize:13,color:NYEKUNDU,marginBottom:10}}>
            Mtoa huduma hatatuma chini ya {fm(KIASI_CHA_CHINI)}.
          </div>}

        <GBtn onClick={hifadhi} disabled={busy==='hifadhi'||(!hariri&&!f.user_id)}>
          {busy==='hifadhi'?'Inahifadhi…':hariri?'Hifadhi mabadiliko':t('Hifadhi')}
        </GBtn>
      </Modal>
    </div>
  );
}
