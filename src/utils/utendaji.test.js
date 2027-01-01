import { describe, it, expect } from 'vitest';
import {
  hesabuUtendaji, uwajibikajiWaLeo, safuZaCheo, sikuYa, sikuKatiYa,
  niWaDukaLangu, VYEO_VYA_DUKALANGU,
} from './utendaji.js';

// Saa za Afrika Mashariki ni UTC+3. 21:30 UTC = 00:30 siku inayofuata.
const T = (siku, saaUTC = 9) => `${siku}T${String(saaUTC).padStart(2, '0')}:00:00Z`;

const WATU = [
  { id: 'a1', name: 'Baruth',  email: 'b@x.com', role: 'admin',      is_active: true },
  { id: 'm1', name: 'Thomas',  email: 't@x.com', role: 'marketing',  is_active: true, promo_code: 'TH01' },
  { id: 'g1', name: 'Loveness', email: 'l@x.com', role: 'agent',     is_active: true },
  { id: 'h1', name: 'Damas',   email: 'd@x.com', role: 'accountant', is_active: true },
  { id: 'x1', name: 'Mwenye duka', email: 'o@x.com', role: 'office', is_active: true },
  { id: 'z1', name: 'Aliyeacha', email: 'z@x.com', role: 'agent',    is_active: false },
];

const MSINGI = { watu: WATU, kuanzia: '2027-01-01', hadi: '2027-01-07' };
const mtu = (r, id) => r.find(x => x.id === id);

describe('sikuYa — saa za Tanzania', () => {
  it('inabadilisha UTC kwenda siku ya Tanzania', () => {
    expect(sikuYa('2027-01-01T09:00:00Z')).toBe('2027-01-01');
  });
  it('usiku wa manane Tanzania ni siku inayofuata', () => {
    // 22:00 UTC = 01:00 Tanzania siku inayofuata
    expect(sikuYa('2027-01-01T22:00:00Z')).toBe('2027-01-02');
  });
  it('tarehe mbovu inarudisha null', () => {
    expect(sikuYa('si tarehe')).toBeNull();
    expect(sikuYa(null)).toBeNull();
    expect(sikuYa('')).toBeNull();
  });
});

describe('sikuKatiYa', () => {
  it('inajumuisha siku zote mbili za mwisho', () => {
    expect(sikuKatiYa('2027-01-01', '2027-01-03'))
      .toEqual(['2027-01-01', '2027-01-02', '2027-01-03']);
  });
  it('siku moja ni siku moja', () => {
    expect(sikuKatiYa('2027-01-05', '2027-01-05')).toEqual(['2027-01-05']);
  });
  it('mpangilio mbovu unarudisha tupu', () => {
    expect(sikuKatiYa('2027-01-05', '2027-01-01')).toEqual([]);
  });
});

describe('niWaDukaLangu', () => {
  it('vyeo vyote vitano vinatambulika', () => {
    for (const v of VYEO_VYA_DUKALANGU) expect(niWaDukaLangu(v)).toBe(true);
  });
  it('wateja hawajumuishwi', () => {
    expect(niWaDukaLangu('office')).toBe(false);
    expect(niWaDukaLangu('employee')).toBe(false);
    expect(niWaDukaLangu(null)).toBe(false);
  });
});

describe('hesabuUtendaji — nani anahesabiwa', () => {
  it('wafanyakazi wa DukaLangu pekee, si wateja', () => {
    const r = hesabuUtendaji(MSINGI);
    expect(r.map(x => x.id).sort()).toEqual(['a1', 'g1', 'h1', 'm1', 'z1']);
    expect(r.find(x => x.id === 'x1')).toBeUndefined();
  });

  it('aliyeacha kazi bado anaonekana, lakini amewekwa alama', () => {
    const r = hesabuUtendaji(MSINGI);
    expect(mtu(r, 'z1').hai).toBe(false);
  });

  it('bila tarehe, hakuna matokeo', () => {
    expect(hesabuUtendaji({ watu: WATU })).toEqual([]);
    expect(hesabuUtendaji({})).toEqual([]);
  });

  it('vyanzo vitupu vinatoa sufuri, SI makisio', () => {
    const r = hesabuUtendaji(MSINGI);
    for (const p of r) {
      expect(p.vitendoJumla).toBe(0);
      expect(p.sikuZaKuingia).toBe(0);
      expect(p.wastaniWaKujibuSaa).toBeNull();
    }
  });
});

