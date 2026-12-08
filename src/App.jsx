import {saveStockSnapshot} from './utils/offlineDB';
import {minPlanFor} from './config/plans';
import {useNameLookup,NameHint} from './components/PhoneNameInput';
import React,{useState,useEffect} from 'react';
import {useApp} from './context/AppContext';
import {IC,Modal,NotifPopup,Btn,Badge,OnlineStatus} from './components/UI';
import {PWAInstallPrompt,OnlineStatusBar} from './components/PWA';
import {exportReceiptPDF,shareWhatsApp,fmtDate,fmtMoney} from './utils/helpers';
import ThermalReceipt from './components/ThermalReceipt';
import AuthPage from './pages/AuthPage';
import LandingPage from './pages/LandingPage';
import LockedPage from './pages/LockedPage';
import {AdminDashboard,StoresPage,TokensPage,PromoPage,SettingsPage,BroadcastPage,SecurityPage,BackupPage,TicketsPage,PaymentsPage,PartnersPage,ActivityFeedPage,SystemUsagePage,EmailTemplatesPage,AdminReportsPage,InfoRequestsPage,ReferralManagementPage,SupervisorVisitsAdminPage,SupervisorTargetsPage} from './pages/admin/AdminPages';
import {OfficeDash,SalesPage,ProductsPage,ReportsPage,ExpensesPage,EmployeesPage,CustomersPage,NotifsPage,BranchesPage,ReturnsPage,GoalsPage,ProductAnalyticsPage,EmployeeReportsPage,EmployeeDash,ProductProfitPage} from './pages/office/OfficePages';
import OrdersPage from './pages/office/OrdersPage';
import PurchasesPage from './pages/office/PurchasesPage';
import AnimatedLogo from './components/AnimatedLogo';
import AskMe from './components/AskMe';
import FaqManagePage from './pages/admin/FaqManagePage';
import SMSCenterPage from './pages/admin/SMSCenter';
import CommsCenterPage from './pages/admin/CommsCenter';
import AccountCleanupPage from './pages/admin/AccountCleanup';
import RevenuePage from './pages/admin/RevenuePage';
import WafanyakaziPage from './pages/admin/WafanyakaziPage';
import WatejaWotePage from './pages/supervisor/WatejaWotePage';
import WasifuPage from './pages/shared/WasifuPage';
import MadeniYanguPage from './pages/shared/MadeniYanguPage';
import {MarketingDash,MktAgentsPage,PipelinePage,MktReportsPage,MktBroadcastPage,CampaignPage,FollowupPage,TestimonialsPage,MessagingPage,EmailCampaignPage,DemoPage} from './pages/marketing/MarketingPages';
import {AgentDashboard,AgentRegisterPage,AgentCustomersPage,AgentTiersPage,SupervisorVisitsPage,AgentToolsPage} from './pages/supervisor/AgentPages';
import {AccountantDashboard,AccBudgetPage,AccPayrollPage,AccDebtsPage,AccAuditPage,AccPaymentsPage,AccExpensesPage,AccRevenuePage,AccCustomersPage,AccReportsPage,AccPayoutPage} from './pages/accountant/AccountantPages';
import MishaharaPage from './pages/accountant/MishaharaPage';
import FedhaPage from './pages/accountant/FedhaPage';
import PayoutApprovals from './pages/shared/PayoutApprovals';
import SmsBundlePage from './pages/office/SmsBundlePage';
import {WakalaDash,WakalaRecordPage,WakalaClosePage,WakalaReportPage,WakalaLinesPage,WakalaGharamaPage} from './pages/office/WakalaPages';
import {wakalaAccess,shellMode,doesWakala,ainaYa,AINA,beiYaUwakala,fmtBei} from './utils/wakala';
import RisitiPage,{nambaKutokaUrl} from './pages/RisitiPage';
import TiketiPage from './pages/shared/TiketiPage';

// Ukurasa wa risiti ni wa HADHARA: dukalangu.com/r/DL-2026-000418
// Mwenye namba anaithibitisha bila kuingia mfumoni — ndiyo maana
// ya risiti. Tunaisoma mara moja, URL haibadiliki bila kupakia upya.
const RISITI_NO=nambaKutokaUrl(window.location.href);

// ===== HUDUMA YA UWAKALA =====
// Menyu hizi zinaongezwa PALE PEKEE admin akiwasha huduma kwa duka
// hilo (businesses.wakala_enabled). Zikiwa zimezimwa, mfumo ni ule
// ule wa zamani — hakuna kipengele kipya kinachoonekana.
const WAKALA_MENU_OFFICE=[
  {id:'wakala',icon:IC.dollar,label:'📊 Uwakala'},
  {id:'wakala_rekodi',icon:IC.plus,label:'📲 Rekodi Muamala'},
  {id:'wakala_funga',icon:IC.lock,label:'🔒 Funga Siku'},
  {id:'wakala_gharama',icon:IC.money||IC.dollar,label:'💸 Gharama za Uwakala'},
  {id:'wakala_ripoti',icon:IC.file,label:'🧾 Ripoti ya Uwakala'},
  {id:'wakala_laini',icon:IC.gear,label:'⚙️ Laini za Float'},
];
const WAKALA_MENU_EMP=[
  {id:'wakala_rekodi',icon:IC.plus,label:'📲 Uwakala'},
  {id:'wakala_gharama',icon:IC.money||IC.dollar,label:'💸 Gharama'},
  {id:'wakala_funga',icon:IC.lock,label:'🔒 Funga Siku'},
];

