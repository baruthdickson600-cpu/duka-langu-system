// ============================================================
// LughaContext.jsx — lugha ya mfumo mzima
//
// MATUMIZI:
//   const {t, lugha, wekaLugha} = useLugha();
//   <h1>{t('Karibu tena')}</h1>
//   <p>{t('Siku {n} zimebaki', {n: 12})}</p>
//
// Ufunguo ni Kiswahili chenyewe — tafsiri ikikosekana,
// Kiswahili kinaonekana. Ona src/i18n/lugha.js.
// ============================================================
import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { tafsiri, lughaIliyohifadhiwa, hifadhiLugha, sanifishaLugha, LUGHA } from '../i18n/lugha';

const Ctx = createContext(null);

export function LughaProvider({ children }) {
  const [lugha, setLughaHali] = useState(() => lughaIliyohifadhiwa());

  const wekaLugha = useCallback((mpya) => {
    const x = hifadhiLugha(mpya);
    setLughaHali(x);
    return x;
  }, []);

  const badilisha = useCallback(() => {
    setLughaHali(sasa => hifadhiLugha(sasa === 'sw' ? 'en' : 'sw'));
  }, []);

  // Husaidia screen readers na spell-check kujua lugha ya ukurasa.
  useEffect(() => {
    try { document.documentElement.lang = lugha; } catch {}
  }, [lugha]);

  const t = useCallback((maandishi, vigezo) => tafsiri(maandishi, lugha, vigezo), [lugha]);

  const thamani = useMemo(() => ({
    t, lugha, wekaLugha, badilisha,
    niKiingereza: lugha === 'en',
    lughaZote: LUGHA,
  }), [t, lugha, wekaLugha, badilisha]);

  return <Ctx.Provider value={thamani}>{children}</Ctx.Provider>;
}

/**
 * Hook ya lugha.
 *
 * Ikitumika nje ya LughaProvider (mfano kwenye jaribio au
 * kipengele kilichopandishwa peke yake), inarudisha Kiswahili
 * badala ya kuanguka. Kipengele kimoja kilichosahaulika
 * kisivunje mfumo mzima.
 */
export function useLugha() {
  const c = useContext(Ctx);
  if (c) return c;
  return {
    t: (m, v) => tafsiri(m, 'sw', v),
    lugha: 'sw',
    wekaLugha: () => 'sw',
    badilisha: () => {},
    niKiingereza: false,
    lughaZote: LUGHA,
  };
}

export { sanifishaLugha };
export default LughaProvider;
