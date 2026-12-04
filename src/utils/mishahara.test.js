import { describe, it, expect } from 'vitest';
import {
  mweziHuu, sikuZaMwezi, tarehehYaKulipa, imefikaTarehe,
  netiYa, KIWANGO_CHA_MAKATO, makatoYanayopendekezwa, makatoNiMakubwa,
  jumlaYaMzunguko, safishaSimu, simuSahihi,
  haliLab, anawezaKuandaa, anawezaKuidhinisha, idhiniZilizobaki, tayariKutumwa,
  sababuYaKutolipwa, tayariKulipwa, hesabuZaMzunguko, smsMshahara,
} from './mishahara.js';

describe('tarehe', () => {
  it('mwezi huu ni YYYY-MM', () => {
    expect(mweziHuu()).toMatch(/^\d{4}-\d{2}$/);
  });

  it('inajua siku za mwezi', () => {
    expect(sikuZaMwezi('2026-02')).toBe(28);
    expect(sikuZaMwezi('2028-02')).toBe(29);   // mwaka wa kurukia
    expect(sikuZaMwezi('2026-12')).toBe(31);
    expect(sikuZaMwezi('2026-04')).toBe(30);
  });

  it('tarehe 31 kwenye Februari inarudi siku ya mwisho, si mwezi ujao', () => {
    expect(tarehehYaKulipa('2026-02', 31)).toBe('2026-02-28');
    expect(tarehehYaKulipa('2028-02', 31)).toBe('2028-02-29');
    expect(tarehehYaKulipa('2026-04', 31)).toBe('2026-04-30');
  });

  it('tarehe ya kawaida haibadilishwi', () => {
    expect(tarehehYaKulipa('2026-12', 28)).toBe('2026-12-28');
    expect(tarehehYaKulipa('2026-12', 1)).toBe('2026-12-01');
  });

  it('siku isiyo sahihi inabanwa ndani ya mwezi', () => {
    expect(tarehehYaKulipa('2026-12', 0)).toBe('2026-12-01');
    expect(tarehehYaKulipa('2026-12', 99)).toBe('2026-12-31');
  });

  it('inajua tarehe imefika', () => {
    expect(imefikaTarehe('2026-12-28', '2026-12-28')).toBe(true);
    expect(imefikaTarehe('2026-12-28', '2026-12-29')).toBe(true);
    expect(imefikaTarehe('2026-12-28', '2026-12-27')).toBe(false);
    expect(imefikaTarehe(null, '2026-12-28')).toBe(false);
  });
});

describe('hesabu ya mshahara', () => {
  it('neti = msingi + bonus + posho - makato', () => {
    expect(netiYa({ salary: 500000, bonus: 50000, allowance: 20000, deductions: 70000 })).toBe(500000);
  });

  it('neti haiwezi kuwa chini ya sifuri', () => {
    expect(netiYa({ salary: 100000, deductions: 900000 })).toBe(0);
  });

  it('safu tupu haivunji hesabu', () => {
    expect(netiYa({})).toBe(0);
    expect(netiYa()).toBe(0);
    expect(netiYa({ salary: 'hujambo' })).toBe(0);
  });

  it('jumla ya mzunguko ni jumla ya neti', () => {
    expect(jumlaYaMzunguko([
      { salary: 500000 }, { salary: 300000, deductions: 50000 },
    ])).toBe(750000);
    expect(jumlaYaMzunguko([])).toBe(0);
    expect(jumlaYaMzunguko()).toBe(0);
  });
});

describe('makato ya deni', () => {
  it('deni dogo linakatwa lote', () => {
    expect(makatoYanayopendekezwa(47000, 500000)).toBe(47000);
  });

  it('deni kubwa halimwachi mtu bila kitu', () => {
    // deni 450,000 kwa mshahara 500,000 — kingekuwa 50,000 mkononi
    expect(makatoYanayopendekezwa(450000, 500000)).toBe(250000);
  });

  it('kiwango ni nusu ya mshahara', () => {
    expect(KIWANGO_CHA_MAKATO).toBe(0.5);
    expect(makatoYanayopendekezwa(1000000, 400000)).toBe(200000);
  });

  it('hakuna deni, hakuna makato', () => {
    expect(makatoYanayopendekezwa(0, 500000)).toBe(0);
    expect(makatoYanayopendekezwa(null, 500000)).toBe(0);
  });

  it('inaonya makato yakizidi kiwango', () => {
    expect(makatoNiMakubwa(300000, 500000)).toBe(true);
    expect(makatoNiMakubwa(250000, 500000)).toBe(false);
    expect(makatoNiMakubwa(100000, 0)).toBe(false);
  });
});

describe('namba ya simu', () => {
  it('inakubali miundo ya Tanzania', () => {
    expect(simuSahihi('0628986770')).toBe(true);
    expect(simuSahihi('255628986770')).toBe(true);
    expect(simuSahihi('+255628986770')).toBe(true);
  });

  it('inakataa isiyo sahihi', () => {
    expect(simuSahihi('062898677')).toBe(false);     // fupi
    expect(simuSahihi('06289867701')).toBe(false);   // ndefu
    expect(simuSahihi('')).toBe(false);
    expect(simuSahihi(null)).toBe(false);
  });

  it('inaondoa nafasi na vistari', () => {
    expect(safishaSimu('0628 986 770')).toBe('0628986770');
    expect(safishaSimu('+255-628-986-770')).toBe('+255628986770');
    expect(simuSahihi('0628 986 770')).toBe(true);
  });
});

