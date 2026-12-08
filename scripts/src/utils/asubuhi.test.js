import { describe, it, expect } from 'vitest';
import {
  sikuHadi, SIKU_ZA_ONYO, niJumatatu,
  onyoLaMishahara, onyoLaSalio, onyoLaYaliyoshindwa, onyoLaMaombi,
  muhtasariWaWiki, ujumbeWaAsubuhi, kwaMhasibu, kwaMsimamizi,
} from './asubuhi.js';

const mzunguko = {
  mwezi: '2026-12', tarehe_ya_kulipa: '2026-12-28',
  hali: 'rasimu', jumla: 1250000, idadi: 8,
};

describe('tarehe', () => {
  it('siku zilizobaki', () => {
    expect(sikuHadi('2026-12-25', '2026-12-28')).toBe(3);
    expect(sikuHadi('2026-12-28', '2026-12-28')).toBe(0);
    expect(sikuHadi('2026-12-30', '2026-12-28')).toBe(-2);
    expect(sikuHadi(null, '2026-12-28')).toBe(null);
  });

  it('inajua Jumatatu', () => {
    expect(niJumatatu('2026-12-07')).toBe(true);
    expect(niJumatatu('2026-12-08')).toBe(false);
    expect(niJumatatu('bla')).toBe(false);
  });
});

describe('onyo la mishahara', () => {
  it('linatoka tu tarehe ikikaribia', () => {
    expect(onyoLaMishahara({ mzunguko, leo: '2026-12-20' })).toBe(null);
    expect(onyoLaMishahara({ mzunguko, leo: '2026-12-25' })).not.toBe(null);
    expect(SIKU_ZA_ONYO).toBe(3);
  });

  it('halitoki ikishaidhinishwa', () => {
    expect(onyoLaMishahara({ mzunguko: { ...mzunguko, hali: 'imeidhinishwa' }, leo: '2026-12-27' })).toBe(null);
    expect(onyoLaMishahara({ mzunguko: { ...mzunguko, hali: 'imelipwa' }, leo: '2026-12-27' })).toBe(null);
  });

  it('linasema tarehe imepita', () => {
    const o = onyoLaMishahara({ mzunguko, leo: '2026-12-30' });
    expect(o.ujumbe).toContain('IMEPITA siku 2');
  });

  it('linasema ni leo', () => {
    expect(onyoLaMishahara({ mzunguko, leo: '2026-12-28' }).ujumbe).toContain('ni LEO');
  });

  it('linakwenda pia kwa msimamizi', () => {
    expect(onyoLaMishahara({ mzunguko, leo: '2026-12-27' }).kwaMsimamizi).toBe(true);
  });

  it('bila mzunguko hakuna onyo', () => {
    expect(onyoLaMishahara({ mzunguko: null, leo: '2026-12-27' })).toBe(null);
  });

  it('ujumbe hauzidi SMS moja', () => {
    expect(onyoLaMishahara({ mzunguko, leo: '2026-12-27' }).ujumbe.length).toBeLessThanOrEqual(160);
  });
});

describe('onyo la salio', () => {
  it('linatoka salio likipungua ahadi', () => {
    const o = onyoLaSalio({ salio: 400000, ahadi: 1250000 });
    expect(o.ujumbe).toContain('Pungufu TZS 850,000');
    expect(o.kwaMsimamizi).toBe(true);
    expect(o.ujumbe.length).toBeLessThanOrEqual(160);
  });

  it('halitoki salio likitosha', () => {
    expect(onyoLaSalio({ salio: 2000000, ahadi: 1250000 })).toBe(null);
    expect(onyoLaSalio({ salio: 1250000, ahadi: 1250000 })).toBe(null);
  });

  it('bila ahadi hakuna onyo', () => {
    expect(onyoLaSalio({ salio: 0, ahadi: 0 })).toBe(null);
  });

  it('salio lisilojulikana halitoi onyo la uongo', () => {
    expect(onyoLaSalio({ salio: null, ahadi: 900000 })).toBe(null);
  });
});

