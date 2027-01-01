import React,{useState,useEffect} from 'react';
import {useLugha} from '../context/LughaContext';
import {Input,PasswordInput} from '../components/UI';
import {TermsPage,PrivacyPage} from './LegalPages';
import InfoUpdateRequest from './InfoUpdateRequest';
import OtpReset from './OtpReset';
import {useApp} from '../context/AppContext';
import AnimatedLogo from '../components/AnimatedLogo';

const BG_COUNT=13;
const BG_INTERVAL=10000;

// ===== BUSINESS TYPES =====
// ===== HUDUMA ANAYOICHAGUA =====
// Wapo wanaotaka kusimamia uwakala pekee — hawana duka. Wasipewe
// hatua ya 'aina ya biashara' wala menyu za bidhaa na mauzo.
const HUDUMA=[
  {value:'duka',   icon:'🏪', label:'Duka',    bei:'15,000', desc:'Mauzo, stock, madeni, ripoti'},
  {value:'uwakala',icon:'📲', label:'Uwakala', bei:'18,300', desc:'Kutuma na kutoa pesa pekee'},
  {value:'zote',   icon:'🏪📲',label:'Vyote',  bei:'28,000', desc:'Duka na uwakala pamoja — unaokoa 5,300'},
];

const BUSINESS_TYPES=[
  {value:'retail',    icon:'🏪', label:'Retail Shop',    desc:'Duka la jumla/rejareja'},
  {value:'fashion',   icon:'👗', label:'Fashion',        desc:'Mavazi, viatu, accessories'},
  {value:'hardware',  icon:'🔩', label:'Hardware',       desc:'Vifaa vya ujenzi, zana'},
  {value:'agrovet',   icon:'🌱', label:'Agrovet',        desc:'Mbegu, dawa za mimea'},
  {value:'restaurant',icon:'🍽', label:'Restaurant',     desc:'Chakula, cafe, fast food'},
  {value:'pharmacy',  icon:'💊', label:'Pharmacy',       desc:'Dawa, vifaa vya afya'},
  {value:'electronics',icon:'💻',label:'Electronics',    desc:'Simu, kompyuta, gadgets'},
  {value:'stationery',icon:'📚', label:'Stationery',     desc:'Vitabu, kalamu, ofisi'},
  {value:'beauty',    icon:'💇', label:'Beauty Salon',   desc:'Nywele, ngozi, cosmetics'},
  {value:'other',     icon:'📦', label:'Nyingine',       desc:'Biashara nyingine'},
];

// ===== SIGNUP WIZARD STEPS =====
// Step 1: Taarifa za msingi (Jina, Email, Simu)
// Step 2: Aina ya Biashara
// Step 3: Password + Promo + Terms

