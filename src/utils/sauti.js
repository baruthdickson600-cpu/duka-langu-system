// ============================================================
// sauti.js — milio midogo ya mfumo
//
// KWA NINI HAKUNA FAILI ZA MP3:
//   Milio yote hapa inatengenezwa na simu yenyewe kwa WebAudio.
//   Hakuna kitu cha kupakua — hakuna MB za ziada, na inalia
//   hata bila mtandao.
//
// KWA NINI HAKUNA SAUTI YA KUJIANZISHA:
//   Chrome, Safari na Firefox zote zinazuia sauti kabla mtumiaji
//   hajagusa kitu. AudioContext inaundwa ikiwa 'suspended' na
//   HAIAMKI hadi kuwe na mguso. Kwa hiyo kila mlio hapa
//   unaanzishwa na kitendo cha mtumiaji — si kwa hiari, ni
//   sheria ya kivinjari.
//
// KUZIMA:
//   `niKimya()` / `wekaKimya()`. Chaguo linahifadhiwa kwenye
//   localStorage, kwa hiyo mfumo unakumbuka.
// ============================================================

const UFUNGUO = 'dl_sauti_kimya';

let ctx = null;
let kimya = null;   // null = hatujasoma bado

// ---------- kumbukumbu ----------
export function niKimya() {
  if (kimya !== null) return kimya;
  try {
    kimya = localStorage.getItem(UFUNGUO) === '1';
  } catch {
    kimya = false;          // localStorage imezuiwa (incognito) — endelea
  }
  return kimya;
}

export function wekaKimya(thamani) {
  kimya = !!thamani;
  try { localStorage.setItem(UFUNGUO, kimya ? '1' : '0'); } catch {}
  if (kimya && ctx) { try { ctx.suspend(); } catch {} }
  return kimya;
}

export function badilishaKimya() { return wekaKimya(!niKimya()); }

// ---------- injini ----------
function injini() {
  if (niKimya()) return null;
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;                       // kivinjari cha zamani — kimya kimyaa
  if (!ctx) {
    try { ctx = new AC(); } catch { return null; }
  }
  // Kivinjari kinaweza kuwa kimeisimamisha. Kuiamsha kunafanya kazi
  // tu ndani ya mguso wa mtumiaji — ndio maana kila mlio unaitwa hapo.
  if (ctx.state === 'suspended') { try { ctx.resume(); } catch {} }
  return ctx;
}

// Noti moja. frq = herufi za sauti, t0 = lini kuanzia (sekunde),
// muda = urefu, sauti = ukubwa (0–1), aina = umbo la wimbi.
function noti(ac, { frq, frq2, t0 = 0, muda = 0.18, sauti = 0.14, aina = 'sine' }) {
  const anza = ac.currentTime + t0;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = aina;
  o.frequency.setValueAtTime(frq, anza);
  if (frq2) o.frequency.exponentialRampToValueAtTime(frq2, anza + muda);

  // Kupanda kwa haraka, kushuka taratibu — ndiyo inayofanya isikike
  // kama kitu halisi badala ya mlio mkavu.
  g.gain.setValueAtTime(0.0001, anza);
  g.gain.exponentialRampToValueAtTime(sauti, anza + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, anza + muda);

  o.connect(g); g.connect(ac.destination);
  o.start(anza);
  o.stop(anza + muda + 0.02);
}

// Kelele fupi — inatumika kwa mpasuko wa fataki.
function kelele(ac, { t0 = 0, muda = 0.5, sauti = 0.1 }) {
  const n = Math.floor(ac.sampleRate * muda);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) {
    // kushuka kwa kasi ili isikike kama "pshhh" si kama redio
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
  }
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass';
  f.frequency.setValueAtTime(1400, ac.currentTime + t0);
  const g = ac.createGain(); g.gain.setValueAtTime(sauti, ac.currentTime + t0);
  src.connect(f); f.connect(g); g.connect(ac.destination);
  src.start(ac.currentTime + t0);
}

// ============================================================
// MILIO MITATU
// ============================================================

// 1) Fataki — mpasuko wa chini kisha vimulimuli vidogo juu.
export function mlioWaFataki() {
  const ac = injini(); if (!ac) return;
  try {
    kelele(ac, { t0: 0, muda: 0.55, sauti: 0.09 });
    noti(ac, { frq: 180, frq2: 60, t0: 0, muda: 0.3, sauti: 0.17, aina: 'sine' });
    [0.16, 0.26, 0.34, 0.45].forEach((t, i) =>
      noti(ac, { frq: 1500 + i * 420, t0: t, muda: 0.1, sauti: 0.045, aina: 'triangle' })
    );
  } catch {}
}

// 2) Dhahabu — noti tatu zinazopanda. Kwa vitufe vikubwa.
export function mlioWaDhahabu() {
  const ac = injini(); if (!ac) return;
  try {
    [[523.25, 0], [659.25, 0.075], [880, 0.15]].forEach(([f, t]) =>
      noti(ac, { frq: f, t0: t, muda: 0.26, sauti: 0.1, aina: 'sine' })
    );
  } catch {}
}

// Mlio wa mauzo haupo hapa: sounds.js (playSaleSuccess) tayari unao
// tangu zamani. Unaheshimu kitufe kile kile cha kuzima.

export default { mlioWaFataki, mlioWaDhahabu, niKimya, wekaKimya, badilishaKimya };
