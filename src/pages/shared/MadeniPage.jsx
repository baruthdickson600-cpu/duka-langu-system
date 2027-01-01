import React,{useState,useEffect,useMemo,useCallback} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {supabase} from '../../config/supabase';
import {Modal,Btn,Input,Sel,Badge,Empty} from '../../components/UI';
import {API_BASE} from '../../config/api';
import {fmtMoney} from '../../utils/helpers';
import {
  haliLab,haliRangi,haliIkoni,sikuZaKuchelewa,
  anawezaKuandika,anawezaKufuta,sababuYaKutofuta,smsDeniJipya,
} from '../../utils/madeni';
import {CHEO_ZA_KAZI,cheoCha,cheoLab} from '../../utils/wafanyakazi';

// ============================================================
// DukaLangu — MADENI YA WAFANYAKAZI (mhasibu / msimamizi)
//
// Mhasibu anaandika madeni kwenye akaunti za wafanyakazi wote,
// pamoja na yake mwenyewe. Kwa hiyo ukurasa huu umejengwa
// kuonyesha, si kuficha:
//
//   · Mfanyakazi ANACHAGULIWA kutoka mfumoni, si kuandikwa.
//     Jina lililoandikwa kwa mkono halifikii akaunti ya mtu.
//   · Kiasi HAKIHARIRIWI. Deni likikosewa, linafutwa kwa
//     sababu iliyoandikwa, na jipya linaandikwa.
//   · Mhasibu HAWEZI kufuta deni lake mwenyewe — msimamizi
//     pekee. Kitufe chenyewe kinamwambia hivyo.
//   · Deni lake mwenyewe lina alama inayoonekana wazi.
// ============================================================

const G1='#0A6E47',G2='#06502F',INK='#17231D',MUT='#5C6A62',LINE='#D6E2DB';
const NYEKUNDU='#C2412D',MANJANO='#B45309';

// ============================================================
// SMS — njia ileile inayotumika kwa SMS zote za mfumo:
// POST /api/send-sms moja kwa moja, ujumbe umeandaliwa hapa.
//
// Hapo awali tulipitisha kwa /api/payments ili SEVA isome deni
// upya kwenye database kabla ya kutuma. Hatua hiyo ya ziada
// ndiyo iliyokuwa inakwama ("Deni halijapatikana") — seva
// haikuweza kusoma safu iliyokuwa imeandikwa sekunde moja
// iliyopita. Data yote inayohitajika ipo hapa tayari, kwa hiyo
// hatua hiyo haikuwa na faida yoyote.
// ============================================================
async function tumaSms(phone,message){
  if(!phone)return{ok:false,error:'Hakuna namba ya simu.'};
  try{
    const r=await fetch(API_BASE+'/api/send-sms',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({phone,message}),
    });
    const d=await r.json().catch(()=>({}));
    if(d?.success)return{ok:true};
    return{ok:false,error:d?.error||`Beem imekataa (${r.status})`};
  }catch(e){return{ok:false,error:e?.message||'Hakuna mtandao.'}}
}

const leo=()=>{
  const x=new Date(Date.now()+3*3600000);   // EAT
  return x.toISOString().slice(0,10);
};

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

