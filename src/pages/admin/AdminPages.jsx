import React,{useState,useEffect} from 'react';
import {useLugha} from '../../context/LughaContext';
import { API_BASE, ombiLaAdmin } from '../../config/api';
import { supabase } from '../../config/supabase';
import TiketiKaziBar from '../../components/TiketiKaziBar';
import {WasifuUkumbusho} from '../shared/WasifuPage';
import {DeniUkumbusho} from '../shared/MadeniYanguPage';
import {useApp} from '../../context/AppContext';
import {IC,Input,Sel,Btn,Stat,Modal,Badge,Tabs,Empty,Area} from '../../components/UI';
import {fmtMoney,fmtDate,isToday,isThisWeek,isThisMonth,exportToPDF} from '../../utils/helpers';
import {usePaidTx,sumTx,txAmt,txMonth,CH_LABEL} from '../../hooks/usePaidTx';
import {PLAN_LIST,getPlan} from '../../config/plans';
import PhoneNameInput from '../../components/PhoneNameInput';
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer,PieChart,Pie,Cell} from 'recharts';
const CL=['#0A6E47','#3B82F6','#F2B705','#C2412D','#8B5CF6','#EC4899'];

// ===== ADMIN DASHBOARD =====
export function AdminDashboard({onNav}){
  const{t}=useLugha();
  const{businesses,tokens,promoCodes,notifications,loginLogs,settings,churnRisk,expiringBiz,agentLeaderboard,sales,paymentRequests}=useApp();
  
  // Comprehensive stats
  const activeBiz=businesses.filter(b=>b.token_active&&!b.is_suspended);
  const trialBiz=businesses.filter(b=>!b.token_active&&!b.is_suspended);
  const suspendedBiz=businesses.filter(b=>b.is_suspended);
  const todayBiz=businesses.filter(b=>isToday(b.created_at));
  const weekBiz=businesses.filter(b=>isThisWeek(b.created_at));
  const monthBiz=businesses.filter(b=>isThisMonth(b.created_at));
  
  // MAPATO HALISI — pesa zilizoingia kwenye akaunti ya malipo pekee.
  // (Hapo awali ilikuwa Math.max ya tokens/makadirio — ilionyesha pesa isiyopo.)
  const{tx:paidTx}=usePaidTx();
  const totalRevenue=sumTx(paidTx);
  const thisMonth=new Date().toISOString().slice(0,7);
  const monthRevenue=sumTx(paidTx.filter(t=>txMonth(t)===thisMonth));
  const expectedRevenue=activeBiz.length*parseInt(settings.system_price||15000); // tarajiwa, si halisi
  
  // Pending items
  const pendingPayments=(paymentRequests||[]).filter(p=>p.status==='pending').length;
  
  // Charts data
  const monthMap={};businesses.forEach(b=>{const m=b.created_at?.slice(0,7);if(m){monthMap[m]=(monthMap[m]||0)+1}});
  const chartData=Object.entries(monthMap).slice(-6).map(([m,c])=>({month:m.slice(5),count:c}));
  
  // Pie chart - business status
  const statusData=[
    {name:'Active',value:activeBiz.length,color:'#0A6E47'},
    {name:'Trial',value:trialBiz.length,color:'#F2B705'},
    {name:'Suspended',value:suspendedBiz.length,color:'#C2412D'},
  ].filter(s=>s.value>0);
  
  // Conversion rate
  const totalEverSignedUp=businesses.length;
  const convRate=totalEverSignedUp>0?Math.round(activeBiz.length/totalEverSignedUp*100):0;

  const hour=new Date().getHours();
  const greet=hour<12?'Habari za asubuhi':hour<16?'Habari za mchana':hour<19?'Habari za jioni':t('Habari za usiku');
  const QA=[{p:'stores',i:'🏪',l:t('Maduka')},{p:'payments',i:'💰',l:t('Malipo')},{p:'payout_approvals',i:'✅',l:'Idhini'},{p:'reports',i:'📊',l:t('Ripoti')}];

  return <div className="page-enter">
    <h3 style={{fontSize:20,fontWeight:900,margin:'0 0 4px',color:'#0A6E47'}}>🛡️ ADMIN — Dashboard</h3>
    <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 16px'}}>{greet} • {new Date().toLocaleDateString('sw-TZ',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>

    {/* Taarifa zangu bado hazijakamilika */}
    <WasifuUkumbusho onNav={onNav}/>
    <DeniUkumbusho onNav={onNav}/>

    {/* Tiketi za wateja — kitu cha kwanza, si kwenye side bar */}
    <TiketiKaziBar onNav={onNav}/>

    {/* Announcement Banner */}
    {settings.announcement&&<div style={{background:settings.announcement_type==='warning'?'#FFF8E6':settings.announcement_type==='danger'?'#FBECE9':'#E6F2EC',border:`1px solid ${settings.announcement_type==='warning'?'#F2D98B':settings.announcement_type==='danger'?'#F0D9D4':'#C2DED1'}`,borderRadius:12,padding:'10px 16px',marginBottom:16,fontSize:13,fontWeight:600,color:settings.announcement_type==='warning'?'#92400E':settings.announcement_type==='danger'?'#B91C1C':'#15803D'}}>📢 {settings.announcement}</div>}

    {/* HERO REVENUE CARD */}
    <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:20,padding:24,marginBottom:18,color:'#fff',position:'relative',overflow:'hidden',boxShadow:'0 12px 40px rgba(11,122,59,0.25)'}}>
      <div style={{position:'absolute',top:-40,right:-40,width:160,height:160,borderRadius:'50%',background:'rgba(255,255,255,0.08)'}}/>
      <div style={{position:'absolute',bottom:-50,left:-50,width:180,height:180,borderRadius:'50%',background:'rgba(255,255,255,0.05)'}}/>
      <div style={{position:'relative',zIndex:1}}>
        <div style={{fontSize:11,fontWeight:700,opacity:0.85,letterSpacing:1.5}}>💰 MAPATO JUMLA (YALIYOINGIA)</div>
        <div style={{fontSize:38,fontWeight:900,letterSpacing:-1.5,lineHeight:1.1,margin:'2px 0 4px'}}>{fmtMoney(totalRevenue)}</div>
        <div style={{fontSize:12,opacity:0.9}}>{t('Mwezi huu:')}<b>{fmtMoney(monthRevenue)}</b> • Malipo: <b>{paidTx.length}</b></div>
        <div style={{display:'flex',gap:10,marginTop:18,paddingTop:16,borderTop:'1px solid rgba(255,255,255,.18)'}}>
          <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>CONVERSION</div><div style={{fontSize:15.5,fontWeight:800,whiteSpace:'nowrap'}}>{convRate}%</div></div>
          <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>TARAJIWA</div><div style={{fontSize:15.5,fontWeight:800,whiteSpace:'nowrap',color:'#FDE68A'}}>{(expectedRevenue||0).toLocaleString()}</div></div>
          <div style={{flex:1,minWidth:0}}><div style={{fontSize:9.5,opacity:.8,fontWeight:700}}>PENDING</div><div style={{fontSize:15.5,fontWeight:800,whiteSpace:'nowrap',color:pendingPayments?'#FDE68A':'#86EFAC'}}>{pendingPayments}</div></div>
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

    {/* PRIMARY STATS — 4 BIG CARDS */}
    <div className="stagger" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(155px,100%),1fr))',gap:12,marginBottom:16}}>
      <div className="card" style={{padding:18,borderTop:'4px solid #0A6E47',transition:'transform 0.2s'}} onMouseOver={e=>e.currentTarget.style.transform='translateY(-3px)'} onMouseOut={e=>e.currentTarget.style.transform='translateY(0)'}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
          <div style={{fontSize:32}}>🏪</div>
          <Badge color="#0A6E47">+{todayBiz.length} leo</Badge>
        </div>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>{t('MADUKA JUMLA')}</div>
        <div style={{fontSize:32,fontWeight:900,color:'#0A6E47',lineHeight:1}}>{businesses.length}</div>
        <div style={{fontSize:11,color:'#9AA5A0',marginTop:4}}>+{weekBiz.length} wiki • +{monthBiz.length} mwezi</div>
      </div>
      
      <div className="card" style={{padding:18,borderTop:'4px solid #0A6E47',transition:'transform 0.2s'}} onMouseOver={e=>e.currentTarget.style.transform='translateY(-3px)'} onMouseOut={e=>e.currentTarget.style.transform='translateY(0)'}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
          <div style={{fontSize:32}}>✅</div>
          <Badge color="#0A6E47">{convRate}%</Badge>
        </div>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>ACTIVE</div>
        <div style={{fontSize:32,fontWeight:900,color:'#0A6E47',lineHeight:1}}>{activeBiz.length}</div>
        <div style={{fontSize:11,color:'#9AA5A0',marginTop:4}}>wanaolipa</div>
      </div>
      
      <div className="card" style={{padding:18,borderTop:'4px solid #F2B705',transition:'transform 0.2s'}} onMouseOver={e=>e.currentTarget.style.transform='translateY(-3px)'} onMouseOut={e=>e.currentTarget.style.transform='translateY(0)'}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
          <div style={{fontSize:32}}>⏳</div>
        </div>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>TRIAL</div>
        <div style={{fontSize:32,fontWeight:900,color:'#F2B705',lineHeight:1}}>{trialBiz.length}</div>
        <div style={{fontSize:11,color:'#9AA5A0',marginTop:4}}>wanaojaribu</div>
      </div>
      
      <div className="card" style={{padding:18,borderTop:'4px solid #C2412D',transition:'transform 0.2s'}} onMouseOver={e=>e.currentTarget.style.transform='translateY(-3px)'} onMouseOut={e=>e.currentTarget.style.transform='translateY(0)'}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
          <div style={{fontSize:32}}>⚠️</div>
        </div>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600,textTransform:'uppercase',letterSpacing:0.5}}>CHURN RISK</div>
        <div style={{fontSize:32,fontWeight:900,color:'#C2412D',lineHeight:1}}>{churnRisk.length}</div>
        <div style={{fontSize:11,color:'#9AA5A0',marginTop:4}}>hawatumii</div>
      </div>
    </div>

    {/* SECONDARY STATS — 4 SMALL */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(160px,100%),1fr))',gap:12,marginBottom:16}}>
      <div className="card" style={{padding:14,borderLeft:'4px solid #8B5CF6'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>SUSPENDED</div>
        <div style={{fontSize:22,fontWeight:900,color:'#8B5CF6'}}>{suspendedBiz.length}</div>
      </div>
      <div className="card" style={{padding:14,borderLeft:'4px solid #3B82F6'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>{t('EXPIRING (5 SIKU)')}</div>
        <div style={{fontSize:22,fontWeight:900,color:'#3B82F6'}}>{expiringBiz.length}</div>
      </div>
      <div className="card" style={{padding:14,borderLeft:'4px solid #EC4899'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>MASUPERVAIZA</div>
        <div style={{fontSize:22,fontWeight:900,color:'#EC4899'}}>{agentLeaderboard.length}</div>
      </div>
      <div className="card" style={{padding:14,borderLeft:'4px solid #06B6D4'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>NOTIFICATIONS</div>
        <div style={{fontSize:22,fontWeight:900,color:'#06B6D4'}}>{notifications.length}</div>
      </div>
    </div>

    {/* MAIN GRID — CHARTS & LISTS */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(340px,100%),1fr))',gap:16}}>
      {/* Monthly registration chart */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 14px',color:'#0A6E47',display:'flex',alignItems:'center',gap:6}}>📊 Usajili wa Mwezi</h3>
        {chartData.length>0?<ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData}>
            <XAxis dataKey="month" tick={{fontSize:11}}/>
            <YAxis tick={{fontSize:11}}/>
            <Tooltip contentStyle={{borderRadius:10,border:'1px solid #D6E2DB',fontSize:12}}/>
            <Bar dataKey="count" fill="#0A6E47" radius={[8,8,0,0]}/>
          </BarChart>
        </ResponsiveContainer>:<Empty icon="📊" text="Hakuna data ya kutosha"/>}
      </div>

      {/* Business Status Pie */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 14px',color:'#0A6E47'}}>🥧 Hali za Maduka</h3>
        {statusData.length>0?<ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({name,value})=>`${name}: ${value}`}>
              {statusData.map((s,i)=><Cell key={i} fill={s.color}/>)}
            </Pie>
            <Tooltip/>
          </PieChart>
        </ResponsiveContainer>:<Empty icon="📊" text="Hakuna data"/>}
      </div>

      {/* Pending Payments — IMPORTANT */}
      {pendingPayments>0&&<div className="card" style={{border:'2px solid #F2B705',background:'linear-gradient(135deg,#FFF8E6,#FFFFFF)'}}>
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#92400E',display:'flex',alignItems:'center',gap:6}}>
          💰 Malipo Yanayosubiri ({pendingPayments})
        </h3>
        {(paymentRequests||[]).filter(p=>p.status==='pending').slice(0,5).map(p=><div key={p.id} style={{padding:'10px 0',borderBottom:'1px solid #F2D98B',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <div style={{fontWeight:700,fontSize:13}}>{p.business_name||t('Mteja')}</div>
            <div style={{fontSize:11,color:'#92400E'}}>{fmtDate(p.created_at)}</div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontWeight:900,color:'#F2B705'}}>{fmtMoney(p.amount||15000)}</div>
            <div style={{fontSize:10,color:'#92400E'}}>{p.payment_method||'HALOPESA'}</div>
          </div>
        </div>)}
        <div style={{marginTop:10,fontSize:11,color:'#92400E',fontStyle:'italic'}}>👈 Nenda kwenye t('Malipo') kuthibitisha</div>
      </div>}

      {/* Churn Risk */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#C2412D',display:'flex',alignItems:'center',gap:6}}>⚠️ Churn Risk ({churnRisk.length})</h3>
        {churnRisk.slice(0,5).map(b=><div key={b.id} style={{padding:'8px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <div style={{fontWeight:700,fontSize:13}}>{b.name}</div>
            <div style={{fontSize:11,color:'#9AA5A0'}}>{b.email}</div>
          </div>
          <Badge color={b.risk==='high'?'#C2412D':b.risk==='medium'?'#F2B705':'#3B82F6'}>{b.daysSince} siku</Badge>
        </div>)}
        {!churnRisk.length&&<Empty icon="✅" text="Wateja wote wako active!"/>}
      </div>

      {/* Expiring Soon */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#F2B705'}}>⏳ Zinaisha Hivi Karibuni ({expiringBiz.length})</h3>
        {expiringBiz.slice(0,5).map(b=><div key={b.id} style={{padding:'8px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <div style={{fontWeight:700,fontSize:13}}>{b.name}</div>
            <div style={{fontSize:11,color:'#9AA5A0'}}>{b.phone||b.email}</div>
          </div>
          <Badge color={b.daysRemaining<=2?'#C2412D':'#F2B705'}>Siku {b.daysRemaining}</Badge>
        </div>)}
        {!expiringBiz.length&&<Empty icon="✅" text="Hakuna zinazoisha"/>}
      </div>

      {/* Supervisor Leaderboard with Tiers */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#0A6E47'}}>🏆 Mawakala — Madaraja</h3>
        {agentLeaderboard.slice(0,6).map((a,i)=><div key={a.id} style={{padding:'10px 0',borderBottom:'1px solid #F6F8F7',display:'flex',alignItems:'center',gap:8}}>
          <span style={{fontSize:22}}>{a.tier?.emoji||'⏳'}</span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontWeight:700,fontSize:13,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{a.agent_name}</div>
            <div style={{fontSize:11,color:'#5C6A62'}}>{a.activeClients} active / {a.clients} jumla</div>
          </div>
          <div style={{textAlign:'right'}}>
            <Badge color={a.tier?.color||'#9AA5A0'}>{a.tier?.name||'Bado'}</Badge>
            <div style={{fontSize:10,color:'#5C6A62',marginTop:2}}>{fmtMoney(a.tier?.bonus||0)}</div>
          </div>
        </div>)}
        {!agentLeaderboard.length&&<Empty icon="👥" text={t('Hakuna masupervaiza')}/>}
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#3B82F6'}}>🔐 Login za Hivi Karibuni</h3>
        {loginLogs.slice(0,8).map((l,i)=><div key={i} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',fontSize:12,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1}}>
            <span style={{fontWeight:600}}>{l.email?.slice(0,25)}</span>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:6}}>
            <Badge color={l.action==='login'?'#0A6E47':'#9AA5A0'}>{l.action}</Badge>
            <span style={{color:'#9AA5A0',fontSize:10}}>{fmtDate(l.created_at)}</span>
          </div>
        </div>)}
        {!loginLogs.length&&<Empty icon="🔐" text="Hakuna login bado"/>}
      </div>

      {/* Notifications */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#8B5CF6'}}>📢 Arifa za Mfumo ({notifications.length})</h3>
        {notifications.slice(0,6).map(n=><div key={n.id} style={{padding:'8px 0',borderBottom:'1px solid #F6F8F7',display:'flex',gap:8}}>
          <span style={{fontSize:18}}>{n.type==='danger'?'🚨':n.type==='warning'?'⚠️':n.type==='success'?'✅':'🏪'}</span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontWeight:700,fontSize:12,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{n.title}</div>
            <div style={{fontSize:11,color:'#9AA5A0'}}>{fmtDate(n.created_at)}</div>
          </div>
        </div>)}
        {!notifications.length&&<Empty icon="📢" text={t('Hakuna arifa')}/>}
      </div>
    </div>
  </div>;
}

// ===== STORES (with Customer Detail Card) =====
export function StoresPage(){
  const{t}=useLugha();
  const{businesses,suspendBiz,deleteBiz,updateBiz,updateSetting,settings,quickExtend,quickUpgrade,quickTransfer,deleteAllCustomerData,promoCodes,loginLogs,sales,products,employees,branches,supabase}=useApp();
  const[search,setSearch]=useState('');const[filter,setFilter]=useState('all');const[sortBy,setSortBy]=useState('recent');
  const[detail,setDetail]=useState(null);
  // Reset password state
  const[resetPass,setResetPass]=useState('');const[resetBusy,setResetBusy]=useState(false);const[resetMsg,setResetMsg]=useState(null);
  const[extendDays,setExtendDays]=useState('30');
  const[extendAmount,setExtendAmount]=useState('15000');
  const[extendMethod,setExtendMethod]=useState('HALOPESA');
  const[extendType,setExtendType]=useState('sale');
  const[extendNote,setExtendNote]=useState('');
  const[extending,setExtending]=useState(false);
  const[upgradePlan,setUpgradePlan]=useState('');
  const[transferCode,setTransferCode]=useState('');
  const[actionModal,setActionModal]=useState({type:null,biz:null});
  const[editForm,setEditForm]=useState({name:'',email:'',phone:'',owner_name:''});
  const[editBusy,setEditBusy]=useState(false);
  const[editMsg,setEditMsg]=useState(null);

  const getDaysLeftEarly=(b)=>{const end=b.token_active?b.token_expiry:b.trial_end;if(!end)return 0;return Math.max(0,Math.ceil((new Date(end)-new Date())/86400000))};
  const revenueOf=(bid)=>sales.filter(x=>x.business_id===bid).reduce((a,x)=>a+(x.total||0),0);
  let filtered=businesses.filter(b=>{
    if(search&&!b.name?.toLowerCase().includes(search.toLowerCase())&&!b.email?.toLowerCase().includes(search.toLowerCase())&&!(b.phone||'').includes(search))return false;
    if(filter==='active')return b.token_active&&!b.is_suspended;
    if(filter==='suspended')return b.is_suspended;
    if(filter==='trial')return!b.token_active&&!b.is_suspended;
    if(filter==='expiring')return!b.is_suspended&&getDaysLeftEarly(b)<=5;
    return true;
  });
  filtered=[...filtered].sort((a,b)=>{
    if(sortBy==='recent')return new Date(b.created_at||0)-new Date(a.created_at||0);
    if(sortBy==='name')return (a.name||'').localeCompare(b.name||'');
    if(sortBy==='expiring')return getDaysLeftEarly(a)-getDaysLeftEarly(b);
    if(sortBy==='revenue')return revenueOf(b.id)-revenueOf(a.id);
    return 0;
  });

  // ===== MUHTASARI WA AKAUNTI =====
  const summary=React.useMemo(()=>{
    const total=businesses.length;
    const active=businesses.filter(b=>b.token_active&&!b.is_suspended).length;
    const trial=businesses.filter(b=>!b.token_active&&!b.is_suspended).length;
    const suspended=businesses.filter(b=>b.is_suspended).length;
    const expiring=businesses.filter(b=>!b.is_suspended&&getDaysLeftEarly(b)<=5).length;
    const revenue=sales.reduce((a,s)=>a+(s.total||0),0);
    return{total,active,trial,suspended,expiring,revenue};
  },[businesses,sales]);

  // ===== RESET PASSWORD YA MTEJA =====
  const doResetPassword=async(biz)=>{
    if(!resetPass||resetPass.length<6){setResetMsg({ok:false,msg:'Password lazima iwe herufi 6 au zaidi.'});return;}
    setResetBusy(true);setResetMsg(null);
    try{
      const{d}=await ombiLaAdmin(supabase,{action:'set_password',target_email:(biz.email||'').trim().toLowerCase(),new_password:resetPass,business_id:biz.id});
      if(d.success)setResetMsg({ok:true,msg:`✅ Password imewekwa: "${resetPass}". Mpe mteja aingie nayo, kisha aibadilishe.`});
      else setResetMsg({ok:false,msg:'❌ '+(d.error||'Tatizo')});
    }catch(e){setResetMsg({ok:false,msg:'❌ Tatizo la mtandao.'});}
    setResetBusy(false);
  };

  const isBranchOn=(bid)=>settings[`branch_biz_${bid}`]==='true';
  const toggleBranch=async(bid)=>{
    const k=`branch_biz_${bid}`;
    const newVal=settings[k]==='true'?'false':'true';
    // Hifadhi kwenye settings (kwa admin) NA businesses table (kwa office user)
    await Promise.all([
      updateSetting(k,newVal),
      updateBiz(bid,{branch_enabled:newVal==='true'}),
    ]);
  };
  const isWholesaleOn=(bid)=>settings[`wholesale_biz_${bid}`]==='true';
  const toggleWholesale=async(bid)=>{
    const k=`wholesale_biz_${bid}`;
    const newVal=settings[k]==='true'?'false':'true';
    await Promise.all([
      updateSetting(k,newVal),
      updateBiz(bid,{wholesale_enabled:newVal==='true'}),
    ]);
  };
  // ===== HUDUMA YA UWAKALA =====
  // Usajili wake ni WAKE PEKEE — 18,300 peke yake, 13,000 kwa aliye na duka; hauhusiani na
  // 15,000 ya duka. Admin anawasha, mteja analipa, vipengele vinatokea.
  const isWakalaOn=(bid)=>!!businesses.find(x=>x.id===bid)?.wakala_enabled;
  const wakalaDays=(bid)=>{
    const o=businesses.find(x=>x.id===bid);
    if(!o?.wakala_paid_until)return null;
    return Math.ceil((new Date(o.wakala_paid_until)-new Date())/86400000);
  };
  // Kosa LAZIMA lionekane. Kimya kimya ni hatari: skrini inasema
  // IMEWASHWA wakati database haijahifadhi chochote.
  const toggleWakala=async(bid)=>{
    const r=await updateBiz(bid,{wakala_enabled:!isWakalaOn(bid)});
    if(r&&r.success===false)alert('⚠️ '+(r.error||'Imeshindwa kubadilisha'));
  };
  const extendWakala=async(bid,days=30)=>{
    const o=businesses.find(x=>x.id===bid);
    const base=o?.wakala_paid_until&&new Date(o.wakala_paid_until)>new Date()
      ?new Date(o.wakala_paid_until):new Date();
    base.setDate(base.getDate()+days);
    const r=await updateBiz(bid,{wakala_enabled:true,wakala_paid_until:base.toISOString()});
    if(r&&r.success===false)alert('⚠️ '+(r.error||t('Imeshindwa kuongeza siku')));
    else alert(`✅ Uwakala umeongezewa siku ${days}.`);
  };

  const getDaysLeft=(b)=>{const end=b.token_active?b.token_expiry:b.trial_end;if(!end)return 0;return Math.max(0,Math.ceil((new Date(end)-new Date())/86400000))};
  const getBizStats=(bid)=>{
    const p=products.filter(x=>x.business_id===bid).length;
    const s=sales.filter(x=>x.business_id===bid);
    const rev=s.reduce((a,x)=>a+x.total,0);
    const emp=employees.filter(x=>x.business_id===bid).length;
    const br=branches.filter(x=>x.business_id===bid).length;
    const lastLogin=loginLogs.filter(l=>l.email===businesses.find(x=>x.id===bid)?.email).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at))[0];
    return{products:p,sales:s.length,revenue:rev,employees:emp,branches:br,lastLogin:lastLogin?.created_at};
  };

  return <div className="page-enter">
    {/* HEADER */}
    <div style={{marginBottom:14}}>
      <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>👥 Usimamizi wa Akaunti za Wateja</h2>
      <p style={{fontSize:12,color:'#5C6A62',margin:0}}>Tatua changamoto zote za akaunti — siku, plan, email, password, na zaidi — mahali pamoja.</p>
    </div>

    {/* MUHTASARI (KPIs) */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(120px,100%),1fr))',gap:10,marginBottom:14}}>
      {[
        {l:'👥 Wateja Wote',v:summary.total,c:'#0A6E47',f:'all'},
        {l:'✅ Active',v:summary.active,c:'#0A6E47',f:'active'},
        {l:'🕒 Trial',v:summary.trial,c:'#F2B705',f:'trial'},
        {l:'⛔ Suspended',v:summary.suspended,c:'#C2412D',f:'suspended'},
        {l:'⏳ Zinaisha (≤5)',v:summary.expiring,c:'#EA580C',f:'expiring'},
      ].map(k=>(
        <button key={k.l} onClick={()=>setFilter(k.f)} className="card" style={{padding:13,textAlign:'left',cursor:'pointer',border:filter===k.f?`2px solid ${k.c}`:'1px solid #D6E2DB',background:filter===k.f?`${k.c}0A`:'#fff'}}>
          <div style={{fontSize:10.5,color:'#9AA5A0',fontWeight:700,marginBottom:4}}>{k.l}</div>
          <div style={{fontSize:20,fontWeight:900,color:k.c}}>{k.v}</div>
        </button>
      ))}
      <div className="card" style={{padding:13}}>
        <div style={{fontSize:10.5,color:'#9AA5A0',fontWeight:700,marginBottom:4}}>💰 Mapato ya Wateja</div>
        <div style={{fontSize:15,fontWeight:900,color:'#3B82F6'}}>TZS {summary.revenue.toLocaleString()}</div>
      </div>
    </div>

    {/* Search & Filter & Sort */}
    <div className="card" style={{marginBottom:16}}>
      <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8,alignItems:'center'}}>
        <h3 style={{fontSize:15,fontWeight:700,margin:0}}>Orodha ({filtered.length})</h3>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <div style={{position:'relative'}}><span style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'#9AA5A0'}}>{IC.find}</span>
            <input placeholder={t('Tafuta jina, email, simu...')} value={search} onChange={e=>setSearch(e.target.value)} style={{padding:'8px 8px 8px 34px',borderRadius:8,border:'1px solid #D6E2DB',fontSize:13,outline:'none',width:200}}/></div>
          <Sel options={[{value:'all',label:'Zote'},{value:'active',label:'Active'},{value:'trial',label:'Trial'},{value:'suspended',label:'Suspended'},{value:'expiring',label:'Zinaisha'}]} value={filter} onChange={e=>setFilter(e.target.value)}/>
          <Sel options={[{value:'recent',label:'📅 Mpya'},{value:'expiring',label:'⏳ Zinaisha'},{value:'revenue',label:'💰 Mapato'},{value:'name',label:'🔤 Jina'}]} value={sortBy} onChange={e=>setSortBy(e.target.value)}/>
        </div>
      </div>
    </div>

    {/* Customer Cards */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(340px,100%),1fr))',gap:14}}>
      {filtered.map(b=>{const dl=getDaysLeft(b);const st=getBizStats(b.id);
        return <div key={b.id} className="card" style={{border:b.is_suspended?'2px solid #F0D9D4':b.token_active?'1px solid #C2DED1':'1px solid #F2D98B',cursor:'pointer'}} onClick={()=>setDetail(b)}>
          {/* Header */}
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{width:44,height:44,borderRadius:12,background:b.token_active?'#E6F2EC':b.is_suspended?'#FBECE9':'#FFF8E6',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>🏪</div>
              <div>
                <div style={{fontWeight:800,fontSize:15}}>{b.name}</div>
                <div style={{fontSize:12,color:'#5C6A62'}}>{b.email}</div>
                {b.phone&&<div style={{fontSize:11,color:'#9AA5A0'}}>{b.phone}</div>}
              </div>
            </div>
            <Badge color={b.token_active?'#0A6E47':b.is_suspended?'#C2412D':'#F2B705'}>{b.token_active?'Active':b.is_suspended?'Suspended':'Trial'}</Badge>
          </div>

          {/* Stats Grid */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:6,marginBottom:10}}>
            <div style={{background:'#F6F8F7',borderRadius:8,padding:'6px 8px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>Plan</div>
              <div style={{fontWeight:700,fontSize:13,color:'#8B5CF6'}}>{(b.plan||'trial').toUpperCase()}</div>
            </div>
            <div style={{background:'#F6F8F7',borderRadius:8,padding:'6px 8px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>{t('Siku')}</div>
              <div style={{fontWeight:700,fontSize:13,color:dl<=3?'#C2412D':dl<=7?'#F2B705':'#0A6E47'}}>{dl}</div>
            </div>
            <div style={{background:'#F6F8F7',borderRadius:8,padding:'6px 8px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>{t('Mauzo')}</div>
              <div style={{fontWeight:700,fontSize:13}}>{st.sales}</div>
            </div>
          </div>

          {/* Quick Info */}
          <div style={{fontSize:11,color:'#5C6A62',display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:4}}>
            <span>📅 {fmtDate(b.created_at)}</span>
            <span>📦 {st.products} bidhaa</span>
            <span>👥 {st.employees} staff</span>
          </div>

          {/* Quick Actions */}
          <div style={{display:'flex',gap:4,marginTop:10,flexWrap:'wrap'}} onClick={e=>e.stopPropagation()}>
            <button onClick={(e)=>{e.stopPropagation();setActionModal({type:'extend',biz:b})}} style={{padding:'5px 8px',fontSize:10,borderRadius:6,border:'1px solid #C2DED1',background:'#E6F2EC',color:'#15803D',fontWeight:700,cursor:'pointer'}}>+Siku</button>
            <button onClick={(e)=>{e.stopPropagation();setEditForm({name:b.name||'',email:b.email||'',phone:b.phone||'',owner_name:b.owner_name||''});setActionModal({type:'edit',biz:b})}} style={{padding:'5px 8px',fontSize:10,borderRadius:6,border:'1px solid #F2D98B',background:'#FFF8E6',color:'#B45309',fontWeight:700,cursor:'pointer'}}>✏️Edit</button>
            <button onClick={()=>{setUpgradePlan(b.plan||'basic');setActionModal({type:'upgrade',biz:b})}} style={{padding:'5px 8px',fontSize:10,borderRadius:6,border:'1px solid #C4B5FD',background:'#F5F3FF',color:'#7C3AED',fontWeight:700,cursor:'pointer'}}>⬆Plan</button>
            <button onClick={(e)=>{e.stopPropagation();toggleBranch(b.id)}} style={{padding:'5px 10px',fontSize:10,borderRadius:6,border:isBranchOn(b.id)?'1.5px solid #0A6E47':'1.5px solid #D6E2DB',background:isBranchOn(b.id)?'#E6F2EC':'#fff',color:isBranchOn(b.id)?'#0A6E47':'#9AA5A0',fontWeight:800,cursor:'pointer',display:'flex',alignItems:'center',gap:3}}>
              {isBranchOn(b.id)?<>🏪 Matawi: <span style={{color:'#16A34A'}}>ON</span></>:<>🏪 Matawi: <span>OFF</span></>}
            </button>
            <button onClick={(e)=>{e.stopPropagation();toggleWholesale(b.id)}} style={{padding:'5px 10px',fontSize:10,borderRadius:6,border:isWholesaleOn(b.id)?'1.5px solid #C2410C':'1.5px solid #D6E2DB',background:isWholesaleOn(b.id)?'#FFF8E6':'#fff',color:isWholesaleOn(b.id)?'#C2410C':'#9AA5A0',fontWeight:800,cursor:'pointer',display:'flex',alignItems:'center',gap:3}}>
              {isWholesaleOn(b.id)?<>🏷️ Jumla: <span style={{color:'#16A34A'}}>ON</span></>:<>🏷️ Jumla: <span>OFF</span></>}
            </button>
            {b.akaunti_aina==='uwakala'&&<span style={{padding:'5px 10px',fontSize:10,borderRadius:6,border:'1.5px solid #F2B705',background:'#FFF8E6',color:'#7A5B00',fontWeight:800}}>
              📲 UWAKALA PEKEE
            </span>}
            {isWakalaOn(b.id)&&<span style={{padding:'5px 10px',fontSize:10,borderRadius:6,border:'1.5px solid #0A6E47',background:'#E6F2EC',color:'#0A6E47',fontWeight:800}}>
              📲 Uwakala: {wakalaDays(b.id)>0?`siku ${wakalaDays(b.id)}`:'HAJALIPA'}
            </span>}
            <Btn v={b.is_suspended?'primary':'warning'} style={{padding:'5px 8px',fontSize:10}} onClick={()=>suspendBiz(b.id,!b.is_suspended)}>{b.is_suspended?'Fungua':'Funga'}</Btn>
          </div>
        </div>;
      })}
    </div>
    {!filtered.length&&<Empty icon="🏪" text={t('Hakuna')}/>}

    {/* ===== CUSTOMER DETAIL MODAL ===== */}
    <Modal open={!!detail} onClose={()=>setDetail(null)} title={`📋 ${detail?.name||''}`} wide>
      {detail&&(()=>{const dl=getDaysLeft(detail);const st=getBizStats(detail.id);const supervisor=promoCodes.find(p=>p.code===detail.promo_code);
        return <>
          {/* Status Banner */}
          <div style={{background:detail.token_active?'#E6F2EC':detail.is_suspended?'#FBECE9':'#FFF8E6',borderRadius:12,padding:'12px 16px',marginBottom:16,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div>
              <Badge color={detail.token_active?'#0A6E47':detail.is_suspended?'#C2412D':'#F2B705'}>{detail.token_active?'ACTIVE':detail.is_suspended?'SUSPENDED':'TRIAL'}</Badge>
              <span style={{marginLeft:8,fontWeight:700,color:dl<=3?'#C2412D':'#17231D'}}>Siku {dl} zimebaki</span>
            </div>
            <span style={{fontWeight:800,color:'#8B5CF6',fontSize:16}}>{(detail.plan||'trial').toUpperCase()}</span>
          </div>

          {/* Contact Info */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}}>
            <div style={{background:'#F6F8F7',borderRadius:10,padding:12}}>
              <div style={{fontSize:11,color:'#9AA5A0',fontWeight:600,marginBottom:6}}>{t('TAARIFA')}</div>
              <div style={{fontSize:13,marginBottom:4}}>📧 {detail.email}</div>
              {detail.phone&&<div style={{fontSize:13,marginBottom:4}}>📱 {detail.phone}</div>}
              <div style={{fontSize:13,marginBottom:4}}>📅 Alisajili: {fmtDate(detail.created_at)}</div>
              {supervisor&&<div style={{fontSize:13}}>👤 Supervisor: {supervisor.agent_name} ({supervisor.code})</div>}
            </div>
            <div style={{background:'#F6F8F7',borderRadius:10,padding:12}}>
              <div style={{fontSize:11,color:'#9AA5A0',fontWeight:600,marginBottom:6}}>TAKWIMU</div>
              <div style={{fontSize:13,marginBottom:4}}>📦 Bidhaa: <b>{st.products}</b></div>
              <div style={{fontSize:13,marginBottom:4}}>🛒 Mauzo: <b>{st.sales}</b></div>
              <div style={{fontSize:13,marginBottom:4}}>💰 Mapato: <b>TZS {st.revenue.toLocaleString()}</b></div>
              <div style={{fontSize:13,marginBottom:4}}>👥 Staff: <b>{st.employees}</b> | 🏪 Matawi: <b>{st.branches}</b></div>
              {st.lastLogin&&<div style={{fontSize:13}}>🔑 Login: {fmtDate(st.lastLogin)}</div>}
            </div>
          </div>

          {/* === FEATURES MAALUM === */}
          <div style={{marginBottom:16}}>
            <div style={{fontSize:13,fontWeight:700,color:'#475569',marginBottom:8}}>⚙️ Features Maalum</div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {/* Wholesale Toggle */}
              <div style={{background:isWholesaleOn(detail.id)?'#FFF8E6':'#F6F8F7',border:isWholesaleOn(detail.id)?'1.5px solid #C2410C':'1.5px solid #D6E2DB',borderRadius:12,padding:'12px 16px',flex:1,minWidth:160}}>
                <div style={{fontSize:11,fontWeight:700,color:'#5C6A62',marginBottom:4}}>🏷️ BEI YA JUMLA</div>
                <div style={{fontSize:12,color:'#5C6A62',marginBottom:10}}>Mteja aweze kuuza kwa bei ya jumla na rejareja</div>
                <button onClick={()=>toggleWholesale(detail.id)} style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'none',background:isWholesaleOn(detail.id)?'#C2410C':'#0A6E47',color:'#fff',fontWeight:800,fontSize:12,cursor:'pointer'}}>
                  {isWholesaleOn(detail.id)?'✅ IMEWASHWA — Zima':'❌ IMEZIMWA — Washa'}
                </button>
              </div>
              {/* Uwakala Toggle — usajili wake ni tofauti na wa duka */}
              <div style={{background:isWakalaOn(detail.id)?'#E6F2EC':'#F6F8F7',border:isWakalaOn(detail.id)?'1.5px solid #0A6E47':'1.5px solid #D6E2DB',borderRadius:12,padding:'12px 16px',flex:1,minWidth:200}}>
                <div style={{fontSize:11,fontWeight:700,color:'#5C6A62',marginBottom:4}}>📲 HUDUMA YA UWAKALA</div>
                <div style={{fontSize:12,color:'#5C6A62',marginBottom:8}}>{t('Kutuma na kutoa pesa.')}<b>{detail.akaunti_aina==='uwakala'?'TZS 18,300':'TZS 13,000'}/mwezi</b> — hauhusiani na malipo ya duka.
                </div>
                {isWakalaOn(detail.id)&&<div style={{fontSize:11.5,fontWeight:800,marginBottom:8,color:wakalaDays(detail.id)===null?'#C2412D':wakalaDays(detail.id)<=5?'#B45309':'#0A6E47'}}>
                  {wakalaDays(detail.id)===null?'⚠️ Hajalipa kabisa'
                    :wakalaDays(detail.id)>0?`✅ Siku ${wakalaDays(detail.id)} zimebaki`
                    :`⏰ Imeisha siku ${Math.abs(wakalaDays(detail.id))} zilizopita`}
                </div>}
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  <button onClick={()=>toggleWakala(detail.id)} style={{flex:'1 1 110px',padding:'8px 10px',borderRadius:8,border:'none',background:isWakalaOn(detail.id)?'#C2412D':'#0A6E47',color:'#fff',fontWeight:800,fontSize:11.5,cursor:'pointer'}}>
                    {isWakalaOn(detail.id)?'Zima huduma':'Washa huduma'}
                  </button>
                  {isWakalaOn(detail.id)&&<button onClick={()=>extendWakala(detail.id,30)} style={{flex:'1 1 100px',padding:'8px 10px',borderRadius:8,border:'1.5px solid #0A6E47',background:'#fff',color:'#0A6E47',fontWeight:800,fontSize:11.5,cursor:'pointer'}}>
                    +30 siku (amelipa)
                  </button>}
                </div>
              </div>
              {/* Branch Toggle */}
              <div style={{background:isBranchOn(detail.id)?'#E6F2EC':'#F6F8F7',border:isBranchOn(detail.id)?'1.5px solid #0A6E47':'1.5px solid #D6E2DB',borderRadius:12,padding:'12px 16px',flex:1,minWidth:160}}>
                <div style={{fontSize:11,fontWeight:700,color:'#5C6A62',marginBottom:4}}>🏪 MATAWI</div>
                <div style={{fontSize:12,color:'#5C6A62',marginBottom:10}}>{t('Mteja aweze kusimamia matawi mengi')}</div>
                <button onClick={()=>toggleBranch(detail.id)} style={{width:'100%',padding:'8px 12px',borderRadius:8,border:'none',background:isBranchOn(detail.id)?'#0A6E47':'#5C6A62',color:'#fff',fontWeight:800,fontSize:12,cursor:'pointer'}}>
                  {isBranchOn(detail.id)?'✅ IMEWASHWA — Zima':'❌ IMEZIMWA — Washa'}
                </button>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div style={{fontSize:13,fontWeight:700,color:'#475569',marginBottom:8}}>{t('Vitendo vya Haraka')}</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(140px,100%),1fr))',gap:8,marginBottom:16}}>
            <button onClick={()=>{setDetail(null);setActionModal({type:'extend',biz:detail})}} style={{padding:'12px',borderRadius:10,border:'1px solid #C2DED1',background:'#E6F2EC',color:'#15803D',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>⏳ Ongeza Siku</button>
            <button onClick={()=>{setEditForm({name:detail.name||'',email:detail.email||'',phone:detail.phone||'',owner_name:detail.owner_name||''});setDetail(null);setActionModal({type:'edit',biz:detail})}} style={{padding:'12px',borderRadius:10,border:'1px solid #F2D98B',background:'#FFF8E6',color:'#B45309',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>✏️ Hariri Taarifa</button>
            <button onClick={()=>{setResetPass('');setResetMsg(null);setDetail(null);setActionModal({type:'reset',biz:detail})}} style={{padding:'12px',borderRadius:10,border:'1px solid #FBCFE8',background:'#FDF2F8',color:'#BE185D',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>🔑 Reset Password</button>
            <button onClick={()=>{setUpgradePlan(detail.plan||'basic');setDetail(null);setActionModal({type:'upgrade',biz:detail})}} style={{padding:'12px',borderRadius:10,border:'1px solid #C4B5FD',background:'#F5F3FF',color:'#7C3AED',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>⬆️ Upgrade Plan</button>
            <button onClick={()=>{setDetail(null);setActionModal({type:'transfer',biz:detail})}} style={{padding:'12px',borderRadius:10,border:'1px solid #93C5FD',background:'#EFF6FF',color:'#2563EB',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>🔄 Hamisha Supervisor</button>
            <button onClick={()=>suspendBiz(detail.id,!detail.is_suspended)} style={{padding:'12px',borderRadius:10,border:'1px solid #F2D98B',background:'#FFF8E6',color:'#92400E',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>{detail.is_suspended?'✅ Fungua':'⛔ Suspend'}</button>
            {detail.phone&&<a href={`https://wa.me/${detail.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" style={{padding:'12px',borderRadius:10,border:'1px solid #C2DED1',background:'#E6F2EC',color:'#15803D',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center',textDecoration:'none'}}>💬 WhatsApp</a>}
            <button onClick={()=>{if(window.confirm(`⚠️ HATARI! Futa data ZOTE za "${detail.name}"? Hii haiwezi kurudishwa!`)){deleteAllCustomerData(detail.id);setDetail(null)}}} style={{padding:'12px',borderRadius:10,border:'1px solid #F0D9D4',background:'#FBECE9',color:'#B91C1C',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'center'}}>🗑️ Futa Data (GDPR)</button>
          </div>
        </>;
      })()}
    </Modal>

    {/* ===== EXTEND MODAL ===== */}
    <Modal open={actionModal.type==='extend'} onClose={()=>setActionModal({type:null,biz:null})} title={`⏳ Ongeza Siku — ${actionModal.biz?.name||''}`}>
      <div style={{background:'#E6F2EC',borderRadius:10,padding:12,marginBottom:14,textAlign:'center'}}>
        <div style={{fontSize:12,color:'#15803D'}}>{t('Siku zilizobaki sasa')}</div>
        <div style={{fontSize:28,fontWeight:900,color:'#0A6E47'}}>{actionModal.biz?getDaysLeft(actionModal.biz):0}</div>
        <div style={{fontSize:11,color:'#5C6A62',marginTop:2}}>{t('Baada ya kuongeza:')}<b style={{color:'#0A6E47'}}>{(actionModal.biz?getDaysLeft(actionModal.biz):0)+(+extendDays||0)} siku</b></div>
      </div>

      <Input label={t('Ongeza siku ngapi?')} type="number" value={extendDays} onChange={e=>setExtendDays(e.target.value)}/>
      <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
        {[7,14,30,60,90,365].map(d=><button key={d} onClick={()=>setExtendDays(String(d))} style={{padding:'6px 14px',borderRadius:8,border:extendDays===String(d)?'2px solid #0A6E47':'1px solid #D6E2DB',background:extendDays===String(d)?'#E6F2EC':'#fff',fontWeight:600,fontSize:12,cursor:'pointer',color:extendDays===String(d)?'#0A6E47':'#5C6A62'}}>{d}</button>)}
      </div>

      {/* AINA YA MUAMALA */}
      <label style={{fontSize:12,fontWeight:600,color:'#475569',display:'block',marginBottom:6}}>{t('Aina ya Muamala')}</label>
      <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
        {[
          {v:'sale',l:'💰 Mauzo',c:'#0A6E47',d:t('Mteja amelipa')},
          {v:'gift',l:'🎁 Zawadi',c:'#8B5CF6',d:t('Bure')},
          {v:'compensation',l:'🔧 Fidia',c:'#EA580C',d:t('Tatizo la mfumo')},
        ].map(kpz=>(
          <button key={kpz.v} onClick={()=>{setExtendType(kpz.v);if(kpz.v!=='sale')setExtendAmount('0');else setExtendAmount('15000')}} style={{
            flex:1,minWidth:95,padding:'9px 8px',borderRadius:9,cursor:'pointer',
            border:extendType===kpz.v?`2px solid ${kpz.c}`:'1.5px solid #D6E2DB',
            background:extendType===kpz.v?`${kpz.c}0A`:'#fff',
          }}>
            <div style={{fontSize:12,fontWeight:700,color:extendType===kpz.v?kpz.c:'#5C6A62'}}>{kpz.l}</div>
            <div style={{fontSize:9.5,color:'#9AA5A0',marginTop:1}}>{kpz.d}</div>
          </button>
        ))}
      </div>

      {/* KIASI (kwa mauzo pekee) */}
      {extendType==='sale'&&<>
        <Input label={t('Kiasi alicholipa (TZS)')} type="number" value={extendAmount} onChange={e=>setExtendAmount(e.target.value)}/>
        <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
          {[15000,25000,30000,50000,75000].map(a=><button key={a} onClick={()=>setExtendAmount(String(a))} style={{padding:'6px 12px',borderRadius:8,border:extendAmount===String(a)?'2px solid #0A6E47':'1px solid #D6E2DB',background:extendAmount===String(a)?'#E6F2EC':'#fff',fontWeight:600,fontSize:11.5,cursor:'pointer',color:extendAmount===String(a)?'#0A6E47':'#5C6A62'}}>{a.toLocaleString()}</button>)}
        </div>

        <Sel label={t('Njia ya Malipo')} value={extendMethod} onChange={e=>setExtendMethod(e.target.value)} options={[
          {value:'HALOPESA',label:'HALOPESA'},
          {value:'M-PESA',label:'M-Pesa'},
          {value:'TIGO PESA',label:'Tigo Pesa'},
          {value:'AIRTEL MONEY',label:'Airtel Money'},
          {value:'CASH',label:'Cash (Mkononi)'},
          {value:'BANK',label:'Benki'},
        ]}/>
      </>}

      <Input label={t('Maelezo (si lazima)')} value={extendNote} onChange={e=>setExtendNote(e.target.value)} placeholder={t('Mfano: Namba ya risiti...')}/>

      {/* Muhtasari */}
      <div style={{padding:'11px 13px',background:extendType==='sale'?'#E6F2EC':'#F6F8F7',border:`1px solid ${extendType==='sale'?'#C2DED1':'#D6E2DB'}`,borderRadius:10,marginBottom:12,fontSize:12.5}}>
        {extendType==='sale'
          ? <span style={{color:'#15803D'}}>💰 Mapato: <b>TZS {(+extendAmount||0).toLocaleString()}</b> • Siku {extendDays} • {extendMethod}</span>
          : extendType==='gift'
          ? <span style={{color:'#7C3AED'}}>🎁 Zawadi — haitahesabiwa kwenye mapato</span>
          : <span style={{color:'#9A3412'}}>🔧 Fidia — haitahesabiwa kwenye mapato</span>}
      </div>

      <Btn onClick={async()=>{
        if(extendType==='sale'&&(!extendAmount||+extendAmount<=0))return alert(t('Weka kiasi alicholipa!'));
        setExtending(true);
        await quickExtend(actionModal.biz.id,+extendDays,{
          amount:extendType==='sale'?+extendAmount:0,
          method:extendType==='sale'?extendMethod:null,
          type:extendType,
          note:extendNote,
        });
        setExtending(false);
        alert(`✅ Siku ${extendDays} zimeongezwa kwa ${actionModal.biz.name}!${extendType==='sale'?`\n💰 Mapato: TZS ${(+extendAmount).toLocaleString()}`:''}`);
        setActionModal({type:null,biz:null});setExtendNote('');
      }} disabled={extending} style={{width:'100%',justifyContent:'center'}}>
        {extending?'Inaongeza...':`✅ Ongeza Siku ${extendDays}`}
      </Btn>
    </Modal>

    {/* ===== UPGRADE MODAL ===== */}
    <Modal open={actionModal.type==='upgrade'} onClose={()=>setActionModal({type:null,biz:null})} title={`⬆️ Upgrade — ${actionModal.biz?.name||''}`}>
      <div style={{background:'#F5F3FF',borderRadius:10,padding:12,marginBottom:14,textAlign:'center'}}>
        <div style={{fontSize:12,color:'#7C3AED'}}>{t('Plan ya sasa')}</div>
        <div style={{fontSize:22,fontWeight:900,color:'#8B5CF6'}}>{(actionModal.biz?.plan||'trial').toUpperCase()}</div>
      </div>
      <Sel label={t('Plan Mpya')} value={upgradePlan} onChange={e=>setUpgradePlan(e.target.value)} options={[{value:'trial',label:'Trial'},...PLAN_LIST.map(p=>({value:p.id,label:`${p.icon} ${p.name}`}))]}/>
      <Btn onClick={async()=>{await quickUpgrade(actionModal.biz.id,upgradePlan);alert(`${actionModal.biz.name} → ${upgradePlan.toUpperCase()}!`);setActionModal({type:null,biz:null})}} style={{width:'100%',justifyContent:'center',marginTop:8}}>⬆️ Badilisha Plan</Btn>
    </Modal>

    {/* ===== TRANSFER MODAL ===== */}
    <Modal open={actionModal.type==='transfer'} onClose={()=>setActionModal({type:null,biz:null})} title={`🔄 Hamisha — ${actionModal.biz?.name||''}`}>
      <div style={{fontSize:13,color:'#5C6A62',marginBottom:12}}>{t('Supervisor wa sasa:')}<b>{actionModal.biz?.promo_code||t('Hakuna')}</b></div>
      <Sel label={t('Supervisor Mpya')} value={transferCode} onChange={e=>setTransferCode(e.target.value)} options={[{value:'',label:'— Ondoa Supervisor —'},...promoCodes.map(p=>({value:p.code,label:`${p.agent_name} (${p.code})`}))]}/>
      <Btn onClick={async()=>{await quickTransfer(actionModal.biz.id,transferCode);alert('Imehamishwa!');setActionModal({type:null,biz:null})}} style={{width:'100%',justifyContent:'center',marginTop:8}}>🔄 Hamisha</Btn>
    </Modal>

    {/* ===== EDIT CUSTOMER MODAL ===== */}
    <Modal open={actionModal.type==='edit'} onClose={()=>{setActionModal({type:null,biz:null});setEditMsg(null)}} title={`✏️ Hariri Taarifa — ${actionModal.biz?.name||''}`} wide>
      <div style={{background:'#EFF6FF',borderRadius:10,padding:'10px 14px',marginBottom:14,fontSize:12,color:'#1E40AF'}}>
        💡 Tumia kipengele hiki kubadilisha taarifa za mteja akipoteza simu, kubadilisha email, au kurekebisha jina la biashara.
      </div>
      
      {editMsg&&<div style={{background:editMsg.ok?'#E6F2EC':'#FBECE9',color:editMsg.ok?'#15803D':'#B91C1C',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:`4px solid ${editMsg.ok?'#0A6E47':'#C2412D'}`}}>{editMsg.msg}</div>}
      
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
        <Input label={t('Jina la Biashara')} placeholder={t('Mf: Duka la Rehema')} value={editForm.name} onChange={e=>setEditForm(p=>({...p,name:e.target.value}))}/>
        <Input label={t('Jina la Mmiliki')} placeholder="Mf: Asha Hassan" value={editForm.owner_name} onChange={e=>setEditForm(p=>({...p,owner_name:e.target.value}))}/>
        <Input label="Email" type="email" placeholder="email@mfano.com" value={editForm.email} onChange={e=>setEditForm(p=>({...p,email:e.target.value}))}/>
        <Input label="📱 Namba ya Simu" placeholder="07XXXXXXXX" value={editForm.phone} onChange={e=>setEditForm(p=>({...p,phone:e.target.value}))}/>
      </div>
      
      <div style={{background:'#FFF8E6',borderRadius:10,padding:'10px 14px',marginTop:8,fontSize:11,color:'#92400E',borderLeft:'4px solid #F2B705'}}>
        ⚠️ <b>Onyo:</b> Ukibadilisha email, mteja ataweza kuingia kwa email mpya mara moja. Hakikisha email ni sahihi kabla ya kuhifadhi.
      </div>
      
      <button onClick={async()=>{
        if(!editForm.name&&!editForm.email&&!editForm.phone&&!editForm.owner_name){
          setEditMsg({ok:false,msg:'Jaza angalau sehemu moja!'});return;
        }
        setEditBusy(true);setEditMsg(null);

        // ===== EMAIL: badilisha kwenye Supabase Auth kwanza (ili aweze kuingia) =====
        const newEmailClean=editForm.email?editForm.email.trim().toLowerCase():'';
        const oldEmail=(actionModal.biz?.email||'').trim().toLowerCase();
        if(newEmailClean&&newEmailClean!==oldEmail){
          try{
            const{d}=await ombiLaAdmin(supabase,{old_email:oldEmail,new_email:newEmailClean,business_id:actionModal.biz.id});
            if(!d.success){
              setEditMsg({ok:false,msg:'❌ Email haikubadilishwa: '+(d.error||'Tatizo')});
              setEditBusy(false);return;
            }
          }catch(e){
            setEditMsg({ok:false,msg:'❌ Tatizo la mtandao wakati wa kubadilisha email.'});
            setEditBusy(false);return;
          }
        }

        const updates={};
        if(editForm.name)updates.name=editForm.name.trim();
        if(newEmailClean)updates.email=newEmailClean;
        if(editForm.phone)updates.phone=editForm.phone.trim();
        if(editForm.owner_name)updates.owner_name=editForm.owner_name.trim();
        const result=await updateBiz(actionModal.biz.id,updates);
        if(result.success){
          setEditMsg({ok:true,msg:'✅ Taarifa zimebadilishwa!'+(newEmailClean&&newEmailClean!==oldEmail?' Mteja anaweza kuingia kwa email mpya.':'')});
          setTimeout(()=>{setActionModal({type:null,biz:null});setEditMsg(null);setEditForm({name:'',email:'',phone:'',owner_name:''})},2500);
        }else{
          setEditMsg({ok:false,msg:'❌ Tatizo: '+result.error});
        }
        setEditBusy(false);
      }} disabled={editBusy} style={{width:'100%',marginTop:14,padding:14,background:editBusy?'#86EFAC':'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:14,cursor:editBusy?'wait':'pointer',boxShadow:'0 4px 15px rgba(11,122,59,0.3)'}}>
        {editBusy?'⏳ Inahifadhi...':'✅ Hifadhi Mabadiliko'}
      </button>
    </Modal>

    {/* ===== RESET PASSWORD MODAL ===== */}
    <Modal open={actionModal.type==='reset'} onClose={()=>{setActionModal({type:null,biz:null});setResetMsg(null);setResetPass('')}} title={`🔑 Reset Password — ${actionModal.biz?.name||''}`}>
      <div style={{background:'#FDF2F8',borderRadius:10,padding:'10px 14px',marginBottom:14,fontSize:12.5,color:'#9D174D'}}>
        💡 Tumia hii mteja akisahau password. Weka password mpya ya muda, mpe mteja aingie nayo, kisha aibadilishe mwenyewe.
      </div>
      <div style={{fontSize:13,color:'#5C6A62',marginBottom:10}}>📧 Email ya mteja: <b>{actionModal.biz?.email}</b></div>

      {resetMsg&&<div style={{background:resetMsg.ok?'#E6F2EC':'#FBECE9',color:resetMsg.ok?'#15803D':'#B91C1C',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:`4px solid ${resetMsg.ok?'#0A6E47':'#C2412D'}`}}>{resetMsg.msg}</div>}

      <Input label={t('Password Mpya (herufi 6+)')} value={resetPass} onChange={e=>setResetPass(e.target.value)} placeholder="Mf: Duka2026"/>
      <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
        {['Duka1234','Pesa2026','Mteja123'].map(p=><button key={p} onClick={()=>setResetPass(p)} style={{padding:'6px 12px',borderRadius:8,border:'1px solid #D6E2DB',background:'#fff',fontWeight:600,fontSize:12,cursor:'pointer',color:'#5C6A62'}}>{p}</button>)}
        <button onClick={()=>setResetPass('DL'+Math.random().toString(36).slice(2,8))} style={{padding:'6px 12px',borderRadius:8,border:'1px solid #C2DED1',background:'#E6F2EC',fontWeight:700,fontSize:12,cursor:'pointer',color:'#0A6E47'}}>🎲 Tengeneza</button>
      </div>

      <button onClick={()=>doResetPassword(actionModal.biz)} disabled={resetBusy} style={{width:'100%',padding:14,borderRadius:12,border:'none',background:resetBusy?'#F9A8D4':'#BE185D',color:'#fff',fontWeight:800,fontSize:14,cursor:resetBusy?'wait':'pointer'}}>
        {resetBusy?'⏳ Inaweka...':'🔑 Weka Password Mpya'}
      </button>
    </Modal>
  </div>;
}

// ===== TOKENS =====
export function TokensPage(){
  const{t}=useLugha();
  const{tokens,genToken,partners,businesses,paymentRequests,user}=useApp();
  const[days,setDays]=useState('30');const[plan,setPlan]=useState('basic');
  const[assignTo,setAssignTo]=useState('');const[assignName,setAssignName]=useState('');
  const[qty,setQty]=useState('1');const[tab,setTab]=useState('all');const[generating,setGenerating]=useState(false);
  const[search,setSearch]=useState('');
  const[period,setPeriod]=useState('all');

  // SECURITY: Only accountant can access this page
  if(user?.role!=='accountant'){
    return <div style={{padding:40,textAlign:'center',background:'#FFF8E6',borderRadius:16,border:'2px solid #F2B705'}}>
      <div style={{fontSize:60,marginBottom:14}}>🔒</div>
      <h2 style={{fontSize:22,fontWeight:900,color:'#92400E',margin:'0 0 10px'}}>{t('UKURASA WA MUHASIBU TU')}</h2>
      <p style={{fontSize:14,color:'#78350F',lineHeight:1.6,maxWidth:500,margin:'0 auto'}}>{t('Ukurasa huu wa Tokens unasimamiwa na')}<b>Muhasibu pekee</b> kwa udhibiti wa fedha za biashara.
        <br/><br/>
        Kama unahitaji kutoa token kwa mteja, wasiliana na Muhasibu.
      </p>
    </div>;
  }

  // Plan pricing (matches biashara plans)
  // Bei zinatoka kwenye chanzo kimoja (config/plans.js) — zisirudiwe hapa
  const PLAN_PRICES=Object.fromEntries(PLAN_LIST.map(p=>[p.id,p.price]));
  const PLAN_COLORS=Object.fromEntries(PLAN_LIST.map(p=>[p.id,p.color]));
  const PLAN_ICONS=Object.fromEntries(PLAN_LIST.map(p=>[p.id,p.icon]));

  // Period filter
  const isInPeriod=(dateStr)=>{
    if(!dateStr||period==='all')return true;
    const d=new Date(dateStr);const now=new Date();
    if(period==='today')return d.toDateString()===now.toDateString();
    if(period==='week'){const w=new Date(now);w.setDate(now.getDate()-7);return d>=w}
    if(period==='month')return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
    if(period==='year')return d.getFullYear()===now.getFullYear();
    return true;
  };

  const periodTokens=tokens.filter(t=>isInPeriod(t.created_at));
  const usedTokens=periodTokens.filter(t=>t.used);
  const freeTokens=periodTokens.filter(t=>!t.used);

  // Revenue calculations
  const approvedPay=paymentRequests.filter(p=>p.status==='approved'&&isInPeriod(p.created_at));
  const totalRevenue=approvedPay.reduce((a,p)=>a+(p.amount||0),0);
  
  // Estimated revenue from tokens (used tokens × plan price)
  const estimatedRevenue=usedTokens.reduce((sum,t)=>sum+(PLAN_PRICES[t.plan]||PLAN_PRICES.basic),0);
  
  // Revenue per plan
  const revenueByPlan={basic:0,premium:0,biashara:0};
  const tokensByPlan={basic:0,premium:0,biashara:0};
  usedTokens.forEach(t=>{
    const p=t.plan||'basic';
    revenueByPlan[p]=(revenueByPlan[p]||0)+(PLAN_PRICES[p]||0);
    tokensByPlan[p]=(tokensByPlan[p]||0)+1;
  });

  // Search filter
  const matchesSearch=(t)=>{
    if(!search)return true;
    const s=search.toLowerCase();
    const biz=businesses.find(b=>b.id===t.used_by);
    return t.code?.toLowerCase().includes(s)||
           t.assigned_name?.toLowerCase().includes(s)||
           biz?.name?.toLowerCase().includes(s);
  };

  const filtered=(tab==='used'?usedTokens:tab==='free'?freeTokens:periodTokens).filter(matchesSearch);

  const handleGenerate=async()=>{
    if(!days||days<1)return alert(t('Weka siku!'));
    setGenerating(true);
    const count=Math.min(parseInt(qty)||1,50);
    const codes=[];
    for(let i=0;i<count;i++){
      const c=await genToken(days,plan,assignTo,assignName||partners.find(p=>p.id===assignTo)?.name||'Muhasibu');
      codes.push(c);
    }
    setGenerating(false);
    if(count===1)alert('✅ Token Imetolewa:\n\n'+codes[0]+'\n\nIpatie mteja apate kufungua mfumo.');
    else alert(`✅ Tokens ${count} zimetolewa!\n\n${codes.join('\n')}\n\nZipatie wateja husika.`);
  };

  const getBizInfo=(t)=>{
    const b=businesses.find(b=>b.id===t.used_by);
    return b?{name:b.name||'—',phone:b.phone||'—',email:b.email||'—'}:null;
  };

  const fmtTime=(d)=>{
    if(!d)return '—';
    const date=new Date(d);
    return date.toLocaleDateString('sw-TZ',{day:'numeric',month:'short',year:'numeric'})+' '+
           date.toLocaleTimeString('sw-TZ',{hour:'2-digit',minute:'2-digit'});
  };

  return <div className="page-enter">
    {/* HEADER */}
    <div style={{marginBottom:18}}>
      <h2 style={{fontSize:24,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>🔑 Tokens & Mahesabu</h2>
      <p style={{fontSize:13,color:'#5C6A62',margin:0}}>Simamia tokens za wateja na uone mapato ya biashara</p>
    </div>

    {/* PERIOD FILTER */}
    <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
      {[
        {id:'all',label:'🗓️ Vyote'},
        {id:'today',label:'📅 Leo'},
        {id:'week',label:'🗓️ Wiki Hii'},
        {id:'month',label:'📆 Mwezi Huu'},
        {id:'year',label:'🎯 Mwaka Huu'},
      ].map(p=><button key={p.id} onClick={()=>setPeriod(p.id)} style={{padding:'8px 14px',borderRadius:10,border:period===p.id?'2px solid #0A6E47':'1.5px solid #D6E2DB',background:period===p.id?'#0A6E47':'#fff',fontWeight:700,fontSize:12,cursor:'pointer',color:period===p.id?'#fff':'#475569'}}>{p.label}</button>)}
    </div>

    {/* HERO REVENUE CARD */}
    <div style={{
      background:'linear-gradient(140deg,#06502F,#0A6E47)',
      borderRadius:16,
      padding:'24px 28px',
      marginBottom:16,
      color:'#fff',
      boxShadow:'0 8px 30px rgba(11,122,59,0.25)',
      display:'grid',
      gridTemplateColumns:'1fr auto',
      alignItems:'center',
      gap:20,
    }}>
      <div>
        <div style={{fontSize:12,opacity:0.85,fontWeight:600,letterSpacing:1,textTransform:'uppercase',marginBottom:6}}>{t('JUMLA YA MAPATO')}</div>
        <div style={{fontSize:36,fontWeight:900,marginBottom:6,letterSpacing:-1}}>TZS {totalRevenue.toLocaleString()}</div>
        <div style={{fontSize:12,opacity:0.85}}>
          Malipo {approvedPay.length} yaliyothibitishwa
          {period!=='all'&&` • ${period==='today'?'Leo':period==='week'?'Wiki Hii':period==='month'?'Mwezi Huu':t('Mwaka Huu')}`}
        </div>
      </div>
      <div style={{textAlign:'right'}}>
        <div style={{fontSize:11,opacity:0.85,fontWeight:600,letterSpacing:1,marginBottom:4}}>TOKENS</div>
        <div style={{fontSize:28,fontWeight:900}}>{periodTokens.length}</div>
        <div style={{fontSize:11,opacity:0.85}}>{usedTokens.length} zimetumika</div>
      </div>
    </div>

    {/* QUICK STATS */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(180px,100%),1fr))',gap:12,marginBottom:16}}>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #0A6E47',boxShadow:'0 2px 8px rgba(0,0,0,0.04)'}}>
        <div style={{fontSize:11,color:'#15803D',fontWeight:700,letterSpacing:0.5}}>ZINAPATIKANA</div>
        <div style={{fontSize:28,fontWeight:900,color:'#0A6E47',marginTop:4}}>{freeTokens.length}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>tayari kutolewa</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #F2B705',boxShadow:'0 2px 8px rgba(0,0,0,0.04)'}}>
        <div style={{fontSize:11,color:'#B45309',fontWeight:700,letterSpacing:0.5}}>ZIMETUMIKA</div>
        <div style={{fontSize:28,fontWeight:900,color:'#F2B705',marginTop:4}}>{usedTokens.length}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>na wateja</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #3B82F6',boxShadow:'0 2px 8px rgba(0,0,0,0.04)'}}>
        <div style={{fontSize:11,color:'#1D4ED8',fontWeight:700,letterSpacing:0.5}}>{t('MAPATO YA TOKENS')}</div>
        <div style={{fontSize:20,fontWeight:900,color:'#3B82F6',marginTop:4}}>TZS {estimatedRevenue.toLocaleString()}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>kulingana na plans</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #8B5CF6',boxShadow:'0 2px 8px rgba(0,0,0,0.04)'}}>
        <div style={{fontSize:11,color:'#6D28D9',fontWeight:700,letterSpacing:0.5}}>{t('WATEJA WAPYA')}</div>
        <div style={{fontSize:28,fontWeight:900,color:'#8B5CF6',marginTop:4}}>{new Set(usedTokens.map(t=>t.used_by)).size}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>biashara zilizofunguliwa</div>
      </div>
    </div>

    {/* REVENUE BY PLAN — Breakdown */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:800,color:'#0A6E47',margin:'0 0 14px'}}>📊 Mahesabu kwa Kila Plan</h3>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(220px,100%),1fr))',gap:14}}>
        {['basic','premium','biashara'].map(p=>{
          const planRevenue=revenueByPlan[p];
          const planCount=tokensByPlan[p];
          const pct=estimatedRevenue>0?(planRevenue/estimatedRevenue*100):0;
          return <div key={p} style={{
            border:`2px solid ${PLAN_COLORS[p]}30`,
            borderRadius:12,
            padding:'14px 16px',
            background:`linear-gradient(135deg,${PLAN_COLORS[p]}08,${PLAN_COLORS[p]}03)`,
          }}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
              <span style={{fontSize:22}}>{PLAN_ICONS[p]}</span>
              <div style={{flex:1}}>
                <div style={{fontWeight:800,fontSize:14,color:PLAN_COLORS[p],textTransform:'capitalize'}}>{p}</div>
                <div style={{fontSize:10,color:'#9AA5A0'}}>TZS {PLAN_PRICES[p].toLocaleString()}/mwezi</div>
              </div>
            </div>
            <div style={{fontSize:24,fontWeight:900,color:PLAN_COLORS[p]}}>TZS {planRevenue.toLocaleString()}</div>
            <div style={{fontSize:11,color:'#5C6A62',marginTop:4}}>
              <b>{planCount}</b> token{planCount!==1?'s':''} zimetumika ({pct.toFixed(0)}%)
            </div>
            {/* Progress bar */}
            <div style={{height:5,background:'#F6F8F7',borderRadius:5,marginTop:8,overflow:'hidden'}}>
              <div style={{height:'100%',width:`${pct}%`,background:PLAN_COLORS[p],borderRadius:5,transition:'width 0.5s'}}/>
            </div>
          </div>;
        })}
      </div>
    </div>

    {/* GENERATE TOKEN — Accountant Only */}
    <div className="card" style={{marginBottom:16,border:'2px solid #C2DED1',background:'linear-gradient(135deg,#E6F2EC,#fff)'}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:14}}>
        <div style={{width:42,height:42,borderRadius:10,background:'#0A6E47',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22}}>🔑</div>
        <div>
          <h3 style={{fontSize:16,fontWeight:800,margin:0,color:'#0A6E47'}}>{t('Tengeneza Token Mpya')}</h3>
          <div style={{fontSize:11,color:'#5C6A62'}}>{t('Token itamruhusu mteja kufungua mfumo')}</div>
        </div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(160px,100%),1fr))',gap:10,marginBottom:14}}>
        <div>
          <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>{t('Muda (Siku)')}</label>
          <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
            {[7,14,30,60,90].map(d=><button key={d} onClick={()=>setDays(String(d))} style={{padding:'7px 12px',borderRadius:8,border:days===String(d)?'2px solid #0A6E47':'1px solid #D6E2DB',background:days===String(d)?'#0A6E47':'#fff',fontWeight:700,fontSize:12,cursor:'pointer',color:days===String(d)?'#fff':'#5C6A62'}}>{d}</button>)}
          </div>
        </div>
        <div><Sel label="Plan" value={plan} onChange={e=>setPlan(e.target.value)} options={
          PLAN_LIST.map(p=>({value:p.id,label:`${p.icon} ${p.name} — TZS ${p.price.toLocaleString()}`}))
        }/></div>
        <div><Input label={t('Idadi')} type="number" value={qty} onChange={e=>setQty(e.target.value)}/></div>
        <div><Sel label={t('Weka kwa Mshirika (Optional)')} value={assignTo} onChange={e=>{setAssignTo(e.target.value);const p=partners.find(x=>x.id===e.target.value);if(p)setAssignName(p.name)}} options={[{value:'',label:'— Muhasibu (Mimi) —'},...partners.map(p=>({value:p.id,label:p.name||p.email}))]}/></div>
      </div>
      <button onClick={handleGenerate} disabled={generating} style={{width:'100%',padding:14,background:generating?'#86EFAC':'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:15,cursor:generating?'wait':'pointer',boxShadow:'0 4px 15px rgba(11,122,59,0.3)'}}>
        {generating?'⏳ Inatengeneza...':`🔑 Tengeneza Token ${qty>1?qty+' ':''}— Siku ${days} (${plan})`}
      </button>
    </div>

    {/* SEARCH + TABS */}
    <div style={{background:'#fff',borderRadius:12,padding:'12px 14px',marginBottom:14,boxShadow:'0 2px 8px rgba(0,0,0,0.04)'}}>
      <input
        type="text"
        placeholder="🔍 Tafuta kwa token, biashara, au mshirika..."
        value={search}
        onChange={e=>setSearch(e.target.value)}
        style={{
          width:'100%',
          padding:'10px 14px',
          border:'1.5px solid #D6E2DB',
          borderRadius:10,
          fontSize:13,
          outline:'none',
          boxSizing:'border-box',
          marginBottom:10,
        }}
      />
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        {[
          {id:'all',label:`📚 Zote (${periodTokens.length})`,color:'#0A6E47'},
          {id:'free',label:`✅ Zinapatikana (${freeTokens.length})`,color:'#0A6E47'},
          {id:'used',label:`🎯 Zimetumika (${usedTokens.length})`,color:'#F2B705'},
        ].map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{padding:'8px 14px',borderRadius:10,border:tab===t.id?`2px solid ${t.color}`:'1.5px solid #D6E2DB',background:tab===t.id?t.color+'12':'#fff',fontWeight:tab===t.id?700:500,fontSize:12,cursor:'pointer',color:tab===t.id?t.color:'#5C6A62'}}>{t.label}</button>)}
      </div>
    </div>

    {/* TOKENS LIST */}
    <div className="card">
      <h3 style={{fontSize:14,fontWeight:800,margin:'0 0 12px',color:'#0A6E47'}}>📋 Orodha ya Tokens ({filtered.length})</h3>
      
      {filtered.length>0?<div style={{display:'flex',flexDirection:'column',gap:8}}>
        {filtered.map(kpz=>{
          const biz=getBizInfo(kpz);
          return <div key={kpz.id} style={{
            padding:'14px 16px',
            background:kpz.used?'#FFFBEB':'#E6F2EC',
            borderRadius:12,
            border:`1px solid ${kpz.used?'#FDF0CC':'#C2DED1'}`,
            display:'grid',
            gridTemplateColumns:'auto 1fr auto',
            gap:14,
            alignItems:'center',
          }}>
            <div style={{
              width:46,
              height:46,
              borderRadius:12,
              background:kpz.used?'#F2B705':'#0A6E47',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              color:'#fff',
              fontSize:22,
              fontWeight:900,
              boxShadow:`0 4px 12px ${kpz.used?'#F2B705':'#0A6E47'}40`,
            }}>{kpz.used?'✓':'🔑'}</div>
            
            <div style={{minWidth:0}}>
              <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:4}}>
                <span style={{fontFamily:'monospace',fontWeight:900,fontSize:15,background:'#fff',padding:'4px 10px',borderRadius:6,color:kpz.used?'#92400E':'#0A6E47',border:`1px solid ${kpz.used?'#FCD34D':'#86EFAC'}`}}>{kpz.code}</span>
                <span style={{padding:'2px 10px',borderRadius:6,background:PLAN_COLORS[kpz.plan||'basic'],color:'#fff',fontWeight:700,fontSize:10,textTransform:'uppercase',letterSpacing:0.5}}>{PLAN_ICONS[kpz.plan||'basic']} {kpz.plan||'basic'}</span>
                <span style={{padding:'2px 10px',borderRadius:6,background:'#fff',color:'#5C6A62',fontWeight:700,fontSize:10,border:'1px solid #D6E2DB'}}>📅 Siku {kpz.days}</span>
                <span style={{padding:'2px 10px',borderRadius:6,background:'#fff',color:'#0A6E47',fontWeight:800,fontSize:10,border:'1px solid #C2DED1'}}>💰 TZS {(PLAN_PRICES[kpz.plan]||PLAN_PRICES.basic).toLocaleString()}</span>
              </div>
              <div style={{fontSize:11,color:'#5C6A62',display:'flex',gap:8,flexWrap:'wrap'}}>
                <span>🕒 Imetolewa: {fmtTime(kpz.created_at)}</span>
                {kpz.assigned_name&&<span style={{color:'#8B5CF6',fontWeight:600}}>• 👤 Mshirika: {kpz.assigned_name}</span>}
              </div>
              {kpz.used&&biz&&<div style={{marginTop:8,padding:'8px 12px',background:'#fff',borderRadius:8,border:'1px solid #FDF0CC'}}>
                <div style={{fontSize:11,color:'#92400E',fontWeight:700,marginBottom:2}}>🏪 ALIYETUMIA TOKEN HII:</div>
                <div style={{fontWeight:700,fontSize:13,color:'#17231D'}}>{biz.name}</div>
                <div style={{fontSize:11,color:'#5C6A62'}}>📞 {biz.phone} • 📧 {biz.email}</div>
                {kpz.used_at&&<div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>Alitumia: {fmtTime(kpz.used_at)}</div>}
              </div>}
            </div>
            
            {!kpz.used&&<button onClick={()=>{navigator.clipboard.writeText(kpz.code);alert('Token imecopy:\n\n'+kpz.code)}} style={{padding:'8px 14px',borderRadius:8,border:'2px solid #0A6E47',background:'#fff',fontSize:11,fontWeight:700,cursor:'pointer',color:'#0A6E47'}}>📋 Copy</button>}
          </div>;
        })}
      </div>:<div style={{textAlign:'center',padding:40,color:'#9AA5A0'}}>
        <div style={{fontSize:50,marginBottom:10}}>🔑</div>
        <div style={{fontWeight:700,color:'#5C6A62'}}>{t('Hakuna tokens')}</div>
        <div style={{fontSize:12,marginTop:4}}>{t('Tengeneza token mpya juu')}</div>
      </div>}
    </div>

    {/* REVENUE BREAKDOWN (Approved Payments) */}
    {approvedPay.length>0&&<div className="card" style={{marginTop:16}}>
      <h3 style={{fontSize:15,fontWeight:800,margin:'0 0 12px',color:'#0A6E47'}}>💰 Mapato Halisi — Malipo Yaliyothibitishwa</h3>
      <div style={{maxHeight:400,overflowY:'auto'}}>
        {approvedPay.map(p=><div key={p.id} style={{padding:'12px 14px',background:'#F6F8F7',borderRadius:10,marginBottom:6,display:'grid',gridTemplateColumns:'1fr auto',gap:10,alignItems:'center'}}>
          <div>
            <div style={{fontWeight:800,fontSize:13,color:'#17231D'}}>{p.business_name}</div>
            <div style={{fontSize:11,color:'#5C6A62',marginTop:2}}>
              📅 {fmtTime(p.created_at)} • {p.payment_method||'HALOPESA'} • <span style={{fontFamily:'monospace',background:'#fff',padding:'1px 6px',borderRadius:4}}>{p.transaction_id}</span>
            </div>
            {p.token_code&&<div style={{fontSize:11,color:'#8B5CF6',marginTop:3,fontWeight:600}}>🔑 Token: {p.token_code} • Siku: {p.days_given}</div>}
          </div>
          <div style={{fontWeight:900,fontSize:16,color:'#0A6E47'}}>TZS {(p.amount||0).toLocaleString()}</div>
        </div>)}
      </div>
      <div style={{background:'linear-gradient(140deg,#06502F,#0A6E47)',borderRadius:12,padding:'14px 18px',marginTop:12,display:'flex',justifyContent:'space-between',alignItems:'center',color:'#fff'}}>
        <span style={{fontWeight:800,fontSize:14}}>{t('JUMLA YA MAPATO HALISI')}</span>
        <span style={{fontWeight:900,fontSize:24}}>TZS {totalRevenue.toLocaleString()}</span>
      </div>
    </div>}
  </div>;
}

// ===== PROMO + LEADERBOARD =====
// ===== MASUPERVAIZA (Admin View — Supevaiza anasajiliwa na Marketing Partner) =====
export function PromoPage(){
  const{t}=useLugha();
  const{promoCodes,deletePromo,agentLeaderboard,businesses,AGENT_TIERS}=useApp();
  const[detail,setDetail]=useState(null);

  return <div className="page-enter">
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:8}}>
      <h3 style={{fontSize:16,fontWeight:700,margin:0}}>👥 Mawakala ({promoCodes.length})</h3>
      <div style={{background:'#EFF6FF',borderRadius:8,padding:'6px 14px',fontSize:12,color:'#1E40AF',fontWeight:600}}>Supevaiza anasajiliwa na Mshirika wa Masoko</div>
    </div>

    {/* Tiers Reference */}
    <div className="card" style={{marginBottom:16}}>
      <h4 style={{fontSize:14,fontWeight:700,margin:'0 0 10px'}}>📊 Madaraja ya Malipo</h4>
      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
        {(AGENT_TIERS||[]).filter(t=>t.min>0).reverse().map(t=>(
          <div key={t.name} style={{background:t.color+'15',border:`1.5px solid ${t.color}33`,borderRadius:10,padding:'6px 12px',textAlign:'center',minWidth:90}}>
            <div style={{fontSize:16}}>{t.emoji}</div>
            <div style={{fontWeight:700,fontSize:12,color:t.color}}>{t.name}</div>
            <div style={{fontSize:10,color:'#5C6A62'}}>{t.min}+ wateja</div>
            <div style={{fontSize:11,fontWeight:700,color:t.color}}>TZS {(t.bonus||0).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>

    {/* Supervisor Cards */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(340px,100%),1fr))',gap:14}}>
      {agentLeaderboard.map((a,i)=>{
        const agentBiz=businesses.filter(b=>b.promo_code===a.code);
        const activeBiz=agentBiz.filter(b=>b.token_active);
        const trialBiz=agentBiz.filter(b=>!b.token_active&&!b.is_suspended);
        return <div key={a.id} className="card" style={{border:`1.5px solid ${a.tier?.color||'#D6E2DB'}33`}}>
          {/* Tier Badge */}
          <div style={{background:a.tier?.color+'15',borderRadius:10,padding:'8px 12px',marginBottom:10,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <span style={{fontSize:22}}>{a.tier?.emoji||'⏳'}</span>
              <div>
                <div style={{fontWeight:800,fontSize:14,color:a.tier?.color||'#9AA5A0'}}>{a.tier?.name||'Bado'}</div>
                <div style={{fontSize:10,color:'#5C6A62'}}>Bonus: TZS {(a.tier?.bonus||0).toLocaleString()}</div>
              </div>
            </div>
            {a.toNextTier>0&&a.nextTier&&<div style={{textAlign:'right'}}>
              <div style={{fontSize:10,color:'#5C6A62'}}>Daraja linalofuata: {a.nextTier.emoji}</div>
              <div style={{fontSize:12,fontWeight:700,color:a.nextTier.color}}>Wateja {a.toNextTier} zaidi</div>
            </div>}
          </div>

          {/* Supervisor Info */}
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
            <div style={{width:44,height:44,borderRadius:'50%',background:a.tier?.color+'20',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,fontWeight:800,color:a.tier?.color||'#5C6A62'}}>{a.agent_name?.[0]?.toUpperCase()}</div>
            <div style={{flex:1}}>
              <div style={{fontWeight:800,fontSize:16}}>{a.agent_name}</div>
              <div style={{fontSize:12,color:'#5C6A62'}}>{a.agent_phone||t('Hakuna simu')}</div>
              <div style={{fontSize:11,fontFamily:'monospace',color:'#8B5CF6',background:'#F5F3FF',padding:'1px 8px',borderRadius:4,display:'inline-block',marginTop:2}}>{a.code}</div>
            </div>
          </div>

          {/* Stats */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:6,marginBottom:10}}>
            <div style={{background:'#F6F8F7',borderRadius:8,padding:'6px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>{t('Jumla')}</div>
              <div style={{fontWeight:800,fontSize:16,color:'#17231D'}}>{a.clients}</div>
            </div>
            <div style={{background:'#E6F2EC',borderRadius:8,padding:'6px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>Active</div>
              <div style={{fontWeight:800,fontSize:16,color:'#0A6E47'}}>{a.activeClients}</div>
            </div>
            <div style={{background:'#FFF8E6',borderRadius:8,padding:'6px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>Trial</div>
              <div style={{fontWeight:800,fontSize:16,color:'#F2B705'}}>{trialBiz.length}</div>
            </div>
            <div style={{background:'#F5F3FF',borderRadius:8,padding:'6px',textAlign:'center'}}>
              <div style={{fontSize:9,color:'#9AA5A0'}}>Kamisheni</div>
              <div style={{fontWeight:800,fontSize:13,color:'#8B5CF6'}}>{fmtMoney(a.commission)}</div>
            </div>
          </div>

          {/* Progress Bar to next tier */}
          {a.nextTier&&<div style={{marginBottom:10}}>
            <div style={{height:6,background:'#F6F8F7',borderRadius:3,overflow:'hidden'}}>
              <div style={{height:'100%',width:`${Math.min(100,Math.round(a.activeClients/(a.nextTier.min||1)*100))}%`,background:a.tier?.color||'#9AA5A0',borderRadius:3}}/>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:'#9AA5A0',marginTop:2}}>
              <span>{a.activeClients} sasa</span><span>{a.nextTier.min} kwa {a.nextTier.name}</span>
            </div>
          </div>}

          {/* Commission Rate */}
          <div style={{fontSize:12,color:'#5C6A62',marginBottom:8}}>Commission Rate: <b>{a.commission_rate||10}%</b> • Revenue: <b>{fmtMoney(a.revenue)}</b></div>

          {/* Actions */}
          <div style={{display:'flex',gap:6}}>
            <button onClick={()=>setDetail(a)} style={{flex:1,padding:'7px 10px',borderRadius:8,border:'1px solid #D6E2DB',background:'#fff',color:'#475569',fontWeight:600,fontSize:12,cursor:'pointer'}}>📋 Wateja Wake</button>
            {a.agent_phone&&<a href={`https://wa.me/${a.agent_phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" style={{padding:'7px 10px',borderRadius:8,border:'1px solid #C2DED1',background:'#E6F2EC',color:'#15803D',fontWeight:600,fontSize:12,cursor:'pointer',textDecoration:'none'}}>WhatsApp</a>}
            <button onClick={()=>window.confirm(`Futa supevaiza "${a.agent_name}" na promo code ${a.code}?`)&&deletePromo(a.id)} style={{padding:'7px 10px',borderRadius:8,border:'1px solid #F0D9D4',background:'#FBECE9',color:'#C2412D',fontWeight:700,fontSize:12,cursor:'pointer'}}>🗑️</button>
          </div>
        </div>;
      })}
    </div>
    {!agentLeaderboard.length&&<div className="card"><Empty icon="👥" text="Hakuna masupervaiza — Mshirika wa Masoko atasajili masupervaiza"/></div>}

    {/* Supervisor Detail Modal — shows customers */}
    <Modal open={!!detail} onClose={()=>setDetail(null)} title={`👤 ${detail?.agent_name||''} — Wateja`} wide>
      {detail&&(()=>{
        const agentBiz=businesses.filter(b=>b.promo_code===detail.code);
        return <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginBottom:14}}>
            <div style={{background:'#E6F2EC',borderRadius:10,padding:'8px',textAlign:'center'}}>
              <div style={{fontSize:10,color:'#9AA5A0'}}>{t('Jumla')}</div>
              <div style={{fontWeight:800,fontSize:20,color:'#0A6E47'}}>{agentBiz.length}</div>
            </div>
            <div style={{background:'#F5F3FF',borderRadius:10,padding:'8px',textAlign:'center'}}>
              <div style={{fontSize:10,color:'#9AA5A0'}}>Active</div>
              <div style={{fontWeight:800,fontSize:20,color:'#8B5CF6'}}>{agentBiz.filter(b=>b.token_active).length}</div>
            </div>
            <div style={{background:'#FFF8E6',borderRadius:10,padding:'8px',textAlign:'center'}}>
              <div style={{fontSize:10,color:'#9AA5A0'}}>Trial</div>
              <div style={{fontWeight:800,fontSize:20,color:'#F2B705'}}>{agentBiz.filter(b=>!b.token_active&&!b.is_suspended).length}</div>
            </div>
          </div>
          <div style={{maxHeight:350,overflowY:'auto'}}>
            {agentBiz.length?agentBiz.map(b=>(
              <div key={b.id} style={{padding:'10px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:6}}>
                <div>
                  <div style={{fontWeight:700,fontSize:13}}>{b.name}</div>
                  <div style={{fontSize:11,color:'#5C6A62'}}>{b.email} • {fmtDate(b.created_at)}</div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:6}}>
                  <Badge color={b.plan==='premium'?'#8B5CF6':'#5C6A62'}>{b.plan||'trial'}</Badge>
                  <Badge color={b.token_active?'#0A6E47':b.is_suspended?'#C2412D':'#F2B705'}>{b.token_active?'Active':b.is_suspended?'Suspended':'Trial'}</Badge>
                </div>
              </div>
            )):<Empty icon="🏪" text="Hakuna wateja bado"/>}
          </div>
        </>;
      })()}
    </Modal>
  </div>;
}

// ===== SETTINGS (with branch toggle, announcement, white label) =====
// ===== ACCOUNTANT MANAGEMENT =====
function AccountantSection(){
  const{t}=useLugha();
  const{supabase}=useApp();
  const[accName,setAccName]=useState('');const[accEmail,setAccEmail]=useState('');
  const[accPass,setAccPass]=useState('');const[accPhone,setAccPhone]=useState('');
  const[creating,setCreating]=useState(false);const[result,setResult]=useState(null);
  const[accountants,setAccountants]=useState([]);const[loaded,setLoaded]=useState(false);

  // Load accountants
  useEffect(()=>{
    if(loaded)return;
    supabase?.from('users').select('*').eq('role','accountant').order('created_at',{ascending:false})
      .then(({data})=>{setAccountants(data||[]);setLoaded(true)});
  },[loaded]);

  const createAccountant=async()=>{
    if(!accName||!accEmail||!accPass)return setResult({ok:false,msg:t('Jaza taarifa zote!')});
    if(accPass.length<6)return setResult({ok:false,msg:'Password lazima herufi 6+'});
    setCreating(true);setResult(null);
    try{
      const{data:authData,error:authErr}=await supabase.auth.signUp({email:accEmail,password:accPass,options:{data:{name:accName}}});
      if(authErr)throw authErr;
      const uid=authData?.user?.id;
      const newAcc={id:uid,email:accEmail,name:accName,role:'accountant',phone:accPhone,is_active:true};
      if(uid)await supabase.from('users').insert(newAcc);
      setAccountants(p=>[{...newAcc,created_at:new Date().toISOString()},...p]);
      setResult({ok:true,msg:`✅ "${accName}" ametengenezwa! Anaweza kuingia kwa ${accEmail}`});
      setAccName('');setAccEmail('');setAccPass('');setAccPhone('');
    }catch(e){setResult({ok:false,msg:e.message||'Tatizo!'})}
    setCreating(false);
  };

  const toggleAccountant=async(id,active)=>{
    await supabase.from('users').update({is_active:!active}).eq('id',id);
    setAccountants(p=>p.map(a=>a.id===id?{...a,is_active:!active}:a));
  };

  const deleteAccountant=async(id,email)=>{
    if(!confirm(`Futa muhasibu ${email}? Hii haiwezi kurudishwa!`))return;
    await supabase.from('users').delete().eq('id',id);
    setAccountants(p=>p.filter(a=>a.id!==id));
  };

  const fmtDate=d=>d?new Date(d).toLocaleDateString('sw-TZ',{day:'numeric',month:'short',year:'numeric'}):'—';

  return <div className="card" style={{marginBottom:16,border:'2px solid #8B5CF6'}}>
    <h3 style={{fontSize:16,fontWeight:800,margin:'0 0 14px',color:'#8B5CF6'}}>🧮 Wahasibu (Accountants)</h3>
    
    {/* Existing Accountants */}
    {accountants.length>0&&<div style={{marginBottom:16}}>
      <div style={{fontSize:13,fontWeight:700,color:'#475569',marginBottom:8}}>Wahasibu Waliopo ({accountants.length})</div>
      {accountants.map(a=><div key={a.id} style={{padding:'10px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
        <div>
          <div style={{fontWeight:700,fontSize:14}}>{a.name}</div>
          <div style={{fontSize:12,color:'#5C6A62'}}>{a.email} • {a.phone||'—'}</div>
          <div style={{fontSize:10,color:'#9AA5A0'}}>Ametengenezwa: {fmtDate(a.created_at)} • Login: {fmtDate(a.last_login)}</div>
        </div>
        <div style={{display:'flex',gap:6}}>
          <button onClick={()=>toggleAccountant(a.id,a.is_active)} style={{padding:'5px 12px',borderRadius:8,border:'none',fontWeight:700,fontSize:11,cursor:'pointer',background:a.is_active?'#0A6E47':'#C2412D',color:'#fff'}}>{a.is_active?'✅ Active':'🔒 Disabled'}</button>
          <button onClick={()=>deleteAccountant(a.id,a.email)} style={{padding:'5px 12px',borderRadius:8,border:'1px solid #F0D9D4',background:'#FBECE9',color:'#C2412D',fontWeight:700,fontSize:11,cursor:'pointer'}}>🗑️</button>
        </div>
      </div>)}
    </div>}
    
    {/* Create New */}
    <div style={{fontSize:13,fontWeight:700,color:'#475569',marginBottom:8}}>+ Ongeza Muhasibu Mpya</div>
    {result&&<div style={{background:result.ok?'#E6F2EC':'#FBECE9',color:result.ok?'#15803D':'#B91C1C',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:`4px solid ${result.ok?'#0A6E47':'#C2412D'}`}}>{result.msg}</div>}
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
      <Input label={t('Jina')} placeholder={t('Jina la Muhasibu')} value={accName} onChange={e=>setAccName(e.target.value)}/>
      <Input label="Email" type="email" placeholder="muhasibu@email.com" value={accEmail} onChange={e=>setAccEmail(e.target.value)}/>
      <Input label="Password" type="password" placeholder="Password (6+)" value={accPass} onChange={e=>setAccPass(e.target.value)}/>
      <Input label={t('Simu')} placeholder="07XXXXXXXX" value={accPhone} onChange={e=>setAccPhone(e.target.value)}/>
    </div>
    <button onClick={createAccountant} disabled={creating} style={{width:'100%',marginTop:10,padding:14,background:creating?'#C4B5FD':'linear-gradient(135deg,#7C3AED,#6D28D9)',color:'#fff',border:'none',borderRadius:12,fontWeight:700,fontSize:14,cursor:'pointer'}}>
      {creating?'⏳ Inatengeneza...':'🧮 Tengeneza Akaunti ya Muhasibu'}
    </button>
  </div>;
}

// ===== DATA CLEANUP =====
function DataCleanupSection(){
  const{t}=useLugha();
  const{supabase}=useApp();
  const[deleting,setDeleting]=useState('');const[result,setResult]=useState(null);

  const cleanTable=async(table,label)=>{
    if(!confirm(`⚠️ HATARI! Futa data ZOTE za "${label}"?\n\nHii haiwezi kurudishwa! Endelea?`))return;
    if(!confirm(`UHAKIKI WA MWISHO: Futa ${label}? Andika DELETE kwenye prompt ujayo.`))return;
    setDeleting(table);setResult(null);
    try{
      const{error}=await supabase.from(table).delete().neq('id','00000000-0000-0000-0000-000000000000');
      if(error)throw error;
      setResult({ok:true,msg:`✅ ${label} zimefutwa!`});
    }catch(e){setResult({ok:false,msg:`❌ Error: ${e.message}`})}
    setDeleting('');
  };

  const tables=[
    {key:'payment_requests',label:t('Malipo (Payment Requests)'),icon:'💰',color:'#F2B705',desc:'Malipo yote — approved, pending, rejected'},
    {key:'system_expenses',label:t('Matumizi ya Mfumo'),icon:'💸',color:'#C2412D',desc:t('Matumizi yote yaliyorekodiwa na muhasibu')},
    {key:'budgets',label:'Bajeti',icon:'📋',color:'#8B5CF6',desc:t('Bajeti zote za kila mwezi')},
    {key:'payroll',label:'Payroll / Mishahara',icon:'👥',color:'#3B82F6',desc:t('Rekodi za mishahara zote')},
    {key:'marketing_debts',label:t('Madeni ya Marketing'),icon:'💳',color:'#C2412D',desc:t('Madeni yote ya washirika')},
    {key:'debt_payments',label:t('Malipo ya Madeni'),icon:'💰',color:'#0A6E47',desc:t('Rekodi za malipo ya madeni')},
    {key:'audit_logs',label:'Audit Logs',icon:'📝',color:'#5C6A62',desc:t('Historia ya shughuli za muhasibu')},
    {key:'smart_alerts',label:'Smart Alerts',icon:'⚠️',color:'#F2B705',desc:t('Arifa za mfumo')},
    {key:'notifications',label:'Notifications',icon:'🔔',color:'#3B82F6',desc:t('Arifa zote za mfumo')},
    {key:'login_logs',label:'Login Logs',icon:'🔑',color:'#5C6A62',desc:t('Historia ya kuingia mfumo')},
    {key:'otp_codes',label:'OTP Codes',icon:'🔐',color:'#5C6A62',desc:'OTP codes zilizomalizika'},
    {key:'support_tickets',label:'Support Tickets',icon:'🎫',color:'#F2B705',desc:t('Tickets za msaada')},
  ];

  const cleanAll=async()=>{
    if(!confirm('⚠️ HATARI KUBWA! Futa data ZOTE za majaribio?\n\nHii itafuta: Malipo, Matumizi, Bajeti, Payroll, Madeni, Logs, Alerts, Notifications, OTP\n\nHaiwezi kurudishwa!'))return;
    setDeleting('all');setResult(null);
    let cleaned=0;
    for(const t of tables){
      try{await supabase.from(t.key).delete().neq('id','00000000-0000-0000-0000-000000000000');cleaned++}catch(e){}
    }
    setResult({ok:true,msg:`✅ Tables ${cleaned} zimefutwa! Mfumo safi.`});
    setDeleting('');
  };

  return <div className="card" style={{marginBottom:16,border:'2px solid #C2412D'}}>
    <h3 style={{fontSize:16,fontWeight:800,margin:'0 0 6px',color:'#C2412D'}}>🗑️ Futa Data za Majaribio</h3>
    <p style={{fontSize:12,color:'#5C6A62',marginBottom:14}}>Futa data za test/majaribio kabla ya kuanza kutumia mfumo kwa uzalishaji. ⚠️ Data zilizofutwa HAZIWEZI kurudishwa!</p>
    
    {result&&<div style={{background:result.ok?'#E6F2EC':'#FBECE9',color:result.ok?'#15803D':'#B91C1C',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:12,borderLeft:`4px solid ${result.ok?'#0A6E47':'#C2412D'}`}}>{result.msg}</div>}
    
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(220px,100%),1fr))',gap:8,marginBottom:14}}>
      {tables.map(t=><div key={t.key} style={{background:'#FAFBFC',borderRadius:10,padding:'10px 12px',border:'1px solid #D6E2DB',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <div style={{fontSize:12,fontWeight:700}}>{t.icon} {t.label}</div>
          <div style={{fontSize:10,color:'#9AA5A0'}}>{t.desc}</div>
        </div>
        <button onClick={()=>cleanTable(t.key,t.label)} disabled={!!deleting} style={{padding:'4px 10px',borderRadius:6,border:'1px solid #F0D9D4',background:'#FBECE9',color:'#C2412D',fontWeight:700,fontSize:10,cursor:'pointer',whiteSpace:'nowrap'}}>
          {deleting===t.key?'⏳...':'🗑️ Futa'}
        </button>
      </div>)}
    </div>
    
    {/* Nuclear button */}
    <button onClick={cleanAll} disabled={!!deleting} style={{width:'100%',padding:14,background:deleting==='all'?'#FCA5A5':'linear-gradient(135deg,#C2412D,#9B3322)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:14,cursor:'pointer',boxShadow:'0 4px 15px rgba(239,68,68,0.3)'}}>
      {deleting==='all'?'⏳ Inafuta...':'💣 FUTA DATA ZOTE ZA MAJARIBIO'}
    </button>
  </div>;
}

// ===== ADMIN SYSTEM STATUS =====
function SystemStatusSection(){
  const{businesses=[],tokens=[],paymentRequests=[],partners=[],systemExpenses=[],supabase}=useApp();
  const[dbStats,setDbStats]=useState({});
  
  useEffect(()=>{
    const loadStats=async()=>{
      const counts={};
      const tables=['users','businesses','tokens','payment_requests','notifications','system_expenses','budgets','payroll','marketing_debts','login_logs','otp_codes'];
      for(const t of tables){
        try{const{count}=await supabase.from(t).select('*',{count:'exact',head:true});counts[t]=count||0}catch(e){counts[t]='—'}
      }
      setDbStats(counts);
    };
    loadStats();
  },[]);

  return <div className="card" style={{marginBottom:16,border:'2px solid #0A6E47'}}>
    <h3 style={{fontSize:16,fontWeight:800,margin:'0 0 12px',color:'#0A6E47'}}>📊 System Status</h3>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(120px,100%),1fr))',gap:8}}>
      {Object.entries(dbStats).map(([t,c])=><div key={t} style={{background:'#F6F8F7',borderRadius:8,padding:'8px 10px',border:'1px solid #D6E2DB',textAlign:'center'}}>
        <div style={{fontSize:9,color:'#5C6A62',fontWeight:600,textTransform:'uppercase'}}>{t.replace(/_/g,' ')}</div>
        <div style={{fontSize:18,fontWeight:900,color:'#0A6E47'}}>{c}</div>
      </div>)}
    </div>
  </div>;
}

// ===== EMAIL TEST SECTION =====
function EmailTestSection(){
  const{t}=useLugha();
  const[testResult,setTestResult]=useState(null);
  const[testing,setTesting]=useState(false);
  const[testEmail,setTestEmail]=useState('pesafly1@gmail.com');

  const runTest=async()=>{
    setTesting(true);setTestResult(null);
    try{
      const r=await fetch(`/api/test-email?to=${encodeURIComponent(testEmail)}`);
      const d=await r.json();
      setTestResult(d);
    }catch(e){setTestResult({success:false,error:e.message})}
    setTesting(false);
  };

  return <div className="card">
    <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>📧 Email System</h3>
    <div style={{background:'#EFF6FF',borderRadius:10,padding:'10px 14px',marginBottom:14,fontSize:12,color:'#1E40AF',lineHeight:1.6}}>
      <b>{t('Hali ya Email:')}</b>{t('Mfumo unatumia')}<b>Gmail SMTP</b> kutuma email kwa wateja WOTE moja kwa moja kutoka <b>pesafly1@gmail.com</b>.<br/><br/>
      <b>{t('Kama email haifanyi kazi:')}</b> Hakikisha <code>GMAIL_APP_PASSWORD</code> imewekwa kwenye Vercel Environment Variables. <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" style={{color:'#0A6E47',fontWeight:700}}>Tengeneza App Password hapa</a>.
    </div>
    <div style={{display:'flex',gap:8,alignItems:'flex-end',marginBottom:12}}>
      <div style={{flex:1}}><Input label="Test Email" value={testEmail} onChange={e=>setTestEmail(e.target.value)}/></div>
      <button onClick={runTest} disabled={testing} style={{padding:'10px 20px',background:testing?'#86EFAC':'#0A6E47',color:'#fff',border:'none',borderRadius:10,fontWeight:700,fontSize:13,cursor:'pointer',marginBottom:12,whiteSpace:'nowrap'}}>
        {testing?'⏳ Inatuma...':'📧 Test Email'}
      </button>
    </div>
    {testResult&&<div style={{background:testResult.success?'#E6F2EC':'#FBECE9',border:`1px solid ${testResult.success?'#C2DED1':'#F0D9D4'}`,borderRadius:10,padding:12,fontSize:12,marginBottom:8}}>
      {testResult.success?<>
        <div style={{color:'#15803D',fontWeight:700,fontSize:14,marginBottom:4}}>✅ Email Imetumwa!</div>
        <div style={{color:'#15803D'}}>ID: {testResult.id}</div>
        <div style={{color:'#5C6A62',marginTop:4}}>{t('Angalia inbox ya')}<b>{testEmail}</b> (na spam folder).</div>
        {testResult.note&&<div style={{color:'#92400E',marginTop:6,background:'#FFF8E6',borderRadius:6,padding:8}}>{testResult.note}</div>}
      </>:<>
        <div style={{color:'#B91C1C',fontWeight:700,fontSize:14,marginBottom:4}}>❌ Imeshindwa!</div>
        <div style={{color:'#B91C1C'}}>{testResult.error}</div>
        {testResult.hint&&<div style={{color:'#92400E',marginTop:6,background:'#FFF8E6',borderRadius:6,padding:8}}><b>Suluhisho:</b> {testResult.hint}</div>}
        {testResult.fix&&<div style={{color:'#1E40AF',marginTop:6,background:'#EFF6FF',borderRadius:6,padding:8}}>{testResult.fix}</div>}
      </>}
    </div>}
    <div style={{fontSize:11,color:'#9AA5A0',lineHeight:1.6}}>
      <b>Email zinazotumwa:</b> Welcome (mteja mpya), Daily/Weekly/Monthly Reports, Low Stock, Overdue Debt, Payment Received, Subscription Expiry, Admin Payment Alert, Promotional
    </div>
  </div>;
}

// ============================================================
// AFYA YA SERVER
//
// Kuwepo kwa ufunguo kwenye Vercel hakutoshi — thamani yake
// inaweza kuwa ya anon iliyobandikwa mahali pabaya. Hapo API
// inajiona ina mamlaka wakati haina, na kila kosa linaonekana
// kama "data haipo".
//
// Kitufe hiki kinauliza server yenyewe, badala ya kubahatisha.
// ============================================================
function AfyaYaServer(){
  const{t}=useLugha();
  const[jibu,setJibu]=useState(null);
  const[busy,setBusy]=useState(false);

  const angalia=async()=>{
    setBusy(true);setJibu(null);
    try{
      let token='';
      try{const{data}=await supabase.auth.getSession();token=data?.session?.access_token||''}catch(_){}
      const r=await fetch(`${API_BASE}/api/payments?action=afya_ufunguo`,{
        headers:token?{Authorization:'Bearer '+token}:{},
      });
      const d=await r.json().catch(()=>({}));
      setJibu(r.ok?d:{success:false,error:d?.error||('Server imerudisha kosa '+r.status)});
    }catch(e){setJibu({success:false,error:e.message})}
    setBusy(false);
  };

  const sawa=jibu?.ni_sahihi;
  return <div className="card" style={{marginBottom:16}}>
    <div style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'flex-start',flexWrap:'wrap'}}>
      <div>
        <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 3px'}}>🔧 Afya ya Server</h3>
        <p style={{fontSize:11.5,color:'#5C6A62',margin:0,lineHeight:1.6}}>
          Kagua kama ufunguo wa server una mamlaka sahihi
        </p>
      </div>
      <Btn v="ghost" style={{flex:'none',padding:'8px 15px',fontSize:12.5}}
        disabled={busy} onClick={angalia}>{busy?'Inakagua…':'Kagua sasa'}</Btn>
    </div>

    {jibu&&<div style={{marginTop:12,fontSize:12.5,lineHeight:1.8}}>
      {jibu.success===false
        ?<div style={{background:'#FBECE9',color:'#B91C1C',padding:'10px 13px',borderRadius:11,
          fontWeight:600}}>{jibu.error}</div>
        :<>
          <div style={{background:sawa?'#E6F2EC':'#FBECE9',color:sawa?'#15803D':'#B91C1C',
            padding:'10px 13px',borderRadius:11,fontWeight:700,marginBottom:9}}>
            {sawa?'Ufunguo uko sawa':t('Ufunguo SI sahihi')} — cheo chake ni{' '}
            <code style={{fontFamily:'ui-monospace,Menlo,monospace'}}>{jibu.cheo_cha_ufunguo}</code>
          </div>
          <Mstari lab="Umewekwa Vercel" v={jibu.ufunguo_umewekwa?'ndiyo':'HAPANA'}/>
          <Mstari lab="Server inakuona kama" v={jibu.unaonekana_kama}
            bad={!['admin','accountant'].includes(jibu.unaonekana_kama)}/>
          <Mstari lab={t('Safu yako imesomeka')} v={jibu.safu_yako_imesomeka?'ndiyo':'HAPANA'}
            bad={!jibu.safu_yako_imesomeka}/>
          {jibu.kosa_la_safu_yako&&<Mstari lab={t('Kosa la kusoma users')} v={jibu.kosa_la_safu_yako} bad/>}
          <Mstari lab="Kusoma staff_debts"
            v={jibu.staff_debts?.ok?`sawa (${jibu.staff_debts.idadi})`:`IMESHINDWA — ${jibu.staff_debts?.kosa||''}`}
            bad={!jibu.staff_debts?.ok}/>
          <Mstari lab="Kusoma users"
            v={jibu.users?.ok?`sawa (${jibu.users.idadi})`:`IMESHINDWA — ${jibu.users?.kosa||''}`}
            bad={!jibu.users?.ok}/>
          <div style={{fontSize:11.5,color:'#5C6A62',marginTop:8,lineHeight:1.65}}>{jibu.ushauri}</div>
        </>}
    </div>}
  </div>;
}

const Mstari=({lab,v,bad})=>(
  <div style={{display:'flex',justifyContent:'space-between',gap:12,padding:'4px 0',
    borderBottom:'1px solid #F6F8F7'}}>
    <span style={{color:'#5C6A62'}}>{lab}</span>
    <span style={{fontWeight:700,color:bad?'#C2412D':'#17231D',textAlign:'right',
      maxWidth:'62%',wordBreak:'break-word'}}>{v}</span>
  </div>
);

// ============================================================
// MAPAMBO YA SIKUKUU
//
// Chaguo tatu kwa makusudi. t('Kwa tarehe') ndiyo ya kawaida —
// mapambo yanajiwasha Desemba 1 na kujizima Januari 2 bila
// mtu kukumbuka kuyazima.
//
// Thamani inahifadhiwa kwenye akiba ya kivinjari pia, kwa
// sababu splash inaonekana kabla ya mtandao kujibu.
// ============================================================
function MapamboYaSikukuu({settings,updateSetting}){
  const{t}=useLugha();
  const sasa=settings.sikukuu_mapambo||'auto';
  const eat=new Date(Date.now()+3*3600000);
  const niMsimu=eat.getUTCMonth()===11||(eat.getUTCMonth()===0&&eat.getUTCDate()<=2);
  const zinaonekana=sasa==='on'||(sasa==='auto'&&niMsimu);

  const weka=async(v)=>{
    try{
      if(v==='auto')localStorage.removeItem('sikukuu_mapambo');
      else localStorage.setItem('sikukuu_mapambo',v);
    }catch(_){}
    await updateSetting('sikukuu_mapambo',v==='auto'?'':v);
  };

  const CHAGUO=[
    {v:'auto',l:t('Kwa tarehe'),m:'Desemba 1 – Januari 2'},
    {v:'on',l:'Washa daima',m:t('Hata nje ya msimu')},
    {v:'off',l:'Zima',m:'Hazitaonekana kabisa'},
  ];

  return <div className="card" style={{marginBottom:16}}>
    <div style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'flex-start',flexWrap:'wrap'}}>
      <div>
        <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 3px'}}>🎄 Mapambo ya Sikukuu</h3>
        <p style={{fontSize:11.5,color:'#5C6A62',margin:0,lineHeight:1.6}}>
          Kamba ya taa juu ya logo kwenye ukurasa wa kufungua
        </p>
      </div>
      <span style={{flex:'none',fontSize:10.5,fontWeight:800,padding:'4px 11px',borderRadius:999,
        background:zinaonekana?'#E6F2EC':'#F6F8F7',color:zinaonekana?'#0A6E47':'#9AA5A0'}}>
        {zinaonekana?'ZINAONEKANA SASA':'HAZIONEKANI'}
      </span>
    </div>

    <div style={{display:'flex',gap:7,marginTop:13,flexWrap:'wrap'}}>
      {CHAGUO.map(c=>(
        <button key={c.v} onClick={()=>weka(c.v)} style={{
          flex:'1 1 150px',textAlign:'left',padding:'10px 13px',borderRadius:12,cursor:'pointer',
          border:sasa===c.v?'2px solid #0A6E47':'1.5px solid #D6E2DB',
          background:sasa===c.v?'#E6F2EC':'#fff'}}>
          <div style={{fontSize:12.5,fontWeight:800,color:sasa===c.v?'#0A6E47':'#17231D'}}>{c.l}</div>
          <div style={{fontSize:10.5,color:'#5C6A62',marginTop:2}}>{c.m}</div>
        </button>
      ))}
    </div>

    <div style={{fontSize:10.5,color:'#9AA5A0',marginTop:10,lineHeight:1.6}}>
      Logo yenyewe haibadiliki. Mapambo ni tabaka la juu, na hayaongezi
      ukubwa wa mfumo — ni CSS pekee.
    </div>
  </div>;
}

export function SettingsPage(){
  const{t}=useLugha();
  const{settings,updateSetting,broadcastUpdateEmail,businesses=[]}=useApp();
  const[updTitle,setUpdTitle]=React.useState('');
  const[updBody,setUpdBody]=React.useState('');
  const[updSending,setUpdSending]=React.useState(false);
  const[updResult,setUpdResult]=React.useState(null);
  const emailCount=React.useMemo(()=>{const s=new Set();(businesses||[]).forEach(b=>{const e=(b.email||'').trim().toLowerCase();if(e)s.add(e);});return s.size;},[businesses]);
  const sendUpdate=async()=>{
    if(!updTitle.trim()||!updBody.trim())return alert(t('Weka kichwa na maelezo ya update.'));
    if(!window.confirm(`Tuma email hii kwa wateja ${emailCount}?`))return;
    setUpdSending(true);setUpdResult(null);
    const res=await broadcastUpdateEmail(updTitle.trim(),updBody.trim());
    setUpdSending(false);
    if(res.error){setUpdResult({error:res.error});return;}
    setUpdResult(res);
    setUpdTitle('');setUpdBody('');
  };
  return <div style={{maxWidth:700}}>
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 16px'}}>{t('Mipangilio ya Mfumo')}</h3>
      <Input label={t('Bei ya Mfumo (TZS)')} type="number" value={settings.system_price} onChange={e=>updateSetting('system_price',e.target.value)}/>
      <Input label={t('Siku za Bure (Trial)')} type="number" value={settings.trial_days} onChange={e=>updateSetting('trial_days',e.target.value)}/>
      <Input label={t('Namba ya Malipo')} value={settings.payment_number} onChange={e=>updateSetting('payment_number',e.target.value)}/>
      <Input label={t('Jina la Malipo')} value={settings.payment_name} onChange={e=>updateSetting('payment_name',e.target.value)}/>
    </div>

    {/* MAPAMBO YA SIKUKUU */}
    <MapamboYaSikukuu settings={settings} updateSetting={updateSetting}/>

    {/* AFYA YA SERVER */}
    <AfyaYaServer/>

    {/* BRANCH CONTROL */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>🏪 Branch System</h3>
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}>
        <span style={{fontSize:13,fontWeight:600}}>Multi-Branch Enabled:</span>
        <button onClick={()=>updateSetting('branch_enabled',settings.branch_enabled==='true'?'false':'true')} style={{padding:'6px 16px',borderRadius:8,border:'none',fontWeight:700,fontSize:12,background:settings.branch_enabled==='true'?'#0A6E47':'#9AA5A0',color:'#fff',cursor:'pointer'}}>{settings.branch_enabled==='true'?'ON — Wote':'OFF — Imezimwa'}</button>
      </div>
      <div style={{fontSize:12,color:'#5C6A62',lineHeight:1.5}}>Ukizima, wateja wote hawataona sehemu ya matawi. Ukiwasha, wateja wote wanaweza kuongeza matawi.</div>
    </div>
    {/* ANNOUNCEMENT BANNER */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>📢 System Announcement</h3>
      <Sel label={t('Aina')} value={settings.announcement_type||'info'} onChange={e=>updateSetting('announcement_type',e.target.value)} options={[{value:'info',label:t('Taarifa (Kijani)')},{value:'warning',label:'Onyo (Njano)'},{value:'danger',label:'Muhimu (Nyekundu)'}]}/>
      <Input label={t('Ujumbe (weka tupu kuondoa)')} value={settings.announcement||''} onChange={e=>updateSetting('announcement',e.target.value)} placeholder="Mf: Mfumo utafanyiwa matengenezo Jumamosi..."/>
      {settings.announcement&&<div style={{background:'#E6F2EC',borderRadius:8,padding:8,fontSize:12,color:'#15803D'}}>Preview: 📢 {settings.announcement}</div>}
    </div>

    {/* ===== TUMA EMAIL YA UPDATE KWA WATEJA WOTE ===== */}
    <div className="card" style={{marginBottom:16,border:'1.5px solid #C2DED1'}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 4px',color:'#0A6E47'}}>✉️ Tuma Update kwa Wateja Wote</h3>
      <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 14px'}}>Andika taarifa ya feature mpya. Email nzuri itatumwa kwa wateja <b>{emailCount}</b> wenye email.</p>
      <Input label={t('Kichwa cha Update *')} value={updTitle} onChange={e=>setUpdTitle(e.target.value)} placeholder="Mf: Risiti Mpya ya Kitaalamu Imezinduliwa!"/>
      <label style={{fontSize:12.5,fontWeight:600,color:'#475569',display:'block',marginBottom:6}}>Maelezo *</label>
      <textarea value={updBody} onChange={e=>setUpdBody(e.target.value)} rows={6} placeholder={"Andika kilichoongezwa na jinsi kinavyofanya kazi.\n\nMf:\nSasa unaweza kuchapisha risiti ya kitaalamu ya 58mm/80mm.\nInaonyesha QR code, njia ya malipo, na hali ya deni.\nNenda Mauzo, uze, kisha bonyeza Chapisha."} style={{width:'100%',padding:'11px 13px',borderRadius:10,border:'1.5px solid #D6E2DB',fontSize:13.5,lineHeight:1.5,boxSizing:'border-box',outline:'none',fontFamily:'inherit',resize:'vertical',marginBottom:12}}/>

      {(updTitle||updBody)&&<div style={{background:'#F6F8F7',border:'1px dashed #CBD5E1',borderRadius:10,padding:14,marginBottom:12}}>
        <div style={{fontSize:10,color:'#9AA5A0',fontWeight:700,marginBottom:8,letterSpacing:1}}>{t('PREVIEW YA EMAIL')}</div>
        <div style={{display:'inline-block',background:'#E6F2EC',color:'#15803D',fontSize:11,fontWeight:700,padding:'4px 10px',borderRadius:16,marginBottom:8}}>✨ TAARIFA MPYA</div>
        <div style={{fontSize:16,fontWeight:800,color:'#0A6E47',marginBottom:6}}>{updTitle||'(Kichwa)'}</div>
        <div style={{fontSize:13,color:'#475569',lineHeight:1.6,whiteSpace:'pre-wrap'}}>{updBody||'(Maelezo)'}</div>
      </div>}

      {updResult&&(updResult.error
        ?<div style={{background:'#FBECE9',border:'1px solid #F0D9D4',borderRadius:8,padding:10,fontSize:12.5,color:'#B91C1C',marginBottom:12}}>⚠️ {updResult.error}</div>
        :<div style={{background:'#E6F2EC',border:'1px solid #C2DED1',borderRadius:8,padding:10,fontSize:12.5,color:'#15803D',marginBottom:12}}>✅ Imetumwa kwa {updResult.sent}/{updResult.total} wateja.{updResult.failed>0?` (${updResult.failed} zimeshindwa)`:''}</div>
      )}

      <button onClick={sendUpdate} disabled={updSending||emailCount===0} style={{width:'100%',padding:14,borderRadius:12,border:'none',background:updSending?'#86EFAC':'#0A6E47',color:'#fff',fontWeight:800,fontSize:15,cursor:updSending?'not-allowed':'pointer',opacity:emailCount===0?0.6:1}}>
        {updSending?'⏳ Inatuma email...':`✉️ Tuma kwa Wateja ${emailCount}`}
      </button>
      <div style={{fontSize:11,color:'#9AA5A0',marginTop:8,textAlign:'center'}}>💡 Email zinatumwa kwa makundi ili zisilemewe. Subiri hadi ikamilike.</div>
    </div>

    {/* WHITE LABEL */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>🏷️ White Label</h3>
      <Input label={t('Jina la Brand (Default: Duka Langu)')} value={settings.white_label_name||''} onChange={e=>updateSetting('white_label_name',e.target.value)} placeholder={t('Duka Langu')}/>
      <Input label="Tagline" value={settings.white_label_tagline||''} onChange={e=>updateSetting('white_label_tagline',e.target.value)} placeholder={t('Together for the better')}/>
      <div style={{fontSize:12,color:'#5C6A62'}}>Wateja wa Premium wanaweza kubadilisha jina na logo ya mfumo.</div>
    </div>
    {/* SMS */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>📱 SMS</h3>
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}>
        <span style={{fontSize:13}}>SMS Enabled:</span>
        <button onClick={()=>updateSetting('sms_enabled',settings.sms_enabled==='true'?'false':'true')} style={{padding:'6px 16px',borderRadius:8,border:'none',fontWeight:700,fontSize:12,background:settings.sms_enabled==='true'?'#0A6E47':'#9AA5A0',color:'#fff',cursor:'pointer'}}>{settings.sms_enabled==='true'?'ON':'OFF'}</button>
      </div>
      <Input label="SMS API Key" value={settings.sms_api_key||''} onChange={e=>updateSetting('sms_api_key',e.target.value)}/>
    </div>
    {/* MAINTENANCE */}
    <div className="card" style={{marginBottom:16}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>🔒 System Control</h3>
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <span style={{fontSize:13}}>Maintenance Mode:</span>
        <button onClick={()=>updateSetting('maintenance_mode',settings.maintenance_mode==='true'?'false':'true')} style={{padding:'6px 16px',borderRadius:8,border:'none',fontWeight:700,fontSize:12,background:settings.maintenance_mode==='true'?'#C2412D':'#0A6E47',color:'#fff',cursor:'pointer'}}>{settings.maintenance_mode==='true'?'ON':'OFF'}</button>
      </div>
    </div>
    {/* EMAIL TEST */}
    <EmailTestSection/>
    {/* SYSTEM STATUS */}
    <SystemStatusSection/>
    {/* ACCOUNTANT MANAGEMENT */}
    <AccountantSection/>
    {/* DATA CLEANUP */}
    <DataCleanupSection/>
  </div>;
}

// ===== BROADCAST =====
export function BroadcastPage(){
  const{t}=useLugha();
  const{broadcastNotif}=useApp();const[title,setTitle]=useState('');const[msg,setMsg]=useState('');const[type,setType]=useState('info');
  return <div className="card" style={{maxWidth:500}}>
    <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 16px'}}>📢 Tuma kwa Wote</h3>
    <Sel label={t('Aina')} value={type} onChange={e=>setType(e.target.value)} options={[{value:'info',label:t('Taarifa')},{value:'warning',label:'Onyo'},{value:'success',label:'Mafanikio'}]}/>
    <Input label="Kichwa" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Mf: System Update"/>
    <Area label={t('Ujumbe')} value={msg} onChange={e=>setMsg(e.target.value)} placeholder={t('Ujumbe...')}/>
    <Btn onClick={()=>{if(!title||!msg)return alert(t('Jaza!'));broadcastNotif(type,title,msg);alert(t('Ujumbe umetumwa!'));setTitle('');setMsg('')}}>{IC.send} Tuma</Btn>
  </div>;
}

// ===== SUPPORT TICKETS =====
export function TicketsPage(){
  const{tickets,replyTicket,closeTicket}=useApp();
  const[sel,setSel]=useState(null);const[reply,setReply]=useState('');
  const open=tickets.filter(t=>t.status==='open');const replied=tickets.filter(t=>t.status==='replied');const closed=tickets.filter(t=>t.status==='closed');
  return <div className="page-enter">
    <div className="flex-wrap" style={{marginBottom:16}}>
      <Stat icon={IC.bell} label="Open" value={open.length} color="#C2412D"/>
      <Stat icon={IC.ok} label="Replied" value={replied.length} color="#3B82F6"/>
      <Stat icon={IC.ok} label="Closed" value={closed.length} color="#0A6E47"/>
    </div>
    <div className="card">
      <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 12px'}}>🎫 Support Tickets</h3>
      {tickets.map(t=><div key={t.id} style={{padding:'10px 0',borderBottom:'1px solid #F6F8F7'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:6}}>
          <div><div style={{fontWeight:700,fontSize:13}}>{t.subject}</div><div style={{fontSize:11,color:'#5C6A62'}}>{t.business_name||t.user_email} • {fmtDate(t.created_at)}</div></div>
          <div style={{display:'flex',gap:4}}>
            <Badge color={t.status==='open'?'#C2412D':t.status==='replied'?'#3B82F6':'#0A6E47'}>{t.status}</Badge>
            <Badge color={t.priority==='urgent'?'#C2412D':'#5C6A62'}>{t.priority}</Badge>
          </div>
        </div>
        <div style={{fontSize:12,color:'#475569',marginTop:4,background:'#F6F8F7',padding:8,borderRadius:6}}>{t.message}</div>
        {t.reply&&<div style={{fontSize:12,color:'#0A6E47',marginTop:4,background:'#E6F2EC',padding:8,borderRadius:6}}>Jibu: {t.reply}</div>}
        {t.status!=='closed'&&<div style={{display:'flex',gap:6,marginTop:6}}>
          <Btn v="ghost" style={{padding:'4px 10px',fontSize:11}} onClick={()=>setSel(t.id===sel?null:t.id)}>Jibu</Btn>
          <Btn v="ghost" style={{padding:'4px 10px',fontSize:11}} onClick={()=>closeTicket(t.id)}>Funga</Btn>
        </div>}
        {sel===t.id&&<div style={{marginTop:8}}>
          <Input placeholder="Andika jibu..." value={reply} onChange={e=>setReply(e.target.value)}/>
          <Btn style={{padding:'6px 14px',fontSize:12}} onClick={()=>{replyTicket(t.id,reply);setReply('');setSel(null)}}>Tuma Jibu</Btn>
        </div>}
      </div>)}
      {!tickets.length&&<Empty icon="🎫" text="Hakuna tickets"/>}
    </div>
  </div>;
}

// ===== SECURITY =====
export function SecurityPage(){
  const{t}=useLugha();
  const{loginLogs,systemLogs,exportAllData}=useApp();const[tab,setTab]=useState('login');
  return <div className="card">
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
      <Tabs tabs={[{id:'login',label:'Login Logs'},{id:'system',label:'System Logs'}]} active={tab} onChange={setTab}/>
      <Btn v="outline" style={{padding:'6px 12px',fontSize:11}} onClick={exportAllData}>{IC.dl} Export Data</Btn>
    </div>
    {tab==='login'&&<div style={{maxHeight:500,overflowY:'auto'}}>
      {loginLogs.map((l,i)=><div key={i} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',fontSize:12,display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:4}}>
        <div><span style={{fontWeight:600}}>{l.email}</span> <Badge color={l.action==='login'?'#0A6E47':'#9AA5A0'}>{l.action}</Badge></div>
        <span style={{color:'#9AA5A0',fontSize:11}}>{fmtDate(l.created_at)}</span>
      </div>)}{!loginLogs.length&&<Empty text={t('Hakuna')}/>}
    </div>}
    {tab==='system'&&<div style={{maxHeight:500,overflowY:'auto'}}>
      {systemLogs.map((l,i)=><div key={i} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',fontSize:12}}>
        <span style={{fontWeight:600}}>{l.action}</span> <span style={{color:'#5C6A62'}}>{l.details?.text||''}</span>
        <div style={{fontSize:11,color:'#9AA5A0'}}>{l.user_email} • {fmtDate(l.created_at)}</div>
      </div>)}{!systemLogs.length&&<Empty text={t('Hakuna')}/>}
    </div>}
  </div>;
}

// =====================================================
// BACKUP MANAGEMENT PAGE
// Admin anaweza ku-trigger backup manually + kuona historia
// =====================================================
export function BackupPage(){
  const{t}=useLugha();
  const{supabase,user}=useApp();
  const[backups,setBackups]=React.useState([]);
  const[loading,setLoading]=React.useState(false);
  const[triggering,setTriggering]=React.useState(false);
  
  // Load backup history
  React.useEffect(()=>{
    if(user?.role!=='admin')return;
    (async()=>{
      setLoading(true);
      try{
        const{data}=await supabase.from('backup_logs')
          .select('*')
          .order('created_at',{ascending:false})
          .limit(30);
        setBackups(data||[]);
      }catch(e){console.warn('Load backups:',e)}
      setLoading(false);
    })();
  },[user?.role]);
  
  // Security: Admin only
  if(user?.role!=='admin')return <div style={{padding:40,textAlign:'center',background:'#FFF8E6',borderRadius:16,border:'2px solid #F2B705'}}>
    <div style={{fontSize:60,marginBottom:14}}>🔒</div>
    <h2 style={{fontSize:22,fontWeight:900,color:'#92400E',margin:'0 0 10px'}}>{t('UKURASA WA ADMIN TU')}</h2>
    <p style={{fontSize:14,color:'#78350F'}}>Ukurasa wa backup unasimamiwa na Admin pekee.</p>
  </div>;
  
  const triggerBackup=async()=>{
    if(!window.confirm('Anza backup sasa?\n\nBackup itachukua dakika 1-2.\nEmail ya backup itatumwa kwa: dukalangusolution@gmail.com'))return;
    setTriggering(true);
    try{
      const res=await fetch(API_BASE+'/api/cron/daily-backup',{method:'GET'});
      const data=await res.json();
      if(data.success){
        alert(`✅ BACKUP IMEKAMILIKA!\n\n📊 Rows: ${data.total_rows.toLocaleString()}\n📁 Tables: ${data.total_tables}\n💾 Size: ${data.size_mb} MB\n⏱️ Muda: ${data.duration_seconds}s\n\n📧 Email imetumwa kwa: ${data.email_sent_to}`);
        const{data:newBackups}=await supabase.from('backup_logs').select('*').order('created_at',{ascending:false}).limit(30);
        setBackups(newBackups||[]);
      }else{
        alert('❌ Tatizo: '+(data.error||'Backup imeshindwa'));
      }
    }catch(e){
      alert('❌ Tatizo la mtandao: '+e.message);
    }
    setTriggering(false);
  };
  
  const fmtSize=(bytes)=>{
    if(!bytes)return '0 KB';
    if(bytes<1024)return bytes+' bytes';
    if(bytes<1024*1024)return (bytes/1024).toFixed(1)+' KB';
    return (bytes/1024/1024).toFixed(2)+' MB';
  };
  
  const fmtDuration=(ms)=>{
    if(!ms)return '—';
    if(ms<1000)return ms+'ms';
    return (ms/1000).toFixed(1)+'s';
  };
  
  const lastBackup=backups[0];
  const totalSize=backups.reduce((s,b)=>s+(b.size_bytes||0),0);
  const successCount=backups.filter(b=>b.status==='completed').length;
  const lastBackupDate=lastBackup?new Date(lastBackup.created_at):null;
  const hoursAgo=lastBackupDate?Math.floor((Date.now()-lastBackupDate.getTime())/(1000*60*60)):null;
  const isHealthy=hoursAgo!==null&&hoursAgo<26;
  
  return <div className="page-enter">
    <div style={{marginBottom:16}}>
      <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>💾 Backup ya Database</h2>
      <p style={{fontSize:12,color:'#5C6A62',margin:0}}>{t('Hifadhi na simamia backups za mfumo')}</p>
    </div>
    
    <div style={{
      background: isHealthy?'linear-gradient(140deg,#06502F,#0A6E47)':'linear-gradient(135deg,#DC2626,#991B1B)',
      borderRadius:16,padding:'24px 28px',marginBottom:16,color:'#fff',
      boxShadow:'0 8px 30px rgba(0,0,0,0.15)',
    }}>
      <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:14}}>
        <div style={{fontSize:42}}>{isHealthy?'✅':'⚠️'}</div>
        <div>
          <div style={{fontSize:18,fontWeight:900}}>
            {isHealthy?'Mfumo Salama':lastBackup?'Backup Imechelewa':t('Hakuna Backup Bado')}
          </div>
          <div style={{fontSize:12,opacity:0.9}}>
            {lastBackup?`Backup ya mwisho: ${hoursAgo} saa zilizopita`:t('Anza backup ya kwanza chini')}
          </div>
        </div>
      </div>
      
      {lastBackup&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(120px,100%),1fr))',gap:10,marginTop:14,paddingTop:14,borderTop:'1px solid rgba(255,255,255,0.2)'}}>
        <div>
          <div style={{fontSize:10,opacity:0.85,letterSpacing:1}}>ROWS</div>
          <div style={{fontSize:18,fontWeight:900}}>{(lastBackup.total_rows||0).toLocaleString()}</div>
        </div>
        <div>
          <div style={{fontSize:10,opacity:0.85,letterSpacing:1}}>TABLES</div>
          <div style={{fontSize:18,fontWeight:900}}>{lastBackup.total_tables||0}</div>
        </div>
        <div>
          <div style={{fontSize:10,opacity:0.85,letterSpacing:1}}>SIZE</div>
          <div style={{fontSize:18,fontWeight:900}}>{fmtSize(lastBackup.size_bytes)}</div>
        </div>
        <div>
          <div style={{fontSize:10,opacity:0.85,letterSpacing:1}}>{t('MUDA')}</div>
          <div style={{fontSize:18,fontWeight:900}}>{fmtDuration(lastBackup.duration_ms)}</div>
        </div>
      </div>}
    </div>
    
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(180px,100%),1fr))',gap:12,marginBottom:16}}>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:11,color:'#15803D',fontWeight:700,letterSpacing:0.5}}>BACKUPS ZOTE</div>
        <div style={{fontSize:28,fontWeight:900,color:'#0A6E47',marginTop:4}}>{backups.length}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>siku 30 zilizopita</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:11,color:'#15803D',fontWeight:700,letterSpacing:0.5}}>ZILIZOFANIKIWA</div>
        <div style={{fontSize:28,fontWeight:900,color:'#0A6E47',marginTop:4}}>{successCount}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>{backups.length>0?Math.round(successCount/backups.length*100):0}%</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #3B82F6'}}>
        <div style={{fontSize:11,color:'#1D4ED8',fontWeight:700,letterSpacing:0.5}}>{t('JUMLA YA DATA')}</div>
        <div style={{fontSize:18,fontWeight:900,color:'#3B82F6',marginTop:4}}>{fmtSize(totalSize)}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>hifadhiwa</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:16,borderLeft:'4px solid #8B5CF6'}}>
        <div style={{fontSize:11,color:'#6D28D9',fontWeight:700,letterSpacing:0.5}}>RATIBA</div>
        <div style={{fontSize:14,fontWeight:900,color:'#8B5CF6',marginTop:4}}>Saa 2:00</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>kila usiku</div>
      </div>
    </div>
    
    <div className="card" style={{marginBottom:16,border:'2px solid #C2DED1',background:'linear-gradient(135deg,#E6F2EC,#fff)'}}>
      <div style={{display:'flex',alignItems:'center',gap:14,flexWrap:'wrap'}}>
        <div style={{width:54,height:54,borderRadius:14,background:'#0A6E47',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:28}}>⚡</div>
        <div style={{flex:1,minWidth:200}}>
          <h3 style={{fontSize:16,fontWeight:800,margin:0,color:'#0A6E47'}}>{t('Backup ya Haraka')}</h3>
          <p style={{fontSize:12,color:'#5C6A62',margin:'4px 0 0'}}>Anza backup mara moja — itahifadhiwa kwenye email yako</p>
        </div>
        <button onClick={triggerBackup} disabled={triggering} style={{
          padding:'14px 28px',
          background:triggering?'#86EFAC':'linear-gradient(140deg,#06502F,#0A6E47)',
          color:'#fff',border:'none',borderRadius:12,
          fontWeight:800,fontSize:14,cursor:triggering?'wait':'pointer',
          boxShadow:'0 4px 15px rgba(11,122,59,0.3)',
        }}>{triggering?'⏳ Inafanya backup...':'💾 Anza Backup'}</button>
      </div>
    </div>
    
    <div style={{background:'#EFF6FF',border:'1.5px solid #93C5FD',borderRadius:12,padding:'14px 18px',marginBottom:16,display:'flex',gap:12}}>
      <div style={{fontSize:24}}>💡</div>
      <div style={{flex:1,fontSize:12,color:'#1E40AF',lineHeight:1.6}}>
        <b>{t('Jinsi backup inavyofanya kazi:')}</b><br/>
        • Backup automatic inakuja kila usiku <b>saa 2:00 alfajiri</b><br/>
        • Email yenye backup inatumwa kwa: <b>dukalangusolution@gmail.com</b><br/>
        • Backup ina <b>data zote</b> za mfumo: maduka, mauzo, bidhaa, wateja, n.k.<br/>
        • Hifadhi kwenye Google Drive au Dropbox kwa usalama zaidi<br/>
        • Backup ikipotea, unaweza kuomba msaada wa restore kupitia Live Chat
      </div>
    </div>
    
    <div className="card">
      <h3 style={{fontSize:14,fontWeight:800,color:'#0A6E47',margin:'0 0 14px'}}>📋 Historia ya Backups (Siku 30)</h3>
      
      {loading?<div style={{textAlign:'center',padding:30,color:'#9AA5A0'}}>
        <div style={{fontSize:30,marginBottom:8}}>⏳</div>
        <div style={{fontSize:13}}>Inaleta backups...</div>
      </div>:backups.length>0?<div style={{display:'flex',flexDirection:'column',gap:8,maxHeight:520,overflowY:'auto'}}>
        {backups.map(b=><div key={b.id} style={{
          padding:'14px 16px',background:'#F6F8F7',borderRadius:10,
          borderLeft:`4px solid ${b.status==='completed'?'#0A6E47':b.status==='partial'?'#F2B705':'#C2412D'}`,
          display:'grid',gridTemplateColumns:'auto 1fr auto',gap:12,alignItems:'center',
        }}>
          <div style={{
            width:46,height:46,borderRadius:12,
            background:b.status==='completed'?'#D6EADF':b.status==='partial'?'#FFF8E6':'#F6DED8',
            display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,
          }}>{b.status==='completed'?'✅':b.status==='partial'?'⚠️':'❌'}</div>
          
          <div style={{minWidth:0}}>
            <div style={{fontWeight:800,fontSize:13,color:'#17231D',marginBottom:3}}>
              {new Date(b.created_at).toLocaleString('sw-TZ',{dateStyle:'full',timeStyle:'short'})}
            </div>
            <div style={{fontSize:11,color:'#5C6A62',display:'flex',gap:10,flexWrap:'wrap'}}>
              <span>📊 {(b.total_rows||0).toLocaleString()} rows</span>
              <span>📁 {b.total_tables||0} tables</span>
              <span>💾 {fmtSize(b.size_bytes)}</span>
              <span>⏱️ {fmtDuration(b.duration_ms)}</span>
              {b.errors&&b.errors.length>0&&<span style={{color:'#C2412D'}}>⚠️ {b.errors.length} errors</span>}
            </div>
          </div>
          
          <div style={{
            padding:'4px 12px',borderRadius:8,
            background:b.status==='completed'?'#0A6E47':b.status==='partial'?'#F2B705':'#C2412D',
            color:'#fff',fontWeight:700,fontSize:10,textTransform:'uppercase',letterSpacing:0.5,
          }}>{b.status||'unknown'}</div>
        </div>)}
      </div>:<div style={{textAlign:'center',padding:40,color:'#9AA5A0'}}>
        <div style={{fontSize:50,marginBottom:10}}>💾</div>
        <div style={{fontWeight:700,color:'#5C6A62'}}>{t('Hakuna backup bado')}</div>
        <div style={{fontSize:12,marginTop:4}}>Bonyeza t('Anza Backup') juu kuanza ya kwanza</div>
      </div>}
    </div>
  </div>;
}

// ===== PAYMENTS (Approve/Reject) =====
export function PaymentsPage(){
  const{t}=useLugha();
  const{paymentRequests,approvePayment,rejectPayment,pendingPayments,settings,loadData,user}=useApp();
  const[tab,setTab]=useState('pending');
  const[days,setDays]=useState('30');
  const[rejectId,setRejectId]=useState(null);
  const[rejectReason,setRejectReason]=useState('');
  const[processing,setProcessing]=useState(null);
  const[refreshing,setRefreshing]=useState(false);

  const filtered=tab==='pending'?paymentRequests.filter(p=>p.status==='pending')
    :tab==='approved'?paymentRequests.filter(p=>p.status==='approved')
    :tab==='rejected'?paymentRequests.filter(p=>p.status==='rejected')
    :paymentRequests;

  const handleApprove=async(id)=>{
    if(processing)return;
    // SECURITY: Only accountant can approve payments and generate tokens
    if(user?.role!=='accountant'){
      alert('🔒 USALAMA WA FEDHA\n\nHuwezi kuthibitisha malipo wala kutoa tokens.\n\nMalipo yote yanasimamiwa na Muhasibu pekee kwa udhibiti wa fedha za biashara.\n\nMtaarifu Muhasibu athibitishe malipo haya.');
      return;
    }
    setProcessing(id);
    try{
      const result=await approvePayment(id,+days||30);
      if(result){
        alert(`✅ Imethibitishwa!\n\nToken: ${result.code}\nSiku: ${result.days}\n\nMteja atapata notification na mfumo utafunguka!`);
      }else{
        alert('❌ Tatizo! Jaribu tena.');
      }
    }catch(e){
      console.error('Approve error:',e);
      alert(t('Tatizo la mfumo. Jaribu tena.'));
    }
    setProcessing(null);
  };

  const handleReject=(id)=>{setRejectId(id);setRejectReason('')};

  const confirmReject=async()=>{
    if(!rejectId)return;
    setProcessing(rejectId);
    try{
      await rejectPayment(rejectId,rejectReason||t('Transaction ID si sahihi'));
      alert('Malipo yamekataliwa. Mteja atapata taarifa.');
    }catch(e){console.error('Reject error:',e)}
    setProcessing(null);setRejectId(null);setRejectReason('');
  };

  const handleRefresh=async()=>{
    setRefreshing(true);
    await loadData(user?.id,'admin',null);
    setRefreshing(false);
  };

  const totalRevenue=paymentRequests.filter(p=>p.status==='approved').reduce((a,p)=>a+(p.amount||0),0);

  return <div className="page-enter">
    {/* Security Notice for Admin */}
    {user?.role==='admin'&&<div style={{
      background:'linear-gradient(135deg,#FFF8E6,#FDF0CC)',
      border:'2px solid #F2B705',
      borderRadius:12,
      padding:'14px 18px',
      marginBottom:16,
      display:'flex',
      alignItems:'center',
      gap:14,
    }}>
      <div style={{fontSize:32}}>🔒</div>
      <div style={{flex:1}}>
        <div style={{fontWeight:800,fontSize:14,color:'#92400E',marginBottom:4}}>USALAMA WA FEDHA — Tu Muhasibu Anaweza Kuthibitisha</div>
        <div style={{fontSize:12,color:'#78350F',lineHeight:1.5}}>{t('Malipo yote yanasimamiwa na')}<b>Muhasibu</b> pekee. Wewe Admin unaweza kuona malipo lakini huwezi kuthibitisha au kutoa tokens. Hii ni kwa udhibiti wa fedha za biashara.
        </div>
      </div>
    </div>}
    
    {/* Stats */}
    <div className="flex-wrap" style={{marginBottom:16}}>
      <Stat icon={IC.bell} label="Inasubiri" value={pendingPayments.length} color="#F2B705"/>
      <Stat icon={IC.ok} label="Zimethibitishwa" value={paymentRequests.filter(p=>p.status==='approved').length} color="#0A6E47"/>
      <Stat icon={IC.warn} label="Zimekataliwa" value={paymentRequests.filter(p=>p.status==='rejected').length} color="#C2412D"/>
      <Stat icon={IC.dollar} label={t('Mapato')} value={`TZS ${totalRevenue.toLocaleString()}`} color="#0A6E47"/>
    </div>

    {/* Days + Refresh */}
    <div className="card" style={{marginBottom:16,display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <span style={{fontSize:13,fontWeight:600}}>{t('Siku za Token:')}</span>
      <div style={{width:80}}><Input type="number" value={days} onChange={e=>setDays(e.target.value)}/></div>
      <div style={{display:'flex',gap:4}}>
        {[7,14,30,60,90].map(d=><button key={d} onClick={()=>setDays(String(d))} style={{padding:'5px 10px',borderRadius:6,border:days===String(d)?'2px solid #0A6E47':'1px solid #D6E2DB',background:days===String(d)?'#E6F2EC':'#fff',fontSize:11,fontWeight:600,cursor:'pointer',color:days===String(d)?'#0A6E47':'#5C6A62'}}>{d}</button>)}
      </div>
      <button onClick={handleRefresh} disabled={refreshing} style={{marginLeft:'auto',padding:'6px 14px',borderRadius:8,border:'1px solid #D6E2DB',background:refreshing?'#E6F2EC':'#fff',fontSize:12,fontWeight:600,cursor:'pointer',color:'#0A6E47',display:'flex',alignItems:'center',gap:4}}>
        {refreshing?'⏳ Inapakia...':'🔄 Refresh'}
      </button>
    </div>

    {/* Tabs */}
    <div style={{display:'flex',gap:4,marginBottom:14,flexWrap:'wrap'}}>
      {[
        {id:'pending',label:`⏳ Inasubiri (${pendingPayments.length})`,color:'#F2B705'},
        {id:'approved',label:`✅ Zimethibitishwa (${paymentRequests.filter(p=>p.status==='approved').length})`,color:'#0A6E47'},
        {id:'rejected',label:`❌ Zimekataliwa (${paymentRequests.filter(p=>p.status==='rejected').length})`,color:'#C2412D'},
        {id:'all',label:`📋 Zote (${paymentRequests.length})`,color:'#5C6A62'},
      ].map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{padding:'8px 16px',borderRadius:10,border:tab===t.id?`2px solid ${t.color}`:'1.5px solid #D6E2DB',background:tab===t.id?t.color+'15':'#fff',fontWeight:tab===t.id?700:500,fontSize:12,cursor:'pointer',color:tab===t.id?t.color:'#5C6A62'}}>{t.label}</button>)}
    </div>

    {/* Pending Alert */}
    {pendingPayments.length>0&&tab!=='pending'&&<div style={{background:'#FFF8E6',border:'1px solid #F2D98B',borderRadius:12,padding:'10px 16px',marginBottom:14,display:'flex',justifyContent:'space-between',alignItems:'center',cursor:'pointer'}} onClick={()=>setTab('pending')}>
      <span style={{fontSize:13,color:'#92400E',fontWeight:700}}>💰 Malipo {pendingPayments.length} yanasubiri kuthibitishwa!</span>
      <span style={{fontSize:12,color:'#F2B705',fontWeight:600}}>Bonyeza kuona →</span>
    </div>}

    {/* Payment Cards */}
    <div className="card">
      {filtered.length?filtered.map(p=><div key={p.id} style={{padding:'16px 0',borderBottom:'1px solid #F6F8F7'}}>
        {/* Header */}
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:8,marginBottom:10}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:42,height:42,borderRadius:10,background:p.status==='pending'?'#FFF8E6':p.status==='approved'?'#E6F2EC':'#FBECE9',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>
              {p.status==='pending'?'⏳':p.status==='approved'?'✅':'❌'}
            </div>
            <div>
              <div style={{fontWeight:700,fontSize:15}}>{p.business_name||'—'}</div>
              <div style={{fontSize:12,color:'#5C6A62'}}>{p.user_email}</div>
              <div style={{fontSize:11,color:'#9AA5A0'}}>{new Date(p.created_at).toLocaleString('sw-TZ')}</div>
            </div>
          </div>
          <Badge color={p.status==='pending'?'#F2B705':p.status==='approved'?'#0A6E47':'#C2412D'}>
            {p.status==='pending'?'INASUBIRI':p.status==='approved'?'IMETHIBITISHWA':'IMEKATALIWA'}
          </Badge>
        </div>

        {/* Payment Details */}
        <div style={{background:'#F6F8F7',borderRadius:12,padding:12,display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
          <div>
            <div style={{fontSize:10,color:'#9AA5A0',fontWeight:600}}>TRANSACTION ID</div>
            <div style={{fontWeight:700,fontFamily:'monospace',fontSize:14,color:'#17231D',marginTop:2}}>{p.transaction_id}</div>
          </div>
          <div>
            <div style={{fontSize:10,color:'#9AA5A0',fontWeight:600}}>{t('KIASI')}</div>
            <div style={{fontWeight:800,fontSize:18,color:'#0A6E47',marginTop:2}}>TZS {(p.amount||0).toLocaleString()}</div>
          </div>
          <div>
            <div style={{fontSize:10,color:'#9AA5A0',fontWeight:600}}>NJIA</div>
            <div style={{fontWeight:600,fontSize:13,marginTop:2}}>{p.payment_method||'HALOPESA'}</div>
          </div>
          <div>
            <div style={{fontSize:10,color:'#9AA5A0',fontWeight:600}}>{t('SIMU')}</div>
            <div style={{fontWeight:600,fontSize:13,marginTop:2}}>{p.phone||'—'}</div>
          </div>
        </div>

        {/* Approved info */}
        {p.status==='approved'&&p.token_code&&<div style={{background:'#E6F2EC',borderRadius:10,padding:'8px 12px',marginTop:8,display:'flex',justifyContent:'space-between',alignItems:'center',border:'1px solid #C2DED1'}}>
          <div style={{fontSize:12,color:'#15803D'}}>🔑 Token: <b style={{fontFamily:'monospace'}}>{p.token_code}</b></div>
          <div style={{fontSize:12,color:'#15803D'}}>📅 Siku: <b>{p.days_given}</b></div>
        </div>}

        {/* Rejected info */}
        {p.status==='rejected'&&<div style={{background:'#FBECE9',borderRadius:10,padding:'8px 12px',marginTop:8,fontSize:12,color:'#B91C1C',border:'1px solid #F0D9D4'}}>
          ❌ Sababu: {p.reject_reason||t('Transaction ID si sahihi')}
        </div>}

        {/* Vitendo — kwa Muhasibu PEKEE (wengine wanaona tu) */}
        {p.status==='pending'&&(user?.role==='accountant'
          ?<div style={{display:'flex',gap:8,marginTop:12}}>
            <button onClick={()=>handleApprove(p.id)} disabled={!!processing} style={{flex:1,padding:'12px 0',background:processing===p.id?'#86EFAC':'#0A6E47',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:15,cursor:processing?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:6,transition:'all 0.2s'}}>
              {processing===p.id?'⏳ Inathibitisha...':'✅ Thibitisha (Siku '+days+')'}
            </button>
            <button onClick={()=>handleReject(p.id)} disabled={!!processing} style={{padding:'12px 20px',background:'#FBECE9',color:'#C2412D',border:'1.5px solid #F0D9D4',borderRadius:12,fontWeight:700,fontSize:14,cursor:'pointer'}}>❌</button>
          </div>
          :<div style={{marginTop:12,padding:'10px 12px',background:'#F6F8F7',borderRadius:10,fontSize:12,color:'#5C6A62',textAlign:'center',fontWeight:600}}>
            🔒 Muhasibu pekee ndiye anaweza kuthibitisha au kukataa
          </div>)}
      </div>):<div style={{textAlign:'center',padding:40}}>
        <div style={{fontSize:40,marginBottom:12}}>{tab==='pending'?'✅':'📋'}</div>
        <div style={{fontSize:16,fontWeight:700,color:'#17231D',marginBottom:6}}>{tab==='pending'?'Hakuna Malipo Yanasubiri':t('Hakuna Malipo')}</div>
        <div style={{fontSize:13,color:'#5C6A62'}}>{tab==='pending'?'Mteja akilipa na kutuma ombi, litaonekana hapa.':t('Badilisha tab kuona malipo mengine.')}</div>
        <button onClick={handleRefresh} style={{marginTop:16,padding:'8px 20px',borderRadius:10,border:'1px solid #D6E2DB',background:'#fff',fontSize:13,fontWeight:600,cursor:'pointer',color:'#0A6E47'}}>🔄 Refresh</button>
      </div>}
    </div>

    {/* Reject Modal */}
    {rejectId&&<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999,padding:16}} onClick={()=>setRejectId(null)}>
      <div style={{background:'#fff',borderRadius:16,padding:24,maxWidth:400,width:'100%'}} onClick={e=>e.stopPropagation()}>
        <h3 style={{margin:'0 0 12px',fontSize:16,fontWeight:700}}>❌ Sababu ya Kukataa</h3>
        <Input label="Sababu" value={rejectReason} onChange={e=>setRejectReason(e.target.value)} placeholder={t('Mf: Transaction ID si sahihi')}/>
        <div style={{display:'flex',gap:8,marginTop:12}}>
          <button onClick={confirmReject} disabled={!!processing} style={{flex:1,padding:12,background:'#C2412D',color:'#fff',border:'none',borderRadius:10,fontWeight:700,cursor:'pointer'}}>Kataa</button>
          <button onClick={()=>setRejectId(null)} style={{flex:1,padding:12,background:'#F6F8F7',color:'#475569',border:'none',borderRadius:10,fontWeight:700,cursor:'pointer'}}>Ghairi</button>
        </div>
      </div>
    </div>}
  </div>;
}

// ===== MARKETING PARTNERS MANAGEMENT =====
export function PartnersPage(){
  const{t}=useLugha();
  const{partners,createPartner,updatePartner,deletePartner}=useApp();
  const[modal,setModal]=useState(false);
  const[f,setF]=useState({name:'',email:'',phone:'',password:'partner123',commission:10});

  return <div className="page-enter">
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:8}}>
      <h3 style={{fontSize:15,fontWeight:700,margin:0}}>Washirika wa Masoko ({partners.length})</h3>
      <Btn onClick={()=>setModal(true)}>{IC.plus} Ongeza Mshirika</Btn>
    </div>

    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(300px,100%),1fr))',gap:12}}>
      {partners.map(p=><div key={p.id} className="card">
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
          <div style={{width:44,height:44,borderRadius:'50%',background:'linear-gradient(135deg,#8B5CF6,#6D28D9)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:18,fontWeight:700}}>{p.name?.[0]?.toUpperCase()}</div>
          <div style={{flex:1}}>
            <div style={{fontWeight:700,fontSize:15}}>{p.name}</div>
            <div style={{fontSize:12,color:'#5C6A62'}}>{p.email}</div>
            {p.phone&&<div style={{fontSize:11,color:'#9AA5A0'}}>{p.phone}</div>}
          </div>
          <Badge color={p.status==='active'?'#0A6E47':'#C2412D'}>{p.status==='active'?'Active':'Disabled'}</Badge>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
          <div style={{background:'#F6F8F7',borderRadius:8,padding:'6px 10px'}}><div style={{fontSize:10,color:'#9AA5A0'}}>Commission</div><div style={{fontWeight:700,fontSize:16,color:'#8B5CF6'}}>{p.commission_rate||10}%</div></div>
          <div style={{background:'#F6F8F7',borderRadius:8,padding:'6px 10px'}}><div style={{fontSize:10,color:'#9AA5A0'}}>Tangu</div><div style={{fontWeight:600,fontSize:12}}>{fmtDate(p.created_at)}</div></div>
        </div>
        <div style={{display:'flex',gap:6}}>
          <Btn v={p.status==='active'?'warning':'primary'} style={{flex:1,justifyContent:'center',padding:'6px 10px',fontSize:11}} onClick={()=>updatePartner(p.id,{status:p.status==='active'?'disabled':'active'})}>{p.status==='active'?'Zima':'Washa'}</Btn>
          <Btn v="danger" style={{padding:'6px 10px',fontSize:11}} onClick={()=>window.confirm(`Futa "${p.name}"?`)&&deletePartner(p.id)}>{t('Futa')}</Btn>
        </div>
      </div>)}
    </div>
    {!partners.length&&<div className="card" style={{marginTop:12}}><Empty icon="🤝" text="Ongeza mshirika wa kwanza wa masoko"/></div>}

    <div style={{background:'#EFF6FF',borderRadius:12,padding:'12px 16px',marginTop:16,fontSize:12,color:'#1E40AF',lineHeight:1.6}}>
      <b>{t('Jinsi inavyofanya kazi:')}</b> Mshirika anaingia kwa email na password yake. Anaona Dashboard ya Masoko yenye wateja, masupervaiza, pipeline, kamisheni, na ripoti. HAONI data za mauzo ya wateja — usalama umehakikishwa.
    </div>

    <Modal open={modal} onClose={()=>setModal(false)} title={t('Ongeza Mshirika wa Masoko')}>
      <PhoneNameInput label={t('Simu')} value={f.phone} onChange={e=>setF({...f,phone:e.target.value})} currentName={f.name} onName={n=>setF(p=>({...p,name:n}))}/>
      <Input label={t('Jina Kamili *')} value={f.name} onChange={e=>setF({...f,name:e.target.value})} placeholder={t('Jina kamili')}/>
      <Input label={t('Email *')} type="email" value={f.email} onChange={e=>setF({...f,email:e.target.value})} placeholder="email@mfano.com"/>
      <Input label="Password" value={f.password} onChange={e=>setF({...f,password:e.target.value})}/>
      <Input label="Commission %" type="number" value={f.commission} onChange={e=>setF({...f,commission:+e.target.value})}/>
      <Btn onClick={async()=>{
        if(!f.name||!f.email)return alert(t('Jaza jina na email!'));
        const result=await createPartner(f.name,f.email,f.password,f.phone,f.commission);
        if(result){alert('Mshirika amesajiliwa! Anaweza kuingia kwa email: '+f.email);setModal(false);setF({name:'',email:'',phone:'',password:'partner123',commission:10})}
      }} style={{width:'100%',justifyContent:'center',marginTop:8}}>{IC.ok} Sajili Mshirika</Btn>
    </Modal>
  </div>;
}

// ===== ACTIVITY FEED (Live) =====
export function ActivityFeedPage(){
  const{activityFeed}=useApp();
  const[filter,setFilter]=useState('all');
  const filtered=filter==='all'?activityFeed:activityFeed.filter(a=>a.type===filter);

  return <div className="page-enter">
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16,flexWrap:'wrap',gap:8}}>
      <h3 style={{fontSize:16,fontWeight:700,margin:0}}>⚡ Activity Feed (Live)</h3>
      <div style={{fontSize:12,color:'#5C6A62'}}>Masaa 24 yaliyopita</div>
    </div>
    <div style={{display:'flex',gap:4,marginBottom:14,flexWrap:'wrap'}}>
      {[{v:'all',l:'Zote',c:activityFeed.length},{v:'login',l:'🔑 Login'},{v:'sale',l:'🛒 Mauzo'},{v:'signup',l:'🆕 Wapya'},{v:'payment',l:'💰 Malipo'}].map(f=>
        <button key={f.v} onClick={()=>setFilter(f.v)} style={{padding:'6px 12px',borderRadius:8,border:filter===f.v?'2px solid #0A6E47':'1px solid #D6E2DB',background:filter===f.v?'#E6F2EC':'#fff',fontSize:11,fontWeight:filter===f.v?700:500,cursor:'pointer',color:filter===f.v?'#0A6E47':'#5C6A62'}}>{f.l}</button>
      )}
    </div>
    <div className="card">
      {filtered.length?filtered.map((a,i)=>(
        <div key={i} style={{padding:'10px 12px',borderLeft:`3px solid ${a.color}`,marginBottom:8,borderRadius:'0 8px 8px 0',background:'#FAFAFA',display:'flex',gap:10,alignItems:'center'}}>
          <span style={{fontSize:20}}>{a.icon}</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:600,fontSize:13}}>{a.title}</div>
            {a.biz&&<div style={{fontSize:11,color:'#9AA5A0'}}>{a.biz}</div>}
          </div>
          <div style={{fontSize:11,color:'#9AA5A0',whiteSpace:'nowrap'}}>{fmtDate(a.time)}</div>
        </div>
      )):<Empty icon="⚡" text="Hakuna shughuli za hivi karibuni"/>}
    </div>
  </div>;
}

// ===== SYSTEM USAGE REPORT =====
export function SystemUsagePage(){
  const{t}=useLugha();
  const{systemUsage}=useApp();const su=systemUsage;
  return <div className="page-enter">
    <h3 style={{fontSize:16,fontWeight:700,margin:'0 0 16px'}}>📊 System Usage Report</h3>
    <div className="flex-wrap" style={{marginBottom:20}}>
      <Stat icon={IC.people} label={t('Active Leo')} value={su.activeToday} color="#0A6E47" sub={t('wanatumia leo')}/>
      <Stat icon={IC.people} label={t('Active Wiki')} value={su.activeWeek} color="#3B82F6" sub={t('wiki hii')}/>
      <Stat icon={IC.cart} label={t('Mauzo Leo')} value={su.salesToday} color="#0A6E47"/>
      <Stat icon={IC.store} label={t('Maduka')} value={su.totalBiz} color="#8B5CF6"/>
    </div>

    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(300px,100%),1fr))',gap:16}}>
      {/* Feature Usage */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:700,margin:'0 0 12px'}}>🔧 Features Zinazotumika (Wiki Hii)</h3>
        {Object.entries(su.features||{}).sort((a,b)=>b[1]-a[1]).map(([name,count])=>{
          const max=Math.max(...Object.values(su.features||{}),1);
          const pct=Math.round(count/max*100);
          const labels={mauzo:'🛒 Mauzo',bidhaa:'📦 Bidhaa',matumizi:'💰 Matumizi',wateja:'👥 Wateja',deni:'📋 Deni',matawi:'🏪 Matawi'};
          return <div key={name} style={{marginBottom:10}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:3}}>
              <span style={{fontWeight:600}}>{labels[name]||name}</span>
              <span style={{fontWeight:700,color:'#0A6E47'}}>{count}</span>
            </div>
            <div style={{height:8,background:'#F6F8F7',borderRadius:4,overflow:'hidden'}}>
              <div style={{height:'100%',width:`${pct}%`,background:'#0A6E47',borderRadius:4}}/>
            </div>
          </div>;
        })}
      </div>

      {/* Key Metrics */}
      <div className="card">
        <h3 style={{fontSize:14,fontWeight:700,margin:'0 0 12px'}}>📋 Takwimu Muhimu</h3>
        {[
          {label:t('Wanatumia Leo'),value:su.activeToday,icon:'👤'},
          {label:t('Wanatumia Wiki'),value:su.activeWeek,icon:'👥'},
          {label:t('Mauzo Leo'),value:su.salesToday,icon:'🛒'},
          {label:t('Mauzo Wiki'),value:su.salesWeek,icon:'📈'},
          {label:t('Bidhaa Jumla'),value:su.prodTotal,icon:'📦'},
          {label:t('Wateja Jumla'),value:su.custTotal,icon:'🤝'},
          {label:t('Maduka'),value:su.totalBiz,icon:'🏪'},
          {label:'Feature Bora',value:su.topFeature?`${su.topFeature.name} (${su.topFeature.count})`:'-',icon:'⭐'},
        ].map(m=><div key={m.label} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid #F6F8F7'}}>
          <span style={{fontSize:13}}>{m.icon} {m.label}</span>
          <span style={{fontWeight:700,fontSize:14}}>{m.value}</span>
        </div>)}
      </div>
    </div>
  </div>;
}

