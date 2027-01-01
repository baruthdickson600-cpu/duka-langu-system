import React,{useState,useEffect,useMemo} from 'react';
import {useLugha} from '../context/LughaContext';
import {useApp} from '../context/AppContext';
import {Modal,Btn,Input,Area,Badge,Empty} from './UI';
import {
  KITENGO,VITENGO_ZOTE,kitengoLab,KIPAUMBELE,kipaumbeleLab,kipaumbeleRangi,
  haliLab,haliRangi,haliMteja,niWazi,tanguLini,imechelewa,safishaTiketi,
} from '../utils/tiketi';

// ============================================================
// DukaLangu — TIKETI ZA WATEJA
//
// Kadi hii inakaa JUU ya dashibodi, si kwenye side bar. Mteja
// mwenye tatizo hatafuti mahali pa kulalamikia — anaona mara
// moja. Hiyo ndiyo tofauti kati ya kupata taarifa ya tatizo na
// kumpoteza mteja kimya kimya.
// ============================================================

const G1='#0A6E47',G2='#06502F',INK='#17231D',MUT='#5C6A62',LINE='#D6E2DB',SOFT='#E6F2EC';

const Ikoni=({d,s=16,c='currentColor',w=2.2})=>(
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const I_TIKETI=<><path d="M3 9a2 2 0 012-2h14a2 2 0 012 2v1a2 2 0 000 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2v-1a2 2 0 000-4V9z"/><path d="M13 7v10" strokeDasharray="2 2"/></>;
const I_SEND=<><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></>;
const I_CHEVRON=<path d="M9 18l6-6-6-6"/>;

// ============================================================
// 1. KADI YA JUU — mteja anaiona kila anapofungua mfumo
// ============================================================
export function TiketiBar(){
  const{t}=useLugha();
  const{tickets=[],user}=useApp();
  const[fungua,setFungua]=useState(false);
  const[soma,setSoma]=useState(null);

  const zangu=useMemo(()=>(tickets||[]).filter(t=>t.business_id===user?.business_id||!user?.business_id),[tickets,user]);
  const wazi=zangu.filter(t=>niWazi(t.status));
  const mpya=wazi[0]||null;

  return <>
    <div style={{background:'#fff',border:`1px solid ${LINE}`,borderRadius:16,padding:'12px 14px',marginBottom:12,
      display:'flex',alignItems:'center',gap:12,flexWrap:'wrap',boxShadow:'0 2px 8px rgba(10,110,71,.05)'}}>
      <div style={{width:38,height:38,borderRadius:12,background:SOFT,display:'flex',alignItems:'center',justifyContent:'center',flex:'none',color:G1}}>
        <Ikoni d={I_TIKETI} s={19}/>
      </div>

      {mpya?(
        <div style={{flex:'1 1 200px',minWidth:0,cursor:'pointer'}} onClick={()=>setSoma(mpya)}>
          <div style={{display:'flex',alignItems:'center',gap:7,flexWrap:'wrap'}}>
            <span style={{fontFamily:'ui-monospace,Menlo,monospace',fontSize:12,fontWeight:800,color:G1}}>{mpya.ticket_no||t('Tiketi')}</span>
            <Badge color={haliRangi(mpya.status)}>{haliMteja(mpya.status)}</Badge>
            {imechelewa(mpya)&&<Badge color="#C2412D">Imechelewa</Badge>}
          </div>
          <div style={{fontSize:12.5,color:INK,fontWeight:600,marginTop:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{mpya.subject}</div>
          <div style={{fontSize:11,color:MUT,marginTop:1}}>Ulituma {tanguLini(mpya.created_at)} iliyopita · bofya kusoma</div>
        </div>
      ):(
        <div style={{flex:'1 1 200px',minWidth:0}}>
          <div style={{fontSize:13.5,fontWeight:800,color:INK}}>Una tatizo au swali?</div>
          <div style={{fontSize:11.5,color:MUT,marginTop:2}}>Tuma tiketi — utapata namba yake kwa SMS, na jibu letu.</div>
        </div>
      )}

      <div style={{display:'flex',gap:7,marginLeft:'auto',flexWrap:'wrap'}}>
        {zangu.length>0&&<Btn v="ghost" style={{padding:'8px 12px',fontSize:12}} onClick={()=>setSoma(zangu[0])}>Tiketi zangu ({zangu.length})</Btn>}
        <Btn style={{padding:'8px 14px',fontSize:12.5,display:'flex',alignItems:'center',gap:6}} onClick={()=>setFungua(true)}>
          <Ikoni d={I_SEND} s={14} c="#fff" w={2.4}/>{t('Tuma tiketi')}</Btn>
      </div>
    </div>

    <TiketiFomu open={fungua} onClose={()=>setFungua(false)} onTuma={t=>{setFungua(false);setSoma(t)}}/>
    <TiketiZangu open={!!soma} onClose={()=>setSoma(null)} tiketi={soma} zote={zangu} onChagua={setSoma}/>
  </>;
}

// ============================================================
// 2. FOMU YA KUTUMA
// ============================================================
// `awali` inaruhusu mahali pengine (mf. banana la matangazo) kufungua
// fomu hii ikiwa tayari imejazwa: {kichwa, ujumbe, kitengo}. Mtumiaji
// bado anaona na anaweza kuhariri kabla ya kutuma — hatutumi kwa niaba yake.
function TiketiFomu({open,onClose,onTuma,awali}){
  const{t}=useLugha();
  const{createTicket}=useApp();
  const[kitengo,setKitengo]=useState('kiufundi');
  const[subject,setSubject]=useState('');
  const[message,setMessage]=useState('');
  const[priority,setPriority]=useState('normal');
  const[busy,setBusy]=useState(false);
  const[kosa,setKosa]=useState('');

  useEffect(()=>{if(open){
    setSubject(awali?.kichwa||'');
    setMessage(awali?.ujumbe||'');
    setKitengo(awali?.kitengo||'kiufundi');
    setPriority('normal');setKosa('');
  }},[open,awali?.kichwa,awali?.ujumbe,awali?.kitengo]);

  const tuma=async()=>{
    if(subject.trim().length<4)return setKosa(t('Andika kichwa cha tatizo (angalau herufi 4).'));
    if(message.trim().length<10)return setKosa('Eleza tatizo kwa undani zaidi ili tukusaidie haraka.');
    setBusy(true);setKosa('');
    try{
      const t=await createTicket(subject.trim(),message.trim(),priority,kitengo);
      onTuma?.(t);
    }catch(e){setKosa(t('Imeshindikana kutuma. Jaribu tena.'))}
    setBusy(false);
  };

  return <Modal open={open} onClose={onClose} title={t('Tuma tiketi')} wide>
    <div style={{fontSize:12.5,color:MUT,marginBottom:14,lineHeight:1.6}}>{t('Eleza tatizo lako. Utapata')}<b>namba ya tiketi kwa SMS</b> papo hapo, na tutakujulisha kila hatua.
    </div>

    <div style={{fontSize:11,fontWeight:800,color:MUT,letterSpacing:'.08em',textTransform:'uppercase',marginBottom:8}}>{t('Ni jambo gani?')}</div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:8,marginBottom:16}}>
      {VITENGO_ZOTE.map(k=>{
        const hai=kitengo===k;
        return <button key={k} onClick={()=>setKitengo(k)} style={{
          textAlign:'left',padding:'11px 12px',borderRadius:13,cursor:'pointer',
          border:hai?`2px solid ${G1}`:`1px solid ${LINE}`,background:hai?SOFT:'#fff'}}>
          <div style={{fontSize:13,fontWeight:800,color:hai?G2:INK}}>{KITENGO[k].ikoni} {KITENGO[k].lab}</div>
          {KITENGO[k].maelezo&&<div style={{fontSize:10.5,color:MUT,marginTop:2}}>{KITENGO[k].maelezo}</div>}
        </button>;
      })}
    </div>

    <Input label={t('Kichwa cha tatizo')} placeholder={t('Mfano: Mauzo hayahifadhiwi')}
      value={subject} onChange={e=>setSubject(e.target.value)} maxLength={120}/>
    <Area label={t('Eleza kwa undani')} rows={5}
      placeholder="Ilitokea lini? Ulikuwa unafanya nini? Ujumbe gani uliouona?"
      value={message} onChange={e=>setMessage(e.target.value)} maxLength={1500}/>

    <div style={{fontSize:11,fontWeight:800,color:MUT,letterSpacing:'.08em',textTransform:'uppercase',margin:'10px 0 8px'}}>{t('Ni la haraka kiasi gani?')}</div>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:6}}>
      {Object.keys(KIPAUMBELE).map(p=>{
        const hai=priority===p;
        return <button key={p} onClick={()=>setPriority(p)} style={{
          flex:'1 1 100px',padding:'9px 10px',borderRadius:11,cursor:'pointer',fontSize:12,fontWeight:700,
          border:hai?`2px solid ${kipaumbeleRangi(p)}`:`1px solid ${LINE}`,
          background:hai?kipaumbeleRangi(p)+'18':'#fff',color:hai?kipaumbeleRangi(p):INK}}>
          {kipaumbeleLab(p)}
        </button>;
      })}
    </div>
    <div style={{fontSize:10.5,color:MUT,marginBottom:14}}>{t('Biashara yako imesimama kabisa? Chagua')}<b>{t('Ya dharura')}</b> — inamfikia msimamizi moja kwa moja.
    </div>

    {kosa&&<div style={{background:'#FBECE9',color:'#C2412D',fontSize:12.5,fontWeight:600,padding:'9px 12px',borderRadius:10,marginBottom:10}}>{kosa}</div>}

    <div style={{display:'flex',gap:8}}>
      <Btn v="ghost" style={{flex:1}} onClick={onClose}>Acha</Btn>
      <Btn style={{flex:2}} disabled={busy} onClick={tuma}>{busy?'Inatuma…':t('Tuma tiketi')}</Btn>
    </div>
  </Modal>;
}

