// ============================================================
// LandingPage.jsx — muonekano wa 2027
//
// KILICHOBADILIKA NA KWA NINI:
//   Ukurasa wa zamani ulianza kwa picha 13 za mandhari
//   zinazobadilika. Zilikuwa nzuri lakini hazikusema DukaLangu
//   inafanya nini. Sasa unaanza kwa kauli moja: duka lako
//   linaendelea kuuza hata mtandao ukikatika. Hiyo ndiyo sababu
//   halisi ya mteja wa Tanzania kuchagua mfumo huu.
//
//   Mnato: vitu vinaingia unaposogea chini, si vyote mara moja.
//   Mtu aliyezima mnato anaona kila kitu kimesimama tayari.
//
//   Sauti: inalia tu akigusa kitufe. Kivinjari kinazuia sauti
//   ya kujianzisha — si uchaguzi wetu.
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import { mlioWaDhahabu } from '../utils/sauti';
import { useLugha } from '../context/LughaContext';

const K = {
  kijani: '#0A6E47', kijaniIvu: '#06502F', dhahabu: '#F2B705',
  nyeusi: '#17231D', kijivu: '#5C6A62', laini: '#F6F8F7',
  mstari: '#D6E2DB', kijaniLaini: '#E6F2EC',
};

// ---------- kuonekana unaposogea ----------
function useOnekana() {
  const ref = useRef(null);
  const [ndani, setNdani] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let zima = false;
    try { zima = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    if (zima || typeof IntersectionObserver === 'undefined') { setNdani(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNdani(true); io.disconnect(); }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, ndani];
}

function Ingia({ children, kuchelewa = 0, style }) {
  const [ref, ndani] = useOnekana();
  return (
    <div ref={ref} style={{
      opacity: ndani ? 1 : 0,
      transform: ndani ? 'translateY(0)' : 'translateY(24px)',
      transition: `opacity .7s ease ${kuchelewa}s, transform .7s cubic-bezier(.22,1,.36,1) ${kuchelewa}s`,
      ...style,
    }}>{children}</div>
  );
}

// ---------- namba inayohesabu ----------
function Hesabu({ hadi, muda = 1200, kiambishi = '' }) {
  const [ref, ndani] = useOnekana();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ndani) return;
    let zima = false;
    try { zima = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    if (zima) { setN(hadi); return; }
    const t0 = performance.now();
    let f;
    const hatua = t => {
      const p = Math.min(1, (t - t0) / muda);
      setN(Math.round(hadi * (1 - Math.pow(1 - p, 3))));
      if (p < 1) f = requestAnimationFrame(hatua);
    };
    f = requestAnimationFrame(hatua);
    return () => cancelAnimationFrame(f);
  }, [ndani, hadi, muda]);
  return <span ref={ref}>{n.toLocaleString('en-US')}{kiambishi}</span>;
}

const Sehemu = ({ children, bg = '#fff', py = 76, id }) => (
  <section id={id} style={{ background: bg, padding: `${py}px 16px` }}>
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>{children}</div>
  </section>
);

const Kichwa = ({ juu, kuu, chini, mweupe }) => (
  <Ingia style={{ marginBottom: 44 }}>
    <div style={{
      fontSize: 11.5, fontWeight: 900, letterSpacing: 2.4, marginBottom: 12,
      color: mweupe ? K.dhahabu : K.kijani,
    }}>{juu}</div>
    <h2 className="dl-kichwa" style={{
      fontSize: 'clamp(26px,3.6vw,40px)', fontWeight: 900, letterSpacing: -1,
      margin: '0 0 12px', color: mweupe ? '#fff' : K.nyeusi, lineHeight: 1.12,
    }}>{kuu}</h2>
    {chini && <p style={{
      fontSize: 'clamp(14px,1.2vw,16px)', lineHeight: 1.65, margin: 0, maxWidth: 560,
      color: mweupe ? 'rgba(255,255,255,.72)' : K.kijivu,
    }}>{chini}</p>}
  </Ingia>
);

