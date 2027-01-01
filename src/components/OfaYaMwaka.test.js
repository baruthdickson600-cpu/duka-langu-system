import { describe, it, expect, beforeEach, vi } from 'vitest';

// ============================================================
// Majaribio ya maamuzi ya ofa
//
// Tatizo lililotokea kwa Baruth: kisanduku "Tunaandaa zawadi
// yako…" kilikwama kwenye skrini, na mteja aliyeshapata ofa
// aliulizwa tena kila mara. Haya yanalinda visirudie.
// ============================================================

function hifadhiFeki(mwanzo = {}) {
  const m = new Map(Object.entries(mwanzo));
  global.localStorage = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  };
  return m;
}

async function pakua() {
  vi.resetModules();
  return await import('./OfaYaMwaka.jsx');
}

describe('wekaAlamaYaOfa', () => {
  beforeEach(() => vi.resetModules());

  it('inaweka alama kwa mtu wa kwanza', async () => {
    const h = hifadhiFeki();
    const M = await pakua();
    expect(M.wekaAlamaYaOfa()).toBe(true);
    expect(h.get('dl_ofa_2027_omba')).toBe('1');
  });

  it('HAIWEKI kwa aliyeshashughulikiwa — hapati kisanduku tena', async () => {
    const h = hifadhiFeki({ dl_ofa_2027_imeshafanyika: '1' });
    const M = await pakua();
    expect(M.wekaAlamaYaOfa()).toBe(false);
    expect(h.has('dl_ofa_2027_omba')).toBe(false);
  });

  it('localStorage ikizuiwa, hairudishi kweli wala kuanguka', async () => {
    global.localStorage = {
      getItem() { throw new Error('imezuiwa'); },
      setItem() { throw new Error('imezuiwa'); },
      removeItem() { throw new Error('imezuiwa'); },
    };
    const M = await pakua();
    expect(() => M.wekaAlamaYaOfa()).not.toThrow();
    expect(M.wekaAlamaYaOfa()).toBe(false);
  });
});

describe('imeshafanyika / wekaImeshafanyika', () => {
  beforeEach(() => vi.resetModules());

  it('chaguomsingi ni hapana', async () => {
    hifadhiFeki();
    const M = await pakua();
    expect(M.imeshafanyika()).toBe(false);
  });

  it('kuiweka kunafuta pia ombi lililobaki', async () => {
    const h = hifadhiFeki({ dl_ofa_2027_omba: '1' });
    const M = await pakua();
    M.wekaImeshafanyika();
    expect(M.imeshafanyika()).toBe(true);
    expect(h.has('dl_ofa_2027_omba')).toBe(false);
  });

  it('baada ya kuiweka, kitufe hakiwezi kuiweka tena', async () => {
    hifadhiFeki();
    const M = await pakua();
    M.wekaImeshafanyika();
    expect(M.wekaAlamaYaOfa()).toBe(false);
  });
});

describe('niJibuLaMwisho', () => {
  beforeEach(() => vi.resetModules());

  it('ameshachukua ni la mwisho — asiulizwe tena', async () => {
    const M = await pakua();
    expect(M.niJibuLaMwisho('ameshachukua')).toBe(true);
  });

  it('mfanyakazi wa DukaLangu ni la mwisho', async () => {
    const M = await pakua();
    expect(M.niJibuLaMwisho('mfanyakazi')).toBe(true);
  });

  it('asiye na duka ni la mwisho', async () => {
    const M = await pakua();
    expect(M.niJibuLaMwisho('hakuna-duka')).toBe(true);
  });

  it('makosa ya muda SI ya mwisho — aweze kujaribu tena', async () => {
    const M = await pakua();
    for (const x of ['database', 'rpc', 'ufunguo', 'tokeni', '', null, undefined]) {
      expect(M.niJibuLaMwisho(x)).toBe(false);
    }
  });
});

describe('mlinzi wa muda', () => {
  it('hausubiri zaidi ya sekunde 15', async () => {
    const M = await pakua();
    expect(M.MUDA_WA_KUSUBIRI).toBeLessThanOrEqual(15000);
    expect(M.MUDA_WA_KUSUBIRI).toBeGreaterThan(3000);
  });
});
