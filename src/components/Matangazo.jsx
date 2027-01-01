import React,{useState,useEffect,useMemo,useRef,useCallback} from 'react';
import {useApp} from '../context/AppContext';
import {MICHORO,orodhaYa,MUDA_WA_KUBADILI,MUDA_WA_KURUKA,MAELEZO_BILA_KITUFE} from '../utils/matangazo';
import {TiketiFomu} from './Tiketi';

// ============================================================
// BANANA LA MATANGAZO
//
// Linakaa juu ya dashibodi na linajibadilisha lenyewe kila sekunde 5.
// Mpangilio wa matangazo uko src/utils/matangazo.js (una majaribio);
// hapa ni muonekano na mzunguko pekee.
//
// KUSIMAMA: kwenye kompyuta linasimama kipanya kikiwa juu yake. Kwenye
// simu HALISIMAMI kabisa. Mwanzoni nilikuwa nimeweka onTouchStart
// isimamishe — lakini kwenye simu hakuna onMouseLeave wa kuliamsha,
// kwa hiyo mtu akiteleza kidole juu ya banana akishuka chini ya
// dashibodi, banana lilisimama milele. Ndiyo sababu kadi
// hazikuwa zinabadilika.
//
// Mtu akiteleza mwenyewe au akibofya nukta, saa inaanza upya kutoka
// pale alipofikia — hatumpigani naye.
// ============================================================

// Ombi la kuwashiwa uwakala. Huduma hii inawashwa na ofisi
// (businesses.wakala_enabled), si na mwenye duka mwenyewe — kwa hiyo
// kitufe kinafungua ombi lililojazwa, si swichi isiyokuwepo.
const OMBI_LA_WAKALA={
  kitengo:'ombi',
  kichwa:'Naomba kuwashiwa huduma ya uwakala',
  ujumbe:'Nina kibanda cha uwakala na ningependa kukisimamia ndani ya DukaLangu: float ya kila laini, taslimu, kamisheni na kufunga siku.\n\nTafadhali niwashie huduma hii kwenye akaunti yangu na mniambie gharama yake.',
};

const Kadi=({tangazo,onBonyeza})=>(
  <div
    role="group"
    aria-label={tangazo.kuu}
    style={{
      flex:'0 0 100%',width:'100%',minWidth:0,maxWidth:'100%',
      scrollSnapAlign:'center',paddingRight:10,boxSizing:'border-box',
    }}>
    <div style={{
      position:'relative',overflow:'hidden',
      borderRadius:15,padding:'13px 14px',
      background:`linear-gradient(118deg,${tangazo.a},${tangazo.b})`,
      display:'flex',alignItems:'center',minHeight:104,minWidth:0,
    }}>

      {/* Mchoro. Duara mbili za nyuma ziko hapa, si kwenye kila mchoro,
          ili zote 14 zilingane kabisa. Mchoro unakaa katikati kwa wima
          na kutoka kidogo nje ya ukingo wa kulia — ndiyo kinachotoa
          kina. Hauzidi urefu wa kadi, kwa hiyo haukatwi. */}
      <svg viewBox="0 0 130 104" width="130" height="104" aria-hidden="true"
        style={{position:'absolute',right:-2,top:'50%',transform:'translateY(-50%)',display:'block'}}>
        <circle cx="64" cy="48" r="50" fill="#fff" opacity=".06"/>
        <circle cx="64" cy="48" r="34" fill="#fff" opacity=".06"/>
        <g dangerouslySetInnerHTML={{__html:MICHORO[tangazo.m]||''}}/>
      </svg>

      {/* Maandishi hayazidi upana unaoacha nafasi ya mchoro, hata
          kwenye simu ya pikseli 320. */}
      <div style={{position:'relative',zIndex:3,width:'100%',maxWidth:'calc(100% - 118px)',minWidth:0}}>
        {tangazo.mpya&&<span style={{
          display:'inline-block',background:'#fff',color:'#06502F',
          fontSize:8.5,fontWeight:900,letterSpacing:.6,
          padding:'2px 7px',borderRadius:20,marginBottom:5,
        }}>MPYA</span>}
        <div style={{fontSize:15,fontWeight:800,color:'#fff',lineHeight:1.2}}>{tangazo.kuu}</div>
        <div style={{fontSize:11,color:'#ffffffd9',lineHeight:1.35,marginTop:3}}>{tangazo.ndogo}</div>

        {tangazo.naKitufe
          ?<button
            onClick={()=>onBonyeza(tangazo)}
            style={{
              marginTop:8,background:'#F2B705',color:'#17231D',border:'none',
              borderRadius:20,padding:'6px 14px',fontSize:11.5,fontWeight:800,
              cursor:'pointer',fontFamily:'inherit',maxWidth:'100%',
            }}>{tangazo.kitufe}</button>
          :<div style={{
              marginTop:8,fontSize:10,fontWeight:700,color:'#ffffffb0',
              letterSpacing:.2,
            }}>{MAELEZO_BILA_KITUFE}</div>}
      </div>
    </div>
  </div>
);

