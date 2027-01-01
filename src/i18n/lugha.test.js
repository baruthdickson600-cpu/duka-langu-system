import { describe, it, expect, beforeEach } from 'vitest';
import {
  tafsiri, jaza, sanifishaLugha, lughaIliyohifadhiwa, hifadhiLugha, LUGHA,
} from './lugha.js';
import { EN } from './en.js';
import fs from 'fs';

function hifadhiFeki(mwanzo = {}) {
  const m = new Map(Object.entries(mwanzo));
  global.localStorage = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, v),
  };
  return m;
}

describe('sanifishaLugha', () => {
  it('inakubali lugha mbili pekee', () => {
    expect(sanifishaLugha('sw')).toBe('sw');
    expect(sanifishaLugha('en')).toBe('en');
  });
  it('chochote kingine kinarudi Kiswahili', () => {
    for (const v of ['fr', 'xx', '', null, undefined, 123, {}]) {
      expect(sanifishaLugha(v)).toBe('sw');
    }
  });
  it('herufi kubwa na mikia haizuii', () => {
    expect(sanifishaLugha('EN')).toBe('en');
    expect(sanifishaLugha('en-GB')).toBe('en');
    expect(sanifishaLugha('sw-TZ')).toBe('sw');
  });
});

describe('kumbukumbu ya lugha', () => {
  beforeEach(() => hifadhiFeki());

  it('chaguomsingi ni Kiswahili', () => {
    expect(lughaIliyohifadhiwa()).toBe('sw');
  });
  it('inahifadhi na kusoma', () => {
    hifadhiLugha('en');
    expect(lughaIliyohifadhiwa()).toBe('en');
  });
  it('thamani mbovu iliyohifadhiwa hairudishi lugha mbovu', () => {
    hifadhiFeki({ dl_lugha: 'klingon' });
    expect(lughaIliyohifadhiwa()).toBe('sw');
  });
  it('localStorage ikizuiwa, haianguki', () => {
    global.localStorage = {
      getItem() { throw new Error('imezuiwa'); },
      setItem() { throw new Error('imezuiwa'); },
    };
    expect(lughaIliyohifadhiwa()).toBe('sw');
    expect(() => hifadhiLugha('en')).not.toThrow();
  });
});

describe('jaza — namba ndani ya maandishi', () => {
  it('inaweka thamani', () => {
    expect(jaza('Siku {n} zimebaki', { n: 12 })).toBe('Siku 12 zimebaki');
  });
  it('inaweka zaidi ya moja', () => {
    expect(jaza('{a} kati ya {b}', { a: 3, b: 9 })).toBe('3 kati ya 9');
  });
  it('kigezo kisichotolewa kinabaki kama kilivyo', () => {
    expect(jaza('Siku {n} zimebaki', {})).toBe('Siku {n} zimebaki');
  });
  it('bila vigezo, maandishi hayabadiliki', () => {
    expect(jaza('Hakuna vigezo')).toBe('Hakuna vigezo');
  });
});

describe('tafsiri — Kiswahili', () => {
  it('Kiswahili kinarudi kama kilivyo', () => {
    expect(tafsiri('Ongeza siku', 'sw')).toBe('Ongeza siku');
  });
  it('hata maandishi yasiyo kwenye kamusi', () => {
    expect(tafsiri('Maandishi mapya kabisa', 'sw')).toBe('Maandishi mapya kabisa');
  });
  it('vigezo vinafanya kazi kwa Kiswahili pia', () => {
    expect(tafsiri('Siku {n}', 'sw', { n: 5 })).toBe('Siku 5');
  });
});

