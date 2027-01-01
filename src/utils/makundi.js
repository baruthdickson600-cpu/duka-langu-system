// ============================================================
// makundi.js — makundi ya bidhaa (batches) na muda wa kuisha
//
// KWA NINI JEDWALI JIPYA, SI SAFU MOJA KWENYE BIDHAA:
//   Paracetamol ile ile inaingia mara nyingi. Kundi la Machi
//   linaisha Juni 2028; la Julai linaisha Desemba 2029. Zote ni
//   bidhaa MOJA kwenye mfumo. Tarehe moja haiwezi kuwakilisha
//   zote, na TMDA inahitaji namba ya batch kwa kurudisha dawa.
//
// FEFO — First Expired, First Out
//   Linaloisha kwanza linauzwa kwanza. SI FIFO (lililoingia
//   kwanza): kundi lililoingia jana linaweza kuisha kabla ya
//   lililoingia mwaka jana. Kwa dawa, tarehe ndiyo inayoamua.
//
// MAKUNDI NI NYONGEZA, SI BADALA
//   `products.quantity` inabaki kuwa jumla rasmi. Makundi
//   yanaeleza jumla hiyo imekaaje. Duka lisilotumia makundi
//   linafanya kazi kama zamani — hakuna kinachovunjika.
// ============================================================

export const SIKU_ZA_ONYO = [90, 60, 30];

export const HALI = {
  imeisha:     { id: 'imeisha',     lebo: 'Imeisha muda',       rangi: '#C2412D', uzito: 0 },
  siku30:      { id: 'siku30',      lebo: 'Inaisha ndani ya siku 30', rangi: '#DC2626', uzito: 1 },
  siku60:      { id: 'siku60',      lebo: 'Inaisha ndani ya siku 60', rangi: '#EA580C', uzito: 2 },
  siku90:      { id: 'siku90',      lebo: 'Inaisha ndani ya siku 90', rangi: '#B45309', uzito: 3 },
  salama:      { id: 'salama',      lebo: 'Salama',             rangi: '#0A6E47', uzito: 4 },
  hakuna:      { id: 'hakuna',      lebo: 'Hakuna tarehe',      rangi: '#98A2B3', uzito: 5 },
};

/**
 * Siku zilizobaki hadi kuisha. Hasi = imeshaisha.
 *
 * Inahesabu SIKU ZA KALENDA, si saa. "Inaisha baada ya siku 30"
 * inamaanisha tarehe, si saa 720. Muuzaji anayeangalia saa 2
 * asubuhi na mwenzake saa 10 jioni waone namba ile ile.
 */
export function sikuHadiKuisha(tarehe, sasa = Date.now(), saaZaEneo = 3) {
  if (!tarehe) return null;
  const mwisho = String(tarehe).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mwisho)) return null;
  const a = Date.parse(mwisho + 'T00:00:00Z');
  if (!isFinite(a)) return null;
  // Siku ya leo kwa saa za eneo (Tanzania ni UTC+3)
  const leo = new Date(sasa + saaZaEneo * 3600000).toISOString().slice(0, 10);
  const b = Date.parse(leo + 'T00:00:00Z');
  return Math.round((a - b) / 86400000);
}

/** Hali ya kundi kulingana na tarehe yake. */
export function haliYaKundi(tarehe, sasa = Date.now()) {
  const n = sikuHadiKuisha(tarehe, sasa);
  if (n === null) return HALI.hakuna;
  if (n < 0) return HALI.imeisha;
  if (n <= 30) return HALI.siku30;
  if (n <= 60) return HALI.siku60;
  if (n <= 90) return HALI.siku90;
  return HALI.salama;
}

/**
 * Panga makundi kwa FEFO: linaloisha kwanza mbele.
 * Lisilo na tarehe linakuja mwisho — hatujui lini linaisha,
 * kwa hiyo hatuwezi kusema linapaswa kuuzwa kwanza.
 */
export function pangaFEFO(makundi = []) {
  return [...makundi].sort((a, b) => {
    const ta = a?.expiry_date || null, tb = b?.expiry_date || null;
    if (ta && tb) return String(ta).localeCompare(String(tb));
    if (ta) return -1;
    if (tb) return 1;
    // Yote hayana tarehe — lililoingia kwanza linatoka kwanza
    return String(a?.created_at || '').localeCompare(String(b?.created_at || ''));
  });
}

/** Jumla ya kiasi kwenye makundi. */
export function jumlaYaMakundi(makundi = []) {
  return makundi.reduce((n, k) => n + (Number(k?.quantity) || 0), 0);
}

/**
 * Gawa kiasi kinachouzwa kwenye makundi, FEFO.
 *
 * Hairuhusu kuuza kundi lililoisha muda: linarukwa, na sababu
 * inarudishwa. Muuzaji anayetaka kuliuza lazima aliondoe kwanza
 * kwa makusudi — si kwa bahati mbaya wakati wa mauzo ya haraka.
 *
 * @returns {{mgao:Array, iliyobaki:number, sababu:string|null}}
 */
