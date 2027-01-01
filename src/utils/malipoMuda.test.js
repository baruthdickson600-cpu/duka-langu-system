import { describe, it, expect } from 'vitest';
import {
  beiYaMwezi, sikuKutokaKiasi, kiasiChaMiezi, tareheMpya, mudaKwaManeno,
  SIKU_ZA_MWEZI, MIEZI_MINGI_ZAIDI,
} from './malipoMuda.js';

const PLANS = { basic: { id: 'basic', price: 15000 }, premium: { id: 'premium', price: 25000 } };

describe('beiYaMwezi', () => {
  it('Basic inatumia bei ya kifurushi', () => {
    expect(beiYaMwezi({ plan: 'basic', settings: {}, plans: PLANS })).toBe(15000);
  });
  it('Premium inatumia bei yake', () => {
    expect(beiYaMwezi({ plan: 'premium', settings: {}, plans: PLANS })).toBe(25000);
  });
  it('mipangilio ya admin inashinda kwa Basic', () => {
    expect(beiYaMwezi({ plan: 'basic', settings: { system_price: '18000' }, plans: PLANS })).toBe(18000);
  });
  it('mipangilio mibovu haivunji chochote', () => {
    for (const v of ['', 'abc', '0', '-5', null, undefined]) {
      expect(beiYaMwezi({ plan: 'basic', settings: { system_price: v }, plans: PLANS })).toBe(15000);
    }
  });
  it('mipangilio ya Basic HAIGUSI Premium', () => {
    expect(beiYaMwezi({ plan: 'premium', settings: { system_price: '18000' }, plans: PLANS })).toBe(25000);
  });
  it('kifurushi kisichojulikana kinarudi Basic', () => {
    expect(beiYaMwezi({ plan: 'hakipo', settings: {}, plans: PLANS })).toBe(15000);
  });
});

describe('sikuKutokaKiasi — kiasi kamili', () => {
  it('mwezi mmoja = siku 30', () => {
    const r = sikuKutokaKiasi({ kiasi: 15000, bei: 15000 });
    expect(r.sawa).toBe(true); expect(r.siku).toBe(30);
    expect(r.miezi).toBe(1); expect(r.kamili).toBe(true);
  });
  it('miezi mitatu = siku 90', () => {
    expect(sikuKutokaKiasi({ kiasi: 45000, bei: 15000 }).siku).toBe(90);
  });
  it('miezi sita = siku 180', () => {
    expect(sikuKutokaKiasi({ kiasi: 90000, bei: 15000 }).siku).toBe(180);
  });
  it('mwaka mmoja = siku 360', () => {
    expect(sikuKutokaKiasi({ kiasi: 180000, bei: 15000 }).siku).toBe(360);
  });
  it('bei nyingine ya Premium', () => {
    expect(sikuKutokaKiasi({ kiasi: 75000, bei: 25000 }).siku).toBe(90);
  });
  it('bei iliyobadilishwa na admin', () => {
    expect(sikuKutokaKiasi({ kiasi: 54000, bei: 18000 }).siku).toBe(90);
  });
});

describe('sikuKutokaKiasi — kiasi kisicho kamili', () => {
  it('20,000 kwa bei 15,000 = siku 40, si 30', () => {
    // Mteja asipoteze 5,000 wala asipate siku 60 bure.
    const r = sikuKutokaKiasi({ kiasi: 20000, bei: 15000 });
    expect(r.sawa).toBe(true);
    expect(r.siku).toBe(40);
    expect(r.kamili).toBe(false);
  });
  it('50,000 kwa bei 15,000 = siku 100', () => {
    expect(sikuKutokaKiasi({ kiasi: 50000, bei: 15000 }).siku).toBe(100);
  });
  it('siku daima ni namba kamili', () => {
    for (const k of [16000, 17500, 23333, 41111, 99999]) {
      const r = sikuKutokaKiasi({ kiasi: k, bei: 15000 });
      expect(Number.isInteger(r.siku)).toBe(true);
    }
  });
});