describe('tafsiri — Kiingereza', () => {
  it('inatafsiri kilichopo kwenye kamusi', () => {
    expect(tafsiri('Ongeza siku', 'en')).toBe('Add days');
    expect(tafsiri('Mauzo', 'en')).toBe('Sales');
    expect(tafsiri('Bidhaa', 'en')).toBe('Products');
  });

  it('KISICHOKUWEPO kinarudi Kiswahili — mfumo hauvunjiki', () => {
    const haipo = 'Maandishi ambayo hayapo kabisa kwenye kamusi yetu';
    expect(tafsiri(haipo, 'en')).toBe(haipo);
  });

  it('emoji za menyu zinatafsiriwa', () => {
    expect(tafsiri('📝 Kujisajili', 'en')).toBe('📝 Signing up');
    expect(tafsiri('📦 Kuingiza bidhaa', 'en')).toBe('📦 Adding products');
    expect(tafsiri('🛒 Kuuza', 'en')).toBe('🛒 Selling');
    expect(tafsiri('📊 Ripoti', 'en')).toBe('📊 Reports');
  });

  it('alama za mwanzo na mwisho zinabaki', () => {
    expect(tafsiri('📦 Bidhaa', 'en')).toBe('📦 Products');
    expect(tafsiri('Bidhaa:', 'en')).toBe('Products:');
    expect(tafsiri('Mauzo →', 'en')).toBe('Sales →');
    expect(tafsiri('💬 Mazungumzo', 'en')).toBe('💬 Chat');
  });

  it('vigezo vinajazwa baada ya kutafsiri', () => {
    expect(tafsiri('Stock haitoshi! Kiwango cha juu:', 'en'))
      .toBe('Not enough stock! Maximum:');
  });

  it('haitafsiri majina ya bidhaa za malipo', () => {
    // Hayapo kwenye kamusi kwa makusudi — yanabaki kama yalivyo.
    expect(tafsiri('Airtel Money', 'en')).toBe('Airtel Money');
    expect(tafsiri('M-Pesa', 'en')).toBe('M-Pesa');
  });

  it('maandishi tupu au yasiyo maandishi hayavunji', () => {
    expect(tafsiri('', 'en')).toBe('');
    expect(tafsiri(null, 'en')).toBe(null);
    expect(tafsiri(undefined, 'en')).toBe(undefined);
    expect(tafsiri(42, 'en')).toBe(42);
  });

  it('lugha isiyojulikana inatoa Kiswahili', () => {
    expect(tafsiri('Ongeza siku', 'fr')).toBe('Ongeza siku');
  });
});

describe('kamusi — afya yake', () => {
  it('ina maandishi mengi', () => {
    expect(Object.keys(EN).length).toBeGreaterThan(300);
  });

  it('hakuna tafsiri tupu', () => {
    const tupu = Object.entries(EN).filter(([, v]) => !v || !String(v).trim());
    expect(tupu).toEqual([]);
  });

  it('hakuna ufunguo tupu', () => {
    expect(Object.keys(EN).filter(k => !k.trim())).toEqual([]);
  });

  it('vigezo {x} vya Kiswahili vipo pia kwenye Kiingereza', () => {
    // Tafsiri iliyopoteza {n} ingeonyesha maandishi bila namba.
    const mbaya = [];
    for (const [sw, en] of Object.entries(EN)) {
      const a = (sw.match(/\{\w+\}/g) || []).sort().join(',');
      const b = (String(en).match(/\{\w+\}/g) || []).sort().join(',');
      if (a !== b) mbaya.push(sw);
    }
    expect(mbaya).toEqual([]);
  });

  it('hakuna tafsiri iliyoachwa Kiswahili kwa bahati mbaya', () => {
    // Maneno ya Kiswahili tu; majina na maneno yanayofanana
    // katika lugha zote mbili yameachwa nje.
    const swNeno = /\b(ya|wa|kwa|ni|za|cha|vya|yako|lako|zako|hakuna|kwenye|ili|lakini|kila|bidhaa|mteja|duka|mauzo|siku|faida)\b/i;
    // Jina la bidhaa linabaki kama lilivyo kwa lugha zote mbili.
    const bila = v => String(v)
      .replace(/Duka Langu|DUKA LANGU|DukaLangu/g, '')
      .replace(/Together for the better/g, '');
    const mbaya = Object.entries(EN)
      .filter(([, v]) => swNeno.test(bila(v)))
      .map(([k]) => k);
    expect(mbaya).toEqual([]);
  });

  it('hakuna ufunguo uliojirudia', () => {
    // JavaScript inanyamaza: ufunguo ukijirudia, wa pili unafuta
    // wa kwanza bila onyo. Tunasoma maandishi ya faili yenyewe
    // kwa sababu object iliyopakiwa tayari imeshapoteza wa kwanza.
    const maandishi = fs.readFileSync('src/i18n/en.js', 'utf8')
      .replace(/^[ \t]*\/\/.*$/gm, '');
    const hesabu = new Map();
    for (const m of maandishi.matchAll(/^\s*'((?:[^'\\]|\\.)*)':/gm)) {
      hesabu.set(m[1], (hesabu.get(m[1]) || 0) + 1);
    }
    const mbaya = [...hesabu.entries()].filter(([, n]) => n > 1).map(([k]) => k);
    expect(mbaya).toEqual([]);
  });

  it('maandishi mafupi hayajapewa tafsiri ndefu kupita kiasi', () => {
    // Skrini za simu ni nyembamba. Kiingereza kisizidi mara mbili
    // ya Kiswahili kwa lebo fupi.
    const mbaya = Object.entries(EN)
      .filter(([k, v]) => k.length <= 12 && String(v).length > k.length * 2.2)
      .map(([k, v]) => `${k} -> ${v}`);
    expect(mbaya).toEqual([]);
  });
});
