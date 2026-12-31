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

  it('haitokei mara ya pili kwenye kifaa kile kile', () => {
    expect(ionekane({ sasa: T(2027, 0, 1), alama: '1' })).toBe(false);
  });

  it('alama nyingine yoyote haizuii', () => {
    expect(ionekane({ sasa: T(2027, 0, 1), alama: '0' })).toBe(true);
    expect(ionekane({ sasa: T(2027, 0, 1), alama: null })).toBe(true);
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

  it('ya mwisho tu ndiyo inabadilika 2026 -> 2027', () => {
    const t = tarakimu(2026, 2027);
    expect(t.slice(0, 3).every(([a, b]) => a === b)).toBe(true);
    expect(t[3]).toEqual(['6', '7']);
  });

  it('inashughulikia kuvuka muongo (2029 -> 2030)', () => {
    const t = tarakimu(2029, 2030);
    expect(t[2]).toEqual(['2', '3']);
    expect(t[3]).toEqual(['9', '0']);
  });
});
