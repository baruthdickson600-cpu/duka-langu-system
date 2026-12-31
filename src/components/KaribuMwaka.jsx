// ============================================================
// KaribuMwaka.jsx — skrini ya kukaribisha mwaka 2027
//
// Inaonekana MARA MOJA kwa kifaa, kati ya 31 Des 2026 na
// 15 Jan 2027. Maamuzi yote ya "lini" yapo karibuMwaka.js
// (yana majaribio yake); hapa ni mchoro tu.
//
// MNATO: mtumiaji aliyezima mnato (prefers-reduced-motion)
// anaona tarakimu 2027 na maandishi — bila kuruka, bila fataki.
//
// SAUTI: inalia tu akigusa. Chrome inazuia sauti ya kujianzisha,
// kwa hiyo si uchaguzi wetu.
// ============================================================
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ionekane, ratiba, tarakimu, UFUNGUO } from '../utils/karibuMwaka';
import { mlioWaFataki, mlioWaDhahabu, niKimya, badilishaKimya } from '../utils/sauti';
import IkoniSauti from './IkoniSauti';

const RANGI = ['#F2B705', '#FFFFFF', '#4ADE80', '#FCD34D', '#86EFAC', '#FDE68A'];

const mnatoUmezimwa = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  catch { return false; }
};