export function gawaKwaFEFO({ makundi = [], kiasi = 0, sasa = Date.now(), ruhusuZilizoisha = false }) {
  const n = Number(kiasi) || 0;
  if (n <= 0) return { mgao: [], iliyobaki: 0, sababu: null };

  const mgao = [];
  let bado = n;
  let kunaZilizoisha = false;

  for (const k of pangaFEFO(makundi)) {
    if (bado <= 0) break;
    const ndani = Number(k?.quantity) || 0;
    if (ndani <= 0) continue;

    if (!ruhusuZilizoisha && haliYaKundi(k?.expiry_date, sasa).id === 'imeisha') {
      kunaZilizoisha = true;
      continue;
    }

    const chukua = Math.min(bado, ndani);
    mgao.push({
      batch_id: k.id,
      batch_no: k.batch_no || null,
      expiry_date: k.expiry_date || null,
      kiasi: chukua,
      kilichobaki: ndani - chukua,
    });
    bado -= chukua;
  }

  let sababu = null;
  if (bado > 0) {
    sababu = kunaZilizoisha
      ? 'stock-iliyobaki-imeisha-muda'
      : 'stock-haitoshi-kwenye-makundi';
  }
  return { mgao, iliyobaki: bado, sababu };
}

/**
 * Muhtasari wa bidhaa moja: hali mbaya zaidi kati ya makundi
 * yake, na kiasi kilicho hatarini.
 */
export function muhtasariWaBidhaa({ makundi = [], sasa = Date.now() }) {
  const hai = makundi.filter(k => (Number(k?.quantity) || 0) > 0);
  if (!hai.length) {
    return { hali: HALI.hakuna, jumla: 0, zilizoisha: 0, zinazokaribia: 0, karibuZaidi: null };
  }
  let mbaya = HALI.salama, karibu = null;
  let zilizoisha = 0, zinazokaribia = 0;

  for (const k of hai) {
    const h = haliYaKundi(k.expiry_date, sasa);
    const idadi = Number(k.quantity) || 0;
    if (h.uzito < mbaya.uzito) mbaya = h;
    if (h.id === 'imeisha') zilizoisha += idadi;
    else if (h.id === 'siku30' || h.id === 'siku60' || h.id === 'siku90') zinazokaribia += idadi;
    if (k.expiry_date && (!karibu || String(k.expiry_date) < String(karibu))) karibu = k.expiry_date;
  }
  // Makundi yote yasiyo na tarehe: hali ni 'hakuna', si 'salama'
  if (hai.every(k => !k.expiry_date)) mbaya = HALI.hakuna;

  return {
    hali: mbaya,
    jumla: jumlaYaMakundi(hai),
    zilizoisha,
    zinazokaribia,
    karibuZaidi: karibu,
  };
}

/**
 * Orodha ya onyo kwa duka zima: bidhaa zenye makundi
 * yanayoisha au yaliyoisha, pamoja na thamani iliyo hatarini.
 */
export function onyoLaKuisha({ bidhaa = [], makundi = [], sasa = Date.now(), sikuZaMbali = 90 }) {
  const kwaBidhaa = new Map();
  for (const k of makundi) {
    const id = String(k?.product_id || '');
    if (!id) continue;
    if (!kwaBidhaa.has(id)) kwaBidhaa.set(id, []);
    kwaBidhaa.get(id).push(k);
  }

  const safu = [];
  let thamaniIliyoisha = 0, thamaniInayokaribia = 0;

  for (const b of bidhaa) {
    const yake = kwaBidhaa.get(String(b?.id)) || [];
    for (const k of yake) {
      const idadi = Number(k?.quantity) || 0;
      if (idadi <= 0) continue;
      const siku = sikuHadiKuisha(k.expiry_date, sasa);
      if (siku === null || siku > sikuZaMbali) continue;

      const h = haliYaKundi(k.expiry_date, sasa);
      // Bei ya kununua ndiyo hasara halisi, si ya kuuza.
      const bei = Number(k.buy_price) || Number(b.buy_price) || 0;
      const thamani = bei * idadi;
      if (h.id === 'imeisha') thamaniIliyoisha += thamani;
      else thamaniInayokaribia += thamani;

      safu.push({
        batch_id: k.id,
        product_id: b.id,
        jina: b.name || '—',
        batch_no: k.batch_no || null,
        expiry_date: k.expiry_date,
        siku,
        kiasi: idadi,
        kipimo: b.unit || '',
        thamani,
        hali: h,
      });
    }
  }

  safu.sort((a, b) => a.siku - b.siku || a.jina.localeCompare(b.jina));
  return {
    safu,
    zilizoisha: safu.filter(x => x.hali.id === 'imeisha').length,
    zinazokaribia: safu.filter(x => x.hali.id !== 'imeisha').length,
    thamaniIliyoisha: Math.round(thamaniIliyoisha),
    thamaniInayokaribia: Math.round(thamaniInayokaribia),
  };
}

/** Je bidhaa hii inahitaji makundi? (pharmacy, agrovet, chakula) */
export const AINA_ZENYE_MUDA = ['pharmacy', 'agrovet', 'restaurant', 'retail'];

export function inahitajiMakundi(ainaYaBiashara) {
  return AINA_ZENYE_MUDA.includes(String(ainaYaBiashara || '').toLowerCase());
}

export default {
  sikuHadiKuisha, haliYaKundi, pangaFEFO, jumlaYaMakundi, gawaKwaFEFO,
  muhtasariWaBidhaa, onyoLaKuisha, inahitajiMakundi, HALI, SIKU_ZA_ONYO,
};
