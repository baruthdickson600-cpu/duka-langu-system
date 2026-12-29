import {describe,it,expect} from 'vitest';
import {FUNGUO,SIKU_ZA_KUKUMBUKA,hifadhi,soma,futa,imekamilika} from './malipoKumbukumbu';

const hifadhiBandia=()=>{
  const d={};
  return {getItem:k=>(k in d?d[k]:null),setItem:(k,v)=>{d[k]=String(v)},removeItem:k=>{delete d[k]},_d:d};
};
const SIKU=864e5;

describe('kuhifadhi na kusoma',()=>{
  it('inahifadhi na kurudisha reference',()=>{
    const st=hifadhiBandia();
    expect(hifadhi(st,'REF-123')).toBe(true);
    expect(soma(st).ref).toBe('REF-123');
  });
  it('inahifadhi taarifa za ziada za risiti',()=>{
    const st=hifadhiBandia();
    hifadhi(st,'REF-9',{amount:15000,days:30,plan:'basic'});
    const v=soma(st);
    expect(v.amount).toBe(15000); expect(v.days).toBe(30); expect(v.plan).toBe('basic');
  });
  it('bila reference haihifadhi kitu',()=>{
    const st=hifadhiBandia();
    expect(hifadhi(st,'')).toBe(false);
    expect(hifadhi(st,null)).toBe(false);
    expect(Object.keys(st._d)).toEqual([]);
  });
  it('bila hifadhi (SSR) hairushi kosa',()=>{
    expect(hifadhi(null,'REF')).toBe(false);
    expect(soma(null)).toBe(null);
    expect(()=>futa(null)).not.toThrow();
  });
});

describe('muda wa kukumbuka',()=>{
  it('ya siku sita bado inakumbukwa',()=>{
    const st=hifadhiBandia();
    hifadhi(st,'REF-1');
    expect(soma(st,Date.now()+6*SIKU)).toBeTruthy();
  });
  it('ya zaidi ya siku saba inasahaulika',()=>{
    const st=hifadhiBandia();
    hifadhi(st,'REF-1');
    expect(soma(st,Date.now()+(SIKU_ZA_KUKUMBUKA+1)*SIKU)).toBe(null);
  });
  it('isiyo na wakati inasahaulika',()=>{
    const st=hifadhiBandia();
    st.setItem(FUNGUO,JSON.stringify({ref:'REF-1'}));
    expect(soma(st)).toBe(null);
  });
});

describe('data mbovu',()=>{
  it('JSON mbovu hairushi kosa',()=>{
    const st=hifadhiBandia();
    st.setItem(FUNGUO,'{{si json');
    expect(soma(st)).toBe(null);
  });
  it('kitu kisicho na ref kinakataliwa',()=>{
    const st=hifadhiBandia();
    st.setItem(FUNGUO,JSON.stringify({wakati:Date.now()}));
    expect(soma(st)).toBe(null);
  });
  it('namba badala ya kitu inakataliwa',()=>{
    const st=hifadhiBandia();
    st.setItem(FUNGUO,'42');
    expect(soma(st)).toBe(null);
  });
});

describe('kufuta',()=>{
  it('baada ya kufuta hakuna kinachobaki',()=>{
    const st=hifadhiBandia();
    hifadhi(st,'REF-1'); futa(st);
    expect(soma(st)).toBe(null);
  });
});

describe('imekamilika',()=>{
  it('paid na failed ni mwisho',()=>{
    expect(imekamilika('paid')).toBe(true);
    expect(imekamilika('failed')).toBe(true);
  });
  it('pending si mwisho — tunaendelea kuuliza',()=>{
    expect(imekamilika('pending')).toBe(false);
    expect(imekamilika(undefined)).toBe(false);
    expect(imekamilika('')).toBe(false);
  });
});