const MENUS={
  admin:[
    {id:'dashboard',icon:IC.home,label:'Dashboard'},
    {group:'biashara',label:'🏢 Biashara',icon:IC.store,items:[
      {id:'stores',icon:IC.store,label:'Maduka'},
      {id:'payments',icon:IC.dollar,label:'Malipo'},
      {id:'payout_approvals',icon:IC.shield,label:'✅ Idhini ya Kutoa Pesa'},
      {id:'info_requests',icon:IC.file,label:'Ombi za Mabadiliko'},
    ]},
    {group:'masoko',label:'📣 Masoko',icon:IC.send,items:[
      {id:'promo',icon:IC.gift,label:'Mawakala'},
      {id:'agent_targets',icon:IC.chart,label:'🎯 Targets & Performance'},
      {id:'agent_visits',icon:IC.file,label:'🎫 Tiketi za Ufuatiliaji'},
      {id:'referrals',icon:IC.gift,label:'Ofa Maalum'},
    ]},
    {group:'mawasiliano',label:'💬 Mawasiliano',icon:IC.send,items:[
      {id:'comms_center',icon:IC.send,label:'💬 Kituo cha Mawasiliano'},
      {id:'messaging',icon:IC.send,label:'Ujumbe'},
      {id:'templates',icon:IC.file,label:'Email Templates'},
      {id:'faq',icon:IC.file,label:'❓ Maswali (FAQ)'},
    ]},
    {group:'ripoti',label:'📊 Ripoti & Uchambuzi',icon:IC.chart,items:[
      {id:'reports',icon:IC.file,label:'Ripoti'},
      {id:'revenue',icon:IC.dollar,label:'💰 Mapato'},
      {id:'usage',icon:IC.chart,label:'Usage'},
      {id:'activity',icon:IC.clock,label:'Activity'},
    ]},
    {group:'mfumo',label:'⚙️ Mfumo',icon:IC.gear,items:[
      {id:'wafanyakazi',icon:IC.people,label:'👤 Wafanyakazi'},
      {id:'tokens',icon:IC.key,label:'🔑 Tokens'},
      {id:'security',icon:IC.shield,label:'Security'},
      {id:'backup',icon:IC.dl,label:'💾 Backup'},
      {id:'cleanup',icon:IC.del,label:'🧹 Usafishaji wa Akaunti'},
      {id:'settings',icon:IC.gear,label:'Mipangilio'},
    ]},
  ],
  accountant:[
    {id:'dashboard',icon:IC.home,label:'Dashboard'},
    {id:'payments',icon:IC.dollar,label:'Malipo'},
    // Bajeti, Matumizi, Mishahara na Kutoa Pesa sasa zipo ndani
    // ya "Fedha" kama vichupo. Zilikuwa kurasa tano tofauti kwa
    // kazi moja, na mhasibu alilazimika kuruka kati yake.
    {id:'expenses',icon:IC.dollar,label:'💰 Fedha'},
    {id:'debts',icon:IC.warn,label:'Madeni'},
    // Zilikuwa mbili zenye id moja ('revenue') — zote zilijionyesha
    // kama zilizochaguliwa kwa wakati mmoja. Imebaki moja.
    {id:'revenue',icon:IC.chart,label:'Chaneli'},
    {id:'customers',icon:IC.store,label:'Wateja'},
    {id:'reports',icon:IC.file,label:'Ripoti'},
    {id:'audit',icon:IC.shield,label:'Audit'},
    {id:'notifications',icon:IC.bell,label:'Arifa'},
    {id:'wasifu',icon:IC.people,label:'👤 Wasifu Wangu'},
    {id:'madeni',icon:IC.wallet,label:'💳 Deni Langu'},
  ],
  marketing:[
    {id:'dashboard',icon:IC.home,label:'Dashboard'},
    {id:'pipeline',icon:IC.store,label:'Wateja'},
    {id:'supervisors',icon:IC.users,label:'Mawakala'},
    {id:'payout_approvals',icon:IC.shield,label:'✅ Idhini ya Kutoa Pesa'},
    {id:'campaigns',icon:IC.gift,label:'Kampeni'},
    {id:'followups',icon:IC.clock,label:'Follow-up'},
    {id:'messaging',icon:IC.send,label:'Ujumbe'},
    {id:'testimonials',icon:IC.star||IC.ok,label:'Maoni'},
    {id:'emailcamp',icon:IC.file,label:'Email'},
    {id:'reports',icon:IC.chart,label:'Ripoti'},
    {id:'demo',icon:IC.key,label:'Demo'},
    {id:'broadcast',icon:IC.bell,label:'Broadcast'},
    {id:'notifications',icon:IC.bell,label:'Arifa'},
    {id:'wasifu',icon:IC.people,label:'👤 Wasifu Wangu'},
    {id:'madeni',icon:IC.wallet,label:'💳 Deni Langu'},
  ],
  office:[
    {id:'dashboard',icon:IC.home,label:'Dashboard'},
    {id:'products',icon:IC.box,label:'Bidhaa'},
    {id:'purchases',icon:IC.cart,label:'🛒 Manunuzi'},
    {id:'analytics',icon:IC.chart,label:'📊 Uchambuzi'},
    {id:'product_profit',icon:IC.chart,label:'💹 Faida kwa Bidhaa'},
    {id:'sales',icon:IC.cart,label:'Mauzo'},
    {id:'orders',icon:IC.file,label:'📋 Oda'},
    {id:'returns',icon:IC.refresh,label:'Rudisha'},
    {id:'reports',icon:IC.chart,label:'Ripoti'},
    {id:'goals',icon:IC.chart,label:'Malengo'},
    {id:'expenses',icon:IC.wallet,label:'Matumizi'},
    {id:'employees',icon:IC.users,label:'Wafanyakazi'},
    {id:'customers',icon:IC.people,label:'Wateja'},
    {id:'sms',icon:IC.send,label:'📨 Bando la SMS'},
    {id:'notifications',icon:IC.bell,label:'Arifa'},
  ],
  // MUUZAJI — menyu ya kuuza tu. Hakuna faida, stock value wala ripoti
  // za biashara; anaona kazi yake ya siku.
  employee:[
    {id:'dashboard',icon:IC.home,label:'Kazi Yangu Leo'},
    {id:'sales',icon:IC.cart,label:'🛒 Uza'},
    {id:'orders',icon:IC.file,label:'📋 Oda'},
    {id:'emp_reports',icon:IC.chart,label:'📦 Nilizouza Leo'},
    {id:'customers',icon:IC.people,label:'Wateja'},
    {id:'expenses',icon:IC.wallet,label:'Matumizi'},
    {id:'notifications',icon:IC.bell,label:'Arifa'},
  ],
  // WAKALA — anafanya kazi kwa promo code yake: analeta wateja,
  // anawafuatilia, analipwa kamisheni.
  agent:[
    {id:'dashboard',icon:IC.home,label:'Dashboard'},
    {id:'register',icon:IC.plus,label:'Sajili Mteja'},
    {id:'mycustomers',icon:IC.store,label:'Wateja Wangu'},
    {id:'visits',icon:IC.file,label:'📋 Ufuatiliaji'},
    {id:'tools',icon:IC.file,label:'🧰 Zana & Ripoti'},
    {id:'tiers',icon:IC.chart,label:'Madaraja'},
    {id:'notifications',icon:IC.bell,label:'Arifa'},
    {id:'wasifu',icon:IC.people,label:'👤 Wasifu Wangu'},
    {id:'madeni',icon:IC.wallet,label:'💳 Deni Langu'},
  ],
  // SUPERVISOR — HANA promo code. Kazi yake ni kusimamia wateja
  // WOTE na kazi ya mawakala, si kuleta wateja wake mwenyewe.
  // Ndiyo maana hana "Sajili Mteja", "Wateja Wangu" wala "Madaraja" —
  // vyote hivyo hutegemea promo code.
  supervisor:[
    {id:'dashboard',icon:IC.home,label:'Dashboard'},
    {id:'pipeline',icon:IC.store,label:'👥 Wateja & Ufuatiliaji'},
    {id:'visits',icon:IC.file,label:'📋 Ufuatiliaji wa Mawakala'},
    {id:'tools',icon:IC.file,label:'🧰 Zana & Ripoti'},
    {id:'notifications',icon:IC.bell,label:'Arifa'},
    {id:'wasifu',icon:IC.people,label:'👤 Wasifu Wangu'},
    {id:'madeni',icon:IC.wallet,label:'💳 Deni Langu'},
  ],
};

function ReceiptModal({sale,bizName,footer,onClose}){
  if(!sale)return null;
  return <Modal open={!!sale} onClose={onClose} title="Risiti">
    <div style={{fontFamily:'monospace',fontSize:13,lineHeight:1.8}}>
      <div style={{textAlign:'center',borderBottom:'2px dashed #ccc',paddingBottom:12,marginBottom:12}}>
        <div style={{fontSize:18,fontWeight:700}}>{bizName||'Duka Langu'}</div>
        <div style={{fontSize:11,color:'#888'}}>Risiti #{sale.id?.slice(0,8).toUpperCase()}</div>
      </div>
      <div style={{fontSize:11,color:'#666',marginBottom:8}}>Tarehe: {fmtDate(sale.created_at)} | {sale.seller_name||'-'}</div>
      <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
        <thead><tr style={{borderBottom:'1px solid #ddd'}}><th style={{textAlign:'left',padding:'4px 0'}}>Bidhaa</th><th style={{textAlign:'center'}}>Qty</th><th style={{textAlign:'right'}}>Jumla</th></tr></thead>
        <tbody>{sale.items?.map((i,k)=><tr key={k} style={{borderBottom:'1px dotted #eee'}}><td style={{padding:'4px 0'}}>{i.name}</td><td style={{textAlign:'center'}}>{i.qty}</td><td style={{textAlign:'right'}}>{(i.qty*i.price).toLocaleString()}</td></tr>)}</tbody>
      </table>
      {sale.discount>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:13,color:'#F2B705',marginTop:8}}><span>Punguzo:</span><span>-TZS {sale.discount?.toLocaleString()}</span></div>}
      <div style={{borderTop:'2px dashed #ccc',marginTop:8,paddingTop:8,display:'flex',justifyContent:'space-between',fontWeight:700,fontSize:16}}><span>JUMLA:</span><span>TZS {sale.total?.toLocaleString()}</span></div>
      <div style={{marginTop:4,fontSize:12,color:'#5C6A62'}}>Malipo: <Badge color="#3B82F6">{sale.payment_method}</Badge></div>
      {sale.customer_name&&<div style={{fontSize:12,color:'#5C6A62'}}>Mteja: {sale.customer_name}</div>}
      <div style={{textAlign:'center',marginTop:16,fontSize:11,color:'#999'}}>{footer||'Asante kwa kununua! Karibu tena'}</div>
    </div>
    <div style={{display:'flex',gap:8,marginTop:16,flexWrap:'wrap'}}>
      <Btn v="outline" onClick={()=>exportReceiptPDF(sale,bizName,footer)}>{IC.file} PDF</Btn>
      <Btn v="blue" onClick={()=>shareWhatsApp(sale,bizName)}>{IC.send} WhatsApp</Btn>
      <Btn v="ghost" onClick={()=>window.print()}>{IC.file} Print</Btn>
    </div>
  </Modal>;
}

