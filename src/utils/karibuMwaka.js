// ============================================================
// karibuMwaka.js — maamuzi ya skrini ya "Karibu Mwaka"
//
// Yametenganishwa na React kwa makusudi: haya ndiyo yanayoweza
// kukosewa (tarehe, kumbukumbu, mnato), na hapa yanaweza
// kujaribiwa bila kivinjari.
// ============================================================

export const MWAKA_MPYA = 2027;
export const UFUNGUO = 'dl_karibu_2027';

// Inaonekana kuanzia usiku wa kuamkia Mosi Januari hadi tarehe 15.
// Baada ya hapo haina maana — mwaka si mpya tena.
export const KUANZIA = Date.UTC(2026, 11, 31, 0, 0, 0);   // 31 Des 2026
export const KUISHIA = Date.UTC(2027, 0, 15, 23, 59, 59); // 15 Jan 2027

/**
 * Je skrini ionekane?
 * @param {object} p
 * @param {number} p.sasa        — muda wa sasa (ms)
 * @param {string|null} p.alama  — kilichohifadhiwa kwenye localStorage
 * @param {boolean} p.mnatoUmezimwa — mtumiaji amezuia mnato (si sababu ya kuficha)
 * @param {boolean} p.ameingia   — tayari yupo ndani ya mfumo
 */
export function ionekane({ sasa, alama = null, ameingia = false } = {}) {
  if (ameingia) return false;              // si skrini ya kuingilia kazini
  if (alama === '1') return false;         // ameshaiona kwenye kifaa hiki
  if (typeof sasa !== 'number' || !isFinite(sasa)) return false;
  return sasa >= KUANZIA && sasa <= KUISHIA;
}

/**
 * Nyakati za mnato, kwa milisekunde tangu skrini ifunguke.
 * Mtumiaji aliyezima mnato anapata hatua zile zile lakini
 * mara moja — haoni kitu kikiruka wala fataki.
 */
export function ratiba(mnatoUmezimwa = false) {
  if (mnatoUmezimwa) {
    return { zungusha: 0, fataki: null, maandishi: 0, fatakiZaidi: null };
  }
  return {
    zungusha: 500,        // 2026 -> 2027
    fataki: 1100,         // mpasuko wa kwanza + vipeperushi
    maandishi: 1500,      // "Karibu Mwaka 2027" na vitufe
    fatakiZaidi: 1600,    // kila baada ya hapa
  };
}

/** Tarakimu za odometa: [ilivyo, inavyokuwa] kila moja. */
export function tarakimu(kutoka = MWAKA_MPYA - 1, kwenda = MWAKA_MPYA) {
  const a = String(kutoka).padStart(4, '0').split('');
  const b = String(kwenda).padStart(4, '0').split('');
  return a.map((x, i) => [x, b[i] || x]);
}

export default { ionekane, ratiba, tarakimu, UFUNGUO, KUANZIA, KUISHIA, MWAKA_MPYA };
