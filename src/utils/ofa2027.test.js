import { describe, it, expect, vi } from 'vitest';
import { ofaFlow, ujumbeWaOfa, sanifishaSimu, biasharaYake,
  niMfanyakaziWaDukaLangu, VYEO_VYA_DUKALANGU, SIKU_ZA_OFA } from './ofa2027.js';

// ---------- supabase feki ----------
function sbFeki({
  mtumiaji = { id: 'u1' },
  kosaLaTokeni = null,
  maduka = [{ id: 'b1', owner_id: 'u1' }],
  watumiaji = [{ id: 'u1', role: 'office', business_id: null }],
  kosaLaDuka = null,
  rpc = { imetolewa: true, sababu: 'imetolewa', mwisho: '2027-01-20T00:00:00Z',
          siku_zote: 25, simu: '255712000001', jina: 'Duka la Juma' },
  kosaLaRpc = null,
} = {}) {
  const rpcZilizoitwa = [];
  return {
    rpcZilizoitwa,
    auth: {
      getUser: async () => (kosaLaTokeni
        ? { data: null, error: { message: kosaLaTokeni } }
        : { data: { user: mtumiaji }, error: null }),
    },
    from(jedwali) {
      const q = {
        _eq: {},
        select() { return q; },
        eq(k, v) { q._eq[k] = v; return q; },
        limit() {
          if (kosaLaDuka) return Promise.resolve({ data: null, error: { message: kosaLaDuka } });
          return Promise.resolve({
            data: maduka.filter(m => m.owner_id === q._eq.owner_id), error: null });
        },
        maybeSingle() {
          if (kosaLaDuka) return Promise.resolve({ data: null, error: { message: kosaLaDuka } });
          return Promise.resolve({
            data: watumiaji.find(u => u.id === q._eq.id) || null, error: null });
        },
        update(v) { q._update = v; return q; },
        then(res) { return Promise.resolve({ data: null, error: null }).then(res); },
      };
      q._jedwali = jedwali;
      return q;
    },
    async rpc(jina, args) {
      rpcZilizoitwa.push({ jina, args });
      if (kosaLaRpc) return { data: null, error: { message: kosaLaRpc } };
      return { data: [rpc], error: null };
    },
  };
}

const tumaSawa = () => { const z = []; const f = async (s, u) => { z.push({ s, u }); return { ok: true }; }; f.zilizotumwa = z; return f; };
const tumaMbovu = () => async () => { throw new Error('beem imeanguka'); };

describe('sanifishaSimu', () => {
  it('inakubali maumbo yote ya Tanzania', () => {
    expect(sanifishaSimu('0712345678')).toBe('255712345678');
    expect(sanifishaSimu('255712345678')).toBe('255712345678');
    expect(sanifishaSimu('+255 712 345 678')).toBe('255712345678');
    expect(sanifishaSimu('712345678')).toBe('255712345678');
    expect(sanifishaSimu('0652000111')).toBe('255652000111');
  });
  it('inakataa zisizo sahihi', () => {
    expect(sanifishaSimu('')).toBe('');
    expect(sanifishaSimu(null)).toBe('');
    expect(sanifishaSimu('071234567')).toBe('');     // fupi
    expect(sanifishaSimu('07123456789')).toBe('');   // ndefu
    expect(sanifishaSimu('0812345678')).toBe('');    // 8 si ya TZ
  });
});

describe('ujumbeWaOfa', () => {
  it('hauzidi herufi 160 (SMS moja)', () => {
    expect(ujumbeWaOfa({ jina: 'Duka la Juma', sikuZote: 25 }).length).toBeLessThanOrEqual(160);
    expect(ujumbeWaOfa({ jina: 'D'.repeat(80), sikuZote: 999 }).length).toBeLessThanOrEqual(160);
  });
  it('unataja siku 5 na jumla', () => {
    const u = ujumbeWaOfa({ jina: 'X', sikuZote: 25 });
    expect(u).toContain('siku 5');
    expect(u).toContain('siku 25');
    expect(u).toContain('2027');
  });
  it('bila jumla, hausemi uwongo', () => {
    const u = ujumbeWaOfa({ jina: 'X', sikuZote: 0 });
    expect(u).toContain('siku 5');
    expect(u).not.toContain('Sasa una siku 0');
  });
  it('ni GSM-7 tu — hakuna herufi zinazogawanya SMS', () => {
    // Herufi zisizo za msingi hugeuza SMS kuwa herufi 70 badala ya 160.
    expect(/^[\x20-\x7E\n]*$/.test(ujumbeWaOfa({ jina: 'X', sikuZote: 25 }))).toBe(true);
  });
});

