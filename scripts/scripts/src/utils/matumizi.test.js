import { describe, it, expect } from 'vitest';
import {
  njiaYa, inahitajiKutumwa, haliLab, haliYaMwanzo, simuSahihi, KIASI_CHA_CHINI,
  sababuYaKutolipika, yanawezaKulipwa, lengoLaMalipo, yamefungwa,
  jumla, hesabuZaMatumizi, anawezaKuandika, anawezaKulipa, smsMatumizi,
} from './matumizi.js';

const kwaSimu = {
  category: 'Internet', amount: 50000, mpokeaji: 'Vodacom',
  njia: 'mobile', namba: '0628986770', hali: 'inasubiri_malipo',
};
const kwaBenki = {
  category: 'Kodi', amount: 300000, mpokeaji: 'Mwenye nyumba',
  njia: 'bank', bank_code: 'CRDB', namba: '0150123456789', hali: 'inasubiri_malipo',
};
const taslimu = { category: 'Chai', amount: 10000, njia: 'taslimu', hali: 'imelipwa' };

describe('njia', () => {
  it('chaguo-msingi ni taslimu', () => {
    expect(njiaYa({})).toBe('taslimu');
    expect(njiaYa(null)).toBe('taslimu');
    expect(njiaYa({ njia: 'BANK' })).toBe('bank');
    expect(njiaYa({ njia: 'kitu-kingine' })).toBe('taslimu');
  });

  it('taslimu haitumwi na mfumo', () => {
    expect(inahitajiKutumwa(taslimu)).toBe(false);
    expect(inahitajiKutumwa(kwaSimu)).toBe(true);
    expect(inahitajiKutumwa(kwaBenki)).toBe(true);
  });

  it('hali ya mwanzo inategemea njia', () => {
    expect(haliYaMwanzo(taslimu)).toBe('imelipwa');
    expect(haliYaMwanzo(kwaSimu)).toBe('inasubiri_malipo');
  });
});

describe('je yanaweza kulipwa', () => {
  it('matumizi kamili yanalipika', () => {
    expect(sababuYaKutolipika(kwaSimu)).toBe(null);
    expect(sababuYaKutolipika(kwaBenki)).toBe(null);
    expect(yanawezaKulipwa(kwaSimu)).toBe(true);
  });

  it('taslimu hayatumwi', () => {
    expect(sababuYaKutolipika(taslimu)).toMatch(/taslimu/);
    expect(yanawezaKulipwa(taslimu)).toBe(false);
  });

  it('bila mpokeaji hayalipwi', () => {
    expect(sababuYaKutolipika({ ...kwaSimu, mpokeaji: '  ' })).toMatch(/mpokeaji/);
  });

  it('simu mbovu hailipwi', () => {
    expect(sababuYaKutolipika({ ...kwaSimu, namba: '12345' })).toMatch(/si sahihi/);
    expect(sababuYaKutolipika({ ...kwaSimu, namba: '' })).toMatch(/namba ya simu/);
  });

  it('benki bila msimbo au akaunti hailipwi', () => {
    expect(sababuYaKutolipika({ ...kwaBenki, bank_code: '' })).toMatch(/msimbo wa benki/);
    expect(sababuYaKutolipika({ ...kwaBenki, namba: '' })).toMatch(/namba ya akaunti/);
  });

  it('chini ya TZS 5,000 hailipwi', () => {
    expect(KIASI_CHA_CHINI).toBe(5000);
    expect(sababuYaKutolipika({ ...kwaSimu, amount: 4999 })).toMatch(/kiwango cha chini/);
    expect(sababuYaKutolipika({ ...kwaSimu, amount: 5000 })).toBe(null);
    expect(sababuYaKutolipika({ ...kwaSimu, amount: 0 })).toMatch(/sifuri/);
  });

  it('yaliyolipwa hayalipwi tena', () => {
    expect(yanawezaKulipwa({ ...kwaSimu, hali: 'imelipwa' })).toBe(false);
    expect(yanawezaKulipwa({ ...kwaSimu, hali: 'inatumwa' })).toBe(false);
  });

  it('yaliyoshindwa yanaweza kujaribiwa tena', () => {
    expect(yanawezaKulipwa({ ...kwaSimu, hali: 'imeshindwa' })).toBe(true);
  });

  it('yaliyokwisha tolewa hayaguswi', () => {
    expect(yamefungwa({ hali: 'imelipwa' })).toBe(true);
    expect(yamefungwa({ hali: 'inatumwa' })).toBe(true);
    expect(yamefungwa({ hali: 'imeshindwa' })).toBe(false);
    expect(yamefungwa({ hali: 'inasubiri_malipo' })).toBe(false);
  });

  it('lengo linasomeka', () => {
    expect(lengoLaMalipo(kwaSimu)).toBe('0628986770');
    expect(lengoLaMalipo(kwaBenki)).toBe('CRDB 0150123456789');
  });
});

