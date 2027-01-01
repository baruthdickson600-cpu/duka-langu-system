// ============================================================
// OfaYaMwaka.jsx — kupokea siku 5 za zawadi za mwaka 2027
//
// JINSI INAVYOFANYA KAZI:
//   1. Kwenye skrini ya 2027 (kabla ya kuingia), mteja anabonyeza
//      t('Ingia kwenye duka langu'). Tunaweka alama kwenye kifaa.
//   2. Akishaingia, sehemu hii inaona alama na kuomba ofa.
//   3. Seva inathibitisha tokeni yake, inatoa siku 5, inatuma SMS.
//   4. Tunamwonyesha, na alama inafutwa.
//
// KWA NINI ALAMA INAFUTWA KABLA YA JIBU KURUDI:
//   Kama mtandao ukikatika baada ya seva kutoa siku lakini kabla
//   jibu halijafika, hatutaki aombe tena bila kujua. Seva nayo
//   inakataa mara ya pili, lakini kufuta mapema kunaondoa
//   maombi yasiyo na maana.
//
//   Akikosa kwa sababu ya mtandao, bado anaweza kurudi kwenye
//   ukurasa wa mwanzo na kubonyeza tena — seva itamwambia
//   "umeshapata".
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import { useLugha } from '../context/LughaContext';
import { supabase } from '../config/supabase';
import { mlioWaDhahabu } from '../utils/sauti';

export const ALAMA_YA_OFA = 'dl_ofa_2027_omba';
export const ALAMA_IMESHAFANYIKA = 'dl_ofa_2027_imeshafanyika';

// Seva ikikaa kimya, hatusubiri milele. Baada ya hapa tunaacha
// na kumpa mtumiaji njia ya kuendelea.
export const MUDA_WA_KUSUBIRI = 15000;

/** Inaitwa na skrini ya 2027 kabla mtumiaji hajaingia. */
export function wekaAlamaYaOfa() {
  // Aliyeshapata ofa hapewi tena. Hii ndiyo sababu kitufe
  // kinaweka alama tu kama bado hajashughulikiwa.
  try {
    if (localStorage.getItem(ALAMA_IMESHAFANYIKA) === '1') return false;
    localStorage.setItem(ALAMA_YA_OFA, '1');
    return true;
  } catch { return false; }
}

/** Ofa imeshughulikiwa kwenye kifaa hiki — isiulizwe tena. */
export function imeshafanyika() {
  try { return localStorage.getItem(ALAMA_IMESHAFANYIKA) === '1'; } catch { return false; }
}

// Majibu haya ni ya MWISHO: hakuna maana ya kuuliza tena.
export const SABABU_ZA_MWISHO = ['ameshachukua', 'mfanyakazi', 'hakuna-duka'];

export function niJibuLaMwisho(sababu) {
  return SABABU_ZA_MWISHO.includes(String(sababu || ''));
}

export function wekaImeshafanyika() {
  try {
    localStorage.setItem(ALAMA_IMESHAFANYIKA, '1');
    localStorage.removeItem(ALAMA_YA_OFA);
  } catch {}
}

