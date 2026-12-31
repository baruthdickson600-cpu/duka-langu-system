import { describe, it, expect, beforeEach, vi } from 'vitest';

// ============================================================
// Majaribio ya sauti.js
//
// Hatuwezi kusikiliza sauti hapa. Tunachoweza kukagua ni
// MAAMUZI: je inazimika? je inakumbuka? je inajaribu kuamsha
// AudioContext bila mguso? je inaanguka kivinjari kikikataa?
// ============================================================

function wekaMazingira({ kimya = null, hakunaAC = false, kataaCtx = false } = {}) {
  const hifadhi = new Map();
  if (kimya !== null) hifadhi.set('dl_sauti_kimya', kimya);

  const ilivyoundwa = [];
  class CtxFeki {
    constructor() {
      this.state = 'suspended';
      this.currentTime = 0;
      this.sampleRate = 48000;
      this.destination = {};
      this.resumeMara = 0;
      this.suspendMara = 0;
      ilivyoundwa.push(this);
      if (kataaCtx) throw new Error('imekataliwa');
    }
    resume() { this.resumeMara++; this.state = 'running'; }
    suspend() { this.suspendMara++; this.state = 'suspended'; }
    createOscillator() {
      return {
        type: '', frequency: { setValueAtTime(){}, exponentialRampToValueAtTime(){} },
        connect(){}, start(){}, stop(){},
      };
    }
    createGain() {
      return { gain: { setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} };
    }
    createBiquadFilter() {
      return { type: '', frequency: { setValueAtTime(){} }, connect(){} };
    }
    createBuffer(ch, n) { return { getChannelData: () => new Float32Array(n) }; }
    createBufferSource() { return { buffer: null, connect(){}, start(){} }; }
  }

  global.window = {
    ...(hakunaAC ? {} : { AudioContext: CtxFeki }),
    addEventListener() {},
  };
  global.localStorage = {
    getItem: k => (hifadhi.has(k) ? hifadhi.get(k) : null),
    setItem: (k, v) => hifadhi.set(k, v),
  };
  return { hifadhi, ilivyoundwa };
}

async function pakuaUpya() {
  vi.resetModules();
  return await import('./sauti.js');
}

describe('sauti — kumbukumbu ya kimya', () => {
  beforeEach(() => { vi.resetModules(); });

  it('chaguomsingi ni si kimya', async () => {
    wekaMazingira();
    const s = await pakuaUpya();
    expect(s.niKimya()).toBe(false);
  });

  it('inasoma kimya kutoka localStorage', async () => {
    wekaMazingira({ kimya: '1' });
    const s = await pakuaUpya();
    expect(s.niKimya()).toBe(true);
  });

  it('wekaKimya inahifadhi chaguo', async () => {
    const { hifadhi } = wekaMazingira();
    const s = await pakuaUpya();
    s.wekaKimya(true);
    expect(hifadhi.get('dl_sauti_kimya')).toBe('1');
    s.wekaKimya(false);
    expect(hifadhi.get('dl_sauti_kimya')).toBe('0');
  });

  it('badilishaKimya inageuza', async () => {
    wekaMazingira();
    const s = await pakuaUpya();
    expect(s.badilishaKimya()).toBe(true);
    expect(s.badilishaKimya()).toBe(false);
  });

  it('localStorage ikizuiwa, haianguki na inaendelea bila kimya', async () => {
    wekaMazingira();
    global.localStorage = {
      getItem() { throw new Error('imezuiwa'); },
      setItem() { throw new Error('imezuiwa'); },
    };
    const s = await pakuaUpya();
    expect(s.niKimya()).toBe(false);
    expect(() => s.wekaKimya(true)).not.toThrow();
  });
});

describe('sauti — milio', () => {
  beforeEach(() => { vi.resetModules(); });

  it('ikiwa kimya, HAIUNDI AudioContext kabisa', async () => {
    const { ilivyoundwa } = wekaMazingira({ kimya: '1' });
    const s = await pakuaUpya();
    s.mlioWaFataki(); s.mlioWaDhahabu();
    expect(ilivyoundwa.length).toBe(0);
  });

  it('inaunda AudioContext MOJA tu hata milio mingi', async () => {
    const { ilivyoundwa } = wekaMazingira();
    const s = await pakuaUpya();
    s.mlioWaFataki(); s.mlioWaDhahabu();
    expect(ilivyoundwa.length).toBe(1);
  });

  it('inaamsha context iliyosimamishwa (kivinjari huanza suspended)', async () => {
    const { ilivyoundwa } = wekaMazingira();
    const s = await pakuaUpya();
    s.mlioWaDhahabu();
    expect(ilivyoundwa[0].resumeMara).toBeGreaterThanOrEqual(1);
  });

  it('kuzima kunasimamisha context iliyopo', async () => {
    const { ilivyoundwa } = wekaMazingira();
    const s = await pakuaUpya();
    s.mlioWaDhahabu();
    s.wekaKimya(true);
    expect(ilivyoundwa[0].suspendMara).toBe(1);
  });

  it('kivinjari kisicho na AudioContext hakiangushi mfumo', async () => {
    wekaMazingira({ hakunaAC: true });
    const s = await pakuaUpya();
    expect(() => { s.mlioWaFataki(); s.mlioWaDhahabu(); }).not.toThrow();
  });

  it('AudioContext ikikataa kuundwa, hakuna kosa linalotoka nje', async () => {
    wekaMazingira({ kataaCtx: true });
    const s = await pakuaUpya();
    expect(() => s.mlioWaFataki()).not.toThrow();
  });

  it('bila window (seva / ujenzi), hakuna kosa', async () => {
    wekaMazingira();
    const s = await pakuaUpya();
    const w = global.window; delete global.window;
    expect(() => s.mlioWaDhahabu()).not.toThrow();
    global.window = w;
  });
});
