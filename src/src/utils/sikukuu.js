// ============================================================
// SMS ZA MSIMU WA SIKUKUU KWA WATEJA
//
// Ujumbe NNE kwa msimu mzima, si kila siku. Kila mmoja una kazi
// yake. Jina la mtumaji DUKALANGU ndilo linalotuma risiti na
// arifa za malipo — likijazwa matangazo, wateja wataanza
// kupuuza, na siku SMS ya maana itakapofika nayo itapuuzwa.
//
// KUJITOA: hakuna njia ya kupokea SMS za kurudi kwenye mfumo
// huu, kwa hiyo "Jibu ACHA" ingekuwa ahadi isiyotimizwa.
// Badala yake mteja anazima kwenye akaunti yake, na ujumbe
// unamwambia hivyo.
//
// Ukumbusho wa usajili na risiti HAVIACHWI — si matangazo,
// ni huduma aliyolipia.
// ============================================================

const n = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };
const fedha = v => `TZS ${Math.round(n(v)).toLocaleString('en-US')}`;
const ACHA = 'Zima matangazo: Mipangilio.';

// ---------- RATIBA ----------
// Siku ya mwezi ambayo kila kampeni inatumwa.
export const RATIBA = {
  jiandae: { siku: 10, jina: 'Jiandae na msimu' },
  onyo:    { siku: 15, jina: 'Onyo la mapema la muda' },
  salamu:  { siku: 24, jina: 'Salamu za Krismasi' },
  mwaka:   { siku: 31, jina: 'Muhtasari wa mwaka' },
};

export const kampeniYaLeo = (leo) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(leo || ''));
  if (!m) return null;
  if (m[2] !== '12') return null;              // Desemba pekee
  const siku = parseInt(m[3], 10);
  const k = Object.entries(RATIBA).find(([, v]) => v.siku === siku);
  return k ? k[0] : null;
};

// ---------- NANI ANASTAHILI ----------
const anaruhusu = b => b?.sms_matangazo !== false;
const hai = b => !b?.is_suspended && !!b?.phone;

// Muda wake unaisha katikati ya msimu? Hapo ndipo mfumo
// ungekufa siku ya mauzo makubwa ya mwaka.
export const DIRISHA_LA_ONYO = { kuanzia: '-12-18', hadi: '-01-08' };

export const mudaUnaishaMsimu = (b, leo) => {
  const t = String(b?.token_expiry || b?.trial_end || '').slice(0, 10);
  if (!t) return false;
  const mwaka = parseInt(String(leo).slice(0, 4), 10);
  if (!Number.isFinite(mwaka)) return false;
  return t >= `${mwaka}${DIRISHA_LA_ONYO.kuanzia}` && t <= `${mwaka + 1}${DIRISHA_LA_ONYO.hadi}`;
};

export const wanaostahili = (kampeni, biashara = [], leo = '') => {
  const zote = (biashara || []).filter(hai);
  if (kampeni === 'onyo') {
    // Hii ni taarifa ya huduma aliyolipia, si tangazo — hata
    // aliyezima matangazo anapaswa kujua mfumo wake utakufa.
    return zote.filter(b => mudaUnaishaMsimu(b, leo));
  }
  return zote.filter(anaruhusu).filter(b => b.token_active !== false);
};

// ---------- UJUMBE ----------
export const ujumbeJiandae = () =>
  `Msimu wa sikukuu umeanza. Angalia stoki yako kwenye DukaLangu`
  + ` kabla ya wiki ya Krismasi. ${ACHA} DUKALANGU`;

export const ujumbeOnyo = (b) => {
  const t = String(b?.token_expiry || b?.trial_end || '').slice(0, 10);
  const siku = t.slice(8, 10);
  return `Muda wako wa DukaLangu unaisha tar ${siku} Des — katikati ya msimu.`
       + ` Lipa mapema usikwame siku ya mauzo makubwa. DUKALANGU`;
};

export const ujumbeSalamu = () =>
  `Krismasi njema kutoka DUKALANGU. Tunakutakia mauzo mema`
  + ` na mapumziko mazuri na familia yako.`;

export const ujumbeMwaka = ({ mwaka, jumla, risiti }) => {
  // Mteja asiyeuza chochote hapewi namba za aibu — anapewa
  // salamu pekee. Takwimu ni za kusherehekea, si za kuhukumu.
  if (n(jumla) <= 0) {
    return `Mwaka mpya mwema kutoka DUKALANGU. Tunakutakia mauzo mengi mwaka ${n(mwaka) + 1}.`;
  }
  return `Mwaka ${mwaka} uliuza ${fedha(jumla)}, risiti ${n(risiti).toLocaleString('en-US')}.`
       + ` Hongera! Mwaka mpya mwema kutoka DUKALANGU.`;
};

export const ujumbeWa = (kampeni, b = {}, ziada = {}) => {
  if (kampeni === 'jiandae') return ujumbeJiandae();
  if (kampeni === 'onyo')    return ujumbeOnyo(b);
  if (kampeni === 'salamu')  return ujumbeSalamu();
  if (kampeni === 'mwaka')   return ujumbeMwaka(ziada);
  return null;
};
