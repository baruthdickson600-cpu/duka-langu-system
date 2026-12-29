import {describe,it,expect} from 'vitest';
import {
  MATANGAZO,MICHORO,KURASA,MAELEZO_BILA_KITUFE,
  niMsimuWaSikukuu,orodhaYa,ifuatayo,MUDA_WA_KUBADILI,
} from './matangazo';

describe('uthabiti wa orodha',()=>{
  it('kila tangazo lina id ya kipekee',()=>{
    const ids=MATANGAZO.map(t=>t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('kila tangazo lina mchoro uliopo',()=>{
    for(const t of MATANGAZO) expect(MICHORO[t.m],`mchoro ${t.m} (${t.id})`).toBeTruthy();
  });
  it('kila tangazo lina mchoro wake — hakuna unaojirudia',()=>{
    const m=MATANGAZO.map(t=>t.m);
    expect(new Set(m).size,'michoro inayojirudia: kadi mbili zinazofanana').toBe(m.length);
  });
  it('hakuna mchoro usiotumiwa na tangazo lolote',()=>{
    const inatumika=new Set(MATANGAZO.map(t=>t.m));
    expect(Object.keys(MICHORO).filter(k=>!inatumika.has(k))).toEqual([]);
  });
  it('michoro ni vipande vya ndani ya SVG, si SVG kamili',()=>{
    // Matangazo.jsx inaweka <svg> na duara za nyuma; mchoro ukiwa na
    // <svg> wake au viewBox wake, mpangilio unavunjika kimya kimya.
    for(const [jina,m] of Object.entries(MICHORO)){
      expect(m.includes('<svg'),`${jina} ina <svg>`).toBe(false);
      expect(m.includes('viewBox'),`${jina} ina viewBox`).toBe(false);
      expect(m.trim().length,`${jina} ni tupu`).toBeGreaterThan(40);
    }
  });
  it('hakuna mchoro unaopakia kitu kutoka nje',()=>{
    for(const [jina,m] of Object.entries(MICHORO)){
      expect(/<script|<image|xlink:href|url\(http/i.test(m),`${jina}`).toBe(false);
    }
  });
  it('kila tangazo lina uzito',()=>{
    for(const t of MATANGAZO) expect(Number.isFinite(t.uzito),`${t.id} halina uzito`).toBe(true);
  });
  it('kila tangazo lina mahali pa kwenda',()=>{
    for(const t of MATANGAZO) expect(t.nenda||t.kitendo,`${t.id} halina nenda wala kitendo`).toBeTruthy();
  });
  it('kila cheo chenye kitufe kinaruhusiwa kufungua ukurasa husika',()=>{
    // Kitufe kinachofungua ukurasa mtupu ni mbaya kuliko kutokuwepo.
    for(const t of MATANGAZO){
      if(!t.nenda)continue;
      const ruhusa=KURASA[t.nenda];
      expect(ruhusa,`ukurasa "${t.nenda}" (${t.id}) haupo kwenye jedwali la KURASA`).toBeTruthy();
      for(const cheo of t.fungua)
        expect(ruhusa.includes(cheo),`${t.id}: ${cheo} hawezi kufungua ${t.nenda}`).toBe(true);
    }
  });
  it('hakuna nembo ya kampuni nyingine kwenye maandishi',()=>{
    // Mipaka ya neno ni muhimu: "mtazamo" lina "azam" ndani yake.
    const marufuku=/\b(vodacom|m-?pesa|tigo|airtel|halo ?pesa|azam ?pesa|azampesa|crdb|nmb|mixx)\b/i;
    for(const t of MATANGAZO){
      expect(marufuku.test(t.kuu),`${t.id}.kuu`).toBe(false);
      expect(marufuku.test(t.ndogo),`${t.id}.ndogo`).toBe(false);
    }
  });
  it('maandishi hayazidi urefu unaoingia kwenye kadi',()=>{
    for(const t of MATANGAZO){
      expect(t.kuu.length,`${t.id}.kuu`).toBeLessThanOrEqual(34);
      expect(t.ndogo.length,`${t.id}.ndogo`).toBeLessThanOrEqual(82);
      expect(t.kitufe.length,`${t.id}.kitufe`).toBeLessThanOrEqual(20);
    }
  });
  it('maelezo ya kadi isiyo na kitufe ni mafupi',()=>{
    expect(MAELEZO_BILA_KITUFE.length).toBeLessThanOrEqual(34);
  });
});

describe('niMsimuWaSikukuu',()=>{
  it('Desemba yote ni msimu',()=>{
    expect(niMsimuWaSikukuu(new Date(2026,11,1))).toBe(true);
    expect(niMsimuWaSikukuu(new Date(2026,11,25))).toBe(true);
    expect(niMsimuWaSikukuu(new Date(2026,11,31))).toBe(true);
  });
  it('Januari 1 na 2 bado ni msimu',()=>{
    expect(niMsimuWaSikukuu(new Date(2027,0,1))).toBe(true);
    expect(niMsimuWaSikukuu(new Date(2027,0,2))).toBe(true);
  });
  it('Januari 3 na kuendelea si msimu',()=>{
    expect(niMsimuWaSikukuu(new Date(2027,0,3))).toBe(false);
    expect(niMsimuWaSikukuu(new Date(2027,2,15))).toBe(false);
    expect(niMsimuWaSikukuu(new Date(2026,10,30))).toBe(false);
  });
  it('tarehe mbovu si msimu',()=>{
    expect(niMsimuWaSikukuu('si tarehe')).toBe(false);
  });
});

describe('orodhaYa — kila mtu anaona kila tangazo',()=>{
  it('mwenye duka anaona yote',()=>{
    expect(orodhaYa('office',false)).toHaveLength(MATANGAZO.length);
  });
  it('muuzaji anaona yote pia — hata yasiyomhusu',()=>{
    expect(orodhaYa('employee',false)).toHaveLength(MATANGAZO.length);
  });
  it('cheo kisichojulikana bado kinaona yote',()=>{
    expect(orodhaYa('accountant',false)).toHaveLength(MATANGAZO.length);
  });
  it('hakuna tangazo linalopotea kati ya vyeo',()=>{
    const a=orodhaYa('office',true).map(t=>t.id).sort();
    const b=orodhaYa('employee',true).map(t=>t.id).sort();
    expect(a).toEqual(b);
  });
});

describe('orodhaYa — nani anapata kitufe',()=>{
  it('mwenye duka anapata kitufe kwenye kila kadi',()=>{
    expect(orodhaYa('office',false).every(t=>t.naKitufe)).toBe(true);
  });
  it('muuzaji hapati kitufe cha ukurasa asioruhusiwa',()=>{
    const z=orodhaYa('employee',false);
    const kwa=id=>z.find(t=>t.id===id);
    expect(kwa('bei_kununua').naKitufe,'purchases ni ya mwenye duka').toBe(false);
    expect(kwa('sikukuu').naKitufe,'products ni ya mwenye duka').toBe(false);
    expect(kwa('wk_sikukuu').naKitufe,'wakala_laini ni ya mwenye duka').toBe(false);
  });
  it('muuzaji anapata kitufe kwenye kurasa anazoruhusiwa',()=>{
    const z=orodhaYa('employee',false);
    const kwa=id=>z.find(t=>t.id===id);
    expect(kwa('wk_funga').naKitufe).toBe(true);
    expect(kwa('wk_gharama').naKitufe).toBe(true);
    expect(kwa('oda').naKitufe).toBe(true);
  });
  it('cheo kisichojulikana hakipati kitufe chochote',()=>{
    expect(orodhaYa('accountant',false).some(t=>t.naKitufe)).toBe(false);
  });
});

describe('orodhaYa — mpangilio',()=>{
  it('msimu ukifika, matangazo ya sikukuu yanatangulia',()=>{
    const ids=orodhaYa('office',true).map(t=>t.id);
    expect(ids.slice(0,2).sort()).toEqual(['sikukuu','wk_sikukuu']);
  });
  it('nje ya msimu yanashuka chini kabisa, lakini hayapotei',()=>{
    const ids=orodhaYa('office',false).map(t=>t.id);
    expect(ids.slice(-2).sort()).toEqual(['sikukuu','wk_sikukuu']);
    expect(ids).toContain('sikukuu');
  });
  it('bei ya kununua inatangulia nje ya msimu — bila yake faida ni uongo',()=>{
    expect(orodhaYa('office',false)[0].id).toBe('bei_kununua');
  });
  it('deni linatangulia matangazo ya kujifunza',()=>{
    const ids=orodhaYa('office',false).map(t=>t.id);
    expect(ids.indexOf('deni')).toBeLessThan(ids.indexOf('risiti'));
  });
  it('mpangilio hauna mabadiliko ya bahati nasibu',()=>{
    expect(orodhaYa('office',false).map(t=>t.id))
      .toEqual(orodhaYa('office',false).map(t=>t.id));
  });
});

describe('mzunguko',()=>{
  it('inazunguka hadi mwanzo',()=>{
    expect(ifuatayo(0,3)).toBe(1);
    expect(ifuatayo(2,3)).toBe(0);
  });
  it('orodha tupu inarudi 0',()=>{
    expect(ifuatayo(5,0)).toBe(0);
    expect(ifuatayo(0,-1)).toBe(0);
  });
  it('index mbovu inaanzia 0',()=>{
    expect(ifuatayo(NaN,4)).toBe(1);
  });
  it('inapita kadi zote kabla ya kurudi mwanzo',()=>{
    const n=orodhaYa('office',false).length;
    let i=0;const kuona=new Set([0]);
    for(let k=0;k<n*2;k++){i=ifuatayo(i,n);kuona.add(i)}
    expect(kuona.size).toBe(n);
  });
  it('muda wa kubadili ni sekunde 5',()=>{
    expect(MUDA_WA_KUBADILI).toBe(5000);
  });
});