// ===== EMAIL TEMPLATES EDITOR =====
export function EmailTemplatesPage(){
  const{t}=useLugha();
  const{updateSetting,settings}=useApp();
  const templates=[
    {key:'email_welcome_subject',label:'Welcome Email — Kichwa',default:'🎉 Karibu kwenye Duka Langu!'},
    {key:'email_welcome_body',label:t('Welcome Email — Ujumbe'),default:'Asante kwa kujisajili! Tumia mfumo wote kwa siku 5 bure.'},
    {key:'email_expiry_subject',label:t('Muda Unaisha — Kichwa'),default:'⏳ Muda Unakaribia Kuisha!'},
    {key:'email_expiry_body',label:t('Muda Unaisha — Ujumbe'),default:'Muda wako wa mfumo utaisha hivi karibuni. Lipa sasa kuendelea.'},
    {key:'email_payment_subject',label:t('Malipo Mapya — Kichwa'),default:'💰 MALIPO MAPYA!'},
    {key:'email_lowstock_subject',label:'Stock Inaisha — Kichwa',default:'📦 Bidhaa Zinaisha!'},
    {key:'email_lowstock_body',label:t('Stock Inaisha — Ujumbe'),default:'Bidhaa zifuatazo ziko chini ya kiwango. Agiza haraka!'},
    {key:'email_promo_subject',label:'Promotion — Kichwa',default:'🎉 Offer Maalum!'},
    {key:'email_promo_body',label:t('Promotion — Ujumbe'),default:''},
    {key:'email_footer',label:t('Footer ya Email Zote'),default:t('Duka Langu — Together for the better')},
  ];
  const[saved,setSaved]=useState(false);

  return <div style={{maxWidth:600}}>
    <h3 style={{fontSize:16,fontWeight:700,margin:'0 0 6px'}}>✉️ Email Templates</h3>
    <p style={{fontSize:13,color:'#5C6A62',marginBottom:16}}>Hariri ujumbe wa email bila kuandika code. Mabadiliko yataonekana kwenye email zote zinazotumwa.</p>

    {templates.map(t=>(
      <div key={t.key} style={{marginBottom:14}}>
        <label style={{display:'block',fontSize:12,fontWeight:700,color:'#475569',marginBottom:4}}>{t.label}</label>
        {t.key.includes('body')||t.key.includes('footer')?
          <textarea value={settings[t.key]||t.default} onChange={e=>{updateSetting(t.key,e.target.value);setSaved(false)}} style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #D6E2DB',fontSize:13,outline:'none',resize:'vertical',minHeight:60,fontFamily:'inherit',boxSizing:'border-box'}}/>:
          <input value={settings[t.key]||t.default} onChange={e=>{updateSetting(t.key,e.target.value);setSaved(false)}} style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #D6E2DB',fontSize:13,outline:'none',boxSizing:'border-box'}}/>
        }
      </div>
    ))}

    <div style={{background:'#EFF6FF',borderRadius:10,padding:'10px 14px',marginBottom:14,fontSize:12,color:'#1E40AF'}}>
      💡 <b>{t('Jinsi inavyofanya kazi:')}</b> Email templates zinabadilishwa moja kwa moja. Ukibadilisha kichwa au ujumbe hapa, email zitakuja na ujumbe mpya.
    </div>

    <Btn onClick={()=>{setSaved(true);alert('Templates zimehifadhiwa!')}} style={{width:'100%',justifyContent:'center'}}>💾 Hifadhi Templates</Btn>
  </div>;
}

