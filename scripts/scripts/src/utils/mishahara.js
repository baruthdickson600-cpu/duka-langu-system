// ============================================================
// MISHAHARA — mantiki safi, bila database wala kivinjari
//
// FALSAFA:
//   · Mfanyakazi anachaguliwa, haandikwi. Jina la kuandikwa kwa
//     mkono haliwezi kupokea pesa wala SMS.
//   · Namba ya simu inatoka kwenye wasifu wake, si kwenye fomu.
//   · Makato ya deni hayawezi kumwacha mtu bila kitu. Kuna
//     kiwango cha juu, na mhasibu anaweza kuyapunguza — hawezi
//     kuyaongeza zaidi ya kiwango bila kujua anachofanya.
//   · Hesabu zote hapa; ukurasa unaonyesha tu.
// ============================================================

const n = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

// ---------- TAREHE (saa za Afrika Mashariki) ----------
const eat = (d = new Date()) => new Date(d.getTime() + 3 * 3600 * 1000);

export const mweziHuu = (d = new Date()) => eat(d).toISOString().slice(0, 7);

export const sikuZaMwezi = (mwezi) => {
  const m = /^(\d{4})-(\d{2})/.exec(String(mwezi || ''));
  if (!m) return 30;
  return new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate();
};

// Tarehe 31 kwenye Februari haipo. Tunarudi siku ya mwisho ya mwezi
// badala ya kuruka mwezi mzima.
export const tarehehYaKulipa = (mwezi, siku) => {
  const m = /^(\d{4})-(\d{2})/.exec(String(mwezi || ''));
  if (!m) return null;
  const mwisho = sikuZaMwezi(mwezi);
  const s = Math.min(Math.max(parseInt(siku, 10) || 1, 1), mwisho);
  return `${m[1]}-${m[2]}-${String(s).padStart(2, '0')}`;
};

export const imefikaTarehe = (tarehe, leo = null) => {
  const l = leo || eat().toISOString().slice(0, 10);
  return !!tarehe && String(tarehe) <= l;
};

// ---------- HESABU YA MSHAHARA ----------
export const netiYa = (x = {}) =>
  Math.max(0, n(x.salary) + n(x.bonus) + n(x.allowance) - n(x.deductions));

// Kiwango cha juu cha makato: nusu ya mshahara wa msingi.
// Mtu mwenye deni kubwa asibaki bila chochote mwezi mzima.
export const KIWANGO_CHA_MAKATO = 0.5;

export const makatoYanayopendekezwa = (deni, salary) => {
  const kikomo = Math.floor(n(salary) * KIWANGO_CHA_MAKATO);
  return Math.max(0, Math.min(n(deni), kikomo));
};

export const makatoNiMakubwa = (makato, salary) =>
  n(salary) > 0 && n(makato) > n(salary) * KIWANGO_CHA_MAKATO;

export const jumlaYaMzunguko = (safu = []) =>
  (safu || []).reduce((t, s) => t + netiYa(s), 0);

// ---------- NAMBA YA SIMU ----------
export const safishaSimu = (p) => String(p || '').replace(/[^0-9+]/g, '');

export const simuSahihi = (p) => {
  const s = safishaSimu(p);
  return (s.length === 10 && s.startsWith('0'))
      || (s.length === 12 && s.startsWith('255'))
      || (s.length === 13 && s.startsWith('+255'));
};

// ---------- HALI YA MZUNGUKO ----------
export const HALI_LAB = {
  rasimu: 'Rasimu',
  inasubiri_idhini: 'Inasubiri idhini',
  imeidhinishwa: 'Imeidhinishwa',
  inatumwa: 'Inatumwa',
  imelipwa: 'Imelipwa',
  imeghairiwa: 'Imeghairiwa',
};
export const haliLab = h => HALI_LAB[h] || h || '—';

export const haliRangi = (h) => ({
  rasimu: '#5C6A62',
  inasubiri_idhini: '#B45309',
  imeidhinishwa: '#0A6E47',
  inatumwa: '#0A6E47',
  imelipwa: '#0A6E47',
  imeghairiwa: '#C2412D',
}[h] || '#5C6A62');

const cheo = u => String(u?.role || '').trim().toLowerCase();

// Mhasibu anaandaa; haidhinishi. Ndiyo maana ya kutenganisha kazi.
export const anawezaKuandaa = u => ['admin', 'accountant'].includes(cheo(u));

// Mhasibu na Msimamizi wanashiriki nafasi moja ya idhini;
// Afisa Masoko ana yake. Mtindo wa 'mmoja' (chaguo-msingi)
// unamruhusu mhasibu kuidhinisha na kutuma peke yake — ndivyo
// siku ya malipo inavyokwenda bila kusubiri mtu. Mtindo wa
// 'wawili' unarudisha macho mawili.
export const anawezaKuidhinisha = (u, run) => {
  if (!u || !run) return false;
  if (!['rasimu', 'inasubiri_idhini'].includes(run.hali)) return false;
  if (['admin', 'accountant'].includes(cheo(u))) return !run.admin_ameidhinisha;
  if (cheo(u) === 'marketing') return !run.masoko_ameidhinisha;
  return false;
};

export const anawezaKutuma = u => ['admin', 'accountant'].includes(cheo(u));

