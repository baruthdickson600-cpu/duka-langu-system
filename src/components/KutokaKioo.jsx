import React from 'react';
import {useLugha} from '../context/LughaContext';
import {createPortal} from 'react-dom';
import {IC} from './UI';

// ============================================================
// KutokaKioo — kitufe cha kutoka chenye umbo la kioo, na
// uthibitisho unaovunjika vipande.
//
// MAAMUZI YALIYOFANYWA (29 Desemba 2026):
//
//   1. Mpasuko upo kwenye "Ndiyo, toka" PEKEE, si kwenye kitufe
//      cha kando. Ukiwa kwenye kitufe cha kando, ungeonekana kila
//      mtu anapogusa kwa bahati mbaya, na ungechelewesha kila
//      mguso. Hapa unaonekana mara moja, mahali panapostahili.
//
//   2. Uthibitisho ni kwa KILA MTU, wewe ukiwemo. Kuuliza mara
//      moja ni nafuu kuliko kupoteza mauzo ambayo hayajatumwa.
//
//   3. Kutoka kwa kukaa kimya muda mrefu (INACTIVITY) HAKUULIZI.
//      Hapo hakuna mtu wa kujibu.
//
// SIMU DHAIFU:
//   `backdrop-filter` inayofanya ukungu ni kazi nzito kwa kadi ya
//   michoro. Wateja wengi wana simu za bei nafuu. Kwa hiyo:
//     - kivinjari kisichoiweza -> kitufe cha kawaida, bila ukungu
//     - mtumiaji akizima mwendo -> hakuna mpasuko, anatoka moja
//       kwa moja
//     - simu yenye cores chache -> ukungu hafifu zaidi
// ============================================================

const KIOO_KINAWEZEKANA = (() => {
  if (typeof CSS === 'undefined' || !CSS.supports) return false;
  return CSS.supports('backdrop-filter', 'blur(4px)')
      || CSS.supports('-webkit-backdrop-filter', 'blur(4px)');
})();

const MWENDO_UMEZIMWA = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  catch { return false; }
};

const SIMU_DHAIFU = (() => {
  try { return (navigator.hardwareConcurrency || 4) <= 4; }
  catch { return false; }
})();

const UKUNGU = SIMU_DHAIFU ? 'blur(8px) saturate(140%)' : 'blur(14px) saturate(160%)';

// ---------- Vipande vya kioo ----------
// Pointi 12 ndani ya mstatili, na pembetatu 13 kati yake.
// Zimeandikwa kwa mkono ili mpasuko uwe ule ule kila mara —
// mpasuko wa nasibu ungeonekana tofauti kila mguso.
const P = [[0,0],[29,0],[61,0],[100,0],[100,100],[70,100],[36,100],[0,100],
           [21,50],[50,34],[79,66],[44,82]];
const TRI = [[0,1,8],[1,9,8],[1,2,9],[2,10,9],[2,3,10],[3,4,10],[4,5,10],
             [5,11,10],[5,6,11],[6,8,11],[6,7,8],[8,9,11],[9,10,11]];
const KATI = t => [(P[t[0]][0]+P[t[1]][0]+P[t[2]][0])/3,
                   (P[t[0]][1]+P[t[1]][1]+P[t[2]][1])/3];

