import React,{useState,useEffect,useMemo} from 'react';
import {useLugha} from '../../context/LughaContext';
import { API_BASE, ombiLaMalipo } from '../../config/api';
import {useApp} from '../../context/AppContext'
import {usePaidTx,sumTx,txAmt,txMonth,CH_LABEL} from '../../hooks/usePaidTx'
import {PageHead,GBtn,MonthIn,SumCard} from '../../components/Page';
import {IC,Stat,Badge,Empty,Input,Sel,Btn,Modal} from '../../components/UI';
import * as MT from '../../utils/matumizi';
import {WasifuUkumbusho} from '../shared/WasifuPage';
import {DeniUkumbusho} from '../shared/MadeniYanguPage';

const fmtDate=d=>d?new Date(d).toLocaleDateString('sw-TZ',{day:'numeric',month:'short',year:'numeric'}):'—';
const fm=n=>`TZS ${(+n||0).toLocaleString()}`;
// Namba fupi kwa nafasi ndogo (hero sub-stats): 2,495,000 badala ya TZS 2,495,000
const fmN=n=>(+n||0).toLocaleString();
const PRICE=15000;
const CATS=['Umeme','Maji','Internet','Kodi ya Pango','Usafiri','Vifaa vya Ofisi','Mishahara','Matengenezo','Marketing','Chakula','SMS/Beem','Server/Hosting','Domain','Nyingine'];
const curMonth=()=>new Date().toISOString().slice(0,7);

// ===== F8: FINANCIAL HEALTH SCORE =====
function HealthScore({revenue,expenses}){
  const ratio=revenue>0?(revenue-expenses)/revenue*100:0;
  const score=ratio>=50?'A+':ratio>=30?'A':ratio>=15?'B':ratio>=0?'C':'D';
  const color=ratio>=30?'#0A6E47':ratio>=15?'#F2B705':'#C2412D';
  const label=ratio>=30?'Stable & Healthy':ratio>=15?'Moderate':'Needs Attention';
  return <div style={{background:`linear-gradient(135deg,${color}15,${color}05)`,borderRadius:16,padding:20,border:`2px solid ${color}30`,textAlign:'center',marginBottom:16}}>
    <div style={{fontSize:11,fontWeight:600,color,textTransform:'uppercase',letterSpacing:1}}>Financial Health</div>
    <div style={{fontSize:48,fontWeight:900,color,margin:'4px 0'}}>{score}</div>
    <div style={{fontSize:14,fontWeight:600,color}}>{label}</div>
    <div style={{fontSize:12,color:'#5C6A62',marginTop:4}}>Margin: {Math.round(ratio)}% • {ratio>=0?'Faida':'Hasara'}</div>
  </div>;
}

// ===== 1. DASHBOARD =====
export function AccountantDashboard({onNav}){
  const{t}=useLugha();
  const{businesses=[],systemExpenses=[],settings,supabase}=useApp();
  const price=parseInt(settings?.system_price||PRICE);
  const{tx:paid}=usePaidTx();           // malipo halisi yaliyoingia
  const ac=businesses.filter(b=>b.token_active&&!b.is_suspended);
  const tr=businesses.filter(b=>!b.token_active&&!b.is_suspended);
  const su=businesses.filter(b=>b.is_suspended);
  const ms=curMonth();
  const totalRev=sumTx(paid);
  const monthRev=sumTx(paid.filter(t=>txMonth(t)===ms));
  const expected=ac.length*price;
  const colRate=expected>0?Math.round(monthRev/expected*100):0;
  const allExp=(systemExpenses||[]);
  const monthExp=allExp.filter(e=>(e.date||e.created_at||'').slice(0,7)===ms).reduce((a,e)=>a+(+e.amount||0),0);
  const mm={};paid.forEach(t=>{const m=txMonth(t);if(m)mm[m]=(mm[m]||0)+txAmt(t)});
  const months=Object.entries(mm).sort().slice(-6);const maxM=Math.max(...months.map(d=>d[1]),1);
  // Mapato kwa chaneli halisi (M-Pesa, Tigo, Airtel...)
  const pm={};paid.forEach(kpz=>{const c=CH_LABEL[kpz.channel]||kpz.channel||t('Nyingine');pm[c]=(pm[c]||0)+txAmt(kpz)});
  const[alerts,setAlerts]=useState([]);
  useEffect(()=>{supabase?.from('smart_alerts').select('*').eq('is_read',false).order('created_at',{ascending:false}).limit(5).then(({data})=>setAlerts(data||[])).catch(()=>{})},[]);

  const hour=new Date().getHours();
  const greet=hour<12?'Habari za asubuhi':hour<16?'Habari za mchana':hour<19?'Habari za jioni':t('Habari za usiku');
  const profit=monthRev-monthExp;
  const QA=[{p:'payout',i:'💸',l:'Kutoa Pesa'},{p:'expenses',i:'🧾',l:t('Matumizi')},{p:'budget',i:'📋',l:'Bajeti'},{p:'reports',i:'📊',l:t('Ripoti')}];

  return <div className="page-enter">
    <h3 style={{fontSize:20,fontWeight:900,margin:'0 0 4px',color:'#0A6E47'}}>🧮 MUHASIBU — Dashboard</h3>
    <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 16px'}}>{greet} • {new Date().toLocaleDateString('sw-TZ',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
    <WasifuUkumbusho onNav={onNav}/>
    <DeniUkumbusho onNav={onNav}/>

    {/* F6: Smart Alerts */}
    {alerts.length>0&&<div style={{marginBottom:14}}>{alerts.map(a=><div key={a.id} style={{background:a.type==='danger'?'#FBECE9':a.type==='warning'?'#FFF8E6':'#EFF6FF',borderLeft:`4px solid ${a.type==='danger'?'#C2412D':a.type==='warning'?'#F2B705':'#3B82F6'}`,borderRadius:10,padding:'10px 14px',marginBottom:6,fontSize:12,color:'#17231D',display:'flex',justifyContent:'space-between',alignItems:'center'}}><span><b>{a.title}</b> — {a.message}</span><button onClick={async()=>{await supabase.from('smart_alerts').update({is_read:true}).eq('id',a.id);setAlerts(p=>p.filter(x=>x.id!==a.id))}} style={{background:'none',border:'none',color:'#9AA5A0',cursor:'pointer',fontSize:10}}>✕</button></div>)}</div>}
    {/* P&L Hero — mapato ya mwezi mbele, mengine chini */}
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:22,padding:'24px 22px',marginBottom:14,color:'#fff',boxShadow:'0 14px 34px rgba(10,110,71,.28)',position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',right:-30,top:-30,width:150,height:150,borderRadius:'50%',background:'rgba(242,183,5,.12)'}}/>
      <div style={{position:'relative'}}>
        <div style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:1}}>{t('MAPATO YA MWEZI HUU')}</div>
        <div style={{fontSize:38,fontWeight:900,letterSpacing:'-1.5px',lineHeight:1.1,margin:'2px 0 6px'}}>{fm(monthRev)}</div>
        <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(255,255,255,.16)',padding:'5px 12px',borderRadius:20,fontSize:12,fontWeight:700}}>
          {profit>=0?'📈':'📉'} Faida: {fm(profit)}
        </div>
        <div style={{display:'flex',gap:10,marginTop:18,paddingTop:16,borderTop:'1px solid rgba(255,255,255,.18)'}}>
          <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>{t('JUMLA')}</div><div style={{fontSize:15.5,fontWeight:800,whiteSpace:'nowrap'}}>{fmN(totalRev)}</div></div>
          <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>MATUMIZI</div><div style={{fontSize:15.5,fontWeight:800,color:'#FCA5A5',whiteSpace:'nowrap'}}>{fmN(monthExp)}</div></div>
          <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>COLLECTION</div><div style={{fontSize:15.5,fontWeight:800,color:colRate>=80?'#86EFAC':'#FDE68A'}}>{colRate}%</div></div>
        </div>
      </div>
    </div>
    {/* Vitendo vya haraka */}
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:16}}>
      {QA.map(a=><button key={a.p} className="qbtn ripple" onClick={()=>onNav?.(a.p)} style={{background:'#fff',border:'1px solid #D6E2DB',borderRadius:16,padding:'13px 4px',textAlign:'center',cursor:'pointer'}}>
        <div style={{fontSize:21}}>{a.i}</div>
        <div style={{fontSize:10.5,fontWeight:700,color:'#17231D',marginTop:3}}>{a.l}</div>
      </button>)}
    </div>
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(102px,100%),1fr))',gap:10,marginBottom:16}}>
      {[{l:t('Wateja'),v:businesses.length,c:'#0A6E47'},{l:'Active',v:ac.length,c:'#0A6E47'},{l:'Trial',v:tr.length,c:'#F2B705'},{l:'Suspended',v:su.length,c:'#C2412D'},{l:'Collection',v:colRate+'%',c:colRate>=80?'#0A6E47':'#F2B705'},{l:t('Malipo'),v:paid.length,c:'#8B5CF6'},{l:'Tarajiwa',v:fmN(expected),c:'#3B82F6'},{l:t('Mwezi Huu'),v:fmN(monthRev),c:'#0A6E47'}].map((s,i)=>
      <SumCard key={i} label={s.l} value={s.v} color={s.c}/>)}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(280px,100%),1fr))',gap:14}}>
      <HealthScore revenue={monthRev} expenses={monthExp}/>
      {months.length>0&&<div className="card"><h3 style={{fontSize:14,fontWeight:700,margin:'0 0 8px'}}>📊 Mapato/Mwezi</h3>{months.map(([m,a])=><div key={m} style={{padding:'3px 0',display:'flex',alignItems:'center',gap:6}}><span style={{width:50,fontSize:10,fontWeight:600,color:'#5C6A62'}}>{m}</span><div style={{flex:1,background:'#F6F8F7',borderRadius:6,height:18,overflow:'hidden'}}><div style={{width:(a/maxM*100)+'%',height:'100%',background:'linear-gradient(90deg,#06502F,#19C277)',borderRadius:6}}/></div><span style={{fontWeight:700,fontSize:10,color:'#0A6E47',minWidth:80,textAlign:'right'}}>{fm(a)}</span></div>)}</div>}
      <div className="card"><h3 style={{fontSize:14,fontWeight:700,margin:'0 0 8px'}}>📋 Chaneli</h3>{Object.entries(pm).filter(([,a])=>a>0).sort((a,b)=>b[1]-a[1]).map(([n,a])=><div key={n} style={{padding:'5px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',fontSize:12}}><span style={{fontWeight:600}}>{n}</span><span style={{fontWeight:800,color:'#0A6E47'}}>{fm(a)}</span></div>)}{!Object.keys(pm).length&&<Empty icon="📋" text={t('Hakuna')}/>}</div>
    </div>
  </div>;
}

