// ============================================================
// pharmacy.js — hali ya pharmacy na barcode
//
// SEHEMU MBILI:
//   1. Barcode — ukaguzi na kutafuta. Inatumika kwa DUKA LOLOTE,
//      si pharmacy pekee.
//   2. Dawa — vipimo, maumbo, na alama za kisheria. Zinajifungua
//      pale business_type ni 'pharmacy'.
//
// KWA NINI UKAGUZI WA BARCODE:
//   Barcode ya EAN-13 ina tarakimu ya mwisho inayokokotolewa
//   kutoka kwa zile 12. Ikikosewa kwa tarakimu moja, hesabu
//   haiendani — na tunajua PAPO HAPO kwamba imekosewa, badala ya
//   kuihifadhi na kugundua baadaye kwamba bidhaa haipatikani.
// ============================================================

// ---------- BARCODE ----------

/** Ondoa nafasi na vistari; barcode ni tarakimu pekee. */
export function sanifishaBarcode(mbichi) {
  return String(mbichi ?? '').replace(/\D/g, '');
}

/**
 * Hesabu tarakimu ya ukaguzi kwa EAN/UPC.
 * Kutoka kulia: nafasi za kwanza, tatu n.k. zinazidishwa mara 3.
 */
function tarakimuYaUkaguzi(tarakimu) {
  let jumla = 0;
  for (let i = tarakimu.length - 1, j = 0; i >= 0; i--, j++) {
    jumla += Number(tarakimu[i]) * (j % 2 === 0 ? 3 : 1);
  }
  return (10 - (jumla % 10)) % 10;
}

export const URefu = { EAN13: 13, EAN8: 8, UPC: 12, ITF14: 14 };

/**
 * Je barcode hii ni halali?
 * @returns {{sawa:boolean, aina:string|null, code:string, sababu:string|null}}
 */
export function kaguaBarcode(mbichi) {
  const code = sanifishaBarcode(mbichi);
  if (!code) return { sawa: false, aina: null, code, sababu: 'tupu' };

  const urefu = code.length;
  if (![8, 12, 13, 14].includes(urefu)) {
    return { sawa: false, aina: null, code, sababu: 'urefu' };
  }

  const bila = code.slice(0, -1);
  const ya = Number(code[urefu - 1]);
  if (tarakimuYaUkaguzi(bila) !== ya) {
    return { sawa: false, aina: null, code, sababu: 'ukaguzi' };
  }

  const aina = urefu === 13 ? 'EAN-13' : urefu === 8 ? 'EAN-8'
             : urefu === 12 ? 'UPC-A' : 'ITF-14';
  return { sawa: true, aina, code, sababu: null };
}

/**
 * Tafuta bidhaa kwa barcode.
 *
 * Inalinganisha barcode MOJA KWA MOJA, si kwa jina. Scanner
 * ikisoma '6161100370017', hatutaki bidhaa yoyote yenye namba
 * hizo ndani ya jina lake.
 */
export function tafutaKwaBarcode(bidhaa = [], mbichi) {
  const code = sanifishaBarcode(mbichi);
  if (!code) return null;
  return bidhaa.find(p => sanifishaBarcode(p?.barcode) === code) || null;
}

/** Je barcode hii tayari inatumika na bidhaa nyingine? */
export function barcodeImeshatumika(bidhaa = [], mbichi, bilaId = null) {
  const code = sanifishaBarcode(mbichi);
  if (!code) return null;
  return bidhaa.find(p =>
    sanifishaBarcode(p?.barcode) === code && String(p?.id) !== String(bilaId)
  ) || null;
}

// ---------- DAWA ----------

/** Vipimo vya dawa. Vinaongezwa kwenye vilivyopo, havibadilishi. */
export const VIPIMO_VYA_DAWA = [
  { value: 'Kidonge',  label: 'Kidonge (tablet)' },
  { value: 'Kapsuli',  label: 'Kapsuli (capsule)' },
  { value: 'Strip',    label: 'Strip (vidonge 10)' },
  { value: 'Chupa',    label: 'Chupa (bottle)' },
  { value: 'Sindano',  label: 'Sindano (injection)' },
  { value: 'Mirija',   label: 'Mirija (vial)' },
  { value: 'Tube',     label: 'Tube (cream/gel)' },
  { value: 'Sachet',   label: 'Sachet' },
  { value: 'Mfuko',    label: 'Mfuko (sachet pack)' },
];

/** Maumbo ya dawa — yanayoandikwa kwenye daftari la maagizo. */
export const MAUMBO_YA_DAWA = [
  { value: 'vidonge',  label: 'Vidonge (tablets)' },
  { value: 'kapsuli',  label: 'Kapsuli (capsules)' },
  { value: 'sirapu',   label: 'Sirapu (syrup)' },
  { value: 'sindano',  label: 'Sindano (injection)' },
  { value: 'marhamu',  label: 'Marhamu (ointment)' },
  { value: 'matone',   label: 'Matone (drops)' },
  { value: 'poda',     label: 'Poda (powder)' },
  { value: 'mvuke',    label: 'Mvuke (inhaler)' },
  { value: 'nyingine', label: 'Nyingine' },
];

export const AINA_ZA_PHARMACY = ['pharmacy'];

/** Je aina hii ya biashara inapata vipengele vya dawa? */
export function niPharmacy(ainaYaBiashara) {
  return AINA_ZA_PHARMACY.includes(String(ainaYaBiashara || '').toLowerCase());
}

/**
 * Safu za ziada zinazoonekana kwa pharmacy pekee.
 * Duka la vyakula haliulizwi "nguvu ya dawa".
 */
export function safuZaDawa(ainaYaBiashara) {
  return niPharmacy(ainaYaBiashara)
    ? ['strength', 'dosage_form', 'requires_prescription', 'is_controlled']
    : [];
}

/**
 * Jina kamili la dawa kwa daftari: "Amoxicillin 250mg (kapsuli)".
 * Ndivyo sheria inavyotaka daftari la maagizo lionekane.
 */
export function jinaKamiliLaDawa(bidhaa) {
  if (!bidhaa) return '';
  const sehemu = [String(bidhaa.name || '').trim()];
  const nguvu = String(bidhaa.strength || '').trim();
  if (nguvu) sehemu.push(nguvu);
  const umbo = String(bidhaa.dosage_form || '').trim();
  const jina = sehemu.filter(Boolean).join(' ');
  return umbo ? `${jina} (${umbo})` : jina;
}

/**
 * Onyo kabla ya kuuza dawa.
 *
 * HAIZUII MAUZO. Muuzaji ndiye anayeamua — mfumo unamkumbusha
 * tu. Kuzuia kungemfanya atumie daftari la mkono badala yake,
 * na tungepoteza kumbukumbu yote.
 */
export function onyoLaKuuza(bidhaa) {
  const z = [];
  if (!bidhaa) return z;
  if (bidhaa.is_controlled) {
    z.push({ aina: 'controlled', ujumbe: 'Dawa inayodhibitiwa — andika kwenye daftari maalum.' });
  }
  if (bidhaa.requires_prescription) {
    z.push({ aina: 'prescription', ujumbe: 'Inahitaji agizo la daktari.' });
  }
  return z;
}

export default {
  sanifishaBarcode, kaguaBarcode, tafutaKwaBarcode, barcodeImeshatumika,
  VIPIMO_VYA_DAWA, MAUMBO_YA_DAWA, niPharmacy, safuZaDawa,
  jinaKamiliLaDawa, onyoLaKuuza,
};
