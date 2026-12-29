// ============================================================
// pwaSakinisha.js — kushika ombi la kivinjari la kusakinisha app
//
// KWA NINI FAILI HILI LIPO:
//   Kivinjari hutoa tukio `beforeinstallprompt` MARA MOJA tu.
//   Kikishatolewa na kukamatwa na sehemu moja, sehemu nyingine
//   haitalipata kamwe.
//
//   Tulikuwa na banner inayolikamata. Tukiongeza ukurasa wa
//   "Pakua App" nao ukajaribu kulikamata, mmoja wao angekosa —
//   na kitufe kingekuwa hakifanyi kazi bila sababu yoyote
//   kuonekana.
//
//   Kwa hiyo faili hili linalikamata MARA MOJA, mapema kabisa,
//   na kila anayelihitaji analichukua hapa.
// ============================================================

let ombi = null;                 // tukio lililoshikwa
let imesakinishwa = false;
const wasikilizaji = new Set();

const tangaza = () => { wasikilizaji.forEach(f => { try { f(); } catch {} }); };

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    ombi = e;
    tangaza();
  });
  window.addEventListener('appinstalled', () => {
    ombi = null;
    imesakinishwa = true;
    tangaza();
  });
}

// Je, tayari inatumika kama app, si kama ukurasa wa kivinjari?
export function inatumikaKamaApp() {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia('(display-mode: standalone)').matches
        || window.matchMedia('(display-mode: window-controls-overlay)').matches
        || window.navigator.standalone === true
        || imesakinishwa;
  } catch { return imesakinishwa; }
}

export function niIOS() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const iPadMpya = /Macintosh/.test(ua) && typeof document !== 'undefined'
                   && 'ontouchend' in document;   // iPad ya kisasa hujifanya Mac
  return (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) || iPadMpya;
}

export function ombiLipo() { return !!ombi; }

export function sikiliza(f) {
  wasikilizaji.add(f);
  return () => wasikilizaji.delete(f);
}

// Inarudisha: 'imekubaliwa' | 'imekataliwa' | 'haipo'
export async function sakinisha() {
  if (!ombi) return 'haipo';
  try {
    ombi.prompt();
    const { outcome } = await ombi.userChoice;
    // Tukio ni la MARA MOJA. Likishatumika, haliwezi kurudiwa.
    ombi = null;
    tangaza();
    return outcome === 'accepted' ? 'imekubaliwa' : 'imekataliwa';
  } catch {
    ombi = null;
    tangaza();
    return 'haipo';
  }
}
