import { describe, it, expect } from 'vitest';
import {
  sikuHadiKuisha, haliYaKundi, pangaFEFO, jumlaYaMakundi, gawaKwaFEFO,
  muhtasariWaBidhaa, onyoLaKuisha, inahitajiMakundi, HALI,
} from './makundi.js';

const SASA = Date.UTC(2027, 0, 1, 12);          // 1 Jan 2027, saa 6 mchana
const siku = n => new Date(SASA + n * 86400000).toISOString().slice(0, 10);

const k = (id, tarehe, idadi, ziada = {}) =>
  ({ id, expiry_date: tarehe, quantity: idadi, ...ziada });

describe('sikuHadiKuisha', () => {
  it('tarehe ya mbele inarudisha namba chanya', () => {
    expect(sikuHadiKuisha(siku(30), SASA)).toBe(30);
  });
  it('tarehe iliyopita inarudisha namba hasi', () => {
    expect(sikuHadiKuisha(siku(-5), SASA)).toBeLessThan(0);
  });
  it('bila tarehe ni null — si sufuri', () => {
    // Sufuri ingemaanisha "inaisha leo". null inamaanisha "hatujui".
    expect(sikuHadiKuisha(null, SASA)).toBeNull();
    expect(sikuHadiKuisha('', SASA)).toBeNull();
  });
  it('tarehe mbovu ni null', () => {
    expect(sikuHadiKuisha('si tarehe', SASA)).toBeNull();
  });
});

describe('haliYaKundi — mipaka', () => {
  it('iliyopita ni imeisha', () => {
    expect(haliYaKundi(siku(-1), SASA).id).toBe('imeisha');
  });
  it('siku 30 na chini ni onyo kali', () => {
    expect(haliYaKundi(siku(1), SASA).id).toBe('siku30');
    expect(haliYaKundi(siku(30), SASA).id).toBe('siku30');
  });
  it('siku 31-60', () => {
    expect(haliYaKundi(siku(31), SASA).id).toBe('siku60');
    expect(haliYaKundi(siku(60), SASA).id).toBe('siku60');
  });
  it('siku 61-90', () => {
    expect(haliYaKundi(siku(61), SASA).id).toBe('siku90');
    expect(haliYaKundi(siku(90), SASA).id).toBe('siku90');
  });
  it('zaidi ya 90 ni salama', () => {
    expect(haliYaKundi(siku(91), SASA).id).toBe('salama');
    expect(haliYaKundi(siku(900), SASA).id).toBe('salama');
  });
  it('bila tarehe si salama — ni hakuna', () => {
    expect(haliYaKundi(null, SASA).id).toBe('hakuna');
  });
});

describe('pangaFEFO', () => {
  it('linaloisha kwanza linakuja kwanza, si lililoingia kwanza', () => {
    const z = pangaFEFO([
      k('b', siku(400), 10, { created_at: '2020-01-01' }),   // la zamani, linaisha mbali
      k('a', siku(10), 10,  { created_at: '2027-01-01' }),   // jipya, linaisha karibu
    ]);
    expect(z.map(x => x.id)).toEqual(['a', 'b']);
  });

  it('lisilo na tarehe linakuja mwisho', () => {
    const z = pangaFEFO([k('x', null, 5), k('a', siku(500), 5)]);
    expect(z.map(x => x.id)).toEqual(['a', 'x']);
  });

  it('yasiyo na tarehe yanapangwa kwa kuingia kwake', () => {
    const z = pangaFEFO([
      k('b', null, 5, { created_at: '2027-01-05' }),
      k('a', null, 5, { created_at: '2027-01-01' }),
    ]);
    expect(z.map(x => x.id)).toEqual(['a', 'b']);
  });

  it('haibadilishi orodha ya asili', () => {
    const asili = [k('b', siku(400), 1), k('a', siku(10), 1)];
    pangaFEFO(asili);
    expect(asili[0].id).toBe('b');
  });
});