export const idhiniZilizobaki = (run, mtindo = 'mmoja') => {
  if (!run) return [];
  const bado = [];
  if (!run.admin_ameidhinisha) bado.push('Mhasibu au Msimamizi');
  if (mtindo === 'wawili' && !run.masoko_ameidhinisha) bado.push('Afisa Masoko');
  return bado;
};

export const tayariKutumwa = (run, mtindo = 'mmoja') => {
  if (!run) return false;
  if (mtindo === 'wawili') return !!run.admin_ameidhinisha && !!run.masoko_ameidhinisha;
  return !!run.admin_ameidhinisha || !!run.masoko_ameidhinisha;
};

// ---------- UKOMO WA MTOA HUDUMA ----------
// Snippe hairuhusu malipo chini ya TZS 5,000. Tulijifunza hili
// kwa malipo yaliyokataliwa baada ya kutumwa. Sasa linasemwa
// kwenye fomu, kabla ya kutuma.
export const KIASI_CHA_CHINI = 5000;

// ---------- MFANYAKAZI YUKO TAYARI KULIPWA? ----------
// Kila sababu inasemwa wazi ili mhasibu ajue la kurekebisha,
// badala ya kukutana na kosa siku ya malipo.
// ---------- NJIA YA MALIPO ----------
// Kila mfanyakazi anachagua: simu au benki. Chaguo linabaki
// kwenye safu yake, na linanakiliwa mwezi unaofuata.
export const NJIA = { mobile: 'Simu (M-Pesa, Tigo, Airtel, Halo)', bank: 'Benki' };
export const njiaYa = s => (String(s?.njia || 'mobile').toLowerCase() === 'bank' ? 'bank' : 'mobile');

export const lengoLaMalipo = (s) => njiaYa(s) === 'bank'
  ? `${String(s?.bank_code || '').toUpperCase()} ${s?.namba_ya_akaunti || ''}`.trim()
  : (s?.phone || '');

export const sababuYaKutolipwa = (safu = {}) => {
  if (!safu.user_id) return 'Hajachaguliwa kwenye orodha ya wafanyakazi.';
  if (njiaYa(safu) === 'bank') {
    if (!String(safu.bank_code || '').trim()) return 'Hana msimbo wa benki.';
    if (!String(safu.namba_ya_akaunti || '').trim()) return 'Hana namba ya akaunti ya benki.';
  } else {
    if (!safu.phone) return 'Hana namba ya simu kwenye wasifu wake.';
    if (!simuSahihi(safu.phone)) return 'Namba ya simu si sahihi.';
  }
  if (netiYa(safu) <= 0) return 'Mshahara halisi ni sifuri.';
  if (netiYa(safu) < KIASI_CHA_CHINI)
    return `Chini ya kiwango cha chini cha TZS ${KIASI_CHA_CHINI.toLocaleString('en-US')}. Mtoa huduma hatatuma.`;
  return null;
};

// Mzunguko unaweza kubadilishwa mpaka pesa ianze kutoka.
// Kuidhinisha hakuufungi — mtu anaweza kusahaulika, na ilikuwa
// inabidi kuanza upya.
// 'imelipwa' imo kwa makusudi: mtu anaweza kulipwa leo na
// mwingine akaongezwa baadaye mwezi uleule. Kinga ya kulipa mara
// mbili iko kwenye KILA SAFU (payout_id), si kwenye mzunguko —
// kwa hiyo kuongeza mtu mpya hakuhatarishi aliyeshalipwa.
export const unaweezaKuhaririwa = run =>
  !!run && ['rasimu', 'inasubiri_idhini', 'imeidhinishwa', 'imelipwa'].includes(run.hali);

// Safu iliyokwisha lipwa haiguswi tena. Kubadilisha kiasi cha mtu
// aliyeshapokea pesa kungeharibu kumbukumbu ya kilichotoka.
export const safuImefungwa = s =>
  !!s && ['imetumwa', 'imefika'].includes(s.pay_status);

// Safu iliyoshindwa inaweza kujaribiwa tena: pesa haikutoka,
// mtoa huduma aliikataa. Tunafuta alama ya malipo ili isiwe
// imezuiliwa milele na kinga ya kulipa mara mbili.
export const inawezaKujaribiwaTena = s =>
  !!s && s.pay_status === 'imeshindwa';

export const tayariKulipwa = safu => sababuYaKutolipwa(safu) === null;

export const hesabuZaMzunguko = (safu = []) => {
  const zote = (safu || []).length;
  const tayari = (safu || []).filter(tayariKulipwa).length;
  return {
    zote,
    tayari,
    zenyeTatizo: zote - tayari,
    jumla: jumlaYaMzunguko(safu),
    jumlaTayari: jumlaYaMzunguko((safu || []).filter(tayariKulipwa)),
  };
};

// ---------- SMS ----------
const fedha = v => `TZS ${Math.round(n(v)).toLocaleString('en-US')}`;

export const smsMshahara = ({ mwezi, kiasi, phone }) =>
  `Mshahara wako wa ${mwezi} ${fedha(kiasi)} umetumwa kwenye ${phone}. DUKALANGU`;

export const smsIdhiniInasubiri = ({ mwezi, kiasi, idadi }) =>
  `Mishahara ya ${mwezi}: watu ${idadi}, ${fedha(kiasi)}. Inasubiri idhini yako. DUKALANGU`;
