import { describe, it, expect } from 'vitest';
import {
  niDuka, alamaYaMteja, jumlaItumike, beiYaMteja,
  sababuKwaManeno, madukaPekee, odaZaMaduka, AINA_ZA_WATEJA,
} from './watejaMaduka.js';

const DAWA = { name: 'Amoxicillin', sell_price: 1000, wholesale_price: 700, wholesale_min_qty: 10 };
const BILA_JUMLA = { name: 'Sindano', sell_price: 5000 };
const DUKA = { id: 'c1', name: 'Pharmacy ya Mjini', customer_type: 'duka' };
const MTU = { id: 'c2', name: 'Asha', customer_type: 'mtu' };

describe('niDuka', () => {
  it('duka ni duka', () => expect(niDuka(DUKA)).toBe(true));
  it('mtu si duka', () => expect(niDuka(MTU)).toBe(false));
  it('bila aina ni mtu', () => expect(niDuka({ id: 'c3' })).toBe(false));
  it('herufi kubwa hazizuii', () => expect(niDuka({ customer_type: 'DUKA' })).toBe(true));
  it('null ni salama', () => expect(niDuka(null)).toBe(false));
});

describe('alamaYaMteja', () => {
  it('duka linapata ikoni ya duka', () => expect(alamaYaMteja(DUKA).ikoni).toBe('🏪'));
  it('mtu anapata ikoni ya mtu', () => expect(alamaYaMteja(MTU).ikoni).toBe('👤'));
  it('asiye na aina anarudi kwa mtu', () => expect(alamaYaMteja({}).value).toBe('mtu'));
  it('null ni salama', () => expect(alamaYaMteja(null).value).toBe('mtu'));
});

describe('jumlaItumike', () => {
  it('duka linapata jumla hata kwa kimoja', () => {
    const r = jumlaItumike({ bidhaa: DAWA, mteja: DUKA, kiasi: 1 });
    expect(r.tumia).toBe(true);
    expect(r.sababu).toBe('mteja');
  });

  it('mtu kwa kimoja hapati jumla', () => {
    expect(jumlaItumike({ bidhaa: DAWA, mteja: MTU, kiasi: 1 }).tumia).toBe(false);
  });

  it('mtu akifikia kiwango anapata jumla', () => {
    const r = jumlaItumike({ bidhaa: DAWA, mteja: MTU, kiasi: 10 });
    expect(r.tumia).toBe(true);
    expect(r.sababu).toBe('kiasi');
  });

  it('kiasi chini ya kiwango hakiwashi', () => {
    expect(jumlaItumike({ bidhaa: DAWA, mteja: MTU, kiasi: 9 }).tumia).toBe(false);
  });

  it('mkono unashinda kila kitu', () => {
    const r = jumlaItumike({ bidhaa: DAWA, mteja: MTU, kiasi: 1, mkono: true });
    expect(r.sababu).toBe('mkono');
  });

  it('bidhaa bila bei ya jumla — hakuna jumla hata kwa duka', () => {
    // Hili ndilo jambo muhimu: hatubuni bei isiyokuwepo.
    expect(jumlaItumike({ bidhaa: BILA_JUMLA, mteja: DUKA, kiasi: 100 }).tumia).toBe(false);
  });

  it('bei ya jumla sifuri haihesabiwi', () => {
    expect(jumlaItumike({ bidhaa: { ...DAWA, wholesale_price: 0 }, mteja: DUKA }).tumia).toBe(false);
  });

  it('bei ya jumla hasi haihesabiwi', () => {
    expect(jumlaItumike({ bidhaa: { ...DAWA, wholesale_price: -5 }, mteja: DUKA }).tumia).toBe(false);
  });

  it('bila mteja kabisa — kiasi pekee kinaamua', () => {
    expect(jumlaItumike({ bidhaa: DAWA, kiasi: 10 }).sababu).toBe('kiasi');
    expect(jumlaItumike({ bidhaa: DAWA, kiasi: 2 }).tumia).toBe(false);
  });

  it('bila kiwango cha jumla, kiasi hakiwashi lakini duka linapata', () => {
    const b = { ...DAWA, wholesale_min_qty: 0 };
    expect(jumlaItumike({ bidhaa: b, mteja: MTU, kiasi: 999 }).tumia).toBe(false);
    expect(jumlaItumike({ bidhaa: b, mteja: DUKA, kiasi: 1 }).tumia).toBe(true);
  });

  it('hakuna kitu — haianguki', () => {
    expect(jumlaItumike({}).tumia).toBe(false);
    expect(jumlaItumike().tumia).toBe(false);
  });
});

