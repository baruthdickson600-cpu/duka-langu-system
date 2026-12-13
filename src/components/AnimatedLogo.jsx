import React from 'react';

// ============================================================
// AnimatedLogo — LOGO HALISI ya DukaLangu, yenye mwendo tulivu.
//
// Hapo awali hapa kulikuwa na mchoro wa SVG ulioigiza logo: paa
// lilishuka, mkokoteni ulijichora, jina liliingia. Ulikuwa mzuri,
// lakini HAUKUWA logo halisi — herufi na umbo vilitofautiana kidogo.
// Tarehe 13 Desemba 2026 tuliamua logo moja tu itumike kila mahali.
//
// Sasa tunapakia faili halisi:
//   /logo.png        — ya rangi, kwa mandhari MEUPE au hafifu
//   /logo-white.png  — nyeupe, kwa mandhari ya kijani iliyokolea
//
// Mwendo uliobaki ni wa kuelea taratibu na mng'ao wa kijani nyuma
// wakati wa kupakia. Hakuna kujichora — logo haipaswi kuchorwa upya
// kila mara, inapaswa kuonekana kama ilivyo.
//
// size   = urefu wa logo (px). Upana unajipanga wenyewe.
// light  = tumia toleo jeupe (mandhari iliyokolea)
// loading= onyesha mng'ao unaozunguka
// withWordmark — imebaki kwa ajili ya msimbo wa zamani; logo halisi
//                tayari ina jina ndani yake.
// ============================================================

const UWIANO = 930 / 386; // upana : urefu wa faili halisi

export default function AnimatedLogo({size=120,withWordmark=true,loading=false,light=false}){ // eslint-disable-line no-unused-vars
  const uid=React.useId().replace(/:/g,'');
  // `size` ilikuwa upana wa ALAMA pekee, na jina likikaa kando yake —
  // jumla ilikuwa karibu `size*2.2` kwa upana. Logo halisi ni kitu
  // kimoja (alama + jina), kwa hiyo tunailinganisha na nafasi ile ile
  // ili kurasa zote zisibadilike ukubwa.
  const urefu=Math.round(size*0.90);
  const upana=Math.round(urefu*UWIANO);
  const duara=Math.round(upana*1.25);

  return <div style={{display:'inline-flex',flexDirection:'column',alignItems:'center'}}>
    <style>{`
      @keyframes dlz-zunguka-${uid}{0%{transform:translate(-50%,-50%) rotate(0)}100%{transform:translate(-50%,-50%) rotate(360deg)}}
      @keyframes dlz-elea-${uid}{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      @keyframes dlz-ingia-${uid}{0%{opacity:0;transform:scale(.92)}100%{opacity:1;transform:scale(1)}}
      @keyframes dlz-pumua-${uid}{0%,100%{opacity:.30;transform:translate(-50%,-50%) scale(1)}50%{opacity:.55;transform:translate(-50%,-50%) scale(1.06)}}

      .dlz-wrap-${uid}{position:relative;display:inline-flex;align-items:center;justify-content:center;
        width:${upana}px;height:${urefu}px;
        animation:dlz-elea-${uid} 4.5s ease-in-out infinite}
      .dlz-duara-${uid}{position:absolute;left:50%;top:50%;width:${duara}px;height:${duara}px;
        transform:translate(-50%,-50%);z-index:0;border-radius:50%;pointer-events:none;
        background:conic-gradient(from 0deg,transparent,rgba(74,222,128,.50),transparent 55%);
        filter:blur(16px);opacity:${loading?0.9:0};
        animation:dlz-zunguka-${uid} 3.2s linear infinite}
      .dlz-ukungu-${uid}{position:absolute;left:50%;top:50%;width:${Math.round(duara*0.88)}px;height:${Math.round(duara*0.88)}px;
        transform:translate(-50%,-50%);z-index:0;border-radius:50%;pointer-events:none;
        background:radial-gradient(circle,rgba(34,197,94,.16),transparent 68%);
        filter:blur(18px);animation:dlz-pumua-${uid} 3s ease-in-out infinite}
      .dlz-pic-${uid}{position:relative;z-index:1;height:${urefu}px;width:auto;max-width:100%;
        object-fit:contain;display:block;
        animation:dlz-ingia-${uid} .55s cubic-bezier(.4,0,.2,1) both}

      @media (prefers-reduced-motion:reduce){
        .dlz-wrap-${uid},.dlz-duara-${uid},.dlz-ukungu-${uid},.dlz-pic-${uid}{animation:none !important}
        .dlz-pic-${uid}{opacity:1;transform:none}
      }
    `}</style>
    <div className={`dlz-wrap-${uid}`}>
      <div className={`dlz-ukungu-${uid}`}/>
      <div className={`dlz-duara-${uid}`}/>
      <img
        className={`dlz-pic-${uid}`}
        src={light?'/logo-white.png':'/logo.png'}
        alt="DukaLangu"
        draggable="false"
        onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src='/logo.png';}}
      />
    </div>
  </div>;
}
