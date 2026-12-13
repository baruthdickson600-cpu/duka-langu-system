import { describe, it, expect } from 'vitest';
import {
  tareheYa, ndaniYaKipindi, matumiziYaliyotoka, miamalaYote,
  muhtasariWaFedha, matumiziKwaKategoria, mapatoKwaChaneli,
  vipindi, statementCsv,
} from './fedha.js';

const mapato = [
  { id: 'a', amount: 50000,  paid_at: '2026-12-02T09:00:00Z', channel: 'mpesa',  business_name: 'Duka la Asha' },
  { id: 'b', amount: 120000, paid_at: '2026-12-05T09:00:00Z', channel: 'tigo',   business_name: 'Duka la Juma' },
  { id: 'c', amount: 80000,  paid_at: '2026-11-20T09:00:00Z', channel: 'mpesa',  business_name: 'Duka la Neema' },
];
const matumizi = [
  { id: 'x', amount: 65000,  date: '2026-12-03', category: 'Server/Hosting', hali: 'imelipwa' },
  { id: 'y', amount: 100000, date: '2026-12-07', category: 'Mishahara',      hali: 'imelipwa' },
  { id: 'z', amount: 30000,  date: '2026-12-09', category: 'Marketing',      hali: 'inasubiri_malipo' },
  { id: 'w', amount: 9000,   date: '2026-11-15', category: 'Chai',           hali: 'imelipwa' },
];

describe('tarehe na kipindi', () => {
  it('tarehe inatoka paid_at, date au created_at', () => {
    expect(tareheYa({ paid_at: '2026-12-02T09:00:00Z' })).toBe('2026-12-02');
    expect(tareheYa({ date: '2026-12-03' })).toBe('2026-12-03');
    expect(tareheYa({ created_at: '2026-12-04T00:00:00Z' })).toBe('2026-12-04');
    expect(tareheYa({})).toBe('');
  });

  it('kipindi kinajumuisha mipaka yote miwili', () => {
    expect(ndaniYaKipindi('2026-12-01', '2026-12-01', '2026-12-31')).toBe(true);
    expect(ndaniYaKipindi('2026-12-31', '2026-12-01', '2026-12-31')).toBe(true);
    expect(ndaniYaKipindi('2026-11-30', '2026-12-01', '2026-12-31')).toBe(false);
    expect(ndaniYaKipindi('', '2026-12-01', null)).toBe(false);
  });

  it('kipindi kisichowekwa kinajumuisha yote', () => {
    expect(ndaniYaKipindi('2020-01-01', null, null)).toBe(true);
  });
});

describe('matumizi yanayohesabiwa', () => {
  it('yanayosubiri malipo si matumizi bado', () => {
    const y = matumiziYaliyotoka(matumizi);
    expect(y.length).toBe(3);
    expect(y.find(m => m.id === 'z')).toBeUndefined();
  });

  it('rekodi za zamani zisizo na hali zinahesabiwa', () => {
    expect(matumiziYaliyotoka([{ amount: 100 }]).length).toBe(1);
  });
});

describe('muhtasari', () => {
  it('mapato, matumizi na faida ya Desemba', () => {
    const m = muhtasariWaFedha(mapato, matumizi, '2026-12-01', '2026-12-31');
    expect(m.jumlaMapato).toBe(170000);
    expect(m.jumlaMatumizi).toBe(165000);
    expect(m.faida).toBe(5000);
    expect(m.hasara).toBe(false);
    expect(m.idadiMapato).toBe(2);
    expect(m.idadiMatumizi).toBe(2);
  });

  it('yanayosubiri yanahesabiwa peke yake', () => {
    const m = muhtasariWaFedha(mapato, matumizi, '2026-12-01', '2026-12-31');
    expect(m.jumlaInayosubiri).toBe(30000);
    expect(m.idadiInayosubiri).toBe(1);
  });

  it('inakamata hasara', () => {
    const m = muhtasariWaFedha(
      [{ amount: 10000, paid_at: '2026-12-01T00:00:00Z' }],
      [{ amount: 90000, date: '2026-12-02', hali: 'imelipwa' }],
      '2026-12-01', '2026-12-31');
    expect(m.faida).toBe(-80000);
    expect(m.hasara).toBe(true);
  });

  it('kipindi kingine kinatoa majibu mengine', () => {
    const m = muhtasariWaFedha(mapato, matumizi, '2026-11-01', '2026-11-30');
    expect(m.jumlaMapato).toBe(80000);
    expect(m.jumlaMatumizi).toBe(9000);
    expect(m.faida).toBe(71000);
  });

  it('data tupu hairudishi hitilafu', () => {
    const m = muhtasariWaFedha([], [], null, null);
    expect(m.jumlaMapato).toBe(0);
    expect(m.faida).toBe(0);
    expect(m.hasara).toBe(false);
  });
});

