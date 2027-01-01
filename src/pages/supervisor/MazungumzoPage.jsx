import React,{useState,useEffect,useMemo,useRef} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {IC,Empty} from '../../components/UI';
import {siraZaMteja} from '../../utils/tiketi';

// ============================================================
// MazungumzoPage — soga kati ya wakala na mteja
//
// Mazungumzo (`chat_messages`) yalikuwepo tangu zamani lakini
// yalitumiwa na mwenye duka na admin pekee. Hapa tunampa wakala
// mlango wake.
//
// Kumbukumbu ya simu inachanganywa kwenye muda ule ule wa
// mazungumzo. Hivyo mteja akirudi wiki ijayo, unaona pale
// alipopigiwa simu — si kwenye ripoti nyingine mahali pengine.
// ============================================================

const G='#0A6E47', BG='#F6F8F7', LN='#D6E2DB', TX='#17231D', SB='#5C6A62';

const saa=d=>{try{return new Date(d).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}catch{return''}};
const siku=d=>{
  try{
    const t=new Date(d), leo=new Date();
    const sawa=(a,b)=>a.toDateString()===b.toDateString();
    if(sawa(t,leo))return 'Leo';
    const jana=new Date(leo); jana.setDate(jana.getDate()-1);
    if(sawa(t,jana))return 'Jana';
    return t.toLocaleDateString('en-GB',{day:'2-digit',month:'short'});
  }catch{return ''}
};

function halíYaDuka(b){
  if(b?.is_suspended)return['imeisha','#FEE2E2','#C2412D'];
  const s=siraZaMteja(b);
  if(s===null)return['—','#F1F5F9',SB];
  if(s<0)return['imeisha','#FEE2E2','#C2412D'];
  if(s<=3)return[`siku ${s}`,'#FEF3C7','#92400E'];
  return['hai','#E6F2EC',G];
}

