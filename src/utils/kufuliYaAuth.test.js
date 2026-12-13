// ============================================================
// MLINZI: KUFULI YA SUPABASE AUTH
//
// Supabase anaita msikilizaji wa `onAuthStateChange` AKIWA
// AMESHIKILIA kufuli (navigator.locks). Ndani ya msikilizaji,
// `supabase.from(...)` inahitaji tokeni, nayo inaomba kufuli ILE
// ILE. Zinasubiriana milele.
//
// Dalili: mtu anarudi kutoka Google, ukurasa unabaki kwenye nembo
// milele. Akirefresh anaingia — kwa sababu session ipo tayari na
// tukio la SIGNED_IN halitokei.
//
// Lilitokea tarehe 13 Desemba 2026. Majaribio haya yapo ili
// lisirudi.
// ============================================================
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const hapa=dirname(fileURLToPath(import.meta.url));
const chanzo=readFileSync(join(hapa,'..','context','AppContext.jsx'),'utf8');

describe('msikilizaji wa onAuthStateChange',()=>{
  it('hauwi `async` — ukiwa async, kufuli inakwama',()=>{
    expect(chanzo).not.toMatch(/onAuthStateChange\s*\(\s*async/);
  });

  it('upo, na unaahirisha kazi kwa setTimeout',()=>{
    const i=chanzo.indexOf('onAuthStateChange(');
    expect(i).toBeGreaterThan(-1);
    // Ndani ya mistari 20 ya kwanza ya msikilizaji lazima kuwe na
    // setTimeout — ndiyo inayoachia kufuli kabla ya kazi kuanza.
    const kipande=chanzo.slice(i,i+1400);
    expect(kipande).toMatch(/setTimeout\(\s*async/);
  });
});

describe('kitambulisho cha mtumiaji',()=>{
  it('hakibuniwi kamwe kwa genId() wakati wa kujisajili',()=>{
    // `user?.id||genId()` iliandika safu zisizolingana na akaunti
    // yoyote ya kuingia. Mtu alionekana kwenye mfumo lakini
    // auth.uid() haikumkuta, asiweze kuhifadhi chochote.
    // Inafunika njia zote nne: kujisajili kwa barua pepe, kwa Google,
    // kutengeneza wakala, na kutengeneza mshirika wa masoko.
    expect(chanzo).not.toMatch(/\.user\?\.id\s*\|\|\s*genId\(\)/);
    expect(chanzo).not.toMatch(/user\.id\s*\|\|\s*genId\(\)/);
  });
});

describe('kurudisha session',()=>{
  it('kuna mlinzi wa muda ili ukurasa usiganda',()=>{
    expect(chanzo).toMatch(/const\s+mlinzi\s*=\s*setTimeout/);
    expect(chanzo).toMatch(/clearTimeout\(mlinzi\)/);
  });
});
