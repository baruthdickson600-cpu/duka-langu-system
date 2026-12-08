// ============================================================
// MATUMIZI — mantiki safi
//
// TATIZO LILILOKUWEPO:
//   Matumizi yaliandikwa mahali pamoja, pesa ikatoka mahali
//   pengine, na hakuna kilichoviunganisha. Ungeweza kuandika
//   matumizi usiyolipa, au kulipa usiyoandika — vitabu na benki
//   vikatofautiana bila mtu kugundua.
//
// SASA:
//   Kila matumizi yana njia yake ya malipo na hali yake.
//   Yaliyolipwa kwa taslimu yanaandikwa kuwa yameisha. Yale
//   yanayohitaji kutumwa yanabaki kwenye orodha ya deni mpaka
//   pesa itoke kweli.
// ============================================================

const n = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

// ---------- NJIA ----------
export const NJIA_ZA_MATUMIZI = {
  taslimu: 'Taslimu / imeshalipwa',
  mobile: 'Tuma kwa simu',
  bank: 'Tuma benki',
};
export const njiaYa = m => {
  const j = String(m?.njia || 'taslimu').toLowerCase();
  return ['taslimu', 'mobile', 'bank'].includes(j) ? j : 'taslimu';
};

// Taslimu haitoi pesa kwenye mfumo — imeshalipwa mkononi.
export const inahitajiKutumwa = m => njiaYa(m) !== 'taslimu';

// ---------- HALI ----------
export const HALI = {
  imeandikwa: 'Imeandikwa',
  inasubiri_malipo: 'Inasubiri malipo',
  inatumwa: 'Inatumwa',
  imelipwa: 'Imelipwa',
  imeshindwa: 'Imeshindwa',
};
export const haliLab = h => HALI[h] || h || '—';
export const haliRangi = h => ({
  imeandikwa: '#5C6A62',
  inasubiri_malipo: '#B45309',
  inatumwa: '#0A6E47',
  imelipwa: '#0A6E47',
  imeshindwa: '#C2412D',
}[h] || '#5C6A62');

export const haliYaMwanzo = m => (inahitajiKutumwa(m) ? 'inasubiri_malipo' : 'imelipwa');

// ---------- NAMBA YA SIMU ----------
export const safishaSimu = p => String(p || '').replace(/[^0-9+]/g, '');
export const simuSahihi = (p) => {
  const s = safishaSimu(p);
  return (s.length === 10 && s.startsWith('0'))
      || (s.length === 12 && s.startsWith('255'))
      || (s.length === 13 && s.startsWith('+255'));
};

// Snippe hairuhusu chini ya hii. Tulijifunza kwa malipo
// yaliyokataliwa baada ya kutumwa.
export const KIASI_CHA_CHINI = 5000;

// ---------- JE YANAWEZA KULIPWA? ----------
export const sababuYaKutolipika = (m = {}) => {
  if (!inahitajiKutumwa(m)) return 'Haya ni ya taslimu — hayatumwi na mfumo.';
  if (n(m.amount) <= 0) return 'Kiasi ni sifuri.';
  if (n(m.amount) < KIASI_CHA_CHINI)
    return `Chini ya kiwango cha chini cha TZS ${KIASI_CHA_CHINI.toLocaleString('en-US')}.`;
  if (!String(m.mpokeaji || '').trim()) return 'Hakuna jina la mpokeaji.';
  if (njiaYa(m) === 'bank') {
    if (!String(m.bank_code || '').trim()) return 'Hakuna msimbo wa benki.';
    if (!String(m.namba || '').trim()) return 'Hakuna namba ya akaunti.';
  } else {
    if (!String(m.namba || '').trim()) return 'Hakuna namba ya simu.';
    if (!simuSahihi(m.namba)) return 'Namba ya simu si sahihi.';
  }
  return null;
};

export const yanawezaKulipwa = m =>
  sababuYaKutolipika(m) === null
  && ['inasubiri_malipo', 'imeshindwa'].includes(m?.hali);

export const lengoLaMalipo = (m) => njiaYa(m) === 'bank'
  ? `${String(m?.bank_code || '').toUpperCase()} ${m?.namba || ''}`.trim()
  : (m?.namba || '');

// Yaliyokwisha lipwa hayaguswi — kubadilisha kiasi cha
// kilichokwisha tolewa kungefanya kumbukumbu iwe uongo.
export const yamefungwa = m => ['inatumwa', 'imelipwa'].includes(m?.hali);