export default function LandingPage({ onLogin, onSignup, onDemo }) {
  const { t, lugha, badilisha: badilishaLugha } = useLugha();
  const [activeVideo, setActiveVideo] = useState(0);

  const bonyeza = fn => () => { mlioWaDhahabu(); if (fn) fn(); };
  const nenda = id => () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ background: '#fff', fontFamily: 'Inter,system-ui,sans-serif', overflowX: 'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&family=Outfit:wght@500;700;800;900&display=swap');
        @keyframes dlElea{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
        @keyframes dlMwanga{0%,100%{opacity:.45}50%{opacity:.75}}
        @keyframes dlMstari{to{stroke-dashoffset:0}}
        .dl-kichwa{font-family:Outfit,Inter,system-ui,sans-serif}
        .dl-kadi{transition:transform .35s cubic-bezier(.22,1,.36,1),box-shadow .35s,border-color .35s}
        .dl-kadi:hover{transform:translateY(-6px);box-shadow:0 18px 44px rgba(10,110,71,.14);border-color:#C2DED1}
        .dl-btn{transition:transform .25s,box-shadow .25s,background .25s}
        .dl-btn:hover{transform:translateY(-2px)}
        .dl-nav a{color:${K.nyeusi};text-decoration:none;font-size:13.5px;font-weight:700;opacity:.78;cursor:pointer}
        .dl-nav a:hover{opacity:1;color:${K.kijani}}
        .dl-simu{animation:dlElea 6s ease-in-out infinite}
        @media(prefers-reduced-motion:reduce){
          .dl-simu,.dl-kadi,.dl-btn{animation:none!important;transition:none!important}
        }
        @media(max-width:900px){
          .dl-nav{display:none!important}
          .dl-hero-grid{grid-template-columns:1fr!important;gap:34px!important}
          .dl-h1{font-size:34px!important;letter-spacing:-1px!important}
          .dl-cta button{flex:1;min-width:150px}
          .dl-grid3,.dl-grid2{grid-template-columns:1fr!important}
          .dl-off{grid-template-columns:1fr!important}
          .dl-badge{right:4px!important;left:auto!important;transform:none!important;top:-15px!important}
        }
      `}</style>

      {/* ================= NAV ================= */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100, background: 'rgba(255,255,255,.92)',
        backdropFilter: 'blur(14px)', borderBottom: `1px solid ${K.mstari}`, padding: '11px 16px',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto', display: 'flex',
          alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}>
          <img src="/logo.png" alt={t('Duka Langu')} style={{ height: 42, width: 'auto' }} />
          <div className="dl-nav" style={{ display: 'flex', gap: 26 }}>
            <a onClick={nenda('huduma')}>{t('Huduma')}</a>
            <a onClick={nenda('hatua')}>{t('Jinsi inavyofanya kazi')}</a>
            <a onClick={nenda('bei')}>{t('Bei')}</a>
            <a onClick={nenda('maswali')}>{t('Maswali')}</a>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {/* Lugha — mteja hajaingia bado, kwa hiyo kitufe cha
                pembeni hakipo. Hiki ndicho anachokiona kwanza. */}
            <button
              onClick={badilishaLugha}
              title={lugha === 'sw' ? 'Switch to English' : 'Badilisha kwenda Kiswahili'}
              aria-label={lugha === 'sw' ? 'Switch to English' : 'Badilisha kwenda Kiswahili'}
              style={{
                padding: '9px 13px', borderRadius: 11, border: `1px solid ${K.mstari}`,
                background: '#fff', color: K.kijivu, fontWeight: 800, fontSize: 12.5,
                cursor: 'pointer', letterSpacing: .4,
              }}
            >{lugha === 'sw' ? 'EN' : 'SW'}</button>
            <button className="dl-btn" onClick={bonyeza(onLogin)} style={{
              padding: '9px 18px', borderRadius: 11, border: `1.5px solid ${K.kijani}`,
              background: '#fff', color: K.kijani, fontWeight: 800, fontSize: 13, cursor: 'pointer',
            }}>{t('Ingia')}</button>
            <button className="dl-btn" onClick={bonyeza(onSignup)} style={{
              padding: '9px 18px', borderRadius: 11, border: 'none',
              background: `linear-gradient(140deg,${K.kijaniIvu},${K.kijani})`,
              color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(10,110,71,.26)',
            }}>{t('Anza bure')}</button>
          </div>
        </div>
      </nav>

      {/* ================= HERO ================= */}
      <div style={{
        position: 'relative', overflow: 'hidden', padding: '64px 16px 78px',
        background: `linear-gradient(135deg,${K.kijaniIvu} 0%,#064a2c 45%,#05351F 100%)`,
      }}>
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.35, pointerEvents: 'none',
          backgroundImage: 'linear-gradient(rgba(255,255,255,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.055) 1px,transparent 1px)',
          backgroundSize: '58px 58px',
        }} />
        <div style={{
          position: 'absolute', top: '-18%', left: '-8%', width: 460, height: 460,
          background: 'radial-gradient(circle,rgba(18,160,100,.42),transparent 70%)',
          filter: 'blur(70px)', animation: 'dlMwanga 7s ease-in-out infinite', pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: '-25%', right: '-8%', width: 520, height: 520,
          background: 'radial-gradient(circle,rgba(242,183,5,.2),transparent 70%)',
          filter: 'blur(80px)', animation: 'dlMwanga 9s ease-in-out infinite', pointerEvents: 'none',
        }} />

        <div className="dl-hero-grid" style={{
          position: 'relative', zIndex: 2, maxWidth: 1100, margin: '0 auto',
          display: 'grid', gridTemplateColumns: '1.08fr .92fr', gap: 46, alignItems: 'center',
        }}>
          <Ingia>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 16px',
              background: 'rgba(242,183,5,.16)', border: '1px solid rgba(242,183,5,.42)',
              borderRadius: 30, fontSize: 11.5, fontWeight: 900, letterSpacing: 1.4,
              color: '#FDF0CC', marginBottom: 22,
            }}>{t('✦ MPYA 2027 · MWAKA MPYA, MFUMO MPYA')}</div>

            <h1 className="dl-h1 dl-kichwa" style={{
              fontSize: 'clamp(32px,4.6vw,54px)', fontWeight: 900, lineHeight: 1.06,
              letterSpacing: -1.8, color: '#fff', margin: '0 0 20px',
            }}>{t('Duka lako mfukoni mwako.')}<br />
              <span style={{ color: K.dhahabu }}>{t('Hata bila intaneti.')}</span>
            </h1>

            <p style={{
              fontSize: 'clamp(14.5px,1.3vw,17px)', lineHeight: 1.7,
              color: 'rgba(255,255,255,.82)', maxWidth: 480, margin: '0 0 28px',
            }}>
              {t('Uza, fuatilia stock, kumbuka madeni na jua faida yako halisi — kwa simu uliyonayo. Mtandao ukikatika, mauzo yanaendelea.')}
            </p>

            <div className="dl-cta" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 22 }}>
              <button className="dl-btn" onClick={bonyeza(onSignup)} style={{
                padding: '15px 28px', borderRadius: 14, border: 'none',
                background: K.dhahabu, color: K.nyeusi, fontWeight: 900, fontSize: 15,
                cursor: 'pointer', boxShadow: '0 12px 32px rgba(242,183,5,.38)',
              }}>{t('Anza bure siku 5 →')}</button>
              <button className="dl-btn" onClick={() => { mlioWaDhahabu(); nenda('video')(); }} style={{
                padding: '15px 26px', borderRadius: 14, color: '#fff',
                background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.26)',
                fontWeight: 800, fontSize: 15, cursor: 'pointer', backdropFilter: 'blur(8px)',
              }}>▶ {t('Tazama inavyofanya kazi')}</button>
            </div>

            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              fontSize: 12.5, color: 'rgba(255,255,255,.66)',
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: '50%', background: K.dhahabu,
                boxShadow: '0 0 0 4px rgba(242,183,5,.18)', flexShrink: 0,
              }} />{t('Hakuna kadi ya benki · Hakuna mkataba · Futa wakati wowote')}</div>
          </Ingia>

          {/* SIMU KAMILI — picha halisi ya mfumo, si ya kubuni.
              Ni skrini ya Mauzo ikiwa na kikapu chenye bidhaa tatu. */}
          <Ingia kuchelewa={0.15} style={{ position: 'relative' }}>
            <div className="dl-badge" style={{
              position: 'absolute', top: 26, right: 0, zIndex: 5,
              background: K.dhahabu, color: K.nyeusi, fontSize: 10.5, fontWeight: 900,
              letterSpacing: 0.6, padding: '7px 12px', borderRadius: 9,
              boxShadow: '0 8px 22px rgba(242,183,5,.4)',
            }}>{t('HAKUNA MTANDAO')}</div>

            <div className="dl-simu" style={{
              position: 'relative', width: 272, margin: '0 auto',
            }}>
              {/* vitufe vya kando */}
              <div style={{ position: 'absolute', left: -3, top: 108, width: 3, height: 30, background: '#2A3A31', borderRadius: '3px 0 0 3px' }} />
              <div style={{ position: 'absolute', left: -3, top: 148, width: 3, height: 52, background: '#2A3A31', borderRadius: '3px 0 0 3px' }} />
              <div style={{ position: 'absolute', right: -3, top: 160, width: 3, height: 68, background: '#2A3A31', borderRadius: '0 3px 3px 0' }} />

              {/* mwili wa simu */}
              <div style={{
                background: 'linear-gradient(150deg,#243029,#0F1A14)', borderRadius: 38,
                padding: 9, boxShadow: '0 34px 80px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.14)',
                border: '1px solid rgba(255,255,255,.14)',
              }}>
                <div style={{
                  position: 'relative', background: '#fff', borderRadius: 30,
                  overflow: 'hidden', height: 548,
                }}>
                  {/* upau wa hali */}
                  <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3, height: 34,
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0 17px', fontSize: 10.5, fontWeight: 800, color: K.nyeusi,
                    background: 'linear-gradient(180deg,rgba(255,255,255,.96),rgba(255,255,255,.75))',
                    backdropFilter: 'blur(6px)',
                  }}>
                    <span>09:41</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {/* hakuna mtandao: pembetatu imezimwa */}
                      <svg width="13" height="10" viewBox="0 0 13 10" aria-hidden="true">
                        <path d="M1 9h2V6H1zM4.5 9h2V3.5h-2zM8 9h2V1H8z" fill="#C9D3CD" />
                      </svg>
                      <svg width="16" height="9" viewBox="0 0 16 9" aria-hidden="true">
                        <rect x="0.5" y="0.5" width="12" height="8" rx="2.2" fill="none" stroke="#17231D" strokeOpacity=".5" />
                        <rect x="2" y="2" width="8.4" height="5" rx="1.2" fill="#17231D" />
                        <rect x="13.6" y="3" width="1.6" height="3" rx=".7" fill="#17231D" fillOpacity=".5" />
                      </svg>
                    </span>
                  </div>

                  {/* notch */}
                  <div style={{
                    position: 'absolute', top: 7, left: '50%', transform: 'translateX(-50%)',
                    width: 76, height: 19, background: '#0F1A14', borderRadius: 12, zIndex: 4,
                  }} />

                  {/* skrini halisi */}
                  <img
                    src="/mfumo-mauzo.jpg"
                    alt={t('Skrini ya mauzo ya DukaLangu')}
                    loading="lazy"
                    style={{ width: '100%', display: 'block' }}
                  />

                  {/* mstari wa chini wa simu */}
                  <div style={{
                    position: 'absolute', bottom: 7, left: '50%', transform: 'translateX(-50%)',
                    width: 92, height: 4, borderRadius: 4, background: 'rgba(23,35,29,.3)', zIndex: 3,
                  }} />
                </div>
              </div>
            </div>
          </Ingia>
        </div>
      </div>

      {/* ================= BILA INTANETI ================= */}
      <Sehemu bg={K.laini} py={72}>
        <div className="dl-off" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 46, alignItems: 'center' }}>
          <div>
            <Kichwa
              juu={t('MTANDAO UKIKATIKA')}
              kuu="Biashara haisimami"
              chini={t('Hapa Tanzania mtandao si wa uhakika kila mahali. Mifumo mingi inakufa ukikatika. DukaLangu inaendelea.')}
            />
            <Ingia kuchelewa={0.1}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {[
                  [t('Mtandao unakatika'), t('Hakuna kinachosimama. Unaendelea kuuza kama kawaida.')],
                  [t('Mauzo yanahifadhiwa kwenye simu'), t('Kila mauzo yanakaa salama ndani ya kifaa chako.')],
                  [t('Mtandao unarudi'), t('Yote yanapanda yenyewe. Hauhitaji kukumbuka kitu.')],
                ].map(([t, d], i) => (
                  <div key={i} style={{ display: 'flex', gap: 16, position: 'relative', paddingBottom: i < 2 ? 26 : 0 }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <div style={{
                        width: 34, height: 34, borderRadius: '50%', background: K.kijani, color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 900, fontSize: 13.5,
                      }}>{i + 1}</div>
                      {i < 2 && <div style={{
                        position: 'absolute', left: 16.5, top: 34, bottom: -26,
                        width: 1.5, background: K.mstari,
                      }} />}
                    </div>
                    <div style={{ paddingTop: 4 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, color: K.nyeusi, marginBottom: 4 }}>{t}</div>
                      <div style={{ fontSize: 13.5, color: K.kijivu, lineHeight: 1.6 }}>{d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Ingia>
          </div>

          <Ingia kuchelewa={0.15}>
            <div style={{
              background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 20,
              padding: 26, boxShadow: '0 12px 40px rgba(16,24,40,.07)',
            }}>
              <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: 1.6, color: K.kijivu, marginBottom: 18 }}>{t('YANAYOSUBIRI KUPANDA')}</div>
              {[[t('Mauzo'), 7], [t('Bidhaa mpya'), 2], [t('Madeni'), 1]].map(([t, n], i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '13px 0', borderBottom: i < 2 ? `1px solid ${K.laini}` : 'none',
                }}>
                  <span style={{ fontSize: 14, color: K.nyeusi, fontWeight: 600 }}>{t}</span>
                  <span style={{
                    background: K.kijaniLaini, color: K.kijani, fontWeight: 900,
                    fontSize: 13, padding: '5px 13px', borderRadius: 20, minWidth: 40, textAlign: 'center',
                  }}><Hesabu hadi={n} muda={900} /></span>
                </div>
              ))}
              <div style={{
                marginTop: 18, background: K.kijaniLaini, border: `1px solid #C2DED1`,
                borderRadius: 12, padding: '12px 14px', fontSize: 12.5,
                color: K.kijaniIvu, fontWeight: 700, lineHeight: 1.5,
              }}>
                ✔ Mtandao ukirudi, yote yanapanda yenyewe — hauhitaji kubonyeza kitu.
              </div>
            </div>
          </Ingia>
        </div>
      </Sehemu>

      {/* ================= HUDUMA ================= */}
      <Sehemu id="huduma" bg="#fff">
        <Kichwa
          juu="HUDUMA"
          kuu={t('Kila kitu duka lako linahitaji')}
          chini={t('Si mfumo wa kuuza tu. Ni mahali unapojua biashara yako inasimama wapi.')}
        />
        <div className="dl-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18 }}>
          {[
            ['🛒', t('Kuuza kwa haraka'), t('Tafuta bidhaa, piga barcode, maliza mauzo kwa sekunde. Risiti inakwenda kwa mteja kwa SMS.')],
            ['📦', t('Stock inayojijua'), t('Bidhaa zikipungua unaambiwa kabla hazijaisha. Hakuna tena kugundua ukiwa na mteja mbele yako.')],
            ['💳', t('Madeni yanayokumbukwa'), t('Nani anadaiwa, kiasi gani, tangu lini. Ukumbusho unakwenda kwa SMS bila wewe kupiga simu.')],
            ['📈', t('Faida halisi'), t('Si mapato — faida. Kwa bidhaa, kwa siku, kwa muuzaji. Unajua kipi kinakulipa.')],
            ['👥', t('Wafanyakazi'), t('Kila muuzaji na akaunti yake. Unaona aliyeuza nini, lini, na kwa bei gani.')],
            ['🏪', t('Matawi'), t('Maduka mawili au matano — yote kwenye skrini moja, kila moja na hesabu zake.')],
          ].map(([i, t, d], n) => (
            <Ingia key={n} kuchelewa={(n % 3) * 0.08}>
              <div className="dl-kadi" style={{
                background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 18,
                padding: 24, height: '100%', boxSizing: 'border-box',
              }}>
                <div style={{
                  width: 46, height: 46, borderRadius: 13, background: K.kijaniLaini,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22, marginBottom: 15,
                }}>{i}</div>
                <h3 style={{ fontSize: 16, fontWeight: 900, color: K.nyeusi, margin: '0 0 7px' }}>{t}</h3>
                <p style={{ fontSize: 13.5, color: K.kijivu, lineHeight: 1.65, margin: 0 }}>{d}</p>
              </div>
            </Ingia>
          ))}
        </div>
      </Sehemu>

      {/* ================= HATUA ================= */}
      <Sehemu id="hatua" bg={K.kijaniIvu} py={72}>
        <Kichwa mweupe juu={t('JINSI INAVYOFANYA KAZI')} kuu={t('Dakika tano, si wiki')} />
        <div className="dl-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
          {[
            [t('Jisajili bure'), t('Jina la duka na namba ya simu. Hakuna kadi ya benki, hakuna mkataba.')],
            [t('Ingiza bidhaa zako'), t('Moja moja, au kwa faili la Excel ulilonalo tayari. Tunakusaidia.')],
            [t('Anza kuuza'), t('Siku 5 bure. Ikikufaa unaendelea, isipokufaa unaacha — data yako inabaki yako.')],
          ].map(([t, d], i) => (
            <Ingia key={i} kuchelewa={i * 0.1}>
              <div style={{
                background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.12)',
                borderRadius: 18, padding: 24, height: '100%', boxSizing: 'border-box',
              }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 10, background: K.dhahabu, color: K.nyeusi,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 900, fontSize: 15, marginBottom: 15,
                }}>{i + 1}</div>
                <h3 style={{ fontSize: 16, fontWeight: 900, color: '#fff', margin: '0 0 7px' }}>{t}</h3>
                <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,.66)', lineHeight: 1.65, margin: 0 }}>{d}</p>
              </div>
            </Ingia>
          ))}
        </div>
      </Sehemu>

      {/* ================= VIDEO ================= */}
      <Sehemu id="video" bg="#fff" py={72}>
        <Kichwa
          juu={t('VIDEO ZA MAFUNZO')}
          kuu={t('Tazama kabla hujaanza')}
          chini={t('Kujisajili, kuingiza bidhaa, kuuza, na kuona ripoti — kila moja kwa video fupi.')}
        />
        <Ingia>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
            {[t('📝 Kujisajili'), t('📦 Kuingiza bidhaa'), t('🛒 Kuuza'), t('📊 Ripoti')].map((lbl, i) => (
              <button key={i} onClick={() => setActiveVideo(i)} style={{
                padding: '9px 18px', borderRadius: 30, cursor: 'pointer', fontWeight: 800, fontSize: 13,
                border: `1.5px solid ${activeVideo === i ? K.kijani : K.mstari}`,
                background: activeVideo === i ? K.kijani : '#fff',
                color: activeVideo === i ? '#fff' : K.kijivu, transition: 'all .2s',
              }}>{lbl}</button>
            ))}
          </div>
          <div style={{ maxWidth: 820 }}>
            {[
              { src: '/videos/demo1.mp4', t: t('Jinsi ya kujisajili'), d: t('Jaza taarifa za biashara, chagua aina, na anza — majaribio ya bure.') },
              { src: '/videos/demo2.mp4', t: t('Kuingiza bidhaa'), d: t('Ongeza bidhaa mpya — jina, bei ya kuuza, stock, na bei ya kununua.') },
              { src: '/videos/demo3.mp4', t: t('Kuuza bidhaa'), d: t('Chagua bidhaa, njia ya malipo, ona chenji, na toa risiti ya kitaalamu.') },
              { src: '/videos/demo4.mp4', t: t('Ripoti na dashibodi'), d: t('Ona mauzo, faida, na afya ya biashara kwa siku, wiki au mwezi.') },
            ].map((v, i) => i === activeVideo && (
              <div key={v.src} style={{
                borderRadius: 18, overflow: 'hidden', border: `1px solid ${K.mstari}`,
                boxShadow: '0 16px 46px rgba(16,24,40,.1)',
              }}>
                <video key={v.src} src={v.src} controls autoPlay muted loop playsInline
                  style={{ width: '100%', display: 'block', background: K.kijani, aspectRatio: '16/9' }} />
                <div style={{ padding: '16px 20px' }}>
                  <div style={{ fontWeight: 900, fontSize: 15.5, color: K.nyeusi, marginBottom: 4 }}>{v.t}</div>
                  <div style={{ fontSize: 13, color: K.kijivu, lineHeight: 1.6 }}>{v.d}</div>
                </div>
              </div>
            ))}
          </div>
        </Ingia>
      </Sehemu>

      {/* ================= BEI ================= */}
      <Sehemu id="bei" bg={K.laini} py={72}>
        <Kichwa juu={t('BEI')} kuu={t('Bei moja, wazi')} chini={t('Hakuna gharama za kujificha. Unalipa unapotumia.')} />
        <div className="dl-grid2" style={{
          display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, alignItems: 'stretch',
        }}>
          {[
            { n: 'Majaribio', bei: 'Bure', kiambishi: '· siku 5', d: t('Kila kitu, bila kikomo. Hakuna kadi ya benki.'), f: [t('Mauzo ya POS'), t('Stock na bidhaa'), t('Wateja na madeni'), t('Ripoti za msingi')], kuu: false },
            { n: 'Basic', bei: '15,000', kiambishi: t('TZS/mwezi'), d: t('Duka moja. Ndiyo inayotosha maduka mengi.'), f: [t('Yote ya majaribio'), t('Wafanyakazi 3'), t('Tawi 1'), 'Supervisors', t('Arifa na SMS za risiti')], kuu: true },
            { n: 'Premium', bei: '25,000', kiambishi: t('TZS/mwezi'), d: t('Biashara inayokua na matawi mengi.'), f: [t('Yote ya Basic'), t('Matawi hadi 10'), t('Wafanyakazi bila kikomo'), t('Ripoti za kina'), t('SMS Center otomatiki'), t('Export CSV na PDF')], kuu: false },
          ].map((p, i) => (
            <Ingia key={i} kuchelewa={i * 0.08} style={{ height: '100%' }}>
              <div style={{
                position: 'relative', background: '#fff', borderRadius: 20, padding: 26,
                height: '100%', boxSizing: 'border-box',
                border: p.kuu ? `2px solid ${K.kijani}` : `1px solid ${K.mstari}`,
                boxShadow: p.kuu ? '0 16px 46px rgba(10,110,71,.16)' : '0 2px 10px rgba(16,24,40,.04)',
              }}>
                {p.kuu && <div style={{
                  position: 'absolute', top: -12, left: 22, background: K.kijani, color: '#fff',
                  fontSize: 10.5, fontWeight: 900, letterSpacing: 1.2,
                  padding: '5px 13px', borderRadius: 20,
                }}>MAARUFU</div>}
                <div style={{ fontSize: 13.5, fontWeight: 900, color: K.nyeusi }}>{p.n}</div>
                <div style={{ margin: '10px 0 8px', display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: 34, fontWeight: 900, color: K.nyeusi, letterSpacing: -1.4 }}>{p.bei}</span>
                  <span style={{ fontSize: 12.5, color: K.kijivu, fontWeight: 700 }}>{p.kiambishi}</span>
                </div>
                <p style={{ fontSize: 12.5, color: K.kijivu, lineHeight: 1.6, margin: '0 0 16px' }}>{p.d}</p>
                <div style={{ borderTop: `1px solid ${K.laini}`, paddingTop: 14, marginBottom: 18 }}>
                  {p.f.map((f, j) => (
                    <div key={j} style={{ display: 'flex', gap: 9, padding: '5px 0', fontSize: 13, color: '#475569' }}>
                      <span style={{ color: K.kijani, fontWeight: 900 }}>✓</span>{f}
                    </div>
                  ))}
                </div>
                <button className="dl-btn" onClick={bonyeza(onSignup)} style={{
                  width: '100%', padding: 13, borderRadius: 12, border: 'none', cursor: 'pointer',
                  fontWeight: 900, fontSize: 14,
                  background: p.kuu ? `linear-gradient(140deg,${K.kijaniIvu},${K.kijani})` : K.laini,
                  color: p.kuu ? '#fff' : K.nyeusi,
                }}>{t('Anza sasa →')}</button>
              </div>
            </Ingia>
          ))}
        </div>
      </Sehemu>

      {/* ================= MAONI ================= */}
      <Sehemu bg="#fff" py={72}>
        <Kichwa
          juu={t('MAONI YA WATEJA')}
          kuu={t('Wanachosema wafanyabiashara')}
          chini={t('Wajasiriamali wa Tanzania wanaotumia DukaLangu kila siku.')}
        />
        <div className="dl-grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18 }}>
          {[
            { n: 'Mwajuma S.', b: t('Duka la Vyakula, Urambo'), t: t('Zamani nilikuwa naandika mauzo kwenye daftari. Sasa kila kitu kiko kwenye simu. Naona faida yangu ya kila siku bila kuhesabu.') },
            { n: 'Emmanuel K.', b: t('Agrovet, Urambo'), t: t('Ripoti za kila siku zinanifikia asubuhi. Najua stock inayoisha kabla haijaisha kabisa. Hii imeniokoa hasara kubwa.') },
            { n: 'Halima J.', b: t('Duka la Jumla, Tabora Mjini'), t: t('Nina matawi mawili — Tabora na Urambo. Naona mauzo ya yote kutoka nyumbani. Sihitaji kwenda kila duka kila siku.') },
            { n: 'Ramadhani M.', b: t('Duka la Pembejeo, Urambo'), t: t('Wakulima wananunua kwa mkopo. Mfumo unanikumbusha nani anadaiwa na nani amechelewa. Madeni yamepungua sana.') },
            { n: 'Salum A.', b: t('Duka la Vipuri, Tabora'), t: t('Mfumo unafanya kazi hata mtandao ukiwa mbovu. Hapa Tabora mtandao si mzuri kila wakati, lakini biashara inaendelea.') },
            { n: 'Asha M.', b: t('Duka la Dawa, Urambo'), t: t('Kila kitu kiko Kiswahili. Sikuwa na uzoefu wa kompyuta, lakini nilijifunza kwa siku moja tu.') },
          ].map((mt, i) => (
            <Ingia key={i} kuchelewa={(i % 3) * 0.08}>
              <div className="dl-kadi" style={{
                background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 18,
                padding: 24, height: '100%', boxSizing: 'border-box',
                display: 'flex', flexDirection: 'column',
              }}>
                <div style={{ color: K.dhahabu, fontSize: 14, letterSpacing: 2, marginBottom: 12 }}>★★★★★</div>
                <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.7, margin: '0 0 18px', flex: 1 }}>{mt.t}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, paddingTop: 14, borderTop: `1px solid ${K.laini}` }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: '50%', background: K.kijaniLaini,
                    color: K.kijani, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 900, fontSize: 15, flexShrink: 0,
                  }}>{mt.n[0]}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: K.nyeusi }}>{mt.n}</div>
                    <div style={{ fontSize: 11.5, color: '#98A2B3' }}>{mt.b}</div>
                  </div>
                </div>
              </div>
            </Ingia>
          ))}
        </div>
      </Sehemu>

      {/* ================= MASWALI ================= */}
      <Sehemu id="maswali" bg={K.laini} py={72}>
        <Kichwa juu="MASWALI" kuu={t('Una swali? Tuna jibu')} />
        <Ingia>
          <div style={{ maxWidth: 780, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              [t('DukaLangu ni nini hasa?'), t('Ni mfumo wa kusimamia biashara (POS) uliotengenezwa mahsusi kwa wafanyabiashara wa Tanzania. Unakusaidia kurekodi mauzo, kufuatilia bidhaa, kusimamia madeni, kudhibiti matumizi, na kupata ripoti za biashara yako — yote kutoka kwenye simu au kompyuta yako.')],
              [t('Je ninahitaji intaneti?'), t('Mfumo unafanya kazi hata bila intaneti. Unaweza kuuza, kuongeza bidhaa, na kurekodi madeni ukiwa offline. Data inahifadhiwa kwenye kifaa chako, na inapanda kwenye mtandao mara intaneti inaporudi. Hii inafaa sana kwa maeneo yenye mtandao dhaifu.')],
              [t('Naanza vipi? Ni ngumu?'), t('Ni rahisi sana. Jisajili kwa dakika mbili (jina la biashara, simu, email). Utapata majaribio ya bure. Kisha ongeza bidhaa zako — unaweza kuandika moja moja au kupakia Excel. Ukiwa tayari, anza kuuza. Tuna video za mafunzo pia.')],
              [t('Bei ni ngapi na nalipaje?'), t('Basic ni TZS 15,000 kwa mwezi (duka moja) na Premium ni TZS 25,000 (matawi mengi pamoja na vipengele vya ziada). Hakuna gharama ya kujiunga wala gharama za siri. Unalipa ndani ya mfumo wenyewe: bonyeza LIPA SASA, weka namba yako ya simu, kisha thibitisha kwa PIN. Mfumo unajifungua papo hapo bila kusubiri mtu.')],
              [t('Nikitaka kuacha, data yangu itakuwaje?'), t('Data yako ni yako. Unaweza kupakua ripoti zako (Excel au PDF) wakati wowote. Hakuna mkataba wa kukufunga — ukiacha kulipa, mfumo unafunga lakini data yako inabaki. Ukirudi, unaendelea ulipoishia.')],
              [t('Wafanyakazi na matawi mengi?'), t('Ndio. Unaweza kuongeza wafanyakazi na kuwapa ruhusa tofauti — mfanyakazi anauza lakini haoni faida yako. Unaona nani ameuza nini na lini, hii inadhibiti wizi. Kwa Premium, unaweza pia kusimamia matawi mengi na kuona mauzo ya kila tawi kwa pekee.')],
              [t('Naweza kufuatilia madeni?'), t('Ndio. Unarekodi mteja anayedaiwa, kiasi, na tarehe ya kulipa. Mfumo unakukumbusha nani anadaiwa na nani amechelewa. Unaweza pia kutuma SMS ya ukumbusho kwa mteja moja kwa moja.')],
              [t('Ni salama? Data yangu inalindwa?'), t('Ndio. Data yako inahifadhiwa kwenye seva salama yenye ulinzi wa kimataifa. Kila biashara ina data yake pekee — hakuna mtu mwingine anayeweza kuona mauzo yako. Tunahifadhi nakala kila siku.')],
              [t('Nikipata tatizo, nitasaidiwaje?'), t('Tuna msaada kwa simu na WhatsApp: +255 617 288 752. Pia kuna sehemu ya Tiketi ndani ya mfumo — andika tatizo lako, tutakujibu.')],
            ].map(([q, a], i) => <Swali key={i} q={q} a={a} />)}
          </div>
        </Ingia>
      </Sehemu>

      {/* ================= WITO ================= */}
      <div style={{
        background: `linear-gradient(135deg,${K.kijaniIvu},${K.kijani})`,
        padding: '68px 16px', textAlign: 'center', color: '#fff',
      }}>
        <Ingia>
          <h2 className="dl-kichwa" style={{
            fontSize: 'clamp(26px,3.6vw,40px)', fontWeight: 900,
            letterSpacing: -1.2, margin: '0 0 14px', lineHeight: 1.14,
          }}>{t('Anza mwaka 2027 ukijua')}<br />{t('biashara yako inasimama wapi')}</h2>
          <p style={{
            fontSize: 'clamp(14px,1.2vw,16.5px)', opacity: 0.86,
            maxWidth: 520, margin: '0 auto 28px', lineHeight: 1.65,
          }}>{t('Siku 5 bure. Hakuna kadi ya benki. Ukiacha, data yako inabaki yako.')}</p>
          <button className="dl-btn" onClick={bonyeza(onSignup)} style={{
            padding: '16px 36px', borderRadius: 14, border: 'none',
            background: K.dhahabu, color: K.nyeusi, fontWeight: 900, fontSize: 15.5,
            cursor: 'pointer', boxShadow: '0 14px 36px rgba(242,183,5,.4)',
          }}>{t('Anza bure sasa →')}</button>
        </Ingia>
      </div>

      {/* ================= CHINI ================= */}
      <footer style={{ background: K.nyeusi, color: '#9AA5A0', padding: '44px 16px 22px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(220px,100%),1fr))',
            gap: 26, marginBottom: 30,
          }}>
            <div>
              <img src="/logo.png" alt={t('Duka Langu')} style={{ height: 46, width: 'auto', marginBottom: 14 }} />
              <p style={{ fontSize: 12.5, lineHeight: 1.7, margin: 0 }}>{t('Mfumo wa kisasa wa POS unaowasaidia wajasiriamali Tanzania kuendesha biashara kwa ufanisi.')}</p>
            </div>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 900, color: '#fff', letterSpacing: 1.4, marginBottom: 13 }}>{t('WASILIANA NASI')}</div>
              <div style={{ fontSize: 12.5, lineHeight: 2 }}>
                <a href="https://wa.me/255628986770" target="_blank" rel="noreferrer" style={{ color: '#C2DED1', textDecoration: 'none' }}>💬 +255 628 986 770 (WhatsApp)</a><br />
                <a href="tel:+255628319789" style={{ color: '#C2DED1', textDecoration: 'none' }}>📞 +255 628 319 789</a><br />
                <a href="mailto:dukalangusupport@gmail.com" style={{ color: '#C2DED1', textDecoration: 'none' }}>📧 dukalangusupport@gmail.com</a>
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 900, color: '#fff', letterSpacing: 1.4, marginBottom: 13 }}>{t('JIUNGE NASI')}</div>
              <div style={{ fontSize: 12.5, lineHeight: 2 }}>
                <span style={{ cursor: 'pointer' }} onClick={onLogin}>🔐 {t('Ingia')}</span><br />
                <span style={{ cursor: 'pointer' }} onClick={onSignup}>🚀 {t('Jisajili')}</span><br />
                <span style={{ cursor: 'pointer' }} onClick={onDemo}>👁️ Demo</span>
              </div>
            </div>
          </div>
          <div style={{ borderTop: '1px solid #3A4A42', paddingTop: 20, textAlign: 'center', fontSize: 11.5 }}>
            © 2027 Duka Langu — Tanzania 🇹🇿
          </div>
        </div>
      </footer>
    </div>
  );
}

// ---------- swali linalofunguka ----------
function Swali({ q, a }) {
  const [wazi, setWazi] = useState(false);
  return (
    <div style={{
      border: `1px solid ${K.mstari}`, borderRadius: 14, overflow: 'hidden',
      background: '#fff', transition: 'all .2s',
    }}>
      <button onClick={() => setWazi(!wazi)} style={{
        width: '100%', padding: '16px 19px', background: 'none', border: 'none',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        gap: 12, cursor: 'pointer', textAlign: 'left',
      }}>
        <span style={{ fontSize: 14.5, fontWeight: 800, color: K.nyeusi, flex: 1 }}>{q}</span>
        <span style={{
          width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
          background: wazi ? K.kijani : K.laini, color: wazi ? '#fff' : '#98A2B3',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, fontWeight: 900,
          transform: wazi ? 'rotate(45deg)' : 'none', transition: 'all .2s',
        }}>+</span>
      </button>
      {wazi && <div style={{
        padding: '0 19px 17px', fontSize: 13.5, color: '#475569', lineHeight: 1.75,
      }}>{a}</div>}
    </div>
  );
}
