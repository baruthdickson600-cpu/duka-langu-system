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
