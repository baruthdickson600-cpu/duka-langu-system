// ============================================================
// utendaji.js — kupima kazi za wafanyakazi wa DukaLangu
//
// KANUNI MOJA INAYOONGOZA FAILI HII:
//   Tunahesabu kile mfumo umerekodi, si kile tunachokisia.
//   Kila namba hapa inatoka kwenye kitendo halisi chenye
//   muhuri wa muda na jina la aliyekifanya. Hakuna makadirio,
//   hakuna alama ya jumla ya "ubora" niliyoibuni.
//
//   Sababu: namba hizi zinaweza kutumika kumhukumu mtu kazini.
//   Namba iliyobuniwa ingeonekana sawa na halisi kwenye skrini,
//   na hakuna njia ya mtu kujitetea dhidi yake.
//
// VYANZO (jedwali halisi za mfumo):
//   login_logs        — kuingia mfumoni (uwajibikaji wa kila siku)
//   support_tickets   — tiketi alizochukua na kufunga
//   ticket_messages   — majibu aliyoandika kwa wateja
//   customer_visits   — ziara za wakala kwa wateja
//   simu_kumbukumbu   — simu alizopiga kwa wateja
//   businesses        — wateja aliowasajili
//   payment_requests  — malipo aliyoyashughulikia
//
// KISICHOPIMIKA (na ndiyo maana hakipo):
//   - ubora wa jibu alilomwandikia mteja
//   - muda aliokaa kwenye mfumo (hatuurekodi)
//   - kazi aliyofanya nje ya mfumo (simu binafsi, mikutano)
//   Mtu anayefanya kazi vizuri nje ya mfumo ataonekana dhaifu hapa.
// ============================================================

export const VYEO_VYA_DUKALANGU = ['admin', 'marketing', 'supervisor', 'agent', 'accountant'];

/** Siku kwa saa za Afrika Mashariki, kwa umbo 2027-01-01. */
export function sikuYa(wakati, saaZaEneo = 3) {
  if (!wakati) return null;
  const d = new Date(wakati);
  if (isNaN(d)) return null;
  const k = new Date(d.getTime() + saaZaEneo * 3600000);
  return k.toISOString().slice(0, 10);
}

/** Orodha ya siku kati ya mbili (pamoja na zote mbili). */
export function sikuKatiYa(kuanzia, hadi) {
  const a = new Date(kuanzia + 'T00:00:00Z').getTime();
  const b = new Date(hadi + 'T00:00:00Z').getTime();
  if (!isFinite(a) || !isFinite(b) || b < a) return [];
  const z = [];
  for (let t = a; t <= b; t += 86400000) z.push(new Date(t).toISOString().slice(0, 10));
  return z;
}

const ndaniYa = (siku, kuanzia, hadi) => !!siku && siku >= kuanzia && siku <= hadi;

/** Je cheo hiki ni cha mfanyakazi wa DukaLangu? */
export function niWaDukaLangu(cheo) {
  return VYEO_VYA_DUKALANGU.includes(String(cheo || '').toLowerCase());
}

/**
 * Hesabu utendaji wa kila mfanyakazi kwa kipindi.
 *
 * Kila chanzo ni hiari — kisipokuwepo, namba yake ni sufuri,
 * SI makisio. Mfumo usiorekodi ziara hauoneshi ziara feki.
 */