describe('onyo la yaliyoshindwa', () => {
  it('linaorodhesha aina zote mbili', () => {
    const o = onyoLaYaliyoshindwa({ mishahara: 1, matumizi: 1, jumla: 365000 });
    expect(o.ujumbe).toContain('Malipo 2 yameshindwa');
    expect(o.ujumbe).toContain('mishahara 1');
    expect(o.ujumbe).toContain('matumizi 1');
    expect(o.kwaMsimamizi).toBe(false);
  });

  it('linataja aina iliyopo pekee', () => {
    expect(onyoLaYaliyoshindwa({ matumizi: 2, jumla: 100000 }).ujumbe).not.toContain('mishahara');
  });

  it('hakuna lililoshindwa, hakuna onyo', () => {
    expect(onyoLaYaliyoshindwa({})).toBe(null);
  });
});

describe('onyo la maombi', () => {
  it('linatoka kukiwa na maombi', () => {
    const o = onyoLaMaombi({ idadi: 5, jumla: 340000 });
    expect(o.ujumbe).toContain('Maombi 5');
    expect(o.ujumbe).toContain('340,000');
  });

  it('hakuna maombi, hakuna onyo', () => {
    expect(onyoLaMaombi({ idadi: 0, jumla: 0 })).toBe(null);
  });
});

describe('kanuni ya ukimya', () => {
  const kimya = { leo: '2026-12-08', mzunguko: null, salio: 900000, ahadi: 0 };

  it('hakuna la kufanya na si Jumatatu: hakuna SMS kabisa', () => {
    expect(ujumbeWaAsubuhi(kimya)).toEqual([]);
  });

  it('Jumatatu bila tatizo: muhtasari mmoja', () => {
    const u = ujumbeWaAsubuhi({ ...kimya, leo: '2026-12-07',
      wiki: { mapato: 1200000, matumizi: 840000 } });
    expect(u.length).toBe(1);
    expect(u[0].aina).toBe('wiki');
    expect(u[0].ujumbe).toContain('faida TZS 360,000');
    expect(u[0].ujumbe.length).toBeLessThanOrEqual(160);
  });

  it('Jumatatu YENYE tatizo: muhtasari hautumwi, tatizo linatumwa', () => {
    const u = ujumbeWaAsubuhi({ leo: '2026-12-07', mzunguko: null,
      maombi: { idadi: 3, jumla: 90000 }, wiki: { mapato: 1, matumizi: 1 } });
    expect(u.length).toBe(1);
    expect(u[0].aina).toBe('maombi');
  });

  it('matatizo mengi: yote yanatumwa', () => {
    const u = ujumbeWaAsubuhi({
      leo: '2026-12-27', mzunguko, salio: 100000, ahadi: 1250000,
      yaliyoshindwa: { matumizi: 1, jumla: 65000 },
      maombi: { idadi: 2, jumla: 50000 },
    });
    expect(u.map(x => x.aina)).toEqual(['mishahara', 'salio', 'yaliyoshindwa', 'maombi']);
  });

  it('mishahara na salio pekee ndiyo yanayomfikia msimamizi', () => {
    const u = ujumbeWaAsubuhi({
      leo: '2026-12-27', mzunguko, salio: 100000, ahadi: 1250000,
      maombi: { idadi: 2, jumla: 50000 },
    });
    expect(kwaMhasibu(u).length).toBe(3);
    expect(kwaMsimamizi(u).length).toBe(2);
  });

  it('kila ujumbe ni SMS moja', () => {
    const u = ujumbeWaAsubuhi({
      leo: '2026-12-28', mzunguko, salio: 0, ahadi: 9999999,
      yaliyoshindwa: { mishahara: 12, matumizi: 9, jumla: 4500000 },
      maombi: { idadi: 99, jumla: 12345678 },
    });
    u.forEach(x => expect(x.ujumbe.length).toBeLessThanOrEqual(160));
  });

  it('hali tupu kabisa haivunji kitu', () => {
    expect(ujumbeWaAsubuhi({})).toEqual([]);
    expect(kwaMhasibu(null)).toEqual([]);
  });
});