// ===== ADMIN FULL REPORTS =====
export function AdminReportsPage(){
  const{t}=useLugha();
  const{businesses,paymentRequests,promoCodes,agentLeaderboard,loginLogs,sales}=useApp();
  const active=businesses.filter(b=>b.token_active&&!b.is_suspended);
  const trial=businesses.filter(b=>!b.token_active&&!b.is_suspended);
  const expired=businesses.filter(b=>b.is_suspended||(!b.token_active&&b.trial_end&&new Date(b.trial_end)<new Date()));
  const approved=paymentRequests.filter(p=>p.status==='approved');
  const totalRev=approved.reduce((a,p)=>a+(p.amount||0),0);
  const monthMap={};businesses.forEach(b=>{const m=b.created_at?.slice(0,7);if(m)monthMap[m]=(monthMap[m]||0)+1});
  const monthData=Object.entries(monthMap).slice(-6).map(([m,c])=>({month:m,count:c}));

  const exportPDF=()=>{
    const w=window.open('','_blank');
    w.document.write(`<!DOCTYPE html><html><head><title>{t('Duka Langu Report')}</title><style>
      body{font-family:Arial,sans-serif;margin:30px;color:#17231D}
      h1{color:#0A6E47;border-bottom:3px solid #0A6E47;padding-bottom:8px}
      h2{color:#17231D;margin-top:24px}
      table{width:100%;border-collapse:collapse;margin:12px 0}
      th{background:#0A6E47;color:#fff;padding:10px;text-align:left;font-size:13px}
      td{padding:8px 10px;border-bottom:1px solid #D6E2DB;font-size:12px}
      tr:nth-child(even){background:#F6F8F7}
      .stat{display:inline-block;background:#E6F2EC;border:1px solid #C2DED1;border-radius:10px;padding:12px 20px;margin:6px;text-align:center;min-width:100px}
      .stat .num{font-size:24px;font-weight:900;color:#0A6E47}
      .stat .lbl{font-size:11px;color:#5C6A62}
      .badge{display:inline-block;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700}
      .active{background:#E6F2EC;color:#15803D}
      .trial{background:#FFF8E6;color:#92400E}
      .expired{background:#FBECE9;color:#B91C1C}
      @media print{body{margin:15px}}
    </style></head><body>
    <div style="display:flex;align-items:center;gap:14;margin-bottom:20px">
      <div><h1 style="margin:0;font-size:24px">{t('DUKA LANGU — RIPOTI KAMILI')}</h1>
      <div style="color:#5C6A62;font-size:12px">Tarehe: ${new Date().toLocaleDateString('sw-TZ')} | Duka Langu</div></div>
    </div>
    <div style="margin:16px 0">
      <div class="stat"><div class="num">${businesses.length}</div><div class="lbl">{t('Maduka Jumla')}</div></div>
      <div class="stat"><div class="num">${active.length}</div><div class="lbl">Active</div></div>
      <div class="stat"><div class="num">${trial.length}</div><div class="lbl">Trial</div></div>
      <div class="stat"><div class="num">${expired.length}</div><div class="lbl">Expired</div></div>
      <div class="stat"><div class="num">TZS ${totalRev.toLocaleString()}</div><div class="lbl">{t('Mapato Jumla')}</div></div>
      <div class="stat"><div class="num">${promoCodes.length}</div><div class="lbl">{t('Mawakala')}</div></div>
    </div>
    <h2>Wateja Wote (${businesses.length})</h2>
    <table><tr><th>#</th><th>{t('Jina')}</th><th>Email</th><th>{t('Simu')}</th><th>Plan</th><th>{t('Hali')}</th><th>Tarehe</th></tr>
    ${businesses.map((b,i)=>`<tr><td>${i+1}</td><td><b>${b.name||''}</b></td><td>${b.email||''}</td><td>${b.phone||''}</td><td>${(b.plan||'trial').toUpperCase()}</td><td><span class="badge ${b.token_active?'active':b.is_suspended?'expired':'trial'}">${b.token_active?'Active':b.is_suspended?'Expired':'Trial'}</span></td><td>${new Date(b.created_at).toLocaleDateString('sw-TZ')}</td></tr>`).join('')}
    </table>
    <h2>Malipo Yaliyothibitishwa (${approved.length})</h2>
    <table><tr><th>#</th><th>{t('Biashara')}</th><th>{t('Kiasi')}</th><th>Transaction</th><th>Njia</th><th>Tarehe</th></tr>
    ${approved.map((p,i)=>`<tr><td>${i+1}</td><td>${p.business_name||''}</td><td>TZS ${(p.amount||0).toLocaleString()}</td><td>${p.transaction_id||''}</td><td>${p.payment_method||''}</td><td>${new Date(p.created_at).toLocaleDateString('sw-TZ')}</td></tr>`).join('')}
    </table>
    <h2>Mawakala (${agentLeaderboard.length})</h2>
    <table><tr><th>#</th><th>{t('Jina')}</th><th>{t('Simu')}</th><th>Code</th><th>{t('Wateja')}</th><th>Active</th><th>Daraja</th><th>Kamisheni</th></tr>
    ${agentLeaderboard.map((a,i)=>`<tr><td>${i+1}</td><td>${a.agent_name||''}</td><td>${a.agent_phone||''}</td><td>${a.code||''}</td><td>${a.clients}</td><td>${a.activeClients}</td><td>${a.tier?.emoji||''} ${a.tier?.name||''}</td><td>TZS ${(a.commission||0).toLocaleString()}</td></tr>`).join('')}
    </table>
    <h2>{t('Usajili kwa Mwezi')}</h2>
    <table><tr><th>{t('Mwezi')}</th><th>{t('Wateja Wapya')}</th></tr>
    ${monthData.map(d=>`<tr><td>${d.month}</td><td>${d.count}</td></tr>`).join('')}
    </table>
    <div style="margin-top:30px;border-top:2px solid #0A6E47;padding-top:12px;text-align:center;color:#5C6A62;font-size:11px">
      PesaFly / Duka Langu — pesafly1@gmail.com | +255 628 986 770<br/>
      Ripoti imetolewa: ${new Date().toLocaleString('sw-TZ')}
    </div>
    </body></html>`);
    w.document.close();
    setTimeout(()=>w.print(),500);
  };

  return <div className="page-enter">
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16,flexWrap:'wrap',gap:8}}>
      <h3 style={{fontSize:16,fontWeight:700,margin:0}}>📋 Ripoti Kamili ya Mfumo</h3>
      <button onClick={exportPDF} style={{padding:'8px 18px',borderRadius:10,border:'none',background:'#0A6E47',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',gap:6}}>📥 Pakua PDF</button>
    </div>
    <div className="flex-wrap" style={{marginBottom:20}}>
      <Stat icon={IC.store} label={t('Maduka')} value={businesses.length} color="#0A6E47" sub={`${active.length} active`}/>
      <Stat icon={IC.clock} label="Trial" value={trial.length} color="#F2B705"/>
      <Stat icon={IC.warn} label="Expired" value={expired.length} color="#C2412D"/>
      <Stat icon={IC.dollar} label={t('Mapato')} value={`TZS ${totalRev.toLocaleString()}`} color="#3B82F6"/>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(340px,100%),1fr))',gap:16}}>
      {/* Active Customers */}
      <div className="card"><h3 style={{fontSize:14,fontWeight:700,margin:'0 0 10px',color:'#0A6E47'}}>✅ Active ({active.length})</h3>
        <div style={{maxHeight:300,overflowY:'auto'}}>{active.map(b=><div key={b.id} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',fontSize:12}}>
          <div><b>{b.name}</b><br/><span style={{color:'#9AA5A0'}}>{b.email}</span></div>
          <div style={{textAlign:'right'}}><Badge color="#8B5CF6">{b.plan||'basic'}</Badge><br/><span style={{fontSize:10,color:'#9AA5A0'}}>{b.phone||''}</span></div>
        </div>)}{!active.length&&<Empty icon="✅" text={t('Hakuna')}/>}</div>
      </div>
      {/* Trial */}
      <div className="card"><h3 style={{fontSize:14,fontWeight:700,margin:'0 0 10px',color:'#F2B705'}}>⏳ Trial ({trial.length})</h3>
        <div style={{maxHeight:300,overflowY:'auto'}}>{trial.map(b=><div key={b.id} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',fontSize:12}}>
          <div><b>{b.name}</b><br/><span style={{color:'#9AA5A0'}}>{b.email}</span></div>
          <Badge color="#F2B705">Trial</Badge>
        </div>)}{!trial.length&&<Empty icon="⏳" text={t('Hakuna')}/>}</div>
      </div>
      {/* Expired */}
      <div className="card"><h3 style={{fontSize:14,fontWeight:700,margin:'0 0 10px',color:'#C2412D'}}>❌ Expired / Suspended ({expired.length})</h3>
        <div style={{maxHeight:300,overflowY:'auto'}}>{expired.map(b=><div key={b.id} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',fontSize:12}}>
          <div><b>{b.name}</b><br/><span style={{color:'#9AA5A0'}}>{b.email}</span></div>
          <Badge color="#C2412D">Expired</Badge>
        </div>)}{!expired.length&&<Empty icon="❌" text={t('Hakuna')}/>}</div>
      </div>
      {/* Revenue */}
      <div className="card"><h3 style={{fontSize:14,fontWeight:700,margin:'0 0 10px'}}>💰 Malipo ({approved.length})</h3>
        <div style={{maxHeight:300,overflowY:'auto'}}>{approved.slice(0,20).map(p=><div key={p.id} style={{padding:'6px 0',borderBottom:'1px solid #F6F8F7',display:'flex',justifyContent:'space-between',fontSize:12}}>
          <div><b>{p.business_name}</b><br/><span style={{color:'#9AA5A0',fontFamily:'monospace'}}>{p.transaction_id}</span></div>
          <div style={{textAlign:'right',fontWeight:700,color:'#0A6E47'}}>TZS {(p.amount||0).toLocaleString()}</div>
        </div>)}</div>
      </div>
    </div>
  </div>;
}