// ============================================================
// 3. TIKETI ZANGU — mteja anasoma na kujibu
// ============================================================
function TiketiZangu({open,onClose,tiketi,zote=[],onChagua}){
  const{t}=useLugha();
  if(!tiketi)return null;
  return <Modal open={open} onClose={onClose} title={tiketi.ticket_no||t('Tiketi yangu')} wide>
    {zote.length>1&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:8,marginBottom:10}}>
      {zote.map(t=>{
        const hai=t.id===tiketi.id;
        return <button key={t.id} onClick={()=>onChagua(t)} style={{
          flex:'none',padding:'6px 11px',borderRadius:999,cursor:'pointer',fontSize:11,fontWeight:700,
          border:hai?`1.5px solid ${G1}`:`1px solid ${LINE}`,background:hai?SOFT:'#fff',
          color:hai?G2:MUT,fontFamily:'ui-monospace,Menlo,monospace'}}>
          {t.ticket_no||'—'}
        </button>;
      })}
    </div>}
    <TiketiMazungumzo t={tiketi} niMteja/>
  </Modal>;
}

// ============================================================
// 4. MAZUNGUMZO — inatumika pande zote mbili
// ============================================================
// Hatua za tiketi kama mstari — mteja anaona iko wapi bila
// kusoma neno. Hali tano zinarudishwa kuwa hatua tatu, kwa
// sababu "imepokelewa" na "inafanyiwa kazi" ni jambo moja machoni
// pa mteja: mtu amelishika.
const HATUA=[
  {id:'imefika',lab:'Imefika',hali:['open','assigned','working','replied','closed']},
  {id:'kazini', lab:'Inafanyiwa kazi',hali:['assigned','working','replied','closed']},
  {id:'kwisha', lab:'Imekamilika',hali:['closed']},
];