describe('sikuKutokaKiasi — kukataa', () => {
  it('chini ya mwezi mmoja kunakataliwa', () => {
    const r = sikuKutokaKiasi({ kiasi: 14999, bei: 15000 });
    expect(r.sawa).toBe(false);
    expect(r.siku).toBe(0);
    expect(r.kosa).toContain('15,000');
  });
  it('zaidi ya miezi 24 kunakataliwa — kinga ya sufuri za ziada', () => {
    const r = sikuKutokaKiasi({ kiasi: 1500000, bei: 15000 });
    expect(r.sawa).toBe(false);
    expect(r.kosa).toContain('24');
  });
  it('miezi 24 kamili INAKUBALIWA', () => {
    const r = sikuKutokaKiasi({ kiasi: 15000 * MIEZI_MINGI_ZAIDI, bei: 15000 });
    expect(r.sawa).toBe(true);
    expect(r.siku).toBe(SIKU_ZA_MWEZI * MIEZI_MINGI_ZAIDI);
  });
  it('sufuri, hasi na tupu vinakataliwa', () => {
    for (const k of [0, -15000, '', null, undefined, 'elfu kumi']) {
      expect(sikuKutokaKiasi({ kiasi: k, bei: 15000 }).sawa).toBe(false);
    }
  });
  it('senti zinakataliwa', () => {
    expect(sikuKutokaKiasi({ kiasi: 15000.5, bei: 15000 }).sawa).toBe(false);
  });
  it('bei mbovu inakataliwa, haitoi siku', () => {
    for (const b of [0, -1, null, undefined, 'abc']) {
      const r = sikuKutokaKiasi({ kiasi: 45000, bei: b });
      expect(r.sawa).toBe(false);
      expect(r.siku).toBe(0);
    }
  });
});

describe('sikuKutokaKiasi — mteja anaandika vivyo hivyo', () => {
  it('koma na nafasi zinaruhusiwa', () => {
    expect(sikuKutokaKiasi({ kiasi: '45,000', bei: 15000 }).siku).toBe(90);
    expect(sikuKutokaKiasi({ kiasi: '45 000', bei: 15000 }).siku).toBe(90);
    expect(sikuKutokaKiasi({ kiasi: 'TZS 45000', bei: 15000 }).siku).toBe(90);
  });
  it('maandishi yasiyo na namba yanakataliwa', () => {
    expect(sikuKutokaKiasi({ kiasi: 'elfu arobaini', bei: 15000 }).sawa).toBe(false);
  });
});

describe('kiasiChaMiezi', () => {
  it('inazalisha kiasi sahihi', () => {
    expect(kiasiChaMiezi(1, 15000)).toBe(15000);
    expect(kiasiChaMiezi(3, 15000)).toBe(45000);
    expect(kiasiChaMiezi(12, 15000)).toBe(180000);
  });
  it('inalingana na sikuKutokaKiasi kila wakati', () => {
    for (const m of [1, 2, 3, 6, 12, 24]) {
      const k = kiasiChaMiezi(m, 15000);
      expect(sikuKutokaKiasi({ kiasi: k, bei: 15000 }).siku).toBe(m * 30);
    }
  });
});

describe('tareheMpya', () => {
  const sasa = Date.UTC(2027, 0, 10);

  it('siku zinaongezwa JUU ya muda uliopo', () => {
    const mwisho = new Date(Date.UTC(2027, 0, 25)).toISOString(); // siku 15 mbele
    const mpya = tareheMpya({ mwishoWaSasa: mwisho, siku: 30, sasa });
    // 25 Jan + siku 30 = 24 Feb, si 9 Feb
    expect(mpya.toISOString().slice(0, 10)).toBe('2027-02-24');
  });

  it('muda ulioisha hauzuii — inaanzia leo', () => {
    const mwisho = new Date(Date.UTC(2026, 11, 1)).toISOString();
    const mpya = tareheMpya({ mwishoWaSasa: mwisho, siku: 30, sasa });
    expect(mpya.toISOString().slice(0, 10)).toBe('2027-02-09');
  });

  it('bila tarehe ya awali, inaanzia leo', () => {
    expect(tareheMpya({ mwishoWaSasa: null, siku: 30, sasa })
      .toISOString().slice(0, 10)).toBe('2027-02-09');
  });

  it('tarehe mbovu haivunji hesabu', () => {
    expect(tareheMpya({ mwishoWaSasa: 'si tarehe', siku: 30, sasa })
      .toISOString().slice(0, 10)).toBe('2027-02-09');
  });
});

describe('mudaKwaManeno', () => {
  it('miezi kamili inasemwa kwa miezi', () => {
    expect(mudaKwaManeno(30)).toBe('mwezi 1');
    expect(mudaKwaManeno(90)).toBe('miezi 3');
    expect(mudaKwaManeno(180)).toBe('miezi 6');
  });
  it('siku 360 ni mwaka', () => {
    expect(mudaKwaManeno(360)).toBe('mwaka 1');
  });
  it('isiyo kamili inasemwa kwa siku', () => {
    expect(mudaKwaManeno(40)).toBe('siku 40');
    expect(mudaKwaManeno(100)).toBe('siku 100');
  });
  it('sufuri haidanganyi', () => {
    expect(mudaKwaManeno(0)).toBe('—');
    expect(mudaKwaManeno(null)).toBe('—');
  });
});