export function hesabuUtendaji({
  watu = [],
  logins = [],
  tiketi = [],
  ujumbe = [],
  ziara = [],
  simu = [],
  maduka = [],
  malipo = [],
  kuanzia,
  hadi,
  saaZaEneo = 3,
} = {}) {
  if (!kuanzia || !hadi) return [];
  const S = w => sikuYa(w, saaZaEneo);

  const wafanyakazi = watu.filter(u => niWaDukaLangu(u?.role));
  const kwaId = new Map();
  for (const u of wafanyakazi) {
    kwaId.set(String(u.id), {
      id: u.id,
      jina: u.name || u.email || '—',
      email: u.email || '',
      simu: u.phone || '',
      cheo: String(u.role || '').toLowerCase(),
      hai: u.is_active !== false,
      sikuZaKuingia: new Set(),
      mwisho: null,               // kitendo cha mwisho (wakati wowote)
      tiketiAlizochukua: 0,
      tiketiAlizofunga: 0,
      majibuKwaWateja: 0,
      majibuYaNdani: 0,
      ziara: 0,
      simuAlizopiga: 0,
      watejaWapya: 0,
      malipoAliyoshughulikia: 0,
      mudaWaKujibu: [],           // saa kati ya tiketi kufika na jibu la kwanza
      kwaSiku: {},                // '2027-01-01': { ... }
    });
  }

  const pataSiku = (p, siku) => {
    if (!p.kwaSiku[siku]) {
      p.kwaSiku[siku] = {
        ameingia: false, tiketi: 0, kufunga: 0, majibu: 0,
        ziara: 0, simu: 0, wateja: 0, malipo: 0,
      };
    }
    return p.kwaSiku[siku];
  };
  const wekaMwisho = (p, w) => {
    const t = new Date(w).getTime();
    if (isFinite(t) && (!p.mwisho || t > p.mwisho)) p.mwisho = t;
  };

  // ---------- 1. KUINGIA MFUMONI ----------
  for (const l of logins) {
    const p = kwaId.get(String(l?.user_id)); if (!p) continue;
    const s = S(l.created_at); if (!ndaniYa(s, kuanzia, hadi)) continue;
    p.sikuZaKuingia.add(s);
    pataSiku(p, s).ameingia = true;
    wekaMwisho(p, l.created_at);
  }

  // ---------- 2. TIKETI ----------
  for (const tk of tiketi) {
    const p = kwaId.get(String(tk?.assigned_to)); if (!p) continue;

    const sChukua = S(tk.taken_at || tk.assigned_at || tk.created_at);
    if (ndaniYa(sChukua, kuanzia, hadi)) {
      p.tiketiAlizochukua++;
      pataSiku(p, sChukua).tiketi++;
      wekaMwisho(p, tk.taken_at || tk.assigned_at || tk.created_at);
    }

    if (tk.status === 'closed' || tk.status === 'imefungwa') {
      const sFunga = S(tk.closed_at);
      if (ndaniYa(sFunga, kuanzia, hadi)) {
        p.tiketiAlizofunga++;
        pataSiku(p, sFunga).kufunga++;
        wekaMwisho(p, tk.closed_at);
      }
    }
  }

  // ---------- 3. MAJIBU KWA WATEJA ----------
  // Jibu la kwanza kwa kila tiketi linatupa muda wa kujibu.
  const tiketiKwaId = new Map(tiketi.map(x => [String(x?.id), x]));
  const jibuLaKwanza = new Map();
  const zilizopangwa = [...ujumbe].sort(
    (a, b) => new Date(a?.created_at || 0) - new Date(b?.created_at || 0)
  );

  for (const m of zilizopangwa) {
    const p = kwaId.get(String(m?.sender_id)); if (!p) continue;
    const s = S(m.created_at); if (!ndaniYa(s, kuanzia, hadi)) continue;

    if (m.ni_ndani === true) { p.majibuYaNdani++; }
    else {
      p.majibuKwaWateja++;
      pataSiku(p, s).majibu++;

      const tid = String(m.ticket_id);
      if (!jibuLaKwanza.has(tid)) {
        jibuLaKwanza.set(tid, true);
        const tk = tiketiKwaId.get(tid);
        if (tk?.created_at) {
          const saa = (new Date(m.created_at) - new Date(tk.created_at)) / 3600000;
          // Saa hasi = muhuri wa muda mbovu. Tunaiacha badala ya
          // kuihesabu — namba moja mbovu inaharibu wastani wote.
          if (isFinite(saa) && saa >= 0) p.mudaWaKujibu.push(saa);
        }
      }
    }
    wekaMwisho(p, m.created_at);
  }

  // ---------- 4. ZIARA ----------
  for (const z of ziara) {
    const p = kwaId.get(String(z?.agent_id)); if (!p) continue;
    const s = S(z.created_at); if (!ndaniYa(s, kuanzia, hadi)) continue;
    p.ziara++;
    pataSiku(p, s).ziara++;
    wekaMwisho(p, z.created_at);
  }

  // ---------- 5. SIMU ----------
  for (const k of simu) {
    const p = kwaId.get(String(k?.user_id)); if (!p) continue;
    const s = S(k.created_at); if (!ndaniYa(s, kuanzia, hadi)) continue;
    p.simuAlizopiga++;
    pataSiku(p, s).simu++;
    wekaMwisho(p, k.created_at);
  }

  // ---------- 6. WATEJA WAPYA ----------
  // Duka linahesabiwa kwa aliyelisajili, au kwa promo code yake.
  const kwaPromo = new Map();
  for (const u of wafanyakazi) {
    const c = String(u.promo_code || '').trim().toUpperCase();
    if (c) kwaPromo.set(c, String(u.id));
  }
  for (const b of maduka) {
    const s = S(b?.created_at); if (!ndaniYa(s, kuanzia, hadi)) continue;
    let id = b?.created_by ? String(b.created_by) : null;
    if (!kwaId.has(id)) {
      const c = String(b?.promo_code || '').trim().toUpperCase();
      id = c ? kwaPromo.get(c) : null;
    }
    const p = id ? kwaId.get(id) : null; if (!p) continue;
    p.watejaWapya++;
    pataSiku(p, s).wateja++;
  }

  // ---------- 7. MALIPO ----------
  for (const m of malipo) {
    const mtu = m?.approved_by || m?.processed_by || m?.recorded_by || m?.confirmed_by;
    const p = kwaId.get(String(mtu)); if (!p) continue;
    const s = S(m.approved_at || m.processed_at || m.updated_at || m.created_at);
    if (!ndaniYa(s, kuanzia, hadi)) continue;
    p.malipoAliyoshughulikia++;
    pataSiku(p, s).malipo++;
    wekaMwisho(p, m.approved_at || m.processed_at || m.updated_at || m.created_at);
  }

  // ---------- MAHITIMISHO ----------
  const sikuZote = sikuKatiYa(kuanzia, hadi).length || 1;
  return [...kwaId.values()].map(p => {
    const vitendo = p.tiketiAlizochukua + p.majibuKwaWateja + p.ziara
                  + p.simuAlizopiga + p.watejaWapya + p.malipoAliyoshughulikia;
    const wastani = p.mudaWaKujibu.length
      ? p.mudaWaKujibu.reduce((a, b) => a + b, 0) / p.mudaWaKujibu.length
      : null;
    return {
      ...p,
      sikuZaKuingia: p.sikuZaKuingia.size,
      sikuZote,
      asilimiaYaKuingia: Math.round((p.sikuZaKuingia.size / sikuZote) * 100),
      vitendoJumla: vitendo,
      wastaniWaKujibuSaa: wastani === null ? null : Math.round(wastani * 10) / 10,
      mwisho: p.mwisho ? new Date(p.mwisho).toISOString() : null,
    };
  }).sort((a, b) => b.vitendoJumla - a.vitendoJumla || a.jina.localeCompare(b.jina));
}

