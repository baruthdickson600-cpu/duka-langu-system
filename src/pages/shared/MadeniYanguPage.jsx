import React,{useState,useEffect,useMemo,useCallback} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {supabase} from '../../config/supabase';
import {Modal,Btn,Input,Badge,Empty} from '../../components/UI';
import {API_BASE} from '../../config/api';
import {fmtMoney} from '../../utils/helpers';
import {
  haliLab,haliRangi,haliIkoni,salio,limechelewa,sikuZaKuchelewa,
  anawezaKulipa,
} from '../../utils/madeni';
import {safishaSimu,simuNiSahihi} from '../../utils/wafanyakazi';

// ============================================================
// DukaLangu — DENI LANGU
//
// Kila mfanyakazi anaona deni lake hapa, na analipa hapa hapa:
// anaweka namba yake na kiasi, anapokea push, anaweka PIN.
//
// Deni LINAPUNGUA pale server inapothibitisha na Snippe — si
// pale kivinjari kinapodhani malipo yamefanikiwa. Kwa hiyo
// ukurasa huu unauliza server hali halisi, hauamini chenyewe.
// ============================================================

const G1='#0A6E47',G2='#06502F',INK='#17231D',MUT='#5C6A62',LINE='#D6E2DB';
const NYEKUNDU='#C2412D',MANJANO='#B45309';

const ombi=async(action,mwili)=>{
  let token='';
  try{const{data}=await supabase.auth.getSession();token=data?.session?.access_token||''}catch(_){}
  const r=await fetch(`${API_BASE}/api/payments?action=${action}`,{
    method:'POST',
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(mwili||{}),
  });
  const d=await r.json().catch(()=>({}));
  if(!r.ok&&!d?.error)d.error=r.status===401?'Ingia upya kisha jaribu tena.':'Server imerudisha kosa '+r.status+'.';
  return d;
};

export default function MadeniYanguPage(){
  const{t}=useLugha();
  const{user}=useApp();
  const[madeni,setMadeni]=useState(null);
  const[malipo,setMalipo]=useState([]);
  const[kosa,setKosa]=useState('');
  const[lipa,setLipa]=useState(null);

  const pakua=useCallback(async()=>{
    setKosa('');
    try{
      const[a,b]=await Promise.all([
        supabase.from('staff_debts_view').select('*').eq('user_id',user?.id).order('created_at',{ascending:false}),
        supabase.from('staff_debt_payments').select('*').eq('user_id',user?.id).order('created_at',{ascending:false}),
      ]);
      if(a.error)setKosa(hitilafu(a.error));
      setMadeni(a.data||[]);
      setMalipo(b.data||[]);
    }catch(e){setKosa(hitilafu(e));setMadeni([])}
  },[user?.id]);
  useEffect(()=>{if(user?.id)pakua()},[user?.id,pakua]);

  const hai=useMemo(()=>(madeni||[]).filter(d=>d.hali!=='cancelled'),[madeni]);
  const jumlaSalio=useMemo(()=>hai.reduce((j,d)=>j+Number(d.salio||0),0),[hai]);
  const zimechelewa=useMemo(()=>hai.filter(d=>d.limechelewa).length,[hai]);

  // Malipo yaliyokwama: mtu alilipa lakini hayajathibitishwa.
  // Yasionekane ni pesa iliyopotea.
  const yaliyokwama=useMemo(()=>(malipo||[]).filter(m=>
    m.status==='pending'&&Date.now()-new Date(m.created_at).getTime()>10*60000),[malipo]);

  if(madeni===null)return <div className="page-enter" style={{padding:'20px 0',fontSize:13,color:MUT}}>Inasoma…</div>;

  return <div className="page-enter" style={{maxWidth:680}}>
    <div style={{marginBottom:14}}>
      <h2 style={{fontSize:21,fontWeight:900,color:G1,margin:'0 0 3px'}}>💳 Deni Langu</h2>
      <p style={{fontSize:12,color:MUT,margin:0}}>{t('Madeni yaliyoandikwa kwenye akaunti yako')}</p>
    </div>

    {jumlaSalio>0
      ?<div style={{background:zimechelewa?'linear-gradient(135deg,#C2412D,#991B1B)':`linear-gradient(140deg,${G2},${G1})`,
        borderRadius:20,padding:'20px 22px',marginBottom:14,color:'#fff'}}>
        <div style={{fontSize:10.5,fontWeight:800,opacity:.88,letterSpacing:'.1em'}}>{t('JUMLA UNAYODAIWA')}</div>
        <div style={{fontSize:34,fontWeight:900,lineHeight:1.15,margin:'2px 0 4px'}}>{fmtMoney(jumlaSalio)}</div>
        <div style={{fontSize:12,opacity:.9,lineHeight:1.6}}>
          {zimechelewa>0
            ?`Madeni ${zimechelewa} muda wake umepita. Lipa leo.`
            :`Madeni ${hai.length}. Lipa mapema.`}
        </div>
      </div>
      :<div style={{background:'#E6F2EC',border:'1px solid #BFE0CE',borderRadius:16,padding:'16px 18px',
        marginBottom:14,fontSize:13.5,fontWeight:700,color:'#15803D'}}>{t('Hauna deni lolote. Safi.')}</div>}

    {yaliyokwama.length>0&&<div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:13,
      padding:'12px 15px',marginBottom:14,fontSize:12.5,color:'#92400E',lineHeight:1.7}}>
      <b>Una malipo {yaliyokwama.length} ambayo bado hayajathibitishwa.</b> Kama ulikwisha weka PIN
      na pesa imetoka, bonyeza <b>Angalia tena</b> kwenye deni husika. Kama haijathibitika,
      mjulishe mhasibu — usilipe mara mbili.
    </div>}

    {hai.map(d=>{
      const yake=(malipo||[]).filter(m=>m.debt_id===d.id);
      return <KadiYaDeni key={d.id} d={d} malipo={yake} user={user}
        onLipa={()=>setLipa(d)} onPakua={pakua}/>;
    })}

    {!hai.length&&<div className="card" style={{padding:'26px 0'}}>
      <Empty icon="💳" text="Hakuna deni kwenye akaunti yako"/>
    </div>}

    {/* Madeni yaliyofutwa — yanabaki kwenye rekodi */}
    {(madeni||[]).some(d=>d.hali==='cancelled')&&
      <Yaliyofutwa madeni={madeni.filter(d=>d.hali==='cancelled')}/>}

    {kosa&&<div style={{background:'#FBECE9',borderRadius:12,padding:'11px 14px',marginTop:12,
      fontSize:12,color:'#B91C1C',lineHeight:1.6}}>{kosa}</div>}

    <LipaDeni d={lipa} user={user} onClose={()=>setLipa(null)} onLipwa={pakua}/>
  </div>;
}