describe('statement', () => {
  it('inaunganisha mapato na matumizi kwa mfuatano wa tarehe', () => {
    const s = miamalaYote(mapato, matumizi, '2026-12-01', '2026-12-31');
    expect(s.map(r => r.tarehe)).toEqual(['2026-12-02', '2026-12-03', '2026-12-05', '2026-12-07']);
  });

  it('matumizi ni hasi, mapato ni chanya', () => {
    const s = miamalaYote(mapato, matumizi, '2026-12-01', '2026-12-31');
    expect(s.find(r => r.aina === 'mapato').kiasi).toBeGreaterThan(0);
    expect(s.find(r => r.aina === 'matumizi').kiasi).toBeLessThan(0);
  });

  it('salio linakwenda hadi faida ya mwisho', () => {
    const s = miamalaYote(mapato, matumizi, '2026-12-01', '2026-12-31');
    expect(s[s.length - 1].salio).toBe(5000);
  });

  it('siku moja: mapato yanatangulia matumizi', () => {
    const s = miamalaYote(
      [{ id: 'p', amount: 5000, paid_at: '2026-12-10T00:00:00Z' }],
      [{ id: 'q', amount: 3000, date: '2026-12-10', hali: 'imelipwa' }],
      null, null);
    expect(s[0].aina).toBe('mapato');
    expect(s[0].salio).toBe(5000);
    expect(s[1].salio).toBe(2000);
  });

  it('yanayosubiri hayaingii kwenye statement', () => {
    const s = miamalaYote(mapato, matumizi, '2026-12-01', '2026-12-31');
    expect(s.find(r => r.kategoria === 'Marketing')).toBeUndefined();
  });

  it('orodha tupu inatoa statement tupu', () => {
    expect(miamalaYote([], [], null, null)).toEqual([]);
  });
});

describe('kwa kategoria na chaneli', () => {
  it('matumizi yanapangwa kwa ukubwa', () => {
    const k = matumiziKwaKategoria(matumizi, '2026-12-01', '2026-12-31');
    expect(k[0]).toEqual({ kategoria: 'Mishahara', kiasi: 100000 });
    expect(k[1]).toEqual({ kategoria: 'Server/Hosting', kiasi: 65000 });
    expect(k.length).toBe(2);
  });

  it('mapato yanapangwa kwa chaneli', () => {
    const c = mapatoKwaChaneli(mapato, '2026-12-01', '2026-12-31');
    expect(c[0]).toEqual({ chaneli: 'tigo', kiasi: 120000 });
    expect(c[1]).toEqual({ chaneli: 'mpesa', kiasi: 50000 });
  });
});

describe('vipindi', () => {
  it('mwezi huu unaanza tarehe 1 na kuishia siku ya mwisho', () => {
    const v = vipindi('2026-12-08');
    expect(v['mwezi-huu'].kuanzia).toBe('2026-12-01');
    expect(v['mwezi-huu'].hadi).toBe('2026-12-31');
  });

  it('Februari ya mwaka wa kurukia inaishia 29', () => {
    expect(vipindi('2028-02-10')['mwezi-huu'].hadi).toBe('2028-02-29');
  });

  it('mwezi uliopita unavuka mwaka', () => {
    const v = vipindi('2027-01-15');
    expect(v['mwezi-jana'].kuanzia).toBe('2026-12-01');
    expect(v['mwezi-jana'].hadi).toBe('2026-12-31');
  });

  it('tangu mwanzo hakina mipaka', () => {
    expect(vipindi('2026-12-08')['yote'].kuanzia).toBe(null);
  });
});

describe('kupakua', () => {
  it('CSV ina kichwa na kila mstari', () => {
    const s = miamalaYote(mapato, matumizi, '2026-12-01', '2026-12-31');
    const csv = statementCsv(s);
    const mistari = csv.split('\n');
    expect(mistari[0]).toBe('Tarehe,Aina,Maelezo,Kategoria,Kiasi,Salio');
    expect(mistari.length).toBe(5);
  });

  it('maelezo yenye koma hayavunji safu', () => {
    const csv = statementCsv([
      { tarehe: '2026-12-01', aina: 'matumizi', maelezo: 'Chai, maji na sukari',
        kategoria: 'Nyingine', kiasi: -5000, salio: -5000 },
    ]);
    expect(csv.split('\n')[1]).toContain('"Chai, maji na sukari"');
    expect(csv.split('\n').length).toBe(2);
  });

  it('CSV tupu ina kichwa pekee', () => {
    expect(statementCsv([]).split('\n').length).toBe(1);
  });
});