describe('hesabuUtendaji — kuingia mfumoni', () => {
  const logins = [
    { user_id: 'a1', created_at: T('2027-01-01') },
    { user_id: 'a1', created_at: T('2027-01-01', 14) },  // mara ya pili siku ile ile
    { user_id: 'a1', created_at: T('2027-01-03') },
    { user_id: 'm1', created_at: T('2027-01-02') },
    { user_id: 'a1', created_at: T('2026-12-20') },       // nje ya kipindi
  ];

  it('siku moja inahesabiwa mara moja hata akiingia mara nyingi', () => {
    const r = hesabuUtendaji({ ...MSINGI, logins });
    expect(mtu(r, 'a1').sikuZaKuingia).toBe(2);
  });

  it('nje ya kipindi hakuhesabiwi', () => {
    const r = hesabuUtendaji({ ...MSINGI, logins });
    expect(mtu(r, 'a1').sikuZaKuingia).toBe(2);   // si 3
  });

  it('asilimia inahesabiwa kwa siku za kipindi', () => {
    const r = hesabuUtendaji({ ...MSINGI, logins });
    expect(mtu(r, 'a1').sikuZote).toBe(7);
    expect(mtu(r, 'a1').asilimiaYaKuingia).toBe(29);  // 2/7
  });

  it('mtu asiyejulikana hapotezi hesabu', () => {
    const r = hesabuUtendaji({ ...MSINGI, logins: [{ user_id: 'hayupo', created_at: T('2027-01-01') }] });
    expect(r.every(p => p.sikuZaKuingia === 0)).toBe(true);
  });
});

describe('hesabuUtendaji — tiketi', () => {
  const tiketi = [
    { id: 't1', assigned_to: 'h1', created_at: T('2027-01-01', 6), status: 'closed', closed_at: T('2027-01-02') },
    { id: 't2', assigned_to: 'h1', created_at: T('2027-01-03'), status: 'open' },
    { id: 't3', assigned_to: 'a1', created_at: T('2027-01-04'), status: 'closed', closed_at: T('2027-01-09') }, // kufunga nje ya kipindi
    { id: 't4', assigned_to: null, created_at: T('2027-01-05'), status: 'open' },
  ];

  it('zilizochukuliwa na zilizofungwa zinahesabiwa tofauti', () => {
    const r = hesabuUtendaji({ ...MSINGI, tiketi });
    expect(mtu(r, 'h1').tiketiAlizochukua).toBe(2);
    expect(mtu(r, 'h1').tiketiAlizofunga).toBe(1);
  });

  it('kufunga nje ya kipindi hakuhesabiwi', () => {
    const r = hesabuUtendaji({ ...MSINGI, tiketi });
    expect(mtu(r, 'a1').tiketiAlizochukua).toBe(1);
    expect(mtu(r, 'a1').tiketiAlizofunga).toBe(0);
  });

  it('tiketi isiyo na mtu haimhusu yeyote', () => {
    const r = hesabuUtendaji({ ...MSINGI, tiketi });
    const jumla = r.reduce((n, p) => n + p.tiketiAlizochukua, 0);
    expect(jumla).toBe(3);
  });
});

