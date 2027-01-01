import React,{useState,useEffect,useMemo,useCallback} from 'react';
import {useLugha} from '../../context/LughaContext';
import {useApp} from '../../context/AppContext';
import {PageHead,SumCard} from '../../components/Page';
import {Empty,Btn} from '../../components/UI';
import {AccExpensesPage,AccPayoutPage,AccBudgetPage} from './AccountantPages';
import MishaharaPage from './MishaharaPage';
import * as FD from '../../utils/fedha';

const G1='#0A6E47',INK='#17231D',MUT='#5C6A62',LINE='#D6E2DB';
const NYEKUNDU='#C2412D',MANJANO='#B45309';
const fm=v=>`TZS ${Math.round(+v||0).toLocaleString('en-US')}`;

// ============================================================
// FEDHA — kituo kimoja cha shughuli zote za pesa
//
//   Muhtasari  — mapato, matumizi, faida kwa kipindi
//   Matumizi   — kuandika na kulipa
//   Statement  — kila muamala kwa mfuatano, na salio linalokwenda
//
// Mapato yanasomwa KWA KURASA, si kwa kikomo cha safu 2,000.
// Kikomo kingefanya jumla za statement ziwe za uongo bila kosa
// lolote kuonekana — ndilo kosa lililokuwepo kwenye mauzo.
// ============================================================

const UKURASA=1000, KIKOMO=50000;

async function somaMapatoYote(supabase){
  const zote=[];const zilizoonekana=new Set();
  for(let mwanzo=0;mwanzo<KIKOMO;mwanzo+=UKURASA){
    const{data,error}=await supabase.from('payment_transactions')
      .select('id,amount,paid_at,created_at,channel,plan,business_name,status')
      .eq('status','paid')
      .order('created_at',{ascending:false})
      .range(mwanzo,mwanzo+UKURASA-1);
    if(error)throw new Error(error.message);
    const safu=data||[];
    safu.forEach(r=>{if(!zilizoonekana.has(r.id)){zilizoonekana.add(r.id);zote.push(r)}});
    if(safu.length<UKURASA)break;
  }
  return zote;
}

