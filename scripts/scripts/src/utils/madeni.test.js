import { describe, it, expect } from 'vitest';
import {
  salio, haliYaDeni, limechelewa, sikuZaKuchelewa, jumlaYaMalipo, malipoHalisi,
  madeniYa, salioLaMtu, muhtasari, wadaiwa,
  anawezaKuandika, anawezaKufuta, sababuYaKutofuta, anawezaKulipa,
  wapokeajiWaArifa, VYEO_VYA_ARIFA,
  smsDeniJipya, smsUkumbusho, smsLimelipwa, smsAsantePoMalipo, smsLimefutwa,
  sehemuZaSms, HALI_YA_DENI, haliLab,
} from './madeni';

const MHASIBU = { id: 'u-acc', role: 'accountant', name: 'Damas', phone: '0629072166', is_active: true };
const ADMIN   = { id: 'u-adm', role: 'admin', name: 'Baruth', phone: '0628986770', is_active: true };
const MASOKO  = { id: 'u-mkt', role: 'marketing', name: 'Asha', phone: '0713000002', is_active: true };
const WAKALA  = { id: 'u-ag',  role: 'agent', name: 'Juma', phone: '0713000003', is_active: true };

const deni = (o = {}) => ({ id: 'd1', user_id: 'u-ag', jina: 'Juma', amount: 100000, status: 'unpaid', ...o });
const lipo = (o = {}) => ({ id: 'p1', debt_id: 'd1', amount: 40000, status: 'paid', ...o });

describe('salio', () => {
  it('bila malipo, salio ni deni lote', () => {
    expect(salio(deni(), [])).toBe(100000);
  });

  it('malipo yanapunguza salio', () => {
    expect(salio(deni(), [lipo()])).toBe(60000);
  });

  // Hii ndiyo muhimu: mtu anaweza kuanzisha malipo asiyoyamaliza
  it('malipo yanayosubiri HAYAPUNGUZI deni', () => {
    expect(salio(deni(), [lipo({ status: 'pending' })])).toBe(100000);
    expect(salio(deni(), [lipo({ status: 'failed' })])).toBe(100000);
  });

  it('malipo ya deni lingine hayahesabiwi', () => {
    expect(salio(deni(), [lipo({ debt_id: 'd2' })])).toBe(100000);
  });

  it('kulipa zaidi hakuleti salio hasi', () => {
    expect(salio(deni(), [lipo({ amount: 150000 })])).toBe(0);
  });

  it('deni lililofutwa halina salio', () => {
    expect(salio(deni({ status: 'cancelled' }), [])).toBe(0);
  });

  it('kiasi kibovu hakileti NaN', () => {
    expect(salio(deni({ amount: 'abc' }), [])).toBe(0);
    expect(salio(deni(), [lipo({ amount: null })])).toBe(100000);
  });
});

