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
 *
 * INAONEKANA KILA MARA mtumiaji anapofungua ukurasa ndani ya
 * msimu — si mara moja kwa kifaa. Hili ni chaguo la Baruth.
 *
 * @param {object} p
 * @param {number} p.sasa      — muda wa sasa (ms)
 * @param {boolean} p.ameingia — tayari yupo ndani ya mfumo
 */
export function ionekane({ sasa, ameingia = false } = {}) {
  if (ameingia) return false;              // si skrini ya kuingilia kazini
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
    zungusha: 420,        // tarakimu zote zinaanza kuzunguka
    fataki: 1250,         // mpasuko wa kwanza + vipeperushi
    maandishi: 1650,      // "Karibu Mwaka 2027" na vitufe
    fatakiZaidi: 1600,    // kila baada ya hapa
  };
}

/**
 * Tarakimu za odometa.
 *
 * ZOTE NNE zinazunguka, si ya mwisho peke yake: kila moja
 * inapitia tarakimu kadhaa kabla ya kutua kwenye ya kweli.
 * `hatua` ni orodha ya tarakimu zinazopita, `lengo` ni ya mwisho,
 * `kuchelewa` ni kuanza kwake (ms) ili zisitue kwa pamoja —
 * kutua moja baada ya nyingine ndiko kunakofanya ionekane
 * kama odometa halisi.
 */
export function tarakimu(mwaka = MWAKA_MPYA, mzunguko = 8) {
  const lengo = String(mwaka).padStart(4, '0').split('');
  const n = Math.max(2, mzunguko | 0);
  return lengo.map((d, i) => {
    const mwisho = Number(d);
    const hatua = [];
    // Tunarudi nyuma kutoka kwenye lengo ili ya mwisho kabisa
    // iwe tarakimu sahihi, na mzunguko uonekane wa kupanda.
    for (let k = n; k >= 0; k--) hatua.push((mwisho - k + 100) % 10);
    return { lengo: mwisho, hatua, kuchelewa: i * 150 };
  });
}

export default { ionekane, ratiba, tarakimu, UFUNGUO, KUANZIA, KUISHIA, MWAKA_MPYA };