export default function MadeniPage(){
  const{t}=useLugha();
  const{user}=useApp();
  const[madeni,setMadeni]=useState(null);
  const[malipo,setMalipo]=useState([]);
  const[watu,setWatu]=useState([]);
  const[kosa,setKosa]=useState('');
  const[jibu,setJibu]=useState(null);
  const[andika,setAndika]=useState(false);
  const[futa,setFuta]=useState(null);
  const[mkono,setMkono]=useState(null);
  const[kichujio,setKichujio]=useState('wazi');
  const[tafuta,setTafuta]=useState('');

  const pakua=useCallback(async()=>{
    setKosa('');
    try{
      const[a,b,c]=await Promise.all([
        supabase.from('staff_debts_view').select('*').order('created_at',{ascending:false}),
        supabase.from('staff_debt_payments').select('*').order('created_at',{ascending:false}),
        supabase.from('users').select('*'),
      ]);
      if(a.error){setKosa(hitilafu(a.error));setMadeni([])}
      else setMadeni(a.data||[]);
      setMalipo(b.data||[]);
      setWatu((c.data||[]).filter(u=>CHEO_ZA_KAZI.includes(cheoCha(u))));
    }catch(e){setKosa(hitilafu(e));setMadeni([])}
  },[]);
  useEffect(()=>{pakua()},[pakua]);

  const hai=useMemo(()=>(madeni||[]).filter(d=>d.hali!=='cancelled'),[madeni]);
  const m=useMemo(()=>{
    const x={jumla:0,salio:0,wadaiwa:new Set(),zimechelewa:0};
    hai.forEach(d=>{
      x.jumla+=Number(d.amount||0);
      x.salio+=Number(d.salio||0);
      if(Number(d.salio)>0){x.wadaiwa.add(d.user_id);if(d.limechelewa)x.zimechelewa++}
    });
    return x;
  },[hai]);

  const orodha=useMemo(()=>{
    let l=madeni||[];
    if(kichujio==='wazi')l=l.filter(d=>Number(d.salio)>0&&d.hali!=='cancelled');
    else if(kichujio==='zimechelewa')l=l.filter(d=>d.limechelewa);
    else if(kichujio==='zimelipwa')l=l.filter(d=>d.hali==='paid');
    else if(kichujio==='zimefutwa')l=l.filter(d=>d.hali==='cancelled');
    if(tafuta){
      const q=tafuta.toLowerCase();
      l=l.filter(d=>[d.jina,d.kichwa,d.maelezo].some(x=>String(x||'').toLowerCase().includes(q)));
    }
    return l;
  },[madeni,kichujio,tafuta]);

  const naweza=anawezaKuandika(user);

  if(madeni===null)return <div className="page-enter" style={{padding:'20px 0',fontSize:13,color:MUT}}>Inasoma…</div>;

  const VICHUJIO=[
    {v:'wazi',l:'Yanayodaiwa',n:hai.filter(d=>Number(d.salio)>0).length,rangi:NYEKUNDU},
    {v:'zimechelewa',l:'Yamechelewa',n:m.zimechelewa,rangi:MANJANO},
    {v:'zimelipwa',l:'Yamelipwa',n:(madeni||[]).filter(d=>d.hali==='paid').length,rangi:G1},
    {v:'zimefutwa',l:'Yamefutwa',n:(madeni||[]).filter(d=>d.hali==='cancelled').length,rangi:MUT},
    {v:'yote',l:'Yote',n:(madeni||[]).length,rangi:INK},
  ];

  return <div className="page-enter">
    <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start',
      flexWrap:'wrap',marginBottom:14}}>
      <div>
        <h2 style={{fontSize:21,fontWeight:900,color:G1,margin:'0 0 3px'}}>💳 Madeni ya Wafanyakazi</h2>
        <p style={{fontSize:12,color:MUT,margin:0}}>
          Kila mfanyakazi anaona deni lake kwenye akaunti yake
        </p>
      </div>
      {naweza&&<Btn onClick={()=>setAndika(true)}>+ Andika deni</Btn>}
    </div>

    {jibu&&<div style={{background:jibu.ok?'#E6F2EC':'#FBECE9',color:jibu.ok?'#15803D':'#B91C1C',
      padding:'11px 15px',borderRadius:12,marginBottom:12,fontWeight:600,fontSize:13,
      lineHeight:1.6}}>{jibu.text}</div>}

    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(135px,100%),1fr))',gap:10,marginBottom:14}}>
      <Kadi lab={t('Jumla inayodaiwa')} v={fmtMoney(m.salio)} rangi={m.salio>0?NYEKUNDU:G1}/>
      <Kadi lab="Wadaiwa" v={m.wadaiwa.size} rangi={INK}/>
      <Kadi lab="Yamechelewa" v={m.zimechelewa} rangi={m.zimechelewa?MANJANO:MUT}/>
      <Kadi lab="Yamelipwa" v={fmtMoney(m.jumla-m.salio)} rangi={G1}/>
    </div>

    <div style={{display:'flex',gap:6,marginBottom:12,flexWrap:'wrap'}}>
      {VICHUJIO.map(f=>(
        <button key={f.v} onClick={()=>setKichujio(f.v)} style={{padding:'7px 14px',borderRadius:10,
          cursor:'pointer',fontSize:12,
          border:kichujio===f.v?`2px solid ${f.rangi}`:`1.5px solid ${LINE}`,
          background:kichujio===f.v?f.rangi+'12':'#fff',
          color:kichujio===f.v?f.rangi:MUT,fontWeight:kichujio===f.v?800:600}}>
          {f.l} <b style={{color:f.rangi}}>{f.n}</b>
        </button>
      ))}
    </div>

    <div className="card" style={{marginBottom:12,padding:'12px 14px'}}>
      <Input placeholder={t('Tafuta mfanyakazi au deni…')} value={tafuta} onChange={e=>setTafuta(e.target.value)}/>
    </div>

    {orodha.map(d=>{
      const yake=(malipo||[]).filter(x=>x.debt_id===d.id);
      const langu=d.user_id===user?.id;
      const sababu=sababuYaKutofuta(user,d,yake);
      return <div key={d.id} className="card" style={{marginBottom:10,
        borderLeft:`4px solid ${d.hali==='cancelled'?MUT:d.limechelewa?NYEKUNDU:haliRangi(d.hali)}`,
        background:langu?'#FFFBF0':'#fff'}}>
        <div style={{display:'flex',gap:10,alignItems:'flex-start',flexWrap:'wrap'}}>
          <div style={{flex:'1 1 220px',minWidth:0}}>
            <div style={{display:'flex',gap:7,alignItems:'center',flexWrap:'wrap'}}>
              <span style={{fontSize:14,fontWeight:800,color:INK}}>{d.jina||'(hajulikani)'}</span>
              <Badge color={G1}>{cheoLab(d.cheo)}</Badge>
              {langu&&<Badge color={MANJANO}>deni lako</Badge>}
              <Badge color={haliRangi(d.hali)}>{haliIkoni(d.hali)} {haliLab(d.hali)}</Badge>
              {d.limechelewa&&<Badge color={NYEKUNDU}>siku {sikuZaKuchelewa(d)}</Badge>}
            </div>
            <div style={{fontSize:12.5,color:INK,marginTop:4,fontWeight:600}}>{d.kichwa}</div>
            {d.maelezo&&<div style={{fontSize:11.5,color:MUT,marginTop:2,lineHeight:1.6}}>{d.maelezo}</div>}
            <div style={{fontSize:11,color:MUT,marginTop:4,lineHeight:1.6}}>
              Imeandikwa na {d.created_by_name||'—'}
              {d.due_date?` · lipe kabla ya ${d.due_date}`:''}
            </div>
            {d.hali==='cancelled'&&<div style={{fontSize:11.5,color:MUT,marginTop:5,lineHeight:1.6,
              background:'#F6F8F7',borderRadius:9,padding:'7px 10px'}}>{t('Limefutwa na')}<b>{d.cancelled_by_name||'—'}</b>
              {d.cancelled_reason?`: ${d.cancelled_reason}`:''}
            </div>}
          </div>
          <div style={{flex:'none',textAlign:'right'}}>
            <div style={{fontSize:19,fontWeight:900,color:Number(d.salio)>0?NYEKUNDU:G1}}>
              {fmtMoney(d.salio)}
            </div>
            <div style={{fontSize:10.5,color:MUT}}>kati ya {fmtMoney(d.amount)}</div>
          </div>
        </div>

        {yake.length>0&&<div style={{marginTop:9,borderTop:'1px solid #F1F6F3',paddingTop:7}}>
          {yake.map(x=>(
            <div key={x.id} style={{display:'flex',justifyContent:'space-between',gap:8,
              fontSize:11.5,padding:'4px 0',flexWrap:'wrap'}}>
              <span style={{color:MUT}}>
                {fmtMoney(x.amount)} · {x.njia==='mkono'
                  ?`taslimu, ameandikwa na ${x.recorded_by_name||'—'}`:t('kwa simu')}
              </span>
              <Badge color={x.status==='paid'?G1:x.status==='pending'?MANJANO:NYEKUNDU}>
                {x.status==='paid'?'Imethibitishwa':x.status==='pending'?'Inasubiri':'Haikufaulu'}
              </Badge>
            </div>
          ))}
        </div>}

        {(naweza&&d.hali!=='cancelled')&&<div style={{display:'flex',gap:7,marginTop:10,flexWrap:'wrap'}}>
          {Number(d.salio)>0&&<Btn v="ghost" style={{padding:'7px 13px',fontSize:11.5}}
            onClick={()=>setMkono(d)}>{t('Andika malipo ya taslimu')}</Btn>}
          {anawezaKufuta(user,d,yake)
            ?<Btn v="ghost" style={{padding:'7px 13px',fontSize:11.5,color:NYEKUNDU}}
              onClick={()=>setFuta(d)}>{t('Futa deni')}</Btn>
            :sababu?<span style={{fontSize:10.5,color:MUT,alignSelf:'center',lineHeight:1.5}}>{sababu}</span>:null}
        </div>}
      </div>;
    })}

    {!orodha.length&&<div className="card" style={{padding:'26px 0'}}>
      <Empty icon="💳" text={tafuta?'Hakuna linalolingana':t('Hakuna deni kwenye kundi hili')}/>
    </div>}

    {kosa&&<div style={{background:'#FBECE9',borderRadius:12,padding:'11px 14px',marginTop:12,
      fontSize:12,color:'#B91C1C',lineHeight:1.6}}>{kosa}</div>}

    <AndikaDeni open={andika} watu={watu} user={user} onClose={()=>setAndika(false)}
      onAndikwa={(t)=>{setJibu({ok:true,text:t});pakua()}}/>
    <FutaDeni d={futa} onClose={()=>setFuta(null)}
      onFutwa={(t)=>{setJibu({ok:true,text:t});pakua()}}/>
    <MalipoYaMkono d={mkono} onClose={()=>setMkono(null)}
      onLipwa={(t)=>{setJibu({ok:true,text:t});pakua()}}/>
  </div>;
}