export default function MazungumzoPage({onNav}){
  const{t}=useLugha();
  const{businesses,chatMessages,loadChatMessages,sendChatMessage,markChatRead,
        simuKumbukumbu,pakuaSimu,kumbukaSimu,user}=useApp();

  const[teua,setTeua]=useState(null);     // duka lililochaguliwa
  const[tafuta,setTafuta]=useState('');
  const[andika,setAndika]=useState('');
  const[inatuma,setInatuma]=useState(false);
  const chini=useRef(null);

  // Maduka yote. Wakala akichaguliwa aone yake pekee, badilisha
  // hapa kuwa `watejaWake(user,businesses)` — mstari mmoja.
  const orodha=useMemo(()=>{
    let list=[...(businesses||[])];
    if(tafuta.trim()){
      const q=tafuta.trim().toLowerCase();
      list=list.filter(b=>
        (b.name||'').toLowerCase().includes(q)||
        (b.phone||'').includes(q)||
        (b.email||'').toLowerCase().includes(q));
    }
    // Mpangilio ni wa kazi, si wa herufi: ambaye hajasomwa kwanza,
    // kisha aliyeandika karibuni. Orodha ya herufi ingemfanya
    // atafute aliyemuuliza badala ya kumuona.
    const hesabu=id=>{
      const zake=(chatMessages||[]).filter(m=>m.business_id===id);
      const mwisho=zake[zake.length-1];
      return{
        mpya:zake.filter(m=>!m.read_by_admin&&(m.sender_role==='office'||m.sender_role==='employee')).length,
        wakati:mwisho?new Date(mwisho.created_at).getTime():0,
      };
    };
    return list.sort((a,b)=>{
      const x=hesabu(a.id), y=hesabu(b.id);
      if((y.mpya>0?1:0)!==(x.mpya>0?1:0)) return (y.mpya>0?1:0)-(x.mpya>0?1:0);
      if(y.wakati!==x.wakati) return y.wakati-x.wakati;
      return (a.name||'').localeCompare(b.name||'');
    });
  },[businesses,tafuta,chatMessages]);

  // Soga na simu za duka lililochaguliwa
  useEffect(()=>{
    if(!teua?.id)return;
    loadChatMessages(teua.id);
    pakuaSimu(teua.id);
    markChatRead(teua.id);
  },[teua?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mazungumzo na simu pamoja, kwa mpangilio wa muda
  const matukio=useMemo(()=>{
    const soga=(chatMessages||[])
      .filter(m=>m.business_id===teua?.id)
      .map(m=>({aina:'ujumbe',wakati:m.created_at,data:m}));
    const simu=(simuKumbukumbu||[])
      .filter(s=>s.business_id===teua?.id)
      .map(s=>({aina:'simu',wakati:s.created_at,data:s}));
    return [...soga,...simu].sort((a,b)=>new Date(a.wakati)-new Date(b.wakati));
  },[chatMessages,simuKumbukumbu,teua?.id]);

  useEffect(()=>{chini.current?.scrollIntoView({behavior:'smooth',block:'end'})},[matukio.length]);

  const tuma=async()=>{
    const t=andika.trim();
    if(!t||!teua?.id||inatuma)return;
    setInatuma(true);
    setAndika('');
    try{ await sendChatMessage(t,teua.id); }
    catch(e){ setAndika(t); }
    setInatuma(false);
  };

  const piga=async()=>{
    if(!teua)return;
    const namba=(teua.phone||'').replace(/\s/g,'');
    if(!namba){alert('Duka hili halina namba ya simu kwenye mfumo.');return;}
    await kumbukaSimu(teua.id,namba);
    window.location.href='tel:'+namba;
  };

  // ---------- Orodha ya maduka ----------
  const Orodha=({pana})=>(
    <div style={{width:pana?252:'100%',flexShrink:0,
      borderRight:pana?`1px solid ${LN}`:'none',background:'#fff',
      display:'flex',flexDirection:'column',minHeight:0}}>
      <div style={{padding:'12px 12px 10px',borderBottom:`1px solid ${LN}`}}>
        <input
          value={tafuta} onChange={e=>setTafuta(e.target.value)}
          placeholder={t('Tafuta duka...')}
          style={{width:'100%',padding:'9px 11px',borderRadius:10,border:`1px solid ${LN}`,
            background:BG,fontSize:12.5,boxSizing:'border-box',outline:'none'}}/>
      </div>
      <div style={{flex:1,overflowY:'auto',minHeight:0}}>
        {orodha.length?orodha.map(b=>{
          const[lbl,bg,fg]=halíYaDuka(b);
          const zake=(chatMessages||[]).filter(m=>m.business_id===b.id);
          const mwisho=zake[zake.length-1];
          const mpya=zake.filter(m=>!m.read_by_admin&&(m.sender_role==='office'||m.sender_role==='employee')).length;
          const teuliwa=teua?.id===b.id;
          return <button key={b.id} onClick={()=>setTeua(b)} style={{
            display:'block',width:'100%',textAlign:'left',border:'none',
            padding:'11px 12px',borderBottom:`1px solid ${LN}`,
            background:teuliwa?'#E6F2EC':'#fff',cursor:'pointer'}}>
            <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:3}}>
              <div style={{flex:1,minWidth:0,fontSize:12.5,fontWeight:800,color:TX,
                whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{b.name||t('(hakuna jina)')}</div>
              {mwisho&&<span style={{fontSize:9.5,color:SB,flexShrink:0}}>{siku(mwisho.created_at)}</span>}
            </div>
            <div style={{display:'flex',alignItems:'center',gap:6}}>
              <div style={{flex:1,minWidth:0,fontSize:11,color:SB,
                whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                {mwisho?mwisho.message:t('Hakuna ujumbe bado')}
              </div>
              {mpya>0&&<span style={{background:'#C2412D',color:'#fff',fontSize:9,fontWeight:800,
                minWidth:16,height:16,borderRadius:8,display:'flex',alignItems:'center',
                justifyContent:'center',padding:'0 4px',flexShrink:0}}>{mpya}</span>}
            </div>
            <span style={{display:'inline-block',marginTop:5,background:bg,color:fg,fontSize:8.5,
              fontWeight:800,padding:'2px 6px',borderRadius:5,textTransform:'uppercase'}}>{lbl}</span>
          </button>;
        }):<Empty icon="🔍" text="Hakuna duka lililopatikana"/>}
      </div>
    </div>
  );

  // ---------- Mazungumzo ----------
  const Soga=()=>{
    if(!teua)return <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',
      background:BG,padding:20}}>
      <Empty icon="💬" text="Chagua duka ili kuanza mazungumzo"/>
    </div>;

    const[lbl]=halíYaDuka(teua);
    const s=siraZaMteja(teua);
    return <div style={{flex:1,display:'flex',flexDirection:'column',background:BG,minWidth:0,minHeight:0}}>
      <div style={{background:'#fff',borderBottom:`1px solid ${LN}`,padding:'10px 12px',
        display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
        <button onClick={()=>setTeua(null)} className="dl-rudi" style={{display:'none',
          background:'none',border:'none',fontSize:18,color:SB,cursor:'pointer',padding:0}}>←</button>
        <div style={{width:34,height:34,borderRadius:10,background:'#E6F2EC',color:G,display:'flex',
          alignItems:'center',justifyContent:'center',fontWeight:900,fontSize:14,flexShrink:0}}>
          {(teua.name||'D')[0].toUpperCase()}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:800,color:TX,whiteSpace:'nowrap',
            overflow:'hidden',textOverflow:'ellipsis'}}>{teua.name}</div>
          <div style={{fontSize:10.5,color:SB}}>
            {teua.phone||t('hana namba')}{s!==null&&s>=0?` · siku ${s} zimebaki`:lbl==='imeisha'?' · imeisha':''}
          </div>
        </div>
        <button onClick={piga} disabled={!teua.phone} style={{display:'flex',alignItems:'center',gap:6,
          background:teua.phone?G:'#CBD5E1',color:'#fff',border:'none',borderRadius:10,
          padding:'8px 11px',fontSize:11.5,fontWeight:800,flexShrink:0,
          cursor:teua.phone?'pointer':'not-allowed'}}>📞 Piga</button>
        <button onClick={()=>onNav&&onNav('tickets')} style={{background:'#fff',color:SB,
          border:`1px solid ${LN}`,borderRadius:10,padding:'8px 10px',fontSize:11.5,
          fontWeight:700,flexShrink:0,cursor:'pointer'}}>{t('Tiketi')}</button>
      </div>

      <div style={{flex:1,overflowY:'auto',padding:12,display:'flex',
        flexDirection:'column',gap:7,minHeight:0}}>
        {matukio.length===0&&<Empty icon="💬" text="Hakuna mazungumzo bado — anza wewe"/>}
        {matukio.map((kpz,i)=>{
          const awali=matukio[i-1];
          const kichwa=!awali||siku(awali.wakati)!==siku(kpz.wakati);

          if(kpz.aina==='simu')return <React.Fragment key={'s'+kpz.data.id}>
            {kichwa&&<div style={{textAlign:'center',fontSize:10,color:SB,margin:'4px 0 2px'}}>{siku(kpz.wakati)}</div>}
            <div style={{alignSelf:'flex-start',background:'#FEF3C7',border:'1px solid #FCD34D',
              borderRadius:10,padding:'7px 10px',fontSize:10.5,color:'#92400E'}}>
              📞 {kpz.data.user_name||t('Mfanyakazi')} alipiga simu · {saa(kpz.wakati)}
            </div>
          </React.Fragment>;

          const m=kpz.data;
          const wangu=m.sender_role!=='office'&&m.sender_role!=='employee';
          return <React.Fragment key={'u'+m.id}>
            {kichwa&&<div style={{textAlign:'center',fontSize:10,color:SB,margin:'4px 0 2px'}}>{siku(kpz.wakati)}</div>}
            <div style={{alignSelf:wangu?'flex-end':'flex-start',maxWidth:'80%'}}>
              {!wangu&&<div style={{fontSize:9.5,color:SB,marginBottom:2}}>{m.sender_name||t('Mteja')}</div>}
              <div style={{background:wangu?G:'#fff',color:wangu?'#fff':TX,
                border:wangu?'none':`1px solid ${LN}`,
                borderRadius:wangu?'14px 14px 4px 14px':'14px 14px 14px 4px',
                padding:'9px 11px',fontSize:12.5,lineHeight:1.5,
                whiteSpace:'pre-wrap',wordBreak:'break-word'}}>{m.message}</div>
              <div style={{fontSize:9.5,color:SB,marginTop:3,textAlign:wangu?'right':'left'}}>{saa(kpz.wakati)}</div>
            </div>
          </React.Fragment>;
        })}
        <div ref={chini}/>
      </div>

      <div style={{background:'#fff',borderTop:`1px solid ${LN}`,padding:'10px 12px',
        display:'flex',gap:8,alignItems:'flex-end'}}>
        <textarea
          value={andika} onChange={e=>setAndika(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();tuma()}}}
          placeholder="Andika jibu..." rows={1}
          style={{flex:1,background:BG,border:`1px solid ${LN}`,borderRadius:12,
            padding:'10px 12px',fontSize:12.5,resize:'none',maxHeight:110,
            fontFamily:'inherit',outline:'none',boxSizing:'border-box'}}/>
        <button onClick={tuma} disabled={!andika.trim()||inatuma}
          style={{background:andika.trim()?G:'#CBD5E1',color:'#fff',border:'none',borderRadius:12,
            width:40,height:40,fontSize:15,flexShrink:0,
            cursor:andika.trim()?'pointer':'not-allowed'}}>➤</button>
      </div>
    </div>;
  };

  return <div>
    <h3 style={{fontSize:19,fontWeight:900,margin:'0 0 14px',color:G}}>
      💬 Mazungumzo na Wateja
    </h3>
    <div className="dl-soga" style={{display:'flex',border:`1px solid ${LN}`,borderRadius:14,
      overflow:'hidden',background:'#fff',height:'calc(100vh - 190px)',minHeight:420}}>
      <div className="dl-soga-orodha" style={{display:'flex',minHeight:0}}><Orodha pana/></div>
      <Soga/>
    </div>

    <style>{`
      @media(max-width:860px){
        /* Kwenye simu ni skrini MOJA kwa wakati: orodha, kisha
           mazungumzo. Kuweka vyote viwili kwenye upana wa 360px
           kungefanya vyote visitumike. */
        .dl-soga{height:calc(100vh - 170px)}
        .dl-soga-orodha{display:${teua?'none':'flex'} !important;width:100%}
        .dl-soga>div:last-child{display:${teua?'flex':'none'} !important}
        .dl-rudi{display:block !important}
      }
    `}</style>
  </div>;
}
