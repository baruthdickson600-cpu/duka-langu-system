import React,{useState,useEffect} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {supabase} from '../../config/supabase';
import {Btn,Input,Sel,Badge} from '../../components/UI';
import {
  cheoLab,cheoCha,JINSIA,safishaSimu,simuNiSahihi,
  nidaOnyo,fmtNida,umri,dobOnyo,
  ukamilifu,rangiYaUkamilifu,zilizokosekana,
} from '../../utils/wafanyakazi';

// ============================================================
// DukaLangu — WASIFU WANGU
//
// Kila mfanyakazi anajaza taarifa zake MWENYEWE. Msimamizi
// hahitaji kukimbizana na watu kuuliza NIDA na tarehe za
// kuzaliwa — kila mmoja anajaza zake.
//
// Kuhifadhi KUNAPITIA FUNCTION ya database (dl_wasifu_wangu),
// si UPDATE ya moja kwa moja. Sababu: UPDATE ya moja kwa moja
// ingemruhusu mtu kutuma role='admin' pamoja na NIDA yake na
// kujifanya msimamizi. Function inajua nguzo zinazoruhusiwa;
// cheo, hali ya kazi na promo code haziguswi kabisa.
// ============================================================

const G1='#0A6E47',G2='#06502F',INK='#17231D',MUT='#5C6A62',LINE='#D6E2DB';
const MANJANO='#B45309',NYEKUNDU='#C2412D';

const herufiZa=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';

