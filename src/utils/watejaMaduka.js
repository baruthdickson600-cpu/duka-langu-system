// ============================================================
// watejaMaduka.js — mteja wa kawaida dhidi ya mteja-duka (jumla)
//
// JINA: si `wateja.js`. Faili hiyo ina HALI YA MTEJA WA
// DUKALANGU (trial, analipa, ameondoka). Hii ni kuhusu wateja
// WA DUKA LENYEWE — nani anunuaye kwa jumla.
//
// TATIZO LINALOTATULIWA:
//   Pharmacy inauza kwa watu (rejareja) NA kwa maduka mengine
//   (jumla). Muuzaji alipaswa kukumbuka mwenyewe kubonyeza
//   "jumla" kila mara duka linaponunua — akisahau, duka
//   linalipishwa bei ya rejareja. Hiyo ni hasara ya mteja au
//   aibu ya kurudisha pesa.
//
//   Sasa mteja anawekwa alama ya 'duka' MARA MOJA, na bei ya
//   jumla inakuja yenyewe kila anaponunua.
//
// MUHIMU: bei haipandi yenyewe kamwe. Mteja-duka kwa bidhaa
// isiyo na bei ya jumla anarudi kwenye rejareja — hatulipishi
// zaidi ya bei iliyoandikwa.
// ============================================================

export const AINA_ZA_WATEJA = [
  { value: 'mtu',  label: 'Mtu binafsi',     ikoni: '👤' },
  { value: 'duka', label: 'Duka / biashara', ikoni: '🏪' },
];

/** Je mteja huyu ni duka (mnunuzi wa jumla)? */
export function niDuka(mteja) {
  return String(mteja?.customer_type || '').toLowerCase() === 'duka';
}

/** Ikoni na jina la aina ya mteja, kwa kuonyesha. */
export function alamaYaMteja(mteja) {
  const a = AINA_ZA_WATEJA.find(x => x.value === (mteja?.customer_type || 'mtu'));
  return a || AINA_ZA_WATEJA[0];
}

/**
 * Je bei ya jumla itumike kwa bidhaa hii?
 *
 * Sababu tatu zinazoweza kuwasha jumla:
 *   'mteja' — mteja ni duka (haijalishi kiasi)
 *   'kiasi' — amenunua kiasi kinachofikia kiwango cha jumla
 *   'mkono' — muuzaji amebonyeza mwenyewe
 *
 * @returns {{tumia:boolean, sababu:string|null}}
 */
export function jumlaItumike({ bidhaa, mteja, kiasi = 1, mkono = false } = {}) {
  // Bila bei ya jumla kwenye bidhaa, hakuna cha kuamua.
  const beiJumla = Number(bidhaa?.wholesale_price);
  if (!beiJumla || !isFinite(beiJumla) || beiJumla <= 0) {
    return { tumia: false, sababu: null };
  }
  if (mkono) return { tumia: true, sababu: 'mkono' };
  if (niDuka(mteja)) return { tumia: true, sababu: 'mteja' };

  const kiwango = Number(bidhaa?.wholesale_min_qty);
  if (kiwango > 0 && Number(kiasi) >= kiwango) {
    return { tumia: true, sababu: 'kiasi' };
  }
  return { tumia: false, sababu: null };
}

/**
 * Bei halisi ya kumlipisha mteja.
 *
 * Bei ya jumla ikiwa JUU ya bei ya rejareja, tunatumia rejareja.
 * Hiyo ni kosa la kuandika bei, na mteja-duka hapaswi kuadhibiwa
 * kwa kosa la mmiliki.
 */
export function beiYaMteja({ bidhaa, mteja, kiasi = 1, mkono = false } = {}) {
  const rejareja = Number(bidhaa?.sell_price) || 0;
  const { tumia, sababu } = jumlaItumike({ bidhaa, mteja, kiasi, mkono });
  if (!tumia) return { bei: rejareja, aina: 'rejareja', sababu: null };

  const jumla = Number(bidhaa?.wholesale_price) || 0;
  if (jumla > rejareja && rejareja > 0) {
    return { bei: rejareja, aina: 'rejareja', sababu: 'jumla-juu' };
  }
  return { bei: jumla, aina: 'jumla', sababu };
}

/** Maelezo mafupi ya KWA NINI bei hii imechaguliwa. */
export function sababuKwaManeno(sababu) {
  switch (sababu) {
    case 'mteja':     return 'Mteja ni duka — bei ya jumla';
    case 'kiasi':     return 'Kiasi kimefikia kiwango cha jumla';
    case 'mkono':     return 'Umechagua bei ya jumla';
    case 'jumla-juu': return 'Bei ya jumla ipo juu ya rejareja — imetumika rejareja';
    default:          return '';
  }
}

/** Maduka pekee kati ya wateja — kwa ripoti za mauzo ya jumla. */
export function madukaPekee(wateja = []) {
  return (wateja || []).filter(niDuka);
}

/**
 * Oda zilizotoka kwa maduka.
 * Inalinganisha kwa customer_id; oda bila mteja aliyesajiliwa
 * haihesabiwi kama ya duka hata kama jina linafanana.
 */
export function odaZaMaduka(oda = [], wateja = []) {
  const vitambulisho = new Set(madukaPekee(wateja).map(c => String(c.id)));
  return (oda || []).filter(o => o?.customer_id && vitambulisho.has(String(o.customer_id)));
}

export default {
  AINA_ZA_WATEJA, niDuka, alamaYaMteja, jumlaItumike,
  beiYaMteja, sababuKwaManeno, madukaPekee, odaZaMaduka,
};