// ===== F1-F3: BUDGET PAGE =====
export function AccBudgetPage(){
  const{t}=useLugha();
  const{supabase}=useApp();
  const[budgets,setBudgets]=useState([]);const[expenses,setExpenses]=useState([]);
  const[show,setShow]=useState(false);const[month,setMonth]=useState(curMonth());
  const[f,setF]=useState({category:CATS[0],amount:'',description:''});
  // Bajeti ni mpango, si rekodi ya pesa iliyotoka — inaweza
  // kurekebishwa na kufutwa bila kuathiri kumbukumbu ya malipo.
  const[hariri,setHariri]=useState(null);
  const funguaKuhariri=(b)=>{
    setHariri(b);
    setF({category:b.category||CATS[0],amount:String(b.planned_amount||''),
      description:b.description||''});
    setMonth((b.month||month).slice(0,7));
    setShow(true);
  };
  const futaBajeti=async(b)=>{
    if(!window.confirm(`Futa bajeti ya ${b.category} (${fm(b.planned_amount)})? Matumizi yaliyokwisha andikwa hayataguswa.`))return;
    const{error}=await supabase.from('budgets').delete().eq('id',b.id);
    if(error){alert(error.message);return}
    setBudgets(p=>p.filter(x=>x.id!==b.id));
  };
  const s=(k,v)=>setF(p=>({...p,[k]:v}));

  useEffect(()=>{
    supabase?.from('budgets').select('*').order('created_at',{ascending:false}).then(({data})=>setBudgets(data||[]));
    supabase?.from('system_expenses').select('*').order('created_at',{ascending:false}).then(({data})=>setExpenses(data||[]));
  },[]);

  const monthBudgets=budgets.filter(b=>b.month===month);
  const totalBudget=monthBudgets.reduce((a,b)=>a+(+b.planned_amount||0),0);
  const monthExp=expenses.filter(e=>(e.date||e.created_at||'').slice(0,7)===month);
  const totalSpent=monthExp.reduce((a,e)=>a+(+e.amount||0),0);
  const remaining=totalBudget-totalSpent;
  const pct=totalBudget>0?Math.round(totalSpent/totalBudget*100):0;

  // Per-category tracking
  const catData=CATS.map(c=>{
    const budget=monthBudgets.filter(b=>b.category===c).reduce((a,b)=>a+(+b.planned_amount||0),0);
    const spent=monthExp.filter(e=>e.category===c).reduce((a,e)=>a+(+e.amount||0),0);
    return{cat:c,budget,spent,remaining:budget-spent,pct:budget>0?Math.round(spent/budget*100):0};
  }).filter(c=>c.budget>0||c.spent>0);

  const handleAdd=async()=>{
    if(!f.amount||+f.amount<=0)return alert(t('Weka kiasi!'));
    if(hariri){
      const{data,error}=await supabase.from('budgets').update({
        month,category:f.category,planned_amount:+f.amount,description:f.description,
      }).eq('id',hariri.id).select().single();
      if(error){alert(error.message);return}
      setBudgets(p=>p.map(x=>x.id===hariri.id?data:x));
      setShow(false);setHariri(null);setF({category:CATS[0],amount:'',description:''});
      return;
    }
    const{data,error}=await supabase.from('budgets').insert({month,category:f.category,planned_amount:+f.amount,description:f.description,created_by:'accountant'}).select().single();
    if(error){alert(error.message);return}
    setBudgets(p=>[data,...p]);setShow(false);setF({category:CATS[0],amount:'',description:''});
    // F3: Budget alert if over 80%
    const newTotal=totalBudget+(+f.amount);
    if(newTotal>0&&totalSpent/newTotal>=0.8){
      await supabase.from('smart_alerts').insert({type:'warning',title:'⚠️ Bajeti Inakaribia!',message:`Bajeti ya ${month} imefikia ${Math.round(totalSpent/newTotal*100)}%`,target:'accountant'});
    }
    // F7: Audit log
    await supabase.from('audit_logs').insert({user_email:'accountant',user_role:'accountant',action:'budget_create',details:`${f.category}: ${fm(+f.amount)} - ${month}`}).catch(()=>{});
  };

  const bColor=pct>=100?'#C2412D':pct>=80?'#F2B705':'#0A6E47';
  const bLabel=pct>=100?'Bajeti imezidi':pct>=80?'Inakaribia kikomo':'Iko salama';

  return <div className="page-enter">
    <PageHead icon="📋" title="Bajeti ya Mwezi" sub={t('Panga na fuatilia matumizi kwa kategoria')}>
      <MonthIn value={month} onChange={e=>setMonth(e.target.value)}/>
      <GBtn onClick={()=>setShow(true)}>+ Ongeza Bajeti</GBtn>
    </PageHead>
    {/* Muhtasari */}
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:22,padding:'22px',marginBottom:14,color:'#fff',boxShadow:'0 14px 34px rgba(10,110,71,.28)'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:10,flexWrap:'wrap'}}>
        <div>
          <div style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:1}}>BAJETI YA {month}</div>
          <div style={{fontSize:34,fontWeight:900,letterSpacing:'-1px',margin:'2px 0'}}>{fm(totalBudget)}</div>
        </div>
        <span style={{background:'rgba(255,255,255,.18)',padding:'6px 13px',borderRadius:20,fontSize:12,fontWeight:800,whiteSpace:'nowrap'}}>{pct}% • {bLabel}</span>
      </div>
      <div style={{background:'rgba(255,255,255,.2)',borderRadius:8,height:10,overflow:'hidden',margin:'14px 0 12px'}}>
        <div style={{width:Math.min(pct,100)+'%',height:'100%',background:pct>=100?'#FCA5A5':pct>=80?'#FDE68A':'#86EFAC',borderRadius:8,transition:'width .8s'}}/>
      </div>
      <div style={{display:'flex',gap:10}}>
        <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>IMETUMIKA</div><div style={{fontSize:16,fontWeight:800,color:'#FCA5A5',whiteSpace:'nowrap'}}>{fmN(totalSpent)}</div></div>
        <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>IMEBAKI</div><div style={{fontSize:16,fontWeight:800,color:remaining>=0?'#86EFAC':'#FCA5A5',whiteSpace:'nowrap'}}>{fmN(remaining)}</div></div>
      </div>
    </div>
    {/* Kwa Kategoria */}
    <div className="card" style={{marginBottom:14}}>
      <h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>📊 Bajeti kwa Kategoria</h3>
      {catData.length?catData.map(c=><div key={c.cat} style={{padding:'8px 0',borderBottom:'1px solid #F6F8F7'}}>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
          <b>{c.cat}</b>
          <span style={{display:'flex',gap:10,alignItems:'center'}}>
            <span style={{color:c.pct>=100?'#C2412D':c.pct>=80?'#F2B705':'#0A6E47',fontWeight:700}}>{fm(c.spent)} / {fm(c.budget)} ({c.pct}%)</span>
            {(()=>{const b=monthBudgets.find(x=>x.category===c.cat);return b?<>
              <button onClick={()=>funguaKuhariri(b)} style={{background:'none',border:'none',color:'#0A6E47',fontSize:11,cursor:'pointer',padding:0}}>Badilisha</button>
              <button onClick={()=>futaBajeti(b)} style={{background:'none',border:'none',color:'#C2412D',fontSize:11,cursor:'pointer',padding:0}}>{t('Futa')}</button>
            </>:null})()}
          </span>
        </div>
        <div style={{background:'#F6F8F7',borderRadius:6,height:8,overflow:'hidden'}}><div style={{width:Math.min(c.pct,100)+'%',height:'100%',background:c.pct>=100?'#C2412D':c.pct>=80?'#F2B705':'#0A6E47',borderRadius:6}}/></div>
      </div>):<Empty icon="📋" text="Ongeza bajeti kuanza"/>}
    </div>
    {show&&<Modal open onClose={()=>{setShow(false);setHariri(null)}} title={hariri?'Badilisha Bajeti':'+ Ongeza Bajeti'}>
      <Sel label="Kategoria" value={f.category} onChange={e=>s('category',e.target.value)} options={CATS.map(c=>({value:c,label:c}))}/>
      <Input label={t('Kiasi (TZS)')} type="number" placeholder="500000" value={f.amount} onChange={e=>s('amount',e.target.value)}/>
      <Input label="Maelezo" placeholder={t('Mf: Bajeti ya umeme Mei')} value={f.description} onChange={e=>s('description',e.target.value)}/>
      <Btn onClick={handleAdd} style={{marginTop:8,width:'100%'}}>💾 Hifadhi Bajeti</Btn>
    </Modal>}
  </div>;
}