// ===== INFO UPDATE REQUESTS PAGE =====
export function InfoRequestsPage(){
  const{t}=useLugha();
  const{updateBiz,supabase}=useApp();
  const[requests,setRequests]=useState([]);
  const[loaded,setLoaded]=useState(false);
  const[tab,setTab]=useState('pending');
  const[processing,setProcessing]=useState(null);

  useEffect(()=>{
    if(loaded)return;
    supabase?.from('info_update_requests').select('*').order('created_at',{ascending:false})
      .then(({data})=>{setRequests(data||[]);setLoaded(true)});
  },[loaded]);

  const filtered=requests.filter(r=>r.status===tab);

  const approveRequest=async(req)=>{
    if(!confirm(`Thibitisha mabadiliko ya ${req.business_name}?\n\nMabadiliko yatafanyika sasa.`))return;
    setProcessing(req.id);

    // ===== EMAIL: badilisha kwenye Supabase Auth kwanza (ili aweze kuingia) =====
    if(req.new_email){
      try{
        const{d}=await ombiLaAdmin(supabase,{old_email:req.old_email||req.current_email,new_email:req.new_email,business_id:req.business_id});
        if(!d.success){
          alert('❌ Email haikubadilishwa: '+(d.error||'Tatizo')+'\n\nMabadiliko mengine hayajafanyika. Rekebisha kisha jaribu tena.');
          setProcessing(null);return;
        }
      }catch(e){
        alert('❌ Tatizo la mtandao wakati wa kubadilisha email. Jaribu tena.');
        setProcessing(null);return;
      }
    }

    // ===== Mabadiliko mengine (phone, name) kwenye businesses =====
    const updates={};
    if(req.new_phone)updates.phone=req.new_phone;
    if(req.new_name)updates.name=req.new_name;
    if(req.new_owner_name)updates.owner_name=req.new_owner_name;
    // Email tayari imebadilishwa na API (businesses + users + Auth), lakini weka pia hapa kwa uhakika
    if(req.new_email)updates.email=req.new_email;

    let ok=true,errMsg='';
    if(Object.keys(updates).length>0){
      const result=await updateBiz(req.business_id,updates);
      ok=result.success;errMsg=result.error;
    }

    if(ok){
      try{await supabase.from('info_update_requests').update({status:'approved',processed_at:new Date().toISOString()}).eq('id',req.id)}catch(e){}
      setRequests(p=>p.map(r=>r.id===req.id?{...r,status:'approved'}:r));
      alert('✅ Mabadiliko yamefanyika!'+(req.new_email?' Mteja anaweza kuingia kwa email mpya.':''));
    }else{
      alert('❌ Tatizo: '+errMsg);
    }
    setProcessing(null);
  };

  const rejectRequest=async(req)=>{
    const reason=prompt(t('Sababu ya kukataa ombi:'));
    if(!reason)return;
    setProcessing(req.id);
    try{await supabase.from('info_update_requests').update({status:'rejected',reject_reason:reason,processed_at:new Date().toISOString()}).eq('id',req.id)}catch(e){}
    setRequests(p=>p.map(r=>r.id===req.id?{...r,status:'rejected',reject_reason:reason}:r));
    alert(t('Ombi limekataliwa'));
    setProcessing(null);
  };

  return <div className="page-enter">
    <h3 style={{fontSize:20,fontWeight:900,margin:'0 0 4px',color:'#0A6E47'}}>📝 Ombi za Kubadilisha Taarifa</h3>
    <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 16px'}}>Wateja waliopoteza simu/email wanaomba kubadilisha taarifa</p>

    <div className="flex-wrap" style={{marginBottom:14}}>
      <Stat icon={IC.clock} label="Yanasubiri" value={requests.filter(r=>r.status==='pending').length} color="#F2B705"/>
      <Stat icon={IC.ok} label="Yamekubaliwa" value={requests.filter(r=>r.status==='approved').length} color="#0A6E47"/>
      <Stat icon={IC.warn} label="Yamekataliwa" value={requests.filter(r=>r.status==='rejected').length} color="#C2412D"/>
    </div>

    <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
      {[{id:'pending',l:'⏳ Subiri',c:'#F2B705'},{id:'approved',l:'✅ Kubaliwa',c:'#0A6E47'},{id:'rejected',l:'❌ Kataliwa',c:'#C2412D'}].map(t=>
        <button key={t.id} onClick={()=>setTab(t.id)} style={{padding:'8px 16px',borderRadius:10,border:tab===t.id?`2px solid ${t.c}`:'1px solid #D6E2DB',background:tab===t.id?t.c+'15':'#fff',fontWeight:tab===t.id?700:500,fontSize:12,cursor:'pointer',color:tab===t.id?t.c:'#5C6A62'}}>{t.l}</button>)}
    </div>

    <div className="card">
      {filtered.map(r=><div key={r.id} style={{padding:'14px 0',borderBottom:'1px solid #F6F8F7'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:10}}>
          <div style={{flex:1,minWidth:250}}>
            <div style={{fontWeight:800,fontSize:15,marginBottom:6}}>🏪 {r.business_name}</div>
            
            {/* Old vs New comparison */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:8}}>
              <div style={{background:'#FBECE9',borderRadius:8,padding:'8px 10px',fontSize:11}}>
                <div style={{color:'#B91C1C',fontWeight:700,marginBottom:2}}>{t('YA SASA:')}</div>
                <div>📧 {r.old_email||'—'}</div>
                <div>📱 {r.old_phone||'—'}</div>
              </div>
              <div style={{background:'#E6F2EC',borderRadius:8,padding:'8px 10px',fontSize:11}}>
                <div style={{color:'#15803D',fontWeight:700,marginBottom:2}}>{t('MPYA:')}</div>
                {r.new_email&&<div>📧 {r.new_email}</div>}
                {r.new_phone&&<div>📱 {r.new_phone}</div>}
                {r.new_name&&<div>🏪 {r.new_name}</div>}
                {r.new_owner_name&&<div>👤 {r.new_owner_name}</div>}
              </div>
            </div>

            <div style={{background:'#FFF8E6',borderRadius:8,padding:'8px 10px',fontSize:11,marginBottom:6}}>
              <b>Sababu:</b> {r.reason}
            </div>
            
            <div style={{fontSize:10,color:'#9AA5A0'}}>
              {r.id_number&&<>🆔 {r.id_number} • </>}
              {r.whatsapp&&<>💬 {r.whatsapp} • </>}
              📅 {new Date(r.created_at).toLocaleString('sw-TZ')}
            </div>
            
            {r.reject_reason&&<div style={{fontSize:11,color:'#B91C1C',marginTop:4}}>❌ <b>Kukataa:</b> {r.reject_reason}</div>}
          </div>
          
          {r.status==='pending'&&<div style={{display:'flex',flexDirection:'column',gap:6}}>
            <button onClick={()=>approveRequest(r)} disabled={processing===r.id} style={{padding:'8px 16px',borderRadius:8,border:'none',background:'#0A6E47',color:'#fff',fontWeight:700,fontSize:12,cursor:'pointer'}}>{processing===r.id?'⏳':'✅ Thibitisha'}</button>
            <button onClick={()=>rejectRequest(r)} disabled={processing===r.id} style={{padding:'8px 16px',borderRadius:8,border:'1px solid #F0D9D4',background:'#FBECE9',color:'#C2412D',fontWeight:700,fontSize:12,cursor:'pointer'}}>❌ Kataa</button>
          </div>}
        </div>
      </div>)}
      {!filtered.length&&<Empty icon="📝" text="Hakuna ombi"/>}
    </div>
  </div>;
}

