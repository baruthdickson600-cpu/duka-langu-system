// ============================================================
// ofa2027.js — ofa ya siku 5 ya mwaka mpya
//
// MTIRIRIKO:
//   1. Kivinjari kinatuma tokeni ya mtumiaji aliyeingia.
//   2. Seva inathibitisha tokeni (hatuamini kivinjari).
//   3. Tunatafuta biashara YAKE — si ile aliyoomba.
//   4. SQL `dl_ofa_2027` inatoa siku 5 — mara moja tu.
//   5. SMS inatumwa kumwambia.
//
// KWA NINI TUNATHIBITISHA TOKENI:
//   Bila hiyo, mtu yeyote angeweza kutuma id ya duka la mtu
//   mwingine. Hata kama ofa ni ya bure, isingekuwa sahihi
//   mtu kuamua kwa niaba ya duka asilolimiliki.
//
// KWA NINI SIKU HAZISOMWI KISHA KUANDIKWA HAPA:
//   Hesabu yote iko ndani ya SQL kwenye sentensi moja. Mtu
//   akibonyeza mara mbili kwa pamoja, Postgres inahakikisha
//   mmoja tu anashinda. Tukihesabu hapa, wangeweza kupata 10.
//
// SMS IKISHINDIKANA:
//   Siku ZIMESHATOLEWA. Hatuzirudishi — mteja asipoteze ofa
//   kwa sababu ya tatizo la mtandao wa SMS. Tunamwambia
//   kwenye skrini na tunaandika kwenye kumbukumbu.
// ============================================================

export const SIKU_ZA_OFA = 5;

// ============================================================
// NANI ANASTAHILI
//
// Zawadi ni ya WATEJA wa DukaLangu — wenye maduka wanaolipia
// mfumo. SI ya wafanyakazi wa DukaLangu wenyewe.
//
// Cheo kinasomwa KUTOKA DATABASE, si kutoka kwenye ombi.
// Kinachotumwa na kivinjari kinaweza kudanganywa.
// ============================================================
export const VYEO_VYA_DUKALANGU = ['admin', 'marketing', 'supervisor', 'agent', 'accountant'];

/** Je cheo hiki ni cha mfanyakazi wa DukaLangu (si mteja)? */
export function niMfanyakaziWaDukaLangu(cheo) {
  return VYEO_VYA_DUKALANGU.includes(String(cheo || '').toLowerCase());
}

/** Namba ya Tanzania katika umbo la 255XXXXXXXXX, au tupu. */
export function sanifishaSimu(mbichi) {
  const t = String(mbichi || '').replace(/\D/g, '');
  let n = t;
  if (n.startsWith('255')) n = n.slice(3);
  else if (n.startsWith('0')) n = n.slice(1);
  if (!/^[67]\d{8}$/.test(n)) return '';
  return '255' + n;
}

/** Ujumbe wa SMS. Mfupi kuliko herufi 160 ili usigawanyike. */
export function ujumbeWaOfa({ jina, sikuZote }) {
  const d = Number(sikuZote) || 0;
  const salamu = 'Heri ya Mwaka Mpya 2027 kutoka DukaLangu!';
  const zawadi = `Umepewa siku ${SIKU_ZA_OFA} za ZAWADI.`;
  const hali = d > 0 ? ` Sasa una siku ${d}.` : '';
  const ujumbe = `${salamu} ${zawadi}${hali} Asante kwa kuwa nasi.`;
  return ujumbe.length <= 160 ? ujumbe : `${salamu} ${zawadi}`;
}

/**
 * Tafuta biashara ya mtumiaji aliyethibitishwa, na uhakikishe
 * ni mteja — si mfanyakazi wa DukaLangu.
 *
 * Hatua ya cheo inakuja KWANZA kwa makusudi: mfanyakazi wa
 * DukaLangu anayebahatika kuwa na `business_id` au duka lake
 * binafsi asipate zawadi kwa mlango wa nyuma.
 */
export async function biasharaYake(sb, uid) {
  // 1) Cheo chake — kutoka database
  let safu = null;
  try {
    const { data, error } = await sb.from('users')
      .select('role, business_id').eq('id', uid).maybeSingle();
    if (error) return { kosa: error.message };
    safu = data || null;
  } catch (e) { return { kosa: e?.message || 'db' }; }

  if (safu && niMfanyakaziWaDukaLangu(safu.role)) {
    return { bid: null, ni_mfanyakazi: true };
  }

  // 2) Mwenye duka
  try {
    const { data, error } = await sb.from('businesses')
      .select('id').eq('owner_id', uid).limit(1);
    if (error) return { kosa: error.message };
    if (Array.isArray(data) && data[0]) return { bid: data[0].id };
  } catch (e) { return { kosa: e?.message || 'db' }; }

  // 3) Mfanyakazi wa duka — zawadi inakwenda kwenye duka lake
  if (safu?.business_id) return { bid: safu.business_id };

  return { bid: null };
}