// ===== F4: PAYROLL PAGE =====
export function AccPayrollPage(){
  const{t}=useLugha();
  const{supabase}=useApp();
  const[payroll,setPayroll]=useState([]);const[show,setShow]=useState(false);const[month,setMonth]=useState(curMonth());
  const[f,setF]=useState({name:'',role:'Developer',department:'Tech',salary:'',bonus:'0',allowance:'0',deductions:'0',method:'Bank Transfer',notes:''});
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const depts=['Tech','Marketing','Support','Finance','Admin','Operations'];
  const roles=['Developer','Designer','Marketer','Support Supervisor','Manager','Accountant','Admin','Other'];

  useEffect(()=>{supabase?.from('payroll').select('*').order('created_at',{ascending:false}).then(({data})=>setPayroll(data||[]))},[]);
  const monthPay=payroll.filter(p=>p.month===month);
  const totalSalary=monthPay.reduce((a,p)=>a+(+p.net_pay||0),0);
  const totalPaid=monthPay.filter(p=>p.status==='paid').reduce((a,p)=>a+(+p.net_pay||0),0);

  const handleAdd=async()=>{
    if(!f.name||!f.salary)return alert(t('Jaza jina na mshahara!'));
    const net=(+f.salary)+(+f.bonus||0)+(+f.allowance||0)-(+f.deductions||0);
    const{data,error}=await supabase.from('payroll').insert({employee_name:f.name,role:f.role,department:f.department,salary:+f.salary,bonus:+f.bonus||0,allowance:+f.allowance||0,deductions:+f.deductions||0,net_pay:net,month,payment_method:f.method,notes:f.notes,status:'pending'}).select().single();
    if(error){alert(error.message);return}
    setPayroll(p=>[data,...p]);setShow(false);setF({name:'',role:'Developer',department:'Tech',salary:'',bonus:'0',allowance:'0',deductions:'0',method:'Bank Transfer',notes:''});
    await supabase.from('audit_logs').insert({user_role:'accountant',action:'payroll_create',details:`${f.name}: ${fm(net)} - ${month}`}).catch(()=>{});
  };

  const markPaid=async(id)=>{
    await supabase.from('payroll').update({status:'paid',paid_at:new Date().toISOString()}).eq('id',id);
    setPayroll(p=>p.map(x=>x.id===id?{...x,status:'paid',paid_at:new Date().toISOString()}:x));
  };

  const payPct=totalSalary>0?Math.round(totalPaid/totalSalary*100):0;

  return <div className="page-enter">
    <PageHead icon="👥" title="Payroll" sub={t('Mishahara ya wafanyakazi kwa mwezi')}>
      <MonthIn value={month} onChange={e=>setMonth(e.target.value)}/>
      <GBtn onClick={()=>setShow(true)}>+ Ongeza Mshahara</GBtn>
    </PageHead>
    {/* Muhtasari */}
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:22,padding:'22px',marginBottom:14,color:'#fff',boxShadow:'0 14px 34px rgba(10,110,71,.28)'}}>
      <div style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:1}}>MISHAHARA YA {month}</div>
      <div style={{fontSize:34,fontWeight:900,letterSpacing:'-1px',margin:'2px 0'}}>{fm(totalSalary)}</div>
      <div style={{background:'rgba(255,255,255,.2)',borderRadius:8,height:10,overflow:'hidden',margin:'12px 0 12px'}}>
        <div style={{width:payPct+'%',height:'100%',background:'#86EFAC',borderRadius:8,transition:'width .8s'}}/>
      </div>
      <div style={{display:'flex',gap:10}}>
        <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>IMELIPWA</div><div style={{fontSize:15.5,fontWeight:800,color:'#86EFAC',whiteSpace:'nowrap'}}>{fmN(totalPaid)}</div></div>
        <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>HAIJALIPWA</div><div style={{fontSize:15.5,fontWeight:800,color:'#FDE68A',whiteSpace:'nowrap'}}>{fmN(totalSalary-totalPaid)}</div></div>
        <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>{t('WAFANYAKAZI')}</div><div style={{fontSize:15.5,fontWeight:800}}>{monthPay.length}</div></div>
      </div>
    </div>
    <div className="card">
      <h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>📋 Orodha ya Mishahara</h3>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
      {monthPay.map(p=><div key={p.id} style={{padding:'12px',borderRadius:12,background:'#F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
        <div style={{minWidth:0}}>
          <div style={{fontWeight:800,fontSize:13.5,color:'#17231D'}}>{p.employee_name}</div>
          <div style={{fontSize:11,color:'#5C6A62',marginTop:2}}>{p.role} • {p.department} • {p.payment_method}</div>
          <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>Mshahara: {fm(p.salary)} {+p.bonus>0?`+ Bonus: ${fm(p.bonus)}`:''} {+p.allowance>0?`+ Allow: ${fm(p.allowance)}`:''} {+p.deductions>0?`- Ded: ${fm(p.deductions)}`:''}</div>
        </div>
        <div style={{textAlign:'right'}}>
          <div style={{fontWeight:900,fontSize:17,color:'#0A6E47',letterSpacing:'-.5px'}}>{fm(p.net_pay)}</div>
          {p.status==='paid'
            ?<span style={{fontSize:9.5,fontWeight:800,padding:'4px 10px',borderRadius:20,background:'#E6F2EC',color:'#0A6E47'}}>✅ IMELIPWA</span>
            :<button onClick={()=>markPaid(p.id)} className="ripple" style={{padding:'6px 14px',borderRadius:10,border:'none',background:'linear-gradient(135deg,#0A6E47,#06502F)',color:'#fff',fontWeight:800,fontSize:11.5,cursor:'pointer',marginTop:3}}>{t('Lipa')}</button>}
        </div>
      </div>)}
      {!monthPay.length&&<Empty icon="👥" text="Hakuna mishahara kwa mwezi huu"/>}
      </div>
    </div>
    {show&&<Modal open onClose={()=>setShow(false)} title="+ Ongeza Mshahara" wide>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
        <Input label={t('Jina la Mfanyakazi')} placeholder={t('Jina kamili')} value={f.name} onChange={e=>s('name',e.target.value)}/>
        <Sel label="Cheo" value={f.role} onChange={e=>s('role',e.target.value)} options={roles.map(r=>({value:r,label:r}))}/>
        <Sel label="Idara" value={f.department} onChange={e=>s('department',e.target.value)} options={depts.map(d=>({value:d,label:d}))}/>
        <Input label={t('Mshahara (TZS)')} type="number" placeholder="1000000" value={f.salary} onChange={e=>s('salary',e.target.value)}/>
        <Input label="Bonus" type="number" placeholder="0" value={f.bonus} onChange={e=>s('bonus',e.target.value)}/>
        <Input label="Allowance" type="number" placeholder="0" value={f.allowance} onChange={e=>s('allowance',e.target.value)}/>
        <Input label="Deductions" type="number" placeholder="0" value={f.deductions} onChange={e=>s('deductions',e.target.value)}/>
        <Sel label={t('Njia ya Malipo')} value={f.method} onChange={e=>s('method',e.target.value)} options={['Bank Transfer','Mobile Money','Cash','Cheque'].map(m=>({value:m,label:m}))}/>
      </div>
      <div style={{background:'#E6F2EC',borderRadius:10,padding:12,marginTop:8,textAlign:'center'}}><span style={{color:'#5C6A62',fontSize:12}}>Net Pay: </span><b style={{fontSize:20,color:'#0A6E47'}}>{fm((+f.salary||0)+(+f.bonus||0)+(+f.allowance||0)-(+f.deductions||0))}</b></div>
      <Btn onClick={handleAdd} style={{marginTop:10,width:'100%'}}>💾 Hifadhi</Btn>
    </Modal>}
  </div>;
}

// ===== F9-F12: MARKETING DEBTS =====
export { default as AccDebtsPage } from '../shared/MadeniPage';

// ===== F7: AUDIT LOGS =====
export function AccAuditPage(){
  const{t}=useLugha();
  const{supabase}=useApp();const[logs,setLogs]=useState([]);
  useEffect(()=>{supabase?.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(100).then(({data})=>setLogs(data||[]))},[]);
  const icons={budget_create:'📋',payroll_create:'👥',debt_create:'💳',debt_payment:'💰',expense_create:'🧾',flag_payment:'⚠️'};
  return <div className="page-enter">
    <PageHead icon="📝" title="Audit Logs" sub={`Shughuli ${logs.length} za hivi karibuni`}/>
    <div className="card"><div style={{maxHeight:520,overflowY:'auto',display:'flex',flexDirection:'column',gap:8}}>
      {logs.map(l=><div key={l.id} style={{padding:'10px 12px',borderRadius:10,background:'#F6F8F7',display:'flex',gap:10,alignItems:'center'}}>
        <div style={{width:38,height:38,borderRadius:12,background:'#E6F2EC',display:'flex',alignItems:'center',justifyContent:'center',fontSize:17,flexShrink:0}}>{icons[l.action]||'📝'}</div>
        <div style={{flex:1,minWidth:0}}><div style={{fontWeight:800,fontSize:12.5,color:'#17231D'}}>{l.action?.replace(/_/g,' ').toUpperCase()}</div><div style={{fontSize:11,color:'#5C6A62',marginTop:2}}>{l.details}</div></div>
        <div style={{fontSize:10,color:'#9AA5A0',whiteSpace:'nowrap'}}>{fmtDate(l.created_at)}</div>
      </div>)}
      {!logs.length&&<Empty icon="📝" text={t('Hakuna shughuli')}/>}
    </div></div>
  </div>;
}

// ===== EXISTING PAGES (keep) =====

// ===== MALIPO PAGE =====
export function AccPaymentsPage(){
  const{t}=useLugha();
  const{paymentRequests=[],tokens=[],supabase,approvePayment,rejectPayment}=useApp();
  const[tab,setTab]=useState('all');const[period,setPeriod]=useState('all');const[flagging,setFlagging]=useState(null);const[flagReason,setFlagReason]=useState('');
  const[approving,setApproving]=useState(null);const[approveDays,setApproveDays]=useState(30);
  const[rejecting,setRejecting]=useState(null);const[rejectReason,setRejectReason]=useState('');
  const[busy,setBusy]=useState(false);
  const doApprove=async()=>{setBusy(true);const r=await approvePayment(approving,approveDays);setBusy(false);if(r){alert(`✅ Malipo yamethibitishwa! Mfumo umefunguliwa siku ${approveDays}.`);setApproving(null);}else{alert(t('Tatizo limetokea'));}};
  const doReject=async()=>{setBusy(true);await rejectPayment(rejecting,rejectReason);setBusy(false);alert(t('Ombi limekataliwa.'));setRejecting(null);setRejectReason('');};
  const today=new Date().toISOString().split('T')[0];const weekAgo=new Date(Date.now()-7*86400000).toISOString();const ms=today.slice(0,7);
  let filtered=tab==='approved'?paymentRequests.filter(p=>p.status==='approved'):tab==='pending'?paymentRequests.filter(p=>p.status==='pending'):tab==='rejected'?paymentRequests.filter(p=>p.status==='rejected'):tab==='flagged'?paymentRequests.filter(p=>p.flagged):paymentRequests;
  if(period==='today')filtered=filtered.filter(p=>p.created_at?.startsWith(today));
  if(period==='week')filtered=filtered.filter(p=>p.created_at>=weekAgo);
  if(period==='month')filtered=filtered.filter(p=>p.created_at?.startsWith(ms));
  const total=filtered.filter(p=>p.status==='approved').reduce((a,p)=>a+(+p.amount||0),0);
  const handleFlag=async(pid)=>{try{await supabase.from('payment_requests').update({flagged:true,flag_reason:flagReason}).eq('id',pid);await supabase.from('smart_alerts').insert({type:'danger',title:'⚠️ Malipo Yanashukiwa!',message:flagReason});await supabase.from('audit_logs').insert({user_role:'accountant',action:'flag_payment',details:flagReason});setFlagging(null);setFlagReason('');alert('Imetumwa kwa Admin!')}catch(e){alert(e.message)}};
  return <div className="page-enter">
    <PageHead icon="💰" title={t('Malipo')} sub={t('Malipo ya wateja wa DukaLangu')}/>
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(102px,100%),1fr))',gap:10,marginBottom:12}}>
      <SumCard label="Kubaliwa" value={paymentRequests.filter(p=>p.status==='approved').length} color="#0A6E47"/>
      <SumCard label="Yanasubiri" value={paymentRequests.filter(p=>p.status==='pending').length} color="#F2B705"/>
      <SumCard label="Kataliwa" value={paymentRequests.filter(p=>p.status==='rejected').length} color="#C2412D"/>
      <SumCard label={t('Kiasi')} value={fm(total)} color="#0A6E47"/>
    </div>
    <div style={{display:'flex',gap:4,marginBottom:8,flexWrap:'wrap'}}>{[{id:'all',l:`Yote (${paymentRequests.length})`},{id:'approved',l:'✅ Kubaliwa'},{id:'pending',l:'⏳ Subiri'},{id:'rejected',l:'❌ Kataliwa'},{id:'flagged',l:'⚠️ Shukiwa'}].map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{padding:'6px 12px',borderRadius:8,border:tab===t.id?'2px solid #0A6E47':'1px solid #D6E2DB',background:tab===t.id?'#E6F2EC':'#fff',fontWeight:tab===t.id?700:500,fontSize:11,cursor:'pointer',color:tab===t.id?'#0A6E47':'#5C6A62'}}>{t.l}</button>)}</div>
    <div style={{display:'flex',gap:4,marginBottom:14,flexWrap:'wrap'}}>{[{id:'all',l:'Yote'},{id:'today',l:t('Leo')},{id:'week',l:t('Wiki')},{id:'month',l:t('Mwezi')}].map(t=><button key={t.id} onClick={()=>setPeriod(t.id)} style={{padding:'4px 10px',borderRadius:6,border:period===t.id?'2px solid #3B82F6':'1px solid #D6E2DB',background:period===t.id?'#EFF6FF':'#fff',fontWeight:period===t.id?700:500,fontSize:10,cursor:'pointer',color:period===t.id?'#3B82F6':'#9AA5A0'}}>{t.l}</button>)}</div>
    <div className="card"><div style={{maxHeight:500,overflowY:'auto'}}>{filtered.length?filtered.map(p=>{const tk=tokens.find(t=>t.code===p.token_code);return<div key={p.id} style={{padding:'10px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:6}}>
      <div style={{flex:1,minWidth:180}}><div style={{display:'flex',alignItems:'center',gap:6}}><b style={{fontSize:13}}>{p.business_name||t('Biashara')}</b><Badge color={p.status==='approved'?'#0A6E47':p.status==='pending'?'#F2B705':'#C2412D'}>{p.status}</Badge>{p.flagged&&<Badge color="#C2412D">⚠️</Badge>}</div><div style={{fontSize:11,color:'#9AA5A0',marginTop:2}}>{fmtDate(p.created_at)} • {p.payment_method||'HALOPESA'} • <span style={{fontFamily:'monospace'}}>{p.transaction_id||'—'}</span>{tk?.assigned_name?` • 📋 ${tk.assigned_name}`:''}</div></div>
      <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}><span style={{fontWeight:800,fontSize:15,color:p.status==='approved'?'#0A6E47':'#9AA5A0'}}>{fm(p.amount)}</span>
      {p.status==='pending'&&<><button onClick={()=>{setApproving(p.id);setApproveDays(30);}} style={{padding:'5px 12px',borderRadius:6,border:'none',background:'#0A6E47',color:'#fff',fontSize:11,fontWeight:700,cursor:'pointer'}}>✅ Thibitisha</button><button onClick={()=>{setRejecting(p.id);setRejectReason('');}} style={{padding:'5px 12px',borderRadius:6,border:'1px solid #C2412D',background:'#fff',color:'#C2412D',fontSize:11,fontWeight:700,cursor:'pointer'}}>❌ Kataa</button></>}
      {!p.flagged&&p.status!=='pending'&&<button onClick={()=>setFlagging(p.id)} style={{padding:'2px 6px',borderRadius:4,border:'1px solid #FCA5A5',background:'#fff',fontSize:9,cursor:'pointer',color:'#C2412D'}}>⚠️</button>}</div>
    </div>}):<Empty icon="💰" text="Hakuna malipo"/>}</div></div>

    {/* Approve modal */}
    {approving&&<Modal open onClose={()=>setApproving(null)} title="✅ Thibitisha Malipo">
      <div style={{fontSize:13,color:'#5C6A62',marginBottom:12}}>Chagua idadi ya siku za kumfungulia mteja mfumo:</div>
      <Sel label={t('Siku')} value={approveDays} onChange={e=>setApproveDays(+e.target.value)} options={[{value:30,label:t('Siku 30 (Mwezi 1)')},{value:60,label:t('Siku 60 (Miezi 2)')},{value:90,label:t('Siku 90 (Miezi 3)')},{value:180,label:t('Siku 180 (Miezi 6)')},{value:365,label:t('Siku 365 (Mwaka 1)')}]}/>
      <Btn onClick={doApprove} disabled={busy} style={{marginTop:8,width:'100%',justifyContent:'center'}}>{busy?'Inathibitisha...':'✅ Thibitisha & Fungua Mfumo'}</Btn>
    </Modal>}

    {/* Reject modal */}
    {rejecting&&<Modal open onClose={()=>setRejecting(null)} title="❌ Kataa Ombi">
      <Input label={t('Sababu ya kukataa')} placeholder={t('Mf: Kiasi hakilingani...')} value={rejectReason} onChange={e=>setRejectReason(e.target.value)}/>
      <Btn onClick={doReject} disabled={busy} style={{marginTop:8,width:'100%',justifyContent:'center',background:'#C2412D'}}>{busy?'Inakataa...':'❌ Kataa Ombi'}</Btn>
    </Modal>}
    {flagging&&<Modal open onClose={()=>setFlagging(null)} title="⚠️ Flag Malipo"><Input label="Sababu" placeholder="Mf: Transaction ID fake..." value={flagReason} onChange={e=>setFlagReason(e.target.value)}/><Btn onClick={()=>handleFlag(flagging)} style={{marginTop:8,background:'#C2412D',width:'100%'}}>⚠️ Tuma kwa Admin</Btn></Modal>}
  </div>;
}

