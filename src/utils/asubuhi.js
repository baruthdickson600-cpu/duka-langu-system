// ============================================================
// SMS YA ASUBUHI KWA MHASIBU
//
// KANUNI KUU: SMS inatumwa TU kukiwa na kitu cha kufanya.
//
// Kila siku ikisema "kila kitu sawa", mpokeaji huzoea kuipuuza —
// na siku itakapokuwa na jambo la maana, naye ataipuuza
// vilevile. Ukimya unakuwa na maana: SMS ikifika, kuna kazi.
//
// Isipokuwa moja: Jumatatu inatuma muhtasari mfupi hata kama
// hakuna tatizo, ili ajue mfumo bado unafanya kazi na si kwamba
// umekufa kimya kimya.
//
// Barua pepe ya asubuhi inabeba maelezo marefu. Hii ni ya
// kinachogharimu pesa kisipofanyika LEO. Haipaswi kuirudia.
// ============================================================

const n = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };
const fedha = v => `TZS ${Math.round(n(v)).toLocaleString('en-US')}`;

// Siku zilizobaki hadi tarehe ya malipo. Hasi ikiwa imepita.
export const sikuHadi = (leo, tarehe) => {
  if (!leo || !tarehe) return null;
  const a = Date.parse(leo + 'T00:00:00Z');
  const b = Date.parse(tarehe + 'T00:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((b - a) / 86400000);
};

export const SIKU_ZA_ONYO = 3;

// Jumatatu kwa saa za Afrika Mashariki
export const niJumatatu = (leo) => {
  const d = Date.parse(leo + 'T00:00:00Z');
  return Number.isFinite(d) && new Date(d).getUTCDay() === 1;
};

// ---------- UJUMBE MMOJA MMOJA ----------

// 1. Mishahara haijaidhinishwa na tarehe inakaribia.
//    Hii ndiyo gharama kubwa ya ukimya: tarehe ikifika bila
//    idhini, hakuna anayelipwa.
export const onyoLaMishahara = ({ mzunguko, leo }) => {
  if (!mzunguko) return null;
  if (mzunguko.hali === 'imeidhinishwa' || mzunguko.hali === 'imelipwa') return null;
  const siku = sikuHadi(leo, mzunguko.tarehe_ya_kulipa);
  if (siku === null || siku > SIKU_ZA_ONYO) return null;
  const lini = siku < 0 ? `IMEPITA siku ${-siku}` : siku === 0 ? 'ni LEO' : `siku ${siku}`;
  return {
    aina: 'mishahara',
    kwaMsimamizi: true,
    ujumbe: `Mishahara ${mzunguko.mwezi} (${fedha(mzunguko.jumla)}, watu ${mzunguko.idadi || 0})`
          + ` HAIJAIDHINISHWA. Tarehe ${mzunguko.tarehe_ya_kulipa} — ${lini}. DUKALANGU`,
  };
};

// 2. Salio halitoshi kwa kilichoidhinishwa.
export const onyoLaSalio = ({ salio, ahadi }) => {
  if (salio === null || salio === undefined) return null;
  if (n(ahadi) <= 0) return null;
  if (n(salio) >= n(ahadi)) return null;
  return {
    aina: 'salio',
    kwaMsimamizi: true,
    ujumbe: `Salio ${fedha(salio)}. Kilichoidhinishwa ${fedha(ahadi)}.`
          + ` Pungufu ${fedha(n(ahadi) - n(salio))}. DUKALANGU`,
  };
};

// 3. Malipo yaliyoshindwa — haya hukaa bila mtu kuyaona.
export const onyoLaYaliyoshindwa = ({ mishahara = 0, matumizi = 0, jumla = 0 }) => {
  const idadi = n(mishahara) + n(matumizi);
  if (idadi <= 0) return null;
  const sehemu = [];
  if (n(mishahara) > 0) sehemu.push(`mishahara ${n(mishahara)}`);
  if (n(matumizi) > 0) sehemu.push(`matumizi ${n(matumizi)}`);
  return {
    aina: 'yaliyoshindwa',
    kwaMsimamizi: false,
    ujumbe: `Malipo ${idadi} yameshindwa (${sehemu.join(', ')}), ${fedha(jumla)}.`
          + ` Yarekebishe. DUKALANGU`,
  };
};

// 4. Maombi ya wateja yanayosubiri uthibitisho wake.
export const onyoLaMaombi = ({ idadi = 0, jumla = 0 }) => {
  if (n(idadi) <= 0) return null;
  return {
    aina: 'maombi',
    kwaMsimamizi: false,
    ujumbe: `Maombi ${n(idadi)} ya malipo (${fedha(jumla)}) yanasubiri uthibitisho wako. DUKALANGU`,
  };
};

// 5. Muhtasari wa Jumatatu — uthibitisho kwamba mfumo hai.
export const muhtasariWaWiki = ({ mapato = 0, matumizi = 0 }) => ({
  aina: 'wiki',
  kwaMsimamizi: false,
  ujumbe: `Wiki iliyopita: mapato ${fedha(mapato)}, matumizi ${fedha(matumizi)},`
        + ` faida ${fedha(n(mapato) - n(matumizi))}. Hakuna linalosubiri. DUKALANGU`,
});

// ---------- KUKUSANYA ----------
export const ujumbeWaAsubuhi = (hali = {}) => {
  const { leo } = hali;
  const zote = [
    onyoLaMishahara({ mzunguko: hali.mzunguko, leo }),
    onyoLaSalio({ salio: hali.salio, ahadi: hali.ahadi }),
    onyoLaYaliyoshindwa(hali.yaliyoshindwa || {}),
    onyoLaMaombi(hali.maombi || {}),
  ].filter(Boolean);

  // Hakuna la kufanya: kimya, isipokuwa Jumatatu.
  if (!zote.length) {
    return niJumatatu(leo) ? [muhtasariWaWiki(hali.wiki || {})] : [];
  }
  return zote;
};

export const kwaMhasibu = orodha => (orodha || []).map(x => x.ujumbe);
export const kwaMsimamizi = orodha => (orodha || []).filter(x => x.kwaMsimamizi).map(x => x.ujumbe);