function KadiYaDeni({d,malipo,user,onLipa,onPakua}){
  const{t}=useLugha();
  const[funua,setFunua]=useState(false);
  const hali=d.hali||'unpaid';
  const asilimia=Number(d.amount)>0?Math.round((Number(d.kulipwa||0)/Number(d.amount))*100):0;
  const yaliyolipwa=malipo.filter(m=>m.status==='paid');

  return <div className="card" style={{marginBottom:12,
    borderLeft:`4px solid ${d.limechelewa?NYEKUNDU:haliRangi(hali)}`}}>
    <div style={{display:'flex',gap:10,alignItems:'flex-start',flexWrap:'wrap'}}>
      <div style={{flex:'1 1 200px',minWidth:0}}>
        <div style={{display:'flex',gap:7,alignItems:'center',flexWrap:'wrap'}}>
          <span style={{fontSize:14.5,fontWeight:800,color:INK}}>{d.kichwa}</span>
          <Badge color={haliRangi(hali)}>{haliIkoni(hali)} {haliLab(hali)}</Badge>
          {d.limechelewa&&<Badge color={NYEKUNDU}>Imechelewa siku {sikuZaKuchelewa(d)}</Badge>}
        </div>
        {d.maelezo&&<div style={{fontSize:12,color:MUT,marginTop:4,lineHeight:1.6}}>{d.maelezo}</div>}
        <div style={{fontSize:11,color:MUT,marginTop:4}}>
          Imeandikwa na {d.created_by_name||'mhasibu'}
          {d.due_date?` · lipe kabla ya ${d.due_date}`:''}
        </div>
      </div>
      <div style={{flex:'none',textAlign:'right'}}>
        <div style={{fontSize:20,fontWeight:900,color:Number(d.salio)>0?NYEKUNDU:G1}}>
          {fmtMoney(d.salio)}
        </div>
        <div style={{fontSize:10.5,color:MUT}}>kati ya {fmtMoney(d.amount)}</div>
      </div>
    </div>

    {Number(d.kulipwa)>0&&<div style={{marginTop:10}}>
      <div style={{height:6,borderRadius:999,background:'#EEF3F0',overflow:'hidden'}}>
        <div style={{width:Math.min(100,asilimia)+'%',height:'100%',background:G1}}/>
      </div>
      <div style={{fontSize:10.5,color:MUT,marginTop:4}}>Umelipa {fmtMoney(d.kulipwa)} ({asilimia}%)</div>
    </div>}

    <div style={{display:'flex',gap:7,marginTop:12,flexWrap:'wrap'}}>
      {Number(d.salio)>0&&anawezaKulipa(user,d)&&
        <Btn style={{flex:'1 1 150px'}} onClick={onLipa}>{t('Lipa sasa')}</Btn>}
      {malipo.length>0&&<Btn v="ghost" style={{flex:'0 0 auto',padding:'9px 14px',fontSize:12}}
        onClick={()=>setFunua(v=>!v)}>
        {funua?'Ficha malipo':`Malipo (${yaliyolipwa.length})`}
      </Btn>}
      <Btn v="ghost" style={{flex:'0 0 auto',padding:'9px 14px',fontSize:12}} onClick={onPakua}>
        Angalia tena
      </Btn>
    </div>

    {funua&&<div style={{marginTop:10,borderTop:`1px solid #F1F6F3`,paddingTop:8}}>
      {malipo.map(m=>(
        <div key={m.id} style={{display:'flex',justifyContent:'space-between',gap:10,
          padding:'7px 0',fontSize:12.5,borderBottom:'1px solid #F6F8F7',flexWrap:'wrap'}}>
          <div>
            <b style={{color:INK}}>{fmtMoney(m.amount)}</b>
            <span style={{fontSize:11,color:MUT,marginLeft:7}}>
              {m.njia==='mkono'?`taslimu — ${m.recorded_by_name||'mhasibu'}`:t('kwa simu')}
            </span>
          </div>
          <Badge color={m.status==='paid'?G1:m.status==='pending'?MANJANO:NYEKUNDU}>
            {m.status==='paid'?'Imethibitishwa':m.status==='pending'?'Inasubiri':'Haikufaulu'}
          </Badge>
        </div>
      ))}
    </div>}
  </div>;
}