describe('hesabu', () => {
  it('jumla ni jumla', () => {
    expect(jumla([kwaSimu, kwaBenki, taslimu])).toBe(360000);
    expect(jumla([])).toBe(0);
    expect(jumla()).toBe(0);
  });

  it('inatenganisha yanayosubiri na yaliyolipwa', () => {
    const h = hesabuZaMatumizi([kwaSimu, kwaBenki, taslimu]);
    expect(h.idadi).toBe(3);
    expect(h.jumla).toBe(360000);
    expect(h.idadiYanayosubiri).toBe(2);
    expect(h.jumlaYanayosubiri).toBe(350000);
    expect(h.jumlaYaliyolipwa).toBe(10000);
  });

  it('inahesabu yenye tatizo', () => {
    const h = hesabuZaMatumizi([kwaSimu, { ...kwaBenki, bank_code: '' }]);
    expect(h.yenyeTatizo).toBe(1);
  });

  it('orodha tupu haivunji hesabu', () => {
    const h = hesabuZaMatumizi([]);
    expect(h.idadi).toBe(0);
    expect(h.jumla).toBe(0);
  });
});

describe('nani anafanya nini', () => {
  it('mhasibu na msimamizi wanaandika na kulipa', () => {
    expect(anawezaKuandika({ role: 'accountant' })).toBe(true);
    expect(anawezaKulipa({ role: ' Admin ' })).toBe(true);
  });

  it('wengine hawaandiki wala hawalipi', () => {
    expect(anawezaKuandika({ role: 'marketing' })).toBe(false);
    expect(anawezaKulipa({ role: 'employee' })).toBe(false);
    expect(anawezaKulipa(null)).toBe(false);
  });
});

describe('SMS', () => {
  it('ina aina, kiasi na mpokeaji', () => {
    const m = smsMatumizi({ aina: 'Internet', kiasi: 50000, mpokeaji: 'Vodacom' });
    expect(m).toContain('Internet');
    expect(m).toContain('50,000');
    expect(m).toContain('Vodacom');
    expect(m.length).toBeLessThanOrEqual(160);
  });
});

import {
  kategoriaZaBajeti, kilichopangwa, kilichotumika, salioLaKategoria,
  yatazidiBajeti, muhtasariWaBajeti, smsMatumiziKwaViongozi, mweziWa,
} from './matumizi.js';

const bajeti = [
  { month: '2026-12', category: 'Mishahara',      planned_amount: 100000 },
  { month: '2026-12', category: 'Marketing',      planned_amount: 60000 },
  { month: '2026-12', category: 'SMS/Beem',       planned_amount: 10000 },
  { month: '2026-12', category: 'Server/Hosting', planned_amount: 55000 },
  { month: '2026-11', category: 'Marketing',      planned_amount: 999999 },
];
const mat = [
  { date: '2026-12-05', category: 'Server/Hosting', amount: 65000 },
  { date: '2026-12-19', category: 'Mishahara',      amount: 100000 },
  { date: '2026-12-02', category: 'Chai',           amount: 8000 },
  { date: '2026-11-10', category: 'Marketing',      amount: 500000 },
];

