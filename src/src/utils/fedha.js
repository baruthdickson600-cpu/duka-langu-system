// ============================================================
// FEDHA — mapato, matumizi, faida na statement
//
// Chanzo kimoja cha ukweli kwa hesabu zote za fedha. Ukurasa
// unaonyesha tu; hesabu zote ziko hapa na zina majaribio.
//
// Miamala miwili ina asili tofauti:
//   mapato  — payment_transactions zenye status 'paid'
//   matumizi — system_expenses zilizolipwa au zilizoandikwa
// Statement inaziunganisha kwenye orodha moja yenye salio
// linalokwenda, ili mtu aone pesa ilivyoingia na kutoka kwa
// mfuatano wa tarehe.
// ============================================================

const n = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

export const tareheYa = x => String(
  x?.paid_at || x?.date || x?.created_at || ''
).slice(0, 10);

export const ndaniYaKipindi = (tarehe, kuanzia, hadi) => {
  const t = String(tarehe || '');
  if (!t) return false;
  if (kuanzia && t < kuanzia) return false;
  if (hadi && t > hadi) return false;
  return true;
};

// ---------- MIAMALA ----------
// Matumizi yanayohesabiwa: yaliyolipwa, au ya taslimu
// yaliyoandikwa. Yanayosubiri malipo si matumizi bado — pesa
// haijatoka, na kuyahesabu kungefanya faida ionekane ndogo
// kuliko ilivyo.
export const matumiziYaliyotoka = (orodha = []) =>
  (orodha || []).filter(m => String(m?.hali || 'imelipwa') === 'imelipwa');

export const miamalaYote = (mapato = [], matumizi = [], kuanzia = null, hadi = null) => {
  const ndani = [];

  (mapato || []).forEach(t => {
    const d = tareheYa(t);
    if (!ndaniYaKipindi(d, kuanzia, hadi)) return;
    ndani.push({
      id: 'in-' + (t.id || Math.random()),
      tarehe: d,
      aina: 'mapato',
      maelezo: t.business_name || t.plan || 'Malipo ya mteja',
      kategoria: t.channel || 'Nyingine',
      kiasi: n(t.amount),
    });
  });

  matumiziYaliyotoka(matumizi).forEach(m => {
    const d = tareheYa(m);
    if (!ndaniYaKipindi(d, kuanzia, hadi)) return;
    ndani.push({
      id: 'out-' + (m.id || Math.random()),
      tarehe: d,
      aina: 'matumizi',
      maelezo: m.description || m.category || 'Matumizi',
      kategoria: m.category || 'Nyingine',
      kiasi: -n(m.amount),
    });
  });

  // Tarehe kwanza, kisha mapato kabla ya matumizi siku moja —
  // salio lisionekane hasi kwa sababu ya mpangilio tu.
  ndani.sort((a, b) =>
    a.tarehe === b.tarehe
      ? (b.kiasi - a.kiasi)
      : (a.tarehe < b.tarehe ? -1 : 1));

  let salio = 0;
  return ndani.map(r => { salio += r.kiasi; return { ...r, salio }; });
};

// ---------- MUHTASARI ----------
export const muhtasariWaFedha = (mapato = [], matumizi = [], kuanzia = null, hadi = null) => {
  const ndaniMapato = (mapato || []).filter(t => ndaniYaKipindi(tareheYa(t), kuanzia, hadi));
  const yaliyotoka = matumiziYaliyotoka(matumizi)
    .filter(m => ndaniYaKipindi(tareheYa(m), kuanzia, hadi));
  const yanayosubiri = (matumizi || [])
    .filter(m => ['inasubiri_malipo', 'imeshindwa'].includes(m?.hali))
    .filter(m => ndaniYaKipindi(tareheYa(m), kuanzia, hadi));

  const jumlaMapato = ndaniMapato.reduce((t, x) => t + n(x.amount), 0);
  const jumlaMatumizi = yaliyotoka.reduce((t, x) => t + n(x.amount), 0);

  return {
    jumlaMapato,
    jumlaMatumizi,
    faida: jumlaMapato - jumlaMatumizi,
    idadiMapato: ndaniMapato.length,
    idadiMatumizi: yaliyotoka.length,
    jumlaInayosubiri: yanayosubiri.reduce((t, x) => t + n(x.amount), 0),
    idadiInayosubiri: yanayosubiri.length,
    // Faida ikishuka chini ya sifuri, biashara imetumia zaidi ya
    // ilivyoingiza kwenye kipindi hiki.
    hasara: jumlaMapato - jumlaMatumizi < 0,
  };
};

// ---------- KWA KATEGORIA ----------
export const matumiziKwaKategoria = (matumizi = [], kuanzia = null, hadi = null) => {
  const ramani = {};
  matumiziYaliyotoka(matumizi)
    .filter(m => ndaniYaKipindi(tareheYa(m), kuanzia, hadi))
    .forEach(m => {
      const k = m.category || 'Nyingine';
      ramani[k] = (ramani[k] || 0) + n(m.amount);
    });
  return Object.entries(ramani)
    .map(([kategoria, kiasi]) => ({ kategoria, kiasi }))
    .sort((a, b) => b.kiasi - a.kiasi);
};

export const mapatoKwaChaneli = (mapato = [], kuanzia = null, hadi = null) => {
  const ramani = {};
  (mapato || [])
    .filter(t => ndaniYaKipindi(tareheYa(t), kuanzia, hadi))
    .forEach(t => {
      const k = t.channel || 'Nyingine';
      ramani[k] = (ramani[k] || 0) + n(t.amount);
    });
  return Object.entries(ramani)
    .map(([chaneli, kiasi]) => ({ chaneli, kiasi }))
    .sort((a, b) => b.kiasi - a.kiasi);
};

// ---------- KIPINDI ----------
const eat = (d = new Date()) => new Date(d.getTime() + 3 * 3600 * 1000);
const siku = d => d.toISOString().slice(0, 10);

export const vipindi = (leo = null) => {
  const sasa = leo ? new Date(leo + 'T00:00:00Z') : eat();
  const y = sasa.getUTCFullYear(), m = sasa.getUTCMonth();
  const mwanzoWaMwezi = siku(new Date(Date.UTC(y, m, 1)));
  const mwishoWaMwezi = siku(new Date(Date.UTC(y, m + 1, 0)));
  return {
    'mwezi-huu':   { jina: 'Mwezi huu',      kuanzia: mwanzoWaMwezi, hadi: mwishoWaMwezi },
    'mwezi-jana':  { jina: 'Mwezi uliopita',
                     kuanzia: siku(new Date(Date.UTC(y, m - 1, 1))),
                     hadi:    siku(new Date(Date.UTC(y, m, 0))) },
    'mwaka-huu':   { jina: 'Mwaka huu',
                     kuanzia: siku(new Date(Date.UTC(y, 0, 1))),
                     hadi:    siku(new Date(Date.UTC(y, 11, 31))) },
    'yote':        { jina: 'Tangu mwanzo',   kuanzia: null, hadi: null },
  };
};

// ---------- KUPAKUA ----------
export const statementCsv = (safu = []) => {
  const kichwa = 'Tarehe,Aina,Maelezo,Kategoria,Kiasi,Salio';
  const safisha = v => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const mistari = (safu || []).map(r => [
    r.tarehe, r.aina, safisha(r.maelezo), safisha(r.kategoria),
    Math.round(r.kiasi), Math.round(r.salio),
  ].join(','));
  return [kichwa, ...mistari].join('\n');
};