// ===== MATUMIZI PAGE =====
export function AccExpensesPage(){
  const{t}=useLugha();
  const{systemExpenses=[],supabase,user}=useApp();
  const[show,setShow]=useState(false);const[expList,setExpList]=useState([]);
  const[busy,setBusy]=useState('');const[msg,setMsg]=useState('');
  const[bajeti,setBajeti]=useState([]);
  const[mwezi,setMwezi]=useState(curMonth());
  const[kikomo,setKikomo]=useState(MT.KIKOMO_CHAGUO_MSINGI);
  const TUPU={category:'',amount:'',description:'',date:new Date().toISOString().split('T')[0],
    njia:'taslimu',mpokeaji:'',namba:'',bank_code:''};
  const[f,setF]=useState(TUPU);
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const hz=MT.hesabuZaMatumizi(expList);

  // Bajeti ya mwezi — ndiyo inayotoa kategoria. Matumizi
  // yasiyohusishwa na mpango ni yale yanayovuja bila kuonekana.
  useEffect(()=>{(async()=>{
    if(!supabase)return;
    const[{data},{data:st}]=await Promise.all([
      supabase.from('budgets').select('*'),
      supabase.from('system_settings').select('value').eq('key','kikomo_cha_idhini').maybeSingle(),
    ]);
    setBajeti(data||[]);
    if(st?.value)setKikomo(parseFloat(st.value)||MT.KIKOMO_CHAGUO_MSINGI);
  })()},[supabase]);

  // Idhini hutolewa na Msimamizi au Afisa Masoko, kupitia seva.
  // Kuhariri matumizi yasiyolipwa. Kiasi kikibadilika, idhini
  // zinafutwa na database yenyewe — idhini ilikuwa ya kiasi kile.
  const[hariri,setHariri]=useState(null);
  const funguaKuhariri=(e)=>{
    setHariri(e);
    setF({category:e.category||'',amount:String(e.amount||''),description:e.description||'',
      date:(e.date||e.created_at||'').slice(0,10),njia:MT.njiaYa(e),
      mpokeaji:e.mpokeaji||'',namba:e.namba||'',bank_code:e.bank_code||''});
    setShow(true);
  };

  const futa=async(e)=>{
    if(!window.confirm(`Futa matumizi ya ${fm(e.amount)} (${e.category})?`))return;
    const{error}=await supabase.from('system_expenses').delete().eq('id',e.id);
    if(error){setMsg('⚠️ '+error.message);return}
    setExpList(p=>p.filter(x=>x.id!==e.id));
    setMsg('✅ Yamefutwa.');
  };

  const idhinisha=async(e)=>{
    setBusy(e.id);setMsg('');
    const d=await ombiLaMalipo(supabase,'matumizi_idhinisha',{expense_id:e.id});
    setBusy('');
    setMsg((d?.success?'✅ ':'⚠️ ')+(d?.message||d?.error||''));
    const{data}=await supabase.from('system_expenses').select('*').eq('id',e.id).maybeSingle();
    if(data)setExpList(p=>p.map(x=>x.id===e.id?data:x));
  };

  const kategoriaZilizopangwa=MT.kategoriaZaBajeti(bajeti,mwezi);
  const muhtasari=MT.muhtasariWaBajeti(bajeti,expList,mwezi);
  const salioLaSasa=f.category?MT.salioLaKategoria(bajeti,expList,mwezi,f.category):null;
  const itazidi=f.category&&+f.amount>0
    &&MT.yatazidiBajeti(bajeti,expList,mwezi,f.category,+f.amount);

  // SMS kwa viongozi pesa inapotoka. Ya taslimu inatumwa hapa,
  // kwa sababu pesa imeshatoka mkononi. Ya simu na benki
  // inatumwa na seva baada ya malipo kufanikiwa — vinginevyo
  // viongozi wangepata SMS mbili kwa tukio moja.
  const arifuViongozi=async(aina,kiasi)=>{
    try{
      const{data}=await supabase.from('users').select('phone,role,is_active');
      const namba=[...new Set((data||[])
        .filter(u=>u.is_active!==false&&u.phone
          &&['admin','accountant','marketing'].includes(String(u.role||'').trim().toLowerCase()))
        .map(u=>String(u.phone).trim()))];
      const baada=[...expList,{date:f.date,category:aina,amount:+kiasi,hali:'imelipwa'}];
      const ujumbe=MT.smsMatumiziKwaViongozi({aina,kiasi,
        pangwa:MT.kilichopangwa(bajeti,mwezi,aina),
        tumika:MT.kilichotumika(baada,mwezi,aina)});
      await Promise.all(namba.map(p=>fetch(API_BASE+'/api/send-sms',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({phone:p,message:ujumbe}),
      }).catch(()=>{})));
    }catch(_){/* SMS ikishindikana, rekodi inabaki */}
  };

  // Kulipa matumizi kunapitia seva: ndipo pesa inatoka na
  // kumbukumbu inafungamanishwa na malipo yenyewe.
  const lipa=async(e)=>{
    if(!window.confirm(`Tuma ${fm(e.amount)} kwa ${e.mpokeaji||MT.lengoLaMalipo(e)}?`))return;
    setBusy(e.id);setMsg('');
    const d=await ombiLaMalipo(supabase,'matumizi_lipa',{expense_id:e.id});
    setBusy('');
    setMsg((d?.success?'✅ ':'⚠️ ')+(d?.message||d?.error||''));
    const{data}=await supabase.from('system_expenses').select('*').eq('id',e.id).maybeSingle();
    if(data)setExpList(p=>p.map(x=>x.id===e.id?data:x));
  };
  useEffect(()=>{setExpList(systemExpenses||[])},[systemExpenses]);
  const ms=curMonth();const monthExp=expList.filter(e=>(e.date||e.created_at||'').slice(0,7)===ms);
  const totalMonth=monthExp.reduce((a,e)=>a+(+e.amount||0),0);const totalAll=expList.reduce((a,e)=>a+(+e.amount||0),0);
  const byCat={};expList.forEach(e=>{byCat[e.category||t('Nyingine')]=(byCat[e.category||t('Nyingine')]||0)+(+e.amount||0)});
  const handleAdd=async()=>{
    if(!f.category)return alert(t('Chagua kategoria kutoka kwenye bajeti.'));
    if(!f.amount||+f.amount<=0)return alert(t('Weka kiasi!'));
    if(itazidi&&!window.confirm(
      `Matumizi haya yatazidi bajeti ya ${f.category}. Kilichobaki ni ${fm(salioLaSasa)}. Endelea?`
    ))return;
    if(f.njia!=='taslimu'){
      const kosa=MT.sababuYaKutolipika({...f,amount:+f.amount});
      if(kosa)return alert(kosa);
    }

    // Kuhariri yaliyopo
    if(hariri){
      const kiasiKimebadilika=+hariri.amount!==+f.amount;
      if(kiasiKimebadilika&&hariri.admin_ameidhinisha|| (kiasiKimebadilika&&hariri.masoko_ameidhinisha)){
        if(!window.confirm('Kubadilisha kiasi kutafuta idhini zilizotolewa. Waidhinishaji watahitajika tena. Endelea?'))return;
      }
      const{data,error}=await supabase.from('system_expenses').update({
        category:f.category,amount:+f.amount,description:f.description,date:f.date,
        njia:f.njia,mpokeaji:f.mpokeaji.trim()||null,
        namba:f.njia==='taslimu'?null:f.namba.trim(),
        bank_code:f.njia==='bank'?f.bank_code.trim().toUpperCase():null,
        hali:MT.haliYaMwanzo(f),
        idhini_inahitajika:f.njia!=='taslimu'&&MT.yanahitajiIdhini(+f.amount,kikomo),
      }).eq('id',hariri.id).select().single();
      if(error){setMsg('⚠️ '+error.message);return}
      setExpList(p=>p.map(x=>x.id===hariri.id?data:x));
      setShow(false);setHariri(null);setF(TUPU);
      setMsg('✅ Yamesahihishwa.');
      return;
    }
    try{const{data,error}=await supabase.from('system_expenses').insert({category:f.category,amount:+f.amount,description:f.description,date:f.date,
      created_by:user?.name||'accountant',created_by_id:user?.id||null,
      njia:f.njia,mpokeaji:f.mpokeaji.trim()||null,
      namba:f.njia==='taslimu'?null:f.namba.trim(),
      bank_code:f.njia==='bank'?f.bank_code.trim().toUpperCase():null,
      hali:MT.haliYaMwanzo(f),
      // Makubwa yanapita kwa waidhinishaji; madogo yanakamilika yenyewe
      idhini_inahitajika:f.njia!=='taslimu'&&MT.yanahitajiIdhini(+f.amount,kikomo),
    }).select().single();
    if(error){alert(error.message);return}setExpList(p=>[data,...p]);setShow(false);
    if(f.njia==='taslimu')arifuViongozi(f.category,+f.amount);
    setF(TUPU);
    await supabase.from('audit_logs').insert({user_role:'accountant',action:'expense_create',details:`${f.category}: ${fm(+f.amount)}`}).catch(()=>{})}catch(e){alert(e.message)}};
  const maxCat=Math.max(...Object.values(byCat),1);

  return <div className="page-enter">
    <PageHead icon="🧾" title={t('Matumizi')} sub={t('Rekodi na fuatilia matumizi ya kampuni')}>
      <GBtn onClick={()=>setShow(true)} style={{background:'linear-gradient(135deg,#C2412D,#9B3322)',boxShadow:'0 6px 16px rgba(194,65,45,.25)'}}>+ Ongeza</GBtn>
    </PageHead>
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(102px,100%),1fr))',gap:10,marginBottom:14}}>
      <SumCard label={t('Mwezi Huu')} value={fm(totalMonth)} color="#C2412D" hint={`${monthExp.length} rekodi`}/>
      <SumCard label={t('Jumla')} value={fm(totalAll)} color="#F2B705" hint={`${expList.length} rekodi`}/>
      <SumCard label={t('Yanasubiri Malipo')} value={fm(hz.jumlaYanayosubiri)} color="#B45309"
        hint={`${hz.idadiYanayosubiri} rekodi${hz.yenyeTatizo?` · ${hz.yenyeTatizo} yenye tatizo`:''}`}/>
      <SumCard label="Kategoria" value={Object.keys(byCat).length} color="#0A6E47"/>
    </div>
    {msg&&<div style={{background:'#F6F8F7',border:'1px solid #D6E2DB',borderRadius:10,
      padding:10,marginBottom:12,fontSize:13,color:'#17231D'}}>{msg}</div>}
    {/* Bajeti dhidi ya matumizi — kila kategoria iliyopangwa,
        pamoja na zisizopangwa ambazo ndizo huvuja bila kuonekana */}
    <div className="card" style={{marginBottom:14}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',
        gap:10,flexWrap:'wrap',marginBottom:10}}>
        <h3 style={{fontSize:14.5,fontWeight:800,margin:0,color:'#17231D'}}>
          📋 Bajeti ya {mwezi} dhidi ya Matumizi
        </h3>
        <input type="month" value={mwezi} onChange={e=>setMwezi(e.target.value)}
          style={{border:'1px solid #D6E2DB',borderRadius:8,padding:'6px 10px',fontSize:13}}/>
      </div>

      {!muhtasari.safu.length?<Empty icon="📋" text={`Hakuna bajeti wala matumizi ya ${mwezi}`}/>:<>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(110px,100%),1fr))',
          gap:10,marginBottom:12}}>
          <SumCard label="Imepangwa" value={fm(muhtasari.jumlaPangwa)} color="#0A6E47"/>
          <SumCard label="Imetumika" value={fm(muhtasari.jumlaTumika)} color="#C2412D"
            hint={muhtasari.asilimia!==null?`${muhtasari.asilimia}%`:''}/>
          <SumCard label="Imebaki" value={fm(muhtasari.salio)}
            color={muhtasari.salio<0?'#C2412D':'#0A6E47'}/>
        </div>

        {muhtasari.safu.map(r=>(
          <div key={r.kategoria} style={{padding:'8px 0',borderTop:'1px solid #F0F4F2'}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:12.5,
              marginBottom:4,gap:8,flexWrap:'wrap'}}>
              <b style={{color:'#17231D'}}>
                {r.kategoria}
                {r.haijapangwa&&<span style={{color:'#B45309',fontWeight:600}}> · haijapangwa</span>}
              </b>
              <span style={{fontWeight:800,color:r.imezidi?'#C2412D':'#17231D'}}>
                {fm(r.tumika)} / {r.pangwa>0?fm(r.pangwa):'—'}
                {r.asilimia!==null&&` (${r.asilimia}%)`}
              </span>
            </div>
            <div style={{background:'#F6F8F7',borderRadius:6,height:7,overflow:'hidden'}}>
              <div style={{width:Math.min(100,r.pangwa>0?(r.tumika/r.pangwa*100):100)+'%',
                height:'100%',borderRadius:6,
                background:r.imezidi||r.haijapangwa
                  ?'linear-gradient(90deg,#C2412D,#E8705C)'
                  :'linear-gradient(90deg,#0A6E47,#3F9B74)'}}/>
            </div>
            <div style={{fontSize:11,color:r.salio<0?'#C2412D':'#5C6A62',marginTop:3}}>
              {r.pangwa>0
                ?(r.salio<0?`Imezidi kwa ${fm(-r.salio)}`:`Imebaki ${fm(r.salio)}`)
                :t('Haikuwa kwenye mpango wa mwezi huu')}
            </div>
          </div>
        ))}
      </>}
    </div>

    <div className="card" style={{marginBottom:14}}>
      <h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>📊 Kwa Kategoria</h3>
      {Object.keys(byCat).length?Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([c,a])=>
        <div key={c} style={{padding:'7px 0'}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
            <b style={{color:'#17231D'}}>{c}</b><span style={{fontWeight:800,color:'#C2412D'}}>{fm(a)}</span>
          </div>
          <div style={{background:'#F6F8F7',borderRadius:6,height:7,overflow:'hidden'}}>
            <div style={{width:(a/maxCat*100)+'%',height:'100%',background:'linear-gradient(90deg,#C2412D,#E8705C)',borderRadius:6}}/>
          </div>
        </div>):<Empty icon="📊" text={t('Hakuna matumizi bado')}/>}
    </div>
    <div className="card"><h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>📋 Orodha ({expList.length})</h3><div style={{maxHeight:420,overflowY:'auto',display:'flex',flexDirection:'column',gap:8}}>
      {expList.map(e=><div key={e.id} style={{padding:'10px 12px',borderRadius:10,background:'#F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',gap:10}}>
        <div style={{minWidth:0}}>
          <div style={{fontSize:12.5,fontWeight:700,color:'#17231D'}}>{e.description||e.category}</div>
          <div style={{fontSize:10.5,color:'#5C6A62',marginTop:2}}>
            {e.category} • {fmtDate(e.date||e.created_at)}
            {e.mpokeaji&&` • ${e.mpokeaji}`}
            {MT.njiaYa(e)!=='taslimu'&&` • ${MT.lengoLaMalipo(e)}`}
          </div>
          {e.pay_error&&<div style={{fontSize:10.5,color:'#C2412D',marginTop:2}}>{e.pay_error}</div>}
          {e.idhini_inahitajika&&!MT.idhiniImekamilika(e)&&
            <div style={{fontSize:10.5,color:'#B45309',marginTop:2}}>
              Inasubiri idhini ya {MT.idhiniZilizobaki(e).join(' na ')}
            </div>}
          {e.admin_ameidhinisha&&<span style={{fontSize:10,color:'#5C6A62'}}>✓ {e.admin_jina} </span>}
          {e.masoko_ameidhinisha&&<span style={{fontSize:10,color:'#5C6A62'}}>✓ {e.masoko_jina}</span>}
        </div>
        <div style={{textAlign:'right',whiteSpace:'nowrap'}}>
          <span style={{fontWeight:900,color:'#C2412D',fontSize:14}}>{fm(e.amount)}</span>
          <div style={{fontSize:10.5,color:MT.haliRangi(e.hali),marginTop:2}}>{MT.haliLab(e.hali||'imeandikwa')}</div>
          {MT.anawezaKuidhinisha(user,e)&&
            <button onClick={()=>idhinisha(e)} disabled={busy===e.id}
              style={{display:'block',marginLeft:'auto',marginTop:4,background:'none',border:'none',
                color:'#B45309',fontSize:11.5,fontWeight:800,cursor:'pointer',padding:0}}>
              {busy===e.id?'Inaidhinisha…':'✓ Idhinisha'}
            </button>}
          {MT.anawezaKuandika(user)&&!MT.yamefungwa(e)&&
            <div style={{display:'flex',gap:8,justifyContent:'flex-end',marginTop:4}}>
              <button onClick={()=>funguaKuhariri(e)} style={{background:'none',border:'none',
                color:'#0A6E47',fontSize:11.5,cursor:'pointer',padding:0}}>Badilisha</button>
              <button onClick={()=>futa(e)} style={{background:'none',border:'none',
                color:'#C2412D',fontSize:11.5,cursor:'pointer',padding:0}}>{t('Futa')}</button>
            </div>}
          {MT.anawezaKulipa(user)&&MT.yanawezaKulipwaSasa(e)&&
            <button onClick={()=>lipa(e)} disabled={busy===e.id}
              style={{marginTop:4,background:'none',border:'none',color:'#0A6E47',
                fontSize:11.5,fontWeight:800,cursor:'pointer',padding:0}}>
              {busy===e.id?'Inatuma…':'💸 Lipa sasa'}
            </button>}
        </div>
      </div>)}
      {!expList.length&&<Empty icon="🧾" text={t('Hakuna matumizi')}/>}</div></div>
    {show&&<Modal open onClose={()=>{setShow(false);setHariri(null);setF(TUPU)}} title={hariri?'Badilisha matumizi':'+ Matumizi'}>
      {!kategoriaZilizopangwa.length
        ?<div style={{background:'#FDECEA',border:'1px solid #C2412D',borderRadius:10,
            padding:12,marginBottom:10,fontSize:13,color:'#C2412D'}}>
            Hakuna bajeti ya {mwezi}. Nenda ukurasa wa <strong>Bajeti</strong> upange kategoria
            na kiasi kwanza — matumizi yanachaguliwa kutoka kwenye mpango.
          </div>
        :<Sel label={`Kategoria (kutoka bajeti ya ${mwezi})`}
            value={f.category} onChange={e=>s('category',e.target.value)}
            options={[{value:'',label:'— Chagua —'},...kategoriaZilizopangwa.map(c=>({
              value:c,
              label:`${c} — imebaki ${fm(MT.salioLaKategoria(bajeti,expList,mwezi,c))}`,
            }))]}/>}
      {f.category&&<div style={{background:itazidi?'#FDECEA':'#F6F8F7',
        border:`1px solid ${itazidi?'#C2412D':'#D6E2DB'}`,borderRadius:10,
        padding:10,marginBottom:10,fontSize:12.5,color:itazidi?'#C2412D':'#5C6A62'}}>
        Imepangwa {fm(MT.kilichopangwa(bajeti,mwezi,f.category))} ·
        imetumika {fm(MT.kilichotumika(expList,mwezi,f.category))} ·
        imebaki <strong>{fm(salioLaSasa)}</strong>
        {itazidi&&<div style={{marginTop:4,fontWeight:700}}>Matumizi haya yatazidi bajeti.</div>}
      </div>}<Input label={t('Kiasi (TZS)')} type="number" value={f.amount} onChange={e=>s('amount',e.target.value)}/><Input label="Maelezo" value={f.description} onChange={e=>s('description',e.target.value)}/><Input label="Tarehe" type="date" value={f.date} onChange={e=>s('date',e.target.value)}/>
      <Sel label="Yatalipwaje?" value={f.njia} onChange={e=>s('njia',e.target.value)}
        options={Object.entries(MT.NJIA_ZA_MATUMIZI).map(([v,l])=>({value:v,label:l}))}/>
      {f.njia!=='taslimu'&&<>
        <Input label="Mpokeaji" placeholder={t('Jina la mtu au kampuni')} value={f.mpokeaji} onChange={e=>s('mpokeaji',e.target.value)}/>
        {f.njia==='bank'
          ?<div style={{display:'grid',gridTemplateColumns:'1fr 1.4fr',gap:10}}>
             <Input label={t('Msimbo wa benki')} placeholder="CRDB" value={f.bank_code} onChange={e=>s('bank_code',e.target.value)}/>
             <Input label={t('Namba ya akaunti')} value={f.namba} onChange={e=>s('namba',e.target.value)}/>
           </div>
          :<Input label={t('Namba ya simu')} placeholder="0712345678" value={f.namba} onChange={e=>s('namba',e.target.value)}/>}
        <div style={{fontSize:12,color:'#5C6A62',margin:'6px 0 10px'}}>
          Yatahifadhiwa kama yanayosubiri malipo. Pesa haitoki mpaka ubonyeze t('Lipa sasa').
          {MT.yanahitajiIdhini(+f.amount,kikomo)&&
            <div style={{color:'#B45309',fontWeight:700,marginTop:4}}>
              Kiasi hiki ni {fm(kikomo)} au zaidi — kitahitaji idhini ya Msimamizi
              na Afisa Masoko kabla ya kulipwa.
            </div>}
        </div>
      </>}
      <Btn onClick={handleAdd} style={{marginTop:8,width:'100%'}}>{hariri?'💾 Hifadhi mabadiliko':'💸 Hifadhi'}</Btn></Modal>}
  </div>;
}