describe('bajeti na matumizi', () => {
  it('mwezi unatoka kwenye tarehe au created_at', () => {
    expect(mweziWa({ date: '2026-12-05' })).toBe('2026-12');
    expect(mweziWa({ created_at: '2026-11-30T10:00:00Z' })).toBe('2026-11');
    expect(mweziWa({})).toBe('');
  });

  it('kategoria zinatoka kwenye bajeti ya mwezi husika pekee', () => {
    const k = kategoriaZaBajeti(bajeti, '2026-12');
    expect(k).toEqual(['Mishahara', 'Marketing', 'SMS/Beem', 'Server/Hosting']);
    expect(kategoriaZaBajeti(bajeti, '2026-11')).toEqual(['Marketing']);
    expect(kategoriaZaBajeti([], '2026-12')).toEqual([]);
  });

  it('kilichopangwa na kilichotumika', () => {
    expect(kilichopangwa(bajeti, '2026-12', 'Marketing')).toBe(60000);
    expect(kilichotumika(mat, '2026-12', 'Server/Hosting')).toBe(65000);
    expect(kilichotumika(mat, '2026-12', 'Marketing')).toBe(0);
  });

  it('salio linaweza kuwa hasi', () => {
    expect(salioLaKategoria(bajeti, mat, '2026-12', 'Marketing')).toBe(60000);
    expect(salioLaKategoria(bajeti, mat, '2026-12', 'Server/Hosting')).toBe(-10000);
  });

  it('inaonya matumizi mapya yakizidi bajeti', () => {
    expect(yatazidiBajeti(bajeti, mat, '2026-12', 'Marketing', 50000)).toBe(false);
    expect(yatazidiBajeti(bajeti, mat, '2026-12', 'Marketing', 70000)).toBe(true);
    // Haijapangwa — hakuna bajeti ya kuzidi
    expect(yatazidiBajeti(bajeti, mat, '2026-12', 'Chai', 999999)).toBe(false);
  });

  it('muhtasari unaonyesha kila kategoria na jumla', () => {
    const m = muhtasariWaBajeti(bajeti, mat, '2026-12');
    expect(m.jumlaPangwa).toBe(225000);
    expect(m.jumlaTumika).toBe(173000);
    expect(m.salio).toBe(52000);
    expect(m.safu.length).toBe(5);  // nne za bajeti + Chai isiyopangwa
  });

  it('muhtasari unakamata zilizozidi na zisizopangwa', () => {
    const m = muhtasariWaBajeti(bajeti, mat, '2026-12');
    const server = m.safu.find(r => r.kategoria === 'Server/Hosting');
    expect(server.imezidi).toBe(true);
    expect(server.asilimia).toBe(118);
    const chai = m.safu.find(r => r.kategoria === 'Chai');
    expect(chai.haijapangwa).toBe(true);
    expect(chai.asilimia).toBe(null);
    expect(m.zilizozidi).toBe(1);
    expect(m.zisizopangwa).toBe(1);
  });

  it('matumizi ya mwezi mwingine hayachanganywi', () => {
    const m = muhtasariWaBajeti(bajeti, mat, '2026-12');
    expect(m.safu.find(r => r.kategoria === 'Marketing').tumika).toBe(0);
  });

  it('mwezi usio na kitu haurudishi hitilafu', () => {
    const m = muhtasariWaBajeti([], [], '2027-01');
    expect(m.safu).toEqual([]);
    expect(m.jumlaPangwa).toBe(0);
    expect(m.asilimia).toBe(null);
  });

  it('SMS inasema bajeti IPI na ilipofikia', () => {
    const s = smsMatumiziKwaViongozi({ aina: 'Server/Hosting', kiasi: 65000, pangwa: 55000, tumika: 65000 });
    expect(s).toContain('bajeti ya Server/Hosting');
    expect(s).toContain('65,000');
    expect(s).toContain('118%');
    expect(s).toContain('Imezidi kwa TZS 10,000');
    expect(s.length).toBeLessThanOrEqual(160);
  });

  it('SMS inasema imebaki kiasi gani bajeti ikitosha', () => {
    const s = smsMatumiziKwaViongozi({ aina: 'Marketing', kiasi: 20000, pangwa: 60000, tumika: 20000 });
    expect(s).toContain('Imebaki TZS 40,000');
    expect(s).toContain('33%');
    expect(s.length).toBeLessThanOrEqual(160);
  });

  it('SMS inaonya kategoria isiyopangwa', () => {
    const s = smsMatumiziKwaViongozi({ aina: 'Chai', kiasi: 8000, pangwa: 0, tumika: 8000 });
    expect(s).toContain('HAIJAPANGWA');
    expect(s.length).toBeLessThanOrEqual(160);
  });

  it('SMS ndefu zaidi bado ni moja', () => {
    const s = smsMatumiziKwaViongozi({ aina: 'Server/Hosting na Backup', kiasi: 12345678,
      pangwa: 9876543, tumika: 23456789 });
    expect(s.length).toBeLessThanOrEqual(160);
  });
});

