// ============================================================
// DukaLangu — MADENI YA WAFANYAKAZI
//
// Mhasibu anaandika deni kwenye akaunti ya mfanyakazi, pamoja
// na yake mwenyewe. Kwa hiyo msingi wa mfumo huu si urahisi —
// ni UWAZI:
//
//   1. Kiasi cha deni HAKIHARIRIWI. Kikikosewa, deni
//      linafutwa kwa sababu iliyoandikwa, na jipya linaandikwa.
//      Hakuna kubadilisha kimyakimya.
//
//   2. SALIO HALIHIFADHIWI. Linahesabiwa kutoka malipo
//      yaliyothibitishwa. Salio lililohifadhiwa ni namba
//      inayoweza kuandikwa na kivinjari — na madeni ni pesa.
//
//   3. Malipo YANAHESABIWA tu yakiwa 'paid'. Yanayosubiri
//      hayapunguzi deni, kwa sababu mtu anaweza kuanzisha
//      malipo asiyoyamaliza.
// ============================================================

import { fmtTsh, niGsm7, urefuWaSms, sehemuZaSms, eat } from './risiti.js';

export const HALI_YA_DENI = {
  unpaid:    { lab: 'Halijalipwa',   rangi: '#C2412D', ikoni: '🔴' },
  partial:   { lab: 'Limelipwa kwa sehemu', rangi: '#B45309', ikoni: '🟡' },
  paid:      { lab: 'Limelipwa',     rangi: '#0A6E47', ikoni: '✅' },
  cancelled: { lab: 'Limefutwa',     rangi: '#9AA5A0', ikoni: '🚫' },
};
export const haliLab   = h => HALI_YA_DENI[h]?.lab   || 'Halijulikani';
export const haliRangi = h => HALI_YA_DENI[h]?.rangi || '#5C6A62';
export const haliIkoni = h => HALI_YA_DENI[h]?.ikoni || '•';

// ===== Hesabu =====
const n = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };

// Malipo YALIYOTHIBITISHWA pekee. Yanayosubiri si pesa bado.
export const malipoHalisi = (malipo = []) =>
  (malipo || []).filter(m => m && m.status === 'paid');

export const jumlaYaMalipo = (malipo = []) =>
  malipoHalisi(malipo).reduce((j, m) => j + n(m.amount), 0);

export const salio = (deni, malipo = []) => {
  if (!deni || deni.status === 'cancelled') return 0;
  const zake = (malipo || []).filter(m => m.debt_id === deni.id);
  return Math.max(0, n(deni.amount) - jumlaYaMalipo(zake));
};

// Hali inatokana na salio, si na kile kilichoandikwa kwenye safu.
// Kama vinatofautiana, salio ndilo la kweli.
export const haliYaDeni = (deni, malipo = []) => {
  if (!deni) return 'unpaid';
  if (deni.status === 'cancelled') return 'cancelled';
  const s = salio(deni, malipo);
  if (s <= 0) return 'paid';
  return s < n(deni.amount) ? 'partial' : 'unpaid';
};

// ============================================================
// TAREHE — kwa saa za Tanzania, si za kompyuta
//
// `setHours(0,0,0,0)` inatumia saa za kompyuta ya mtumiaji.
// Mfanyakazi akifungua mfumo akiwa safarini, au seva ikiwa
// nchi nyingine, deni lingeonekana limechelewa siku moja
// kabla au baada. Hapa tunahesabu siku ya EAT daima.
// ============================================================
const siku0 = (d) => {              // usiku wa manane wa EAT, kama namba
  const p = eat(d);
  return p ? Date.UTC(p.y, p.m, p.d) : null;
};
const sikuYaTarehe = (s) => {       // 'YYYY-MM-DD' bila kutumia saa za eneo
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
};

export const limechelewa = (deni, malipo = [], sasa = Date.now()) => {
  if (!deni?.due_date) return false;
  if (deni.status === 'cancelled' || haliYaDeni(deni, malipo) === 'paid') return false;
  const mwisho = sikuYaTarehe(deni.due_date), leo = siku0(sasa);
  return mwisho != null && leo != null && mwisho < leo;
};

export const sikuZaKuchelewa = (deni, sasa = Date.now()) => {
  const mwisho = sikuYaTarehe(deni?.due_date), leo = siku0(sasa);
  if (mwisho == null || leo == null) return 0;
  const d = Math.round((leo - mwisho) / 86400000);
  return d > 0 ? d : 0;
};

// ===== Muhtasari =====
export const madeniYa = (userId, madeni = []) =>
  (madeni || []).filter(d => d.user_id === userId && d.status !== 'cancelled');

export const salioLaMtu = (userId, madeni = [], malipo = []) =>
  madeniYa(userId, madeni).reduce((j, d) => j + salio(d, malipo), 0);

export const muhtasari = (madeni = [], malipo = [], sasa = Date.now()) => {
  const hai = (madeni || []).filter(d => d.status !== 'cancelled');
  const m = { madeni: hai.length, jumla: 0, limelipwa: 0, salio: 0,
              wadaiwa: 0, yaliyochelewa: 0, yaliyokamilika: 0 };
  const watu = new Set();
  hai.forEach(d => {
    const s = salio(d, malipo);
    m.jumla += n(d.amount);
    m.salio += s;
    if (s <= 0) m.yaliyokamilika++;
    else { watu.add(d.user_id); if (limechelewa(d, malipo, sasa)) m.yaliyochelewa++; }
  });
  m.limelipwa = m.jumla - m.salio;
  m.wadaiwa = watu.size;
  return m;
};