describe('biasharaYake', () => {
  it('inampata mwenye duka kwa owner_id', async () => {
    expect(await biasharaYake(sbFeki(), 'u1')).toEqual({ bid: 'b1' });
  });
  it('inampata mfanyakazi wa duka kwa users.business_id', async () => {
    const sb = sbFeki({ maduka: [], watumiaji: [{ id: 'u9', role: 'employee', business_id: 'b7' }] });
    expect(await biasharaYake(sb, 'u9')).toEqual({ bid: 'b7' });
  });
  it('asiye na duka anarudi null, si kosa', async () => {
    const sb = sbFeki({ maduka: [], watumiaji: [] });
    expect(await biasharaYake(sb, 'u5')).toEqual({ bid: null });
  });
  it('kosa la database linarudishwa, halifichwi', async () => {
    const r = await biasharaYake(sbFeki({ kosaLaDuka: 'imeanguka' }), 'u1');
    expect(r.kosa).toBe('imeanguka');
  });
});

describe('ofaFlow — ulinzi', () => {
  it('bila database: 500', async () => {
    const r = await ofaFlow({ sb: null, tokeni: 't' });
    expect(r.status).toBe(500);
  });
  it('bila tokeni: 401, na SQL HAIITWI kabisa', async () => {
    const sb = sbFeki();
    const r = await ofaFlow({ sb, tokeni: '' });
    expect(r.status).toBe(401);
    expect(sb.rpcZilizoitwa).toHaveLength(0);
  });
  it('tokeni mbovu: 401, na SQL HAIITWI', async () => {
    const sb = sbFeki({ kosaLaTokeni: 'bad jwt' });
    const r = await ofaFlow({ sb, tokeni: 'feki' });
    expect(r.status).toBe(401);
    expect(sb.rpcZilizoitwa).toHaveLength(0);
  });
  it('duka linatoka kwenye tokeni, SI kwenye ombi', async () => {
    const sb = sbFeki({ mtumiaji: { id: 'u1' }, maduka: [{ id: 'b1', owner_id: 'u1' }] });
    await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(sb.rpcZilizoitwa[0].args).toEqual({ p_business: 'b1' });
  });
});

describe('ofaFlow — kutoa ofa', () => {
  it('inafanikiwa na kurudisha siku', async () => {
    const tuma = tumaSawa();
    const r = await ofaFlow({ sb: sbFeki(), tokeni: 't', tuma });
    expect(r.status).toBe(200);
    expect(r.payload.ok).toBe(true);
    expect(r.payload.siku).toBe(SIKU_ZA_OFA);
    expect(r.payload.sikuZote).toBe(25);
    expect(r.payload.sms).toBe('imetumwa');
  });

  it('SMS inakwenda kwenye namba sahihi na ujumbe sahihi', async () => {
    const tuma = tumaSawa();
    await ofaFlow({ sb: sbFeki(), tokeni: 't', tuma });
    expect(tuma.zilizotumwa).toHaveLength(1);
    expect(tuma.zilizotumwa[0].s).toBe('255712000001');
    expect(tuma.zilizotumwa[0].u).toContain('siku 5');
  });

  it('aliyeshachukua anakataliwa kwa upole', async () => {
    const sb = sbFeki({ rpc: { imetolewa: false, sababu: 'ameshachukua', siku_zote: 12 } });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.payload.ok).toBe(false);
    expect(r.payload.sababu).toBe('ameshachukua');
    expect(r.payload.error).toContain('Umeshapata');
  });

  it('aliyeshachukua HAPOKEI SMS ya pili', async () => {
    const tuma = tumaSawa();
    const sb = sbFeki({ rpc: { imetolewa: false, sababu: 'ameshachukua', siku_zote: 12 } });
    await ofaFlow({ sb, tokeni: 't', tuma });
    expect(tuma.zilizotumwa).toHaveLength(0);
  });

  it('asiye na duka: haikatizi, inaeleza', async () => {
    const sb = sbFeki({ maduka: [], watumiaji: [] });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.status).toBe(200);
    expect(r.payload.ok).toBe(false);
    expect(r.payload.sababu).toBe('hakuna-duka');
    expect(sb.rpcZilizoitwa).toHaveLength(0);
  });
});