describe('beiYaMteja', () => {
  it('duka linalipa bei ya jumla', () => {
    const r = beiYaMteja({ bidhaa: DAWA, mteja: DUKA, kiasi: 1 });
    expect(r.bei).toBe(700);
    expect(r.aina).toBe('jumla');
  });

  it('mtu analipa rejareja', () => {
    expect(beiYaMteja({ bidhaa: DAWA, mteja: MTU, kiasi: 1 }).bei).toBe(1000);
  });

  it('mtu kwa wingi analipa jumla', () => {
    expect(beiYaMteja({ bidhaa: DAWA, mteja: MTU, kiasi: 12 }).bei).toBe(700);
  });

  it('BEI HAIPANDI: jumla ikiwa juu ya rejareja, rejareja inatumika', () => {
    // Kosa la kuandika bei halipaswi kumuumiza mteja.
    const mbovu = { sell_price: 1000, wholesale_price: 1500, wholesale_min_qty: 5 };
    const r = beiYaMteja({ bidhaa: mbovu, mteja: DUKA });
    expect(r.bei).toBe(1000);
    expect(r.aina).toBe('rejareja');
    expect(r.sababu).toBe('jumla-juu');
  });

  it('bidhaa bila bei ya jumla — duka linalipa rejareja', () => {
    const r = beiYaMteja({ bidhaa: BILA_JUMLA, mteja: DUKA });
    expect(r.bei).toBe(5000);
    expect(r.aina).toBe('rejareja');
  });

  it('bidhaa bila bei yoyote ni sifuri, si NaN', () => {
    expect(beiYaMteja({ bidhaa: {}, mteja: DUKA }).bei).toBe(0);
  });

  it('bei kama maandishi inahesabiwa', () => {
    const b = { sell_price: '1000', wholesale_price: '700', wholesale_min_qty: '10' };
    expect(beiYaMteja({ bidhaa: b, mteja: DUKA }).bei).toBe(700);
  });
});

describe('sababuKwaManeno', () => {
  it('kila sababu ina maneno', () => {
    for (const s of ['mteja', 'kiasi', 'mkono', 'jumla-juu']) {
      expect(sababuKwaManeno(s).length).toBeGreaterThan(5);
    }
  });
  it('isiyojulikana ni tupu', () => {
    expect(sababuKwaManeno(null)).toBe('');
    expect(sababuKwaManeno('xyz')).toBe('');
  });
});

describe('madukaPekee', () => {
  it('inachuja maduka', () => {
    expect(madukaPekee([DUKA, MTU, { id: 'c9', customer_type: 'duka' }])).toHaveLength(2);
  });
  it('orodha tupu ni salama', () => {
    expect(madukaPekee([])).toEqual([]);
    expect(madukaPekee(null)).toEqual([]);
  });
});

describe('odaZaMaduka', () => {
  const oda = [
    { id: 'o1', customer_id: 'c1', total: 50000 },    // duka
    { id: 'o2', customer_id: 'c2', total: 3000 },     // mtu
    { id: 'o3', customer_name: 'Pharmacy ya Mjini' }, // jina pekee, hakuna id
    { id: 'o4', customer_id: null },
  ];

  it('inachuja oda za maduka', () => {
    expect(odaZaMaduka(oda, [DUKA, MTU]).map(o => o.id)).toEqual(['o1']);
  });

  it('jina linalofanana HALIHESABIWI bila id', () => {
    // Majina yanarudiwa. Kuhesabu kwa jina kungechanganya
    // oda za watu tofauti wenye jina moja.
    expect(odaZaMaduka(oda, [DUKA, MTU]).find(o => o.id === 'o3')).toBeUndefined();
  });

  it('bila maduka, hakuna oda', () => {
    expect(odaZaMaduka(oda, [MTU])).toEqual([]);
  });

  it('tupu ni salama', () => {
    expect(odaZaMaduka([], [])).toEqual([]);
    expect(odaZaMaduka(null, null)).toEqual([]);
  });
});

describe('AINA_ZA_WATEJA', () => {
  it('zina value, label na ikoni', () => {
    for (const a of AINA_ZA_WATEJA) {
      expect(a.value).toBeTruthy();
      expect(a.label).toBeTruthy();
      expect(a.ikoni).toBeTruthy();
    }
  });
  it('value hazijirudii', () => {
    const v = AINA_ZA_WATEJA.map(a => a.value);
    expect(new Set(v).size).toBe(v.length);
  });
});