export default function App(){
  const{user,restoring,needsOnboarding,completeGoogleSignup,cancelOnboarding,login,signup,forgotPassword,biz,isExpired,daysLeft,logout,notifications,popups,setPopups,online,currency,setCurrency,settings,getBranches,activeBranch,setActiveBranch,canUseBranches,isEmployeeLocked,pendingPayments,unreadMsgs,pendingSyncCount,triggerSync,failedSyncCount,retryFailedSales,getStuckSales,stockIssueCount,clearStockIssues,products,supabase,updateUserProfile,currentPlan,isPremium,isEnterprise,canUseFeature,PLANS}=useApp();
  React.useEffect(()=>{
    if(products?.length)saveStockSnapshot(products).catch(()=>{});
  },[products]);
  // Sikiliza sync complete event kutoka service worker / AppContext
  React.useEffect(()=>{
    const handler=(e)=>{
      const d=e.detail||{};
      if(d.synced>0){
        const msg=d.synced===1?'Uuzaji 1 umetumwa Supabase ✅':`Mauzo ${d.synced} yametumwa Supabase ✅`;
        setPopups(prev=>[...prev,{id:Date.now(),type:'success',msg,duration:4000}]);
      }
    };
    const swMsg=(e)=>{
      if(e.data?.type==='SYNC_COMPLETE'&&e.data.synced>0){
        const msg=`Mauzo ${e.data.synced} yaliyohifadhiwa offline yametumwa ✅`;
        setPopups(prev=>[...prev,{id:Date.now(),type:'success',msg,duration:5000}]);
      }
    };
    window.addEventListener('offline-sync-complete',handler);
    navigator.serviceWorker?.addEventListener('message',swMsg);
    return()=>{
      window.removeEventListener('offline-sync-complete',handler);
      navigator.serviceWorker?.removeEventListener('message',swMsg);
    };
  },[]);
  const[profileOpen,setProfileOpen]=useState(false);
  const[recoverOpen,setRecoverOpen]=useState(false);
  const[recover,setRecover]=useState([]);
  const[recovering,setRecovering]=useState(false);
  // ===== DARK / LIGHT MODE =====
  const[theme,setTheme]=useState(()=>{try{return localStorage.getItem('dl-theme')||'light'}catch{return'light'}});
  useEffect(()=>{
    try{document.documentElement.setAttribute('data-theme',theme);localStorage.setItem('dl-theme',theme);}catch{}
  },[theme]);
  const toggleTheme=()=>setTheme(t=>t==='dark'?'light':'dark');
  const[page,setPage]=useState(()=>{
    // Support PWA shortcuts via ?page=sales etc.
    const url=new URL(window.location.href);
    const initPage=url.searchParams.get('page');
    return initPage||'dashboard';
  });
  const[sidebar,setSidebar]=useState(false);
  const[openGroups,setOpenGroups]=useState({});
  const[receipt,setReceipt]=useState(null);
  
  // ALWAYS show landing page when not logged in (unless ?login=1 or ?signup=1 in URL)
  const[showLanding,setShowLanding]=useState(()=>{
    const url=new URL(window.location.href);
    if(url.searchParams.get('login')==='1')return false;
    if(url.searchParams.get('signup')==='1')return false;
    if(url.searchParams.get('demo')==='1')return false;
    if(url.pathname==='/login')return false;
    return true; // Show landing every time someone wants to enter the system
  });

  // Reset page to dashboard when user/role changes
  useEffect(()=>{if(user?.role)setPage('dashboard')},[user?.role]);
  // Widget buttons navigation (Renew, Support, n.k.)
  useEffect(()=>{
    const handler=(e)=>{if(e.detail)setPage(e.detail)};
    window.addEventListener('navigate-page',handler);
    return()=>window.removeEventListener('navigate-page',handler);
  },[]);

  // If user is logged in, skip landing
  if(user&&showLanding)setShowLanding(false);

  // Risiti ya hadhara — kabla ya kila kitu kingine, hata kabla ya
  // kurudisha session. Mteja aliyepokea SMS hahitaji akaunti.
  if(RISITI_NO)return <RisitiPage no={RISITI_NO}/>;

  // Wakati wa kurudisha session (refresh) — onyesha splash ya logo ya DukaLangu
  if(restoring&&!user){
    return <div style={{minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#F6F8F7,#F0FDF4)',gap:10}}>
      <AnimatedLogo size={120} withWordmark={true} loading={true}/>
    </div>;
  }

  // Google user mpya — kamilisha usajili wa biashara
  if(needsOnboarding&&!user){
    return <GoogleOnboarding info={needsOnboarding} onComplete={completeGoogleSignup} onCancel={cancelOnboarding}/>;
  }

  if(showLanding&&!user){
    return <LandingPage
      onLogin={()=>setShowLanding(false)}
      onSignup={()=>{setShowLanding(false);window.history.pushState({},'','/?signup=1')}}
      onDemo={()=>{setShowLanding(false);window.history.pushState({},'','/?demo=1')}}
    />;
  }

  if(!user) return <AuthPage onLogin={login} onSignup={signup} onForgotPassword={forgotPassword}/>;
  // ===== USAJILI: DUKA NA UWAKALA NI VIWILI TOFAUTI =====
  // Duka 15,000; uwakala peke yake 18,300; vyote 28,000.
  // Uwakala ukiwa haujawashwa, shellMode inarudisha jibu LILE LILE
  // la zamani — 'duka' au 'locked'. Hakuna tabia iliyobadilika.
  const wkAccess=wakalaAccess({enabled:biz?.wakala_enabled,paidUntil:biz?.wakala_paid_until});
  const shopExpired=user.role!=='admin'&&user.role!=='marketing'&&user.role!=='supervisor'&&user.role!=='agent'&&user.role!=='accountant'&&!!biz&&isExpired();
  const bizAina=ainaYa(biz);
  const shell=shellMode({role:user.role,kazi:user.kazi,shopExpired,wakala:wkAccess,aina:bizAina});
  // Mfanyakazi aliyepewa duka pekee haoni uwakala; aliyepewa uwakala
  // pekee haoni bidhaa wala mauzo. Mmiliki anaona kila alicholipia.
  const wkAllowed=(wkAccess.visible||bizAina===AINA.uwakala)&&(user.role!=='employee'||doesWakala(user)||bizAina===AINA.uwakala);
  if(shell==='locked')return <LockedPage/>;

  const role=user.role;
  const roleLabel={'admin':'Admin','marketing':'Marketing','supervisor':'Supervisor','agent':'Supervisor','office':'Ofisi','accountant':'Akaunti'}[role]||role;
  const roleColor={'admin':'#F2B705','marketing':'#8B5CF6','supervisor':'#10B981','agent':'#10B981','office':'#3B82F6','accountant':'#EC4899'}[role]||'#9AA5A0';
  // Add branches menu ONLY if canUseBranches
  let menu=[...MENUS[role]||MENUS.employee];
  if(role==='office'&&canUseBranches){
    const branchItem={id:'branches',icon:IC.store,label:'Matawi'};
    if(!menu.find(m=>m.id==='branches')){menu.splice(1,0,branchItem)}
  }
  // Uwakala: menyu inaongezwa tu kama huduma imewashwa kwa duka hili.
  // Usajili wa duka ukiisha lakini uwakala umelipwa, anaona uwakala PEKEE.
  if(wkAllowed&&(role==='office'||role==='employee')){
    const wkMenu=role==='office'?WAKALA_MENU_OFFICE:WAKALA_MENU_EMP;
    menu=shell==='wakala'?[...wkMenu]:[...menu,...wkMenu];
  }

  const unread=notifications.filter(n=>!n.is_read).length;
  const trial=biz&&!biz.token_active?daysLeft():null;
  const myBranches=getBranches();

  const renderPage=()=>{
    if(role==='admin'){
      switch(page){
        case'stores':return <StoresPage/>;case'payments':return <PaymentsPage/>;
        case'payout_approvals':return <PayoutApprovals/>;
        case'promo':return <PromoPage/>;
        case'agent_visits':return <SupervisorVisitsAdminPage/>;
        case'agent_targets':return <SupervisorTargetsPage/>;
        case'broadcast':return <BroadcastPage/>;
        case'security':return <SecurityPage/>;
        case'backup':return <BackupPage/>;
        case'settings':return <SettingsPage/>;
        case'tickets':return <TiketiPage/>;case'partners':return <PartnersPage/>;
        case'info_requests':return <InfoRequestsPage/>;
        case'referrals':return <ReferralManagementPage/>;
        case'activity':return <ActivityFeedPage/>;case'usage':return <SystemUsagePage/>;
        case'templates':return <EmailTemplatesPage/>;case'messaging':return <MessagingPage/>;
        case'reports':return <AdminReportsPage/>;
        case'faq':return <FaqManagePage/>;
        case'sms_center':return <SMSCenterPage/>;
        case'comms_center':return <CommsCenterPage/>;
        case'cleanup':return <AccountCleanupPage/>;
        case'revenue':return <RevenuePage/>;
        case'wafanyakazi':return <WafanyakaziPage/>;
        case'wasifu':return <WasifuPage/>;
        case'madeni':return <MadeniYanguPage/>;
        default:return <AdminDashboard onNav={setPage}/>;
      }
    }
    if(role==='marketing'){
      switch(page){
        case'tickets':return <TiketiPage/>;
        case'pipeline':return <PipelinePage/>;case'supervisors':return <MktAgentsPage/>;
        case'payout_approvals':return <PayoutApprovals/>;
        case'campaigns':return <CampaignPage/>;case'followups':return <FollowupPage/>;
        case'messaging':return <MessagingPage/>;case'testimonials':return <TestimonialsPage/>;
        case'emailcamp':return <EmailCampaignPage/>;case'demo':return <DemoPage/>;
        case'reports':return <MktReportsPage/>;case'broadcast':return <MktBroadcastPage/>;
        case'notifications':return <NotifsPage/>;
        case'wasifu':return <WasifuPage/>;
        case'madeni':return <MadeniYanguPage/>;
        default:return <MarketingDash onNav={setPage}/>;
      }
    }
    if(role==='accountant'){
      switch(page){
        case'payments':return <AccPaymentsPage/>;
        case'payout':return <AccPayoutPage/>;
        case'tokens':return <TokensPage/>;
        case'budget':return <AccBudgetPage/>;
        case'expenses':return <FedhaPage/>;
        case'payroll':return <MishaharaPage/>;
        case'debts':return <AccDebtsPage/>;
        case'revenue':return <RevenuePage/>;
        case'customers':return <AccCustomersPage/>;
        case'reports':return <AccReportsPage/>;
        case'audit':return <AccAuditPage/>;
        case'notifications':return <NotifsPage/>;
        case'wasifu':return <WasifuPage/>;
        case'madeni':return <MadeniYanguPage/>;
        default:return <AccountantDashboard onNav={setPage}/>;
      }
    }
    // SUPERVISOR — anasimamia wateja wote. Hana kurasa za promo code
    // (kusajili, wateja wake, madaraja) kwa sababu hana code.
    if(role==='supervisor'){
      switch(page){
        case'tickets':return <TiketiPage/>;
        case'pipeline':return <WatejaWotePage/>;
        case'visits':return <SupervisorVisitsPage/>;
        case'tools':return <AgentToolsPage/>;
        case'notifications':return <NotifsPage/>;
        case'wasifu':return <WasifuPage/>;
        case'madeni':return <MadeniYanguPage/>;
        default:return <AgentDashboard onNav={setPage}/>;
      }
    }
    if(role==='agent'){
      switch(page){
        case'tickets':return <TiketiPage/>;
        case'register':return <AgentRegisterPage/>;
        case'mycustomers':return <AgentCustomersPage/>;
        case'visits':return <SupervisorVisitsPage/>;
        case'tools':return <AgentToolsPage/>;
        case'tiers':return <AgentTiersPage/>;
        case'notifications':return <NotifsPage/>;
        case'wasifu':return <WasifuPage/>;
        case'madeni':return <MadeniYanguPage/>;
        default:return <AgentDashboard onNav={setPage}/>;
      }
    }
    // ===== UWAKALA =====
    // Usajili wa duka ukiisha lakini uwakala umelipwa, kurasa za duka
    // zinafungwa na uwakala pekee unafanya kazi.
    if(wkAllowed){
      switch(page){
        case'wakala':return role==='office'?<WakalaDash onNav={setPage}/>:<WakalaRecordPage/>;
        case'wakala_rekodi':return <WakalaRecordPage/>;
        case'wakala_funga':return <WakalaClosePage/>;
        case'wakala_gharama':return <WakalaGharamaPage/>;
        case'wakala_ripoti':return role==='office'?<WakalaReportPage/>:null;
        case'wakala_laini':return role==='office'?<WakalaLinesPage/>:null;
        default:break;
      }
    }
    if(shell==='wakala'){
      // Duka limefungwa — hakuna ukurasa wa duka unaofunguka
      if(page==='notifications')return <NotifsPage/>;
      return role==='office'?<WakalaDash onNav={setPage}/>:<WakalaRecordPage/>;
    }

    switch(page){
      case'branches':return canUseBranches&&role==='office'?<BranchesPage/>:null;
      case'products':return role==='office'?<ProductsPage/>:null;
      case'sales':return <SalesPage onDone={setReceipt}/>;
      case'orders':return <OrdersPage/>;
      case'purchases':return role==='office'?<PurchasesPage/>:null;   // bei za kununua
      case'returns':return role==='office'?<ReturnsPage/>:null;
      case'reports':return role==='office'?<ReportsPage onReceipt={setReceipt}/>:null;
      case'emp_reports':return role==='employee'?<EmployeeReportsPage/>:null;
      case'goals':return role==='office'?<GoalsPage/>:null;
      case'expenses':return <ExpensesPage/>;
      case'employees':return role==='office'?<EmployeesPage/>:null;
      case'customers':return <CustomersPage/>;
      case'sms':return role==='office'?<SmsBundlePage/>:null;   // kununua bando ni la mwenye duka
      case'analytics':return role==='office'?<ProductAnalyticsPage/>:null;
      case'product_profit':return role==='office'?<ProductProfitPage/>:null;
      case'notifications':return <NotifsPage/>;
      default:return role==='employee'
        ?<EmployeeDash onReceipt={setReceipt} onNav={setPage}/>
        :<OfficeDash onReceipt={setReceipt} onNav={setPage}/>;
    }
  };

  return <div style={{display:'flex',minHeight:'100vh',background:'#F6F8F7',fontFamily:"'Inter',system-ui,sans-serif"}}>
    <NotifPopup items={popups} onDismiss={id=>setPopups(p=>p.filter(n=>n.id!==id))} onClear={()=>setPopups([])}/>
    {receipt&&<ThermalReceipt sale={receipt} onClose={()=>setReceipt(null)}/>}
    <PWAInstallPrompt/>
    <OnlineStatusBar/>
    {sidebar&&<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.4)',zIndex:5000}} onClick={()=>setSidebar(false)}/>}

    {/* Sidebar */}
    <div className={`sidebar ${sidebar?'open':''}`} style={{width:240,background:'linear-gradient(180deg,#0A6E47 0%,#0A6E47 100%)',color:'#fff',display:'flex',flexDirection:'column',position:'fixed',left:0,top:0,bottom:0,zIndex:5001,transition:'transform .3s'}}>
      <div style={{padding:'16px 14px',borderBottom:'1px solid rgba(255,255,255,.15)'}}>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          {/* Kofia inaonekana tu <body> ikiwa .sikukuu — swichi ileile
              ya taa, kwenye Mipangilio. CSS yake iko index.html. */}
          <span className="kofia-mzazi" style={{width:36,height:36,flexShrink:0}}>
            <span className="kofia"></span>
            <img src="/logo-white.png" alt="Logo" style={{width:36,height:36,objectFit:'contain'}}/>
          </span>
          <div><div style={{fontSize:15,fontWeight:800}}>Duka Langu</div><div style={{fontSize:9,opacity:.7}}>Together for the better</div></div>
        </div>
        <div style={{marginTop:6}}><OnlineStatus isOnline={online}/></div>
      </div>

      {/* Branch selector in sidebar */}
      {role==='office'&&canUseBranches&&myBranches.length>0&&<div style={{padding:'10px',borderBottom:'1px solid rgba(255,255,255,.1)',background:'rgba(0,0,0,.1)'}}>
        <div style={{fontSize:9,color:'rgba(255,255,255,.5)',fontWeight:700,marginBottom:4,letterSpacing:0.5}}>🏪 TAWI LINALOTUMIKA</div>
        <select value={activeBranch||''} onChange={e=>setActiveBranch(e.target.value||null)} style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'none',background:activeBranch?'rgba(34,197,94,.25)':'rgba(255,255,255,.15)',color:'#fff',fontSize:12,fontWeight:600,outline:'none',cursor:'pointer'}}>
          <option value="" style={{color:'#17231D'}}>📊 Matawi Yote (Pamoja)</option>
          {myBranches.map(b=><option key={b.id} value={b.id} style={{color:'#17231D'}}>🏪 {b.name}</option>)}
        </select>
        {activeBranch&&<div style={{fontSize:9,color:'rgba(255,255,255,.6)',marginTop:4}}>Unaona data ya tawi hili pekee</div>}
      </div>}
      {/* Employee: show locked branch name */}
      {role==='employee'&&isEmployeeLocked&&<div style={{padding:'6px 10px',borderBottom:'1px solid rgba(255,255,255,.1)'}}>
        <div style={{background:'rgba(255,255,255,.15)',borderRadius:6,padding:'5px 8px',fontSize:11,color:'#BBF7D0',textAlign:'center'}}>
          🏪 {myBranches.find(b=>b.id===user.branch_id)?.name||'Tawi Lako'}
        </div>
      </div>}

      <div style={{padding:6,flex:1,overflowY:'auto'}}>
        {menu.map((m,idx)=>{
          // GROUP item with sub-items
          if(m.group){
            const isOpen=openGroups[m.group];
            // Auto-open if current page is in this group
            const containsCurrent=m.items?.some(it=>it.id===page);
            const groupOpen=isOpen||containsCurrent;
            // Count badges in this group
            const grpUnread=m.items?.some(it=>(it.id==='notifications'&&unread>0)||(it.id==='payments'&&pendingPayments?.length>0)||(it.id==='messaging'&&unreadMsgs>0));
            
            return <div key={m.group} style={{marginBottom:4}}>
              <button onClick={()=>setOpenGroups(p=>({...p,[m.group]:!groupOpen}))} style={{display:'flex',alignItems:'center',gap:10,width:'100%',padding:'10px 12px',background:groupOpen?'rgba(255,255,255,.1)':'transparent',border:'none',borderRadius:10,color:'#fff',fontSize:13,fontWeight:700,letterSpacing:0.3,cursor:'pointer',transition:'all 0.2s'}}>
                <span style={{flex:1,textAlign:'left'}}>{m.label}</span>
                {grpUnread&&!groupOpen&&<span style={{width:6,height:6,borderRadius:'50%',background:'#C2412D'}}/>}
                <span style={{fontSize:11,opacity:0.7,transition:'transform 0.25s',transform:groupOpen?'rotate(90deg)':'rotate(0deg)',display:'inline-block'}}>▶</span>
              </button>
              {groupOpen&&<div style={{marginLeft:8,paddingLeft:10,borderLeft:'1.5px solid rgba(255,255,255,.15)',marginTop:2,marginBottom:6}}>
                {m.items.map(item=><button key={item.id} onClick={()=>{setPage(item.id);setSidebar(false)}} style={{display:'flex',alignItems:'center',gap:10,width:'100%',padding:'8px 12px',background:page===item.id?'rgba(255,255,255,.22)':'transparent',border:'none',borderRadius:8,color:'#fff',fontSize:12.5,fontWeight:page===item.id?700:500,marginBottom:2,cursor:'pointer',transition:'background 0.15s',textAlign:'left'}}>
                  {item.icon}<span style={{flex:1,textAlign:'left'}}>{item.label}</span>
                  {item.id==='notifications'&&unread>0&&<span style={{background:'#C2412D',fontSize:10,padding:'1px 6px',borderRadius:8,fontWeight:700}}>{unread}</span>}
                  {item.id==='payments'&&pendingPayments?.length>0&&<span style={{background:'#C2412D',fontSize:10,padding:'1px 6px',borderRadius:8,fontWeight:700,animation:'pulse 2s infinite'}}>{pendingPayments.length}</span>}
                  {item.id==='messaging'&&unreadMsgs>0&&<span style={{background:'#3B82F6',fontSize:10,padding:'1px 6px',borderRadius:8,fontWeight:700}}>{unreadMsgs}</span>}
                </button>)}
              </div>}
            </div>;
          }
          
          // SINGLE item (no group)
          return <button key={m.id} onClick={()=>{setPage(m.id);setSidebar(false)}} style={{display:'flex',alignItems:'center',gap:10,width:'100%',padding:'9px 12px',background:page===m.id?'rgba(255,255,255,.2)':'transparent',border:'none',borderRadius:10,color:'#fff',fontSize:13,fontWeight:page===m.id?700:500,marginBottom:2,cursor:'pointer',textAlign:'left'}}>
            {m.icon}<span style={{flex:1,textAlign:'left'}}>{m.label}</span>
            {m.id==='notifications'&&unread>0&&<span style={{background:'#C2412D',fontSize:10,padding:'1px 6px',borderRadius:8,fontWeight:700}}>{unread}</span>}
            {m.id==='payments'&&pendingPayments?.length>0&&<span style={{background:'#C2412D',fontSize:10,padding:'1px 6px',borderRadius:8,fontWeight:700,animation:'pulse 2s infinite'}}>{pendingPayments.length}</span>}
            {m.id==='messaging'&&unreadMsgs>0&&<span style={{background:'#3B82F6',fontSize:10,padding:'1px 6px',borderRadius:8,fontWeight:700}}>{unreadMsgs}</span>}
          </button>;
        })}
      </div>

      <div style={{padding:'10px 10px 14px',borderTop:'1px solid rgba(255,255,255,.15)'}}>
        {/* Akaunti ya uwakala pekee haikuwahi kuwa na duka — isiambiwe
            kuwa usajili wa duka umeisha. */}
        {shell==='wakala'
          ?(bizAina===AINA.uwakala
            ?(wkAccess.canRecord
              ?(wkAccess.warn&&<div style={{background:'rgba(242,183,5,.25)',borderRadius:8,padding:'6px 10px',fontSize:10.5,marginBottom:8,textAlign:'center'}}>📲 Zimebaki siku {wkAccess.daysLeft}</div>)
              :<div style={{background:'rgba(242,183,5,.25)',borderRadius:8,padding:'7px 10px',fontSize:10.5,marginBottom:8,textAlign:'center',lineHeight:1.5}}>
                 💳 Lipia <b>{fmtBei(beiYaUwakala(bizAina))}</b><br/>ili kufungua huduma.
               </div>)
            :<div style={{background:'rgba(242,183,5,.25)',borderRadius:8,padding:'7px 10px',fontSize:10.5,marginBottom:8,textAlign:'center',lineHeight:1.5}}>
               🔒 Usajili wa <b>duka</b> umeisha.<br/>Uwakala pekee unafanya kazi.
             </div>)
          :trial!==null&&trial<=10&&<div style={{background:'rgba(255,255,255,.15)',borderRadius:8,padding:'5px 10px',fontSize:11,marginBottom:8,textAlign:'center'}}>⏳ Siku {trial} zimebaki</div>}
        {shell!=='wakala'&&wkAllowed&&wkAccess.warn&&<div style={{background:'rgba(242,183,5,.25)',borderRadius:8,padding:'5px 10px',fontSize:10.5,marginBottom:8,textAlign:'center'}}>📲 Uwakala: siku {wkAccess.daysLeft}</div>}
        {/* Profile Card */}
        <button onClick={()=>setProfileOpen(true)} style={{width:'100%',background:'rgba(255,255,255,.08)',border:'1px solid rgba(255,255,255,.15)',borderRadius:12,padding:'10px 10px',cursor:'pointer',display:'flex',alignItems:'center',gap:10,marginBottom:8,transition:'background 0.2s'}} onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.15)'} onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.08)'}>
          {user.avatar_url
            ?<img src={user.avatar_url} alt="" style={{width:38,height:38,borderRadius:'50%',objectFit:'cover',border:'2px solid rgba(255,255,255,.3)',flexShrink:0}}/>
            :<div style={{width:38,height:38,borderRadius:'50%',background:'linear-gradient(135deg,#10B981,#0A6E47)',border:'2px solid rgba(255,255,255,.3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,fontWeight:800,color:'#fff',flexShrink:0}}>{(user.name||'U')[0].toUpperCase()}</div>
          }
          <div style={{flex:1,textAlign:'left',overflow:'hidden'}}>
            <div style={{fontSize:12,fontWeight:700,color:'#fff',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{user.name}</div>
            <div style={{display:'flex',alignItems:'center',gap:4,marginTop:2}}>
              <span style={{background:roleColor,color:'#fff',fontSize:9,fontWeight:800,padding:'1px 6px',borderRadius:6,textTransform:'uppercase',letterSpacing:.5}}>{roleLabel}</span>{role==='office'&&<span style={{background:currentPlan?.color||'#3B82F6',color:'#fff',fontSize:9,fontWeight:800,padding:'1px 6px',borderRadius:6,textTransform:'uppercase',letterSpacing:.5}}>{currentPlan?.name||'BASIC'}</span>}
            </div>
          </div>
          <span style={{color:'rgba(255,255,255,.5)',fontSize:12}}>✏️</span>
        </button>
        {/* Currency */}
        <div style={{display:'flex',gap:4,marginBottom:8}}>
          <button onClick={()=>setCurrency(currency==='TZS'?'USD':'TZS')} style={{flex:1,padding:'4px 6px',borderRadius:6,border:'none',background:'rgba(255,255,255,.1)',color:'#fff',fontSize:10,fontWeight:600,cursor:'pointer'}}>{currency==='TZS'?'USD':'TZS'}</button>
        </div>
        <button onClick={()=>{logout();setPage('dashboard');setSidebar(false)}} style={{display:'flex',alignItems:'center',justifyContent:'center',gap:6,width:'100%',padding:'8px 12px',background:'rgba(239,68,68,.2)',border:'1px solid rgba(239,68,68,.3)',borderRadius:8,color:'#FCA5A5',fontSize:12,fontWeight:600,cursor:'pointer'}}>{IC.out} Toka</button>
      </div>
    </div>

    {/* ===== PROFILE SETTINGS MODAL ===== */}
    {profileOpen&&<ProfileModal user={user} supabase={supabase} updateUserProfile={updateUserProfile} onClose={()=>setProfileOpen(false)}/>}
    {/* Main */}
    <div className="main-content" style={{flex:1,minWidth:0,maxWidth:'100%',marginLeft:240,minHeight:'100vh'}}>
      {/* Mstari wa kichwa unajikunja badala ya kupanua ukurasa.
          Bila flexWrap na minWidth:0, vitufe vya kulia (pending,
          hayajaingia, stock, giza, kengele, jina) vinafikia pikseli
          265 — na kwenye simu ya 360 vinasukuma ukurasa mzima hadi
          415. Hapo dashibodi nzima inateleza kushoto-kulia. */}
      <div className="upau" style={{background:'#fff',padding:'10px 14px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap',minWidth:0,boxShadow:'0 1px 3px rgba(0,0,0,.05)',position:'sticky',top:0,zIndex:4000}}>
        <div style={{display:'flex',alignItems:'center',gap:10,minWidth:0,flex:'1 1 auto'}}>
          <button className="mobile-btn" onClick={()=>setSidebar(true)} style={{background:'none',border:'none',color:'#17231D',padding:4,flex:'0 0 auto'}}>{IC.menu}</button>
          <h2 style={{margin:0,fontSize:16,fontWeight:700,color:'#17231D',minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{menu.find(m=>m.id===page)?.label||'Dashboard'}</h2>
          {activeBranch&&role==='office'&&<Badge color="#0A6E47">{myBranches.find(b=>b.id===activeBranch)?.name}</Badge>}
        </div>
        <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',justifyContent:'flex-end',minWidth:0}}>
          {!online&&<Badge color="#F2B705">📡 Offline</Badge>}
          {pendingSyncCount>0&&typeof triggerSync==='function'&&<button onClick={()=>triggerSync?.()} title="Bonyeza kusync mauzo" style={{background:'#FEF3C7',border:'1.5px solid #F2B705',color:'#92400E',padding:'3px 8px',borderRadius:8,fontSize:11,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}>
            ⏳ {pendingSyncCount} pending
          </button>}
          {(failedSyncCount>0||pendingSyncCount>0)&&<button onClick={async()=>{
            try{setRecover(await getStuckSales?.()||[])}catch(e){setRecover([])}
            setRecoverOpen(true);
          }} title="Mauzo yaliyokwama — bonyeza kuyaona na kuyarudisha"
            style={{background:'#FBECE9',border:'1.5px solid #C2412D',color:'#C2412D',padding:'3px 8px',borderRadius:8,fontSize:11,fontWeight:800,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}>
            ⚠️ {failedSyncCount+pendingSyncCount} hayajaingia
          </button>}
          {recoverOpen&&<div onClick={()=>setRecoverOpen(false)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:9999,display:'grid',placeItems:'center',padding:16}}>
            <div onClick={e=>e.stopPropagation()} className="card" style={{maxWidth:560,width:'100%',maxHeight:'85vh',overflowY:'auto',cursor:'default'}}>
              <h3 style={{fontSize:17,fontWeight:900,color:'#C2412D',margin:'0 0 6px'}}>⚠️ Mauzo Yaliyokwama</h3>
              <p style={{fontSize:12,color:'#5C6A62',margin:'0 0 14px',lineHeight:1.55}}>
                Mauzo haya <b>yapo kwenye kifaa hiki</b> lakini hayajafika kwenye mfumo, kwa hiyo hayaonekani kwenye ripoti.
                Data yake ni kamili. Bonyeza <b>Rudisha</b> ili yaingie.
              </p>
              {recover.length===0
                ? <p style={{fontSize:13,color:'#5C6A62'}}>Hakuna mauzo yaliyokwama kwenye kifaa hiki.</p>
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
                      <div style={{fontSize:10.5,fontWeight:800,color:'#92400E',letterSpacing:.5,marginBottom:7}}>KWA SIKU</div>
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
                            {(r.items||[]).length} bidhaa · {r.customer_name||'Mteja wa kawaida'}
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
          </div>}

          {stockIssueCount>0&&<button onClick={()=>{
            alert(`⚠️ Stock haijahifadhiwa kwenye database mara ${stockIssueCount}.\n\nMauzo yamerekodiwa lakini idadi ya bidhaa haikupungua. Mwambie msimamizi — database inahitaji kurekebishwa (rls-hatua-1-maandalizi.sql).`);
            clearStockIssues?.();
          }} title="Stock haikuhifadhiwa"
            style={{background:'#FFF8E6',border:'1.5px solid #F2B705',color:'#92400E',padding:'3px 8px',borderRadius:8,fontSize:11,fontWeight:800,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}>
            📦 stock {stockIssueCount}
          </button>}
          <button className="theme-toggle" onClick={toggleTheme} title={theme==='dark'?'Washa mwanga':'Washa giza'} style={{background:'none',border:'none',fontSize:18,padding:4,cursor:'pointer',lineHeight:1}}>
            {theme==='dark'?'☀️':'🌙'}
          </button>
          {role!=='admin'&&<button onClick={()=>setPage('notifications')} style={{position:'relative',background:'none',border:'none',color:'#5C6A62',padding:4}}>
            {IC.bell}{unread>0&&<span style={{position:'absolute',top:-4,right:-4,background:'#C2412D',color:'#fff',fontSize:10,fontWeight:700,borderRadius:10,minWidth:18,height:18,display:'flex',alignItems:'center',justifyContent:'center',padding:'0 4px'}}>{unread}</span>}
          </button>}
          <div style={{width:32,height:32,borderRadius:'50%',background:'#0A6E47',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:700}}>{user.name?.[0]?.toUpperCase()}</div>
        </div>
      </div>
      <div key={page} className="ukurasa page-enter" style={{maxWidth:1200,margin:'0 auto'}}>{renderPage()}</div>
      {/* Ask Me FAQ - office users kwenye dashboard pekee */}
      {role==='office'&&(page==='dashboard'||!page)&&<AskMe/>}
    </div>
  </div>;
}

// ============================================================
// PROFILE MODAL — Kisasa kabisa
// ============================================================
function ProfileModal({user, updateUserProfile, onClose}){
  const [form, setForm] = React.useState({name: user?.name||'', phone: user?.phone||''});
  const nameLookup = useNameLookup(form.phone);
  // Jaza jina likipatikana na sehemu ya jina ikiwa tupu
  React.useEffect(()=>{
    if(nameLookup.state==='found'&&!String(form.name||'').trim())
      setForm(p=>({...p,name:nameLookup.name}));
  },[nameLookup.state,nameLookup.name]);
  const [preview, setPreview] = React.useState(user?.avatar_url||null);
  const [avatarFile, setAvatarFile] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const fileRef = React.useRef();

  const roleLabel = {'admin':'Admin','marketing':'Marketing','supervisor':'Supervisor','agent':'Supervisor','office':'Ofisi','accountant':'Akaunti'}[user?.role]||user?.role;
  const initials = (user?.name||'U').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if(!f) return;
    if(f.size > 3*1024*1024){setMsg('❌ Picha kubwa sana (max 3MB)');return;}
    setAvatarFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async() => {
    if(!form.name.trim()){setMsg('❌ Jina linahitajika');return;}
    setSaving(true); setMsg('');
    const result = await updateUserProfile({name:form.name.trim(), phone:form.phone.trim(), avatarFile});
    setSaving(false);
    if(result.success){setMsg('✅ Imehifadhiwa!');setTimeout(()=>onClose(),1200);}
    else setMsg('❌ '+(result.error||'Tatizo. Jaribu tena'));
  };

  return (
    <div onClick={onClose} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:'#fff',borderRadius:20,width:'100%',maxWidth:420,overflow:'hidden',boxShadow:'0 25px 60px rgba(0,0,0,.25)'}}>
        {/* Header */}
        <div style={{background:'linear-gradient(135deg,#0A6E47,#0A6E47)',padding:'24px 20px 60px',textAlign:'center',position:'relative'}}>
          <button onClick={onClose} style={{position:'absolute',top:14,right:14,background:'rgba(255,255,255,.15)',border:'none',color:'#fff',width:30,height:30,borderRadius:'50%',cursor:'pointer',fontSize:16,display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
          <h3 style={{color:'#fff',margin:'0 0 4px',fontSize:18,fontWeight:800}}>Wasifu Wangu</h3>
          <p style={{color:'rgba(255,255,255,.7)',margin:0,fontSize:12}}>Bonyeza picha kubadilisha</p>
        </div>
        {/* Avatar — overlaps header */}
        <div style={{display:'flex',justifyContent:'center',marginTop:-46,marginBottom:12,position:'relative',zIndex:1}}>
          <div style={{position:'relative',cursor:'pointer'}} onClick={()=>fileRef.current?.click()}>
            {preview
              ?<img src={preview} alt="" style={{width:90,height:90,borderRadius:'50%',objectFit:'cover',border:'4px solid #fff',boxShadow:'0 4px 20px rgba(0,0,0,.2)'}}/>
              :<div style={{width:90,height:90,borderRadius:'50%',background:'linear-gradient(135deg,#10B981,#0A6E47)',border:'4px solid #fff',boxShadow:'0 4px 20px rgba(0,0,0,.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:32,fontWeight:800,color:'#fff'}}>{initials}</div>
            }
            <div style={{position:'absolute',bottom:2,right:2,background:'#0A6E47',borderRadius:'50%',width:26,height:26,display:'flex',alignItems:'center',justifyContent:'center',border:'2px solid #fff',fontSize:12}}>📷</div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{display:'none'}}/>
        </div>
        {/* Badge */}
        <div style={{textAlign:'center',marginBottom:20}}>
          <span style={{background:'#DCFCE7',color:'#15803D',fontSize:11,fontWeight:700,padding:'3px 12px',borderRadius:20,border:'1px solid #BBF7D0'}}>{roleLabel}</span>
          <div style={{fontSize:11,color:'#9AA5A0',marginTop:6}}>{user?.email}</div>
        </div>
        {/* Form */}
        <div style={{padding:'0 20px 20px'}}>
          {msg&&<div style={{background:msg.startsWith('✅')?'#F0FDF4':'#FEF2F2',color:msg.startsWith('✅')?'#15803D':'#B91C1C',padding:'8px 12px',borderRadius:10,fontSize:13,marginBottom:12,textAlign:'center',fontWeight:600}}>{msg}</div>}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>👤 JINA KAMILI</label>
            <input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Jina lako kamili" style={{width:'100%',padding:'11px 14px',border:'1.5px solid #D6E2DB',borderRadius:10,fontSize:14,boxSizing:'border-box',outline:'none'}} onFocus={e=>e.target.style.borderColor='#0A6E47'} onBlur={e=>e.target.style.borderColor='#D6E2DB'}/>
          </div>
          <div style={{marginBottom:20}}>
            <label style={{fontSize:11,fontWeight:700,color:'#475569',display:'block',marginBottom:5}}>📱 NAMBARI YA SIMU</label>
            <input value={form.phone} onChange={e=>setForm(p=>({...p,phone:e.target.value}))} placeholder="0712 345 678" type="tel" style={{width:'100%',padding:'11px 14px',border:'1.5px solid #D6E2DB',borderRadius:10,fontSize:14,boxSizing:'border-box',outline:'none'}} onFocus={e=>e.target.style.borderColor='#0A6E47'} onBlur={e=>e.target.style.borderColor='#D6E2DB'}/>
            <NameHint state={nameLookup.state} name={nameLookup.name}/>
          </div>
          <button onClick={save} disabled={saving} style={{width:'100%',padding:14,background:saving?'#86EFAC':'linear-gradient(135deg,#0A6E47,#0A6E47)',color:'#fff',border:'none',borderRadius:12,fontWeight:800,fontSize:15,cursor:saving?'not-allowed':'pointer',boxShadow:'0 4px 16px rgba(11,122,59,.3)'}}>
            {saving?'⏳ Inahifadhi...':'💾 Hifadhi Mabadiliko'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// UPGRADE PROMPT — Inaonyeshwa wakati Basic user anataka Premium feature
// ============================================================
export function PlanGate({feature, children, fallback}){
  const{canUseFeature, currentPlan, PLANS}=useApp();
  if(canUseFeature(feature)) return children;
  if(fallback) return fallback;
  const plan = minPlanFor(feature) || PLANS.premium;
  return (
    <div style={{background:'linear-gradient(135deg,#F6F8F7,#EFF6FF)',border:'2px dashed #BFDBFE',borderRadius:16,padding:32,textAlign:'center',maxWidth:480,margin:'40px auto'}}>
      <div style={{fontSize:48,marginBottom:12}}>{plan?.icon||'🔒'}</div>
      <h3 style={{fontSize:20,fontWeight:900,color:'#17231D',margin:'0 0 8px'}}>Inahitaji {plan?.name} au zaidi</h3>
      <p style={{fontSize:14,color:'#5C6A62',margin:'0 0 20px',lineHeight:1.6}}>
        Kipengele hiki kinahitaji kifurushi cha <strong>{plan?.name}</strong> (TSH {(plan?.price||0).toLocaleString()}/mwezi).<br/>
        Pia unapata: {plan?.features?.slice(1,4).join(', ')}.
      </p>
      <div style={{background:'#fff',borderRadius:12,padding:'12px 16px',marginBottom:20,border:'1px solid #D6E2DB',textAlign:'left'}}>
        <div style={{fontSize:11,fontWeight:700,color:'#5C6A62',marginBottom:8}}>KIFURUSHI CHAKO SASA: {currentPlan?.name?.toUpperCase()}</div>
        {plan?.features?.map((f,i)=><div key={i} style={{fontSize:12,color:'#374151',padding:'3px 0',display:'flex',alignItems:'center',gap:6}}><span style={{color:'#0A6E47'}}>✓</span>{f}</div>)}
      </div>
      <button onClick={()=>alert('Wasiliana nasi kuboresha:\n📞 +255 628 986 770 (WhatsApp)\n📧 dukalangusalesmanagement@gmail.com')}
        style={{background:`linear-gradient(135deg,${plan?.color||'#8B5CF6'},${plan?.color||'#8B5CF6'}cc)`,color:'#fff',border:'none',borderRadius:12,padding:'12px 28px',fontWeight:800,fontSize:14,cursor:'pointer',boxShadow:`0 4px 20px ${plan?.color||'#8B5CF6'}44`}}>
        ⬆️ Boresha hadi {plan?.name} — TSH {(plan?.price||0).toLocaleString()}/mwezi
      </button>
    </div>
  );
}

// ===== GOOGLE ONBOARDING — kamilisha biashara baada ya Google login =====
function GoogleOnboarding({info,onComplete,onCancel}){
  const[business,setBusiness]=React.useState('');
  const[phone,setPhone]=React.useState('');
  const[type,setType]=React.useState('retail');
  const[busy,setBusy]=React.useState(false);
  const[err,setErr]=React.useState('');
  const TYPES=[
    {v:'retail',l:'🏪 Rejareja'},{v:'wholesale',l:'📦 Jumla'},{v:'pharmacy',l:'💊 Famasi'},
    {v:'hardware',l:'🔩 Vifaa'},{v:'electronics',l:'💻 Elektroniki'},{v:'fashion',l:'👗 Nguo'},
    {v:'restaurant',l:'🍽️ Mgahawa'},{v:'agrovet',l:'🌱 Kilimo'},{v:'other',l:'📋 Nyingine'},
  ];
  const submit=async()=>{
    if(!business.trim()){setErr('Weka jina la biashara!');return;}
    setBusy(true);setErr('');
    const res=await onComplete(business.trim(),phone.trim(),type);
    if(res&&res.error){setErr(res.error);setBusy(false);}
  };
  return <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(135deg,#064E2B,#0A6E47)',padding:16}}>
    <div style={{background:'#fff',borderRadius:20,padding:28,maxWidth:440,width:'100%',boxShadow:'0 20px 60px rgba(0,0,0,.3)'}}>
      <div style={{textAlign:'center',marginBottom:20}}>
        <div style={{fontSize:32,marginBottom:6}}>🎉</div>
        <h2 style={{fontSize:20,fontWeight:900,color:'#0A6E47',margin:'0 0 4px'}}>Karibu DukaLangu!</h2>
        <p style={{fontSize:13,color:'#5C6A62',margin:0}}>Umeingia kama <b>{info?.email}</b>. Kamilisha taarifa za biashara yako.</p>
      </div>
      {err&&<div style={{background:'#FEF2F2',color:'#B91C1C',padding:'10px 14px',borderRadius:10,fontSize:13,marginBottom:14,borderLeft:'4px solid #C2412D'}}>⚠️ {err}</div>}
      <label style={{fontSize:12.5,fontWeight:700,color:'#475569',display:'block',marginBottom:6}}>Jina la Biashara *</label>
      <input value={business} onChange={e=>setBusiness(e.target.value)} placeholder="Mf: Duka la Rehema" style={{width:'100%',padding:'12px 14px',borderRadius:12,border:'1.5px solid #D6E2DB',fontSize:14,boxSizing:'border-box',outline:'none',marginBottom:14}}/>
      <label style={{fontSize:12.5,fontWeight:700,color:'#475569',display:'block',marginBottom:6}}>Simu / WhatsApp</label>
      <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX" style={{width:'100%',padding:'12px 14px',borderRadius:12,border:'1.5px solid #D6E2DB',fontSize:14,boxSizing:'border-box',outline:'none',marginBottom:14}}/>
      <label style={{fontSize:12.5,fontWeight:700,color:'#475569',display:'block',marginBottom:6}}>Aina ya Biashara</label>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,marginBottom:18}}>
        {TYPES.map(t=><button key={t.v} onClick={()=>setType(t.v)} style={{padding:'9px 4px',borderRadius:9,border:type===t.v?'2px solid #0A6E47':'1.5px solid #D6E2DB',background:type===t.v?'#F0FDF4':'#fff',fontSize:11,fontWeight:700,color:type===t.v?'#0A6E47':'#5C6A62',cursor:'pointer'}}>{t.l}</button>)}
      </div>
      <button onClick={submit} disabled={busy} style={{width:'100%',padding:14,borderRadius:12,border:'none',background:busy?'#86EFAC':'linear-gradient(135deg,#0A6E47,#0A6E47)',color:'#fff',fontWeight:800,fontSize:15,cursor:busy?'wait':'pointer'}}>{busy?'⏳ Inaunda...':'✅ Anza Kutumia DukaLangu'}</button>
      <button onClick={onCancel} style={{width:'100%',marginTop:10,padding:10,background:'none',border:'none',color:'#9AA5A0',fontSize:13,fontWeight:600,cursor:'pointer'}}>Ghairi / Toka</button>
    </div>
  </div>;
}