/**
 * Uwajibikaji wa leo: nani ameingia, nani hajaingia,
 * nani ameingia lakini hajafanya chochote.
 */
export function uwajibikajiWaLeo(safu = []) {
  const hai = safu.filter(p => p.hai);
  const wameingia = hai.filter(p => p.sikuZaKuingia > 0);
  const wamefanya = wameingia.filter(p => p.vitendoJumla > 0);
  return {
    jumla: hai.length,
    wameingia: wameingia.length,
    hawajaingia: hai.filter(p => p.sikuZaKuingia === 0),
    wamefanyaKazi: wamefanya.length,
    wameingiaBilaKazi: wameingia.filter(p => p.vitendoJumla === 0),
  };
}

/** Safu zinazomhusu cheo — si kila kazi inamhusu kila mtu. */
export function safuZaCheo(cheo) {
  const msingi = ['sikuZaKuingia'];
  switch (String(cheo || '').toLowerCase()) {
    case 'agent':      return [...msingi, 'ziara', 'simuAlizopiga', 'watejaWapya', 'majibuKwaWateja'];
    case 'marketing':  return [...msingi, 'watejaWapya', 'simuAlizopiga', 'majibuKwaWateja'];
    case 'supervisor': return [...msingi, 'ziara', 'tiketiAlizochukua', 'tiketiAlizofunga', 'majibuKwaWateja'];
    case 'accountant': return [...msingi, 'malipoAliyoshughulikia', 'tiketiAlizochukua', 'majibuKwaWateja'];
    case 'admin':      return [...msingi, 'tiketiAlizochukua', 'tiketiAlizofunga', 'majibuKwaWateja', 'malipoAliyoshughulikia'];
    default:           return [...msingi, 'tiketiAlizochukua', 'majibuKwaWateja'];
  }
}

export const LEBO = {
  sikuZaKuingia: 'Siku aliyoingia',
  tiketiAlizochukua: 'Tiketi alizochukua',
  tiketiAlizofunga: 'Tiketi alizofunga',
  majibuKwaWateja: 'Majibu kwa wateja',
  majibuYaNdani: 'Maelezo ya ndani',
  ziara: 'Ziara',
  simuAlizopiga: 'Simu alizopiga',
  watejaWapya: 'Wateja wapya',
  malipoAliyoshughulikia: 'Malipo aliyoshughulikia',
  vitendoJumla: 'Vitendo jumla',
  wastaniWaKujibuSaa: 'Wastani wa kujibu (saa)',
};

export default {
  hesabuUtendaji, uwajibikajiWaLeo, safuZaCheo, sikuYa, sikuKatiYa,
  niWaDukaLangu, VYEO_VYA_DUKALANGU, LEBO,
};