describe('hesabuUtendaji — majibu na muda wa kujibu', () => {
  const tiketi = [
    { id: 't1', assigned_to: 'h1', created_at: '2027-01-01T06:00:00Z', status: 'open' },
    { id: 't2', assigned_to: 'h1', created_at: '2027-01-02T06:00:00Z', status: 'open' },
  ];
  const ujumbe = [
    { ticket_id: 't1', sender_id: 'h1', created_at: '2027-01-01T08:00:00Z', ni_ndani: false }, // saa 2
    { ticket_id: 't1', sender_id: 'h1', created_at: '2027-01-01T10:00:00Z', ni_ndani: false }, // jibu la pili
    { ticket_id: 't2', sender_id: 'h1', created_at: '2027-01-02T10:00:00Z', ni_ndani: false }, // saa 4
    { ticket_id: 't2', sender_id: 'h1', created_at: '2027-01-02T11:00:00Z', ni_ndani: true },  // la ndani
  ];

  it('majibu kwa wateja na ya ndani yanatenganishwa', () => {
    const r = hesabuUtendaji({ ...MSINGI, tiketi, ujumbe });
    expect(mtu(r, 'h1').majibuKwaWateja).toBe(3);
    expect(mtu(r, 'h1').majibuYaNdani).toBe(1);
  });

  it('wastani unatoka kwenye JIBU LA KWANZA pekee', () => {
    const r = hesabuUtendaji({ ...MSINGI, tiketi, ujumbe });
    expect(mtu(r, 'h1').wastaniWaKujibuSaa).toBe(3);   // (2 + 4) / 2
  });

  it('muhuri wa muda mbovu (jibu kabla ya tiketi) hauharibu wastani', () => {
    const mbovu = [{ ticket_id: 't1', sender_id: 'h1', created_at: '2026-12-31T06:00:00Z', ni_ndani: false }];
    const r = hesabuUtendaji({
      ...MSINGI,
      tiketi: [{ id: 't1', assigned_to: 'h1', created_at: '2027-01-01T06:00:00Z', status: 'open' }],
      ujumbe: [...mbovu, { ticket_id: 't1', sender_id: 'h1', created_at: '2027-01-01T08:00:00Z', ni_ndani: false }],
    });
    // Jibu la 2026 liko nje ya kipindi, kwa hiyo la 2027 ndilo la kwanza
    expect(mtu(r, 'h1').wastaniWaKujibuSaa).toBe(2);
  });

  it('bila majibu, wastani ni null — si sufuri', () => {
    // Sufuri ingemaanisha "alijibu mara moja"; null inamaanisha "hakujibu".
    const r = hesabuUtendaji({ ...MSINGI, tiketi });
    expect(mtu(r, 'h1').wastaniWaKujibuSaa).toBeNull();
  });
});

describe('hesabuUtendaji — ziara, simu', () => {
  it('ziara zinahesabiwa kwa wakala', () => {
    const r = hesabuUtendaji({ ...MSINGI, ziara: [
      { agent_id: 'g1', created_at: T('2027-01-02') },
      { agent_id: 'g1', created_at: T('2027-01-03') },
      { agent_id: 'g1', created_at: T('2026-12-01') },
    ]});
    expect(mtu(r, 'g1').ziara).toBe(2);
  });

  it('simu zinahesabiwa kwa aliyepiga', () => {
    const r = hesabuUtendaji({ ...MSINGI, simu: [
      { user_id: 'g1', created_at: T('2027-01-02') },
      { user_id: 'm1', created_at: T('2027-01-02') },
    ]});
    expect(mtu(r, 'g1').simuAlizopiga).toBe(1);
    expect(mtu(r, 'm1').simuAlizopiga).toBe(1);
  });
});

describe('hesabuUtendaji — wateja wapya', () => {
  it('duka linahesabiwa kwa aliyelisajili', () => {
    const r = hesabuUtendaji({ ...MSINGI, maduka: [
      { created_by: 'm1', created_at: T('2027-01-02') },
    ]});
    expect(mtu(r, 'm1').watejaWapya).toBe(1);
  });

  it('bila created_by, promo code inatumika', () => {
    const r = hesabuUtendaji({ ...MSINGI, maduka: [
      { promo_code: 'TH01', created_at: T('2027-01-02') },
      { promo_code: 'th01', created_at: T('2027-01-03') },   // herufi ndogo
    ]});
    expect(mtu(r, 'm1').watejaWapya).toBe(2);
  });

  it('promo code isiyojulikana haimhusu yeyote', () => {
    const r = hesabuUtendaji({ ...MSINGI, maduka: [
      { promo_code: 'HAIPO', created_at: T('2027-01-02') },
    ]});
    expect(r.reduce((n, p) => n + p.watejaWapya, 0)).toBe(0);
  });

  it('duka moja halihesabiwi mara mbili', () => {
    const r = hesabuUtendaji({ ...MSINGI, maduka: [
      { created_by: 'm1', promo_code: 'TH01', created_at: T('2027-01-02') },
    ]});
    expect(mtu(r, 'm1').watejaWapya).toBe(1);
  });
});

