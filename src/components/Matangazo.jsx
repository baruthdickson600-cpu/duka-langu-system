import React,{useState,useEffect,useMemo,useRef,useCallback} from 'react';
import {useApp} from '../context/AppContext';
import {MICHORO,yanayofaa,soma,ficha,ifuatayo,MUDA_WA_KUBADILI} from '../utils/matangazo';
import {wakalaAccess} from '../utils/wakala';
import {TiketiFomu} from './Tiketi';

// Ombi la kuwashiwa uwakala. Huduma hii inawashwa na ofisi
// (businesses.wakala_enabled), si na mwenye duka mwenyewe — kwa hiyo
// kitufe kinafungua ombi lililojazwa, si swichi isiyokuwepo.
const OMBI_LA_WAKALA={
  kitengo:'ombi',
  kichwa:'Naomba kuwashiwa huduma ya uwakala',
  ujumbe:'Nina kibanda cha uwakala na ningependa kukisimamia ndani ya DukaLangu: float ya kila laini, taslimu, kamisheni na kufunga siku.\n\nTafadhali niwashie huduma hii kwenye akaunti yangu na mniambie gharama yake.',
};

// ============================================================
// BANANA LA MATANGAZO
//
// Linakaa juu ya dashibodi na linajibadilisha kila sekunde 5.
// Mantiki yote ya "lipi lionekane" iko src/utils/matangazo.js
// (ina majaribio). Hapa ni muonekano na mzunguko pekee.
//
// Mambo manne yanayolifanya lisiwe kero:
//  · Linasimama mtu akiligusa au akiweka kipanya juu yake.
//  · Linaheshimu prefers-reduced-motion — hapo halijibadilishi
//    lenyewe hata kidogo.
//  · Kila kadi ina "×" — akiiondoa hairudi tena.
//  · Likiwa halina tangazo lolote linalomfaa, halijionyeshi.
// ============================================================

const Kadi=({t,onBonyeza,onFicha})=>(
  <div
    role="group"
    aria-label={t.kuu}
    style={{
      flex:'0 0 100%',minWidth:0,scrollSnapAlign:'center',
      paddingRight:10,boxSizing:'border-box',
    }}>
    <div style={{
      position:'relative',borderRadius:16,padding:'13px 14px',
      background:`linear-gradient(118deg,${t.a},${t.b})`,
      display:'flex',alignItems:'center',gap:11,minHeight:104,
    }}>
      <div style={{flex:1,minWidth:0}}>
        {t.mpya&&<span style={{
          display:'inline-block',background:'#fff',color:'#06502F',
          fontSize:8.5,fontWeight:900,letterSpacing:.6,
          padding:'2px 7px',borderRadius:20,marginBottom:5,
        }}>MPYA</span>}
        <div style={{fontSize:15,fontWeight:800,color:'#fff',lineHeight:1.2}}>{t.kuu}</div>
        <div style={{fontSize:11,color:'#ffffffd9',lineHeight:1.35,marginTop:3}}>{t.ndogo}</div>
        <button
          onClick={()=>onBonyeza(t)}
          style={{
            marginTop:8,background:'#F2B705',color:'#17231D',border:'none',
            borderRadius:20,padding:'6px 14px',fontSize:11.5,fontWeight:800,
            cursor:'pointer',fontFamily:'inherit',
          }}>{t.kitufe}</button>
      </div>

      <svg viewBox="0 0 64 64" width="58" height="58" aria-hidden="true"
        style={{flex:'0 0 auto'}}
        dangerouslySetInnerHTML={{__html:MICHORO[t.m]||''}}/>

      <button
        onClick={()=>onFicha(t.id)}
        aria-label={`Ondoa tangazo: ${t.kuu}`}
        title="Ondoa tangazo hili"
        style={{
          position:'absolute',top:6,right:6,width:22,height:22,
          borderRadius:'50%',border:'none',background:'rgba(0,0,0,.22)',
          color:'#ffffffcc',fontSize:13,lineHeight:1,cursor:'pointer',
          display:'flex',alignItems:'center',justifyContent:'center',
          fontFamily:'inherit',padding:0,
        }}>×</button>
    </div>
  </div>
);