function Mstari({status}){
  const hadi=HATUA.reduce((n,h,i)=>h.hali.includes(status)?i:n,0);
  return <div style={{display:'flex',alignItems:'center',gap:0,margin:'0 0 14px'}}>
    {HATUA.map((h,i)=>{
      const imefika=h.hali.includes(status),sasa=i===hadi&&status!=='closed';
      return <React.Fragment key={h.id}>
        {i>0&&<div style={{flex:1,height:2,background:imefika?G1:LINE,minWidth:14}}/>}
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:4,flex:'none'}}>
          <div style={{width:20,height:20,borderRadius:'50%',flex:'none',display:'flex',
            alignItems:'center',justifyContent:'center',
            background:imefika?G1:'#fff',border:imefika?'none':`2px solid ${LINE}`,
            boxShadow:sasa?`0 0 0 4px ${SOFT}`:'none'}}>
            {imefika&&<Ikoni d={<path d="M20 6L9 17l-5-5"/>} s={11} c="#fff" w={3.2}/>}
          </div>
          <span style={{fontSize:9.5,fontWeight:700,color:imefika?G2:MUT,whiteSpace:'nowrap',letterSpacing:'.02em'}}>{t(h.lab)}</span>
        </div>
      </React.Fragment>;
    })}
  </div>;
}