// ============================================================
// KITUFE CHA KANDO
// ============================================================
export function KitufeChaKutoka({ onClick }) {
  const{t}=useLugha();
  const [juu, setJuu] = React.useState(false);

  const msingi = {
    display:'flex', alignItems:'center', gap:10, width:'100%',
    padding:'11px 12px', borderRadius:12, cursor:'pointer',
    fontSize:12.5, fontWeight:700, textAlign:'left',
    transition:'background .18s, border-color .18s, color .18s',
  };

  // Kivinjari kisichoweza ukungu: kitufe cha kawaida, bado kizuri.
  const mtindo = KIOO_KINAWEZEKANA ? {
    ...msingi,
    background: juu ? 'rgba(239,68,68,.22)' : 'rgba(255,255,255,.16)',
    backdropFilter: UKUNGU, WebkitBackdropFilter: UKUNGU,
    border: '1px solid ' + (juu ? 'rgba(252,165,165,.55)' : 'rgba(255,255,255,.30)'),
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45), 0 8px 22px rgba(0,0,0,.18)',
    color: juu ? '#FEE2E2' : 'rgba(255,255,255,.94)',
  } : {
    ...msingi,
    background: juu ? 'rgba(239,68,68,.20)' : 'rgba(255,255,255,.10)',
    border: '1px solid ' + (juu ? 'rgba(252,165,165,.45)' : 'rgba(255,255,255,.16)'),
    color: juu ? '#FCA5A5' : 'rgba(255,255,255,.88)',
  };

  return (
    <button
      onClick={onClick}
      onMouseEnter={()=>setJuu(true)} onMouseLeave={()=>setJuu(false)}
      onTouchStart={()=>setJuu(true)} onTouchEnd={()=>setJuu(false)}
      style={mtindo}
    >
      <span style={{display:'flex',width:26,height:26,borderRadius:9,
        alignItems:'center',justifyContent:'center',flexShrink:0,
        background:'rgba(255,255,255,.18)', border:'1px solid rgba(255,255,255,.28)'}}>
        {IC.out}
      </span>
      <span style={{flex:1}}>{t('Toka')}</span>
    </button>
  );
}

