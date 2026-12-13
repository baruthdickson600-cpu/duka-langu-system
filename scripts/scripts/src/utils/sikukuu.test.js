import { describe, it, expect } from 'vitest';
import {
  RATIBA, kampeniYaLeo, DIRISHA_LA_ONYO, mudaUnaishaMsimu, wanaostahili,
  ujumbeJiandae, ujumbeOnyo, ujumbeSalamu, ujumbeMwaka, ujumbeWa,
} from './sikukuu.js';

const biz = (x = {}) => ({
  id: x.id || 'b1', name: x.name || 'Duka', phone: x.phone ?? '0628986770',
  token_active: x.token_active ?? true, is_suspended: x.is_suspended ?? false,
  sms_matangazo: x.sms_matangazo, token_expiry: x.token_expiry, trial_end: x.trial_end,
});

describe('ratiba', () => {
  it('kila kampeni ina siku yake', () => {
    expect(kampeniYaLeo('2026-12-10')).toBe('jiandae');
    expect(kampeniYaLeo('2026-12-15')).toBe('onyo');
    expect(kampeniYaLeo('2026-12-24')).toBe('salamu');
    expect(kampeniYaLeo('2026-12-31')).toBe('mwaka');
  });

  it('siku nyingine za Desemba hakuna kinachotumwa', () => {
    expect(kampeniYaLeo('2026-12-01')).toBe(null);
    expect(kampeniYaLeo('2026-12-23')).toBe(null);
  });

  it('nje ya Desemba hakuna kabisa', () => {
    expect(kampeniYaLeo('2027-01-10')).toBe(null);
    expect(kampeniYaLeo('2026-11-24')).toBe(null);
    expect(kampeniYaLeo('bla')).toBe(null);
  });

  it('ni kampeni nne tu kwa msimu mzima', () => {
    expect(Object.keys(RATIBA).length).toBe(4);
  });
});

describe('nani anastahili', () => {
  it('aliyezima matangazo haachwi kwenye salamu wala jiandae', () => {
    const w = [biz({ id: 'a' }), biz({ id: 'b', sms_matangazo: false })];
    expect(wanaostahili('salamu', w, '2026-12-24').map(x => x.id)).toEqual(['a']);
    expect(wanaostahili('jiandae', w, '2026-12-10').map(x => x.id)).toEqual(['a']);
  });

  it('asiye na simu haachwi kwenye orodha', () => {
    expect(wanaostahili('salamu', [biz({ phone: '' })], '2026-12-24')).toEqual([]);
  });

  it('aliyesimamishwa hapokei chochote', () => {
    expect(wanaostahili('salamu', [biz({ is_suspended: true })], '2026-12-24')).toEqual([]);
  });

  it('asiye hai hapati matangazo', () => {
    expect(wanaostahili('jiandae', [biz({ token_active: false })], '2026-12-10')).toEqual([]);
  });

  it('onyo la muda linakwenda hata kwa aliyezima matangazo', () => {
    // Si tangazo — ni huduma aliyolipia. Mfumo wake utakufa.
    const w = [biz({ id: 'a', sms_matangazo: false, token_expiry: '2026-12-27' })];
    expect(wanaostahili('onyo', w, '2026-12-15').map(x => x.id)).toEqual(['a']);
  });

  it('onyo linaenda kwa wanaoisha ndani ya dirisha pekee', () => {
    const w = [
      biz({ id: 'ndani', token_expiry: '2026-12-27' }),
      biz({ id: 'mapema', token_expiry: '2026-12-05' }),
      biz({ id: 'mbali', token_expiry: '2027-03-01' }),
      biz({ id: 'januari', token_expiry: '2027-01-05' }),
    ];
    expect(wanaostahili('onyo', w, '2026-12-15').map(x => x.id)).toEqual(['ndani', 'januari']);
  });

  it('dirisha linavuka mwaka', () => {
    expect(DIRISHA_LA_ONYO.hadi).toBe('-01-08');
    expect(mudaUnaishaMsimu(biz({ token_expiry: '2027-01-08' }), '2026-12-15')).toBe(true);
    expect(mudaUnaishaMsimu(biz({ token_expiry: '2027-01-09' }), '2026-12-15')).toBe(false);
  });

  it('trial_end inatumika kama hakuna token_expiry', () => {
    expect(mudaUnaishaMsimu(biz({ trial_end: '2026-12-20' }), '2026-12-15')).toBe(true);
  });

  it('asiye na tarehe yoyote hapewi onyo', () => {
    expect(mudaUnaishaMsimu(biz({}), '2026-12-15')).toBe(false);
  });
});

describe('ujumbe', () => {
  it('wote ni SMS moja', () => {
    const zote = [
      ujumbeJiandae(),
      ujumbeOnyo(biz({ token_expiry: '2026-12-27' })),
      ujumbeSalamu(),
      ujumbeMwaka({ mwaka: 2026, jumla: 12400000, risiti: 3210 }),
      ujumbeMwaka({ mwaka: 2026, jumla: 999999999, risiti: 123456 }),
      ujumbeMwaka({ mwaka: 2026, jumla: 0, risiti: 0 }),
    ];
    zote.forEach(u => expect(u.length).toBeLessThanOrEqual(160));
  });

  it('matangazo yanataja njia ya kujitoa', () => {
    expect(ujumbeJiandae()).toContain('Zima matangazo');
  });

  it('onyo la huduma HALITAJI kujitoa', () => {
    // Si tangazo; kumwambia ajitoe hapa kungemchanganya.
    expect(ujumbeOnyo(biz({ token_expiry: '2026-12-27' }))).not.toContain('Zima matangazo');
  });

  it('onyo linataja tarehe halisi', () => {
    expect(ujumbeOnyo(biz({ token_expiry: '2026-12-27' }))).toContain('tar 27 Des');
  });

  it('muhtasari wa mwaka una takwimu zake', () => {
    const u = ujumbeMwaka({ mwaka: 2026, jumla: 12400000, risiti: 3210 });
    expect(u).toContain('12,400,000');
    expect(u).toContain('3,210');
  });

  it('asiyeuza chochote hapewi namba za aibu', () => {
    const u = ujumbeMwaka({ mwaka: 2026, jumla: 0, risiti: 0 });
    expect(u).not.toContain('TZS 0');
    expect(u).toContain('2027');
  });

  it('salamu hazina kuuza', () => {
    const s = ujumbeSalamu();
    expect(s).not.toMatch(/lipa|bei|punguzo|ofa/i);
  });

  it('ujumbeWa inachagua sahihi', () => {
    expect(ujumbeWa('salamu')).toBe(ujumbeSalamu());
    expect(ujumbeWa('kitu-kingine')).toBe(null);
  });
});