const herufiZa=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';

function Chembe({jina,kazi,ndani}){
  return <div style={{width:28,height:28,borderRadius:'50%',flex:'none',display:'flex',
    alignItems:'center',justifyContent:'center',fontSize:10.5,fontWeight:800,color:'#fff',
    background:ndani?'#B45309':kazi?`linear-gradient(135deg,${G1},${G2})`:'#9AA5A0'}}>
    {herufiZa(jina)}
  </div>;
}

// ============================================================
// 4. MAZUNGUMZO — inatumika pande zote mbili
// ============================================================
export function TiketiMazungumzo({kitu,niMteja=false}){
  const{t}=useLugha();
  const{ticketMsgs,loadTicketMsgs,addTicketMsg,user}=useApp();
  const[andika,setAndika]=useState('');
  const[ndani,setNdani]=useState(false);
  const[busy,setBusy]=useState(false);
  const[kosa,setKosa]=useState('');
  const msgs=ticketMsgs?.[kitu?.id]||[];

  useEffect(()=>{if(kitu?.id)loadTicketMsgs(kitu.id)},[kitu?.id]);

  const tuma=async()=>{
    if(!andika.trim())return;
    setBusy(true);setKosa('');
    const r=await addTicketMsg(kitu.id,andika,ndani);
    if(r?.error)setKosa(r.error);else setAndika('');
    setBusy(false);
  };

  return <div>
    <Mstari status={kitu.status}/>

    {/* ===== OMBI LA MTEJA ===== */}
    <div style={{border:`1px solid ${LINE}`,borderRadius:16,overflow:'hidden',marginBottom:14}}>
      <div style={{background:SOFT,padding:'10px 14px',display:'flex',gap:7,flexWrap:'wrap',alignItems:'center'}}>
        <Badge color={haliRangi(kitu.status)}>{niMteja?haliMteja(kitu.status):haliLab(kitu.status)}</Badge>
        {kitu.priority==='urgent'&&<Badge color="#C2412D">DHARURA</Badge>}
        <Badge color={MUT}>{kitengoLab(kitu.kitengo)}</Badge>
        <span style={{marginLeft:'auto',fontSize:10.5,color:MUT,fontWeight:600}}>{tanguLini(kitu.created_at)}</span>
      </div>
      <div style={{padding:'13px 15px'}}>
        {!niMteja&&kitu.business_name&&<div style={{fontSize:11.5,color:G1,fontWeight:800,marginBottom:4}}>
          {kitu.business_name}{kitu.phone?<span style={{color:MUT,fontWeight:600}}> · {kitu.phone}</span>:null}
        </div>}
        <div style={{fontSize:15,fontWeight:800,color:INK,lineHeight:1.35}}>{kitu.subject}</div>
        <div style={{fontSize:13,color:'#3A4A42',marginTop:7,whiteSpace:'pre-wrap',lineHeight:1.65}}>{kitu.message}</div>
        {kitu.assigned_name&&<div style={{fontSize:11,color:MUT,marginTop:9,display:'flex',alignItems:'center',gap:6}}>
          <Chembe jina={kitu.assigned_name} kazi/>
          <span>anashughulikiwa na <b style={{color:INK}}>{kitu.assigned_name}</b></span>
        </div>}
      </div>
    </div>

    {/* Jibu la zamani (kabla ya mazungumzo) halipotei */}
    {kitu.reply&&<div style={{background:'#F6F8F7',borderLeft:`3px solid ${G1}`,borderRadius:'0 12px 12px 0',padding:'10px 13px',marginBottom:12}}>
      <div style={{fontSize:10,fontWeight:800,color:G1,letterSpacing:'.08em'}}>JIBU</div>
      <div style={{fontSize:12.5,color:INK,marginTop:3,whiteSpace:'pre-wrap',lineHeight:1.6}}>{kitu.reply}</div>
    </div>}

    {/* ===== MAZUNGUMZO ===== */}
    <div style={{maxHeight:320,overflowY:'auto',marginBottom:14,paddingRight:2}}>
      {msgs.map(m=>{
        const wangu=m.sender_id===user?.id;
        const kazi=['admin','marketing','supervisor','agent','accountant'].includes(m.sender_role);
        return <div key={m.id} style={{display:'flex',gap:8,marginBottom:10,
          flexDirection:wangu?'row-reverse':'row'}}>
          <Chembe jina={m.sender_name} kazi={kazi} ndani={m.ni_ndani}/>
          <div style={{maxWidth:'80%'}}>
            <div style={{display:'flex',gap:6,alignItems:'baseline',marginBottom:3,
              flexDirection:wangu?'row-reverse':'row'}}>
              <span style={{fontSize:10.5,fontWeight:800,color:m.ni_ndani?'#92400E':kazi?G1:MUT}}>
                {m.sender_name||(kazi?'DukaLangu':t('Mteja'))}
              </span>
              <span style={{fontSize:9.5,color:'#9AA5A0'}}>{tanguLini(m.created_at)}</span>
            </div>
            <div style={{background:m.ni_ndani?'#FFF8E6':wangu?SOFT:'#F4F7F5',
              border:m.ni_ndani?'1px dashed #E0B646':'none',
              borderRadius:wangu?'14px 4px 14px 14px':'4px 14px 14px 14px',padding:'9px 13px'}}>
              {m.ni_ndani&&<div style={{fontSize:9.5,fontWeight:800,color:'#92400E',letterSpacing:'.06em',marginBottom:3}}>{t('MAELEZO YA NDANI')}</div>}
              <div style={{fontSize:13,color:INK,whiteSpace:'pre-wrap',lineHeight:1.6}}>{m.body}</div>
            </div>
          </div>
        </div>;
      })}
      {!msgs.length&&<div style={{fontSize:12,color:MUT,textAlign:'center',padding:'16px 0'}}>
        {niMteja?'Bado hakuna jibu. Tutakujulisha kwa SMS.':t('Hakuna mazungumzo bado.')}
      </div>}
    </div>

    {kitu.status==='closed'
      ?<div style={{background:SOFT,borderRadius:12,padding:'11px 14px',fontSize:12.5,color:G2,fontWeight:600,textAlign:'center'}}>
         {niMteja?'Tiketi hii imekamilika. Likijirudia, tuma tiketi mpya.':t('Tiketi imefungwa.')}
       </div>
      :<div>
        {!niMteja&&<label style={{display:'flex',alignItems:'center',gap:8,fontSize:11.5,color:ndani?'#92400E':MUT,
          marginBottom:8,cursor:'pointer',fontWeight:700,background:ndani?'#FFF8E6':'transparent',
          padding:ndani?'7px 10px':'0',borderRadius:9,transition:'background .15s'}}>
          <input type="checkbox" checked={ndani} onChange={e=>setNdani(e.target.checked)}/>
          Maelezo ya ndani — mteja HAONI, wala hapati SMS
        </label>}
        {kosa&&<div style={{background:'#FBECE9',color:'#C2412D',fontSize:12,padding:'8px 11px',borderRadius:9,marginBottom:8,lineHeight:1.5}}>{kosa}</div>}
        <div style={{display:'flex',gap:8,alignItems:'flex-end'}}>
          <div style={{flex:1}}>
            <Input placeholder={niMteja?'Ongeza maelezo…':ndani?'Maelezo ya ndani…':t('Andika jibu kwa mteja…')}
              value={andika} onChange={e=>setAndika(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();tuma()}}}/>
          </div>
          <Btn style={{padding:'11px 18px',flex:'none'}} disabled={busy||!andika.trim()} onClick={tuma}>
            {busy?'…':'Tuma'}
          </Btn>
        </div>
      </div>}
  </div>;
}

export {TiketiFomu};