// ============================================================
// UTHIBITISHO
// ============================================================
export function ThibitishaKutoka({ open, user, pendingSyncCount = 0, onToka, onGhairi }) {
  const{t}=useLugha();
  const [pasuko, setPasuko] = React.useState(0);       // 0 = kizima, 1 = kinapasuka
  const [ruka, setRuka] = React.useState(false); // vipande vimeanza kuruka?
  const muda = React.useRef(null);

  React.useEffect(() => {
    if (!open) { setPasuko(0); setRuka(false); clearTimeout(muda.current); }
    return () => clearTimeout(muda.current);
  }, [open]);

  // Vipande lazima vianze MAHALI PAKE, kisha ndipo visogee.
  // Vikianza tayari vimeruka, kivinjari hakina cha kuhuisha —
  // mpasuko hauonekani kabisa.
  React.useEffect(() => {
    if (pasuko !== 1) return;
    const f = requestAnimationFrame(() => requestAnimationFrame(() => setRuka(true)));
    return () => cancelAnimationFrame(f);
  }, [pasuko]);

  if (!open) return null;
  if (typeof document === 'undefined') return null;

  const vunja = () => {
    if (MWENDO_UMEZIMWA() || !KIOO_KINAWEZEKANA) { onToka(); return; }
    setPasuko(1);
    // Anatoka baada ya mpasuko kumalize. Nusu sekunde — ya kutosha
    // kuonekana, fupi ya kutosha isiudhi.
    muda.current = setTimeout(onToka, 520);
  };

  const inapasuka = pasuko > 0;

  return createPortal(
    <div
      onClick={() => { if (!inapasuka) onGhairi(); }}
      style={{position:'fixed',inset:0,zIndex:9000,display:'flex',
        alignItems:'center',justifyContent:'center',padding:16,
        background:'rgba(6,30,20,.55)', backdropFilter:'blur(3px)'}}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{background:'#fff',borderRadius:18,padding:'24px 22px',
          width:'100%',maxWidth:400,boxShadow:'0 24px 60px rgba(0,0,0,.35)'}}
      >
        <div style={{display:'flex',gap:12,alignItems:'flex-start',marginBottom:16}}>
          <div style={{width:42,height:42,borderRadius:12,background:'#FEE2E2',
            color:'#C2412D',display:'flex',alignItems:'center',justifyContent:'center',
            flexShrink:0}}>{IC.out}</div>
          <div style={{minWidth:0}}>
            <h3 style={{margin:'2px 0 4px',fontSize:17,fontWeight:900,color:'#17231D'}}>
              Unataka kutoka?
            </h3>
            <p style={{margin:0,fontSize:13,color:'#5C6A62',lineHeight:1.55}}>
              Utahitaji kuingia tena kwa{' '}
              <b style={{color:'#17231D',overflowWrap:'anywhere'}}>
                {user?.email || t('akaunti yako')}
              </b>.
            </p>
          </div>
        </div>

        {/* Onyo linaonekana PALE TU kuna mauzo yanayosubiri.
            Hilo ndilo tatizo halisi la kutoka bila kukusudia. */}
        {pendingSyncCount > 0 && (
          <div style={{background:'#FEF3C7',border:'1px solid #FCD34D',borderRadius:11,
            padding:'10px 12px',fontSize:12.5,color:'#92400E',marginBottom:16,lineHeight:1.5}}>
            <b>Mauzo {pendingSyncCount} hayajatumwa.</b> Yamehifadhiwa kwenye kifaa hiki,
            na yatatumwa yenyewe ukirudi kuingia hapa hapa.
          </div>
        )}

        <div style={{display:'flex',gap:9}}>
          <button
            onClick={onGhairi}
            disabled={inapasuka}
            style={{flex:1,padding:'12px 10px',borderRadius:12,
              border:'1.5px solid #D6E2DB',background:'#fff',color:'#17231D',
              fontSize:13.5,fontWeight:800,cursor:inapasuka?'default':'pointer',
              opacity:inapasuka?.5:1}}
          >
            Ghairi
          </button>

          {/* Kitufe cha kioo kinachovunjika */}
          <div style={{flex:1,position:'relative',height:44}}>
            {!inapasuka ? (
              <button
                onClick={vunja}
                style={{position:'absolute',inset:0,borderRadius:12,border:'none',
                  background:'#C2412D',color:'#fff',fontSize:13.5,fontWeight:800,
                  cursor:'pointer',overflow:'hidden'}}
              >
                <span style={{position:'absolute',top:0,left:'12%',right:'12%',height:1,
                  background:'linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent)'}}/>{t('Ndiyo, toka')}</button>
            ) : (
              <div style={{position:'absolute',inset:0}} aria-hidden="true">
                {TRI.map((tri, i) => {
                  const [cx, cy] = KATI(tri);
                  const dx = (cx - 50) / 50, dy = (cy - 50) / 50;
                  const zunguka = ((i * 37) % 13 - 6) * 4;
                  return (
                    <div key={i} style={{
                      position:'absolute', inset:0, background:'#C2412D',
                      clipPath:`polygon(${tri.map(k => P[k][0]+'% '+P[k][1]+'%').join(',')})`,
                      boxShadow:'inset 0 0 0 1px rgba(255,255,255,.35)',
                      transform: ruka
                        ? `translate(${dx*54}px, ${dy*30 + 30}px) rotate(${zunguka}deg) scale(.88)`
                        : 'none',
                      opacity: ruka ? 0 : 1,
                      transition:'transform .5s cubic-bezier(.3,.8,.4,1), opacity .5s ease-out',
                    }}/>
                  );
                })}
                {/* Nyufa zinaonekana kwanza, kabla vipande havijaruka */}
                <svg viewBox="0 0 100 100" preserveAspectRatio="none"
                  style={{position:'absolute',inset:0,width:'100%',height:'100%',
                    opacity:0,animation:'dlNyufa .5s ease-out forwards'}}>
                  {TRI.map((tri, i) => (
                    <polygon key={i} points={tri.map(k => P[k].join(',')).join(' ')}
                      fill="none" stroke="rgba(255,255,255,.9)" strokeWidth=".8"
                      vectorEffect="non-scaling-stroke"/>
                  ))}
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes dlNyufa {
          0%{opacity:0} 18%{opacity:1} 45%{opacity:1} 100%{opacity:0}
        }
      `}</style>
    </div>,
    document.body
  );
}