export default function Matangazo({onNav}){
  const{user}=useApp();
  const[idx,setIdx]=useState(0);
  const[simama,setSimama]=useState(false);
  const[ombi,setOmbi]=useState(false);
  const njia=useRef(null);
  const naSogeza=useRef(false);     // tunasogeza wenyewe sasa hivi?
  const kengele=useRef(null);
  const rudi=useRef(null);

  const orodha=useMemo(()=>orodhaYa(user?.role),[user?.role]);
  const n=orodha.length;

  // Sogeza hadi kadi fulani. Tunaweka alama ili onScroll isipoteze
  // nafasi wakati uhuishaji wa smooth bado unaendelea.
  // `papo` = ruka bila uhuishaji. Inatumika kurudi kwenye kadi ya
  // kweli baada ya kusogea kwenye nakala.
  const sogeza=useCallback((i,papo)=>{
    const el=njia.current; if(!el||!el.clientWidth)return;
    naSogeza.current=true;
    clearTimeout(kengele.current);
    kengele.current=setTimeout(()=>{naSogeza.current=false},papo?80:700);
    el.scrollTo({left:i*el.clientWidth,behavior:papo?'auto':'smooth'});
  },[]);

  useEffect(()=>()=>{clearTimeout(kengele.current);clearTimeout(rudi.current)},[]);

  const taratibu=typeof window!=='undefined'
    &&!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  // Kadi ya mwisho ikiisha, HATURUDI nyuma. Kuteleza kutoka kadi ya
  // 14 hadi ya 1 kunapita kadi zote 12 za katikati kwa kasi — inaonekana
  // kama mfumo umeharibika. Badala yake tunasogea MBELE hadi nakala ya
  // kadi ya kwanza iliyowekwa mwishoni, kisha tunarukia ya kweli bila
  // uhuishaji. Kadi mbili zinafanana kabisa, kwa hiyo jicho haloni
  // chochote — mzunguko unaonekana hauna mwisho.
  useEffect(()=>{
    if(taratibu||simama||n<2)return;
    const tangazo=setTimeout(()=>{
      const j=idx+1;
      if(j<n){setIdx(j);sogeza(j);return}
      sogeza(n);                                   // mbele, hadi nakala
      clearTimeout(rudi.current);
      rudi.current=setTimeout(()=>{sogeza(0,true);setIdx(0)},MUDA_WA_KURUKA);
    },MUDA_WA_KUBADILI);
    return()=>clearTimeout(tangazo);
  },[idx,n,simama,taratibu,sogeza]);

  // Skrini ikibadilika (kugeuza simu), kadi ikae pale pale
  useEffect(()=>{
    const f=()=>sogeza(idx);
    window.addEventListener('resize',f);
    return()=>window.removeEventListener('resize',f);
  },[idx,sogeza]);

  // Mtu akiteleza kwa kidole, nukta ifuate
  const onScroll=()=>{
    if(naSogeza.current)return;
    const el=njia.current; if(!el||!el.clientWidth)return;
    const i=Math.round(el.scrollLeft/el.clientWidth);
    // Ameteleza mwenyewe hadi nakala: mrudishe mwanzo papo hapo.
    if(i>=n){sogeza(0,true);setIdx(0);return}
    if(i!==idx&&i>=0)setIdx(i);
  };

  const bonyeza=tangazo=>{
    if(tangazo.kitendo==='omba_wakala'){setSimama(true);return setOmbi(true)}
    if(tangazo.nenda)onNav?.(tangazo.nenda);
  };

  if(n===0)return null;

  return <div
    style={{marginBottom:12,minWidth:0,maxWidth:'100%'}}
    onMouseEnter={()=>setSimama(true)}
    onMouseLeave={()=>setSimama(false)}>

    <div ref={njia} onScroll={onScroll} className="banana-matangazo" style={{
      display:'flex',overflowX:'auto',overflowY:'hidden',
      scrollSnapType:'x mandatory',WebkitOverflowScrolling:'touch',
      scrollbarWidth:'none',msOverflowStyle:'none',minWidth:0,
    }}>
      {orodha.map(tangazo=><Kadi key={tangazo.id} tangazo={tangazo} onBonyeza={bonyeza}/>)}
      {/* Nakala ya kadi ya kwanza. Haina nukta yake — ni ya mzunguko tu. */}
      {n>1&&<Kadi key="nakala" tangazo={orodha[0]} onBonyeza={bonyeza}/>}
    </div>

    {n>1&&<div style={{
      display:'flex',justifyContent:'center',gap:4,marginTop:7,
      flexWrap:'wrap',maxWidth:'100%',paddingRight:10,
    }}>
      {orodha.map((tangazo,i)=><button
        key={tangazo.id}
        onClick={()=>{setIdx(i);sogeza(i)}}
        aria-label={`Tangazo ${i+1} kati ya ${n}: ${tangazo.kuu}`}
        aria-current={i===idx}
        style={{
          width:i===idx?16:6,height:6,borderRadius:3,border:'none',padding:0,
          background:i===idx?'#0A6E47':'#C9D6CE',cursor:'pointer',
          transition:'width .25s',flex:'0 0 auto',
        }}/>)}
    </div>}

    <TiketiFomu
      open={ombi} awali={OMBI_LA_WAKALA}
      onClose={()=>{setOmbi(false);setSimama(false)}}
      onTuma={()=>{setOmbi(false);setSimama(false)}}/>
  </div>;
}