describe('gawaKwaFEFO', () => {
  const makundi = [
    k('k1', siku(20), 10),
    k('k2', siku(200), 50),
    k('k3', siku(100), 30),
  ];

  it('inachukua kutoka kundi linaloisha kwanza', () => {
    const r = gawaKwaFEFO({ makundi, kiasi: 5, sasa: SASA });
    expect(r.mgao).toHaveLength(1);
    expect(r.mgao[0].batch_id).toBe('k1');
    expect(r.mgao[0].kiasi).toBe(5);
    expect(r.iliyobaki).toBe(0);
  });

  it('linapoisha, inaendelea kwenye linalofuata', () => {
    const r = gawaKwaFEFO({ makundi, kiasi: 25, sasa: SASA });
    expect(r.mgao.map(x => [x.batch_id, x.kiasi]))
      .toEqual([['k1', 10], ['k3', 15]]);
    expect(r.iliyobaki).toBe(0);
  });

  it('inaonyesha kilichobaki kwenye kila kundi', () => {
    const r = gawaKwaFEFO({ makundi, kiasi: 10, sasa: SASA });
    expect(r.mgao[0].kilichobaki).toBe(0);
  });

  it('stock isipotosha, inasema wazi', () => {
    const r = gawaKwaFEFO({ makundi, kiasi: 200, sasa: SASA });
    expect(r.iliyobaki).toBe(110);
    expect(r.sababu).toBe('stock-haitoshi-kwenye-makundi');
  });

  it('HAIUZI kundi lililoisha muda', () => {
    const z = [k('mbovu', siku(-5), 100), k('zuri', siku(300), 10)];
    const r = gawaKwaFEFO({ makundi: z, kiasi: 10, sasa: SASA });
    expect(r.mgao).toHaveLength(1);
    expect(r.mgao[0].batch_id).toBe('zuri');
  });

  it('stock pekee iliyobaki ikiwa imeisha, sababu inaeleza', () => {
    const z = [k('mbovu', siku(-5), 100)];
    const r = gawaKwaFEFO({ makundi: z, kiasi: 10, sasa: SASA });
    expect(r.mgao).toHaveLength(0);
    expect(r.sababu).toBe('stock-iliyobaki-imeisha-muda');
  });

  it('kwa idhini maalum, iliyoisha inaweza kutumika', () => {
    const z = [k('mbovu', siku(-5), 100)];
    const r = gawaKwaFEFO({ makundi: z, kiasi: 10, sasa: SASA, ruhusuZilizoisha: true });
    expect(r.mgao[0].batch_id).toBe('mbovu');
  });

  it('makundi tupu au kiasi sufuri havianguki', () => {
    expect(gawaKwaFEFO({ makundi: [], kiasi: 5 }).iliyobaki).toBe(5);
    expect(gawaKwaFEFO({ makundi, kiasi: 0 }).mgao).toEqual([]);
    expect(gawaKwaFEFO({}).mgao).toEqual([]);
  });

  it('kundi lenye sufuri linarukwa', () => {
    const z = [k('tupu', siku(5), 0), k('lina', siku(300), 10)];
    const r = gawaKwaFEFO({ makundi: z, kiasi: 3, sasa: SASA });
    expect(r.mgao[0].batch_id).toBe('lina');
  });
});

describe('jumlaYaMakundi', () => {
  it('inajumlisha', () => {
    expect(jumlaYaMakundi([k('a', null, 5), k('b', null, 7)])).toBe(12);
  });
  it('thamani mbovu haiharibu jumla', () => {
    expect(jumlaYaMakundi([k('a', null, 5), k('b', null, 'xx'), k('c', null, null)])).toBe(5);
  });
  it('orodha tupu ni sufuri', () => {
    expect(jumlaYaMakundi([])).toBe(0);
    expect(jumlaYaMakundi()).toBe(0);
  });
});

describe('muhtasariWaBidhaa', () => {
  it('hali ni ya kundi baya zaidi', () => {
    const r = muhtasariWaBidhaa({
      makundi: [k('a', siku(500), 10), k('b', siku(10), 5)], sasa: SASA,
    });
    expect(r.hali.id).toBe('siku30');
  });

  it('inahesabu iliyoisha na inayokaribia tofauti', () => {
    const r = muhtasariWaBidhaa({
      makundi: [k('a', siku(-3), 7), k('b', siku(20), 5), k('c', siku(500), 100)],
      sasa: SASA,
    });
    expect(r.zilizoisha).toBe(7);
    expect(r.zinazokaribia).toBe(5);
    expect(r.jumla).toBe(112);
  });

  it('inaonyesha tarehe ya karibu zaidi', () => {
    const r = muhtasariWaBidhaa({
      makundi: [k('a', siku(500), 1), k('b', siku(9), 1)], sasa: SASA,
    });
    expect(r.karibuZaidi).toBe(siku(9));
  });

  it('makundi yasiyo na kiasi hayahesabiwi', () => {
    const r = muhtasariWaBidhaa({ makundi: [k('a', siku(-1), 0)], sasa: SASA });
    expect(r.hali.id).toBe('hakuna');
    expect(r.jumla).toBe(0);
  });

  it('yote bila tarehe = hakuna, SI salama', () => {
    // 'Salama' ingedanganya — hatujui lini yanaisha.
    const r = muhtasariWaBidhaa({ makundi: [k('a', null, 10)], sasa: SASA });
    expect(r.hali.id).toBe('hakuna');
  });
});