describe('hali', () => {
  it('inatokana na salio, si na safu ya status', () => {
    // Safu inasema 'unpaid' lakini malipo yanaonyesha limelipwa
    const d = deni({ status: 'unpaid' });
    expect(haliYaDeni(d, [lipo({ amount: 100000 })])).toBe('paid');
  });
  it('sehemu', () => expect(haliYaDeni(deni(), [lipo()])).toBe('partial'));
  it('halijalipwa', () => expect(haliYaDeni(deni(), [])).toBe('unpaid'));
  it('lililofutwa linabaki limefutwa hata kama lina malipo', () => {
    expect(haliYaDeni(deni({ status: 'cancelled' }), [lipo()])).toBe('cancelled');
  });
  it('kila hali ina jina na rangi', () => {
    Object.keys(HALI_YA_DENI).forEach(k => {
      expect(haliLab(k)).toBeTruthy();
      expect(HALI_YA_DENI[k].rangi).toMatch(/^#/);
    });
  });
});

describe('kuchelewa', () => {
  const SASA = Date.parse('2026-12-02T09:00:00+03:00');

  // Hesabu lazima iwe ya saa za Tanzania, si za kompyuta.
  // Jaribio hili lingeshindwa kama tungetumia setHours().
  it('haitegemei saa za kompyuta ya mtumiaji', () => {
    // Saa 1 usiku EAT ya tarehe 2 — bado ni tarehe 1 huko Marekani
    const usiku = Date.parse('2026-12-02T01:00:00+03:00');
    expect(sikuZaKuchelewa(deni({ due_date: '2026-12-01' }), usiku)).toBe(1);
    expect(limechelewa(deni({ due_date: '2026-12-01' }), [], usiku)).toBe(true);
    // Deni linaloisha leo halijachelewa bado
    expect(limechelewa(deni({ due_date: '2026-12-02' }), [], usiku)).toBe(false);
  });

  it('tarehe mbovu hairudishi NaN', () => {
    expect(sikuZaKuchelewa(deni({ due_date: 'si-tarehe' }), SASA)).toBe(0);
    expect(limechelewa(deni({ due_date: 'si-tarehe' }), [], SASA)).toBe(false);
  });
  it('tarehe imepita', () => {
    expect(limechelewa(deni({ due_date: '2026-11-20' }), [], SASA)).toBe(true);
    expect(sikuZaKuchelewa(deni({ due_date: '2026-11-20' }), SASA)).toBe(12);
  });
  it('tarehe ya mbeleni si kuchelewa', () => {
    expect(limechelewa(deni({ due_date: '2026-12-20' }), [], SASA)).toBe(false);
  });
  it('lililolipwa halijachelewa', () => {
    expect(limechelewa(deni({ due_date: '2026-11-01' }), [lipo({ amount: 100000 })], SASA)).toBe(false);
  });
  it('bila tarehe si kuchelewa', () => {
    expect(limechelewa(deni(), [], SASA)).toBe(false);
    expect(sikuZaKuchelewa(deni(), SASA)).toBe(0);
  });
});

describe('muhtasari', () => {
  const madeni = [
    deni({ id: 'd1', user_id: 'u-ag',  amount: 100000 }),
    deni({ id: 'd2', user_id: 'u-ag',  amount: 50000 }),
    deni({ id: 'd3', user_id: 'u-mkt', amount: 30000 }),
    deni({ id: 'd4', user_id: 'u-acc', amount: 20000, status: 'cancelled' }),
  ];
  const malipo = [lipo({ debt_id: 'd1', amount: 40000 }), lipo({ id: 'p2', debt_id: 'd3', amount: 30000 })];

  it('lililofutwa halihesabiwi popote', () => {
    const m = muhtasari(madeni, malipo);
    expect(m.madeni).toBe(3);
    expect(m.jumla).toBe(180000);
  });

  it('salio na kilicholipwa', () => {
    const m = muhtasari(madeni, malipo);
    expect(m.salio).toBe(110000);      // 60000 + 50000 + 0
    expect(m.limelipwa).toBe(70000);
  });

  it('wadaiwa ni watu, si madeni', () => {
    // u-ag ana madeni mawili lakini ni mdaiwa mmoja; u-mkt amemaliza
    expect(muhtasari(madeni, malipo).wadaiwa).toBe(1);
  });

  it('orodha ya wadaiwa, mkubwa kwanza', () => {
    const w = wadaiwa(madeni, malipo);
    expect(w).toHaveLength(1);
    expect(w[0].user_id).toBe('u-ag');
    expect(w[0].salio).toBe(110000);
    expect(w[0].idadi).toBe(2);
  });

  it('salio la mtu mmoja', () => {
    expect(salioLaMtu('u-ag', madeni, malipo)).toBe(110000);
    expect(salioLaMtu('u-mkt', madeni, malipo)).toBe(0);
    expect(salioLaMtu('u-acc', madeni, malipo)).toBe(0);   // limefutwa
  });

  it('madeniYa haitoi yaliyofutwa', () => {
    expect(madeniYa('u-acc', madeni)).toEqual([]);
  });

  it('orodha tupu haivunjiki', () => {
    expect(muhtasari([], []).salio).toBe(0);
    expect(muhtasari(null, null).madeni).toBe(0);
    expect(wadaiwa(null, null)).toEqual([]);
  });
});

// ============================================================
// RUHUSA — hapa ndipo pesa inaweza kuibiwa
// ============================================================
describe('nani anaruhusiwa nini', () => {
  it('mhasibu na msimamizi wanaandika; wengine hapana', () => {
    expect(anawezaKuandika(MHASIBU)).toBe(true);
    expect(anawezaKuandika(ADMIN)).toBe(true);
    expect(anawezaKuandika(MASOKO)).toBe(false);
    expect(anawezaKuandika(WAKALA)).toBe(false);
    expect(anawezaKuandika(null)).toBe(false);
  });

  it('cheo chenye nafasi na herufi kubwa bado kinatambulika', () => {
    expect(anawezaKuandika({ ...MHASIBU, role: '  Accountant  ' })).toBe(true);
  });

  // MUHIMU KULIKO ZOTE
  it('mhasibu HAWEZI kujifutia deni lake mwenyewe', () => {
    const langu = deni({ user_id: MHASIBU.id });
    expect(anawezaKufuta(MHASIBU, langu, [])).toBe(false);
    expect(sababuYaKutofuta(MHASIBU, langu, [])).toContain('lako mwenyewe');
  });

  it('mhasibu anaweza kufuta la mtu mwingine', () => {
    expect(anawezaKufuta(MHASIBU, deni({ user_id: 'u-ag' }), [])).toBe(true);
  });

  it('msimamizi anaweza kufuta hata lake mwenyewe', () => {
    expect(anawezaKufuta(ADMIN, deni({ user_id: ADMIN.id }), [])).toBe(true);
  });

  it('deni lenye malipo haliwezi kufutwa na yeyote', () => {
    const d = deni();
    expect(anawezaKufuta(ADMIN, d, [lipo()])).toBe(false);
    expect(anawezaKufuta(MHASIBU, d, [lipo()])).toBe(false);
    expect(sababuYaKutofuta(ADMIN, d, [lipo()])).toContain('malipo');
  });

  it('malipo yanayosubiri hayazuii kufuta', () => {
    expect(anawezaKufuta(ADMIN, deni(), [lipo({ status: 'pending' })])).toBe(true);
  });

  it('lililofutwa halifutwi tena', () => {
    expect(anawezaKufuta(ADMIN, deni({ status: 'cancelled' }), [])).toBe(false);
  });

  it('wakala na masoko hawafuti chochote', () => {
    expect(anawezaKufuta(WAKALA, deni(), [])).toBe(false);
    expect(anawezaKufuta(MASOKO, deni({ user_id: MASOKO.id }), [])).toBe(false);
  });

  it('kila mtu analipa lake tu', () => {
    expect(anawezaKulipa(WAKALA, deni({ user_id: WAKALA.id }))).toBe(true);
    expect(anawezaKulipa(WAKALA, deni({ user_id: 'mwingine' }))).toBe(false);
    expect(anawezaKulipa(ADMIN, deni({ user_id: WAKALA.id }))).toBe(false);
  });
});

describe('wapokeaji wa arifa', () => {
  it('admin, mhasibu na masoko', () => {
    const w = wapokeajiWaArifa([ADMIN, MHASIBU, MASOKO, WAKALA]);
    expect(w.map(x => x.id).sort()).toEqual(['u-acc', 'u-adm', 'u-mkt']);
    expect(VYEO_VYA_ARIFA.sort()).toEqual(['accountant', 'admin', 'marketing']);
  });
  it('aliyezimwa au asiye na simu haingii', () => {
    expect(wapokeajiWaArifa([{ ...ADMIN, is_active: false }])).toEqual([]);
    expect(wapokeajiWaArifa([{ ...ADMIN, phone: '' }])).toEqual([]);
  });
});

// ============================================================
// SMS — kila moja LAZIMA iwe ujumbe mmoja
// ============================================================
describe('SMS', () => {
  const moja = (s, jina) => {
    expect(sehemuZaSms(s), `${jina}: "${s}"`).toBe(1);
    expect(s.length).toBeGreaterThan(10);
  };

  it('deni jipya ni SMS moja', () => {
    moja(smsDeniJipya({ kichwa: 'Mkopo wa pikipiki ya kazi', kiasi: 450000, due_date: '2026-12-31' }), 'jipya');
  });

  it('ukumbusho ni SMS moja', () => {
    moja(smsUkumbusho({ kiasi: 450000, idadi: 3, zimechelewa: true }), 'ukumbusho');
    moja(smsUkumbusho({ kiasi: 1000, idadi: 1 }), 'ukumbusho mdogo');
  });

  it('arifa ya malipo ni SMS moja', () => {
    moja(smsLimelipwa({ jina: 'LOVENESS JOHN JOAKIM', kiasi: 50000, salio: 400000 }), 'limelipwa');
    moja(smsLimelipwa({ jina: 'Juma', kiasi: 50000, salio: 0, njia: 'mkono' }), 'mkono');
  });

  it('asante kwa mlipaji ni SMS moja', () => {
    moja(smsAsantePoMalipo({ kiasi: 50000, salio: 400000 }), 'asante');
    moja(smsAsantePoMalipo({ kiasi: 50000, salio: 0 }), 'asante kamili');
  });

  it('kufutwa ni SMS moja', () => {
    moja(smsLimefutwa({ jina: 'Juma', kiasi: 100000, sababu: 'Niliandika mara mbili kwa bahati mbaya' }), 'kufutwa');
  });

  // Jina refu lisivunje SMS moja
  it('majina marefu hayavunji SMS moja', () => {
    for (let n = 1; n <= 90; n++) {
      const jina = 'M'.repeat(n);
      moja(smsLimelipwa({ jina, kiasi: 1234567, salio: 7654321 }), `jina ${n}`);
      moja(smsDeniJipya({ kichwa: jina, kiasi: 1234567, due_date: '2026-12-31' }), `kichwa ${n}`);
    }
  });

  it('ujumbe muhimu haufutwi kabisa', () => {
    const s = smsLimelipwa({ jina: 'M'.repeat(90), kiasi: 50000, salio: 1000 });
    expect(s).toContain('DUKALANGU');
    expect(s).toMatch(/amelipa/);
  });

  it('salio linaonekana kwa mlipaji', () => {
    expect(smsAsantePoMalipo({ kiasi: 50000, salio: 400000 })).toMatch(/400,000|Salio/);
  });
});

describe('malipoHalisi na jumla', () => {
  it('yanachuja yasiyo paid', () => {
    const l = [lipo(), lipo({ id: 'p2', status: 'pending' }), lipo({ id: 'p3', status: 'failed' })];
    expect(malipoHalisi(l)).toHaveLength(1);
    expect(jumlaYaMalipo(l)).toBe(40000);
  });
  it('orodha tupu ni sifuri', () => {
    expect(jumlaYaMalipo([])).toBe(0);
    expect(jumlaYaMalipo(null)).toBe(0);
  });
});