// Wenye deni, mkubwa kwanza — hao ndio wa kuanza nao
export const wadaiwa = (madeni = [], malipo = []) => {
  const kwa = new Map();
  (madeni || []).filter(d => d.status !== 'cancelled').forEach(d => {
    const s = salio(d, malipo);
    if (s <= 0) return;
    const y = kwa.get(d.user_id) || { user_id: d.user_id, jina: d.jina, cheo: d.cheo, salio: 0, idadi: 0 };
    y.salio += s; y.idadi++;
    if (d.jina) y.jina = y.jina || d.jina;
    kwa.set(d.user_id, y);
  });
  return [...kwa.values()].sort((a, b) => b.salio - a.salio);
};

// ============================================================
// NANI ANARUHUSIWA NINI
//
// Mgawanyo wa madaraka ndio unaofanya mfumo uwe salama:
// anayeandika deni si yeye anayelifuta. Mhasibu anaandika;
// msimamizi anasahihisha.
// ============================================================
const cheo = u => String(u?.role || '').trim().toLowerCase();

export const anawezaKuandika = u => ['accountant', 'admin'].includes(cheo(u));

export const anawezaKufuta = (u, deni, malipo = []) => {
  if (!u || !deni) return false;
  if (deni.status === 'cancelled') return false;
  // Deni lenye malipo haliwezi kufutwa — malipo yangebaki bila deni
  if (jumlaYaMalipo((malipo || []).filter(m => m.debt_id === deni.id)) > 0) return false;
  if (cheo(u) === 'admin') return true;
  // Mhasibu hawezi kujifutia deni lake mwenyewe. Hapa ndipo
  // mfumo ungeweza kutumiwa vibaya kwa urahisi zaidi.
  if (cheo(u) === 'accountant') return deni.user_id !== u.id;
  return false;
};

export const sababuYaKutofuta = (u, deni, malipo = []) => {
  if (!deni) return '';
  if (deni.status === 'cancelled') return 'Deni hili tayari limefutwa.';
  if (jumlaYaMalipo((malipo || []).filter(m => m.debt_id === deni.id)) > 0)
    return 'Deni lenye malipo haliwezi kufutwa — lipwe lililobaki badala yake.';
  if (cheo(u) === 'accountant' && deni.user_id === u.id)
    return 'Huwezi kufuta deni lako mwenyewe. Mwombe msimamizi.';
  if (!['admin', 'accountant'].includes(cheo(u))) return 'Hauruhusiwi kufuta madeni.';
  return '';
};

// Kila mtu analipa lake tu
export const anawezaKulipa = (u, deni) => !!u && !!deni && deni.user_id === u.id;

// Arifa za malipo zinakwenda kwa hawa (ombi la Baruth)
export const VYEO_VYA_ARIFA = ['admin', 'accountant', 'marketing'];
export const wapokeajiWaArifa = (watumiaji = []) =>
  (watumiaji || []).filter(u =>
    VYEO_VYA_ARIFA.includes(cheo(u)) && u.is_active !== false && !!u.phone);

// ============================================================
// SMS
//
// Zote zinabanwa kwenye ujumbe MMOJA. SMS mbili ni gharama
// mara mbili, na madeni ni ya kila siku.
// ============================================================
const smsMoja = (mistari, muhimu = 2) => {
  const l = (mistari || []).filter(Boolean).map(String);
  while (l.length > muhimu && sehemuZaSms(l.join('\n')) > 1) l.pop();
  return l.join('\n');
};

export const smsDeniJipya = ({ kichwa, kiasi, due_date } = {}) => smsMoja([
  'DUKALANGU',
  `Umeandikiwa deni: ${fmtTsh(kiasi)}`,
  kichwa ? `Ni la: ${kichwa}` : '',
  due_date ? `Lipe kabla ya ${due_date}` : '',
  'Lipa kwenye akaunti yako.',
], 3);

export const smsUkumbusho = ({ kiasi, idadi, zimechelewa } = {}) => smsMoja([
  'DUKALANGU',
  `Deni lako: ${fmtTsh(kiasi)}`,
  idadi > 1 ? `Madeni ${idadi}` : '',
  zimechelewa ? 'Muda umepita — lipa leo.' : 'Tafadhali lipa.',
  'Ingia mfumoni, bonyeza Deni Langu.',
], 3);

export const smsLimelipwa = ({ jina, kiasi, salio: s, njia } = {}) => smsMoja([
  'DUKALANGU',
  `${jina || 'Mfanyakazi'} amelipa ${fmtTsh(kiasi)}`,
  njia === 'mkono' ? '(mkononi, ameandikiwa na mhasibu)' : '',
  s > 0 ? `Bado anadaiwa ${fmtTsh(s)}` : 'Deni lake limeisha.',
], 2);

export const smsAsantePoMalipo = ({ kiasi, salio: s } = {}) => smsMoja([
  'DUKALANGU',
  `Tumepokea ${fmtTsh(kiasi)}. Asante.`,
  s > 0 ? `Salio lako: ${fmtTsh(s)}` : 'Deni lako limeisha kabisa.',
], 2);

export const smsLimefutwa = ({ jina, kiasi, sababu } = {}) => smsMoja([
  'DUKALANGU',
  `Deni la ${jina || 'mfanyakazi'} ${fmtTsh(kiasi)} limefutwa.`,
  sababu ? `Sababu: ${sababu}` : '',
], 2);

export { niGsm7, urefuWaSms, sehemuZaSms };
