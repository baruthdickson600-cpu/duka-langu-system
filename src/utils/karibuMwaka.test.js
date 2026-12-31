import { describe, it, expect } from 'vitest';
import { ionekane, ratiba, tarakimu, KUANZIA, KUISHIA } from './karibuMwaka.js';

const T = (y, m, d, h = 12) => Date.UTC(y, m, d, h);

describe('ionekane — lini skrini itokee', () => {
  it('inatokea tarehe 31 Desemba 2026', () => {
    expect(ionekane({ sasa: T(2026, 11, 31) })).toBe(true);
  });

  it('inatokea Mosi Januari 2027', () => {
    expect(ionekane({ sasa: T(2027, 0, 1) })).toBe(true);
  });

  it('haitokei tarehe 30 Desemba — bado hakuna mwaka mpya', () => {
    expect(ionekane({ sasa: T(2026, 11, 30) })).toBe(false);
  });

  it('inaisha baada ya tarehe 15 Januari', () => {
    expect(ionekane({ sasa: T(2027, 0, 15, 23) })).toBe(true);
    expect(ionekane({ sasa: T(2027, 0, 16) })).toBe(false);
    expect(ionekane({ sasa: T(2027, 2, 1) })).toBe(false);
  });

  it('inatokea KILA MARA ndani ya msimu, si mara moja', () => {
    // Hakuna alama ya kumbukumbu tena — kufungua tena kunaileta tena.
    for (let i = 0; i < 5; i++) {
      expect(ionekane({ sasa: T(2027, 0, 1) })).toBe(true);
    }
  });

  it('haitokei kwa mtu aliyeshaingia kwenye mfumo', () => {
    expect(ionekane({ sasa: T(2027, 0, 1), ameingia: true })).toBe(false);
  });

  it('muda mbovu haufanyi itokee', () => {
    expect(ionekane({ sasa: NaN })).toBe(false);
    expect(ionekane({ sasa: undefined })).toBe(false);
    expect(ionekane({})).toBe(false);
  });

  it('mipaka yenyewe ipo ndani', () => {
    expect(ionekane({ sasa: KUANZIA })).toBe(true);
    expect(ionekane({ sasa: KUISHIA })).toBe(true);
    expect(ionekane({ sasa: KUANZIA - 1 })).toBe(false);
    expect(ionekane({ sasa: KUISHIA + 1 })).toBe(false);
  });
});

describe('ratiba — mnato', () => {
  it('kwa kawaida tarakimu zinazunguka kabla ya fataki', () => {
    const r = ratiba(false);
    expect(r.zungusha).toBeLessThan(r.fataki);
    expect(r.fataki).toBeLessThan(r.maandishi);
  });

  it('mnato ukizimwa, kila kitu kinaonekana mara moja na hakuna fataki', () => {
    const r = ratiba(true);
    expect(r.zungusha).toBe(0);
    expect(r.maandishi).toBe(0);
    expect(r.fataki).toBeNull();
    expect(r.fatakiZaidi).toBeNull();
  });
});

describe('tarakimu — odometa', () => {
  it('ni tarakimu nne', () => {
    expect(tarakimu()).toHaveLength(4);
  });

  it('ZOTE zinazunguka — kila moja ina hatua zaidi ya moja', () => {
    const t = tarakimu(2027);
    expect(t.every(x => x.hatua.length > 2)).toBe(true);
  });

  it('kila moja inatua kwenye tarakimu sahihi ya 2027', () => {
    const t = tarakimu(2027);
    expect(t.map(x => x.lengo)).toEqual([2, 0, 2, 7]);
    expect(t.map(x => x.hatua[x.hatua.length - 1])).toEqual([2, 0, 2, 7]);
  });

  it('hatua zote ni tarakimu halali 0-9', () => {
    for (const x of tarakimu(2027)) {
      expect(x.hatua.every(d => Number.isInteger(d) && d >= 0 && d <= 9)).toBe(true);
    }
  });

  it('mzunguko unapanda kwa moja kila hatua', () => {
    const { hatua } = tarakimu(2027)[3];
    for (let i = 1; i < hatua.length; i++) {
      expect((hatua[i - 1] + 1) % 10).toBe(hatua[i]);
    }
  });

  it('hazitui kwa pamoja — kila moja inachelewa zaidi ya iliyotangulia', () => {
    const t = tarakimu(2027);
    for (let i = 1; i < t.length; i++) {
      expect(t[i].kuchelewa).toBeGreaterThan(t[i - 1].kuchelewa);
    }
    expect(t[0].kuchelewa).toBe(0);
  });

  it('mwaka mwingine wowote unafanya kazi', () => {
    expect(tarakimu(2030).map(x => x.lengo)).toEqual([2, 0, 3, 0]);
  });
});