export default function Matangazo({onNav}){
  const{user,biz,products=[],sales=[],totalDebt=0}=useApp();
  const[fichwa,setFichwa]=useState([]);
  const[idx,setIdx]=useState(0);
  const[simama,setSimama]=useState(false);
  const[ombi,setOmbi]=useState(false);
  const njia=useRef(null);
  const uid=user?.id||'';

  const hifadhi=typeof window!=='undefined'?window.localStorage:null;
  useEffect(()=>{setFichwa(soma(hifadhi,uid))},[hifadhi,uid]);

  // `visible` ndilo neno la wakala.js: huduma inaonekana kwa duka hili.
  const wkOn=!!wakalaAccess({enabled:biz?.wakala_enabled,paidUntil:biz?.wakala_paid_until}).visible;

  const bilaBei=useMemo(()=>products.filter(p=>!(+p?.buy_price>0)).length,[products]);

  const orodha=useMemo(()=>yanayofaa({
    cheo:user?.role,
    wakalaOn:wkOn,
    deni:totalDebt,
    bidhaa:products.length,
    bilaBei,
    mauzo:sales.length,
  },fichwa),[user?.role,wkOn,totalDebt,products.length,bilaBei,sales.length,fichwa]);

  const n=orodha.length;

  // Index isizidi orodha baada ya kadi kuondolewa
  useEffect(()=>{if(idx>=n)setIdx(0)},[n,idx]);

  const sogeza=useCallback(i=>{
    const el=njia.current; if(!el)return;
    el.scrollTo({left:i*el.clientWidth,behavior:'smooth'});
  },[]);

  // Mzunguko wa kiotomatiki
  const taratibu=typeof window!=='undefined'
    &&window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  useEffect(()=>{
    if(taratibu||simama||n<2)return;
    const t=setTimeout(()=>{const j=ifuatayo(idx,n);setIdx(j);sogeza(j)},MUDA_WA_KUBADILI);
    return()=>clearTimeout(t);
  },[idx,n,simama,taratibu,sogeza]);

  // Mtu akisogeza kwa kidole, nukta ifuate
  const onScroll=()=>{
    const el=njia.current; if(!el||!el.clientWidth)return;
    const i=Math.round(el.scrollLeft/el.clientWidth);
    if(i!==idx&&i>=0&&i<n)setIdx(i);
  };

  const bonyeza=t=>{
    if(t.kitendo==='omba_wakala'){setSimama(true);return setOmbi(true)}
    if(t.nenda)onNav?.(t.nenda);
  };

  const ondoa=id=>setFichwa(ficha(hifadhi,uid,id));

  if(n===0)return null;

  return <div
    style={{marginBottom:12}}
    onMouseEnter={()=>setSimama(true)}
    onMouseLeave={()=>setSimama(false)}
    onTouchStart={()=>setSimama(true)}>

    <div ref={njia} onScroll={onScroll} style={{
      display:'flex',overflowX:'auto',scrollSnapType:'x mandatory',
      scrollbarWidth:'none',msOverflowStyle:'none',
    }}>
      {orodha.map(t=><Kadi key={t.id} t={t} onBonyeza={bonyeza} onFicha={ondoa}/>)}
    </div>

    {n>1&&<div style={{display:'flex',justifyContent:'center',gap:5,marginTop:7}}>
      {orodha.map((t,i)=><button
        key={t.id}
        onClick={()=>{setIdx(i);sogeza(i)}}
        aria-label={`Tangazo ${i+1} kati ya ${n}`}
        aria-current={i===idx}
        style={{
          width:i===idx?16:6,height:6,borderRadius:3,border:'none',padding:0,
          background:i===idx?'#0A6E47':'#C9D6CE',cursor:'pointer',
          transition:'width .25s',
        }}/>)}
    </div>}

    <TiketiFomu
      open={ombi} awali={OMBI_LA_WAKALA}
      onClose={()=>{setOmbi(false);setSimama(false)}}
      onTuma={()=>{
        setOmbi(false);setSimama(false);
        // Ombi limeshafika ofisini — tangazo lisiendelee kumsumbua.
        setFichwa(ficha(hifadhi,uid,'uwakala'));
      }}/>
  </div>;
}