function Kadi({lab,v,rangi}){
  return <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:14,padding:'12px 14px'}}>
    <div style={{fontSize:9.5,fontWeight:800,color:MUT,letterSpacing:'.1em',textTransform:'uppercase'}}>{lab}</div>
    <div style={{fontSize:20,fontWeight:900,color:rangi,lineHeight:1.2,marginTop:3}}>{v}</div>
  </div>;
}

// ============================================================
// ANDIKA DENI
//
// Mfanyakazi anachaguliwa kutoka mfumoni. Jina lililoandikwa
// kwa mkono lisingeunganishwa na akaunti ya mtu, kwa hiyo
// asingeliona wala kuweza kulipa.
// ============================================================
function AndikaDeni({open,watu,user,onClose,onAndikwa}){
  const{t}=useLugha();
  const[f,setF]=useState({user_id:'',kichwa:'',maelezo:'',amount:'',due_date:''});
  const[busy,setBusy]=useState(false);
  const[kosa,setKosa]=useState('');
  useEffect(()=>{if(open){setF({user_id:'',kichwa:'',maelezo:'',amount:'',due_date:''});setKosa('')}},[open]);
  if(!open)return null;

  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const mtu=watu.find(u=>u.id===f.user_id);
  const kiasi=Math.round(Number(f.amount)||0);
  const langu=f.user_id&&f.user_id===user?.id;

  const hifadhi=async()=>{
    setKosa('');
    if(!f.user_id)return setKosa(t('Chagua mfanyakazi.'));
    if(!f.kichwa.trim())return setKosa(t('Andika deni ni la nini.'));
    if(kiasi<1)return setKosa(t('Weka kiasi cha deni.'));
    setBusy(true);
    try{
      const{data:safu,error}=await supabase.from('staff_debts').insert({
        user_id:f.user_id,
        jina:mtu?.name||mtu?.email||null,
        cheo:cheoCha(mtu)||null,
        kichwa:f.kichwa.trim(),
        maelezo:f.maelezo.trim()||null,
        amount:kiasi,
        due_date:f.due_date||null,
        created_by:user?.id||null,
        created_by_name:user?.name||user?.email||null,
      }).select().single();
      if(error)throw error;

      // Deni limeshahifadhiwa. SMS ikishindikana, deni linabaki —
      // na ukumbusho wa asubuhi utamfikia kesho. Kwa hiyo kosa la
      // SMS linasemwa wazi badala ya kutupa deni zima.
      let habari='';
      if(!mtu?.phone){
        habari=` ${mtu?.name||t('Mfanyakazi')} hana namba ya simu — hajaarifiwa.`;
      }else{
        const r=await tumaSms(mtu.phone,smsDeniJipya({
          kichwa:f.kichwa.trim(),
          kiasi:kiasi,
          due_date:f.due_date||null,
        }));
        habari=r.ok
          ?' SMS imetumwa kwake.'
          :` Deni limehifadhiwa, LAKINI SMS imeshindwa: ${r.error}`;
      }
      onAndikwa?.(`Deni la ${fmtMoney(kiasi)} limeandikwa kwa ${mtu?.name||'mfanyakazi'}.`+habari);
      onClose();
    }catch(e){setKosa(hitilafu(e))}
    setBusy(false);
  };

  return <Modal open onClose={onClose} title={t('Andika deni')}>
    <Sel label={t('Mfanyakazi *')} value={f.user_id} onChange={e=>s('user_id',e.target.value)}
      options={[{value:'',label:'— Chagua —'},
        ...watu.map(u=>({value:u.id,
          label:`${u.name||u.email} — ${cheoLab(cheoCha(u))}${u.phone?'':' (hana simu)'}`}))]}/>

    {langu&&<div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:11,
      padding:'10px 13px',marginTop:-4,marginBottom:10,fontSize:11.5,color:'#92400E',lineHeight:1.65}}>
      Unajiandikia deni wewe mwenyewe. Litaonekana kwa msimamizi, na
      <b> hutaweza kulifuta mwenyewe</b> — msimamizi pekee ndiye atakayeweza.
    </div>}
    {mtu&&!mtu.phone&&<div style={{fontSize:11.5,color:MANJANO,marginTop:-4,marginBottom:10,lineHeight:1.6}}>
      {mtu.name||'Huyu'} hana namba ya simu — hatapokea SMS wala ukumbusho. Aijaze kwenye Wasifu Wangu.
    </div>}

    <Input label={t('Deni ni la nini? *')} value={f.kichwa} onChange={e=>s('kichwa',e.target.value)}
      placeholder={t('Mfano: Advance ya mshahara wa Desemba')}/>
    <Input label="Maelezo (hiari)" value={f.maelezo} onChange={e=>s('maelezo',e.target.value)}
      placeholder={t('Mfano: Ameomba kwa matibabu')}/>
    <Input label={t('Kiasi (TZS) *')} type="number" value={f.amount} onChange={e=>s('amount',e.target.value)}
      placeholder="200000"/>
    <Input label={t('Alipe kabla ya (hiari)')} type="date" value={f.due_date}
      onChange={e=>s('due_date',e.target.value)} min={leo()}/>

    <div style={{background:'#F6F8F7',borderRadius:11,padding:'10px 13px',margin:'12px 0',
      fontSize:10.5,color:MUT,lineHeight:1.65}}>
      Kiasi hakibadiliki baada ya kuhifadhi. Ukikosea, futa deni kwa sababu iliyoandikwa, kisha
      andika jipya — rekodi yote inabaki.
    </div>

    {kosa&&<div style={{background:'#FBECE9',color:NYEKUNDU,fontSize:12.5,fontWeight:600,
      padding:'10px 13px',borderRadius:11,marginBottom:10,lineHeight:1.6}}>{kosa}</div>}

    <div style={{display:'flex',gap:8}}>
      <Btn v="ghost" style={{flex:1}} onClick={onClose}>Acha</Btn>
      <Btn style={{flex:2}} disabled={busy} onClick={hifadhi}>{busy?'Inahifadhi…':t('Hifadhi deni')}</Btn>
    </div>
  </Modal>;
}