export default function FedhaPage(){
  const{t}=useLugha();
  const{supabase,systemExpenses=[]}=useApp();
  const[kichupo,setKichupo]=useState('muhtasari');
  const[mapato,setMapato]=useState([]);
  const[matumizi,setMatumizi]=useState([]);
  const[inasoma,setInasoma]=useState(true);
  const[kosa,setKosa]=useState('');
  const[kipindi,setKipindi]=useState('mwezi-huu');
  const[kuanzia,setKuanzia]=useState('');
  const[hadi,setHadi]=useState('');

  const VP=useMemo(()=>FD.vipindi(),[]);
  const mipaka=kipindi==='maalum'
    ?{kuanzia:kuanzia||null,hadi:hadi||null}
    :{kuanzia:VP[kipindi]?.kuanzia||null,hadi:VP[kipindi]?.hadi||null};

  const soma=useCallback(async()=>{
    if(!supabase)return;
    setInasoma(true);setKosa('');
    try{
      const[mp,{data:mt,error:me}]=await Promise.all([
        somaMapatoYote(supabase),
        supabase.from('system_expenses').select('*'),
      ]);
      if(me)throw new Error('Matumizi: '+me.message);
      setMapato(mp);
      setMatumizi(mt||systemExpenses||[]);
    }catch(e){setKosa(e.message||t('Imeshindikana kusoma.'))}
    setInasoma(false);
  },[supabase,systemExpenses]);

  useEffect(()=>{soma()},[soma]);

  const mh=useMemo(()=>FD.muhtasariWaFedha(mapato,matumizi,mipaka.kuanzia,mipaka.hadi),
    [mapato,matumizi,mipaka.kuanzia,mipaka.hadi]);
  const safu=useMemo(()=>FD.miamalaYote(mapato,matumizi,mipaka.kuanzia,mipaka.hadi),
    [mapato,matumizi,mipaka.kuanzia,mipaka.hadi]);
  const kwaKat=useMemo(()=>FD.matumiziKwaKategoria(matumizi,mipaka.kuanzia,mipaka.hadi),
    [matumizi,mipaka.kuanzia,mipaka.hadi]);
  const kwaCh=useMemo(()=>FD.mapatoKwaChaneli(mapato,mipaka.kuanzia,mipaka.hadi),
    [mapato,mipaka.kuanzia,mipaka.hadi]);

  const pakua=()=>{
    const csv=FD.statementCsv(safu);
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download=`statement-${mipaka.kuanzia||'mwanzo'}-hadi-${mipaka.hadi||'leo'}.csv`;
    a.click();URL.revokeObjectURL(url);
  };

  const KICHUPO=({id,lab})=>(
    <button onClick={()=>setKichupo(id)} style={{
      padding:'8px 14px',borderRadius:9,fontSize:13.5,fontWeight:700,cursor:'pointer',
      border:`1px solid ${kichupo===id?G1:LINE}`,
      background:kichupo===id?G1:'#fff',color:kichupo===id?'#fff':INK,
    }}>{lab}</button>
  );

  const Mstari=({r,jumla})=>(
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',
      padding:'7px 0',borderTop:`1px solid #F0F4F2`,fontSize:13,gap:10}}>
      <span style={{color:INK,minWidth:0,overflow:'hidden',textOverflow:'ellipsis'}}>{r.jina}</span>
      <span style={{whiteSpace:'nowrap',fontWeight:700,color:r.rangi}}>
        {fm(r.kiasi)}
        {jumla>0&&<span style={{color:MUT,fontWeight:500,fontSize:11.5}}>
          {' '}({Math.round(r.kiasi/jumla*100)}%)</span>}
      </span>
    </div>
  );

  return(
    <div className="page-enter">
      <PageHead icon="💰" title={t('Fedha')}
        sub="Mapato, matumizi, faida na statement — mahali pamoja"/>

      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:14}}>
        <KICHUPO id="muhtasari" lab="Muhtasari"/>
        <KICHUPO id="bajeti" lab="Bajeti"/>
        <KICHUPO id="matumizi" lab={t('Matumizi')}/>
        <KICHUPO id="mishahara" lab="Mishahara"/>
        <KICHUPO id="kutoa" lab="Kutoa Pesa"/>
        <KICHUPO id="statement" lab="Statement"/>
      </div>

      {/* Kurasa hizi zina vichwa na mantiki yao wenyewe —
          zinaingizwa kama zilivyo badala ya kuandikwa upya.
          Kila moja inabaki na majaribio yake. */}
      {kichupo==='bajeti'?<AccBudgetPage/>:
       kichupo==='matumizi'?<AccExpensesPage/>:
       kichupo==='mishahara'?<MishaharaPage/>:
       kichupo==='kutoa'?<AccPayoutPage/>:(
        <>
          {/* Kipindi */}
          <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:14}}>
            {Object.entries(VP).map(([k,v])=>(
              <button key={k} onClick={()=>setKipindi(k)} style={{
                padding:'6px 12px',borderRadius:8,fontSize:12.5,cursor:'pointer',
                border:`1px solid ${kipindi===k?G1:LINE}`,
                background:kipindi===k?'#E6F2EC':'#fff',
                color:kipindi===k?G1:MUT,fontWeight:kipindi===k?700:500,
              }}>{v.jina}</button>
            ))}
            <button onClick={()=>setKipindi('maalum')} style={{
              padding:'6px 12px',borderRadius:8,fontSize:12.5,cursor:'pointer',
              border:`1px solid ${kipindi==='maalum'?G1:LINE}`,
              background:kipindi==='maalum'?'#E6F2EC':'#fff',
              color:kipindi==='maalum'?G1:MUT,fontWeight:kipindi==='maalum'?700:500,
            }}>{t('Chagua tarehe')}</button>
            {kipindi==='maalum'&&<>
              <input type="date" value={kuanzia} onChange={e=>setKuanzia(e.target.value)}
                style={{border:`1px solid ${LINE}`,borderRadius:8,padding:'5px 9px',fontSize:12.5}}/>
              <span style={{color:MUT,fontSize:12.5}}>hadi</span>
              <input type="date" value={hadi} onChange={e=>setHadi(e.target.value)}
                style={{border:`1px solid ${LINE}`,borderRadius:8,padding:'5px 9px',fontSize:12.5}}/>
            </>}
          </div>

          {kosa&&<div style={{background:'#FDECEA',border:`1px solid ${NYEKUNDU}`,color:NYEKUNDU,
            padding:12,borderRadius:10,marginBottom:12,fontSize:13.5}}>{kosa}</div>}

          {inasoma?<Empty icon="⏳" text="Inasoma miamala yote…"/>:<>
            {/* Muhtasari */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(140px,100%),1fr))',
              gap:10,marginBottom:14}}>
              <SumCard label={t('Mapato')} value={fm(mh.jumlaMapato)} color={G1}
                hint={`${mh.idadiMapato} miamala`}/>
              <SumCard label={t('Matumizi')} value={fm(mh.jumlaMatumizi)} color={NYEKUNDU}
                hint={`${mh.idadiMatumizi} rekodi`}/>
              <SumCard label={mh.hasara?'Hasara':t('Faida')} value={fm(mh.faida)}
                color={mh.hasara?NYEKUNDU:G1}
                hint={mh.jumlaMapato>0?`${Math.round(mh.faida/mh.jumlaMapato*100)}% ya mapato`:''}/>
              <SumCard label={t('Yanasubiri Malipo')} value={fm(mh.jumlaInayosubiri)} color={MANJANO}
                hint={`${mh.idadiInayosubiri} rekodi`}/>
            </div>

            {kichupo==='muhtasari'&&<>
              <div className="card" style={{marginBottom:14}}>
                <h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 6px',color:INK}}>
                  💵 Mapato kwa chaneli
                </h3>
                {kwaCh.length?kwaCh.map(c=>
                  <Mstari key={c.chaneli} jumla={mh.jumlaMapato}
                    r={{jina:c.chaneli,kiasi:c.kiasi,rangi:G1}}/>
                ):<Empty icon="💵" text="Hakuna mapato kwenye kipindi hiki"/>}
              </div>

              <div className="card" style={{marginBottom:14}}>
                <h3 style={{fontSize:14.5,fontWeight:800,margin:'0 0 6px',color:INK}}>
                  🧾 Matumizi kwa kategoria
                </h3>
                {kwaKat.length?kwaKat.map(k=>
                  <Mstari key={k.kategoria} jumla={mh.jumlaMatumizi}
                    r={{jina:k.kategoria,kiasi:k.kiasi,rangi:NYEKUNDU}}/>
                ):<Empty icon="🧾" text="Hakuna matumizi kwenye kipindi hiki"/>}
              </div>

              <div className="card" style={{background:mh.hasara?'#FDECEA':'#E6F2EC',
                border:`1px solid ${mh.hasara?NYEKUNDU:LINE}`}}>
                <div style={{fontSize:13.5,color:mh.hasara?NYEKUNDU:INK,lineHeight:1.6}}>
                  {mh.hasara
                    ?<>Kwenye kipindi hiki umetumia <strong>{fm(-mh.faida)}</strong> zaidi
                       ya ulichoingiza. Matumizi yanayoongoza ni <strong>{kwaKat[0]?.kategoria||'—'}</strong>.</>
                    :<>Kwenye kipindi hiki umebakiza <strong>{fm(mh.faida)}</strong> baada
                       ya matumizi yote.{mh.jumlaInayosubiri>0&&<> Kuna <strong>{fm(mh.jumlaInayosubiri)}</strong> bado
                       hayajalipwa — faida halisi itakuwa <strong>{fm(mh.faida-mh.jumlaInayosubiri)}</strong> yakilipwa.</>}</>}
                </div>
              </div>
            </>}

            {/* Statement */}
            {kichupo==='statement'&&(
              <div className="card">
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',
                  gap:10,flexWrap:'wrap',marginBottom:10}}>
                  <h3 style={{fontSize:14.5,fontWeight:800,margin:0,color:INK}}>
                    📄 Miamala yote ({safu.length})
                  </h3>
                  <Btn v="ghost" onClick={pakua} disabled={!safu.length}>⬇ Pakua CSV</Btn>
                </div>

                {!safu.length?<Empty icon="📄" text="Hakuna muamala kwenye kipindi hiki"/>:(
                  <div style={{overflowX:'auto'}}>
                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:12.5}}>
                      <thead>
                        <tr style={{textAlign:'left',color:MUT,borderBottom:`1px solid ${LINE}`}}>
                          <th style={{padding:'7px 6px',whiteSpace:'nowrap'}}>Tarehe</th>
                          <th style={{padding:'7px 6px'}}>Maelezo</th>
                          <th style={{padding:'7px 6px'}}>Kategoria</th>
                          <th style={{padding:'7px 6px',textAlign:'right',whiteSpace:'nowrap'}}>{t('Kiasi')}</th>
                          <th style={{padding:'7px 6px',textAlign:'right',whiteSpace:'nowrap'}}>Salio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {safu.map(r=>(
                          <tr key={r.id} style={{borderBottom:'1px solid #F0F4F2'}}>
                            <td style={{padding:'7px 6px',whiteSpace:'nowrap',color:MUT}}>{r.tarehe}</td>
                            <td style={{padding:'7px 6px',color:INK}}>{r.maelezo}</td>
                            <td style={{padding:'7px 6px',color:MUT}}>{r.kategoria}</td>
                            <td style={{padding:'7px 6px',textAlign:'right',whiteSpace:'nowrap',
                              fontWeight:700,color:r.kiasi<0?NYEKUNDU:G1}}>
                              {r.kiasi<0?'−':'+'}{fm(Math.abs(r.kiasi))}
                            </td>
                            <td style={{padding:'7px 6px',textAlign:'right',whiteSpace:'nowrap',
                              fontWeight:800,color:r.salio<0?NYEKUNDU:INK}}>{fm(r.salio)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>}
        </>
      )}
    </div>
  );
}