// ---------- HESABU ----------
export const jumla = (orodha = []) => (orodha || []).reduce((t, m) => t + n(m.amount), 0);

export const hesabuZaMatumizi = (orodha = []) => {
  const zote = orodha || [];
  const yanayosubiri = zote.filter(m => ['inasubiri_malipo', 'imeshindwa'].includes(m.hali));
  const yaliyolipwa = zote.filter(m => m.hali === 'imelipwa');
  return {
    idadi: zote.length,
    jumla: jumla(zote),
    jumlaYanayosubiri: jumla(yanayosubiri),
    idadiYanayosubiri: yanayosubiri.length,
    jumlaYaliyolipwa: jumla(yaliyolipwa),
    yenyeTatizo: yanayosubiri.filter(m => sababuYaKutolipika(m) !== null).length,
  };
};

// ---------- NANI ANAFANYA NINI ----------
const cheoWa = u => String(u?.role || '').trim().toLowerCase();
const cheo = cheoWa;
export const anawezaKuandika = u => ['admin', 'accountant'].includes(cheo(u));
export const anawezaKulipa = u => ['admin', 'accountant'].includes(cheo(u));

// ---------- SMS ----------
const fedha = v => `TZS ${Math.round(n(v)).toLocaleString('en-US')}`;
export const smsMatumizi = ({ aina, kiasi, mpokeaji }) =>
  `Matumizi: ${aina} ${fedha(kiasi)} yametumwa kwa ${mpokeaji}. DUKALANGU`;

// ============================================================
// BAJETI NA MATUMIZI
//
// Matumizi yanachaguliwa kutoka kwenye bajeti iliyopangwa, si
// kutoka kwenye orodha iliyoandikwa kwenye msimbo. Maana yake
// kila shilingi inayotoka inahusishwa na mpango uliopo, na
// unaweza kuona papo hapo kilichobaki kwenye kila kategoria.
// ============================================================

export const mweziWa = m => String(m?.date || m?.created_at || '').slice(0, 7);

// Kategoria zilizopangwa mwezi husika
export const kategoriaZaBajeti = (bajeti = [], mwezi) =>
  (bajeti || [])
    .filter(b => !mwezi || String(b.month || '').slice(0, 7) === mwezi)
    .map(b => String(b.category || '').trim())
    .filter(Boolean);

export const kilichopangwa = (bajeti = [], mwezi, kategoria) =>
  (bajeti || [])
    .filter(b => String(b.month || '').slice(0, 7) === mwezi
              && String(b.category || '').trim() === String(kategoria || '').trim())
    .reduce((t, b) => t + n(b.planned_amount), 0);

export const kilichotumika = (matumizi = [], mwezi, kategoria) =>
  (matumizi || [])
    .filter(m => mweziWa(m) === mwezi
              && String(m.category || '').trim() === String(kategoria || '').trim())
    .reduce((t, m) => t + n(m.amount), 0);

export const salioLaKategoria = (bajeti, matumizi, mwezi, kategoria) =>
  kilichopangwa(bajeti, mwezi, kategoria) - kilichotumika(matumizi, mwezi, kategoria);

// Matumizi mapya yatazidi bajeti?
export const yatazidiBajeti = (bajeti, matumizi, mwezi, kategoria, kiasi) => {
  const pangwa = kilichopangwa(bajeti, mwezi, kategoria);
  if (pangwa <= 0) return false;            // haijapangwa — hakuna cha kuzidi
  return kilichotumika(matumizi, mwezi, kategoria) + n(kiasi) > pangwa;
};