import {
  KIKOMO_CHAGUO_MSINGI, yanahitajiIdhini, idhiniImekamilika,
  idhiniZilizobaki as idhiniBaki, anawezaKuidhinisha, sababuKamili, yanawezaKulipwaSasa,
} from './matumizi.js';

describe('idhini kwa matumizi makubwa', () => {
  const dogo = { ...kwaSimu, amount: 50000, idhini_inahitajika: false };
  const kubwa = { ...kwaSimu, amount: 800000, idhini_inahitajika: true };

  it('kikomo kinaamua nani anahitaji idhini', () => {
    expect(KIKOMO_CHAGUO_MSINGI).toBe(500000);
    expect(yanahitajiIdhini(499999)).toBe(false);
    expect(yanahitajiIdhini(500000)).toBe(true);
    expect(yanahitajiIdhini(100000, 50000)).toBe(true);
  });

  it('madogo yanakamilika bila idhini', () => {
    expect(idhiniImekamilika(dogo)).toBe(true);
    expect(yanawezaKulipwaSasa(dogo)).toBe(true);
    expect(sababuKamili(dogo)).toBe(null);
  });

  it('makubwa hayalipwi kabla ya idhini zote mbili', () => {
    expect(idhiniImekamilika(kubwa)).toBe(false);
    expect(yanawezaKulipwaSasa(kubwa)).toBe(false);
    expect(sababuKamili(kubwa)).toMatch(/Msimamizi na Afisa Masoko/);
  });

  it('idhini moja haitoshi', () => {
    const moja = { ...kubwa, admin_ameidhinisha: true };
    expect(idhiniImekamilika(moja)).toBe(false);
    expect(idhiniBaki(moja)).toEqual(['Afisa Masoko']);
    const zote = { ...moja, masoko_ameidhinisha: true };
    expect(idhiniImekamilika(zote)).toBe(true);
    expect(yanawezaKulipwaSasa(zote)).toBe(true);
  });

  it('mhasibu haidhinishi makubwa', () => {
    expect(anawezaKuidhinisha({ role: 'accountant' }, kubwa)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'admin' }, kubwa)).toBe(true);
    expect(anawezaKuidhinisha({ role: 'marketing' }, kubwa)).toBe(true);
  });

  it('hawezi kuidhinisha mara mbili', () => {
    const moja = { ...kubwa, admin_ameidhinisha: true };
    expect(anawezaKuidhinisha({ role: ' Admin ' }, moja)).toBe(false);
    expect(anawezaKuidhinisha({ role: 'marketing' }, moja)).toBe(true);
  });

  it('yaliyolipwa hayaidhinishwi tena', () => {
    expect(anawezaKuidhinisha({ role: 'admin' }, { ...kubwa, hali: 'imelipwa' })).toBe(false);
  });

  it('kasoro ya data inatangulia idhini kwenye ujumbe', () => {
    expect(sababuKamili({ ...kubwa, namba: '' })).toMatch(/namba ya simu/);
  });
});