// ============================================================
// FUTA DENI — kwa sababu iliyoandikwa
// ============================================================
function FutaDeni({d,onClose,onFutwa}){
  const{t}=useLugha();
  const[sababu,setSababu]=useState('');
  const[busy,setBusy]=useState(false);
  const[kosa,setKosa]=useState('');
  useEffect(()=>{setSababu('');setKosa('')},[d]);
  if(!d)return null;

  const futa=async()=>{
    if(sababu.trim().length<5)return setKosa('Andika sababu kamili — itabaki kwenye rekodi.');
    setBusy(true);setKosa('');
    try{
      const{data,error}=await supabase.rpc('dl_deni_futa',{p_id:d.id,p_sababu:sababu.trim()});
      if(error)throw error;
      if(!data?.ok){setKosa(data?.kosa||t('Imeshindikana kufuta.'));setBusy(false);return}
      onFutwa?.(`Deni la ${d.jina||'mfanyakazi'} limefutwa.`);
      onClose();
    }catch(e){setKosa(hitilafu(e))}
    setBusy(false);
  };

  return <Modal open onClose={onClose} title={t('Futa deni')}>
    <div style={{background:'#F6F8F7',borderRadius:13,padding:'13px 15px',marginBottom:14}}>
      <div style={{fontSize:13.5,fontWeight:800,color:INK}}>{d.jina}</div>
      <div style={{fontSize:12.5,color:MUT,marginTop:3}}>{d.kichwa} — {fmtMoney(d.amount)}</div>
    </div>

    <div style={{fontSize:12.5,color:MUT,lineHeight:1.7,marginBottom:12}}>{t('Deni halitatoweka — litawekwa alama ya')}<b style={{color:INK}}>limefutwa</b>, pamoja na jina lako,
      tarehe na sababu. Mdaiwa na msimamizi wataiona sababu hii.
    </div>

    <Input label={t('Kwa nini unalifuta? *')} value={sababu} onChange={e=>setSababu(e.target.value)}
      placeholder="Mfano: Niliandika mara mbili kwa bahati mbaya"/>

    {kosa&&<div style={{background:'#FBECE9',color:NYEKUNDU,fontSize:12.5,fontWeight:600,
      padding:'10px 13px',borderRadius:11,marginBottom:10,lineHeight:1.6}}>{kosa}</div>}

    <div style={{display:'flex',gap:8}}>
      <Btn v="ghost" style={{flex:1}} onClick={onClose}>Acha</Btn>
      <Btn style={{flex:2,background:'linear-gradient(135deg,#C2412D,#991B1B)',borderColor:'transparent'}}
        disabled={busy} onClick={futa}>{busy?'Inafuta…':t('Futa deni')}</Btn>
    </div>
  </Modal>;
}