export default function AuthPage({onLogin,onSignup,onForgotPassword}){
  const{t}=useLugha();
  const[tab,setTab]=useState('login');
  const[step,setStep]=useState(1); // signup wizard step
  const[f,setF]=useState({name:'',email:'',password:'',business:'',phone:'',promo:'',businessType:'',huduma:'duka'});
  const[err,setErr]=useState('');
  const[msg,setMsg]=useState('');
  const[busy,setBusy]=useState(false);
  const[agreed,setAgreed]=useState(false);
  const[legalPage,setLegalPage]=useState(null);
  const[showForgot,setShowForgot]=useState(false);
  const[showOtp,setShowOtp]=useState(false);
  const[showInfoRequest,setShowInfoRequest]=useState(false);
  const[forgotEmail,setForgotEmail]=useState('');
  // Njia code ilipotumwa: 'sms' au 'email'. Seva ndiyo inaamua,
  // kutegemea kama mtu ana namba ya simu kwenye mfumo.
  const[otpNjia,setOtpNjia]=useState('email');
  const[otpSimu,setOtpSimu]=useState('');
  const[bgA,setBgA]=useState(Math.floor(Math.random()*BG_COUNT)+1);
  const[bgB,setBgB]=useState(null);
  const[showB,setShowB]=useState(false);

  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const{sendResetOtp,signInWithGoogle}=useApp();
  const[googleBusy,setGoogleBusy]=useState(false);
  const doGoogle=async()=>{
    setGoogleBusy(true);setErr('');
    const res=await signInWithGoogle();
    if(res&&res.error){setErr(res.error);setGoogleBusy(false);}
    // vinginevyo browser inaelekezwa Google
  };

  // Crossfade backgrounds
  useEffect(()=>{
    const timer=setInterval(()=>{
      const next=(showB?bgA:bgB||bgA)%BG_COUNT+1;
      if(showB){setBgA(next);setTimeout(()=>setShowB(false),50);}
      else{setBgB(next);setTimeout(()=>setShowB(true),50);}
    },BG_INTERVAL);
    return()=>clearInterval(timer);
  },[bgA,bgB,showB]);

  if(legalPage==='terms')return <TermsPage onBack={()=>setLegalPage(null)}/>;
  if(legalPage==='privacy')return <PrivacyPage onBack={()=>setLegalPage(null)}/>;
  if(showInfoRequest)return <InfoUpdateRequest onBack={()=>setShowInfoRequest(false)}/>;

  // ===== STEP NAVIGATION =====
  const goStep1=()=>{setStep(1);setErr('');};
  const goStep2=()=>{
    if(!f.name.trim()){setErr(t('Weka jina lako kamili!'));return;}
    if(!f.email.trim()||!f.email.includes('@')){setErr('Weka email sahihi!');return;}
    if(!f.business.trim()){setErr(t('Weka jina la biashara!'));return;}
    setErr('');
    // Uwakala pekee hauna t('aina ya biashara') — hakuna duka
    if(f.huduma==='uwakala'){s('businessType','other');setStep(3);return;}
    setStep(2);
  };
  const goStep3=()=>{
    if(!f.businessType){setErr(t('Chagua aina ya biashara!'));return;}
    setErr('');setStep(3);
  };

  // ===== FINAL SUBMIT =====
  const submitSignup=async()=>{
    if(!agreed){setErr(t('Lazima ukubali masharti ya huduma!'));return;}
    if(!f.password||f.password.length<6){setErr(t('Password lazima iwe angalau herufi 6!'));return;}
    setBusy(true);
    const result=await onSignup(f.name,f.email,f.password,f.business,f.phone,f.promo,f.businessType,f.huduma);
    if(result)setErr(result);
    setBusy(false);
  };

  const submitLogin=async()=>{
    if(!f.email||!f.password){setErr(t('Jaza email na password!'));return;}
    setBusy(true);
    const result=await onLogin(f.email,f.password);
    if(result)setErr(result);
    setBusy(false);
  };

  const handleForgot=async()=>{
    if(!forgotEmail){setErr(t('Weka email yako!'));return;}
    setBusy(true);setErr('');setMsg('');
    const res=await sendResetOtp(forgotEmail);
    setBusy(false);
    if(res.ok){
      setOtpNjia(res.njia||'email');
      setOtpSimu(res.simu||'');
      setShowForgot(false);
      setShowOtp(true);
    }else{
      setErr(res.error||t('Imeshindwa kutuma code.'));
    }
  };

  const bgStyle=(img,visible)=>({
    position:'fixed',inset:0,zIndex:0,
    backgroundImage:`url(/bg/bg${img}.jpg)`,
    backgroundSize:'cover',backgroundPosition:'center',
    opacity:visible?1:0,transition:'opacity 1.5s ease-in-out',
  });

  // ===== STEP INDICATOR =====
  const StepDots=()=>(
    <div style={{display:'flex',justifyContent:'center',gap:8,marginBottom:20}}>
      {[1,2,3].map(n=>(
        <div key={n} style={{
          width:n===step?28:8,height:8,borderRadius:4,
          background:n===step?'#0A6E47':n<step?'#0A6E47':'#CBD5E1',
          transition:'all 0.3s ease',
        }}/>
      ))}
    </div>
  );

  return(
    <div style={{minHeight:'100vh',position:'relative',overflow:'hidden'}}>
      {/* Picha za background zinazobadilika (crossfade) */}
      <div style={bgStyle(bgA,!showB)}/>
      {bgB&&<div style={bgStyle(bgB,showB)}/>}
      {/* Overlay ya kijani ili maandishi yasomeke */}
      <div style={{position:'fixed',inset:0,zIndex:1,background:'linear-gradient(180deg,rgba(6,78,43,0.55) 0%,rgba(11,122,59,0.45) 45%,rgba(6,95,46,0.65) 100%)'}}/>
      <div style={{position:'relative',zIndex:2,minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
        <div style={{width:'100%',maxWidth:tab==='signup'&&step===2?520:440}}>

          {/* Logo mpya ya animation */}
          <div style={{textAlign:'center',marginBottom:22,color:'#fff'}}>
            <div style={{display:'inline-flex',justifyContent:'center'}}><AnimatedLogo size={88} withWordmark={true} light={true}/></div>
            <p style={{margin:'10px 0 0',opacity:.92,fontSize:13,fontWeight:500,textShadow:'0 2px 8px rgba(0,0,0,0.3)'}}>{t('Smart POS — Simamia Biashara Yako')}</p>
          </div>

          {/* Glass Card */}
          <div style={{background:'rgba(255,255,255,0.97)',borderRadius:24,padding:'28px 24px',boxShadow:'0 25px 80px rgba(0,0,0,0.35)',border:'1px solid rgba(255,255,255,0.4)'}}>

            {/* ===== OTP RESET (DNA Animation) ===== */}
            {showOtp?(
              <OtpReset
                email={forgotEmail}
                njia={otpNjia}
                simu={otpSimu}
                onBack={()=>{setShowOtp(false);setShowForgot(false);setErr('');setMsg('');}}
                onDone={()=>{
                  setShowOtp(false);setShowForgot(false);
                  setTab('login');setStep(1);
                  setErr('');setMsg('Password imebadilishwa! Ingia kwa password yako mpya.');
                }}
              />
            ):
            /* ===== FORGOT PASSWORD ===== */
            showForgot?(
              <>
                <h3 style={{fontSize:20,fontWeight:800,color:'#17231D',margin:'0 0 8px'}}>{t('Umesahau Password?')}</h3>
                <p style={{fontSize:13,color:'#5C6A62',marginBottom:16,lineHeight:1.6}}>{t('Weka email yako. Tutakutumia code kwa')}<b style={{color:'#0A6E47'}}>SMS</b> kwenye namba uliyosajili.</p>
                {err&&<ErrBox msg={err}/>}
                {msg&&<div style={{background:'#E6F2EC',color:'#15803D',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:'4px solid #0A6E47'}}>{msg}</div>}
                <Input label="Email" type="email" placeholder="email@mfano.com" value={forgotEmail} onChange={e=>setForgotEmail(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleForgot()}/>
                <Btn label={busy?'Inatuma...':t('Tuma Code kwa SMS')} onClick={handleForgot} disabled={busy}/>
                <p onClick={()=>{setShowForgot(false);setErr('');setMsg('');}} style={{textAlign:'center',marginTop:14,color:'#0A6E47',cursor:'pointer',fontWeight:700,fontSize:13}}>← Rudi kwenye Login</p>
              </>
            ):(
              <>
                {/* ===== TABS ===== */}
                <div style={{display:'flex',background:'#F6F8F7',borderRadius:14,padding:4,marginBottom:20}}>
                  {['login','signup'].map(kichupo=>(
                    <button key={kichupo} onClick={()=>{setTab(kichupo);setErr('');setStep(1);}} style={{flex:1,padding:'11px 0',borderRadius:11,border:'none',fontWeight:800,fontSize:15,background:tab===kichupo?'#fff':'transparent',color:tab===kichupo?'#0A6E47':'#9AA5A0',boxShadow:tab===kichupo?'0 2px 12px rgba(0,0,0,.08)':'none',cursor:'pointer',transition:'all 0.25s'}}>
                      {kichupo==='login'?t('Ingia'):t('Jisajili')}
                    </button>
                  ))}
                </div>

                {err&&<ErrBox msg={err}/>}

                {/* ===== LOGIN ===== */}
                {tab==='login'&&(
                  <>
                    <Input label="Email" type="email" placeholder="email@mfano.com" value={f.email} onChange={e=>s('email',e.target.value)} onKeyDown={e=>e.key==='Enter'&&submitLogin()}/>
                    <PasswordInput label="Password" placeholder="••••••••" value={f.password} onChange={e=>s('password',e.target.value)} onKeyDown={e=>e.key==='Enter'&&submitLogin()}/>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:-4,marginBottom:10,gap:10}}>
                      <p onClick={()=>setShowInfoRequest(true)} style={{fontSize:11,color:'#5C6A62',cursor:'pointer',fontWeight:600,margin:0,textDecoration:'underline'}}>📝 Badilisha taarifa?</p>
                      <p onClick={()=>{setShowForgot(true);setErr('');setForgotEmail(f.email);}} style={{fontSize:12,color:'#0A6E47',cursor:'pointer',fontWeight:600,margin:0}}>{t('Umesahau password?')}</p>
                    </div>
                    <Btn label={busy?'⏳ Subiri...':t('Ingia')} onClick={submitLogin} disabled={busy}/>
                    <div style={{display:'flex',alignItems:'center',gap:10,margin:'16px 0'}}>
                      <div style={{flex:1,height:1,background:'#D6E2DB'}}></div>
                      <span style={{fontSize:11,color:'#9AA5A0',fontWeight:600}}>AU</span>
                      <div style={{flex:1,height:1,background:'#D6E2DB'}}></div>
                    </div>
                    <button onClick={doGoogle} disabled={googleBusy} style={{width:'100%',padding:'12px',borderRadius:12,border:'1.5px solid #D6E2DB',background:'#fff',color:'#344054',fontWeight:700,fontSize:14,cursor:googleBusy?'wait':'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
                      <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.5 0 10.5-2.1 14.3-5.5l-6.6-5.6C29.6 34.5 26.9 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.6 5.6C41.4 36 44 30.5 44 24c0-1.3-.1-2.3-.4-3.5z"/></svg>
                      {googleBusy?'Inaunganisha...':t('Endelea na Google')}
                    </button>
                  </>
                )}

                {/* ===== SIGNUP WIZARD ===== */}
                {tab==='signup'&&(
                  <>
                    <StepDots/>

                    {/* STEP 1: Taarifa za Msingi */}
                    {step===1&&(
                      <>
                        <p style={{fontSize:13,fontWeight:700,color:'#17231D',margin:'0 0 8px'}}>{t('Unataka huduma gani?')}</p>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:18}}>
                          {HUDUMA.map(h=>(
                            <div key={h.value} onClick={()=>s('huduma',h.value)} style={{
                              padding:'11px 7px',borderRadius:13,cursor:'pointer',textAlign:'center',
                              border:f.huduma===h.value?'2.5px solid #0A6E47':'2px solid #D6E2DB',
                              background:f.huduma===h.value?'#E6F2EC':'#FAFAFA',transition:'all .18s'}}>
                              <div style={{fontSize:19,marginBottom:3}}>{h.icon}</div>
                              <div style={{fontSize:12.5,fontWeight:800,color:f.huduma===h.value?'#0A6E47':'#17231D'}}>{t(h.label)}</div>
                              <div style={{fontSize:10.5,color:'#5C6A62',marginTop:1}}>{h.bei}/mwezi</div>
                            </div>))}
                        </div>
                        <p style={{fontSize:11.5,color:'#5C6A62',margin:'-10px 0 16px',lineHeight:1.5}}>
                          {t(HUDUMA.find(h=>h.value===f.huduma)?.desc||'')}
                          {f.huduma==='uwakala'&&t(' — hutaona bidhaa wala mauzo.')}
                        </p>
                      </>
                    )}
                    {step===1&&(
                      <>
                        <h3 style={{fontSize:17,fontWeight:800,color:'#17231D',margin:'0 0 4px'}}>{f.huduma==='uwakala'?'Hatua 1 ya 2':t('Hatua 1 ya 3')}</h3>
                        <p style={{fontSize:13,color:'#5C6A62',margin:'0 0 16px'}}>{t('Taarifa za msingi za akaunti yako')}</p>
                        <Input label={t('Jina Lako Kamili')} placeholder={t('Mfano: Rehema Juma')} value={f.name} onChange={e=>s('name',e.target.value)}/>
                        <Input label={t('Jina la Biashara')} placeholder={t('Mfano: Duka la Rehema')} value={f.business} onChange={e=>s('business',e.target.value)}/>
                        <Input label="Email" type="email" placeholder="email@mfano.com" value={f.email} onChange={e=>s('email',e.target.value)}/>
                        <Input label={t('Simu / WhatsApp')} placeholder="07XXXXXXXX" value={f.phone} onChange={e=>s('phone',e.target.value)}/>
                        <Btn label={t('Endelea →')} onClick={goStep2}/>
                        <div style={{display:'flex',alignItems:'center',gap:10,margin:'16px 0'}}>
                          <div style={{flex:1,height:1,background:'#D6E2DB'}}></div>
                          <span style={{fontSize:11,color:'#9AA5A0',fontWeight:600}}>{t('AU JISAJILI HARAKA')}</span>
                          <div style={{flex:1,height:1,background:'#D6E2DB'}}></div>
                        </div>
                        <button onClick={doGoogle} disabled={googleBusy} style={{width:'100%',padding:'12px',borderRadius:12,border:'1.5px solid #D6E2DB',background:'#fff',color:'#344054',fontWeight:700,fontSize:14,cursor:googleBusy?'wait':'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
                          <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.5 0 10.5-2.1 14.3-5.5l-6.6-5.6C29.6 34.5 26.9 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.6 5.6C41.4 36 44 30.5 44 24c0-1.3-.1-2.3-.4-3.5z"/></svg>
                          {googleBusy?'Inaunganisha...':t('Jisajili na Google')}
                        </button>
                      </>
                    )}

                    {/* STEP 2: Chagua Aina ya Biashara */}
                    {step===2&&(
                      <>
                        <h3 style={{fontSize:17,fontWeight:800,color:'#17231D',margin:'0 0 4px'}}>{t('Hatua 2 ya 3')}</h3>
                        <p style={{fontSize:13,color:'#5C6A62',margin:'0 0 16px'}}>{t('Biashara yako ni ya aina gani?')}</p>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:16}}>
                          {BUSINESS_TYPES.map(bt=>(
                            <div key={bt.value} onClick={()=>s('businessType',bt.value)} style={{
                              padding:'14px 12px',borderRadius:14,cursor:'pointer',textAlign:'center',
                              border:f.businessType===bt.value?'2.5px solid #0A6E47':'2px solid #D6E2DB',
                              background:f.businessType===bt.value?'#E6F2EC':'#FAFAFA',
                              transform:f.businessType===bt.value?'scale(1.02)':'scale(1)',
                              transition:'all 0.18s',boxShadow:f.businessType===bt.value?'0 4px 16px rgba(11,122,59,0.15)':'none',
                            }}>
                              <div style={{fontSize:26,marginBottom:4}}>{bt.icon}</div>
                              <div style={{fontSize:12,fontWeight:700,color:f.businessType===bt.value?'#0A6E47':'#17231D',lineHeight:1.2}}>{t(bt.label)}</div>
                              <div style={{fontSize:10,color:'#9AA5A0',marginTop:2,lineHeight:1.3}}>{t(bt.desc)}</div>
                            </div>
                          ))}
                        </div>
                        <div style={{display:'flex',gap:10}}>
                          <button onClick={goStep1} style={{flex:1,padding:13,background:'#F6F8F7',color:'#5C6A62',border:'none',borderRadius:12,fontWeight:700,fontSize:14,cursor:'pointer'}}>← Rudi</button>
                          <button onClick={goStep3} style={{flex:2,padding:13,background:'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:14,cursor:'pointer',boxShadow:'0 4px 16px rgba(11,122,59,0.3)'}}>{t('Endelea →')}</button>
                        </div>
                      </>
                    )}

                    {/* STEP 3: Password + Promo + Terms */}
                    {step===3&&(
                      <>
                        <h3 style={{fontSize:17,fontWeight:800,color:'#17231D',margin:'0 0 4px'}}>{f.huduma==='uwakala'?'Hatua 2 ya 2':t('Hatua 3 ya 3')}</h3>
                        <p style={{fontSize:13,color:'#5C6A62',margin:'0 0 16px'}}>{t('Weka password na ukamilishe usajili')}</p>

                        {/* Muhtasari: uwakala pekee hauna aina ya duka */}
                        {f.huduma==='uwakala'?(
                          <div style={{background:'#E6F2EC',border:'1.5px solid #C2DED1',borderRadius:12,padding:'11px 14px',marginBottom:14}}>
                            <div style={{display:'flex',alignItems:'center',gap:10}}>
                              <span style={{fontSize:22}}>📲</span>
                              <div>
                                <div style={{fontSize:12.5,color:'#15803D',fontWeight:800}}>{f.business}</div>
                                <div style={{fontSize:11,color:'#5C6A62'}}>Huduma ya uwakala · TZS 18,300/mwezi</div>
                              </div>
                              <button onClick={goStep1} style={{marginLeft:'auto',fontSize:11,color:'#0A6E47',background:'none',border:'none',cursor:'pointer',fontWeight:700,textDecoration:'underline'}}>Badilisha</button>
                            </div>
                            <div style={{fontSize:11,color:'#5C6A62',marginTop:8,lineHeight:1.5,borderTop:'1px solid #C2DED1',paddingTop:8}}>
                              Ukimaliza kujisajili utaombwa kulipa TZS 18,300 ili kufungua huduma.
                              Hakuna muda wa majaribio.
                            </div>
                          </div>
                        ):f.businessType&&(()=>{
                          const bt=BUSINESS_TYPES.find(b=>b.value===f.businessType);
                          return bt?(
                            <div style={{background:'#E6F2EC',border:'1.5px solid #C2DED1',borderRadius:12,padding:'10px 14px',marginBottom:14,display:'flex',alignItems:'center',gap:10}}>
                              <span style={{fontSize:22}}>{bt.icon}</span>
                              <div>
                                <div style={{fontSize:12,color:'#15803D',fontWeight:700}}>{f.business}</div>
                                <div style={{fontSize:11,color:'#5C6A62'}}>{bt.label}</div>
                              </div>
                              <button onClick={()=>setStep(2)} style={{marginLeft:'auto',fontSize:11,color:'#0A6E47',background:'none',border:'none',cursor:'pointer',fontWeight:700,textDecoration:'underline'}}>Badilisha</button>
                            </div>
                          ):null;
                        })()}

                        <PasswordInput label="Password" placeholder={t('Angalau herufi 6')} value={f.password} onChange={e=>s('password',e.target.value)}/>
                        <Input label={t('Promo Code (si lazima)')} placeholder="PROMO-XXXXXX" value={f.promo} onChange={e=>s('promo',e.target.value)}/>
                        <div style={{display:'flex',alignItems:'flex-start',gap:8,marginTop:4,marginBottom:14}}>
                          <input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} id="tc" style={{marginTop:3,width:18,height:18,accentColor:'#0A6E47'}}/>
                          <label htmlFor="tc" style={{fontSize:12,color:'#475569',lineHeight:1.5}}>
                            Nakubali{' '}
                            <span onClick={e=>{e.preventDefault();setLegalPage('terms');}} style={{color:'#0A6E47',fontWeight:700,cursor:'pointer',textDecoration:'underline'}}>Masharti</span>
                            {' '}na{' '}
                            <span onClick={e=>{e.preventDefault();setLegalPage('privacy');}} style={{color:'#0A6E47',fontWeight:700,cursor:'pointer',textDecoration:'underline'}}>{t('Sera ya Faragha')}</span>
                          </label>
                        </div>
                        <div style={{display:'flex',gap:10}}>
                          <button onClick={()=>setStep(f.huduma==='uwakala'?1:2)} style={{flex:1,padding:13,background:'#F6F8F7',color:'#5C6A62',border:'none',borderRadius:12,fontWeight:700,fontSize:14,cursor:'pointer'}}>← Rudi</button>
                          <button onClick={submitSignup} disabled={busy} style={{flex:2,padding:13,background:busy?'#86EFAC':'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:14,cursor:'pointer',boxShadow:'0 4px 16px rgba(11,122,59,0.3)'}}>
                            {busy?'⏳ Subiri...':'🎉 Jisajili Sasa'}
                          </button>
                        </div>
                        <div style={{textAlign:'center',fontSize:12,color:'#0A6E47',marginTop:10,fontWeight:600}}>🎁 Siku 5 za majaribio BURE!</div>
                      </>
                    )}
                  </>
                )}

                <div style={{textAlign:'center',marginTop:14,fontSize:11,color:'#9AA5A0'}}>
                  <span onClick={()=>setLegalPage('terms')} style={{color:'#5C6A62',cursor:'pointer'}}>Masharti</span>
                  {' • '}
                  <span onClick={()=>setLegalPage('privacy')} style={{color:'#5C6A62',cursor:'pointer'}}>Faragha</span>
                </div>
              </>
            )}
          </div>

          <div style={{textAlign:'center',marginTop:18}}>
            <div style={{fontSize:12,color:'rgba(255,255,255,.85)',fontWeight:600,textShadow:'0 2px 6px rgba(0,0,0,0.4)'}}>{t('Lipa ndani ya mfumo — bonyeza LIPA SASA')}</div>
            <div style={{fontSize:11,color:'rgba(255,255,255,.5)',marginTop:5}}>© 2026 Duka Langu • Tanzania 🇹🇿</div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ===== HELPERS =====
const ErrBox=({msg})=>(
  <div style={{background:'#FBECE9',color:'#B91C1C',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:14,borderLeft:'4px solid #C2412D',display:'flex',alignItems:'center',gap:8}}>
    <span>⚠️</span>{msg}
  </div>
);

const Btn=({label,onClick,disabled})=>(
  <button onClick={onClick} disabled={disabled} style={{width:'100%',padding:15,background:disabled?'#86EFAC':'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none',borderRadius:14,fontWeight:800,fontSize:15,marginTop:6,cursor:'pointer',opacity:disabled?.7:1,boxShadow:'0 4px 20px rgba(11,122,59,0.35)',transition:'all 0.2s'}}>
    {label}
  </button>
);