export default function WasifuPage(){
  const{t}=useLugha();
  const{user,setUser}=useApp();
  const[f,setF]=useState({});
  const[inasoma,setInasoma]=useState(true);
  const[busy,setBusy]=useState(false);
  const[kosa,setKosa]=useState('');
  const[jibu,setJibu]=useState('');

  // Soma wasifu kupitia function — kinga ya users inaweza
  // kumzuia asiye msimamizi kujisoma mwenyewe.
  useEffect(()=>{
    let imefungwa=false;
    (async()=>{
      try{
        const{data,error}=await supabase.rpc('dl_wasifu_soma');
        if(imefungwa)return;
        if(error||!data){
          // Function haijawekwa bado — tumia kilichopo mfumoni
          setF({...(user||{})});
          if(error)setKosa(hitilafu(error));
        }else setF({...data});
      }catch(e){if(!imefungwa){setF({...(user||{})});setKosa(e.message)}}
      if(!imefungwa)setInasoma(false);
    })();
    return()=>{imefungwa=true};
  },[user?.id]);

  const set=(k,v)=>setF(p=>({...p,[k]:v}));
  const p=ukamilifu(f);
  const pungufu=zilizokosekana(f);
  const onyoNida=nidaOnyo(f.nida);
  const onyoDob=dobOnyo(f.tarehe_kuzaliwa);
  const miaka=umri(f.tarehe_kuzaliwa);

  const hifadhi=async()=>{
    setKosa('');setJibu('');
    if(!String(f.name||'').trim())return setKosa('Jina linahitajika.');
    if(!simuNiSahihi(f.phone))return setKosa(t('Namba ya simu si sahihi — tumia 0713000000.'));
    if(f.ndugu_simu&&!simuNiSahihi(f.ndugu_simu))return setKosa(t('Namba ya simu ya ndugu si sahihi.'));
    setBusy(true);
    try{
      const{data,error}=await supabase.rpc('dl_wasifu_wangu',{
        p_name:String(f.name||'').trim(),
        p_phone:safishaSimu(f.phone),
        p_nida:f.nida||null,
        p_tarehe_kuzaliwa:f.tarehe_kuzaliwa||null,
        p_jinsia:f.jinsia||null,
        p_anwani:f.anwani||null,
        p_cheo_kazi:f.cheo_kazi||null,
        p_tarehe_kuanza:f.tarehe_kuanza||null,
        p_ndugu_jina:f.ndugu_jina||null,
        p_ndugu_simu:f.ndugu_simu||null,
        p_maelezo:f.maelezo||null,
      });
      if(error)throw error;
      if(!data?.ok)setKosa(data?.kosa||t('Imeshindikana kuhifadhi.'));
      else{
        setF({...data.mtu});
        // Mfumo mzima uone jina na simu mpya mara moja
        if(setUser)setUser(u=>u?{...u,...data.mtu}:u);
        setJibu(t('Taarifa zako zimehifadhiwa. Asante.'));
      }
    }catch(e){setKosa(hitilafu(e))}
    setBusy(false);
  };

  if(inasoma)return <div className="page-enter" style={{padding:'20px 0',fontSize:13,color:MUT}}>Inasoma…</div>;

  return <div className="page-enter" style={{maxWidth:620}}>
    {/* ===== KICHWA ===== */}
    <div style={{background:`linear-gradient(140deg,${G2},${G1})`,borderRadius:20,padding:'20px 22px',
      marginBottom:16,color:'#fff',display:'flex',gap:14,alignItems:'center',flexWrap:'wrap'}}>
      <div style={{width:56,height:56,borderRadius:18,flex:'none',display:'flex',alignItems:'center',
        justifyContent:'center',fontSize:20,fontWeight:900,background:'rgba(255,255,255,.18)'}}>
        {herufiZa(f.name||f.email)}
      </div>
      <div style={{flex:'1 1 180px',minWidth:0}}>
        <div style={{fontSize:18,fontWeight:900,lineHeight:1.25}}>{f.name||f.email||t('Wasifu Wangu')}</div>
        <div style={{fontSize:12,opacity:.85,marginTop:3}}>
          {cheoLab(cheoCha(f))}{f.email?` · ${f.email}`:''}
        </div>
      </div>
      <div style={{flex:'none',textAlign:'right'}}>
        <div style={{fontSize:26,fontWeight:900,lineHeight:1}}>{p}%</div>
        <div style={{fontSize:10,opacity:.85,fontWeight:700,letterSpacing:'.08em'}}>IMEJAZWA</div>
      </div>
    </div>

    {/* ===== KILICHOBAKI ===== */}
    {p<100&&<div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:13,
      padding:'12px 15px',marginBottom:14,fontSize:12.5,color:'#92400E',lineHeight:1.7}}>
      <b>{t('Taarifa zako bado hazijakamilika.')}</b> Hazijajazwa: {pungufu.join(', ')}.
    </div>}

    {jibu&&<div style={{background:'#E6F2EC',color:'#15803D',borderRadius:12,padding:'11px 15px',
      marginBottom:14,fontSize:13,fontWeight:700}}>{jibu}</div>}

    <div className="card">
      <Sehemu>Utambulisho</Sehemu>
      <Input label={t('Jina kamili *')} value={f.name||''} onChange={e=>set('name',e.target.value)}/>
      <Input label={t('Namba ya simu *')} value={f.phone||''} onChange={e=>set('phone',safishaSimu(e.target.value))}
        placeholder="0713000000"/>
      {f.phone&&!simuNiSahihi(f.phone)&&<Onyo bad>{t('Namba si sahihi — tumia 0713000000 au 255713000000')}</Onyo>}
      <div style={{fontSize:11,color:MUT,marginTop:-6,marginBottom:10,lineHeight:1.6}}>
        Arifa zote za mfumo zinakuja kwenye namba hii.
      </div>

      <Input label="NIDA" value={f.nida||''} onChange={e=>set('nida',e.target.value)}
        placeholder="19900101-12345-00001-12"/>
      {onyoNida?<Onyo>{onyoNida}</Onyo>
        :f.nida?<div style={{fontSize:11,color:G1,marginTop:-6,marginBottom:10,
          fontFamily:'ui-monospace,Menlo,monospace'}}>{fmtNida(f.nida)}</div>:null}

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:10}}>
        <div>
          <Input label={t('Tarehe ya kuzaliwa')} type="date" value={f.tarehe_kuzaliwa||''}
            onChange={e=>set('tarehe_kuzaliwa',e.target.value)}/>
          {onyoDob?<Onyo>{onyoDob}</Onyo>
            :miaka!=null?<div style={{fontSize:11,color:MUT,marginTop:-6,marginBottom:10}}>Miaka {miaka}</div>:null}
        </div>
        <Sel label="Jinsia" value={f.jinsia||''} onChange={e=>set('jinsia',e.target.value||null)}
          options={[{value:'',label:'— Chagua —'},
            ...Object.entries(JINSIA).map(([v,l])=>({value:v,label:l}))]}/>
      </div>
      <Input label="Anwani" value={f.anwani||''} onChange={e=>set('anwani',e.target.value)}
        placeholder="Mfano: Bomavillage, Urambo"/>

      <Sehemu>{t('Kazi')}</Sehemu>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:10}}>
        <Input label={t('Cheo cha kazi')} value={f.cheo_kazi||''} onChange={e=>set('cheo_kazi',e.target.value)}
          placeholder="Mfano: Afisa Masoko Mkuu"/>
        <Input label={t('Tarehe ya kuanza kazi')} type="date" value={f.tarehe_kuanza||''}
          onChange={e=>set('tarehe_kuanza',e.target.value)}/>
      </div>
      <div style={{background:'#F6F8F7',borderRadius:11,padding:'9px 12px',marginBottom:10,
        fontSize:11,color:MUT,lineHeight:1.6}}>{t('Cheo chako mfumoni ni')}<b style={{color:INK}}>{cheoLab(cheoCha(f))}</b> — hiki kinabadilishwa
        na msimamizi pekee, si hapa.
      </div>

      <Sehemu>{t('Ndugu wa karibu')}</Sehemu>
      <div style={{fontSize:11,color:MUT,marginTop:-4,marginBottom:9,lineHeight:1.6}}>{t('Mtu wa kumfuata dharura ikitokea.')}</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:10}}>
        <Input label={t('Jina')} value={f.ndugu_jina||''} onChange={e=>set('ndugu_jina',e.target.value)}/>
        <div>
          <Input label={t('Namba ya simu')} value={f.ndugu_simu||''}
            onChange={e=>set('ndugu_simu',safishaSimu(e.target.value))}/>
          {f.ndugu_simu&&!simuNiSahihi(f.ndugu_simu)&&<Onyo bad>{t('Namba si sahihi')}</Onyo>}
        </div>
      </div>

      <Input label="Maelezo (hiari)" value={f.maelezo||''} onChange={e=>set('maelezo',e.target.value)}/>

      <div style={{background:'#F6F8F7',borderRadius:11,padding:'10px 13px',margin:'12px 0',
        fontSize:10.5,color:MUT,lineHeight:1.65}}>
        Taarifa hizi zinaonekana kwako na kwa msimamizi pekee. Ni data binafsi inayolindwa na
        Sheria ya Ulinzi wa Taarifa Binafsi ya 2022.
      </div>

      {kosa&&<div style={{background:'#FBECE9',color:NYEKUNDU,fontSize:12.5,fontWeight:600,
        padding:'10px 13px',borderRadius:11,marginBottom:10,lineHeight:1.6}}>{kosa}</div>}

      <Btn style={{width:'100%'}} disabled={busy} onClick={hifadhi}>
        {busy?'Inahifadhi…':t('Hifadhi taarifa zangu')}
      </Btn>
    </div>
  </div>;
}

