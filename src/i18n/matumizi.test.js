import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// ============================================================
// Kinga: t() ISIITWE nje ya component
//
// t() inatoka kwenye hook. Ikiitwa juu ya faili (kwenye orodha
// ya kudumu kama HUDUMA au BUSINESS_TYPES), `t` haipo — ukurasa
// unaanguka wakati wa kutumia, si wakati wa kujenga. Ujenzi
// haukamati kosa hili, ndiyo maana jaribio hili lipo.
// ============================================================

function failiZote(dir, matokeo = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      if (f === 'src' || f === 'scripts' || f === 'node_modules') continue;
      failiZote(p, matokeo);
    } else if (/\.jsx$/.test(f) && !/\.test\./.test(f)) {
      // LughaContext ndiyo inayotengeneza t() — si mtumiaji wake.
      if (!/LughaContext\.jsx$/.test(p)) matokeo.push(p);
    }
  }
  return matokeo;
}

describe('hakuna t() ndani ya t()', () => {
  // Codemod ingeweza kuweka t() ndani ya maandishi yaliyokwisha
  // kufungwa — matokeo yake mtumiaji anaona "t('...')" kwenye skrini.
  const faili = failiZote('src');
  it('hakuna maandishi yenye t( ndani yake', () => {
    const mbaya = [];
    for (const p of faili) {
      const m = fs.readFileSync(p, 'utf8').match(/t\('[^']*t\('/g);
      if (m) mbaya.push(`${p}: ${m[0]}`);
    }
    expect(mbaya).toEqual([]);
  });
});

describe('hakuna kigezo kinachozuia t()', () => {
  // `['a','b'].map(t => ...)` inazuia t ya tafsiri ndani ya block
  // hiyo — t('X') inakuwa jaribio la kuita maandishi kama function.
  // Ujenzi haukamati; ukurasa unaanguka wakati wa kutumia.
  const faili = failiZote('src');
  it('hakuna map/forEach/filter inayotumia t kama kigezo', () => {
    // Tunaangalia MWILI wa callback pekee: `t` kama jina la
    // muamala (transaction) ni salama mradi hakuna t('...')
    // ndani yake. Tunafuata mabano hadi callback inapofungwa.
    const mbaya = [];
    for (const p of faili) {
      const maandishi = fs.readFileSync(p, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
      if (!/\bt\('/.test(maandishi)) continue;

      const re = /\.(?:map|forEach|filter|find|some|every|reduce|sort)\(\s*(?:\(\s*t\s*[,)][^)]*\)|t)\s*=>/g;
      let m;
      while ((m = re.exec(maandishi)) !== null) {
        // Fuata mabano kutoka kwenye `(` ya kuita
        const anza = maandishi.indexOf('(', m.index);
        let kina = 0, i = anza;
        for (; i < maandishi.length; i++) {
          const ch = maandishi[i];
          if (ch === '(') kina++;
          else if (ch === ')') { kina--; if (kina === 0) break; }
        }
        const mwili = maandishi.slice(anza, i);
        if (/\bt\('/.test(mwili)) mbaya.push(`${p}: ${m[0]}`);
      }
    }
    expect(mbaya).toEqual([]);
  });
});

describe('t() haitumiki nje ya component', () => {
  const faili = failiZote('src');

  it('kuna faili za kukagua', () => {
    expect(faili.length).toBeGreaterThan(5);
  });

  for (const p of faili) {
    // Maelezo (comments) hayahesabiwi — t() ndani ya maelezo
    // ni mfano wa matumizi, si msimbo unaoendeshwa.
    const maandishi = fs.readFileSync(p, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^[ \t]*\/\/.*$/gm, '');
    if (!maandishi.includes("t('")) continue;

    it(`${p}: kila t() iko ndani ya component yenye useLugha`, () => {
      // Gawa faili kwa component (function/const inayoanza na herufi kubwa)
      const sehemu = maandishi.split(/\n(?=(?:export\s+)?(?:default\s+)?(?:function|const)\s+[A-Z])/);
      const mbaya = [];
      for (const blk of sehemu) {
        const jina = blk.match(/(?:export\s+)?(?:default\s+)?(?:function|const)\s+(\w+)/);
        if (!/\bt\('/.test(blk)) continue;
        // Sehemu ya kwanza (kabla ya component yoyote) haipaswi kuwa na t()
        if (!jina || !/^[A-Z]/.test(jina[1]) || !/use(Lugha|App)/.test(blk)) {
          // Inaruhusiwa ikiwa inapokea t kama parameter —
          // ikiwa imeharibiwa ({t}) au ya kawaida (iso, t).
          if (/\(\s*\{[^}]*\bt\b[^}]*\}\s*\)/.test(blk)) continue;
          if (/\([^)]*\bt\b[^)]*\)\s*=>/.test(blk)) continue;
          mbaya.push(jina ? jina[1] : '(juu ya faili)');
        }
      }
      expect(mbaya).toEqual([]);
    });
  }
});
