import React,{useState,useEffect} from 'react';
import {useLugha} from '../../context/LughaContext';
import {inatumikaKamaApp,niIOS,ombiLipo,sikiliza,sakinisha} from '../../utils/pwaSakinisha';

// ============================================================
// PakuaAppPage — mahali pa KUDUMU pa kusakinisha app
//
// Banner ya kujitokeza ipo tangu zamani, lakini inatokea sekunde
// 20 baada ya kuingia, na ikifutwa hairudi kwa siku saba. Mteja
// aliyeifuta — au asiyeiona — hakuwa na njia yoyote ya kusakinisha.
//
// Ukurasa huu hauendi popote. Upo kwenye menyu muda wote.
// ============================================================

const G='#0A6E47', BG='#F6F8F7', LN='#D6E2DB', TX='#17231D', SB='#5C6A62';

const FAIDA=[
  ['⚡','Inafunguka haraka','Haipakii upya kila mara — inaanza mara moja kama app nyingine.'],
  ['📴','Inafanya kazi bila intaneti','Unauza hata mtandao ukikatika. Mauzo yanahifadhiwa na kutumwa yenyewe ukipata mtandao.'],
  ['🏠','Inakaa kwenye skrini ya simu','Hauhitaji kukumbuka anwani wala kufungua kivinjari.'],
  ['🔔','Arifa zinakufikia','Madeni, bidhaa zinazoisha, na ujumbe kutoka DukaLangu.'],
];