// ============================================================
// MALIPO YA TASLIMU
//
// Mtu akilipa fedha mkononi. Yanakuwa 'paid' mara moja, kwa
// hiyo SMS inakwenda kwa msimamizi pia — mhasibu anayejiandikia
// malipo asiyoyapokea anaonekana.
// ============================================================
function MalipoYaMkono({d,onClose,onLipwa}){
  const{t}=useLugha();
  const[kiasi,setKiasi]=useState('');
  const[busy,setBusy]=useState(false);
  const[kosa,setKosa]=useState('');
  useEffect(()=>{if(d){setKiasi(String(Math.round(Number(d.salio||0))));setKosa('')}},[d]);
  if(!d)return null;

  const salioLa=Math.round(Number(d.salio||0));
  const kiasiN=Math.round(Number(kiasi)||0);

  const hifadhi=async()=>{
    setKosa('');
    if(kiasiN<1)return setKosa(t('Weka kiasi kilicholipwa.'));
    if(kiasiN>salioLa)return setKosa(`Deni ni ${fmtMoney(salioLa)}. Huwezi kuandika zaidi.`);
    setBusy(true);
    const r=await ombi('deni_mkono',{debt_id:d.id,amount:kiasiN});
    if(!r?.success){setKosa(r?.error||t('Imeshindikana.'));setBusy(false);return}
    onLipwa?.(`Malipo ya ${fmtMoney(kiasiN)} yameandikwa. SMS zimetumwa kwa mdaiwa na msimamizi.`);
    onClose();
    setBusy(false);
  };

  return <Modal open onClose={onClose} title={t('Malipo ya taslimu')}>
    <div style={{background:'#F6F8F7',borderRadius:13,padding:'13px 15px',marginBottom:14}}>
      <div style={{fontSize:13.5,fontWeight:800,color:INK}}>{d.jina}</div>
      <div style={{fontSize:12.5,color:MUT,marginTop:3}}>{d.kichwa} — anadaiwa {fmtMoney(salioLa)}</div>
    </div>

    <Input label={t('Kiasi alicholipa (TZS) *')} type="number" value={kiasi}
      onChange={e=>setKiasi(e.target.value)}/>

    <div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:11,padding:'10px 13px',
      margin:'10px 0',fontSize:11.5,color:'#92400E',lineHeight:1.65}}>
      Malipo haya hayapiti kwenye mtandao wa simu, kwa hiyo yanaaminiwa kwa neno lako.
      <b> SMS itakwenda kwa msimamizi na afisa masoko</b> pamoja na jina lako.
    </div>

    {kosa&&<div style={{background:'#FBECE9',color:NYEKUNDU,fontSize:12.5,fontWeight:600,
      padding:'10px 13px',borderRadius:11,marginBottom:10,lineHeight:1.6}}>{kosa}</div>}

    <div style={{display:'flex',gap:8}}>
      <Btn v="ghost" style={{flex:1}} onClick={onClose}>Acha</Btn>
      <Btn style={{flex:2}} disabled={busy} onClick={hifadhi}>{busy?'Inahifadhi…':t('Andika malipo')}</Btn>
    </div>
  </Modal>;
}

function hitilafu(e){
  const m=String(e?.message||e||'');
  if(e?.code==='PGRST205'||e?.code==='PGRST202'||/staff_debts|dl_deni_futa/.test(m))
    return 'Mfumo wa madeni bado haujaandaliwa. Endesha madeni-migration.sql kwenye Supabase.';
  if(e?.code==='42501'||/row-level security|permission denied/i.test(m))
    return 'Hauruhusiwi kufanya hili. Mhasibu na msimamizi pekee ndio wanaoandika madeni.';
  if(e?.code==='23503')return 'Mfanyakazi huyu hayupo tena kwenye mfumo.';
  if(e?.code==='23514')return 'Kiasi cha deni lazima kiwe zaidi ya sifuri.';
  return m||t('Imeshindikana.');
}
