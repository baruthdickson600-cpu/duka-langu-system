import React,{useState,useEffect,useRef} from 'react';
import {useLugha} from '../context/LughaContext';
import {PLAN_LIST,getPlan} from '../config/plans';
import {useApp} from '../context/AppContext';
import {Input} from '../components/UI';
import Risiti from '../components/Risiti';
import {risitiKutoka,RISITI} from '../utils/risiti';

const BG_COUNT=13;
const BG_INTERVAL=10000;

export default function LockedPage(){
  const{t}=useLugha();
  const{biz,user,settings,initiatePayment,checkPaymentStatus,paymentRequests,logout}=useApp();
  const[phone,setPhone]=useState(user?.phone||'');
  const[submitted,setSubmitted]=useState(false);
  const[err,setErr]=useState('');
  const[bgA,setBgA]=useState(Math.floor(Math.random()*BG_COUNT)+1);
  const[bgB,setBgB]=useState(null);
  const[showB,setShowB]=useState(false);

  // My pending payment
  const myPending=paymentRequests?.find(p=>p.business_id===biz?.id&&p.status==='pending');
  const myRejected=paymentRequests?.find(p=>p.business_id===biz?.id&&p.status==='rejected');
  const hasPending=!!myPending;

  const[planId,setPlanId]=useState('basic');
  const selPlan=getPlan(planId);
  // Basic inaheshimu bei ya settings (admin anaweza kuibadilisha); nyingine zinatoka kwenye kifurushi
  const price=planId==='basic'?parseInt(settings?.system_price||selPlan.price):selPlan.price;

  // Crossfade backgrounds
  useEffect(()=>{
    const timer=setInterval(()=>{
      const next=(showB?bgA:bgB||bgA)%BG_COUNT+1;
      if(showB){setBgA(next);setTimeout(()=>setShowB(false),50)}
      else{setBgB(next);setTimeout(()=>setShowB(true),50)}
    },BG_INTERVAL);
    return()=>clearInterval(timer);
  },[bgA,bgB,showB]);

  // Malipo ya auto (gateway + webhook -> jifungua yenyewe)
  const[autoLoading,setAutoLoading]=useState(false);
  const[autoMsg,setAutoMsg]=useState('');
  const[autoRef,setAutoRef]=useState('');
  const[polling,setPolling]=useState(false);
  const[risiti,setRisiti]=useState(null);
  const handleAutoPay=async()=>{
    const ph=phone.trim();
    if(!ph||ph.replace(/\D/g,'').length<9)return setErr('Weka namba sahihi ya simu (mf. 0712345678)!');
    setAutoLoading(true);setErr('');setAutoMsg('');
    try{
      const res=await initiatePayment({amount:price,days:30,plan:planId,phone:ph});
      if(!res?.success){setErr(res?.error||t('Imeshindwa kuanzisha malipo.'));setAutoLoading(false);return}
      const ref=res.reference||'';
      setAutoRef(ref);
      setAutoMsg(res.message||'📲 Angalia simu yako — weka PIN kuthibitisha malipo. Mfumo utajifungua wenyewe.');
      // Anza polling: angalia status kila sekunde 5 kwa hadi dakika 3
      if(ref&&checkPaymentStatus){
        setPolling(true);
        let tries=0;
        const timer=setInterval(async()=>{
          tries++;
          const st=await checkPaymentStatus(ref);
          if(st?.status==='paid'){
            clearInterval(timer);setPolling(false);
            // Risiti badala ya kupakia upya mara moja — mteja aione,
            // aichapishe, kisha aingie mwenyewe. Bila namba ya risiti
            // (migration haijaendeshwa) tunarudi njia ya zamani.
            if(!st.risiti_no){
              setAutoMsg('🎉 Malipo yamethibitishwa! Mfumo unafunguka...');
              setTimeout(()=>window.location.reload(),1800);
              return;
            }
            setAutoMsg('');
            setRisiti(risitiKutoka({
              risiti_no:st.risiti_no,amount:price,days:30,plan:planId,status:'paid',
              paid_at:st.paid_at||new Date().toISOString(),inaisha:st.inaisha,
              phone:ph,business_name:biz?.name,provider:'snippe',
              channel:st.channel,external_id:st.external_id,provider_ref:ref,
              aina:RISITI.duka,
            },biz||{}));
          }else if(st?.status==='failed'){
            clearInterval(timer);setPolling(false);
            setErr('❌ Malipo hayakufaulu. Tafadhali jaribu tena.');
            setAutoMsg('');
          }else if(tries>=36){ // dakika 3 (36 x 5s)
            clearInterval(timer);setPolling(false);
            setAutoMsg('⏳ Bado tunasubiri uthibitisho. Ukishamaliza kulipa, mfumo utajifungua wenyewe. Unaweza kuonyesha upya ukurasa.');
          }
        },5000);
      }
    }catch(e){setErr('Tatizo: '+(e.message||t('Jaribu tena')))}
    setAutoLoading(false);
  };


  // Malipo yamefanikiwa — risiti kwanza, mfumo baadaye
  if(risiti)return <div style={{minHeight:'100vh',background:'linear-gradient(170deg,#F6F8F7,#EAF3ED)',padding:'26px 16px 40px'}}>
    <Risiti r={risiti}/>
    <div className="dlr-hide" style={{maxWidth:680,margin:'18px auto 0'}}>
      <button onClick={()=>window.location.reload()} style={{width:'100%',padding:15,borderRadius:14,border:'none',background:'linear-gradient(135deg,#1E7A3C,#0E5E2A)',color:'#fff',fontWeight:800,fontSize:14.5,cursor:'pointer',boxShadow:'0 10px 22px rgba(14,94,42,.25)'}}>{t('Ingia kwenye mfumo →')}</button>
      <div style={{textAlign:'center',fontSize:12,color:'#5B6B61',marginTop:10}}>
        Risiti hii imetumwa pia kwa SMS kwenye namba uliyolipia.
      </div>
    </div>
  </div>;

  const bgStyle=(img,visible)=>({
    position:'fixed',inset:0,zIndex:0,
    backgroundImage:`url(/bg/bg${img}.jpg)`,backgroundSize:'cover',backgroundPosition:'center',
    opacity:visible?1:0,transition:'opacity 1.5s ease-in-out',
  });

  return(
    <div style={{minHeight:'100vh',position:'relative',overflow:'hidden'}}>
      <div style={bgStyle(bgA,!showB)}/>{bgB&&<div style={bgStyle(bgB,showB)}/>}
      <div style={{position:'fixed',inset:0,zIndex:1,background:'linear-gradient(180deg,rgba(0,0,0,0.5),rgba(0,0,0,0.3) 40%,rgba(0,0,0,0.6))'}}/>
      
      <div style={{position:'relative',zIndex:2,minHeight:'100vh',padding:'20px 16px',display:'flex',alignItems:'center',justifyContent:'center'}}>
        <div style={{width:'100%',maxWidth:520}}>
          
          {/* Header */}
          <div style={{textAlign:'center',marginBottom:20,color:'#fff'}}>
            {/* Mandhari hapa ni nyeusi/kijani iliyokolea, kwa hiyo
                tunatumia toleo jeupe la nembo. Logo ya rangi ina
                herufi za kijani iliyokolea — hazingesomeka. */}
            <img src="/logo-white.png" alt="DukaLangu"
                 onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src='/logo.png';}}
                 style={{height:44,width:'auto',objectFit:'contain',display:'inline-block',marginBottom:14,
                         filter:'drop-shadow(0 3px 12px rgba(0,0,0,.45))'}}/>
            <div style={{display:'flex',justifyContent:'center'}}>
            <div style={{display:'inline-flex',alignItems:'center',gap:8,background:'rgba(239,68,68,0.95)',padding:'8px 18px',borderRadius:30,boxShadow:'0 8px 30px rgba(239,68,68,0.4)',marginBottom:12,animation:'pulse 2s infinite'}}>
              <span style={{fontSize:18}}>🔒</span>
              <span style={{fontSize:13,fontWeight:800,letterSpacing:1}}>{t('MFUMO UMEFUNGWA')}</span>
            </div>
            </div>
            <h1 style={{fontSize:24,fontWeight:900,margin:'4px 0',textShadow:'0 3px 15px rgba(0,0,0,0.5)'}}>{biz?.name||t('Biashara')}</h1>
            <p style={{fontSize:13,opacity:0.9,margin:0,textShadow:'0 2px 8px rgba(0,0,0,0.4)'}}>{t('Lipa ili kuendelea kutumia mfumo')}</p>
          </div>

          {/* Pending Status */}
          {hasPending&&<div style={{background:'#fff',borderRadius:18,padding:'18px 20px',marginBottom:14,boxShadow:'0 10px 30px rgba(0,0,0,0.15)',borderLeft:'5px solid #F2B705'}}>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
              <div style={{width:42,height:42,borderRadius:12,background:'#FFF7ED',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22}}>⏳</div>
              <div>
                <div style={{fontSize:14,fontWeight:800,color:'#17231D'}}>{t('Ombi Linasubiri')}</div>
                <div style={{fontSize:11,color:'#9AA5A0'}}>Admin atathibitisha hivi karibuni</div>
              </div>
            </div>
            <div style={{background:'#FFF7ED',borderRadius:10,padding:'10px 14px',fontSize:12,color:'#92400E',marginBottom:8}}>
              💳 Transaction: <b style={{fontFamily:'monospace'}}>{myPending.transaction_id}</b><br/>
              💵 Kiasi: <b>TZS {(+myPending.amount).toLocaleString()}</b><br/>
              📅 Tarehe: <b>{new Date(myPending.created_at).toLocaleString('sw-TZ')}</b>
            </div>
            <div style={{background:'#EFF6FF',borderRadius:10,padding:'10px 14px',fontSize:11,color:'#1E40AF',display:'flex',gap:8,alignItems:'center'}}>
              <span style={{fontSize:16}}>📞</span>
              <span>Tatizo? Wasiliana: <b>0617 288 752</b> | WhatsApp: <b>+255 628 319 789</b></span>
            </div>
          </div>}

          {/* Rejected Notice */}
          {!hasPending&&myRejected&&<div style={{background:'#FEF2F2',borderRadius:14,padding:'12px 16px',marginBottom:14,borderLeft:'4px solid #C2412D',boxShadow:'0 4px 15px rgba(239,68,68,0.15)'}}>
            <div style={{fontSize:12,fontWeight:800,color:'#B91C1C',marginBottom:4}}>❌ Ombi la awali lilikataliwa</div>
            <div style={{fontSize:11,color:'#7F1D1D'}}>Sababu: {myRejected.reject_reason||t('Transaction ID si sahihi')}</div>
          </div>}

          {/* Main Card */}
          {!hasPending&&!submitted&&<div style={{background:'#fff',borderRadius:20,padding:0,boxShadow:'0 25px 60px rgba(0,0,0,0.3)',overflow:'hidden'}}>
            
            {/* Price Hero */}
            <div style={{background:'linear-gradient(135deg,#0A6E47,#0A6E47)',padding:'24px 22px',color:'#fff',textAlign:'center',position:'relative',overflow:'hidden'}}>
              <div style={{position:'absolute',top:-20,right:-20,width:80,height:80,borderRadius:'50%',background:'rgba(255,255,255,0.1)'}}/>
              <div style={{position:'absolute',bottom:-30,left:-30,width:100,height:100,borderRadius:'50%',background:'rgba(255,255,255,0.05)'}}/>
              <div style={{position:'relative',zIndex:1}}>
                <div style={{fontSize:11,fontWeight:600,opacity:0.85,letterSpacing:2,marginBottom:4}}>{selPlan.icon} {selPlan.name.toUpperCase()}</div>
                <div style={{fontSize:38,fontWeight:900,letterSpacing:-1}}>TZS {price.toLocaleString()}</div>
                <div style={{fontSize:12,opacity:0.85,marginTop:2}}>kwa mwezi mmoja • {selPlan.tagline}</div>
              </div>
            </div>

            {/* Chagua kifurushi */}
            <div style={{padding:'14px 16px 0'}}>
              <div style={{fontSize:11,fontWeight:800,color:'#5C6A62',letterSpacing:.5,marginBottom:8}}>{t('CHAGUA KIFURUSHI')}</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:7}}>
                {PLAN_LIST.map(pl=>{
                  const on=pl.id===planId;
                  const pr=pl.id==='basic'?parseInt(settings?.system_price||pl.price):pl.price;
                  return <button key={pl.id} onClick={()=>setPlanId(pl.id)} style={{padding:'10px 4px',borderRadius:12,cursor:'pointer',textAlign:'center',border:on?'2px solid #0A6E47':'1.5px solid #D6E2DB',background:on?'#E6F2EC':'#fff'}}>
                    <div style={{fontSize:17}}>{pl.icon}</div>
                    <div style={{fontSize:11.5,fontWeight:800,color:on?'#0A6E47':'#17231D'}}>{pl.name}</div>
                    <div style={{fontSize:10,color:'#5C6A62',marginTop:1}}>{(pr/1000)}k</div>
                  </button>;
                })}
              </div>
              <div style={{marginTop:10,background:'#F6F8F7',borderRadius:10,padding:'9px 12px',fontSize:11.5,color:'#5C6A62',lineHeight:1.6}}>
                {selPlan.features.slice(0,4).map((f,i)=><div key={i}>✓ {f}</div>)}
              </div>
            </div>

            {/* Content */}
            <div style={{padding:'14px 22px 22px'}}>
              {err&&<div style={{background:'#FEF2F2',color:'#B91C1C',padding:'12px 14px',borderRadius:10,fontSize:13,marginBottom:14,borderLeft:'4px solid #C2412D',display:'flex',alignItems:'center',gap:8}}><span style={{fontSize:18}}>⚠️</span><span>{err}</span></div>}

              {/* ==== MALIPO YA HARAKA (AUTO) — mteja akilipa mfumo unajifungua wenyewe ==== */}
              <div style={{background:'linear-gradient(135deg,#0A6E47,#06502F)',borderRadius:16,padding:'20px',marginBottom:14,color:'#fff',boxShadow:'0 10px 28px rgba(10,110,71,0.3)'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
                  <span style={{fontSize:22}}>⚡</span>
                  <span style={{fontWeight:800,fontSize:16}}>{t('Lipa Sasa')}</span>
                  <span style={{marginLeft:'auto',fontSize:9,fontWeight:800,background:'rgba(242,183,5,0.25)',color:'#F2B705',padding:'3px 9px',borderRadius:20}}>{t('MFUMO HUJIFUNGUA')}</span>
                </div>
                <div style={{fontSize:12.5,opacity:0.92,lineHeight:1.55,marginBottom:14}}>
                  Weka namba yako ya simu, bonyeza t('Lipa Sasa'), kisha weka PIN kwenye simu yako. Malipo yakithibitika, mfumo utajifungua wenyewe papo hapo.
                </div>
                <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="📱 Namba yako (07XXXXXXXX)"
                  style={{width:'100%',padding:'13px 15px',borderRadius:11,border:'none',fontSize:15,fontWeight:600,marginBottom:11,boxSizing:'border-box'}}/>
                {autoMsg
                  ?<div style={{background:'rgba(255,255,255,0.16)',borderRadius:11,padding:'14px 15px',fontSize:12.5,lineHeight:1.55}}>
                    <div style={{fontWeight:800,marginBottom:4}}>⏳ Inasubiri uthibitisho...</div>
                    {autoMsg}
                    {autoRef&&<div style={{marginTop:6,fontFamily:'monospace',fontSize:11,opacity:0.85}}>Kumb: {autoRef}</div>}
                  </div>
                  :<button onClick={handleAutoPay} disabled={autoLoading}
                    style={{width:'100%',padding:15,background:'#fff',color:'#0A6E47',border:'none',borderRadius:11,fontWeight:800,fontSize:16,cursor:autoLoading?'wait':'pointer',opacity:autoLoading?0.7:1}}>
                    {autoLoading?'Inatuma...':`⚡ Lipa Sasa — TZS ${price.toLocaleString()}`}
                  </button>}
              </div>

              <div style={{textAlign:'center',fontSize:11.5,color:'#9AA5A0',lineHeight:1.5}}>
                Malipo yanashughulikiwa kwa usalama. Ukikwama, wasiliana nasi kupitia namba zilizo chini.
              </div>
            </div>
          </div>}

          {/* Success */}
          {submitted&&!hasPending&&<div style={{background:'#fff',borderRadius:20,padding:32,textAlign:'center',boxShadow:'0 25px 60px rgba(0,0,0,0.3)'}}>
            <div style={{fontSize:64,marginBottom:14,animation:'popIn 0.5s ease both'}}>✅</div>
            <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 6px'}}>{t('Ombi Limetumwa!')}</h2>
            <p style={{fontSize:13,color:'#5C6A62',marginBottom:16}}>Admin atathibitisha malipo yako ndani ya dakika chache</p>

            <div style={{background:'#F0FDF4',borderRadius:12,padding:'14px 16px',textAlign:'left',marginBottom:14,border:'1px solid #BBF7D0'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#15803D',marginBottom:6}}>📋 HATUA ZIJAZO:</div>
              <ol style={{fontSize:12,color:'#166534',margin:0,paddingLeft:18,lineHeight:1.7}}>
                <li>{t('Admin atapokea taarifa')}</li>
                <li>{t('Atathibitisha malipo (dakika 5-30)')}</li>
                <li>{t('Mfumo utafunguka automatic')}</li>
                <li>{t('Utapata SMS na email ya kuthibitisha')}</li>
              </ol>
            </div>

            <button onClick={()=>window.location.reload()} style={{width:'100%',padding:13,background:'#0A6E47',color:'#fff',border:'none',borderRadius:10,fontWeight:700,fontSize:13,cursor:'pointer'}}>🔄 Refresh Mfumo</button>
          </div>}

          {/* Footer */}
          <div style={{textAlign:'center',marginTop:18,color:'#fff'}}>
            <div style={{display:'inline-flex',gap:14,fontSize:11,opacity:0.9,marginBottom:8,flexWrap:'wrap',justifyContent:'center'}}>
              <span>📞 0617 288 752</span>
              <span>💬 +255 628 319 789</span>
            </div>
            <div>
              <button onClick={logout} style={{background:'rgba(255,255,255,0.15)',border:'1px solid rgba(255,255,255,0.3)',color:'#fff',padding:'8px 18px',borderRadius:10,fontSize:12,fontWeight:600,cursor:'pointer'}}>← Toka</button>
            </div>
            <div style={{fontSize:10,opacity:0.6,marginTop:10}}>© 2026 Duka Langu • 🇹🇿</div>
          </div>
        </div>
      </div>
    </div>
  );
}