// ===== REFERRAL MANAGEMENT PAGE (Admin) =====

// ===== REFERRAL MANAGEMENT — Tier-Based Token System (Admin Manual) =====
export function ReferralManagementPage(){
  const{t}=useLugha();
  const{businesses,supabase,user,sendMail,sendSMS}=useApp();
  const[referrals,setReferrals]=useState([]);
  const[loading,setLoading]=useState(false);
  const[search,setSearch]=useState('');
  const[filter,setFilter]=useState('all');
  const[showConfig,setShowConfig]=useState(false);
  const[showTokenModal,setShowTokenModal]=useState(null);
  const[showDetail,setShowDetail]=useState(null);
  
  // Default tier configuration
  const[tiers,setTiers]=useState([
    {id:1,minRefs:1,tokenValue:5000,label:'Bronze',color:'#CD7F32',icon:'🥉',desc:'Mteja 1 ameleta'},
    {id:2,minRefs:2,tokenValue:10000,label:'Silver',color:'#9AA5A0',icon:'🥈',desc:'Wateja 2 wameleta'},
    {id:3,minRefs:3,tokenValue:15000,label:'Gold (BURE)',color:'#FFD700',icon:'🥇',desc:'Wateja 3 wameleta — Mwezi BURE!'},
  ]);

  useEffect(()=>{
    loadConfig();
    loadReferrals();
  },[]);

  const loadConfig=async()=>{
    try{
      const{data}=await supabase.from('settings').select('value').eq('key','referral_tiers').maybeSingle();
      if(data?.value){
        const t=JSON.parse(data.value);
        if(Array.isArray(t)&&t.length)setTiers(t);
      }
    }catch(e){}
  };

  const loadReferrals=async()=>{
    setLoading(true);
    try{
      const{data}=await supabase.from('referrals').select('*').order('created_at',{ascending:false});
      setReferrals(data||[]);
    }catch(e){console.error(e)}
    setLoading(false);
  };

  const saveConfig=async()=>{
    try{
      await supabase.from('settings').upsert({key:'referral_tiers',value:JSON.stringify(tiers)});
      alert('✅ Mipangilio ya tiers imehifadhiwa!');
      setShowConfig(false);
    }catch(e){alert('Tatizo: '+e.message)}
  };

  // Get business info
  const getBiz=id=>businesses.find(b=>b.id===id);

  // Group referrals by referrer
  const referrerStats=React.useMemo(()=>{
    const map={};
    referrals.forEach(r=>{
      const rid=r.referrer_business_id;
      if(!map[rid]){
        const biz=getBiz(rid);
        if(!biz)return;
        map[rid]={
          businessId:rid,
          businessName:biz.name,
          phone:biz.phone,
          email:biz.email,
          allRefs:[],
          confirmedCount:0,
          pendingCount:0,
          tokenGenerated:false,
        };
      }
      map[rid]?.allRefs.push(r);
      if(r.status==='confirmed'||r.status==='token_issued')map[rid].confirmedCount++;
      if(r.status==='pending')map[rid].pendingCount++;
      if(r.status==='token_issued')map[rid].tokenGenerated=true;
    });
    return Object.values(map).sort((a,b)=>b.confirmedCount-a.confirmedCount);
  },[referrals,businesses]);

  // Calculate which tier a referrer qualifies for
  const getCurrentTier=(count)=>{
    // Find highest tier where minRefs <= count
    return [...tiers].reverse().find(t=>count>=t.minRefs);
  };

  // Mark referral as "Confirmed" by admin (rafiki amelipa na unathibitisha)
  const confirmReferral=async(ref)=>{
    if(!confirm(`Thibitisha kuwa ${getBiz(ref.referred_business_id)?.name} amelipa kwa ushawishi wa ${getBiz(ref.referrer_business_id)?.name}?`))return;
    try{
      await supabase.from('referrals').update({
        status:'confirmed',
        confirmed_by:user?.id,
        confirmed_at:new Date().toISOString(),
      }).eq('id',ref.id);
      alert('✅ Imethibitishwa!');
      loadReferrals();
    }catch(e){alert('Tatizo: '+e.message)}
  };

  // Reject
  const rejectReferral=async(ref)=>{
    const reason=prompt(t('Sababu ya kukataa:'));
    if(!reason)return;
    try{
      await supabase.from('referrals').update({status:'rejected',reject_reason:reason,confirmed_by:user?.id}).eq('id',ref.id);
      alert('Imekataliwa.');
      loadReferrals();
    }catch(e){alert('Tatizo: '+e.message)}
  };

  // Generate token for a referrer based on their tier
  const generateToken=async(stat)=>{
    const tier=getCurrentTier(stat.confirmedCount);
    if(!tier)return alert('Mteja huyu hajafikia kiwango chochote bado.');
    
    if(!confirm(`Toa TOKEN ya TZS ${tier.tokenValue.toLocaleString()} (${tier.icon} ${tier.label}) kwa ${stat.businessName}?\n\nMteja ana ushawishi wa wateja ${stat.confirmedCount}.`))return;
    
    // Generate unique token code
    const tokenCode='REF-'+Math.random().toString(36).substring(2,8).toUpperCase()+'-'+Date.now().toString(36).toUpperCase();
    
    try{
      // Save token
      const{data:tokenData,error:tokenErr}=await supabase.from('referral_tokens').insert({
        token_code:tokenCode,
        business_id:stat.businessId,
        value:tier.tokenValue,
        tier:tier.label,
        ref_count:stat.confirmedCount,
        status:'active',
        issued_by:user?.id,
        used:false,
      }).select().maybeSingle();
      
      if(tokenErr)throw tokenErr;
      
      // Mark all confirmed referrals as "token_issued"
      const confirmedIds=stat.allRefs.filter(r=>r.status==='confirmed').map(r=>r.id);
      if(confirmedIds.length){
        await supabase.from('referrals').update({
          status:'token_issued',
          token_code:tokenCode,
        }).in('id',confirmedIds);
      }
      
      // Notify customer via SMS
      if(stat.phone){
        const msg=tier.tokenValue>=15000?
          `DUKA LANGU\n🎉 HONGERA ${stat.businessName}!\n\nUmepata TOKEN YA MWEZI BURE kwa kuleta wateja ${stat.confirmedCount}!\n\nToken: ${tokenCode}\nThamani: TZS ${tier.tokenValue.toLocaleString()}\nKiwango: ${tier.icon} ${tier.label}\n\nTumia kufungua mfumo BILA MALIPO mwezi unaofuata!\nAsante!`:
          `DUKA LANGU\n🎉 HONGERA ${stat.businessName}!\n\nUmepata TOKEN ya TZS ${tier.tokenValue.toLocaleString()} kwa kuleta wateja ${stat.confirmedCount}!\n\nToken: ${tokenCode}\nKiwango: ${tier.icon} ${tier.label}\n\nTumia kupunguza ada yako mwezi unaofuata.\nAsante!`;
        sendSMS(stat.phone,msg);
      }
      
      // Notify customer via Email
      if(stat.email){
        sendMail(stat.email,`🎉 TOKEN YAKO TAYARI — ${tier.label}`,'generic',{
          customerName:stat.businessName,
          title:`🎉 Hongera! Umepata Token ${tier.icon}`,
          message:`Kwa kuleta wateja ${stat.confirmedCount} kwenye Duka Langu, umepata TOKEN ya kiwango cha ${tier.label}.\n\nToken Code: ${tokenCode}\nThamani: TZS ${tier.tokenValue.toLocaleString()}\n\n${tier.tokenValue>=15000?'Token hii itakufungulia mfumo BURE mwezi unaofuata!':'Tumia token hii kupunguza ada ya mwezi unaofuata.'}`,
        });
      }
      
      alert(`✅ Token imetolewa!\n\nCode: ${tokenCode}\nThamani: TZS ${tier.tokenValue.toLocaleString()}`);
      setShowTokenModal(null);
      loadReferrals();
    }catch(e){
      alert('Tatizo: '+e.message);
    }
  };

  // Filter
  const filteredStats=referrerStats.filter(s=>{
    if(filter==='ready'&&s.confirmedCount===0)return false;
    if(filter==='pending'&&s.pendingCount===0)return false;
    if(filter==='gold'&&s.confirmedCount<3)return false;
    if(search&&!s.businessName?.toLowerCase().includes(search.toLowerCase()))return false;
    return true;
  });

  // Overall stats
  const totalConfirmed=referrals.filter(r=>r.status==='confirmed'||r.status==='token_issued').length;
  const totalPending=referrals.filter(r=>r.status==='pending').length;
  const totalTokensIssued=referrals.filter(r=>r.status==='token_issued').length;

  return <div className="page-enter">
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:14,flexWrap:'wrap',gap:8}}>
      <div>
        <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>🎁 Ofa ya Karibisha Rafiki</h2>
        <p style={{fontSize:12,color:'#5C6A62',margin:0}}>Wewe ndio unaamua na kutoa tokens — sio automatic</p>
      </div>
      <button onClick={()=>setShowConfig(true)} style={{padding:'10px 18px',borderRadius:12,border:'2px solid #8B5CF6',background:'#F5F3FF',color:'#7C3AED',fontWeight:700,fontSize:13,cursor:'pointer'}}>
        ⚙️ Mipangilio
      </button>
    </div>

    {/* TIERS DISPLAY */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(220px,100%),1fr))',gap:12,marginBottom:18}}>
      {tiers.map(t=><div key={t.id} className="card" style={{padding:16,textAlign:'center',borderTop:`4px solid ${t.color}`,background:`linear-gradient(135deg,#fff,${t.color}10)`}}>
        <div style={{fontSize:36,marginBottom:6}}>{t.icon}</div>
        <div style={{fontSize:11,fontWeight:800,color:t.color,letterSpacing:1,marginBottom:4}}>{t.label.toUpperCase()}</div>
        <div style={{fontSize:24,fontWeight:900,color:'#17231D',marginBottom:4}}>TZS {t.tokenValue.toLocaleString()}</div>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>{t.desc}</div>
      </div>)}
    </div>

    {/* STATS */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(160px,100%),1fr))',gap:10,marginBottom:14}}>
      <div className="card" style={{padding:14,textAlign:'center',borderLeft:'4px solid #F2B705'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>WANAOSUBIRI</div>
        <div style={{fontSize:24,fontWeight:900,color:'#F2B705'}}>{totalPending}</div>
        <div style={{fontSize:10,color:'#9AA5A0'}}>kuthibitishwa</div>
      </div>
      <div className="card" style={{padding:14,textAlign:'center',borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>ZILIZOTHIBITISHWA</div>
        <div style={{fontSize:24,fontWeight:900,color:'#0A6E47'}}>{totalConfirmed}</div>
      </div>
      <div className="card" style={{padding:14,textAlign:'center',borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>TOKENS ZIMETOLEWA</div>
        <div style={{fontSize:24,fontWeight:900,color:'#0A6E47'}}>{totalTokensIssued}</div>
      </div>
      <div className="card" style={{padding:14,textAlign:'center',borderLeft:'4px solid #8B5CF6'}}>
        <div style={{fontSize:11,color:'#5C6A62',fontWeight:600}}>WACHANGIAJI</div>
        <div style={{fontSize:24,fontWeight:900,color:'#8B5CF6'}}>{referrerStats.length}</div>
      </div>
    </div>

    {/* SEARCH */}
    <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
      <input type="text" placeholder="🔍 Tafuta mteja..." value={search} onChange={e=>setSearch(e.target.value)} style={{flex:1,minWidth:200,padding:'10px 14px',borderRadius:10,border:'1.5px solid #D6E2DB',fontSize:13}}/>
      <select value={filter} onChange={e=>setFilter(e.target.value)} style={{padding:'10px 14px',borderRadius:10,border:'1.5px solid #D6E2DB',fontSize:13,cursor:'pointer'}}>
        <option value="all">{t('Wote')}</option>
        <option value="pending">⏳ Wenye Pending</option>
        <option value="ready">✅ Wamefikia Kiwango</option>
        <option value="gold">🥇 Gold (3+ wateja)</option>
      </select>
      <button onClick={loadReferrals} disabled={loading} style={{padding:'10px 16px',borderRadius:10,border:'1.5px solid #D6E2DB',background:'#fff',cursor:'pointer',fontWeight:600}}>{loading?'⏳':'🔄'}</button>
    </div>

    {/* REFERRERS LIST */}
    <div className="card" style={{padding:0,overflow:'hidden'}}>
      <div style={{maxHeight:600,overflowY:'auto'}}>
        {filteredStats.length?filteredStats.map(stat=>{
          const tier=getCurrentTier(stat.confirmedCount);
          return <div key={stat.businessId} style={{padding:'16px',borderBottom:'1px solid #F6F8F7'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
              <div style={{flex:1,minWidth:200}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6,flexWrap:'wrap'}}>
                  <span style={{fontWeight:800,fontSize:14,color:'#17231D'}}>{stat.businessName}</span>
                  {tier&&<span style={{background:tier.color+'20',color:tier.color,padding:'3px 10px',borderRadius:6,fontSize:10,fontWeight:800}}>{tier.icon} {tier.label.toUpperCase()}</span>}
                  {stat.pendingCount>0&&<span style={{background:'#FFF8E6',color:'#92400E',padding:'3px 10px',borderRadius:6,fontSize:10,fontWeight:700}}>⏳ {stat.pendingCount} pending</span>}
                </div>
                <div style={{fontSize:11,color:'#5C6A62'}}>
                  📞 {stat.phone||'—'} • 📧 {stat.email||'—'}
                </div>
                <div style={{display:'flex',gap:14,marginTop:8,fontSize:12}}>
                  <span><b style={{color:'#0A6E47'}}>{stat.confirmedCount}</b> wamethibitishwa</span>
                  <span>⏳ <b style={{color:'#F2B705'}}>{stat.pendingCount}</b> wanasubiri</span>
                  <span>📊 Jumla: <b>{stat.allRefs.length}</b></span>
                </div>
              </div>
              <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                <button onClick={()=>setShowDetail(stat)} style={{padding:'8px 14px',borderRadius:8,border:'1.5px solid #D6E2DB',background:'#fff',fontWeight:700,fontSize:12,cursor:'pointer'}}>👁️ Tazama</button>
                {tier&&!stat.tokenGenerated&&<button onClick={()=>generateToken(stat)} style={{padding:'8px 14px',borderRadius:8,border:'none',background:`linear-gradient(135deg,${tier.color},${tier.color}CC)`,color:'#fff',fontWeight:800,fontSize:12,cursor:'pointer',boxShadow:`0 4px 12px ${tier.color}40`}}>🎁 Toa Token</button>}
                {stat.tokenGenerated&&<span style={{padding:'8px 14px',borderRadius:8,background:'#E6F2EC',color:'#15803D',fontWeight:700,fontSize:12}}>✅ Token Imetolewa</span>}
              </div>
            </div>
          </div>;
        }):<Empty icon="🎁" text="Hakuna referrals bado"/>}
      </div>
    </div>

    {/* DETAIL MODAL */}
    {showDetail&&<Modal open onClose={()=>setShowDetail(null)} title={`📋 ${showDetail.businessName} — Referrals`} wide>
      <div style={{background:'#EFF6FF',borderRadius:10,padding:'12px 16px',marginBottom:14,fontSize:12,color:'#1E40AF'}}>
        💡 Hakikisha mteja huyu kweli alimkaribisha kwa kuwasiliana naye kabla ya kuthibitisha.
      </div>
      <div style={{maxHeight:400,overflowY:'auto'}}>
        {showDetail.allRefs.map(ref=>{
          const referred=getBiz(ref.referred_business_id);
          const sColor=ref.status==='confirmed'?'#0A6E47':ref.status==='token_issued'?'#0A6E47':ref.status==='rejected'?'#C2412D':'#F2B705';
          const sLabel=ref.status==='confirmed'?'✅ Imethibitishwa':ref.status==='token_issued'?'🎁 Token Imetolewa':ref.status==='rejected'?'❌ Imekataliwa':'⏳ Inasubiri';
          return <div key={ref.id} style={{padding:12,background:'#F6F8F7',borderRadius:10,marginBottom:8,border:`1px solid ${sColor}30`}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
              <div style={{flex:1,minWidth:200}}>
                <div style={{fontWeight:700,fontSize:13,marginBottom:2}}>{referred?.name||'Haijulikani'}</div>
                <div style={{fontSize:11,color:'#5C6A62'}}>
                  📞 {referred?.phone||'—'} • 📧 {referred?.email||'—'}
                </div>
                <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>📅 {fmtDate(ref.created_at)}</div>
                {referred&&<div style={{fontSize:11,marginTop:4}}>
                  Hali: {referred.token_active?<span style={{color:'#0A6E47',fontWeight:700}}>✅ Active</span>:<span style={{color:'#F2B705',fontWeight:700}}>⏳ Trial</span>}
                </div>}
                {ref.reject_reason&&<div style={{fontSize:11,color:'#C2412D',marginTop:4}}>💬 {ref.reject_reason}</div>}
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:4,alignItems:'flex-end'}}>
                <span style={{background:sColor+'20',color:sColor,padding:'3px 10px',borderRadius:6,fontSize:10,fontWeight:700}}>{sLabel}</span>
                {ref.status==='pending'&&<div style={{display:'flex',gap:4}}>
                  <button onClick={()=>confirmReferral(ref)} disabled={!referred?.token_active} title={!referred?.token_active?'Rafiki bado hajalipa':'Thibitisha'} style={{padding:'4px 10px',borderRadius:6,border:'none',background:referred?.token_active?'#0A6E47':'#CBD5E1',color:'#fff',fontWeight:700,fontSize:11,cursor:referred?.token_active?'pointer':'not-allowed'}}>✓</button>
                  <button onClick={()=>rejectReferral(ref)} style={{padding:'4px 10px',borderRadius:6,border:'1px solid #C2412D',background:'#fff',color:'#C2412D',fontWeight:700,fontSize:11,cursor:'pointer'}}>✗</button>
                </div>}
              </div>
            </div>
          </div>;
        })}
      </div>
    </Modal>}

    {/* CONFIG MODAL */}
    {showConfig&&<Modal open onClose={()=>setShowConfig(false)} title="⚙️ Mipangilio ya Tiers" wide>
      <div style={{background:'#F5F3FF',borderRadius:10,padding:'12px 16px',marginBottom:14,fontSize:12,color:'#5B21B6'}}>
        💡 Badilisha thamani za tokens kulingana na idadi ya wateja walioletwa. Mfumo utatumia hizi automatic.
      </div>
      
      {tiers.map((kpz,i)=><div key={kpz.id} style={{padding:14,background:'#F6F8F7',borderRadius:12,marginBottom:10,border:`2px solid ${kpz.color}40`}}>
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
          <span style={{fontSize:24}}>{kpz.icon}</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:800,color:kpz.color,fontSize:14}}>{kpz.label}</div>
            <div style={{fontSize:11,color:'#5C6A62'}}>{kpz.desc}</div>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569'}}>{t('Wateja Wanaohitajika')}</label>
            <input type="number" value={kpz.minRefs} onChange={e=>{const nt=[...tiers];nt[i].minRefs=+e.target.value||0;setTiers(nt)}} style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #D6E2DB',fontSize:13,boxSizing:'border-box'}}/>
          </div>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569'}}>{t('Thamani ya Token (TZS)')}</label>
            <input type="number" value={kpz.tokenValue} onChange={e=>{const nt=[...tiers];nt[i].tokenValue=+e.target.value||0;setTiers(nt)}} style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #D6E2DB',fontSize:13,boxSizing:'border-box'}}/>
          </div>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569'}}>{t('Jina la Kiwango')}</label>
            <input value={kpz.label} onChange={e=>{const nt=[...tiers];nt[i].label=e.target.value;setTiers(nt)}} style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #D6E2DB',fontSize:13,boxSizing:'border-box'}}/>
          </div>
        </div>
      </div>)}
      
      <button onClick={saveConfig} style={{width:'100%',padding:14,background:'linear-gradient(135deg,#7C3AED,#5B21B6)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:14,cursor:'pointer',marginTop:10}}>💾 Hifadhi Mipangilio</button>
    </Modal>}
  </div>;
}

// =====================================================
// AGENT VISITS / FOLLOW-UP TICKETS PAGE
// Admin anaona ziara za masupervaiza kwa wateja - tiketi za utekelezaji
// =====================================================
export function SupervisorVisitsAdminPage(){
  const{t}=useLugha();
  const{supabase,user,partners}=useApp();
  const[visits,setVisits]=React.useState([]);
  const[loading,setLoading]=React.useState(true);
  const[viewing,setViewing]=React.useState(null);
  const[adminNotes,setAdminNotes]=React.useState('');
  const[updating,setUpdating]=React.useState(false);
  const[filter,setFilter]=React.useState('new'); // new, in_progress, resolved, all
  const[search,setSearch]=React.useState('');
  
  if(user?.role!=='admin')return <div style={{padding:40,textAlign:'center',background:'#FFF8E6',borderRadius:16,border:'2px solid #F2B705'}}>
    <div style={{fontSize:60,marginBottom:14}}>🔒</div>
    <h2 style={{fontSize:22,fontWeight:900,color:'#92400E',margin:'0 0 10px'}}>{t('UKURASA WA ADMIN TU')}</h2>
  </div>;
  
  React.useEffect(()=>{
    loadVisits();
  },[]);
  
  const loadVisits=async()=>{
    setLoading(true);
    try{
      const{data}=await supabase.from('customer_visits')
        .select('*')
        .order('created_at',{ascending:false})
        .limit(200);
      setVisits(data||[]);
    }catch(e){console.warn('Load visits:',e)}
    setLoading(false);
  };
  
  // Stats
  const stats={
    total:visits.length,
    new:visits.filter(v=>v.status==='new').length,
    in_progress:visits.filter(v=>v.status==='in_progress').length,
    resolved:visits.filter(v=>v.status==='resolved').length,
    closed:visits.filter(v=>v.status==='closed').length,
    issues:visits.filter(v=>v.has_issues&&v.status!=='resolved'&&v.status!=='closed').length,
    critical:visits.filter(v=>v.urgency==='critical'&&v.status!=='resolved'&&v.status!=='closed').length,
  };
  
  // Filter
  const filtered=visits.filter(v=>{
    if(filter!=='all'&&v.status!==filter)return false;
    if(search){
      const s=search.toLowerCase();
      return v.customer_name?.toLowerCase().includes(s)||
             v.agent_name?.toLowerCase().includes(s)||
             v.customer_business?.toLowerCase().includes(s)||
             v.customer_phone?.includes(s);
    }
    return true;
  });
  
  const updateStatus=async(id,newStatus,extraData={})=>{
    setUpdating(true);
    try{
      const updates={status:newStatus,...extraData};
      if(newStatus==='resolved'||newStatus==='closed'){
        updates.resolved_at=new Date().toISOString();
        updates.resolved_by=user.id;
      }
      if(adminNotes.trim())updates.admin_notes=adminNotes;
      
      await supabase.from('customer_visits').update(updates).eq('id',id);
      
      // Notify supervisor
      const visit=visits.find(v=>v.id===id);
      if(visit){
        try{
          await supabase.from('notifications').insert({
            target_type:'user',
            target_id:visit.agent_id,
            type:'info',
            title:`📋 Tiketi Imeshughulikiwa - ${visit.customer_name}`,
            message:`Admin ametoa majibu kwenye ziara yako kwa ${visit.customer_name}. Hali mpya: ${newStatus==='in_progress'?'Inashughulikiwa':newStatus==='resolved'?'Imetatuliwa':'Imefungwa'}`,
          });
        }catch(e){}
      }
      
      await loadVisits();
      setViewing(null);
      setAdminNotes('');
      alert(`✅ Tiketi imebadilishwa kuwa: ${newStatus==='in_progress'?'Inashughulikiwa':newStatus==='resolved'?'Imetatuliwa':'Imefungwa'}`);
    }catch(e){alert('Tatizo: '+e.message)}
    setUpdating(false);
  };
  
  const getStatusColor=(s)=>({new:'#F2B705',in_progress:'#3B82F6',resolved:'#0A6E47',closed:'#9AA5A0'}[s]||'#5C6A62');
  const getStatusLabel=(s)=>({new:'🆕 Mpya',in_progress:'🔄 Inashughulikiwa',resolved:'✅ Imetatuliwa',closed:'🔒 Imefungwa'}[s]||s);
  const getUrgencyColor=(u)=>({low:'#9AA5A0',normal:'#3B82F6',high:'#F2B705',critical:'#DC2626'}[u]||'#5C6A62');
  const getSatLabel=(s)=>({very_happy:'😊',happy:'🙂',neutral:'😐',unhappy:'😕',very_unhappy:'😡'}[s]||'');
  
  return <div className="page-enter">
    <div style={{marginBottom:16}}>
      <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>🎫 Tiketi za Ufuatiliaji</h2>
      <p style={{fontSize:12,color:'#5C6A62',margin:0}}>Taarifa za ziara za masupervaiza kwa wateja - simamia na fanya utekelezaji</p>
    </div>
    
    {/* Critical Alert */}
    {stats.critical>0&&<div style={{background:'linear-gradient(135deg,#DC2626,#991B1B)',color:'#fff',borderRadius:14,padding:'16px 20px',marginBottom:16,display:'flex',alignItems:'center',gap:14}}>
      <div style={{fontSize:32}}>🚨</div>
      <div style={{flex:1}}>
        <div style={{fontWeight:900,fontSize:15}}>DHARURA! Tiketi {stats.critical} zinahitaji utekelezaji wa haraka</div>
        <div style={{fontSize:12,opacity:0.9,marginTop:3}}>Bonyeza filter t('Mpya') kuona na kushughulikia</div>
      </div>
    </div>}
    
    {/* Stats */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(150px,100%),1fr))',gap:10,marginBottom:16}}>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:10,color:'#15803D',fontWeight:700}}>{t('JUMLA')}</div>
        <div style={{fontSize:24,fontWeight:900,color:'#0A6E47',marginTop:4}}>{stats.total}</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #F2B705'}}>
        <div style={{fontSize:10,color:'#B45309',fontWeight:700}}>{t('MPYA')}</div>
        <div style={{fontSize:24,fontWeight:900,color:'#F2B705',marginTop:4}}>{stats.new}</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #3B82F6'}}>
        <div style={{fontSize:10,color:'#1D4ED8',fontWeight:700}}>INASHUGULIKIWA</div>
        <div style={{fontSize:24,fontWeight:900,color:'#3B82F6',marginTop:4}}>{stats.in_progress}</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:10,color:'#15803D',fontWeight:700}}>ZIMETATULIWA</div>
        <div style={{fontSize:24,fontWeight:900,color:'#0A6E47',marginTop:4}}>{stats.resolved}</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #DC2626'}}>
        <div style={{fontSize:10,color:'#991B1B',fontWeight:700}}>CHANGAMOTO HAI</div>
        <div style={{fontSize:24,fontWeight:900,color:'#DC2626',marginTop:4}}>{stats.issues}</div>
      </div>
    </div>
    
    {/* Search */}
    <div className="card" style={{marginBottom:14}}>
      <input type="text" placeholder="🔍 Tafuta mteja, supevaiza, biashara, simu..." value={search} onChange={e=>setSearch(e.target.value)} style={{width:'100%',padding:'10px 14px',border:'1.5px solid #D6E2DB',borderRadius:10,fontSize:13,outline:'none',boxSizing:'border-box'}}/>
      
      <div style={{display:'flex',gap:6,marginTop:10,flexWrap:'wrap'}}>
        {[
          {id:'new',label:`🆕 Mpya (${stats.new})`,color:'#F2B705'},
          {id:'in_progress',label:`🔄 Inashughulikiwa (${stats.in_progress})`,color:'#3B82F6'},
          {id:'resolved',label:`✅ Zimetatuliwa (${stats.resolved})`,color:'#0A6E47'},
          {id:'closed',label:`🔒 Zimefungwa (${stats.closed})`,color:'#9AA5A0'},
          {id:'all',label:`📚 Zote (${stats.total})`,color:'#0A6E47'},
        ].map(t=><button key={t.id} onClick={()=>setFilter(t.id)} style={{padding:'7px 12px',borderRadius:8,border:filter===t.id?`2px solid ${t.color}`:'1.5px solid #D6E2DB',background:filter===t.id?t.color+'15':'#fff',color:filter===t.id?t.color:'#475569',fontWeight:700,fontSize:11,cursor:'pointer'}}>{t.label}</button>)}
      </div>
    </div>
    
    {/* List */}
    <div className="card">
      <h3 style={{fontSize:14,fontWeight:800,color:'#0A6E47',margin:'0 0 14px'}}>📋 Tiketi ({filtered.length})</h3>
      
      {loading?<div style={{textAlign:'center',padding:40,color:'#9AA5A0'}}>
        <div style={{fontSize:30,marginBottom:8}}>⏳</div>
      </div>:filtered.length>0?<div style={{display:'flex',flexDirection:'column',gap:10}}>
        {filtered.map(v=><div key={v.id} onClick={()=>{setViewing(v);setAdminNotes(v.admin_notes||'')}} style={{
          padding:'14px 16px',background:'#fff',
          border:'1.5px solid #D6E2DB',
          borderLeft:`4px solid ${getStatusColor(v.status)}`,
          borderRadius:10,cursor:'pointer',transition:'all 0.2s',
        }} onMouseOver={e=>e.currentTarget.style.background='#F6F8F7'}
            onMouseOut={e=>e.currentTarget.style.background='#fff'}>
          
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'start',gap:10,marginBottom:8,flexWrap:'wrap'}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4,flexWrap:'wrap'}}>
                <span style={{fontWeight:800,fontSize:14,color:'#17231D'}}>👤 {v.customer_name}</span>
                {v.customer_satisfaction&&<span style={{fontSize:16}}>{getSatLabel(v.customer_satisfaction)}</span>}
              </div>
              <div style={{fontSize:11,color:'#5C6A62'}}>
                🤝 <b>Supevaiza:</b> {v.agent_name}
                {v.customer_business&&<> • 🏪 {v.customer_business}</>}
              </div>
            </div>
            <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
              <span style={{padding:'3px 10px',borderRadius:6,background:`${getStatusColor(v.status)}15`,color:getStatusColor(v.status),fontSize:10,fontWeight:800}}>{getStatusLabel(v.status)}</span>
              {v.has_issues&&<span style={{padding:'3px 10px',borderRadius:6,background:`${getUrgencyColor(v.urgency)}15`,color:getUrgencyColor(v.urgency),fontSize:10,fontWeight:800}}>⚠️ {v.urgency==='critical'?'DHARURA':v.urgency==='high'?'KUBWA':v.urgency==='normal'?'WASTANI':'NDOGO'}</span>}
            </div>
          </div>
          
          <div style={{fontSize:11,color:'#5C6A62',marginBottom:6,display:'flex',gap:10,flexWrap:'wrap'}}>
            <span>📅 {new Date(v.created_at).toLocaleString('sw-TZ',{dateStyle:'short',timeStyle:'short'})}</span>
            {v.customer_phone&&<span>📞 {v.customer_phone}</span>}
            {v.customer_location&&<span>📍 {v.customer_location}</span>}
          </div>
          
          {v.has_issues&&v.issues_description&&<div style={{fontSize:12,color:'#991B1B',padding:'8px 10px',background:'#FBECE9',borderRadius:6,marginBottom:4}}>
            <b>⚠️ Changamoto:</b> {v.issues_description.slice(0,150)}{v.issues_description.length>150?'...':''}
          </div>}
        </div>)}
      </div>:<div style={{textAlign:'center',padding:40,color:'#9AA5A0'}}>
        <div style={{fontSize:50,marginBottom:10}}>📋</div>
        <div style={{fontWeight:700,color:'#5C6A62'}}>Hakuna tiketi {filter!=='all'?`(${filter})`:''}</div>
      </div>}
    </div>
    
    {/* View/Update Modal */}
    {viewing&&<Modal open={true} onClose={()=>{setViewing(null);setAdminNotes('')}} title={`🎫 Tiketi - ${viewing.customer_name}`}>
      <div style={{maxHeight:'70vh',overflowY:'auto',paddingRight:8}}>
        
        {/* Status badges */}
        <div style={{display:'flex',gap:6,marginBottom:14,flexWrap:'wrap'}}>
          <span style={{padding:'4px 12px',borderRadius:8,background:`${getStatusColor(viewing.status)}15`,color:getStatusColor(viewing.status),fontSize:11,fontWeight:800}}>{getStatusLabel(viewing.status)}</span>
          {viewing.has_issues&&<span style={{padding:'4px 12px',borderRadius:8,background:`${getUrgencyColor(viewing.urgency)}15`,color:getUrgencyColor(viewing.urgency),fontSize:11,fontWeight:800}}>⚠️ {viewing.urgency}</span>}
        </div>
        
        {/* Supervisor info */}
        <div style={{background:'#EFF6FF',padding:'12px 14px',borderRadius:10,marginBottom:10,border:'1px solid #BFDBFE'}}>
          <div style={{fontSize:11,color:'#1E40AF',fontWeight:700,marginBottom:5}}>🤝 WAKALA</div>
          <div style={{fontWeight:800,fontSize:14,color:'#1E3A8A'}}>{viewing.agent_name}</div>
          {viewing.agent_phone&&<div style={{fontSize:12,color:'#1E40AF'}}>📞 {viewing.agent_phone}</div>}
        </div>
        
        {/* Customer info */}
        <div style={{background:'#F6F8F7',padding:'12px 14px',borderRadius:10,marginBottom:10}}>
          <div style={{fontSize:11,color:'#5C6A62',fontWeight:700,marginBottom:5}}>👤 MTEJA</div>
          <div style={{fontWeight:800,fontSize:14,color:'#17231D'}}>{viewing.customer_name}</div>
          {viewing.customer_business&&<div style={{fontSize:12,color:'#475569'}}>🏪 {viewing.customer_business}</div>}
          {viewing.customer_phone&&<div style={{fontSize:12,color:'#475569'}}>📞 {viewing.customer_phone}</div>}
          {viewing.customer_location&&<div style={{fontSize:12,color:'#475569'}}>📍 {viewing.customer_location}</div>}
        </div>
        
        {/* Visit details */}
        <div style={{background:'#F6F8F7',padding:'12px 14px',borderRadius:10,marginBottom:10}}>
          <div style={{fontSize:11,color:'#5C6A62',fontWeight:700,marginBottom:5}}>📅 TAARIFA YA ZIARA</div>
          <div style={{fontSize:12,color:'#475569'}}><b>Tarehe:</b> {new Date(viewing.visit_date||viewing.created_at).toLocaleDateString('sw-TZ')}</div>
          <div style={{fontSize:12,color:'#475569'}}><b>{t('Aina:')}</b> {viewing.visit_type}</div>
          {viewing.visit_purpose&&<div style={{fontSize:12,color:'#475569',marginTop:6}}><b>Lengo:</b><br/>{viewing.visit_purpose}</div>}
        </div>
        
        {/* Customer status */}
        <div style={{background:'#E6F2EC',padding:'12px 14px',borderRadius:10,marginBottom:10,border:'1px solid #C2DED1'}}>
          <div style={{fontSize:11,color:'#15803D',fontWeight:700,marginBottom:5}}>📊 HALI YA MTEJA</div>
          <div style={{fontSize:12,color:'#166534'}}><b>Kuridhika:</b> {getSatLabel(viewing.customer_satisfaction)} {viewing.customer_satisfaction}</div>
          <div style={{fontSize:12,color:'#166534'}}><b>Matumizi:</b> {viewing.is_using_system==='yes'?'✅ Kila Siku':viewing.is_using_system==='sometimes'?'⚠️ Mara Chache':'❌ Hatumii'}</div>
        </div>
        
        {/* Issues */}
        {viewing.has_issues&&<div style={{background:'#FBECE9',padding:'12px 14px',borderRadius:10,marginBottom:10,border:'1px solid #FCA5A5'}}>
          <div style={{fontSize:11,color:'#991B1B',fontWeight:700,marginBottom:5}}>⚠️ CHANGAMOTO</div>
          {viewing.issue_category&&<div style={{fontSize:12,color:'#7F1D1D',marginBottom:4}}><b>{t('Aina:')}</b> {viewing.issue_category}</div>}
          <div style={{fontSize:12,color:'#7F1D1D'}}>{viewing.issues_description}</div>
        </div>}
        
        {viewing.customer_needs&&<div style={{background:'#F6F8F7',padding:'12px 14px',borderRadius:10,marginBottom:10}}>
          <div style={{fontSize:11,color:'#5C6A62',fontWeight:700,marginBottom:5}}>💡 MAHITAJI</div>
          <div style={{fontSize:12,color:'#475569'}}>{viewing.customer_needs}</div>
        </div>}
        
        {viewing.feedback&&<div style={{background:'#F6F8F7',padding:'12px 14px',borderRadius:10,marginBottom:10}}>
          <div style={{fontSize:11,color:'#5C6A62',fontWeight:700,marginBottom:5}}>💬 MAONI YA MTEJA</div>
          <div style={{fontSize:12,color:'#475569'}}>{viewing.feedback}</div>
        </div>}
        
        {viewing.recommendations&&<div style={{background:'#EFF6FF',padding:'12px 14px',borderRadius:10,marginBottom:10,border:'1px solid #BFDBFE'}}>
          <div style={{fontSize:11,color:'#1E40AF',fontWeight:700,marginBottom:5}}>📝 MAPENDEKEZO YA WAKALA</div>
          <div style={{fontSize:12,color:'#1E3A8A'}}>{viewing.recommendations}</div>
        </div>}
        
        {/* Admin notes */}
        <div style={{marginBottom:14,marginTop:14}}>
          <label style={{fontSize:12,fontWeight:800,color:'#0A6E47',display:'block',marginBottom:5}}>📌 Maelezo Yako (Admin)</label>
          <textarea value={adminNotes} onChange={e=>setAdminNotes(e.target.value)} rows="3" placeholder="Andika maelezo ya utekelezaji uliofanya..." style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'2px solid #C2DED1',fontSize:13,boxSizing:'border-box',fontFamily:'inherit',resize:'vertical',background:'#E6F2EC'}}/>
        </div>
        
        {/* Action buttons */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
          {viewing.status!=='in_progress'&&<button onClick={()=>updateStatus(viewing.id,'in_progress')} disabled={updating} style={{padding:12,background:'linear-gradient(135deg,#3B82F6,#1E40AF)',color:'#fff',border:'none',borderRadius:10,fontWeight:800,fontSize:12,cursor:'pointer',boxShadow:'0 4px 12px rgba(59,130,246,0.25)'}}>🔄 Anza Kushughulikia</button>}
          {viewing.status!=='resolved'&&<button onClick={()=>updateStatus(viewing.id,'resolved')} disabled={updating} style={{padding:12,background:'linear-gradient(135deg,#19C277,#06502F)',color:'#fff',border:'none',borderRadius:10,fontWeight:800,fontSize:12,cursor:'pointer',boxShadow:'0 4px 12px rgba(34,197,94,0.25)'}}>✅ Imetatuliwa</button>}
          {viewing.status==='resolved'&&<button onClick={()=>updateStatus(viewing.id,'closed')} disabled={updating} style={{padding:12,background:'#9AA5A0',color:'#fff',border:'none',borderRadius:10,fontWeight:800,fontSize:12,cursor:'pointer',gridColumn:'1/-1'}}>🔒 Funga Tiketi</button>}
        </div>
      </div>
    </Modal>}
  </div>;
}