describe('idhini — kutenganisha kazi', () => {
  const rasimu = { hali: 'rasimu', admin_ameidhinisha: false, masoko_ameidhinisha: false };

  it('mhasibu anaandaa lakini HAIDHINISHI', () => {
    expect(anawezaKuandaa({ role: 'accountant' })).toBe(true);
    expect(anawezaKuidhinisha({ role: 'accountant' }, rasimu)).toBe(false);
  });

  it('msimamizi na masoko wanaidhinisha', () => {
    expect(anawezaKuidhinisha({ role: 'admin' }, rasimu)).toBe(true);
    expect(anawezaKuidhinisha({ role: 'marketing' }, rasimu)).toBe(true);
  });

  it('cheo chenye nafasi na herufi kubwa kinakubalika', () => {
    expect(anawezaKuidhinisha({ role: ' Admin ' }, rasimu)).toBe(true);
    expect(anawezaKuandaa({ role: ' ACCOUNTANT ' })).toBe(true);
  });

  it('hawezi kuidhinisha mara mbili', () => {
    const r = { ...rasimu, admin_ameidhinisha: true };
    expect(anawezaKuidhinisha({ role: 'admin' }, r)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'marketing' }, r)).toBe(true);
  });

  it('mzunguko uliolipwa hauidhinishwi tena', () => {
    expect(anawezaKuidhinisha({ role: 'admin' }, { hali: 'imelipwa' })).toBe(false);
  });

  it('inaorodhesha wanaosubiriwa', () => {
    expect(idhiniZilizobaki(rasimu)).toEqual(['Msimamizi', 'Afisa Masoko']);
    expect(idhiniZilizobaki({ ...rasimu, admin_ameidhinisha: true })).toEqual(['Afisa Masoko']);
    expect(idhiniZilizobaki({ admin_ameidhinisha: true, masoko_ameidhinisha: true })).toEqual([]);
  });

  it('idhini moja haitoshi kutuma', () => {
    expect(tayariKutumwa({ admin_ameidhinisha: true })).toBe(false);
    expect(tayariKutumwa({ admin_ameidhinisha: true, masoko_ameidhinisha: true })).toBe(true);
    expect(tayariKutumwa(null)).toBe(false);
  });
});

describe('nani yuko tayari kulipwa', () => {
  const mzima = { user_id: 'u1', phone: '0628986770', salary: 500000 };

  it('safu kamili iko tayari', () => {
    expect(tayariKulipwa(mzima)).toBe(true);
    expect(sababuYaKutolipwa(mzima)).toBe(null);
  });

  it('jina la kuandikwa bila mfanyakazi halisi halilipwi', () => {
    expect(sababuYaKutolipwa({ phone: '0628986770', salary: 500000 }))
      .toMatch(/orodha ya wafanyakazi/);
  });

  it('bila simu halilipwi', () => {
    expect(sababuYaKutolipwa({ ...mzima, phone: '' })).toMatch(/namba ya simu/);
  });

  it('simu mbovu halilipwi', () => {
    expect(sababuYaKutolipwa({ ...mzima, phone: '12345' })).toMatch(/si sahihi/);
  });

  it('mshahara sifuri haulipwi', () => {
    expect(sababuYaKutolipwa({ ...mzima, salary: 500000, deductions: 500000 }))
      .toMatch(/sifuri/);
  });

  it('hesabu zinatenganisha walio tayari na wenye tatizo', () => {
    const h = hesabuZaMzunguko([
      mzima,
      { ...mzima, phone: '' },
      { ...mzima, user_id: 'u3', salary: 300000 },
    ]);
    expect(h.zote).toBe(3);
    expect(h.tayari).toBe(2);
    expect(h.zenyeTatizo).toBe(1);
    expect(h.jumla).toBe(1300000);
    expect(h.jumlaTayari).toBe(800000);
  });
});

describe('SMS', () => {
  it('ujumbe una mwezi, kiasi na namba', () => {
    const m = smsMshahara({ mwezi: '2026-12', kiasi: 453000, phone: '0715222333' });
    expect(m).toContain('2026-12');
    expect(m).toContain('453,000');
    expect(m).toContain('0715222333');
  });

  it('ujumbe hauzidi sehemu moja ya SMS', () => {
    const m = smsMshahara({ mwezi: '2026-12', kiasi: 12345678, phone: '+255628986770' });
    expect(m.length).toBeLessThanOrEqual(160);
  });
});

describe('hali', () => {
  it('majina ya hali ni ya Kiswahili', () => {
    expect(haliLab('inasubiri_idhini')).toBe('Inasubiri idhini');
    expect(haliLab('imelipwa')).toBe('Imelipwa');
    expect(haliLab(null)).toBe('—');
  });
});