export default function OfaYaMwaka({ user }) {
  const { t } = useLugha();
  const [hali, setHali] = useState(null);   // null | 'inaomba' | 'imefanikiwa' | 'imeshindwa'
  const [data, setData] = useState(null);
  const imeombwa = useRef(false);

  useEffect(() => {
    if (!user || imeombwa.current) return;

    // Ameshashughulikiwa kwenye kifaa hiki — hatumsumbui tena.
    if (imeshafanyika()) {
      try { localStorage.removeItem(ALAMA_YA_OFA); } catch {}
      return;
    }

    let anataka = false;
    try { anataka = localStorage.getItem(ALAMA_YA_OFA) === '1'; } catch {}
    if (!anataka) return;

    imeombwa.current = true;
    // Futa mapema: ombi lisirudiwe bila kujua kama mtandao ukikatika.
    try { localStorage.removeItem(ALAMA_YA_OFA); } catch {}

    let hai = true;

    // MLINZI WA MUDA
    // Bila huu, seva ikikaa kimya mtumiaji anabaki akiangalia
    // "Tunaandaa zawadi yako…" milele, na hawezi kutumia mfumo.
    const mzuiaji = new AbortController();
    const mlinzi = setTimeout(() => {
      try { mzuiaji.abort(); } catch {}
      if (!hai) return;
      setData({ error: t('Imechukua muda mrefu. Jaribu tena baadaye.') });
      setHali('imeshindwa');
    }, MUDA_WA_KUSUBIRI);

    (async () => {
      setHali('inaomba');
      try {
        let tokeni = '';
        try {
          const { data: s } = await supabase.auth.getSession();
          tokeni = s?.session?.access_token || '';
        } catch {}

        const res = await fetch('/api/send-sms', {
          method: 'POST',
          signal: mzuiaji.signal,
          headers: {
            'Content-Type': 'application/json',
            ...(tokeni ? { Authorization: 'Bearer ' + tokeni } : {}),
          },
          body: JSON.stringify({ action: 'ofa_2027' }),
        });
        const j = await res.json().catch(() => ({}));
        clearTimeout(mlinzi);
        if (!hai) return;

        if (j?.ok) {
          wekaImeshafanyika();
          setData(j); setHali('imefanikiwa'); mlioWaDhahabu();
        } else {
          // 'ameshachukua' nayo ni jibu la mwisho — asiulizwe tena.
          if (niJibuLaMwisho(j?.sababu)) wekaImeshafanyika();
          setData(j); setHali('imeshindwa');
        }
      } catch (e) {
        clearTimeout(mlinzi);
        if (!hai) return;
        // AbortError inashughulikiwa na mlinzi yenyewe
        if (e?.name === 'AbortError') return;
        setData({ error: t('Mtandao umekatika. Jaribu tena baadaye.') });
        setHali('imeshindwa');
      }
    })();

    return () => { hai = false; clearTimeout(mlinzi); try { mzuiaji.abort(); } catch {} };
  }, [user, t]);

  // Kufunga kwa Esc — kila hali, pamoja na 'inaomba'.
  useEffect(() => {
    if (!hali) return;
    const k = e => { if (e.key === 'Escape') { setHali(null); setData(null); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [hali]);

  if (!hali) return null;

  const funga = () => { setHali(null); setData(null); };

  return (
    <div
      onClick={funga}
      style={{
        position: 'fixed', inset: 0, zIndex: 9500,
        background: 'rgba(2,26,15,.72)', backdropFilter: 'blur(5px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-label={t('Ofa ya mwaka mpya')}
        style={{
          position: 'relative',
          width: '100%', maxWidth: 380, borderRadius: 24, overflow: 'hidden',
          background: '#fff', boxShadow: '0 30px 80px rgba(0,0,0,.4)',
          fontFamily: 'Inter,system-ui,sans-serif', textAlign: 'center',
        }}
      >
        {/* Kitufe cha kufunga kipo KILA WAKATI, pamoja na wakati
            wa kusubiri. Mtumiaji asikwame kwenye skrini isiyoisha. */}
        <button
          onClick={funga}
          aria-label={t('Funga')}
          style={{
            position: 'absolute', top: 12, right: 12, zIndex: 2,
            width: 32, height: 32, borderRadius: '50%', cursor: 'pointer',
            background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.3)',
            color: '#fff', fontSize: 17, lineHeight: 1, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >×</button>
        <div style={{
          background: 'linear-gradient(140deg,#0B5436,#05351F)',
          padding: '30px 24px 26px', color: '#fff',
        }}>
          {hali === 'inaomba' && (
            <>
              <div style={{ fontSize: 34, marginBottom: 10 }}>⏳</div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{t('Tunaandaa zawadi yako…')}</div>
              <div style={{ fontSize: 12.5, opacity: .72, marginTop: 9, lineHeight: 1.5 }}>
                {t('Unaweza kufunga na kuendelea kutumia mfumo.')}
              </div>
            </>
          )}

          {hali === 'imefanikiwa' && (
            <>
              <div style={{
                fontSize: 54, fontWeight: 900, color: '#F2B705', lineHeight: 1,
                letterSpacing: -2, fontFamily: 'Outfit,Inter,system-ui,sans-serif',
              }}>+{data?.siku ?? 5}</div>
              <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 2, color: '#F2B705', marginTop: 6 }}>{t('SIKU ZA ZAWADI')}</div>
              <div style={{ fontSize: 14.5, opacity: 0.84, marginTop: 14, lineHeight: 1.6 }}>{t('Heri ya mwaka mpya 2027.')}<br />{t('Zimeongezwa juu ya ulizolipia.')}</div>
            </>
          )}

          {hali === 'imeshindwa' && (
            <>
              <div style={{ fontSize: 34, marginBottom: 10 }}>
                {data?.sababu === 'ameshachukua' ? '✅' : '⚠️'}
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 800, lineHeight: 1.5 }}>
                {data?.error || t('Hatukuweza kutoa ofa sasa hivi.')}
              </div>
            </>
          )}
        </div>

        {hali !== 'inaomba' && (
          <div style={{ padding: '20px 24px 24px' }}>
            {hali === 'imefanikiwa' && (
              <>
                {typeof data?.sikuZote === 'number' && data.sikuZote > 0 && (
                  <div style={{
                    background: '#E6F2EC', border: '1px solid #C2DED1', borderRadius: 13,
                    padding: '12px 14px', fontSize: 13.5, color: '#06502F', fontWeight: 800,
                    marginBottom: 12,
                  }}>
                    Sasa una siku {data.sikuZote} za kutumia mfumo.
                  </div>
                )}
                <div style={{ fontSize: 12.5, color: '#5C6A62', lineHeight: 1.6, marginBottom: 16 }}>
                  {data?.sms === 'imetumwa'
                    ? t('Tumekutumia SMS ya uthibitisho.')
                    : data?.sms === 'hana-simu'
                      ? t('Hatuna namba yako sahihi, kwa hiyo hatukutuma SMS. Ongeza kwenye Mipangilio.')
                      : t('SMS haikuweza kutumwa, lakini siku zako zimeshaingia.')}
                </div>
              </>
            )}

            <button
              onClick={funga}
              style={{
                width: '100%', padding: 14, borderRadius: 13, border: 'none',
                cursor: 'pointer', fontWeight: 900, fontSize: 14.5,
                background: hali === 'imefanikiwa' ? '#F2B705' : '#F6F8F7',
                color: '#17231D',
              }}
            >{hali === 'imefanikiwa' ? t('Asante, endelea →') : t('Sawa')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