/**
 * Mtiririko mzima.
 * @param {object} p
 * @param {object}   p.sb      — supabase client (service_role)
 * @param {function} p.tuma    — (simu, ujumbe) => Promise<{ok}>
 * @param {string}   p.tokeni  — access token ya mtumiaji
 */
export async function ofaFlow({ sb, tuma, tokeni }) {
  if (!sb) {
    return { status: 500, payload: { ok: false, sababu: 'mfumo',
      error: 'Mfumo haujawekwa vizuri. Wasiliana na msimamizi.' } };
  }
  if (!tokeni) {
    return { status: 401, payload: { ok: false, sababu: 'hujaingia',
      error: 'Tafadhali ingia kwanza.' } };
  }

  // ---------- 1. Nani huyu? ----------
  let uid = null;
  try {
    const { data, error } = await sb.auth.getUser(tokeni);
    if (error || !data?.user?.id) {
      return { status: 401, payload: { ok: false, sababu: 'tokeni',
        error: 'Kipindi chako kimeisha. Ingia tena.' } };
    }
    uid = data.user.id;
  } catch (e) {
    return { status: 401, payload: { ok: false, sababu: 'tokeni',
      error: 'Kipindi chako kimeisha. Ingia tena.' } };
  }

  // ---------- 2. Duka lake ----------
  const { bid, kosa, ni_mfanyakazi } = await biasharaYake(sb, uid);
  if (ni_mfanyakazi) {
    return { status: 200, payload: { ok: false, sababu: 'mfanyakazi',
      error: 'Zawadi hii ni kwa wateja wa DukaLangu.' } };
  }
  if (kosa) {
    return { status: 500, payload: { ok: false, sababu: 'database',
      error: 'Mfumo umeshindwa kusoma taarifa zako. Jaribu tena.' },
      siri: String(kosa).slice(0, 160) };
  }
  if (!bid) {
    return { status: 200, payload: { ok: false, sababu: 'hakuna-duka',
      error: 'Hatukupata duka lako. Wasiliana nasi.' } };
  }

  // ---------- 3. Toa ofa (mara moja tu) ----------
  let r = null;
  try {
    const { data, error } = await sb.rpc('dl_ofa_2027', { p_business: bid });
    if (error) {
      return { status: 500, payload: { ok: false, sababu: 'rpc',
        error: 'Mfumo umeshindwa kutoa ofa. Jaribu tena.' },
        siri: String(error.message).slice(0, 160) };
    }
    r = Array.isArray(data) ? data[0] : data;
  } catch (e) {
    return { status: 500, payload: { ok: false, sababu: 'rpc',
      error: 'Mfumo umeshindwa kutoa ofa. Jaribu tena.' },
      siri: String(e?.message || e).slice(0, 160) };
  }

  if (!r || !r.imetolewa) {
    const kwanini = r?.sababu === 'ameshachukua'
      ? 'Umeshapata ofa hii. Asante!'
      : 'Hatukupata duka lako. Wasiliana nasi.';
    return { status: 200, payload: {
      ok: false, sababu: r?.sababu || 'haijatolewa',
      sikuZote: r?.siku_zote ?? null, error: kwanini } };
  }

  // ---------- 4. SMS ----------
  // Ikishindikana, ofa INABAKI. Hatuirudishi.
  let sms = 'haijatumwa';
  const simu = sanifishaSimu(r.simu);
  if (simu && typeof tuma === 'function') {
    try {
      const j = await tuma(simu, ujumbeWaOfa({ jina: r.jina, sikuZote: r.siku_zote }));
      sms = j?.ok ? 'imetumwa' : 'imeshindikana';
    } catch { sms = 'imeshindikana'; }
  } else if (!simu) {
    sms = 'hana-simu';
  }

  // Hifadhi hali ya SMS ili admin aone kwenye ripoti.
  // Ikishindikana, haibadilishi chochote kwa mteja.
  try { await sb.from('businesses').update({ ofa_2027_sms: sms }).eq('id', bid); } catch {}

  return { status: 200, payload: {
    ok: true,
    siku: SIKU_ZA_OFA,
    sikuZote: r.siku_zote,
    mwisho: r.mwisho,
    sms,
  } };
}

export default { ofaFlow, ujumbeWaOfa, sanifishaSimu, biasharaYake,
  niMfanyakaziWaDukaLangu, SIKU_ZA_OFA, VYEO_VYA_DUKALANGU };