// ===== CHANELI =====
export function AccRevenuePage(){
  const{t}=useLugha();
  const{tx:paid,loading}=usePaidTx();
  const totalRev=sumTx(paid);
  const ms=curMonth();
  const monthRev=sumTx(paid.filter(t=>txMonth(t)===ms));
  const byCh={};paid.forEach(kpz=>{const c=CH_LABEL[kpz.channel]||kpz.channel||t('Nyingine');byCh[c]=(byCh[c]||0)+txAmt(kpz)});
  const byPlan={};paid.forEach(t=>{byPlan[t.plan||'basic']=(byPlan[t.plan||'basic']||0)+txAmt(t)});
  return <div className="page-enter">
    <PageHead icon="📊" title={t('Chaneli')} sub="Mapato halisi yaliyoingia kwa chaneli na plan"/>
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:22,padding:'24px 22px',marginBottom:16,color:'#fff',textAlign:'center',boxShadow:'0 14px 34px rgba(10,110,71,.28)'}}>
      <div style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:1}}>{t('MAPATO JUMLA (YALIYOINGIA)')}</div>
      <div style={{fontSize:36,fontWeight:900,letterSpacing:'-1.5px',margin:'2px 0'}}>{loading?'...':fm(totalRev)}</div>
      <div style={{fontSize:12,opacity:.8}}>Malipo {paid.length} • Mwezi huu {fm(monthRev)}</div>
    </div>
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(280px,100%),1fr))',gap:14}}>
      <div className="card"><h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>📱 Kwa Chaneli</h3>{Object.entries(byCh).sort((a,b)=>b[1]-a[1]).map(([n,a])=><div key={n} style={{padding:'7px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',fontSize:12.5}}><span style={{fontWeight:700,color:'#17231D'}}>{n}</span><span style={{fontWeight:800,color:'#0A6E47'}}>{fm(a)} ({totalRev?Math.round(a/totalRev*100):0}%)</span></div>)}{!Object.keys(byCh).length&&<Empty icon="📱" text="Hakuna malipo bado"/>}</div>
      <div className="card"><h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>📦 Kwa Plan</h3>{Object.entries(byPlan).map(([p,a])=><div key={p} style={{padding:'7px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center'}}><span style={{fontSize:9,fontWeight:800,padding:'3px 9px',borderRadius:20,background:p==='premium'?'#8B5CF620':'#F6F8F7',color:p==='premium'?'#8B5CF6':'#5C6A62',border:'1px solid #D6E2DB'}}>{p.toUpperCase()}</span><span style={{fontWeight:800,color:'#0A6E47'}}>{fm(a)}</span></div>)}{!Object.keys(byPlan).length&&<Empty icon="📦" text={t('Hakuna')}/>}</div>
      <div className="card"><h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color:'#17231D'}}>🧾 Malipo ya Karibuni</h3><div style={{maxHeight:280,overflowY:'auto',display:'flex',flexDirection:'column',gap:7}}>{paid.slice(0,25).map(t=><div key={t.id} style={{padding:'9px 11px',borderRadius:10,background:'#F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}><div style={{minWidth:0}}><div style={{fontSize:12.5,fontWeight:700,color:'#17231D'}}>{t.business_name||'—'}</div><div style={{fontSize:10.5,color:'#5C6A62',marginTop:1}}>{fmtDate(t.paid_at||t.created_at)} • {CH_LABEL[t.channel]||t.channel||'—'}</div></div><span style={{fontWeight:800,color:'#0A6E47',fontSize:13,whiteSpace:'nowrap'}}>{fm(t.amount)}</span></div>)}{!paid.length&&<Empty icon="🧾" text="Hakuna malipo bado"/>}</div></div>
    </div>
  </div>;
}

// ===== WATEJA =====
export function AccCustomersPage(){
  const{t}=useLugha();
  const{businesses=[]}=useApp();
  const ac=businesses.filter(b=>b.token_active&&!b.is_suspended);const tr=businesses.filter(b=>!b.token_active&&!b.is_suspended);const su=businesses.filter(b=>b.is_suspended);
  const exp=businesses.filter(b=>{const e=b.token_active?b.token_expiry:b.trial_end;return e&&Math.ceil((new Date(e)-new Date())/86400000)<=7&&Math.ceil((new Date(e)-new Date())/86400000)>0});
  const List=({items,color,title})=><div className="card" style={{marginBottom:14}}><h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 10px',color}}>{title} ({items.length})</h3><div style={{maxHeight:280,overflowY:'auto',display:'flex',flexDirection:'column',gap:7}}>{items.map(b=>{const e=b.token_active?b.token_expiry:b.trial_end;const d=e?Math.ceil((new Date(e)-new Date())/86400000):0;return<div key={b.id} style={{padding:'9px 11px',borderRadius:10,background:'#F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,fontSize:12}}><div style={{minWidth:0}}><div style={{fontWeight:800,color:'#17231D'}}>{b.name}</div><div style={{color:'#9AA5A0',fontSize:10.5,marginTop:1}}>{b.email}</div></div><div style={{textAlign:'right',whiteSpace:'nowrap'}}><span style={{fontSize:9,fontWeight:800,padding:'3px 9px',borderRadius:20,background:b.plan==='premium'?'#8B5CF620':'#F6F8F7',color:b.plan==='premium'?'#8B5CF6':'#5C6A62',border:'1px solid #D6E2DB'}}>{(b.plan||'trial').toUpperCase()}</span><div style={{color:d<=5?'#C2412D':'#0A6E47',fontWeight:800,fontSize:11,marginTop:3}}>Siku {d}</div></div></div>})}{!items.length&&<Empty icon="📋" text={t('Hakuna')}/>}</div></div>;
  return <div className="page-enter">
    <PageHead icon="🏪" title={`Wateja (${businesses.length})`} sub="Biashara zilizojisajili DukaLangu"/>
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(102px,100%),1fr))',gap:10,marginBottom:14}}>
      <SumCard label="Active" value={ac.length} color="#0A6E47"/>
      <SumCard label="Trial" value={tr.length} color="#F2B705"/>
      <SumCard label="Suspended" value={su.length} color="#C2412D"/>
      <SumCard label={t('Muda Unaisha')} value={exp.length} color="#C2412D" hint={t('siku 7')}/>
    </div>
    {exp.length>0&&<List items={exp} color="#C2412D" title="⚠️ Muda Unaisha"/>}
    <List items={ac} color="#0A6E47" title="✅ Active"/><List items={tr} color="#F2B705" title="⏳ Trial"/><List items={su} color="#C2412D" title="🔒 Suspended"/>
  </div>;
}

// ===== F5: RIPOTI =====
export function AccReportsPage(){
  const{t}=useLugha();
  const{systemExpenses=[],supabase}=useApp();
  const{tx:paid}=usePaidTx();
  const ms=curMonth();
  const totalRev=sumTx(paid);
  const monthRev=sumTx(paid.filter(t=>txMonth(t)===ms));
  const allExp=systemExpenses||[];const monthExp=allExp.filter(e=>(e.date||e.created_at||'').slice(0,7)===ms).reduce((a,e)=>a+(+e.amount||0),0);const totalExp=allExp.reduce((a,e)=>a+(+e.amount||0),0);
  const[debts,setDebts]=useState([]);
  useEffect(()=>{supabase?.from('marketing_debts').select('*').then(({data})=>setDebts(data||[]))},[]);
  const totalDebt=debts.reduce((a,d)=>a+(+d.remaining||0),0);

  const pdf=(title,content)=>{const w=window.open('','_blank');w.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>body{font-family:Arial;margin:30px;color:#17231D}h1{color:#0A6E47;border-bottom:3px solid #0A6E47;padding-bottom:8px}h2{margin-top:20px}table{width:100%;border-collapse:collapse;margin:10px 0}th{background:#0A6E47;color:#fff;padding:8px;text-align:left;font-size:12px}td{padding:7px 8px;border-bottom:1px solid #D6E2DB;font-size:12px}tr:nth-child(even){background:#F6F8F7}.big{font-size:24px;font-weight:900;color:#0A6E47}@media print{body{margin:15px}}</style></head><body>${content}<div style="margin-top:30px;border-top:2px solid #0A6E47;padding-top:10px;text-align:center;color:#5C6A62;font-size:10px">Duka Langu — ${new Date().toLocaleString('sw-TZ')}</div></body></html>`);w.document.close();setTimeout(()=>w.print(),500)};

  return <div className="page-enter">
    <PageHead icon="📋" title="Ripoti za Fedha" sub="Bonyeza kadi yoyote kupakua PDF"/>
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:22,padding:'22px',marginBottom:16,color:'#fff',boxShadow:'0 14px 34px rgba(10,110,71,.28)'}}>
      <div style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:1,marginBottom:12}}>PROFIT &amp; LOSS — {ms}</div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:13,marginBottom:7}}>
        <span style={{opacity:.85,fontWeight:600}}>{t('Mapato')}</span><b style={{fontSize:16,whiteSpace:'nowrap'}}>{fm(monthRev)}</b>
      </div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:13,paddingBottom:10,borderBottom:'1px solid rgba(255,255,255,.2)'}}>
        <span style={{opacity:.85,fontWeight:600}}>{t('Matumizi')}</span><b style={{fontSize:16,color:'#FCA5A5',whiteSpace:'nowrap'}}>− {fm(monthExp)}</b>
      </div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:11}}>
        <span style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:.5}}>{t('FAIDA')}</span>
        <b style={{fontSize:25,fontWeight:900,letterSpacing:'-1px',color:monthRev-monthExp>=0?'#86EFAC':'#FCA5A5',whiteSpace:'nowrap'}}>{fm(monthRev-monthExp)}</b>
      </div>
    </div>
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(170px,100%),1fr))',gap:12}}>
      {[
        {icon:'📊',title:'P&L Report',desc:'Mapato vs Matumizi',color:'#0A6E47',fn:()=>{const byCat={};allExp.filter(e=>(e.date||e.created_at||'').slice(0,7)===ms).forEach(e=>{byCat[e.category||t('Nyingine')]=(byCat[e.category||t('Nyingine')]||0)+(+e.amount||0)});pdf('P&L',`<h1>PROFIT & LOSS — ${ms}</h1><h2>MAPATO</h2><table><tr><td><b>{t('Ada ya Wateja')}</b></td><td style="text-align:right" class="big">${fm(monthRev)}</td></tr></table><h2>MATUMIZI</h2><table>${Object.entries(byCat).map(([c,a])=>`<tr><td>${c}</td><td style="text-align:right;color:#C2412D">${fm(a)}</td></tr>`).join('')}<tr style="background:#FBECE9"><td><b>{t('JUMLA')}</b></td><td style="text-align:right;font-weight:900;color:#C2412D">${fm(monthExp)}</td></tr></table><h2>{t('FAIDA')}</h2><table><tr style="background:${monthRev-monthExp>=0?'#E6F2EC':'#FBECE9'}"><td><b>NET PROFIT</b></td><td style="text-align:right;font-size:24px;font-weight:900;color:${monthRev-monthExp>=0?'#0A6E47':'#C2412D'}">${fm(monthRev-monthExp)}</td></tr></table>`)}},
        {icon:'💰',title:t('Mapato'),desc:t('Malipo yaliyoingia'),color:'#3B82F6',fn:()=>{const byCh={};paid.forEach(kpz=>{const c=CH_LABEL[kpz.channel]||kpz.channel||t('Nyingine');byCh[c]=(byCh[c]||0)+txAmt(kpz)});pdf('Revenue',`<h1>MAPATO YALIYOINGIA</h1><p class="big">${fm(totalRev)}</p><h2>{t('Kwa Chaneli')}</h2><table><tr><th>{t('Chaneli')}</th><th>{t('Mapato')}</th></tr>${Object.entries(byCh).sort((a,b)=>b[1]-a[1]).map(([n,a])=>`<tr><td>${n}</td><td>${fm(a)}</td></tr>`).join('')}</table><h2>Malipo (${paid.length})</h2><table><tr><th>{t('Biashara')}</th><th>Tarehe</th><th>{t('Chaneli')}</th><th>{t('Kiasi')}</th></tr>${paid.slice(0,200).map(t=>`<tr><td>${t.business_name||'—'}</td><td>${fmtDate(t.paid_at||t.created_at)}</td><td>${CH_LABEL[t.channel]||t.channel||'—'}</td><td>${fm(t.amount)}</td></tr>`).join('')}</table>`)}},
        {icon:'💸',title:t('Matumizi'),desc:t('Gharama za mfumo'),color:'#C2412D',fn:()=>{const byCat={};allExp.forEach(e=>{byCat[e.category||t('Nyingine')]=(byCat[e.category||t('Nyingine')]||0)+(+e.amount||0)});pdf('Expenses',`<h1>MATUMIZI</h1><p class="big">${fm(totalExp)}</p><h2>Kategoria</h2><table><tr><th>Kategoria</th><th>{t('Kiasi')}</th></tr>${Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([c,a])=>`<tr><td>${c}</td><td>${fm(a)}</td></tr>`).join('')}</table>`)}},
        {icon:'📋',title:'Bajeti',desc:'Budget Report',color:'#8B5CF6',fn:()=>{pdf('Budget',`<h1>BAJETI — ${ms}</h1><p>Taarifa za bajeti zinapatikana kwenye mfumo</p>`)}},
        {icon:'💳',title:t('Madeni'),desc:'Marketing Debts',color:'#F2B705',fn:()=>{pdf('Debts',`<h1>{t('MADENI YA MARKETING')}</h1><p>{t('Jumla:')}<span class="big">${fm(totalDebt)}</span></p><table><tr><th>Marketer</th><th>{t('Deni')}</th><th>Amelipa</th><th>Baki</th><th>{t('Hali')}</th></tr>${debts.map(d=>`<tr><td>${d.marketer_name}</td><td>${fm(d.amount)}</td><td>${fm(d.paid_amount)}</td><td style="color:#C2412D;font-weight:700">${fm(d.remaining)}</td><td>${d.status}</td></tr>`).join('')}</table>`)}},
      ].map((r,i)=><div key={i} className="card ripple" style={{textAlign:'center',cursor:'pointer',border:`1.5px solid ${r.color}30`,padding:'18px 12px'}} onClick={r.fn}>
        <div style={{fontSize:34,marginBottom:5}}>{r.icon}</div>
        <div style={{fontWeight:800,fontSize:14,color:r.color}}>{r.title}</div>
        <div style={{fontSize:11,color:'#5C6A62',margin:'2px 0 10px'}}>{r.desc}</div>
        <span style={{display:'inline-block',padding:'6px 16px',borderRadius:20,background:r.color,color:'#fff',fontWeight:800,fontSize:11}}>📥 PDF</span>
      </div>)}
    </div>
  </div>;
}