export default function PakuaAppPage(){
  const{t}=useLugha();
  const[lipo,setLipo]=useState(ombiLipo());
  const[kamaApp,setKamaApp]=useState(inatumikaKamaApp());
  const[hatua,setHatua]=useState(null);      // ujumbe baada ya kubonyeza
  const ios=niIOS();

  useEffect(()=>sikiliza(()=>{
    setLipo(ombiLipo());
    setKamaApp(inatumikaKamaApp());
  }),[]);

  const bonyeza=async()=>{
    const jibu=await sakinisha();
    if(jibu==='imekubaliwa')setHatua({aina:'nzuri',txt:'App imesakinishwa. Itafute kwenye skrini ya simu yako.'});
    else if(jibu==='imekataliwa')setHatua({aina:'kawaida',txt:'Hujasakinisha. Unaweza kurudi hapa wakati wowote.'});
    else setHatua({aina:'kawaida',txt:'Kivinjari hakijatoa ruhusa sasa hivi. Jaribu kutumia Chrome, au fuata hatua za mkono hapa chini.'});
  };

  const Kadi=({children,style})=><div style={{background:'#fff',border:`1px solid ${LN}`,
    borderRadius:16,padding:'18px 18px',marginBottom:14,...style}}>{children}</div>;

  // ---------- Tayari inatumika kama app ----------
  if(kamaApp)return <div style={{maxWidth:560}}>
    <h3 style={{fontSize:19,fontWeight:900,margin:'0 0 14px',color:G}}>📱 Pakua App</h3>
    <Kadi style={{background:'#E6F2EC',border:`1px solid #A7F3D0`,textAlign:'center'}}>
      <div style={{fontSize:40,marginBottom:6}}>✅</div>
      <div style={{fontSize:16,fontWeight:900,color:G,marginBottom:4}}>Tayari unatumia app</div>
      <div style={{fontSize:13,color:SB,lineHeight:1.6}}>
        Umefungua DukaLangu kama app, si kama ukurasa wa kivinjari.
        Hakuna cha kufanya zaidi.
      </div>
    </Kadi>
    <Faida/>
  </div>;

  return <div style={{maxWidth:560}}>
    <h3 style={{fontSize:19,fontWeight:900,margin:'0 0 6px',color:G}}>📱 Pakua App ya DukaLangu</h3>
    <p style={{fontSize:13,color:SB,margin:'0 0 16px',lineHeight:1.6}}>
      Ni mfumo huu huu — hauhitaji kupakua kutoka Play Store, wala
      haichukui nafasi kama app nyingine.
    </p>

    {/* ---------- Kitufe kikuu ---------- */}
    <Kadi style={{background:`linear-gradient(135deg,#0A6E47,#06502F)`,border:'none'}}>
      <div style={{display:'flex',gap:14,alignItems:'center'}}>
        <img src="/logo-white.png" alt="DukaLangu"
          onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src='/logo.png'}}
          style={{height:40,width:'auto',objectFit:'contain',flexShrink:0}}/>
        <div style={{flex:1,minWidth:0,color:'#fff'}}>
          <div style={{fontSize:14.5,fontWeight:900}}>DukaLangu Smart POS</div>
          <div style={{fontSize:11.5,opacity:.8}}>Haipakuliwi kutoka Play Store · Inajiweka yenyewe</div>
        </div>
      </div>

      {!ios&&lipo&&<button onClick={bonyeza} style={{width:'100%',marginTop:14,padding:'13px 14px',
        borderRadius:12,border:'none',background:'#fff',color:G,fontSize:14.5,fontWeight:900,
        cursor:'pointer'}}>Sakinisha sasa</button>}

      {!ios&&!lipo&&<div style={{marginTop:14,background:'rgba(255,255,255,.12)',
        border:'1px solid rgba(255,255,255,.25)',borderRadius:12,padding:'11px 13px',
        fontSize:12.5,color:'#fff',lineHeight:1.6}}>
        Kivinjari chako hakijatoa kitufe cha kusakinisha. Mara nyingi
        inatokea ukiwa umeshaisakinisha, au ukitumia kivinjari
        kisichoiwezesha. Fuata hatua za mkono hapa chini.
      </div>}

      {ios&&<div style={{marginTop:14,background:'rgba(255,255,255,.12)',
        border:'1px solid rgba(255,255,255,.25)',borderRadius:12,padding:'11px 13px',
        fontSize:12.5,color:'#fff',lineHeight:1.6}}>
        Kwenye iPhone na iPad, Apple hairuhusu kitufe cha kusakinisha.
        Hatua tatu hapa chini zinafanya kazi ile ile.
      </div>}
    </Kadi>

    {hatua&&<div style={{background:hatua.aina==='nzuri'?'#E6F2EC':'#FEF3C7',
      border:`1px solid ${hatua.aina==='nzuri'?'#A7F3D0':'#FCD34D'}`,borderRadius:12,
      padding:'11px 13px',fontSize:12.5,color:hatua.aina==='nzuri'?G:'#92400E',
      marginBottom:14,lineHeight:1.6}}>{hatua.txt}</div>}

    {/* ---------- Hatua za mkono ---------- */}
    <Kadi>
      <div style={{fontSize:13.5,fontWeight:900,color:TX,marginBottom:12}}>
        {ios?'Hatua tatu — iPhone na iPad':t('Kwa mkono — Chrome kwenye Android')}
      </div>
      {(ios
        ? [[t('Bonyeza alama ya kushirikisha'),'Iko chini ya skrini kwenye Safari — mshale unaotoka kwenye kisanduku.'],
           ['Telezesha chini, chagua "Add to Home Screen"','Ikiwa huioni, telezesha zaidi kwenye orodha.'],
           ['Bonyeza "Add" kona ya juu kulia','Nembo ya DukaLangu itatokea kwenye skrini yako.']]
        : [[t('Bonyeza menyu ya Chrome'),t('Nukta tatu kona ya juu kulia.')],
           ['Chagua "Install app" au "Add to Home screen"','Majina yanatofautiana kidogo kutegemea toleo la Chrome.'],
           ['Thibitisha','Nembo ya DukaLangu itatokea kwenye skrini yako.']]
      ).map(([kichwa,maelezo],i)=>
        <div key={i} style={{display:'flex',gap:12,alignItems:'flex-start',
          padding:'10px 0',borderTop:i?`1px solid ${LN}`:'none'}}>
          <div style={{width:26,height:26,borderRadius:'50%',background:'#E6F2EC',color:G,
            display:'flex',alignItems:'center',justifyContent:'center',fontWeight:900,
            fontSize:12.5,flexShrink:0}}>{i+1}</div>
          <div style={{minWidth:0}}>
            <div style={{fontSize:13,fontWeight:800,color:TX,marginBottom:2}}>{kichwa}</div>
            <div style={{fontSize:12,color:SB,lineHeight:1.55}}>{maelezo}</div>
          </div>
        </div>)}
    </Kadi>

    <Faida/>
  </div>;
}

function Faida(){
  const{t}=useLugha();
  return <div style={{background:'#fff',border:`1px solid ${LN}`,borderRadius:16,padding:'16px 18px'}}>
    <div style={{fontSize:13.5,fontWeight:900,color:TX,marginBottom:10}}>{t('Kwa nini uisakinishe')}</div>
    {FAIDA.map(([alama,kichwa,maelezo],i)=>
      <div key={i} style={{display:'flex',gap:12,alignItems:'flex-start',
        padding:'9px 0',borderTop:i?`1px solid ${LN}`:'none'}}>
        <div style={{fontSize:17,flexShrink:0,lineHeight:1.3}}>{alama}</div>
        <div style={{minWidth:0}}>
          <div style={{fontSize:12.5,fontWeight:800,color:TX,marginBottom:2}}>{kichwa}</div>
          <div style={{fontSize:11.5,color:SB,lineHeight:1.55}}>{maelezo}</div>
        </div>
      </div>)}
  </div>;
}