// Muhtasari kamili: kila kategoria iliyopangwa, pamoja na zile
// zilizotumika bila kupangwa — hizo ndizo zinazovuja bajeti
// bila kuonekana.
export const muhtasariWaBajeti = (bajeti = [], matumizi = [], mwezi) => {
  const majina = new Set([
    ...kategoriaZaBajeti(bajeti, mwezi),
    ...(matumizi || []).filter(m => mweziWa(m) === mwezi)
      .map(m => String(m.category || 'Nyingine').trim()).filter(Boolean),
  ]);

  const safu = [...majina].map(k => {
    const pangwa = kilichopangwa(bajeti, mwezi, k);
    const tumika = kilichotumika(matumizi, mwezi, k);
    return {
      kategoria: k,
      pangwa,
      tumika,
      salio: pangwa - tumika,
      asilimia: pangwa > 0 ? Math.round((tumika / pangwa) * 100) : null,
      haijapangwa: pangwa <= 0 && tumika > 0,
      imezidi: pangwa > 0 && tumika > pangwa,
    };
  }).sort((a, b) => b.tumika - a.tumika);

  const jumlaPangwa = safu.reduce((t, r) => t + r.pangwa, 0);
  const jumlaTumika = safu.reduce((t, r) => t + r.tumika, 0);

  return {
    safu,
    jumlaPangwa,
    jumlaTumika,
    salio: jumlaPangwa - jumlaTumika,
    asilimia: jumlaPangwa > 0 ? Math.round((jumlaTumika / jumlaPangwa) * 100) : null,
    zilizozidi: safu.filter(r => r.imezidi).length,
    zisizopangwa: safu.filter(r => r.haijapangwa).length,
  };
};

// SMS inayotumwa pesa inapotoka kwa matumizi
// Viongozi wanapaswa kujua BAJETI IPI imeguswa, si kwamba
// "matumizi fulani yamefanyika". Jina la kategoria peke yake
// halitoshi — bila kilichopangwa na kilichobaki, mtu hawezi
// kujua kama hili ni jambo la kawaida au la kuangaliwa.
export const smsMatumiziKwaViongozi = ({ aina, kiasi, pangwa, tumika }) => {
  const kichwa = `Matumizi ${fedha(kiasi)} — bajeti ya ${aina}.`;
  if (!pangwa || n(pangwa) <= 0) {
    return `${kichwa} HAIJAPANGWA kwenye bajeti ya mwezi. DUKALANGU`;
  }
  const jumla = n(tumika);
  const asilimia = Math.round((jumla / n(pangwa)) * 100);
  const salio = n(pangwa) - jumla;
  const hali = salio < 0
    ? `Imezidi kwa ${fedha(-salio)}`
    : `Imebaki ${fedha(salio)}`;
  return `${kichwa} Imetumika ${fedha(jumla)}/${fedha(pangwa)} (${asilimia}%). ${hali}. DUKALANGU`;
};

// ============================================================
// IDHINI KWA MATUMIZI MAKUBWA
//
// Matumizi madogo yanakamilika yenyewe — mhasibu analipa na
// kumaliza. Makubwa yanapita kwa Msimamizi na Afisa Masoko
// kwanza. Kikomo kinatoka kwenye mipangilio, si kwenye msimbo.
// ============================================================

export const KIKOMO_CHAGUO_MSINGI = 500000;

export const yanahitajiIdhini = (kiasi, kikomo = KIKOMO_CHAGUO_MSINGI) =>
  n(kiasi) >= n(kikomo || KIKOMO_CHAGUO_MSINGI);

export const idhiniImekamilika = (m = {}) =>
  !m.idhini_inahitajika || (!!m.admin_ameidhinisha && !!m.masoko_ameidhinisha);

export const idhiniZilizobaki = (m = {}) => {
  if (!m.idhini_inahitajika) return [];
  const bado = [];
  if (!m.admin_ameidhinisha) bado.push('Msimamizi');
  if (!m.masoko_ameidhinisha) bado.push('Afisa Masoko');
  return bado;
};

export const anawezaKuidhinisha = (u, m) => {
  if (!u || !m || !m.idhini_inahitajika) return false;
  if (['inatumwa', 'imelipwa'].includes(m.hali)) return false;
  const c = cheoWa(u);
  if (c === 'admin') return !m.admin_ameidhinisha;
  if (c === 'marketing') return !m.masoko_ameidhinisha;
  return false;
};

// Sababu kamili ya kutolipika, pamoja na idhini. Hii ndiyo
// inayotumika na ukurasa; ile ya juu inaangalia data pekee.
export const sababuKamili = (m = {}) => {
  const msingi = sababuYaKutolipika(m);
  if (msingi) return msingi;
  if (!idhiniImekamilika(m)) {
    const bado = idhiniZilizobaki(m);
    return `Inasubiri idhini ya ${bado.join(' na ')}.`;
  }
  return null;
};

export const yanawezaKulipwaSasa = m =>
  sababuKamili(m) === null && ['inasubiri_malipo', 'imeshindwa'].includes(m?.hali);