// Function haijawekwa? Semea wazi badala ya "imeshindikana".
function hitilafu(e){
  const m=String(e?.message||e||'');
  if(e?.code==='PGRST202'||/dl_wasifu/.test(m))
    return 'Mfumo bado haujaandaliwa kupokea taarifa hizi. Mwambie msimamizi aendeshe wasifu-wangu.sql.';
  if(e?.code==='42501'||/permission denied/i.test(m))
    return 'Hauruhusiwi kuhifadhi — ingia upya kisha jaribu tena.';
  return m||t('Imeshindikana kuhifadhi.');
}

const Sehemu=({children})=>(
  <div style={{fontSize:10,letterSpacing:'.14em',textTransform:'uppercase',color:'#93A49A',
    fontWeight:800,margin:'16px 0 9px'}}>{children}</div>
);
const Onyo=({children,bad})=>(
  <div style={{fontSize:11,color:bad?NYEKUNDU:MANJANO,marginTop:-6,marginBottom:10,lineHeight:1.5}}>{children}</div>
);

// ============================================================
// UKUMBUSHO WA DASHIBODI
//
// Ukurasa uliofichwa kwenye menyu haujazwi. Hii inakaa juu ya
// dashibodi mpaka taarifa zikamilike — kisha inatoweka yenyewe.
// ============================================================
export function WasifuUkumbusho({onNav}){
  const{user}=useApp();
  const p=ukamilifu(user);
  if(!user||p>=100)return null;
  const pungufu=zilizokosekana(user);
  const hakuna=!user.phone;

  return <div style={{background:hakuna?'#FBECE9':'#FFF8E6',
    border:`1px solid ${hakuna?'#F3CFC8':'#F2D98B'}`,borderRadius:16,padding:'14px 16px',
    marginBottom:16,display:'flex',gap:13,alignItems:'center',flexWrap:'wrap'}}>
    <div style={{width:40,height:40,borderRadius:13,flex:'none',display:'flex',alignItems:'center',
      justifyContent:'center',fontSize:19,background:hakuna?'#F6DAD4':'#FBEFC8'}}>
      {hakuna?'📵':'👤'}
    </div>
    <div style={{flex:'1 1 200px',minWidth:0}}>
      <div style={{fontSize:13.5,fontWeight:800,color:hakuna?'#991B1B':'#92400E'}}>
        {hakuna?'Hauna namba ya simu — hupokei arifa zozote'
               :`Taarifa zako zimejazwa ${p}% tu`}
      </div>
      <div style={{fontSize:11.5,color:hakuna?'#7F1D1D':'#92400E',marginTop:3,lineHeight:1.6}}>
        Hazijajazwa: {pungufu.join(', ')}
      </div>
      <div style={{marginTop:8,height:5,borderRadius:999,background:'rgba(0,0,0,.07)',
        maxWidth:180,overflow:'hidden'}}>
        <div style={{width:p+'%',height:'100%',background:rangiYaUkamilifu(p)}}/>
      </div>
    </div>
    {onNav&&<button onClick={()=>onNav('wasifu')} style={{flex:'none',padding:'9px 16px',
      borderRadius:11,cursor:'pointer',fontSize:12.5,fontWeight:800,border:'none',
      background:hakuna?NYEKUNDU:G1,color:'#fff'}}>Jaza sasa</button>}
  </div>;
}