function Yaliyofutwa({madeni}){
  const[wazi,setWazi]=useState(false);
  return <div className="card" style={{marginTop:12}}>
    <button onClick={()=>setWazi(v=>!v)} style={{background:'none',border:'none',cursor:'pointer',
      padding:0,fontSize:12.5,fontWeight:800,color:MUT}}>
      {wazi?'▾':'▸'} Madeni yaliyofutwa ({madeni.length})
    </button>
    {wazi&&<div style={{marginTop:9}}>
      {madeni.map(d=>(
        <div key={d.id} style={{padding:'8px 0',borderTop:'1px solid #F6F8F7',fontSize:12.5}}>
          <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
            <span style={{color:INK,textDecoration:'line-through'}}>{d.kichwa}</span>
            <span style={{color:MUT}}>{fmtMoney(d.amount)}</span>
          </div>
          <div style={{fontSize:11,color:MUT,marginTop:3,lineHeight:1.6}}>
            Limefutwa na {d.cancelled_by_name||'—'}
            {d.cancelled_reason?`: ${d.cancelled_reason}`:''}
          </div>
        </div>
      ))}
    </div>}
  </div>;
}

// ============================================================
// KULIPA — namba, kiasi, push, PIN
// ============================================================
function LipaDeni({d,user,onClose,onLipwa}){
  const{t}=useLugha();
  const[simu,setSimu]=useState('');
  const[kiasi,setKiasi]=useState('');
  const[hatua,setHatua]=useState('fomu');   // fomu | inasubiri | imefaulu | imeshindwa
  const[ujumbe,setUjumbe]=useState('');
  const[kosa,setKosa]=useState('');
  const[ref,setRef]=useState('');
  const[salioJipya,setSalioJipya]=useState(null);

  // Inaandaliwa MARA MOJA dirisha linapofunguka (d.id), si kila
  // `user` au `d` inapobadilika. Wasifu ukipakiwa upya wakati
  // mtu anaandika kiasi, kiasi chake kingefutwa — na hilo
  // lilitokea kwenye jaribio.
  const deniId=d?.id;
  useEffect(()=>{
    if(!deniId)return;
    setSimu(user?.phone||'');setKiasi(String(Math.round(Number(d?.salio||0))));
    setHatua('fomu');setUjumbe('');setKosa('');setRef('');setSalioJipya(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[deniId]);

  // Webhook ikichelewa, uliza server mwenyewe
  useEffect(()=>{
    if(hatua!=='inasubiri'||!ref)return;
    let imesimama=false,mara=0;
    const uliza=async()=>{
      if(imesimama||mara++>20)return;
      try{
        const r=await fetch(`${API_BASE}/api/payments?action=deni_status&reference=${encodeURIComponent(ref)}`);
        const x=await r.json().catch(()=>({}));
        if(imesimama)return;
        if(x.status==='paid'){setHatua('imefaulu');setSalioJipya(x.salio);onLipwa?.();return}
        if(x.status==='failed'){setHatua('imeshindwa');
          setKosa('Malipo hayakufaulu. Hakuna pesa iliyotoka. Jaribu tena.');return}
      }catch(_){}
      if(!imesimama)setTimeout(uliza,5000);
    };
    const t=setTimeout(uliza,5000);
    return()=>{imesimama=true;clearTimeout(t)};
  },[hatua,ref,onLipwa]);

  if(!d)return null;
  const salioLa=Math.round(Number(d.salio||0));
  const kiasiN=Math.round(Number(kiasi)||0);

  const anza=async()=>{
    setKosa('');
    if(!simuNiSahihi(simu))return setKosa(t('Namba ya simu si sahihi — tumia 0713000000.'));
    if(kiasiN<1)return setKosa(t('Weka kiasi unachotaka kulipa.'));
    if(kiasiN>salioLa)return setKosa(`Deni lako ni ${fmtMoney(salioLa)}. Huwezi kulipa zaidi.`);
    setHatua('inasubiri');setUjumbe(t('Inatuma ombi…'));
    const r=await ombi('deni_lipa',{debt_id:d.id,phone:safishaSimu(simu),amount:kiasiN});
    if(!r?.success){setHatua('fomu');setKosa(r?.error||t('Imeshindikana kuanzisha malipo.'));return}
    setRef(r.reference);setUjumbe(r.message||t('Angalia simu yako — weka PIN.'));
  };

  return <Modal open onClose={hatua==='inasubiri'?undefined:onClose} title={t('Lipa deni')}>
    <div style={{background:'#F6F8F7',borderRadius:13,padding:'13px 15px',marginBottom:14}}>
      <div style={{fontSize:13.5,fontWeight:800,color:INK}}>{d.kichwa}</div>
      <div style={{fontSize:12,color:MUT,marginTop:3}}>Unadaiwa {fmtMoney(salioLa)}</div>
    </div>

    {hatua==='fomu'&&<>
      <Input label={t('Namba ya simu ya kulipia *')} value={simu}
        onChange={e=>setSimu(safishaSimu(e.target.value))} placeholder="0713000000"/>
      <div style={{fontSize:11,color:MUT,marginTop:-6,marginBottom:10,lineHeight:1.6}}>
        Push itakuja kwenye namba hii. Weka namba yenye pesa.
      </div>

      <Input label={t('Kiasi unacholipa *')} type="number" value={kiasi}
        onChange={e=>setKiasi(e.target.value)}/>
      <div style={{display:'flex',gap:6,marginTop:-4,marginBottom:12,flexWrap:'wrap'}}>
        {[0.25,0.5,1].map(x=>{
          const v=Math.round(salioLa*x);
          return <button key={x} onClick={()=>setKiasi(String(v))} style={{padding:'5px 11px',
            borderRadius:9,border:`1px solid ${LINE}`,background:kiasiN===v?'#E6F2EC':'#fff',
            color:kiasiN===v?G1:MUT,fontSize:11.5,fontWeight:700,cursor:'pointer'}}>
            {x===1?'Lipa lote':`${x*100}%`} · {fmtMoney(v)}
          </button>;
        })}
      </div>

      {kosa&&<div style={{background:'#FBECE9',color:NYEKUNDU,fontSize:12.5,fontWeight:600,
        padding:'10px 13px',borderRadius:11,marginBottom:10,lineHeight:1.6}}>{kosa}</div>}

      <div style={{display:'flex',gap:8}}>
        <Btn v="ghost" style={{flex:1}} onClick={onClose}>Acha</Btn>
        <Btn style={{flex:2}} onClick={anza}>Lipa {fmtMoney(kiasiN)}</Btn>
      </div>
    </>}

    {hatua==='inasubiri'&&<div style={{textAlign:'center',padding:'10px 0'}}>
      <div style={{fontSize:40,marginBottom:10}}>📲</div>
      <div style={{fontSize:14.5,fontWeight:800,color:INK,marginBottom:6}}>{ujumbe}</div>
      <div style={{fontSize:12.5,color:MUT,lineHeight:1.7}}>
        Weka PIN yako kwenye simu. Usifunge ukurasa huu — tunasubiri uthibitisho.
      </div>
      <div style={{marginTop:14,height:5,borderRadius:999,background:'#EEF3F0',overflow:'hidden'}}>
        <div style={{width:'40%',height:'100%',background:G1,animation:'dlSogea 1.4s ease-in-out infinite'}}/>
      </div>
      <style>{`@keyframes dlSogea{0%{margin-left:-40%}100%{margin-left:100%}}`}</style>
    </div>}

    {hatua==='imefaulu'&&<div style={{textAlign:'center',padding:'10px 0'}}>
      <div style={{fontSize:40,marginBottom:10}}>✅</div>
      <div style={{fontSize:15,fontWeight:800,color:G1,marginBottom:6}}>{t('Malipo yamethibitishwa')}</div>
      <div style={{fontSize:12.5,color:MUT,lineHeight:1.7,marginBottom:14}}>
        Umelipa {fmtMoney(kiasiN)}.
        {salioJipya!=null&&(Number(salioJipya)>0
          ?` Salio lako sasa ni ${fmtMoney(salioJipya)}.`
          :' Deni lako limeisha kabisa.')}
      </div>
      <Btn style={{width:'100%'}} onClick={onClose}>{t('Sawa')}</Btn>
    </div>}

    {hatua==='imeshindwa'&&<div style={{textAlign:'center',padding:'10px 0'}}>
      <div style={{fontSize:40,marginBottom:10}}>❌</div>
      <div style={{fontSize:15,fontWeight:800,color:NYEKUNDU,marginBottom:6}}>Haikufaulu</div>
      <div style={{fontSize:12.5,color:MUT,lineHeight:1.7,marginBottom:14}}>{kosa}</div>
      <div style={{display:'flex',gap:8}}>
        <Btn v="ghost" style={{flex:1}} onClick={onClose}>Funga</Btn>
        <Btn style={{flex:1}} onClick={()=>{setHatua('fomu');setKosa('')}}>{t('Jaribu tena')}</Btn>
      </div>
    </div>}
  </Modal>;
}

function hitilafu(e){
  const m=String(e?.message||e||'');
  if(e?.code==='PGRST205'||/staff_debts/.test(m))
    return 'Mfumo wa madeni bado haujaandaliwa. Mwambie msimamizi aendeshe madeni-migration.sql.';
  if(e?.code==='42501'||/permission denied/i.test(m))
    return t('Hauruhusiwi kuona madeni haya.');
  return m||t('Imeshindikana kusoma madeni.');
}

// ============================================================
// UKUMBUSHO WA DASHIBODI
// ============================================================
export function DeniUkumbusho({onNav}){
  const{t}=useLugha();
  const{user}=useApp();
  const[salioL,setSalioL]=useState(0);
  const[zimechelewa,setZimechelewa]=useState(0);

  useEffect(()=>{
    if(!user?.id)return;
    let imefungwa=false;
    supabase.from('staff_debts_view').select('salio,limechelewa,hali').eq('user_id',user.id)
      .then(({data})=>{
        if(imefungwa||!data)return;
        const hai=data.filter(d=>d.hali!=='cancelled');
        setSalioL(hai.reduce((j,d)=>j+Number(d.salio||0),0));
        setZimechelewa(hai.filter(d=>d.limechelewa&&Number(d.salio)>0).length);
      },()=>{});
    return()=>{imefungwa=true};
  },[user?.id]);

  if(salioL<=0)return null;

  return <div style={{background:zimechelewa?'#FBECE9':'#FFF8E6',
    border:`1px solid ${zimechelewa?'#F3CFC8':'#F2D98B'}`,borderRadius:16,padding:'14px 16px',
    marginBottom:16,display:'flex',gap:13,alignItems:'center',flexWrap:'wrap'}}>
    <div style={{width:40,height:40,borderRadius:13,flex:'none',display:'flex',alignItems:'center',
      justifyContent:'center',fontSize:19,background:zimechelewa?'#F6DAD4':'#FBEFC8'}}>💳</div>
    <div style={{flex:'1 1 200px',minWidth:0}}>
      <div style={{fontSize:13.5,fontWeight:800,color:zimechelewa?'#991B1B':'#92400E'}}>
        Unadaiwa {fmtMoney(salioL)}
      </div>
      <div style={{fontSize:11.5,color:zimechelewa?'#7F1D1D':'#92400E',marginTop:3,lineHeight:1.6}}>
        {zimechelewa>0?`Madeni ${zimechelewa} muda wake umepita — lipa leo.`:t('Lipa mapema.')}
      </div>
    </div>
    {onNav&&<button onClick={()=>onNav('madeni')} style={{flex:'none',padding:'9px 16px',
      borderRadius:11,cursor:'pointer',fontSize:12.5,fontWeight:800,border:'none',
      background:zimechelewa?NYEKUNDU:G1,color:'#fff'}}>{t('Lipa sasa')}</button>}
  </div>;
}
