// ============================================================
// malipoMuda.js — kiasi cha malipo na siku kinazoleta
//
// CHANZO KIMOJA cha hesabu hii, kinachotumika sehemu mbili:
//   - kivinjari: kumwonyesha mteja atapata siku ngapi
//   - seva:      kuamua siku za kuandika kwenye database
//
// KWA NINI SEHEMU MBILI ZITUMIE FAILI MOJA:
//   Kabla ya hapa, kivinjari kilikuwa kinatuma `days` na seva
//   ikaihifadhi kama ilivyo. Mtu aliyejua kufungua DevTools
//   angeweza kutuma kiasi cha mwezi mmoja na siku 3650.
//   Sasa seva inahesabu yenyewe; cha kivinjari ni maonyesho tu.
//
// SHERIA ZA HESABU:
//   siku = (kiasi / bei ya mwezi) × 30, kikizungushwa
//   Mteja akilipa zaidi ya mwezi mmoja lakini si mara mbili
//   kamili (mfano 20,000 kwa bei ya 15,000), anapata siku 40 —
//   si siku 30 na kupoteza 5,000, wala si siku 60 bure.
// ============================================================

export const SIKU_ZA_MWEZI = 30;
export const MIEZI_MINGI_ZAIDI = 24;   // kinga ya makosa ya kuandika

/** Bei ya mwezi mmoja kwa kifurushi husika. */
export function beiYaMwezi({ plan, settings, plans }) {
  const id = String(plan || 'basic').toLowerCase();
  const k = plans?.[id] || plans?.basic || null;
  const beiYaPlan = Number(k?.price) || 15000;
  // Admin anaweza kubadilisha bei ya Basic kwenye mipangilio.
  if (id === 'basic') {
    const iliyowekwa = parseInt(settings?.system_price, 10);
    if (Number.isFinite(iliyowekwa) && iliyowekwa > 0) return iliyowekwa;
  }
  return beiYaPlan;
}

/**
 * Hesabu siku zinazotokana na kiasi.
 *
 * @returns {{sawa:boolean, siku:number, miezi:number, kiasi:number,
 *            kosa:string|null, kamili:boolean}}
 *   `kamili` = kiasi ni mara kamili ya bei (mf. 45,000 kwa 15,000)
 */
export function sikuKutokaKiasi({ kiasi, bei }) {
  const b = Number(bei);
  const tupu = { sawa: false, siku: 0, miezi: 0, kiasi: 0, kamili: false };

  if (!Number.isFinite(b) || b <= 0) {
    return { ...tupu, kosa: 'Bei ya mfumo haijulikani. Wasiliana na msimamizi.' };
  }

  // Ondoa nafasi, koma na herufi — mteja anaandika "45,000" au "45 000".
  const n = typeof kiasi === 'string'
    ? Number(kiasi.replace(/[^\d.]/g, ''))
    : Number(kiasi);

  if (!Number.isFinite(n) || n <= 0) {
    return { ...tupu, kosa: 'Weka kiasi unachotaka kulipa.' };
  }
  if (!Number.isInteger(n)) {
    return { ...tupu, kosa: 'Weka kiasi kamili, bila senti.' };
  }
  if (n < b) {
    return { ...tupu, kiasi: n,
      kosa: `Kiasi cha chini ni TZS ${b.toLocaleString('en-US')} (mwezi mmoja).` };
  }
  if (n > b * MIEZI_MINGI_ZAIDI) {
    return { ...tupu, kiasi: n,
      kosa: `Kiasi cha juu ni TZS ${(b * MIEZI_MINGI_ZAIDI).toLocaleString('en-US')} (miezi ${MIEZI_MINGI_ZAIDI}).` };
  }

  const siku = Math.round((n / b) * SIKU_ZA_MWEZI);
  return {
    sawa: true,
    siku,
    miezi: n / b,
    kiasi: n,
    kamili: n % b === 0,
    kosa: null,
  };
}

/** Kiasi kinachohitajika kwa miezi fulani. */
export function kiasiChaMiezi(miezi, bei) {
  const m = Math.max(1, Math.round(Number(miezi) || 1));
  return m * (Number(bei) || 0);
}

/**
 * Tarehe mpya ya kuisha.
 * Siku zinaongezwa JUU ya muda uliopo, si kuubadilisha —
 * mteja anayelipa mapema asipoteze siku alizobakiza.
 */
export function tareheMpya({ mwishoWaSasa, siku, sasa = Date.now() }) {
  const s = Number(siku) || 0;
  const wa = mwishoWaSasa ? new Date(mwishoWaSasa).getTime() : NaN;
  const anzia = Number.isFinite(wa) && wa > sasa ? wa : sasa;
  return new Date(anzia + s * 86400000);
}

/** Maneno ya kumwonyesha mteja: "miezi 3" au "siku 40". */
export function mudaKwaManeno(siku) {
  const s = Math.round(Number(siku) || 0);
  if (s <= 0) return '—';
  if (s % SIKU_ZA_MWEZI === 0) {
    const m = s / SIKU_ZA_MWEZI;
    if (m === 1) return 'mwezi 1';
    if (m === 12) return 'mwaka 1';
    return `miezi ${m}`;
  }
  return `siku ${s}`;
}

export default {
  beiYaMwezi, sikuKutokaKiasi, kiasiChaMiezi, tareheMpya, mudaKwaManeno,
  SIKU_ZA_MWEZI, MIEZI_MINGI_ZAIDI,
};