// ===== KUTOA PESA (PAYOUT) — Snippe =====
export function AccPayoutPage(){
  const{t}=useLugha();
  const{user,supabase}=useApp();
  const[balance,setBalance]=useState(null);
  const[balErr,setBalErr]=useState('');
  const[loadingBal,setLoadingBal]=useState(true);
  const[method,setMethod]=useState('mobile');
  const[channel,setChannel]=useState('mpesa');
  const[amount,setAmount]=useState('');
  const[recipient,setRecipient]=useState('');
  const[recipientName,setRecipientName]=useState('');
  const[bankCode,setBankCode]=useState('');
  const[reason,setReason]=useState('');
  const[fee,setFee]=useState(0);
  const[vName,setVName]=useState('');      // jina lililothibitishwa
  const[vErr,setVErr]=useState('');        // sababu ya kushindwa
  const[vLoading,setVLoading]=useState(false);
  const[sending,setSending]=useState(false);
  const[msg,setMsg]=useState('');
  const[err,setErr]=useState('');
  const[history,setHistory]=useState([]);
  const[confirm,setConfirm]=useState(false);

  const loadBalance=async()=>{
    setLoadingBal(true);setBalErr('');
    try{
      const r=await fetch(API_BASE+'/api/payments?action=payout_balance');
      const d=await r.json();
      if(d.success){setBalance(d.balance);}
      else{setBalance(null);setBalErr(d.error||'Salio halikupatikana.');}
    }catch(e){setBalance(null);setBalErr('Mtandao: '+(e.message||''))}
    setLoadingBal(false);
  };
  const loadHistory=async()=>{
    try{
      const r=await fetch(API_BASE+'/api/payments?action=payout_list');
      const d=await r.json();
      setHistory(d.success?(d.payouts||[]):[]);
    }catch{setHistory([])}
  };
  useEffect(()=>{loadBalance();loadHistory();},[]);

  // Angalia jina la mmiliki wa namba (simu pekee)
  useEffect(()=>{
    setVName('');setVErr('');
    const num=recipient.trim();
    if(method!=='mobile'||num.replace(/\D/g,'').length<9)return;
    setVLoading(true);
    const t=setTimeout(async()=>{
      try{
        const r=await fetch(API_BASE+'/api/payments?action=name_lookup&phone='+encodeURIComponent(num));
        const d=await r.json();
        if(d.success){setVName(d.name);setRecipientName(d.name);setVErr('')}
        else{setVName('');setVErr(d.error||'Jina halikupatikana.')}
      }catch{setVErr(t('Imeshindwa kuangalia jina.'))}
      setVLoading(false);
    },700);
    return()=>{clearTimeout(t);setVLoading(false)};
  },[recipient,method]);

  // Kokotoa ada amount ikibadilika
  useEffect(()=>{
    const amt=parseFloat(amount)||0;
    if(amt<=0){setFee(0);return;}
    const t=setTimeout(async()=>{
      try{const r=await fetch(API_BASE+'/api/payments?action=payout_fee&amount='+Math.round(amt));const d=await r.json();setFee(d.fee||0);}catch{setFee(0)}
    },500);
    return()=>clearTimeout(t);
  },[amount]);

  const CHANNELS=[{v:'mpesa',l:'M-Pesa (Vodacom)'},{v:'tigopesa',l:'Mixx by Yas (Tigo)'},{v:'airtelmoney',l:'Airtel Money'},{v:'halopesa',l:'HaloPesa'}];
  const chName=c=>CHANNELS.find(x=>x.v===c)?.l||c;

  const doSend=async()=>{
    const amt=parseFloat(amount)||0;
    if(amt<=0)return setErr(t('Weka kiasi sahihi.'));
    if(!recipient.trim())return setErr(t('Weka namba ya kupokea.'));
    if(!reason.trim())return setErr(t('Andika sababu ya matumizi.'));
    setConfirm(false);setSending(true);setErr('');setMsg('');
    try{
      // Jina la aliyeomba halitumwi tena — seva inalichukua
      // kwenye tokeni, ili kumbukumbu isiweze kudanganya.
      const d=await ombiLaMalipo(supabase,'payout_request',{
        amount:amt,method,channel:method==='mobile'?channel:null,
        recipient_number:recipient.trim(),recipient_name:recipientName.trim(),
        bank_code:method==='bank'?bankCode.trim():null,reason:reason.trim(),
      });
      if(!d.success){setErr(d.error||t('Imeshindwa kutuma ombi.'));setSending(false);return;}
      setMsg('✅ '+(d.message||'Ombi limetumwa kwa idhini.'));
      setAmount('');setRecipient('');setRecipientName('');setReason('');
      loadBalance();loadHistory();
    }catch(e){setErr('Tatizo: '+(e.message||''))}
    setSending(false);
  };

  const total=(parseFloat(amount)||0)+fee;
  const stColor=s=>s==='completed'?'#0A6E47':s==='failed'||s==='rejected'?'#C2412D':s==='approved'?'#0A6E47':'#F2B705';
  const stLabel=s=>({completed:'IMEKAMILIKA',failed:'IMESHINDWA',rejected:'IMEKATALIWA',approved:'IMEIDHINISHWA',pending:'INATUMWA',pending_approval:'INASUBIRI IDHINI'}[s]||'INASUBIRI');

  return <div style={{paddingBottom:20}}>
    <h2 style={{fontSize:20,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>💸 Kutoa Pesa</h2>
    <p style={{fontSize:12.5,color:'#5C6A62',margin:'0 0 12px'}}>Toa mapato ya DukaLangu kwenda M-Pesa, Tigo, Airtel au benki</p>
    <div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:12,padding:'11px 14px',marginBottom:16,fontSize:12.5,color:'#7A5C00',display:'flex',gap:8}}>
      <span>🔒</span><span><b>{t('Ulinzi wa fedha:')}</b> Unaanzisha ombi na sababu. Pesa haitatoka mpaka <b>Admin</b> NA <b>Marketing</b> waidhinishe. Idhini ikikamilika pesa inatumwa otomatiki.</span>
    </div>

    {/* Salio */}
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:20,padding:'22px',marginBottom:16,color:'#fff',boxShadow:'0 14px 34px rgba(10,110,71,.28)'}}>
      <div style={{fontSize:11,fontWeight:700,opacity:.85,letterSpacing:1}}>💰 SALIO LA AKAUNTI YA MALIPO</div>
      <div style={{fontSize:34,fontWeight:900,letterSpacing:'-1px',margin:'4px 0'}}>
        {loadingBal?'...':balance!=null?fm(balance):'—'}
      </div>
      <div style={{fontSize:11,opacity:.8,marginBottom:8}}>
        {balErr?'⚠️ '+balErr:t('Pesa halisi walizolipa wateja (Snippe)')}
      </div>
      <button onClick={loadBalance} style={{background:'rgba(255,255,255,0.16)',border:'none',color:'#fff',padding:'6px 14px',borderRadius:10,fontSize:12,fontWeight:700,cursor:'pointer'}}>🔄 Pakua upya</button>
    </div>

    {/* Fomu ya kutoa */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:800,color:'#0A6E47',margin:'0 0 14px'}}>{t('Anzisha Ombi la Kutoa Pesa')}</h3>
      {err&&<div style={{background:'#FBECE9',color:'#C2412D',padding:'11px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:'4px solid #C2412D'}}>⚠️ {err}</div>}
      {msg&&<div style={{background:'#E6F2EC',color:'#0A6E47',padding:'11px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:'4px solid #0A6E47'}}>{msg}</div>}

      <div style={{display:'flex',gap:8,marginBottom:14}}>
        <button onClick={()=>setMethod('mobile')} style={{flex:1,padding:'10px',borderRadius:10,border:'none',fontWeight:700,fontSize:13,cursor:'pointer',background:method==='mobile'?'#0A6E47':'#F6F8F7',color:method==='mobile'?'#fff':'#5C6A62'}}>📱 Simu</button>
        <button onClick={()=>setMethod('bank')} style={{flex:1,padding:'10px',borderRadius:10,border:'none',fontWeight:700,fontSize:13,cursor:'pointer',background:method==='bank'?'#0A6E47':'#F6F8F7',color:method==='bank'?'#fff':'#5C6A62'}}>🏦 Benki</button>
      </div>

      {method==='mobile'&&<Sel label="Mtandao" value={channel} onChange={e=>setChannel(e.target.value)} options={CHANNELS.map(c=>({value:c.v,label:c.l}))}/>}
      {method==='bank'&&<Input label="Bank Code" value={bankCode} onChange={e=>setBankCode(e.target.value)} placeholder="Mf: CRDBTZTZ"/>}
      <Input label={method==='bank'?'Namba ya Akaunti':t('Namba ya Simu')} value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder={method==='bank'?'0150XXXXXXXXX':'07XXXXXXXX'}/>
      {method==='mobile'&&(vLoading
        ?<div style={{fontSize:12,color:'#5C6A62',margin:'-6px 0 10px'}}>🔎 Inaangalia jina...</div>
        :vName
          ?<div style={{background:'#E6F2EC',border:'1px solid #C2DED1',borderRadius:10,padding:'9px 12px',margin:'-6px 0 10px',fontSize:12.5,color:'#0A6E47'}}>
             ✅ Mpokeaji: <b>{vName}</b>
           </div>
          :vErr
            ?<div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:10,padding:'9px 12px',margin:'-6px 0 10px',fontSize:12,color:'#7A5C00'}}>
               ⚠️ {vErr} Hakiki namba kabla ya kutuma ombi.
             </div>
            :null)}
      <Input label={vName?'Jina la Mpokeaji (limethibitishwa)':t('Jina la Mpokeaji')} value={recipientName} onChange={e=>setRecipientName(e.target.value)} placeholder={t('Jina kamili')} disabled={!!vName}/>
      <Input label={t('Kiasi (TZS)')} type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="50000"/>
      <Input label={t('Sababu ya matumizi *')} value={reason} onChange={e=>setReason(e.target.value)} placeholder={t('Mf: Mshahara, kodi, manunuzi...')}/>

      {/* Muhtasari */}
      {parseFloat(amount)>0&&<div style={{background:'#F6F8F7',borderRadius:12,padding:'12px 14px',margin:'4px 0 14px',fontSize:13}}>
        <div style={{display:'flex',justifyContent:'space-between',color:'#5C6A62',marginBottom:4}}><span>{t('Kiasi')}</span><span>{fm(parseFloat(amount)||0)}</span></div>
        <div style={{display:'flex',justifyContent:'space-between',color:'#5C6A62',marginBottom:4}}><span>Ada</span><span>{fm(fee)}</span></div>
        <div style={{display:'flex',justifyContent:'space-between',fontWeight:800,color:'#0A6E47',paddingTop:6,borderTop:'1px solid #D6E2DB'}}><span>{t('JUMLA')}</span><span>{fm(total)}</span></div>
        <div style={{fontSize:10.5,color:'#9AA5A0',marginTop:7,lineHeight:1.5}}>
          Ada imetolewa na Snippe wenyewe kwa kiasi hiki. Isipoonekana au ikionekana ya ajabu,
          <b> usiendelee</b> — jaribu kiasi kidogo kwanza.
        </div>
      </div>}

      <button onClick={()=>{const amt=parseFloat(amount)||0;if(amt<=0)return setErr(t('Weka kiasi sahihi.'));if(!recipient.trim())return setErr(t('Weka namba ya kupokea.'));if(!reason.trim())return setErr(t('Andika sababu ya matumizi.'));setErr('');setConfirm(true);}} disabled={sending} style={{width:'100%',padding:14,background:sending?'#86EFAC':'linear-gradient(135deg,#0A6E47,#06502F)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:15,cursor:sending?'wait':'pointer',boxShadow:'0 8px 20px rgba(10,110,71,.3)'}}>
        {sending?'Inatuma...':'📤 Tuma Ombi kwa Idhini'}
      </button>
    </div>

    {/* Historia */}
    <div className="card">
      <h3 style={{fontSize:15,fontWeight:800,color:'#0A6E47',margin:'0 0 12px'}}>📜 Historia ya Maombi</h3>
      {history.length?<div style={{display:'flex',flexDirection:'column',gap:8}}>
        {history.map(p=>(
          <div key={p.id} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',borderRadius:10,background:'#F6F8F7'}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:700,fontSize:13,color:'#17231D'}}>{fm(p.amount)} <span style={{fontSize:11,color:'#5C6A62',fontWeight:500}}>→ {p.recipient_name||p.recipient_number}</span></div>
              <div style={{fontSize:11,color:'#5C6A62'}}>{fmtDate(p.created_at)} • {p.method==='bank'?'Benki':chName(p.channel)} {p.reason?'• '+p.reason:''}</div>
              {p.status==='pending_approval'&&<div style={{fontSize:10.5,marginTop:3,display:'flex',gap:8}}>
                <span style={{color:p.admin_approved?'#0A6E47':'#9AA5A0'}}>{p.admin_approved?'✓':'○'} Admin</span>
                <span style={{color:p.marketing_approved?'#0A6E47':'#9AA5A0'}}>{p.marketing_approved?'✓':'○'} Marketing</span>
              </div>}
              {p.status==='rejected'&&p.rejected_reason&&<div style={{fontSize:10.5,marginTop:3,color:'#C2412D'}}>❌ {p.rejected_reason}</div>}
            </div>
            <span style={{fontSize:9.5,fontWeight:800,padding:'4px 10px',borderRadius:20,background:stColor(p.status)+'20',color:stColor(p.status),whiteSpace:'nowrap'}}>{stLabel(p.status)}</span>
          </div>
        ))}
      </div>:<Empty icon="💸" text="Hakuna maombi bado"/>}
    </div>

    {/* Modal ya uthibitisho */}
    <Modal open={confirm} onClose={()=>setConfirm(false)} title="📤 Thibitisha Ombi">
      <div style={{textAlign:'center'}}>
        <div style={{fontSize:40,marginBottom:10}}>📤</div>
        <div style={{fontSize:14,color:'#5C6A62',marginBottom:12,lineHeight:1.6}}>{t('Ombi la')}<b style={{color:'#0A6E47',fontSize:18}}>{fm(parseFloat(amount)||0)}</b><br/>
          kwenda <b>{recipientName||recipient}</b> ({method==='bank'?'Benki':chName(channel)})<br/>
          {method==='mobile'&&(vName
            ?<span style={{color:'#0A6E47',fontSize:12}}>✅ Jina limethibitishwa</span>
            :<span style={{color:'#C2412D',fontSize:12}}>⚠️ Jina HALIJATHIBITISHWA</span>)}<br/>
          Sababu: <b>{reason}</b><br/>
          Ada: {fm(fee)} • Jumla: <b>{fm(total)}</b>
        </div>
        <div style={{background:'#FFF8E6',borderRadius:10,padding:'10px 12px',marginBottom:14,fontSize:12,color:'#7A5C00'}}>
          🔒 Litatumwa kwa Admin na Marketing. Pesa haitatoka mpaka wote waidhinishe.
        </div>
        <div style={{display:'flex',gap:8}}>
          <button onClick={()=>setConfirm(false)} style={{flex:1,padding:13,background:'#F6F8F7',color:'#5C6A62',border:'none',borderRadius:12,fontWeight:700,fontSize:14,cursor:'pointer'}}>Ghairi</button>
          <button onClick={doSend} style={{flex:2,padding:13,background:'linear-gradient(135deg,#0A6E47,#06502F)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:14,cursor:'pointer'}}>✅ Tuma Ombi</button>
        </div>
      </div>
    </Modal>
  </div>;
}