describe('ofaFlow — SMS ikishindikana', () => {
  it('ofa INABAKI; haikatwi kwa sababu ya SMS', async () => {
    const r = await ofaFlow({ sb: sbFeki(), tokeni: 't', tuma: tumaMbovu() });
    expect(r.payload.ok).toBe(true);
    expect(r.payload.sikuZote).toBe(25);
    expect(r.payload.sms).toBe('imeshindikana');
  });

  it('mteja asiye na simu bado anapata siku zake', async () => {
    const sb = sbFeki({ rpc: { imetolewa: true, sababu: 'imetolewa',
      siku_zote: 5, simu: null, jina: 'Duka Bila Simu' } });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.payload.ok).toBe(true);
    expect(r.payload.sms).toBe('hana-simu');
  });

  it('simu mbovu haizuii ofa', async () => {
    const sb = sbFeki({ rpc: { imetolewa: true, sababu: 'imetolewa',
      siku_zote: 5, simu: '0812345678', jina: 'X' } });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.payload.ok).toBe(true);
    expect(r.payload.sms).toBe('hana-simu');
  });
});

describe('ofaFlow — makosa ya mfumo', () => {
  it('kosa la SQL: 500, na sababu halisi haiendi kwa mteja', async () => {
    const sb = sbFeki({ kosaLaRpc: 'column x does not exist' });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.status).toBe(500);
    expect(r.payload.error).not.toContain('column');
    expect(r.siri).toContain('column');     // inakwenda kwenye log ya seva pekee
  });

  it('kosa la database: 500 pamoja na siri', async () => {
    const sb = sbFeki({ kosaLaDuka: 'connection reset' });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.status).toBe(500);
    expect(r.siri).toContain('connection');
  });
});


// ============================================================
// ZAWADI NI YA WATEJA, SI YA WAFANYAKAZI WA DUKALANGU
// ============================================================
describe('niMfanyakaziWaDukaLangu', () => {
  it('vyeo vya DukaLangu vinatambulika', () => {
    for (const v of VYEO_VYA_DUKALANGU) expect(niMfanyakaziWaDukaLangu(v)).toBe(true);
  });
  it('wateja hawatambuliwi kama wafanyakazi', () => {
    expect(niMfanyakaziWaDukaLangu('office')).toBe(false);
    expect(niMfanyakaziWaDukaLangu('employee')).toBe(false);
  });
  it('herufi kubwa hazipitishi mtu', () => {
    expect(niMfanyakaziWaDukaLangu('ADMIN')).toBe(true);
    expect(niMfanyakaziWaDukaLangu('Agent')).toBe(true);
  });
  it('cheo tupu si cha DukaLangu', () => {
    expect(niMfanyakaziWaDukaLangu(null)).toBe(false);
    expect(niMfanyakaziWaDukaLangu('')).toBe(false);
  });
});

describe('ofaFlow — wafanyakazi wa DukaLangu wanazuiwa', () => {
  for (const cheo of VYEO_VYA_DUKALANGU) {
    it(`${cheo} hapati zawadi, na SQL haiitwi`, async () => {
      const sb = sbFeki({ mtumiaji: { id: 'uX' },
        watumiaji: [{ id: 'uX', role: cheo, business_id: 'b1' }],
        maduka: [{ id: 'b1', owner_id: 'uX' }] });
      const tuma = tumaSawa();
      const r = await ofaFlow({ sb, tokeni: 't', tuma });
      expect(r.payload.ok).toBe(false);
      expect(r.payload.sababu).toBe('mfanyakazi');
      expect(sb.rpcZilizoitwa).toHaveLength(0);
      expect(tuma.zilizotumwa).toHaveLength(0);
    });
  }

  it('mfanyakazi wa DukaLangu mwenye duka lake binafsi bado anazuiwa', async () => {
    // Mlango wa nyuma: ana duka kwa owner_id, lakini cheo chake ni agent.
    const sb = sbFeki({ mtumiaji: { id: 'uA' },
      watumiaji: [{ id: 'uA', role: 'agent', business_id: null }],
      maduka: [{ id: 'bA', owner_id: 'uA' }] });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.payload.sababu).toBe('mfanyakazi');
    expect(sb.rpcZilizoitwa).toHaveLength(0);
  });

  it('mwenye duka (office) ANAPATA', async () => {
    const sb = sbFeki({ mtumiaji: { id: 'u1' },
      watumiaji: [{ id: 'u1', role: 'office', business_id: null }] });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.payload.ok).toBe(true);
  });

  it('mfanyakazi wa duka ANAPATA — zawadi inakwenda kwenye duka lake', async () => {
    const sb = sbFeki({ mtumiaji: { id: 'u9' }, maduka: [],
      watumiaji: [{ id: 'u9', role: 'employee', business_id: 'b7' }] });
    const r = await ofaFlow({ sb, tokeni: 't', tuma: tumaSawa() });
    expect(r.payload.ok).toBe(true);
    expect(sb.rpcZilizoitwa[0].args).toEqual({ p_business: 'b7' });
  });
});