describe('onyoLaKuisha', () => {
  const bidhaa = [
    { id: 'p1', name: 'Paracetamol 500mg', unit: 'Kidonge', buy_price: 50 },
    { id: 'p2', name: 'Amoxil 250mg', unit: 'Kidonge', buy_price: 200 },
    { id: 'p3', name: 'Sabuni', unit: 'Kipande', buy_price: 1000 },
  ];
  const makundi = [
    { id: 'b1', product_id: 'p1', batch_no: 'A100', expiry_date: siku(-10), quantity: 20, buy_price: 50 },
    { id: 'b2', product_id: 'p1', batch_no: 'A200', expiry_date: siku(25), quantity: 100, buy_price: 50 },
    { id: 'b3', product_id: 'p2', batch_no: 'B1', expiry_date: siku(400), quantity: 30, buy_price: 200 },
    { id: 'b4', product_id: 'p3', batch_no: null, expiry_date: null, quantity: 5, buy_price: 1000 },
  ];

  it('inaleta zinazoisha ndani ya siku 90 pekee', () => {
    const r = onyoLaKuisha({ bidhaa, makundi, sasa: SASA });
    expect(r.safu.map(x => x.batch_id)).toEqual(['b1', 'b2']);
  });

  it('inapanga kwa karibu zaidi kwanza', () => {
    const r = onyoLaKuisha({ bidhaa, makundi, sasa: SASA });
    expect(r.safu[0].batch_id).toBe('b1');
    expect(r.safu[0].siku).toBeLessThan(r.safu[1].siku);
  });

  it('thamani inatumia BEI YA KUNUNUA — hasara halisi', () => {
    const r = onyoLaKuisha({ bidhaa, makundi, sasa: SASA });
    expect(r.thamaniIliyoisha).toBe(20 * 50);
    expect(r.thamaniInayokaribia).toBe(100 * 50);
  });

  it('bei ya kundi inashinda ya bidhaa', () => {
    const z = [{ id: 'b', product_id: 'p1', expiry_date: siku(5), quantity: 10, buy_price: 75 }];
    const r = onyoLaKuisha({ bidhaa, makundi: z, sasa: SASA });
    expect(r.thamaniInayokaribia).toBe(750);
  });

  it('isiyo na tarehe haiingii kwenye onyo', () => {
    const r = onyoLaKuisha({ bidhaa, makundi, sasa: SASA });
    expect(r.safu.find(x => x.batch_id === 'b4')).toBeUndefined();
  });

  it('bidhaa isiyojulikana haiingii', () => {
    const z = [{ id: 'x', product_id: 'haipo', expiry_date: siku(5), quantity: 10 }];
    expect(onyoLaKuisha({ bidhaa, makundi: z, sasa: SASA }).safu).toEqual([]);
  });

  it('hesabu za juu zinalingana na safu', () => {
    const r = onyoLaKuisha({ bidhaa, makundi, sasa: SASA });
    expect(r.zilizoisha).toBe(1);
    expect(r.zinazokaribia).toBe(1);
  });

  it('orodha tupu haianguki', () => {
    expect(onyoLaKuisha({}).safu).toEqual([]);
    expect(onyoLaKuisha({ bidhaa: [], makundi: [] }).thamaniIliyoisha).toBe(0);
  });
});

describe('inahitajiMakundi', () => {
  it('pharmacy na agrovet zinahitaji', () => {
    expect(inahitajiMakundi('pharmacy')).toBe(true);
    expect(inahitajiMakundi('agrovet')).toBe(true);
  });
  it('hardware haihitaji', () => {
    expect(inahitajiMakundi('hardware')).toBe(false);
    expect(inahitajiMakundi(null)).toBe(false);
  });
  it('herufi kubwa hazizuii', () => {
    expect(inahitajiMakundi('PHARMACY')).toBe(true);
  });
});
