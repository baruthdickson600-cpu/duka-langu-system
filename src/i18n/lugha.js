// ============================================================
// lugha.js — injini ya lugha mbili (Kiswahili / English)
//
// UAMUZI MKUBWA: UFUNGUO NI KISWAHILI CHENYEWE
//
//   t('Ongeza siku')  ->  'Add days'   (English)
//                     ->  'Ongeza siku' (Kiswahili)
//
//   Badala ya funguo za kubuni kama t('subscription.extend').
//
//   KWA NINI:
//   1. Mfumo una maandishi zaidi ya 2,400. Kwa funguo za kubuni,
//      kila kimoja kingehitaji jina jipya — na jina likikosewa,
//      mtumiaji angeona "subscription.extend" kwenye skrini.
//   2. Hapa tafsiri ikikosekana, inayoonekana ni KISWAHILI —
//      yaani mfumo unabaki kama ulivyo sasa. Hakuna skrini
//      inayovunjika wakati tunaendelea kutafsiri.
//   3. Tunaweza kutafsiri kidogo kidogo bila kugusa kila faili
//      kwa mpigo mmoja.
//
// KUWEKA MAANDISHI YENYE NAMBA NDANI:
//   t('Siku {n} zimebaki', {n: 12})  ->  'Siku 12 zimebaki'
// ============================================================

import { EN } from './en';

export const LUGHA = {
  sw: { id: 'sw', jina: 'Kiswahili', bendera: '🇹🇿', fupi: 'SW' },
  en: { id: 'en', jina: 'English', bendera: '🇬🇧', fupi: 'EN' },
};

export const UFUNGUO = 'dl_lugha';
export const CHAGUOMSINGI = 'sw';

/** Lugha halali pekee. Chochote kingine kinarudi Kiswahili. */
export function sanifishaLugha(l) {
  const x = String(l || '').toLowerCase().slice(0, 2);
  return LUGHA[x] ? x : CHAGUOMSINGI;
}

/** Soma lugha iliyohifadhiwa kwenye kifaa. */
export function lughaIliyohifadhiwa() {
  try {
    const v = localStorage.getItem(UFUNGUO);
    if (v) return sanifishaLugha(v);
  } catch {}
  return CHAGUOMSINGI;
}

export function hifadhiLugha(l) {
  const x = sanifishaLugha(l);
  try { localStorage.setItem(UFUNGUO, x); } catch {}
  return x;
}

/**
 * Weka namba na maneno ndani ya maandishi.
 * 'Siku {n} zimebaki' + {n:12} -> 'Siku 12 zimebaki'
 */
export function jaza(maandishi, vigezo) {
  if (!vigezo || typeof maandishi !== 'string') return maandishi;
  return maandishi.replace(/\{(\w+)\}/g, (nzima, k) =>
    Object.prototype.hasOwnProperty.call(vigezo, k) ? String(vigezo[k]) : nzima
  );
}

/**
 * Tafsiri.
 * @param {string} maandishi — Kiswahili (ndiyo ufunguo)
 * @param {string} lugha     — 'sw' au 'en'
 * @param {object} vigezo    — {n: 12}
 */
export function tafsiri(maandishi, lugha, vigezo) {
  if (typeof maandishi !== 'string' || !maandishi) return maandishi;
  if (sanifishaLugha(lugha) === 'sw') return jaza(maandishi, vigezo);

  const moja = EN[maandishi];
  if (moja !== undefined) return jaza(moja, vigezo);

  // Maandishi mengi yana alama mwanzoni au mwishoni
  // ('📦 Bidhaa', 'Bidhaa:', 'Bidhaa →'). Tunaziondoa, tukatafsiri
  // kiini, kisha tunazirudisha — badala ya kuingiza kila umbo
  // kwenye kamusi.
  // Tunaondoa alama zisizo herufi mwanzoni na mwishoni, kisha
  // tunatafuta kiini. Hii ni rahisi kuliko regex moja ndefu na
  // inashughulikia emoji (ambazo ni herufi mbili kwa JS).
  const ALAMA = /[\p{L}\p{N}]/u;
  let a = 0, b = maandishi.length;
  while (a < b && !ALAMA.test(maandishi[a])) a++;
  while (b > a && !ALAMA.test(maandishi[b - 1])) b--;
  if (a > 0 || b < maandishi.length) {
    const kiini = maandishi.slice(a, b);
    if (kiini && EN[kiini] !== undefined) {
      return jaza(maandishi.slice(0, a) + EN[kiini] + maandishi.slice(b), vigezo);
    }
  }

  // Haijatafsiriwa bado — onyesha Kiswahili. Mfumo hauvunjiki.
  return jaza(maandishi, vigezo);
}

/** Maandishi ambayo bado hayajatafsiriwa (kwa kuripoti maendeleo). */
export function hayajatafsiriwa(orodha) {
  return (orodha || []).filter(x => EN[x] === undefined);
}

export default { tafsiri, jaza, sanifishaLugha, lughaIliyohifadhiwa, hifadhiLugha, LUGHA };
