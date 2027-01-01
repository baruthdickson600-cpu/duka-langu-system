import React,{useState,useEffect} from 'react';
import {useLugha} from '../context/LughaContext';
import {useApp} from '../context/AppContext';

// ============================================================
// MAUZO YALIYOKWAMA
//
// Mauzo yaliyohifadhiwa kwenye kifaa lakini hayajafika kwenye mfumo.
// Ni pesa iliyouzwa ambayo haionekani kwenye ripoti, kwa hiyo zana ya
// kuyarudisha ina thamani halisi.
//
// Iliondolewa kwenye kichwa cha ukurasa tarehe 8 Des 2026: alama yake
// ya pembetatu nyekundu ilikuwa inatisha wenye duka wakati mauzo
// yalikuwa yanasubiri mtandao tu. Msimbo umehifadhiwa hapa, mzima,
// tayari kuwekwa mahali panapofaa zaidi — mfano ukurasa wa Mauzo au
// Ripoti, pale mtu anapotafuta sababu namba hazilingani.
//
// Kuirudisha ni mstari mmoja:
//     <MauzoYaliyokwama open={wazi} onClose={()=>setWazi(false)}/>
// ============================================================

export default function MauzoYaliyokwama({open,onClose}){
  const{t}=useLugha();
  const{getStuckSales,retryFailedSales}=useApp();
  const[recover,setRecover]=useState([]);
  const[recovering,setRecovering]=useState(false);
  const[tayari,setTayari]=useState(false);

  useEffect(()=>{
    let hai=true;
    if(!open){setTayari(false);return}
    (async()=>{
      let z=[]; try{z=await getStuckSales?.()||[]}catch(_){z=[]}
      if(!hai)return; setRecover(z); setTayari(true);
    })();
    return()=>{hai=false};
  },[open,getStuckSales]);

  const setRecoverOpen=v=>{ if(!v)onClose?.(); };

  if(!open||!tayari)return null;

  return (
    <div onClick={()=>setRecoverOpen(false)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:9999,display:'grid',placeItems:'center',padding:16}}>
      <div onClick={e=>e.stopPropagation()} className="card" style={{maxWidth:560,width:'100%',maxHeight:'85vh',overflowY:'auto',cursor:'default'}}>
        <h3 style={{fontSize:17,fontWeight:900,color:'#C2412D',margin:'0 0 6px'}}>⚠️ Mauzo Yaliyokwama</h3>
        <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 14px',lineHeight:1.55}}>{t('Mauzo haya')}<b>yapo kwenye kifaa hiki</b> lakini hayajafika kwenye mfumo, kwa hiyo hayaonekani kwenye ripoti.
          Data yake ni kamili. Bonyeza <b>{t('Rudisha')}</b> ili yaingie.
        </p>
        {recover.length===0
          ? <p style={{fontSize:13,color:'#5C6A62'}}>{t('Hakuna mauzo yaliyokwama kwenye kifaa hiki.')}</p>
          : <>
            {/* Muhtasari kwa kila siku — kujua haraka siku zipi zina mauzo yaliyokwama */}
            {(()=>{
              const byDay={};
              recover.forEach(r=>{
                const k=new Date(r.created_at).toLocaleDateString('sw-TZ',{day:'numeric',month:'short'});
                if(!byDay[k])byDay[k]={n:0,t:0};
                byDay[k].n++; byDay[k].t+=(+r.total||0);
              });
              const days=Object.entries(byDay);
              if(days.length<2)return null;
              return <div style={{marginBottom:12,padding:'10px 12px',borderRadius:10,background:'#FFF8E6',border:'1px solid #F2D98B'}}>
                <div style={{fontSize:10.5,fontWeight:800,color:'#92400E',letterSpacing:.5,marginBottom:7}}>{t('KWA SIKU')}</div>
                {days.map(([d,v])=><div key={d} style={{display:'flex',justifyContent:'space-between',fontSize:12,padding:'3px 0'}}>
                  <span style={{color:'#17231D',fontWeight:600}}>{d}</span>
                  <span style={{color:'#5C6A62'}}>{v.n} mauzo · <b style={{color:'#92400E'}}>{v.t.toLocaleString()}</b></span>
                </div>)}
              </div>;
            })()}
            <div style={{maxHeight:'45vh',overflowY:'auto',display:'flex',flexDirection:'column',gap:7,marginBottom:14}}>
              {recover.map((r,i)=>{
                const d=new Date(r.created_at);
                return <div key={r.offline_id||i} style={{padding:'9px 11px',borderRadius:10,background:'#F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
                  <div style={{minWidth:0}}>
                    <div style={{fontSize:12.5,fontWeight:700,color:'#17231D'}}>
                      {d.toLocaleDateString('sw-TZ',{day:'numeric',month:'short'})} · {d.toLocaleTimeString('sw-TZ',{hour:'2-digit',minute:'2-digit'})}
                    </div>
                    <div style={{fontSize:10.5,color:'#5C6A62',marginTop:1}}>
                      {(r.items||[]).length} bidhaa · {r.customer_name||t('Mteja wa kawaida')}
                      {r.sync_status==='failed'&&<span style={{color:'#C2412D',fontWeight:700}}> · ilikataliwa</span>}
                    </div>
                  </div>
                  <b style={{fontSize:13,color:'#0A6E47',whiteSpace:'nowrap'}}>{(+r.total||0).toLocaleString()}</b>
                </div>;
              })}
            </div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 13px',borderRadius:10,background:'#E6F2EC',marginBottom:14}}>
              <span style={{fontSize:12.5,fontWeight:800,color:'#0A6E47'}}>Jumla ya {recover.length} mauzo</span>
              <b style={{fontSize:16,fontWeight:900,color:'#0A6E47'}}>
                {recover.reduce((a,r)=>a+(+r.total||0),0).toLocaleString()}
              </b>
            </div>
          </>}
        <div style={{display:'flex',gap:9}}>
          <button onClick={()=>setRecoverOpen(false)} style={{flex:1,padding:'11px',borderRadius:10,border:'1px solid #D6E2DB',background:'#fff',color:'#5C6A62',fontWeight:700,fontSize:13,cursor:'pointer'}}>Funga</button>
          {recover.length>0&&<button disabled={recovering} onClick={async()=>{
            setRecovering(true);
            try{await retryFailedSales?.()}catch(e){}
            try{setRecover(await getStuckSales?.()||[])}catch(e){}
            setRecovering(false);
          }} style={{flex:2,padding:'11px',borderRadius:10,border:'none',background:'#0A6E47',color:'#fff',fontWeight:800,fontSize:13,cursor:recovering?'wait':'pointer',opacity:recovering?.7:1}}>
            {recovering?'Inatuma...':'↻ Rudisha Mauzo Haya'}
          </button>}
        </div>
        <p style={{fontSize:10.5,color:'#9AA5A0',margin:'11px 0 0',lineHeight:1.5}}>
          Mauzo yanahifadhiwa kwenye kivinjari cha kifaa kilichouza. Kila muuzaji afungue akaunti yake kwenye kifaa chake ili kurudisha yake.
        </p>
      </div>
    </div>
  );
}