// =====================================================
// AGENT TARGETS & PERFORMANCE PAGE
// Admin anaweka targets na anaona performance ya masupervaiza
// =====================================================
export function SupervisorTargetsPage(){
  const{t}=useLugha();
  const{supabase,user,businesses}=useApp();
  const[supervisors,setAgents]=React.useState([]);
  const[targets,setTargets]=React.useState([]);
  const[visits,setVisits]=React.useState([]);
  const[loading,setLoading]=React.useState(true);
  const[period,setPeriod]=React.useState(()=>{
    const d=new Date();
    return {year:d.getFullYear(),month:d.getMonth()+1};
  });
  const[editTarget,setEditTarget]=React.useState(null);
  const[viewAgent,setViewAgent]=React.useState(null);
  const[saving,setSaving]=React.useState(false);
  
  // Security: Admin only
  if(user?.role!=='admin')return <div style={{padding:40,textAlign:'center',background:'#FFF8E6',borderRadius:16,border:'2px solid #F2B705'}}>
    <div style={{fontSize:60,marginBottom:14}}>🔒</div>
    <h2 style={{fontSize:22,fontWeight:900,color:'#92400E',margin:'0 0 10px'}}>{t('UKURASA WA ADMIN TU')}</h2>
  </div>;
  
  // Load data — supervisors from users table + promo_codes
  React.useEffect(()=>{loadData()},[period.year,period.month]);
  
  const loadData=async()=>{
    setLoading(true);
    try{
      // 1. Pata masupervaiza WOTE kutoka users table (role='supervisor')
      const{data:agentUsers}=await supabase.from('users')
        .select('*')
        .eq('role','supervisor')
        .order('name',{ascending:true});
      
      // 2. Pata promo codes zote za masupervaiza
      const{data:promoCodes}=await supabase.from('promo_codes').select('*');
      const promoMap={};
      (promoCodes||[]).forEach(p=>{promoMap[p.agent_email]=p});
      
      // 3. Unganisha supevaiza na promo yake
      const agentsList=(agentUsers||[]).map(a=>({
        ...a,
        promo_code:promoMap[a.email]?.code||null,
        promo_id:promoMap[a.email]?.id||null,
        commission_rate:promoMap[a.email]?.commission_rate||10,
      }));
      setAgents(agentsList);
      
      // 4. Targets ya mwezi huu
      const{data:tData}=await supabase.from('agent_targets')
        .select('*')
        .eq('year',period.year)
        .eq('month',period.month);
      setTargets(tData||[]);
      
      // 5. Visits za mwezi huu
      const monthStart=new Date(period.year,period.month-1,1).toISOString();
      const monthEnd=new Date(period.year,period.month,0,23,59,59).toISOString();
      const{data:vData}=await supabase.from('customer_visits')
        .select('*')
        .gte('visit_date',monthStart.slice(0,10))
        .lte('visit_date',monthEnd.slice(0,10));
      setVisits(vData||[]);
    }catch(e){console.warn('Load:',e)}
    setLoading(false);
  };
  
  // Helper: Get performance for an supervisor
  const getAgentPerformance=(agentId)=>{
    // Wateja wapya waliosajiliwa na supevaiza mwezi huu
    const monthStart=new Date(period.year,period.month-1,1);
    const monthEnd=new Date(period.year,period.month,0,23,59,59);
    const agentObj=supervisors.find(a=>a.id===agentId);
    const promoCode=agentObj?.promo_code;
    
    const newCustomers=businesses.filter(b=>{
      if(b.promo_code!==promoCode)return false;
      const cd=new Date(b.created_at);
      return cd>=monthStart&&cd<=monthEnd;
    });
    
    // Ziara za supevaiza huyu mwezi huu
    const supervisorVisits=visits.filter(v=>v.agent_id===agentId);
    
    // Unique customers visited (kila mteja = point moja)
    const uniqueVisited=new Set(supervisorVisits.map(v=>v.customer_name?.toLowerCase().trim())).size;
    
    // Target ya supevaiza huyu
    const target=targets.find(t=>t.agent_id===agentId);
    
    return {
      newCustomers:newCustomers.length,
      newCustomersList:newCustomers,
      totalVisits:supervisorVisits.length,
      uniqueVisited,
      visitsList:supervisorVisits,
      target:target||null,
      targetNewCustomers:target?.target_new_customers||10,
      targetVisits:target?.target_visits||30,
      bonusPerCustomer:target?.bonus_per_customer||5000,
      bonusPerVisit:target?.bonus_per_visit||1000,
      // Achievement %
      customerPct:target?Math.round((newCustomers.length/target.target_new_customers)*100):0,
      visitPct:target?Math.round((uniqueVisited/target.target_visits)*100):0,
      // Bonus earned
      bonusEarned:(newCustomers.length*(target?.bonus_per_customer||5000))+(uniqueVisited*(target?.bonus_per_visit||1000)),
      // Issues found
      issuesFound:supervisorVisits.filter(v=>v.has_issues).length,
    };
  };
  
  // Performance for all supervisors
  const allPerformance=supervisors.map(a=>({supervisor:a,...getAgentPerformance(a.id)}));
  const sortedByPerformance=[...allPerformance].sort((a,b)=>(b.newCustomers+b.uniqueVisited)-(a.newCustomers+a.uniqueVisited));
  
  // Total stats
  const totalStats={
    totalAgents:supervisors.length,
    totalNewCustomers:allPerformance.reduce((s,a)=>s+a.newCustomers,0),
    totalVisits:allPerformance.reduce((s,a)=>s+a.totalVisits,0),
    totalUniqueVisited:allPerformance.reduce((s,a)=>s+a.uniqueVisited,0),
    totalBonus:allPerformance.reduce((s,a)=>s+a.bonusEarned,0),
    agentsWithTargets:targets.length,
    issuesFound:allPerformance.reduce((s,a)=>s+a.issuesFound,0),
  };
  
  const months=['Januari','Februari','Machi','Aprili','Mei','Juni','Julai','Agosti','Septemba','Oktoba','Novemba','Desemba'];
  const monthLabel=months[period.month-1];
  
  // Save target
  const saveTarget=async()=>{
    if(!editTarget)return;
    setSaving(true);
    try{
      const payload={
        agent_id:editTarget.supervisor.id,
        agent_name:editTarget.supervisor.name||editTarget.supervisor.email,
        year:period.year,
        month:period.month,
        target_new_customers:+editTarget.target_new_customers||10,
        target_visits:+editTarget.target_visits||30,
        bonus_per_customer:+editTarget.bonus_per_customer||5000,
        bonus_per_visit:+editTarget.bonus_per_visit||1000,
        notes:editTarget.notes||'',
        created_by:user.id,
        updated_at:new Date().toISOString(),
      };
      
      // Upsert (insert au update)
      const{error}=await supabase.from('agent_targets').upsert(payload,{
        onConflict:'agent_id,year,month',
      });
      
      if(error)throw error;
      
      // Notify supervisor
      try{
        await supabase.from('notifications').insert({
          target_type:'user',
          target_id:editTarget.supervisor.id,
          type:'info',
          title:`🎯 Target Yako ya ${monthLabel} ${period.year}`,
          message:`Admin amekupatia target: Wateja Wapya ${payload.target_new_customers}, Ziara ${payload.target_visits}. Bonasi: TZS ${payload.bonus_per_customer.toLocaleString()}/mteja + TZS ${payload.bonus_per_visit.toLocaleString()}/ziara.`,
        });
      }catch(e){}
      
      alert(`✅ Target imehifadhiwa kwa ${editTarget.supervisor.name||editTarget.supervisor.email}!\n\n📅 Mwezi: ${monthLabel} ${period.year}\n👥 Wateja Wapya: ${payload.target_new_customers}\n📋 Ziara: ${payload.target_visits}\n💰 Bonasi: TZS ${(payload.target_new_customers*payload.bonus_per_customer+payload.target_visits*payload.bonus_per_visit).toLocaleString()} (max)`);
      
      setEditTarget(null);
      await loadData();
    }catch(e){
      alert('Tatizo: '+e.message);
    }
    setSaving(false);
  };
  
  const exportReport=()=>{
    const csvRows=[
      [t('Mwezi'),'Supevaiza',t('Wateja Wapya'),'Target','%',t('Ziara (Unique)'),t('Ziara Target'),'%','Changamoto','Bonasi (TZS)'],
      ...sortedByPerformance.map(p=>[
        `${monthLabel} ${period.year}`,
        p.supervisor.name||p.supervisor.email,
        p.newCustomers,
        p.targetNewCustomers,
        p.customerPct+'%',
        p.uniqueVisited,
        p.targetVisits,
        p.visitPct+'%',
        p.issuesFound,
        p.bonusEarned.toLocaleString(),
      ])
    ];
    const csv=csvRows.map(r=>r.map(c=>`"${c}"`).join(',')).join('\n');
    const blob=new Blob([csv],{type:'text/csv'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`masupervaiza-${period.year}-${period.month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  return <div className="page-enter">
    {/* Header */}
    <div style={{marginBottom:16}}>
      <h2 style={{fontSize:22,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>🎯 Targets & Performance ya Mawakala</h2>
      <p style={{fontSize:12,color:'#5C6A62',margin:0}}>Panga targets, fuatilia performance, na simamia bonasi za masupervaiza</p>
    </div>
    
    {/* Period Selector */}
    <div className="card" style={{marginBottom:16,background:'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none'}}>
      <div style={{display:'flex',alignItems:'center',gap:14,flexWrap:'wrap'}}>
        <div style={{fontSize:32}}>📅</div>
        <div style={{flex:1,minWidth:180}}>
          <div style={{fontSize:11,opacity:0.85,fontWeight:700,letterSpacing:1}}>{t('MWEZI WA KUSAJILI')}</div>
          <div style={{fontSize:24,fontWeight:900}}>{monthLabel} {period.year}</div>
        </div>
        <div style={{display:'flex',gap:6}}>
          <select value={period.month} onChange={e=>setPeriod({...period,month:+e.target.value})} style={{padding:'10px 14px',borderRadius:10,border:'none',fontSize:13,fontWeight:700,cursor:'pointer'}}>
            {months.map((m,i)=><option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select value={period.year} onChange={e=>setPeriod({...period,year:+e.target.value})} style={{padding:'10px 14px',borderRadius:10,border:'none',fontSize:13,fontWeight:700,cursor:'pointer'}}>
            {[2025,2026,2027].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
    </div>
    
    {/* Overall Stats */}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(160px,100%),1fr))',gap:10,marginBottom:16}}>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #0A6E47'}}>
        <div style={{fontSize:10,color:'#15803D',fontWeight:700}}>MASUPERVAIZA</div>
        <div style={{fontSize:24,fontWeight:900,color:'#0A6E47',marginTop:4}}>{totalStats.totalAgents}</div>
        <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>{totalStats.agentsWithTargets} wana target</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #3B82F6'}}>
        <div style={{fontSize:10,color:'#1D4ED8',fontWeight:700}}>{t('WATEJA WAPYA')}</div>
        <div style={{fontSize:24,fontWeight:900,color:'#3B82F6',marginTop:4}}>{totalStats.totalNewCustomers}</div>
        <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>wameongezwa</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #8B5CF6'}}>
        <div style={{fontSize:10,color:'#6D28D9',fontWeight:700}}>{t('ZIARA (UNIQUE)')}</div>
        <div style={{fontSize:24,fontWeight:900,color:'#8B5CF6',marginTop:4}}>{totalStats.totalUniqueVisited}</div>
        <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>{totalStats.totalVisits} jumla</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #F2B705'}}>
        <div style={{fontSize:10,color:'#B45309',fontWeight:700}}>BONASI YAILIYOPATIKANA</div>
        <div style={{fontSize:16,fontWeight:900,color:'#F2B705',marginTop:4}}>TZS {totalStats.totalBonus.toLocaleString()}</div>
        <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>kwa masupervaiza wote</div>
      </div>
      <div style={{background:'#fff',borderRadius:12,padding:14,borderLeft:'4px solid #DC2626'}}>
        <div style={{fontSize:10,color:'#991B1B',fontWeight:700}}>CHANGAMOTO</div>
        <div style={{fontSize:24,fontWeight:900,color:'#DC2626',marginTop:4}}>{totalStats.issuesFound}</div>
        <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>za mteja</div>
      </div>
    </div>
    
    {/* Actions */}
    <div style={{display:'flex',gap:8,marginBottom:14,flexWrap:'wrap'}}>
      <button onClick={exportReport} style={{padding:'10px 16px',background:'#fff',color:'#0A6E47',border:'2px solid #C2DED1',borderRadius:10,fontWeight:700,fontSize:12,cursor:'pointer'}}>
        📥 Pakua CSV Report
      </button>
    </div>
    
    {/* Supervisors Performance Cards */}
    <div className="card">
      <h3 style={{fontSize:14,fontWeight:800,color:'#0A6E47',margin:'0 0 14px'}}>🏆 Performance ya Mawakala — {monthLabel} {period.year}</h3>
      
      {loading?<div style={{textAlign:'center',padding:40,color:'#9AA5A0'}}>
        <div style={{fontSize:30,marginBottom:8}}>⏳</div>
        <div>Inaleta data...</div>
      </div>:sortedByPerformance.length===0?<div style={{textAlign:'center',padding:40,color:'#9AA5A0'}}>
        <div style={{fontSize:50,marginBottom:10}}>👥</div>
        <div style={{fontWeight:700}}>{t('Hakuna masupervaiza')}</div>
      </div>:<div style={{display:'flex',flexDirection:'column',gap:12}}>
        {sortedByPerformance.map((p,idx)=>{
          const overallPct=p.target?Math.round(((p.newCustomers/p.targetNewCustomers)+(p.uniqueVisited/p.targetVisits))/2*100):0;
          const isTop3=idx<3&&p.newCustomers+p.uniqueVisited>0;
          const medal=idx===0?'🥇':idx===1?'🥈':idx===2?'🥉':'';
          
          return <div key={p.supervisor.id} style={{
            padding:'16px 18px',
            background:'#fff',
            border:`2px solid ${isTop3?'#FCD34D':'#D6E2DB'}`,
            borderRadius:12,
            position:'relative',
          }}>
            {isTop3&&<div style={{position:'absolute',top:-10,right:14,background:'linear-gradient(135deg,#F2B705,#C99400)',color:'#fff',padding:'4px 12px',borderRadius:20,fontSize:11,fontWeight:800}}>{medal} TOP {idx+1}</div>}
            
            {/* Header */}
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'start',gap:10,marginBottom:14,flexWrap:'wrap'}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <div style={{
                  width:48,height:48,borderRadius:12,
                  background:`hsl(${idx*60},70%,45%)`,
                  color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',
                  fontSize:20,fontWeight:900,
                }}>{(p.supervisor.name||p.supervisor.email||'?')[0].toUpperCase()}</div>
                <div>
                  <div style={{fontWeight:800,fontSize:15,color:'#17231D'}}>{p.supervisor.name||p.supervisor.email}</div>
                  <div style={{fontSize:11,color:'#5C6A62'}}>📞 {p.supervisor.phone||'—'} • Code: {p.supervisor.promo_code||'—'}</div>
                </div>
              </div>
              <div style={{display:'flex',gap:6}}>
                <button onClick={()=>setEditTarget({supervisor:p.supervisor,target_new_customers:p.targetNewCustomers,target_visits:p.targetVisits,bonus_per_customer:p.bonusPerCustomer,bonus_per_visit:p.bonusPerVisit,notes:p.target?.notes||''})} style={{padding:'8px 14px',background:'#0A6E47',color:'#fff',border:'none',borderRadius:8,fontSize:11,fontWeight:700,cursor:'pointer'}}>{p.target?'✏️ Hariri Target':'🎯 Weka Target'}</button>
                <button onClick={()=>setViewAgent(p)} style={{padding:'8px 14px',background:'#fff',color:'#0A6E47',border:'2px solid #C2DED1',borderRadius:8,fontSize:11,fontWeight:700,cursor:'pointer'}}>📊 Detail</button>
              </div>
            </div>
            
            {/* Performance Grid */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(min(140px,100%),1fr))',gap:10,marginBottom:12}}>
              {/* New Customers */}
              <div style={{background:'#EFF6FF',padding:'10px 12px',borderRadius:10}}>
                <div style={{fontSize:10,color:'#1D4ED8',fontWeight:700}}>👥 WATEJA WAPYA</div>
                <div style={{display:'flex',alignItems:'baseline',gap:6,marginTop:4}}>
                  <span style={{fontSize:22,fontWeight:900,color:'#3B82F6'}}>{p.newCustomers}</span>
                  {p.target&&<span style={{fontSize:12,color:'#5C6A62'}}>/ {p.targetNewCustomers}</span>}
                </div>
                {p.target&&<div style={{height:5,background:'#DBEAFE',borderRadius:5,marginTop:6,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${Math.min(100,p.customerPct)}%`,background:p.customerPct>=100?'#0A6E47':'#3B82F6',transition:'width 0.5s'}}/>
                </div>}
                {p.target&&<div style={{fontSize:10,color:p.customerPct>=100?'#15803D':'#1D4ED8',marginTop:3,fontWeight:700}}>{p.customerPct}% {p.customerPct>=100?'✅':''}</div>}
              </div>
              
              {/* Visits */}
              <div style={{background:'#F5F3FF',padding:'10px 12px',borderRadius:10}}>
                <div style={{fontSize:10,color:'#6D28D9',fontWeight:700}}>📋 ZIARA (UNIQUE)</div>
                <div style={{display:'flex',alignItems:'baseline',gap:6,marginTop:4}}>
                  <span style={{fontSize:22,fontWeight:900,color:'#8B5CF6'}}>{p.uniqueVisited}</span>
                  {p.target&&<span style={{fontSize:12,color:'#5C6A62'}}>/ {p.targetVisits}</span>}
                </div>
                {p.target&&<div style={{height:5,background:'#EDE9FE',borderRadius:5,marginTop:6,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${Math.min(100,p.visitPct)}%`,background:p.visitPct>=100?'#0A6E47':'#8B5CF6',transition:'width 0.5s'}}/>
                </div>}
                {p.target&&<div style={{fontSize:10,color:p.visitPct>=100?'#15803D':'#6D28D9',marginTop:3,fontWeight:700}}>{p.visitPct}% {p.visitPct>=100?'✅':''}</div>}
                <div style={{fontSize:10,color:'#9AA5A0',marginTop:2}}>({p.totalVisits} jumla)</div>
              </div>
              
              {/* Bonus Earned */}
              <div style={{background:'#FFF8E6',padding:'10px 12px',borderRadius:10}}>
                <div style={{fontSize:10,color:'#B45309',fontWeight:700}}>💰 BONASI</div>
                <div style={{fontSize:14,fontWeight:900,color:'#F2B705',marginTop:4}}>TZS {p.bonusEarned.toLocaleString()}</div>
                <div style={{fontSize:10,color:'#92400E',marginTop:2}}>iliyopatikana</div>
              </div>
              
              {/* Issues */}
              {p.issuesFound>0&&<div style={{background:'#FBECE9',padding:'10px 12px',borderRadius:10}}>
                <div style={{fontSize:10,color:'#991B1B',fontWeight:700}}>⚠️ CHANGAMOTO</div>
                <div style={{fontSize:22,fontWeight:900,color:'#DC2626',marginTop:4}}>{p.issuesFound}</div>
                <div style={{fontSize:10,color:'#7F1D1D',marginTop:2}}>za mteja</div>
              </div>}
            </div>
            
            {/* Overall progress bar (if target set) */}
            {p.target&&<div style={{padding:'8px 12px',background:overallPct>=100?'#E6F2EC':overallPct>=70?'#FFF8E6':'#FBECE9',borderRadius:8,fontSize:11,color:overallPct>=100?'#15803D':overallPct>=70?'#92400E':'#991B1B',fontWeight:700}}>
              {overallPct>=100?'✅ Lengo Limefika!':overallPct>=70?'⏳ Karibu na Lengo':'⚠️ Bado Mbali na Lengo'} — Overall: {overallPct}%
            </div>}
            
            {!p.target&&<div style={{padding:'8px 12px',background:'#FFF8E6',borderRadius:8,fontSize:11,color:'#92400E',fontWeight:700}}>
              ⚠️ Hakuna target — bonyeza t('Weka Target') kuanza kufuatilia
            </div>}
          </div>;
        })}
      </div>}
    </div>
    
    {/* EDIT TARGET MODAL */}
    {editTarget&&<Modal open={true} onClose={()=>setEditTarget(null)} title={`🎯 Target — ${editTarget.supervisor.name||editTarget.supervisor.email}`}>
      <div style={{maxHeight:'70vh',overflowY:'auto'}}>
        <div style={{background:'#E6F2EC',padding:'12px 14px',borderRadius:10,marginBottom:14,border:'1.5px solid #C2DED1'}}>
          <div style={{fontSize:11,color:'#15803D',fontWeight:700,marginBottom:4}}>📅 MWEZI</div>
          <div style={{fontWeight:800,color:'#0A6E47'}}>{monthLabel} {period.year}</div>
        </div>
        
        <h4 style={{fontSize:13,fontWeight:800,color:'#0A6E47',margin:'14px 0 8px'}}>🎯 Targets</h4>
        
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12}}>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>👥 Wateja Wapya</label>
            <input type="number" value={editTarget.target_new_customers} onChange={e=>setEditTarget({...editTarget,target_new_customers:e.target.value})} placeholder="10" style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #C2DED1',fontSize:14,boxSizing:'border-box'}}/>
            <div style={{fontSize:10,color:'#9AA5A0',marginTop:3}}>{t('Idadi ya wateja wapya wa kusajili')}</div>
          </div>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>📋 Ziara (Unique)</label>
            <input type="number" value={editTarget.target_visits} onChange={e=>setEditTarget({...editTarget,target_visits:e.target.value})} placeholder="30" style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #C2DED1',fontSize:14,boxSizing:'border-box'}}/>
            <div style={{fontSize:10,color:'#9AA5A0',marginTop:3}}>Wateja tofauti wa kutembelea (kila 1 = point 1)</div>
          </div>
        </div>
        
        <h4 style={{fontSize:13,fontWeight:800,color:'#0A6E47',margin:'14px 0 8px'}}>💰 Bonasi</h4>
        
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12}}>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>{t('Kwa Mteja Mpya (TZS)')}</label>
            <input type="number" value={editTarget.bonus_per_customer} onChange={e=>setEditTarget({...editTarget,bonus_per_customer:e.target.value})} placeholder="5000" style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #FDF0CC',fontSize:14,boxSizing:'border-box'}}/>
          </div>
          <div>
            <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>{t('Kwa Ziara (TZS)')}</label>
            <input type="number" value={editTarget.bonus_per_visit} onChange={e=>setEditTarget({...editTarget,bonus_per_visit:e.target.value})} placeholder="1000" style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #FDF0CC',fontSize:14,boxSizing:'border-box'}}/>
          </div>
        </div>
        
        {/* Preview */}
        <div style={{background:'#FFF8E6',padding:'12px 14px',borderRadius:10,marginBottom:14,border:'1.5px solid #FCD34D'}}>
          <div style={{fontSize:11,color:'#92400E',fontWeight:800,marginBottom:6}}>💰 Bonasi ya Kupata (Akifikia Target)</div>
          <div style={{fontSize:11,color:'#78350F',marginBottom:3}}>
            • Wateja Wapya: {editTarget.target_new_customers} × TZS {(+editTarget.bonus_per_customer).toLocaleString()} = <b>TZS {(+editTarget.target_new_customers*+editTarget.bonus_per_customer).toLocaleString()}</b>
          </div>
          <div style={{fontSize:11,color:'#78350F',marginBottom:6}}>
            • Ziara: {editTarget.target_visits} × TZS {(+editTarget.bonus_per_visit).toLocaleString()} = <b>TZS {(+editTarget.target_visits*+editTarget.bonus_per_visit).toLocaleString()}</b>
          </div>
          <div style={{borderTop:'2px dashed #FCD34D',paddingTop:6,fontSize:14,color:'#92400E',fontWeight:900}}>
            JUMLA: TZS {(+editTarget.target_new_customers*+editTarget.bonus_per_customer+(+editTarget.target_visits)*+editTarget.bonus_per_visit).toLocaleString()}
          </div>
        </div>
        
        <div style={{marginBottom:14}}>
          <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>📝 Maelezo (Optional)</label>
          <textarea value={editTarget.notes} onChange={e=>setEditTarget({...editTarget,notes:e.target.value})} rows="2" placeholder="Mfano: Tuna target kubwa mwezi huu kwa sababu..." style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #D6E2DB',fontSize:13,boxSizing:'border-box',fontFamily:'inherit',resize:'vertical'}}/>
        </div>
        
        <div style={{display:'flex',gap:8}}>
          <button onClick={()=>setEditTarget(null)} style={{flex:1,padding:12,background:'#fff',color:'#5C6A62',border:'2px solid #D6E2DB',borderRadius:10,fontWeight:700,fontSize:13,cursor:'pointer'}}>Ghairi</button>
          <button onClick={saveTarget} disabled={saving} style={{flex:2,padding:12,background:saving?'#86EFAC':'linear-gradient(140deg,#06502F,#0A6E47)',color:'#fff',border:'none',borderRadius:10,fontWeight:800,fontSize:13,cursor:saving?'wait':'pointer',boxShadow:'0 4px 15px rgba(11,122,59,0.3)'}}>{saving?'⏳ Inahifadhi...':'💾 Hifadhi Target'}</button>
        </div>
      </div>
    </Modal>}
    
    {/* VIEW AGENT DETAIL MODAL */}
    {viewAgent&&<Modal open={true} onClose={()=>setViewAgent(null)} title={`📊 Detail — ${viewAgent.supervisor.name||viewAgent.supervisor.email}`}>
      <div style={{maxHeight:'72vh',overflowY:'auto'}}>
        
        {/* Hero stats */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}}>
          <div style={{background:'linear-gradient(135deg,#3B82F6,#1E40AF)',color:'#fff',padding:'14px 16px',borderRadius:12}}>
            <div style={{fontSize:11,opacity:0.85,fontWeight:700}}>{t('WATEJA WAPYA')}</div>
            <div style={{fontSize:32,fontWeight:900}}>{viewAgent.newCustomers}</div>
            {viewAgent.target&&<div style={{fontSize:11,opacity:0.85,marginTop:2}}>Target: {viewAgent.targetNewCustomers} ({viewAgent.customerPct}%)</div>}
          </div>
          <div style={{background:'linear-gradient(135deg,#8B5CF6,#6D28D9)',color:'#fff',padding:'14px 16px',borderRadius:12}}>
            <div style={{fontSize:11,opacity:0.85,fontWeight:700}}>{t('ZIARA (UNIQUE)')}</div>
            <div style={{fontSize:32,fontWeight:900}}>{viewAgent.uniqueVisited}</div>
            {viewAgent.target&&<div style={{fontSize:11,opacity:0.85,marginTop:2}}>Target: {viewAgent.targetVisits} ({viewAgent.visitPct}%)</div>}
          </div>
        </div>
        
        {/* Bonus */}
        <div style={{background:'linear-gradient(135deg,#F2B705,#C99400)',color:'#fff',padding:'14px 16px',borderRadius:12,marginBottom:14}}>
          <div style={{fontSize:11,opacity:0.85,fontWeight:700}}>💰 BONASI YA KULIPWA</div>
          <div style={{fontSize:24,fontWeight:900}}>TZS {viewAgent.bonusEarned.toLocaleString()}</div>
          <div style={{fontSize:11,opacity:0.85,marginTop:4}}>
            {viewAgent.newCustomers} wateja × TZS {viewAgent.bonusPerCustomer.toLocaleString()} + {viewAgent.uniqueVisited} ziara × TZS {viewAgent.bonusPerVisit.toLocaleString()}
          </div>
        </div>
        
        {/* New customers list */}
        {viewAgent.newCustomersList.length>0&&<div style={{marginBottom:14}}>
          <h4 style={{fontSize:13,fontWeight:800,color:'#0A6E47',margin:'0 0 8px'}}>👥 Wateja Wapya ({viewAgent.newCustomers})</h4>
          <div style={{display:'flex',flexDirection:'column',gap:6,maxHeight:200,overflowY:'auto'}}>
            {viewAgent.newCustomersList.map(b=><div key={b.id} style={{padding:'8px 12px',background:'#E6F2EC',borderRadius:8,fontSize:12,borderLeft:'3px solid #0A6E47'}}>
              <div style={{fontWeight:700,color:'#15803D'}}>{b.name}</div>
              <div style={{fontSize:11,color:'#166534'}}>📞 {b.phone||'—'} • {new Date(b.created_at).toLocaleDateString('sw-TZ')}</div>
            </div>)}
          </div>
        </div>}
        
        {/* Visits list */}
        {viewAgent.visitsList.length>0&&<div style={{marginBottom:14}}>
          <h4 style={{fontSize:13,fontWeight:800,color:'#0A6E47',margin:'0 0 8px'}}>📋 Ziara ({viewAgent.totalVisits})</h4>
          <div style={{display:'flex',flexDirection:'column',gap:6,maxHeight:300,overflowY:'auto'}}>
            {viewAgent.visitsList.map(v=><div key={v.id} style={{padding:'8px 12px',background:v.has_issues?'#FBECE9':'#F5F3FF',borderRadius:8,fontSize:12,borderLeft:`3px solid ${v.has_issues?'#DC2626':'#8B5CF6'}`}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:2}}>
                <span style={{fontWeight:700,color:v.has_issues?'#991B1B':'#6D28D9'}}>👤 {v.customer_name}</span>
                {v.has_issues&&<span style={{fontSize:9,padding:'1px 6px',background:'#DC2626',color:'#fff',borderRadius:4,fontWeight:800}}>⚠️ Tatizo</span>}
              </div>
              <div style={{fontSize:11,color:v.has_issues?'#7F1D1D':'#6D28D9'}}>📅 {new Date(v.visit_date||v.created_at).toLocaleDateString('sw-TZ')} • {v.visit_type}</div>
            </div>)}
          </div>
        </div>}
        
        {viewAgent.newCustomers===0&&viewAgent.totalVisits===0&&<div style={{textAlign:'center',padding:30,color:'#9AA5A0'}}>
          <div style={{fontSize:40,marginBottom:8}}>📊</div>
          <div style={{fontWeight:700}}>{t('Hakuna shughuli mwezi huu')}</div>
        </div>}
      </div>
    </Modal>}
  </div>;
}
