import {describe,it,expect} from 'vitest';
import {
  MATANGAZO,MICHORO,KIKOMO,KURASA,niMsimuWaSikukuu,haliYaMtumiaji,yanayofaa,
  funguoLa,soma,ficha,ifuatayo,
} from './matangazo';

// Hifadhi bandia — localStorage bila kivinjari
const hifadhiBandia=()=>{
  const d={};
  return {
    getItem:k=>(k in d?d[k]:null),
    setItem:(k,v)=>{d[k]=String(v)},
    _data:d,
  };
};

const duka={cheo:'office',wakalaOn:false,deni:0,bidhaa:0,bilaBei:0,mauzo:0,msimu:false};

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
  it('kila cheo kinaruhusiwa kufungua ukurasa tangazo linapoelekea',()=>{
    // Kitufe kinachofungua ukurasa mtupu ni mbaya kuliko kutokuwepo.
    for(const t of MATANGAZO){
      if(!t.nenda)continue;
      const ruhusa=KURASA[t.nenda];
      expect(ruhusa,`ukurasa "${t.nenda}" (${t.id}) haupo kwenye jedwali la KURASA`).toBeTruthy();
      for(const cheo of t.vyeo)
        expect(ruhusa.includes(cheo),`${t.id}: ${cheo} hawezi kufungua ${t.nenda}`).toBe(true);
    }
  });
  it('kila tangazo lina uzito',()=>{
    for(const t of MATANGAZO) expect(Number.isFinite(t.uzito),`${t.id} halina uzito`).toBe(true);
  });
  it('kila tangazo lina mahali pa kwenda',()=>{
    for(const t of MATANGAZO) expect(t.nenda||t.kitendo,`${t.id} halina nenda wala kitendo`).toBeTruthy();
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

describe('haliYaMtumiaji',()=>{
  it('inajaza chaguo-msingi salama',()=>{
    const h=haliYaMtumiaji({});
    expect(h.cheo).toBe('office');
    expect(h.wakalaOn).toBe(false);
    expect(h.deni).toBe(0);
  });
  it('inakataa namba hasi',()=>{
    expect(haliYaMtumiaji({deni:-500}).deni).toBe(0);
  });
});

describe('yanayofaa — mwenye duka',()=>{
  it('duka jipya kabisa linaona tangazo moja tu — uwakala',()=>{
    expect(yanayofaa(duka).map(t=>t.id)).toEqual(['uwakala']);
  });
  it('duka lililo sawa kabisa haliudhiwi na tangazo lolote',()=>{
    // uwakala upo, bei zote zimewekwa, hakuna deni, nje ya msimu
    expect(yanayofaa({...duka,wakalaOn:false,bidhaa:0,mauzo:0})).toHaveLength(1);
    const safi=yanayofaa({cheo:'employee',wakalaOn:false,deni:0,bidhaa:9,bilaBei:0,mauzo:3,msimu:false});
    expect(safi).toEqual([]);
  });
  it('bidhaa bila bei ya kununua linaonekana mara moja, bila kusubiri mauzo',()=>{
    const ids=yanayofaa({...duka,bidhaa:12,bilaBei:4,mauzo:0}).map(t=>t.id);
    expect(ids).toContain('bei_kununua');
  });
  it('bei zote zikiwekwa, tangazo linaondoka',()=>{
    expect(yanayofaa({...duka,bidhaa:12,bilaBei:0}).map(t=>t.id)).not.toContain('bei_kununua');
  });
  it('mwenye uwakala haambiwi kuwasha uwakala',()=>{
    const ids=yanayofaa({...duka,wakalaOn:true}).map(t=>t.id);
    expect(ids).not.toContain('uwakala');
  });
  it('mwenye uwakala anaona matangazo ya uwakala',()=>{
    const ids=yanayofaa({...duka,wakalaOn:true}).map(t=>t.id);
    expect(ids).toContain('wk_float');
    expect(ids).toContain('wk_funga');
    expect(ids).toContain('wk_ripoti');
  });
  it('asiye na uwakala haoni matangazo ya uwakala',()=>{
    const ids=yanayofaa(duka).map(t=>t.id);
    expect(ids.filter(i=>i.startsWith('wk_'))).toEqual([]);
  });
  it('asiye na deni haambiwi kufuatilia madeni',()=>{
    expect(yanayofaa({...duka,deni:0}).map(t=>t.id)).not.toContain('deni');
    expect(yanayofaa({...duka,deni:45000}).map(t=>t.id)).toContain('deni');
  });
  it('asiyeuza bado haambiwi kununua bando',()=>{
    expect(yanayofaa({...duka,mauzo:3}).map(t=>t.id)).not.toContain('bando');
    expect(yanayofaa({...duka,mauzo:40}).map(t=>t.id)).toContain('bando');
  });
  it('faida kwa bidhaa inahitaji bidhaa NA mauzo',()=>{
    expect(yanayofaa({...duka,bidhaa:20,mauzo:2}).map(t=>t.id)).not.toContain('faida');
    expect(yanayofaa({...duka,bidhaa:2,mauzo:50}).map(t=>t.id)).not.toContain('faida');
    expect(yanayofaa({...duka,bidhaa:20,mauzo:50}).map(t=>t.id)).toContain('faida');
  });
  it('tangazo la sikukuu linatoka nje ya msimu',()=>{
    expect(yanayofaa({...duka,bidhaa:9,msimu:true}).map(t=>t.id)).toContain('sikukuu');
    expect(yanayofaa({...duka,bidhaa:9,msimu:false}).map(t=>t.id)).not.toContain('sikukuu');
  });
  it('sikukuu halionekani kwa duka lisilo na bidhaa',()=>{
    expect(yanayofaa({...duka,bidhaa:0,msimu:true}).map(t=>t.id)).not.toContain('sikukuu');
  });
});

describe('yanayofaa — muuzaji',()=>{
  it('muuzaji haoni ya kununua wala ya mwenye duka',()=>{
    const ids=yanayofaa({...duka,cheo:'employee',deni:9000,bidhaa:30,mauzo:80}).map(t=>t.id);
    expect(ids).not.toContain('bando');
    expect(ids).not.toContain('bei_kununua');
    expect(ids).not.toContain('uwakala');
    expect(ids).not.toContain('faida');
  });
  it('muuzaji wa kibanda anaona kufunga siku na gharama',()=>{
    const ids=yanayofaa({...duka,cheo:'employee',wakalaOn:true}).map(t=>t.id);
    expect(ids).toContain('wk_funga');
    expect(ids).toContain('wk_gharama');
  });
  it('cheo kisichojulikana hakioni chochote',()=>{
    expect(yanayofaa({...duka,cheo:'admin',deni:5000,mauzo:99})).toEqual([]);
  });
});

describe('kuficha',()=>{
  it('bila uid hakuna kinachohifadhiwa',()=>{
    const h=hifadhiBandia();
    expect(funguoLa('')).toBe('');
    ficha(h,'','uwakala');
    expect(Object.keys(h._data)).toEqual([]);
  });
  it('lililofichwa haliwi kwenye orodha tena',()=>{
    const h=hifadhiBandia();
    ficha(h,'u1','uwakala');
    expect(soma(h,'u1')).toEqual(['uwakala']);
    expect(yanayofaa(duka,soma(h,'u1'))).toEqual([]);
  });
  it('kuficha mara mbili hakuongezi nakala',()=>{
    const h=hifadhiBandia();
    ficha(h,'u1','uwakala'); ficha(h,'u1','uwakala');
    expect(soma(h,'u1')).toEqual(['uwakala']);
  });
  it('kila mtumiaji na orodha yake',()=>{
    const h=hifadhiBandia();
    ficha(h,'u1','uwakala');
    expect(soma(h,'u2')).toEqual([]);
  });
  it('data mbovu hifadhini hairushi kosa',()=>{
    const h=hifadhiBandia();
    h.setItem(funguoLa('u1'),'{{si json');
    expect(soma(h,'u1')).toEqual([]);
  });
  it('data isiyo orodha ya maneno inachujwa',()=>{
    const h=hifadhiBandia();
    h.setItem(funguoLa('u1'),JSON.stringify(['uwakala',7,null]));
    expect(soma(h,'u1')).toEqual(['uwakala']);
  });
});

describe('ifuatayo',()=>{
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
});

describe('kikomo na kipaumbele',()=>{
  const jaa={cheo:'office',wakalaOn:true,deni:67000,bidhaa:40,bilaBei:6,mauzo:120,msimu:true};
  it('hayazidi kikomo hata yakistahili yote',()=>{
    expect(yanayofaa(jaa).length).toBe(KIKOMO);
    expect(yanayofaa(jaa,[],999).length).toBeGreaterThan(KIKOMO);
  });
  it('bei ya kununua inatangulia yote — bila yake faida ni uongo',()=>{
    expect(yanayofaa(jaa)[0].id).toBe('bei_kununua');
  });
  it('deni linatangulia matangazo ya kujifunza',()=>{
    const ids=yanayofaa(jaa,[],999).map(t=>t.id);
    expect(ids.indexOf('deni')).toBeLessThan(ids.indexOf('risiti'));
  });
  it('likifichwa lililo juu, linalofuata linapanda',()=>{
    const kwanza=yanayofaa(jaa)[0].id;
    expect(yanayofaa(jaa,[kwanza])[0].id).not.toBe(kwanza);
    expect(yanayofaa(jaa,[kwanza]).length).toBe(KIKOMO);
  });
  it('kikomo 0 kinamaanisha hakuna kikomo, si kufuta yote',()=>{
    expect(yanayofaa(jaa,[],0).length).toBeGreaterThan(KIKOMO);
  });
});