describe('hesabuUtendaji — malipo', () => {
  it('safu yoyote ya aliyeshughulikia inafanya kazi', () => {
    const r = hesabuUtendaji({ ...MSINGI, malipo: [
      { approved_by: 'h1', approved_at: T('2027-01-02') },
      { processed_by: 'h1', created_at: T('2027-01-03') },
      { recorded_by: 'h1', created_at: T('2027-01-04') },
    ]});
    expect(mtu(r, 'h1').malipoAliyoshughulikia).toBe(3);
  });
});

describe('hesabuUtendaji — mchanganuo wa kila siku', () => {
  it('kila siku ina hesabu zake', () => {
    const r = hesabuUtendaji({
      ...MSINGI,
      logins: [{ user_id: 'g1', created_at: T('2027-01-02') }],
      ziara: [
        { agent_id: 'g1', created_at: T('2027-01-02') },
        { agent_id: 'g1', created_at: T('2027-01-02', 14) },
        { agent_id: 'g1', created_at: T('2027-01-04') },
      ],
    });
    const p = mtu(r, 'g1');
    expect(p.kwaSiku['2027-01-02'].ziara).toBe(2);
    expect(p.kwaSiku['2027-01-02'].ameingia).toBe(true);
    expect(p.kwaSiku['2027-01-04'].ziara).toBe(1);
    expect(p.kwaSiku['2027-01-04'].ameingia).toBe(false);  // ziara bila kuingia
    expect(p.kwaSiku['2027-01-03']).toBeUndefined();
  });
});

describe('hesabuUtendaji — mpangilio', () => {
  it('aliyefanya zaidi yuko juu', () => {
    const r = hesabuUtendaji({
      ...MSINGI,
      ziara: [
        { agent_id: 'g1', created_at: T('2027-01-02') },
        { agent_id: 'g1', created_at: T('2027-01-03') },
      ],
      maduka: [{ created_by: 'm1', created_at: T('2027-01-02') }],
    });
    expect(r[0].id).toBe('g1');
    expect(r[1].id).toBe('m1');
  });
});

describe('uwajibikajiWaLeo', () => {
  const safu = [
    { id: '1', hai: true,  sikuZaKuingia: 1, vitendoJumla: 5, jina: 'A' },
    { id: '2', hai: true,  sikuZaKuingia: 1, vitendoJumla: 0, jina: 'B' },
    { id: '3', hai: true,  sikuZaKuingia: 0, vitendoJumla: 0, jina: 'C' },
    { id: '4', hai: false, sikuZaKuingia: 0, vitendoJumla: 0, jina: 'D' },
  ];

  it('aliyeacha kazi hahesabiwi', () => {
    expect(uwajibikajiWaLeo(safu).jumla).toBe(3);
  });

  it('inatenganisha aliyeingia na aliyefanya kazi', () => {
    const u = uwajibikajiWaLeo(safu);
    expect(u.wameingia).toBe(2);
    expect(u.wamefanyaKazi).toBe(1);
    expect(u.wameingiaBilaKazi.map(p => p.jina)).toEqual(['B']);
    expect(u.hawajaingia.map(p => p.jina)).toEqual(['C']);
  });

  it('orodha tupu haianguki', () => {
    expect(uwajibikajiWaLeo([]).jumla).toBe(0);
    expect(uwajibikajiWaLeo().jumla).toBe(0);
  });
});

describe('safuZaCheo', () => {
  it('kila cheo kina safu zinazokihusu', () => {
    expect(safuZaCheo('agent')).toContain('ziara');
    expect(safuZaCheo('marketing')).toContain('watejaWapya');
    expect(safuZaCheo('accountant')).toContain('malipoAliyoshughulikia');
    expect(safuZaCheo('agent')).not.toContain('malipoAliyoshughulikia');
  });
  it('kila cheo kina kuingia mfumoni', () => {
    for (const v of [...VYEO_VYA_DUKALANGU, 'haijulikani']) {
      expect(safuZaCheo(v)).toContain('sikuZaKuingia');
    }
  });
});
