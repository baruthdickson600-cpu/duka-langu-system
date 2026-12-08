import { describe, it, expect } from 'vitest';
import {
  mweziHuu, sikuZaMwezi, tarehehYaKulipa, imefikaTarehe,
  netiYa, KIWANGO_CHA_MAKATO, makatoYanayopendekezwa, makatoNiMakubwa,
  jumlaYaMzunguko, safishaSimu, simuSahihi,
  haliLab, anawezaKuandaa, anawezaKuidhinisha, anawezaKutuma,
  idhiniZilizobaki, tayariKutumwa, KIASI_CHA_CHINI, unaweezaKuhaririwa, inawezaKujaribiwaTena, safuImefungwa, njiaYa, lengoLaMalipo,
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

describe('idhini', () => {
  const rasimu = { hali: 'rasimu', admin_ameidhinisha: false, masoko_ameidhinisha: false };

  it('mhasibu anaandaa NA anaidhinisha', () => {
    expect(anawezaKuandaa({ role: 'accountant' })).toBe(true);
    expect(anawezaKuidhinisha({ role: 'accountant' }, rasimu)).toBe(true);
  });

  it('msimamizi na masoko pia wanaidhinisha', () => {
    expect(anawezaKuidhinisha({ role: 'admin' }, rasimu)).toBe(true);
    expect(anawezaKuidhinisha({ role: 'marketing' }, rasimu)).toBe(true);
  });

  it('wafanyakazi wengine hawaidhinishi', () => {
    expect(anawezaKuidhinisha({ role: 'employee' }, rasimu)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'supervisor' }, rasimu)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'office' }, rasimu)).toBe(false);
  });

  it('cheo chenye nafasi na herufi kubwa kinakubalika', () => {
    expect(anawezaKuidhinisha({ role: ' Admin ' }, rasimu)).toBe(true);
    expect(anawezaKuandaa({ role: ' ACCOUNTANT ' })).toBe(true);
  });

  it('mhasibu na msimamizi wanashiriki nafasi moja', () => {
    const r = { ...rasimu, admin_ameidhinisha: true };
    expect(anawezaKuidhinisha({ role: 'accountant' }, r)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'admin' }, r)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'marketing' }, r)).toBe(true);
  });

  it('mzunguko uliolipwa hauidhinishwi tena', () => {
    expect(anawezaKuidhinisha({ role: 'accountant' }, { hali: 'imelipwa' })).toBe(false);
    expect(anawezaKuidhinisha({ role: 'admin' }, { hali: 'inatumwa' })).toBe(false);
  });

  it('mhasibu na msimamizi wanaweza kutuma; wengine hapana', () => {
    expect(anawezaKutuma({ role: 'accountant' })).toBe(true);
    expect(anawezaKutuma({ role: ' Admin ' })).toBe(true);
    expect(anawezaKutuma({ role: 'marketing' })).toBe(false);
    expect(anawezaKutuma({ role: 'employee' })).toBe(false);
    expect(anawezaKutuma(null)).toBe(false);
  });

  it('mtindo wa mmoja: idhini moja inatosha', () => {
    expect(tayariKutumwa({ admin_ameidhinisha: true })).toBe(true);
    expect(tayariKutumwa({ masoko_ameidhinisha: true })).toBe(true);
    expect(tayariKutumwa(rasimu)).toBe(false);
    expect(tayariKutumwa(null)).toBe(false);
  });

  it('mtindo wa wawili: moja haitoshi', () => {
    expect(tayariKutumwa({ admin_ameidhinisha: true }, 'wawili')).toBe(false);
    expect(tayariKutumwa({ admin_ameidhinisha: true, masoko_ameidhinisha: true }, 'wawili')).toBe(true);
  });

  it('inaorodhesha wanaosubiriwa kwa kila mtindo', () => {
    expect(idhiniZilizobaki(rasimu)).toEqual(['Mhasibu au Msimamizi']);
    expect(idhiniZilizobaki(rasimu, 'wawili')).toEqual(['Mhasibu au Msimamizi', 'Afisa Masoko']);
    expect(idhiniZilizobaki({ ...rasimu, admin_ameidhinisha: true })).toEqual([]);
    expect(idhiniZilizobaki({ ...rasimu, admin_ameidhinisha: true }, 'wawili')).toEqual(['Afisa Masoko']);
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

describe('ukomo wa mtoa huduma na kuhariri', () => {
  const mzima = { user_id: 'u1', phone: '0628986770', salary: 500000 };

  it('chini ya TZS 5,000 hailipwi', () => {
    expect(KIASI_CHA_CHINI).toBe(5000);
    expect(sababuYaKutolipwa({ ...mzima, salary: 1000 })).toMatch(/kiwango cha chini/);
    expect(sababuYaKutolipwa({ ...mzima, salary: 4999 })).toMatch(/kiwango cha chini/);
  });

  it('TZS 5,000 kamili inakubalika', () => {
    expect(sababuYaKutolipwa({ ...mzima, salary: 5000 })).toBe(null);
  });

  it('makato yakishusha chini ya kiwango, inaonywa', () => {
    expect(sababuYaKutolipwa({ ...mzima, salary: 50000, deductions: 46000 }))
      .toMatch(/kiwango cha chini/);
  });

  it('mzunguko unahaririwa mpaka pesa ianze kutoka', () => {
    expect(unaweezaKuhaririwa({ hali: 'rasimu' })).toBe(true);
    expect(unaweezaKuhaririwa({ hali: 'inasubiri_idhini' })).toBe(true);
    expect(unaweezaKuhaririwa({ hali: 'imeidhinishwa' })).toBe(true);
    expect(unaweezaKuhaririwa({ hali: 'inatumwa' })).toBe(false);
    // 'imelipwa' INAHARIRIWA: mtu anaweza kuongezwa mwezi uleule
    // baada ya wengine kulipwa. Kinga iko kwenye kila safu.
    expect(unaweezaKuhaririwa({ hali: 'imelipwa' })).toBe(true);
    expect(unaweezaKuhaririwa(null)).toBe(false);
  });

  it('safu iliyoshindwa inaweza kujaribiwa tena', () => {
    expect(inawezaKujaribiwaTena({ pay_status: 'imeshindwa' })).toBe(true);
    expect(inawezaKujaribiwaTena({ pay_status: 'imetumwa' })).toBe(false);
    expect(inawezaKujaribiwaTena({ pay_status: 'inasubiri' })).toBe(false);
    expect(inawezaKujaribiwaTena(null)).toBe(false);
  });
});

describe('kuongeza baada ya kulipwa', () => {
  it('mzunguko uliolipwa bado unaongezwa watu', () => {
    expect(unaweezaKuhaririwa({ hali: 'imelipwa' })).toBe(true);
    expect(unaweezaKuhaririwa({ hali: 'inatumwa' })).toBe(false);
  });

  it('safu iliyolipwa haiguswi', () => {
    expect(safuImefungwa({ pay_status: 'imetumwa' })).toBe(true);
    expect(safuImefungwa({ pay_status: 'imefika' })).toBe(true);
    expect(safuImefungwa({ pay_status: 'imeshindwa' })).toBe(false);
    expect(safuImefungwa({ pay_status: 'inasubiri' })).toBe(false);
    expect(safuImefungwa(null)).toBe(false);
  });
});

describe('njia ya malipo: simu au benki', () => {
  const kwaSimu = { user_id: 'u1', phone: '0628986770', salary: 500000, njia: 'mobile' };
  const kwaBenki = { user_id: 'u2', salary: 500000, njia: 'bank',
                     bank_code: 'CRDB', namba_ya_akaunti: '0150123456789' };

  it('chaguo-msingi ni simu', () => {
    expect(njiaYa({})).toBe('mobile');
    expect(njiaYa({ njia: 'BANK' })).toBe('bank');
    expect(njiaYa(null)).toBe('mobile');
  });

  it('malipo ya benki hayahitaji simu', () => {
    expect(sababuYaKutolipwa(kwaBenki)).toBe(null);
    expect(sababuYaKutolipwa({ ...kwaBenki, phone: '' })).toBe(null);
  });

  it('benki bila msimbo au akaunti hailipwi', () => {
    expect(sababuYaKutolipwa({ ...kwaBenki, bank_code: '' })).toMatch(/msimbo wa benki/);
    expect(sababuYaKutolipwa({ ...kwaBenki, namba_ya_akaunti: '  ' })).toMatch(/namba ya akaunti/);
  });

  it('simu bado inahitaji namba sahihi', () => {
    expect(sababuYaKutolipwa(kwaSimu)).toBe(null);
    expect(sababuYaKutolipwa({ ...kwaSimu, phone: '12345' })).toMatch(/si sahihi/);
  });

  it('ukomo wa TZS 5,000 unahusu njia zote mbili', () => {
    expect(sababuYaKutolipwa({ ...kwaBenki, salary: 1000 })).toMatch(/kiwango cha chini/);
    expect(sababuYaKutolipwa({ ...kwaSimu, salary: 1000 })).toMatch(/kiwango cha chini/);
  });

  it('lengo la malipo linasomeka', () => {
    expect(lengoLaMalipo(kwaSimu)).toBe('0628986770');
    expect(lengoLaMalipo(kwaBenki)).toBe('CRDB 0150123456789');
  });
});