export default function KaribuMwaka({ ameingia = false, onIngia, onJisajili }) {
  const [wazi, setWazi] = useState(false);
  const [kimya, setKimya] = useState(() => niKimya());
  const [zungushwa, setZungushwa] = useState(false);
  const [maandishi, setMaandishi] = useState(false);

  const turubai = useRef(null);
  const chembe = useRef([]);
  const fremu = useRef(0);
  const saa = useRef([]);
  const pazia = useRef(null);
  const punguza = useRef(false);

  // ---------- je itokee? ----------
  useEffect(() => {
    let alama = null;
    try { alama = localStorage.getItem(UFUNGUO); } catch {}
    if (ionekane({ sasa: Date.now(), alama, ameingia })) setWazi(true);
  }, [ameingia]);

  const funga = useCallback((kisha) => {
    try { localStorage.setItem(UFUNGUO, '1'); } catch {}
    setWazi(false);
    if (typeof kisha === 'function') kisha();
  }, []);

  // ---------- fataki ----------
  const fataki = useCallback((x, y) => {
    const n = 58 + Math.random() * 26;
    const rangi = RANGI[Math.floor(Math.random() * RANGI.length)];
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
      const s = (2.3 + Math.random() * 4.4) * 2;
      chembe.current.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        uhai: 1, rangi, r: (2.0 + Math.random() * 2.6) * 2,
      });
    }
  }, []);

  // ---------- kipeperushi ----------
  const kipeperushi = useCallback(() => {
    const p = pazia.current; if (!p) return;
    const d = document.createElement('div');
    d.className = 'dl-kipeperushi';
    d.style.left = Math.random() * 100 + '%';
    d.style.background = RANGI[Math.floor(Math.random() * RANGI.length)];
    d.style.animationDuration = (2.6 + Math.random() * 2.4) + 's';
    d.style.animationDelay = (Math.random() * 0.4) + 's';
    if (Math.random() > 0.5) d.style.borderRadius = '50%';
    p.appendChild(d);
    setTimeout(() => { try { d.remove(); } catch {} }, 6000);
  }, []);

  // ---------- mzunguko wa kuchora ----------
  useEffect(() => {
    if (!wazi) return;
    punguza.current = mnatoUmezimwa();
    const cv = turubai.current;
    if (!cv || punguza.current) return;

    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    const pima = () => {
      const k = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.width = Math.floor(window.innerWidth * k);
      H = cv.height = Math.floor(window.innerHeight * k);
    };
    pima();
    window.addEventListener('resize', pima);

    const tembea = () => {
      // destination-out inafuta badala ya kupaka rangi nyeusi juu —
      // ndivyo rangi ya kijani ya nyuma inabaki ikionekana.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      chembe.current = chembe.current.filter(p => p.uhai > 0.02);
      for (const p of chembe.current) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.07;
        p.vx *= 0.985; p.vy *= 0.985; p.uhai *= 0.968;
        ctx.globalAlpha = p.uhai; ctx.fillStyle = p.rangi;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      fremu.current = requestAnimationFrame(tembea);
    };
    fremu.current = requestAnimationFrame(tembea);

    return () => {
      cancelAnimationFrame(fremu.current);
      window.removeEventListener('resize', pima);
      chembe.current = [];
    };
  }, [wazi]);

  // ---------- ratiba ----------
  useEffect(() => {
    if (!wazi) return;
    const r = ratiba(mnatoUmezimwa());
    const k = Math.min(window.devicePixelRatio || 1, 2);
    const X = p => window.innerWidth * k * p;
    const Y = p => window.innerHeight * k * p;

    saa.current.push(setTimeout(() => setZungushwa(true), r.zungusha));
    saa.current.push(setTimeout(() => setMaandishi(true), r.maandishi));

    if (r.fataki !== null) {
      saa.current.push(setTimeout(() => {
        fataki(X(0.3), Y(0.34));
        for (let i = 0; i < 70; i++) saa.current.push(setTimeout(kipeperushi, i * 45));
      }, r.fataki));
      saa.current.push(setTimeout(() => fataki(X(0.72), Y(0.26)), r.fataki + 400));
      saa.current.push(setTimeout(() => fataki(X(0.5), Y(0.2)), r.fataki + 1000));
      const mara = setInterval(
        () => fataki(X(0.2 + Math.random() * 0.6), Y(0.15 + Math.random() * 0.3)),
        r.fatakiZaidi
      );
      saa.current.push(() => clearInterval(mara));
      return () => { clearInterval(mara); };
    }
  }, [wazi, fataki, kipeperushi]);

  // safisha saa zote
  useEffect(() => () => {
    saa.current.forEach(t => (typeof t === 'function' ? t() : clearTimeout(t)));
    saa.current = [];
  }, []);

  // Esc inafunga
  useEffect(() => {
    if (!wazi) return;
    const k = e => { if (e.key === 'Escape') funga(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [wazi, funga]);

  if (!wazi) return null;

  const T = tarakimu();
  const urefu = typeof window !== 'undefined' && window.innerWidth < 600 ? 90 : 128;

  const gusa = () => { mlioWaFataki(); funga(); };

  return (
    <div
      ref={pazia}
      onClick={gusa}
      role="dialog"
      aria-label="Karibu mwaka 2027"
      style={{
        position: 'fixed', inset: 0, zIndex: 9000, overflow: 'hidden',
        background: 'radial-gradient(130% 100% at 50% 0%,#0B5436 0%,#05351F 55%,#021A0F 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontFamily: 'Inter,system-ui,sans-serif',
      }}
    >
      <style>{`
        @keyframes dlAnguka{to{transform:translateY(105vh) rotate(760deg)}}
        .dl-kipeperushi{position:absolute;width:9px;height:14px;top:-20px;z-index:2;
          opacity:.95;animation:dlAnguka linear forwards;pointer-events:none}
        @media(prefers-reduced-motion:reduce){.dl-kipeperushi{display:none}}
      `}</style>

      <canvas ref={turubai} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />

      <img
        src="/logo-white.png" alt="DukaLangu"
        style={{ position: 'absolute', top: 26, left: '50%', transform: 'translateX(-50%)', zIndex: 3, height: 30, opacity: 0.9 }}
      />

      {/* kitufe cha sauti */}
      <button
        onClick={e => { e.stopPropagation(); setKimya(badilishaKimya()); }}
        aria-label={kimya ? 'Washa sauti' : 'Zima sauti'}
        style={{
          position: 'absolute', top: 20, right: 20, zIndex: 4,
          width: 40, height: 40, borderRadius: 12, cursor: 'pointer',
          background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.25)',
          color: '#fff', display: 'inline-flex',
          alignItems: 'center', justifyContent: 'center',
        }}
      ><IkoniSauti kimya={kimya} size={17} /></button>

      <div style={{ position: 'relative', zIndex: 3, textAlign: 'center', padding: 20 }}>
        {/* kivuli laini ili maandishi yasomeke juu ya fataki */}
        <div style={{
          position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
          width: '150%', height: '150%', zIndex: -1, pointerEvents: 'none',
          background: 'radial-gradient(60% 55% at 50% 50%,rgba(2,26,15,.72) 0%,rgba(2,26,15,.45) 45%,rgba(2,26,15,0) 72%)',
        }} />

        {/* ODOMETA */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 26 }}>
          {T.map(([a, b], i) => {
            const inabadilika = a !== b;
            return (
              <div key={i} style={{
                width: urefu * 0.72, height: urefu, borderRadius: urefu * 0.16,
                overflow: 'hidden', position: 'relative',
                background: inabadilika
                  ? 'linear-gradient(180deg,rgba(242,183,5,.26),rgba(242,183,5,.08))'
                  : 'linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05))',
                border: `1px solid ${inabadilika ? 'rgba(242,183,5,.6)' : 'rgba(255,255,255,.22)'}`,
                boxShadow: inabadilika
                  ? 'inset 0 2px 0 rgba(255,255,255,.4),0 18px 50px rgba(242,183,5,.35)'
                  : 'inset 0 2px 0 rgba(255,255,255,.35),0 18px 44px rgba(0,0,0,.45)',
              }}>
                <div style={{
                  position: 'absolute', left: 0, right: 0, top: 0,
                  transform: inabadilika && zungushwa ? `translateY(-${urefu}px)` : 'translateY(0)',
                  transition: 'transform .9s cubic-bezier(.22,1,.36,1)',
                }}>
                  {[a, b].map((d, j) => (
                    <span key={j} style={{
                      display: 'block', height: urefu, lineHeight: `${urefu}px`,
                      fontSize: urefu * 0.59, fontWeight: 900, letterSpacing: -3,
                      textAlign: 'center', color: inabadilika ? '#F2B705' : '#fff',
                    }}>{d}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{
          opacity: maandishi ? 1 : 0,
          transform: maandishi ? 'translateY(0)' : 'translateY(16px)',
          transition: 'opacity .7s ease,transform .7s cubic-bezier(.22,1,.36,1)',
        }}>
          <h1 style={{
            fontSize: 'clamp(26px,4.4vw,40px)', fontWeight: 900,
            letterSpacing: -1.2, margin: '0 0 10px',
          }}>Karibu Mwaka <span style={{ color: '#F2B705' }}>2027</span></h1>

          <p style={{
            fontSize: 'clamp(13.5px,1.3vw,16px)', color: 'rgba(255,255,255,.72)',
            lineHeight: 1.6, maxWidth: 440, margin: '0 auto 30px',
          }}>
            DukaLangu inakutakia mwaka mwema wa biashara.<br />Tuendelee pale tulipoishia.
          </p>

          <div style={{ display: 'flex', gap: 11, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={e => { e.stopPropagation(); mlioWaDhahabu(); funga(onIngia); }}
              style={{
                border: 'none', borderRadius: 13, fontWeight: 900, fontSize: 14.5,
                padding: '14px 28px', cursor: 'pointer',
                background: '#F2B705', color: '#17231D',
                boxShadow: '0 12px 30px rgba(242,183,5,.4)',
              }}
            >Ingia kwenye duka langu →</button>

            <button
              onClick={e => { e.stopPropagation(); mlioWaDhahabu(); funga(onJisajili); }}
              style={{
                borderRadius: 13, fontWeight: 900, fontSize: 14.5,
                padding: '14px 28px', cursor: 'pointer',
                background: 'rgba(255,255,255,.1)', color: '#fff',
                border: '1px solid rgba(255,255,255,.28)',
              }}
            >Nina duka jipya</button>
          </div>
        </div>
      </div>

      <div style={{
        position: 'absolute', bottom: 22, left: '50%', transform: 'translateX(-50%)',
        zIndex: 3, fontSize: 12, color: 'rgba(255,255,255,.5)', pointerEvents: 'none',
      }}>Bonyeza popote kuendelea</div>
    </div>
  );
}
