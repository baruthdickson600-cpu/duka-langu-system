import React,{useState,useEffect,useMemo} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {
  SMS_ZA_MFUMO,WALENGWA,MIZUNGUKO,SIKU_ZA_WIKI,NAFASI,FOMU_MPYA,
  chaguaWalengwa,inatakiwaLeo,jazaNafasi,vipandeVyaSms,gharamaYa,thibitisha,
} from '../../utils/smsOtomatiki';

// ============================================================
// SMS ZINAZOJITUMA
//
// Sehemu mbili:
//
//  1. ZA MFUMO — daftari la SMS ambazo msimbo unatuma wenyewe.
//     Zimetawanyika kwenye cron nane na vitendo kadhaa; hadi sasa
//     hakukuwa na mahali pa kuziona zote. Hii ni orodha ya kusoma:
//     jina, saa, walengwa, na mahali msimbo ulipo.
//
//  2. ZAKO — SMS unazounda wewe: ujumbe, walengwa, ratiba. Cron ya
//     kila siku inatuma zinazostahili. Hakuna msimbo unaoandikwa.
//
// Kabla ya kuhifadhi, unaona hasa maduka mangapi yatapokea na
// gharama itakuwa shilingi ngapi. SMS 400 zisitoke kwa bahati mbaya.
// ============================================================

const G='#0A6E47', MUT='#5C6A62', INK='#17231D', LINE='#D6E2DB';
const BEI_YA_SMS=20;

const Kadi=({children,style})=>
  <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:14,padding:16,...style}}>{children}</div>;

const Lebo=({children})=>
  <div style={{fontSize:11,fontWeight:800,color:MUT,letterSpacing:'.07em',textTransform:'uppercase',marginBottom:7}}>{children}</div>;

export default function SmsZinazojituma(){
  const{t}=useLugha();
  const{supabase,businesses=[],user}=useApp();
  const[zangu,setZangu]=useState([]);
  const[inapakia,setInapakia]=useState(true);
  const[fomu,setFomu]=useState(null);          // null = hakuna fomu wazi
  const[makosa,setMakosa]=useState({});
  const[inahifadhi,setInahifadhi]=useState(false);
  const[jibu,setJibu]=useState(null);

  const pakua=async()=>{
    setInapakia(true);
    try{
      const{data}=await supabase.from('sms_otomatiki').select('*').order('created_at',{ascending:false});
      setZangu(data||[]);
    }catch(_){setZangu([])}
    setInapakia(false);
  };
  useEffect(()=>{pakua()},[]);

  // Walengwa wanaohesabiwa moja kwa moja kadri unavyochagua
  const walengwa=useMemo(()=>{
    if(!fomu)return [];
    return chaguaWalengwa(fomu.walengwa,businesses,Date.now());
  },[fomu?.walengwa,businesses]);

  const kipimo=useMemo(()=>vipandeVyaSms(fomu?.ujumbe||''),[fomu?.ujumbe]);
  const gharama=useMemo(()=>gharamaYa(fomu?.ujumbe||'',walengwa.length,BEI_YA_SMS),[fomu?.ujumbe,walengwa.length]);

  const hifadhi=async()=>{
    const r=thibitisha(fomu);
    setMakosa(r.makosa);
    if(!r.sawa)return;
    setInahifadhi(true);
    const safu={
      jina:fomu.jina.trim(), ujumbe:fomu.ujumbe.trim(),
      walengwa:fomu.walengwa, mzunguko:fomu.mzunguko, saa:fomu.saa, hai:!!fomu.hai,
      tarehe:fomu.mzunguko==='mara_moja'?fomu.tarehe:null,
      siku_ya_wiki:fomu.mzunguko==='kila_wiki'?+fomu.siku_ya_wiki:null,
      tarehe_ya_mwezi:fomu.mzunguko==='kila_mwezi'?+fomu.tarehe_ya_mwezi:null,
    };
    try{
      if(fomu.id) await supabase.from('sms_otomatiki').update(safu).eq('id',fomu.id);
      else        await supabase.from('sms_otomatiki').insert({...safu,imeundwa_na:user?.id||null});
      setJibu({ok:true,text:fomu.id?'Imesasishwa.':'Imehifadhiwa. Itatumwa kulingana na ratiba.'});
      setFomu(null); await pakua();
    }catch(e){ setJibu({ok:false,text:'Imeshindikana: '+(e.message||t('kosa la mfumo'))}); }
    setInahifadhi(false);
  };

  const badiliHali=async(s)=>{
    try{
      await supabase.from('sms_otomatiki').update({hai:!s.hai}).eq('id',s.id);
      setZangu(z=>z.map(x=>x.id===s.id?{...x,hai:!x.hai}:x));
    }catch(e){ setJibu({ok:false,text:t('Imeshindikana kubadilisha hali.')}); }
  };

  const futa=async(s)=>{
    if(!window.confirm(`Futa "${s.jina}"? Haitatumwa tena.`))return;
    try{ await supabase.from('sms_otomatiki').delete().eq('id',s.id); await pakua(); }
    catch(e){ setJibu({ok:false,text:t('Imeshindikana kufuta.')}); }
  };

  const ratibaKwaManeno=s=>{
    if(s.mzunguko==='mara_moja') return `Tarehe ${s.tarehe||'—'}`;
    if(s.mzunguko==='kila_siku') return `Kila siku, saa ${s.saa}`;
    if(s.mzunguko==='kila_wiki') return `Kila ${SIKU_ZA_WIKI[s.siku_ya_wiki]||'—'}, saa ${s.saa}`;
    if(s.mzunguko==='kila_mwezi')return `Tarehe ${s.tarehe_ya_mwezi} ya kila mwezi, saa ${s.saa}`;
    return '—';
  };

  return <div>
    {jibu&&<div style={{background:jibu.ok?'#E6F2EC':'#FBECE9',color:jibu.ok?'#15803D':'#B91C1C',padding:'11px 15px',borderRadius:12,marginBottom:14,fontWeight:600,fontSize:13,borderLeft:`4px solid ${jibu.ok?G:'#C2412D'}`}}>
      {jibu.text}
      <button onClick={()=>setJibu(null)} style={{float:'right',background:'none',border:'none',cursor:'pointer',color:'inherit',fontWeight:800}}>×</button>
    </div>}

    {/* ====================== ZANGU ====================== */}
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10,gap:10,flexWrap:'wrap'}}>
      <div>
        <h3 style={{fontSize:16,fontWeight:900,color:INK,margin:'0 0 2px'}}>SMS zako zinazojituma</h3>
        <p style={{fontSize:11.5,color:MUT,margin:0}}>Unaandika ujumbe, unachagua walengwa na ratiba. Mfumo unatuma.</p>
      </div>
      {!fomu&&<button onClick={()=>{setFomu({...FOMU_MPYA});setMakosa({})}}
        style={{background:G,color:'#fff',border:'none',borderRadius:10,padding:'9px 16px',fontSize:12.5,fontWeight:800,cursor:'pointer'}}>
        + Tengeneza mpya
      </button>}
    </div>

    {/* ---- FOMU ---- */}
    {fomu&&<Kadi style={{marginBottom:16,borderColor:G,borderWidth:2}}>
      <Lebo>{fomu.id?'Hariri':t('SMS mpya inayojituma')}</Lebo>

      <input value={fomu.jina} onChange={e=>setFomu({...fomu,jina:e.target.value})}
        placeholder="Jina la ndani, mfano: Ukumbusho wa tarehe 25"
        style={{width:'100%',padding:'10px 12px',borderRadius:10,border:`1.5px solid ${makosa.jina?'#C2412D':LINE}`,fontSize:13,marginBottom:makosa.jina?3:11,fontFamily:'inherit'}}/>
      {makosa.jina&&<div style={{fontSize:11,color:'#C2412D',marginBottom:9}}>{makosa.jina}</div>}

      <textarea value={fomu.ujumbe} onChange={e=>setFomu({...fomu,ujumbe:e.target.value})}
        rows={4} placeholder="Habari {jina}, leseni yako inaisha baada ya siku {siku}. Lipa mapema."
        style={{width:'100%',padding:'10px 12px',borderRadius:10,border:`1.5px solid ${makosa.ujumbe?'#C2412D':LINE}`,fontSize:13,resize:'vertical',fontFamily:'inherit',marginBottom:makosa.ujumbe?3:6}}/>
      {makosa.ujumbe&&<div style={{fontSize:11,color:'#C2412D',marginBottom:6}}>{makosa.ujumbe}</div>}

      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:12}}>
        {NAFASI.map(n=>
          <button key={n.alama} onClick={()=>setFomu({...fomu,ujumbe:(fomu.ujumbe||'')+n.alama})}
            title={n.maelezo}
            style={{background:'#F6F8F7',border:`1px solid ${LINE}`,borderRadius:7,padding:'4px 9px',fontSize:11,color:MUT,cursor:'pointer',fontFamily:'inherit'}}>
            {n.alama}
          </button>)}
      </div>

      <Lebo>Walengwa</Lebo>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:7,marginBottom:12}}>
        {WALENGWA.map(w=>{
          const hai=fomu.walengwa===w.id;
          const n=chaguaWalengwa(w.id,businesses,Date.now()).length;
          return <button key={w.id} onClick={()=>setFomu({...fomu,walengwa:w.id})}
            style={{textAlign:'left',padding:'9px 11px',borderRadius:10,cursor:'pointer',fontFamily:'inherit',
              border:hai?`2px solid ${G}`:`1.5px solid ${LINE}`,background:hai?'#E6F2EC':'#fff'}}>
            <div style={{fontSize:12.5,fontWeight:800,color:hai?G:INK}}>{w.jina}</div>
            <div style={{fontSize:10.5,color:MUT,marginTop:1}}>{w.maelezo}</div>
            <div style={{fontSize:11,fontWeight:800,color:n?G:'#C2412D',marginTop:3}}>{n} maduka</div>
          </button>;
        })}
      </div>

      <Lebo>Ratiba</Lebo>
      <div style={{display:'flex',gap:7,flexWrap:'wrap',marginBottom:10}}>
        {MIZUNGUKO.map(m=>{
          const hai=fomu.mzunguko===m.id;
          return <button key={m.id} onClick={()=>setFomu({...fomu,mzunguko:m.id})} title={m.maelezo}
            style={{padding:'7px 13px',borderRadius:9,cursor:'pointer',fontSize:12,fontWeight:700,fontFamily:'inherit',
              border:hai?`2px solid ${G}`:`1.5px solid ${LINE}`,background:hai?'#E6F2EC':'#fff',color:hai?G:MUT}}>
            {m.jina}
          </button>;
        })}
      </div>

      <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:14}}>
        {fomu.mzunguko==='mara_moja'&&
          <input type="date" value={fomu.tarehe||''} onChange={e=>setFomu({...fomu,tarehe:e.target.value})}
            style={{padding:'9px 11px',borderRadius:9,border:`1.5px solid ${makosa.tarehe?'#C2412D':LINE}`,fontSize:13,fontFamily:'inherit'}}/>}
        {fomu.mzunguko==='kila_wiki'&&
          <select value={fomu.siku_ya_wiki} onChange={e=>setFomu({...fomu,siku_ya_wiki:+e.target.value})}
            style={{padding:'9px 11px',borderRadius:9,border:`1.5px solid ${LINE}`,fontSize:13,fontFamily:'inherit'}}>
            {SIKU_ZA_WIKI.map((s,i)=><option key={s} value={i}>{s}</option>)}
          </select>}
        {fomu.mzunguko==='kila_mwezi'&&
          <select value={fomu.tarehe_ya_mwezi} onChange={e=>setFomu({...fomu,tarehe_ya_mwezi:+e.target.value})}
            style={{padding:'9px 11px',borderRadius:9,border:`1.5px solid ${LINE}`,fontSize:13,fontFamily:'inherit'}}>
            {Array.from({length:31},(_,i)=>i+1).map(d=><option key={d} value={d}>Tarehe {d}</option>)}
          </select>}
        {fomu.mzunguko!=='mara_moja'&&
          <input type="time" value={fomu.saa} onChange={e=>setFomu({...fomu,saa:e.target.value})}
            style={{padding:'9px 11px',borderRadius:9,border:`1.5px solid ${makosa.saa?'#C2412D':LINE}`,fontSize:13,fontFamily:'inherit'}}/>}
      </div>
      {fomu.mzunguko==='kila_mwezi'&&+fomu.tarehe_ya_mwezi>28&&
        <div style={{fontSize:11.5,color:'#92400E',background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:9,padding:'8px 11px',marginBottom:12}}>
          Miezi mingine haina tarehe {fomu.tarehe_ya_mwezi}. Hapo itatumwa siku ya mwisho ya mwezi badala ya kuruka mwezi mzima.
        </div>}

      {/* ---- Kabla ya kuhifadhi: ukweli wa gharama ---- */}
      <div style={{background:'#F6F8F7',borderRadius:11,padding:'12px 14px',marginBottom:14}}>
        <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8,fontSize:12.5}}>
          <span style={{color:MUT}}>Itafika maduka</span>
          <b style={{color:walengwa.length?INK:'#C2412D'}}>{walengwa.length}</b>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8,fontSize:12.5,marginTop:5}}>
          <span style={{color:MUT}}>Urefu</span>
          <b style={{color:INK}}>{kipimo.herufi} herufi · SMS {kipimo.vipande} · {kipimo.aina}</b>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8,fontSize:12.5,marginTop:5}}>
          <span style={{color:MUT}}>{t('Gharama kwa kila kutuma')}</span>
          <b style={{color:G}}>TZS {gharama.toLocaleString()}</b>
        </div>
        {kipimo.aina==='UCS-2'&&<div style={{fontSize:11,color:'#92400E',marginTop:7,lineHeight:1.5}}>
          Ujumbe una herufi zisizo za kawaida (mfano emoji). Hizo zinapunguza kikomo kutoka herufi 160 hadi 70 kwa SMS,
          kwa hiyo gharama inapanda. Ukiziondoa utatuma nyingi zaidi kwa bei ileile.
        </div>}
        {walengwa[0]&&<div style={{marginTop:10,paddingTop:10,borderTop:`1px solid ${LINE}`}}>
          <div style={{fontSize:10.5,fontWeight:800,color:MUT,marginBottom:4}}>MFANO: {walengwa[0].name}</div>
          <div style={{fontSize:12.5,color:INK,lineHeight:1.5,whiteSpace:'pre-wrap'}}>{jazaNafasi(fomu.ujumbe,walengwa[0],Date.now())||'—'}</div>
        </div>}
      </div>

      <div style={{display:'flex',gap:9,flexWrap:'wrap'}}>
        <button onClick={()=>{setFomu(null);setMakosa({})}}
          style={{flex:1,minWidth:110,padding:'11px',borderRadius:10,border:`1px solid ${LINE}`,background:'#fff',color:MUT,fontWeight:700,fontSize:13,cursor:'pointer',fontFamily:'inherit'}}>Acha</button>
        <button onClick={hifadhi} disabled={inahifadhi}
          style={{flex:2,minWidth:140,padding:'11px',borderRadius:10,border:'none',background:G,color:'#fff',fontWeight:800,fontSize:13,cursor:inahifadhi?'default':'pointer',opacity:inahifadhi?.6:1,fontFamily:'inherit'}}>
          {inahifadhi?'Inahifadhi…':(fomu.id?'Hifadhi mabadiliko':t('Hifadhi'))}
        </button>
      </div>
    </Kadi>}

    {/* ---- ORODHA YANGU ---- */}
    {inapakia
      ? <Kadi style={{marginBottom:20}}><div style={{fontSize:12.5,color:MUT}}>{t('Inapakia…')}</div></Kadi>
      : zangu.length===0&&!fomu
        ? <Kadi style={{marginBottom:20,textAlign:'center',padding:'26px 16px'}}>
            <div style={{fontSize:13,fontWeight:700,color:INK,marginBottom:4}}>Hujatengeneza SMS yoyote bado</div>
            <div style={{fontSize:12,color:MUT,lineHeight:1.55}}>
              Mfano: ukumbusho wa malipo tarehe 25 ya kila mwezi kwa wanaokaribia kuisha muda.
            </div>
          </Kadi>
        : <div style={{display:'grid',gap:9,marginBottom:22}}>
            {zangu.map(s=>{
              const leo=inatakiwaLeo(s,new Date(),s.mwisho_kutumwa);
              return <Kadi key={s.id} style={{padding:14,opacity:s.hai?1:.6}}>
                <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap',alignItems:'flex-start'}}>
                  <div style={{minWidth:0,flex:'1 1 200px'}}>
                    <div style={{display:'flex',alignItems:'center',gap:7,flexWrap:'wrap'}}>
                      <b style={{fontSize:13.5,color:INK}}>{s.jina}</b>
                      <span style={{fontSize:9.5,fontWeight:900,padding:'2px 7px',borderRadius:20,
                        background:s.hai?'#E6F2EC':'#F6F8F7',color:s.hai?G:MUT}}>
                        {s.hai?'INAFANYA KAZI':'IMEZIMWA'}
                      </span>
                      {s.hai&&leo&&<span style={{fontSize:9.5,fontWeight:900,padding:'2px 7px',borderRadius:20,background:'#FFF8E6',color:'#92400E'}}>{t('LEO')}</span>}
                    </div>
                    <div style={{fontSize:11.5,color:MUT,marginTop:4,lineHeight:1.5}}>
                      {ratibaKwaManeno(s)} · {WALENGWA.find(w=>w.id===s.walengwa)?.jina||s.walengwa}
                    </div>
                    <div style={{fontSize:12,color:INK,marginTop:7,lineHeight:1.5,background:'#F6F8F7',borderRadius:8,padding:'8px 10px'}}>{s.ujumbe}</div>
                    <div style={{fontSize:10.5,color:MUT,marginTop:6}}>
                      Imetumwa mara {s.mara_ngapi||0} · jumbe {s.jumla_zilizotumwa||0}
                      {s.mwisho_kutumwa?` · mwisho ${new Date(s.mwisho_kutumwa).toLocaleDateString('sw-TZ')}`:' · bado'}
                      {s.kosa_la_mwisho&&<span style={{color:'#C2412D'}}> · {s.kosa_la_mwisho}</span>}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                    <button onClick={()=>badiliHali(s)} style={{padding:'6px 11px',borderRadius:8,border:`1px solid ${LINE}`,background:'#fff',color:MUT,fontSize:11.5,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>{s.hai?'Zima':'Washa'}</button>
                    <button onClick={()=>{setFomu({...FOMU_MPYA,...s});setMakosa({})}} style={{padding:'6px 11px',borderRadius:8,border:`1px solid ${LINE}`,background:'#fff',color:G,fontSize:11.5,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>Hariri</button>
                    <button onClick={()=>futa(s)} style={{padding:'6px 11px',borderRadius:8,border:'1px solid #F0D9D4',background:'#fff',color:'#C2412D',fontSize:11.5,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>{t('Futa')}</button>
                  </div>
                </div>
              </Kadi>;
            })}
          </div>}

    {/* ====================== ZA MFUMO ====================== */}
    <div style={{marginBottom:10}}>
      <h3 style={{fontSize:16,fontWeight:900,color:INK,margin:'0 0 2px'}}>{t('Zinazotumwa na mfumo')}</h3>
      <p style={{fontSize:11.5,color:MUT,margin:0,lineHeight:1.55}}>
        Hizi zimejengwa ndani ya msimbo. Hapa unaziona zote mahali pamoja — saa zake ni za Tanzania.
      </p>
    </div>
    <div style={{display:'grid',gap:8}}>
      {SMS_ZA_MFUMO.map(s=>
        <Kadi key={s.id} style={{padding:13}}>
          <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
            <div style={{minWidth:0,flex:'1 1 220px'}}>
              <b style={{fontSize:13,color:INK}}>{s.jina}</b>
              <div style={{fontSize:11.5,color:MUT,marginTop:3,lineHeight:1.5}}>{s.maelezo}</div>
              <div style={{fontSize:11,color:MUT,marginTop:5}}>
                <b style={{color:INK}}>{s.ratiba}</b>{s.lini!=='—'&&<> · saa {s.lini}</>} · {s.walengwa}
              </div>
              <code style={{fontSize:10,color:'#9AA8A0',display:'block',marginTop:4,wordBreak:'break-all'}}>{s.chanzo}</code>
            </div>
            <span style={{alignSelf:'flex-start',fontSize:9.5,fontWeight:900,padding:'3px 8px',borderRadius:20,whiteSpace:'nowrap',
              background:s.inazimika?'#E6F2EC':'#F6F8F7',color:s.inazimika?G:MUT}}>
              {s.inazimika?'INAZIMIKA':t('YA MSINGI')}
            </span>
          </div>
        </Kadi>)}
    </div>
  </div>;
}
