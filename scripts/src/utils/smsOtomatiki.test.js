import {describe,it,expect} from 'vitest';
import {
  SMS_ZA_MFUMO,WALENGWA,MIZUNGUKO,SIKU_ZA_WIKI,NAFASI,FOMU_MPYA,
  utcKwendaEat,kalendaYaEat,simuSahihi,chaguaWalengwa,inatakiwaLeo,jazaNafasi,
  vipandeVyaSms,gharamaYa,thibitisha,
} from './smsOtomatiki';

const SIKU=864e5;
const LEO=new Date('2026-12-09T08:00:00Z').getTime();
const duka=(x={})=>({id:Math.random().toString(36),name:'Duka',phone:'0712345678',...x});

describe('daftari la SMS za mfumo',()=>{
  it('kila SMS ina id ya kipekee',()=>{
    const ids=SMS_ZA_MFUMO.map(s=>s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('kila SMS inaonyesha chanzo chake kwenye msimbo',()=>{
    for(const s of SMS_ZA_MFUMO){
      expect(s.chanzo,`${s.id} haina chanzo`).toBeTruthy();
      expect(s.walengwa,`${s.id} haina walengwa`).toBeTruthy();
      expect(s.ratiba,`${s.id} haina ratiba`).toBeTruthy();
    }
  });
  it('inayozimika lazima iwe na ufunguo wa mpangilio',()=>{
    for(const s of SMS_ZA_MFUMO.filter(x=>x.inazimika))
      expect(s.ufunguo,`${s.id} inazimika lakini haina ufunguo`).toBeTruthy();
  });
});

describe('utcKwendaEat',()=>{
  it('inaongeza saa tatu',()=>{
    expect(utcKwendaEat(4)).toBe('07:00');
    expect(utcKwendaEat(3,40)).toBe('06:40');
    expect(utcKwendaEat(2,20)).toBe('05:20');
  });
  it('inazunguka vizuri usiku wa manane',()=>{
    expect(utcKwendaEat(21)).toBe('00:00');
    expect(utcKwendaEat(22,30)).toBe('01:30');
  });
});

describe('simuSahihi',()=>{
  it('inakubali maumbo yote ya Tanzania',()=>{
    expect(simuSahihi('0712345678')).toBe('255712345678');
    expect(simuSahihi('255712345678')).toBe('255712345678');
    expect(simuSahihi('712345678')).toBe('255712345678');
    expect(simuSahihi('+255 712 345 678')).toBe('255712345678');
  });
  it('inakataa zisizo sahihi',()=>{
    expect(simuSahihi('')).toBe('');
    expect(simuSahihi('12345')).toBe('');
    expect(simuSahihi(null)).toBe('');
    expect(simuSahihi('0812345678')).toBe('');
  });
});

describe('chaguaWalengwa',()=>{
  const maduka=[
    duka({name:'Analipa',  phone:'0711111111',token_active:true, token_expiry:new Date(LEO+30*SIKU).toISOString()}),
    duka({name:'Anaisha',  phone:'0722222222',token_active:true, token_expiry:new Date(LEO+3*SIKU).toISOString()}),
    duka({name:'Ameisha',  phone:'0733333333',token_active:true, token_expiry:new Date(LEO-5*SIKU).toISOString()}),
    duka({name:'Majaribio',phone:'0744444444',token_active:false,trial_end:new Date(LEO+5*SIKU).toISOString()}),
    duka({name:'Mpya',     phone:'0755555555',token_active:false,created_at:new Date(LEO-10*SIKU).toISOString(),trial_end:new Date(LEO+5*SIKU).toISOString()}),
    duka({name:'Wakala',   phone:'0766666666',token_active:true, token_expiry:new Date(LEO+60*SIKU).toISOString(),wakala_enabled:true}),
    duka({name:'Kimya',    phone:'0777777777',token_active:true, token_expiry:new Date(LEO+60*SIKU).toISOString(),mauzo_ya_mwisho:new Date(LEO-20*SIKU).toISOString()}),
    duka({name:'Bila simu',phone:''}),
  ];
  const majina=k=>chaguaWalengwa(k,maduka,LEO).map(b=>b.name);

  it('asiye na simu haingii kwenye kundi lolote',()=>{
    for(const w of WALENGWA) expect(majina(w.id)).not.toContain('Bila simu');
  });
  it('wanaolipa ni wenye leseni hai isiyoisha',()=>{
    const z=majina('wanaolipa');
    expect(z).toContain('Analipa'); expect(z).toContain('Anaisha');
    expect(z).not.toContain('Ameisha'); expect(z).not.toContain('Majaribio');
  });
  it('wanaokaribia kuisha ni siku 7 au chini, si waliokwisha',()=>{
    const z=majina('wanaoisha');
    expect(z).toContain('Anaisha');
    expect(z).not.toContain('Analipa');
    expect(z).not.toContain('Ameisha');
  });
  it('walioisha muda wanajumuisha majaribio yaliyoisha',()=>{
    const m=[...maduka,duka({name:'Jaribio kuisha',phone:'0788888888',token_active:false,trial_end:new Date(LEO-2*SIKU).toISOString()})];
    const z=chaguaWalengwa('walioisha',m,LEO).map(b=>b.name);
    expect(z).toContain('Ameisha'); expect(z).toContain('Jaribio kuisha');
  });
  it('wapya ni wa ndani ya siku 30',()=>{
    expect(majina('wapya')).toEqual(['Mpya']);
  });
  it('wenye uwakala ni wale tu waliowashiwa',()=>{
    expect(majina('wakala')).toEqual(['Wakala']);
  });
  it('waliokaa kimya ni wasiouza siku 14',()=>{
    expect(majina('kimya')).toEqual(['Kimya']);
  });
  it('namba inayojirudia inahesabiwa mara moja',()=>{
    const m=[duka({name:'A',phone:'0711111111'}),duka({name:'B',phone:'255711111111'})];
    expect(chaguaWalengwa('wote',m,LEO)).toHaveLength(1);
  });
  it('kundi lisilojulikana halirudishi mtu',()=>{
    expect(chaguaWalengwa('hakuna',maduka,LEO)).toEqual([]);
  });
  it('kichujio kinachorusha kosa hakivunji kila kitu',()=>{
    const mbovu=[{name:'Mbovu',phone:'0711111111',get token_expiry(){throw new Error('x')}}];
    expect(()=>chaguaWalengwa('wanaolipa',mbovu,LEO)).not.toThrow();
  });
});

describe('kalendaYaEat',()=>{
  it('inatoa siku ileile popote seva ilipo',()=>{
    const k=kalendaYaEat('2026-12-08T06:00:00Z');
    expect(k.iso).toBe('2026-12-08'); expect(k.siku).toBe(2); expect(k.tarehe).toBe(8);
  });
  it('saa 23:00 UTC tayari ni kesho Tanzania',()=>{
    expect(kalendaYaEat('2026-12-08T23:00:00Z').iso).toBe('2026-12-09');
  });
  it('saa 20:59 UTC bado ni leo Tanzania',()=>{
    expect(kalendaYaEat('2026-12-08T20:59:00Z').iso).toBe('2026-12-08');
  });
  it('inahesabu siku za mwezi kwa usahihi',()=>{
    expect(kalendaYaEat('2026-04-15T06:00:00Z').sikuZaMwezi).toBe(30);
    expect(kalendaYaEat('2028-02-15T06:00:00Z').sikuZaMwezi).toBe(29);
  });
  it('tarehe mbovu inarudisha null',()=>{
    expect(kalendaYaEat('si tarehe')).toBe(null);
  });
});

describe('inatakiwaLeo',()=>{
  const jumanne=new Date('2026-12-08T06:00:00Z');   // Jumanne kwa saa za EAT
  it('kila siku ni kila siku',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_siku'},jumanne)).toBe(true);
  });
  it('iliyozimwa haitumwi',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_siku',hai:false},jumanne)).toBe(false);
  });
  it('kila wiki inatumwa siku yake pekee',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_wiki',siku_ya_wiki:2},jumanne)).toBe(true);
    expect(inatakiwaLeo({mzunguko:'kila_wiki',siku_ya_wiki:5},jumanne)).toBe(false);
  });
  it('kila mwezi inatumwa tarehe yake',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_mwezi',tarehe_ya_mwezi:8},jumanne)).toBe(true);
    expect(inatakiwaLeo({mzunguko:'kila_mwezi',tarehe_ya_mwezi:9},jumanne)).toBe(false);
  });
  it('tarehe 31 kwenye mwezi wa siku 30 inatumwa siku ya mwisho',()=>{
    const apr30=new Date('2026-04-30T06:00:00Z');
    expect(inatakiwaLeo({mzunguko:'kila_mwezi',tarehe_ya_mwezi:31},apr30)).toBe(true);
    const apr29=new Date('2026-04-29T06:00:00Z');
    expect(inatakiwaLeo({mzunguko:'kila_mwezi',tarehe_ya_mwezi:31},apr29)).toBe(false);
  });
  it('tarehe 31 haitumwi mara mbili kwenye mwezi wa siku 31',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_mwezi',tarehe_ya_mwezi:31},new Date('2026-12-30T06:00:00Z'))).toBe(false);
    expect(inatakiwaLeo({mzunguko:'kila_mwezi',tarehe_ya_mwezi:31},new Date('2026-12-31T06:00:00Z'))).toBe(true);
  });
  it('mara moja inatumwa tarehe yake tu',()=>{
    expect(inatakiwaLeo({mzunguko:'mara_moja',tarehe:'2026-12-08'},jumanne)).toBe(true);
    expect(inatakiwaLeo({mzunguko:'mara_moja',tarehe:'2026-12-09'},jumanne)).toBe(false);
    expect(inatakiwaLeo({mzunguko:'mara_moja'},jumanne)).toBe(false);
  });
  it('haitumwi mara mbili siku moja',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_siku'},jumanne,'2026-12-08T05:00:00Z')).toBe(false);
    expect(inatakiwaLeo({mzunguko:'kila_siku'},jumanne,'2026-12-07T05:00:00Z')).toBe(true);
  });
  it('tarehe mbovu hairushi kosa',()=>{
    expect(inatakiwaLeo({mzunguko:'kila_siku'},'si tarehe')).toBe(false);
    expect(inatakiwaLeo(null,jumanne)).toBe(false);
  });
});

describe('jazaNafasi',()=>{
  it('inabadilisha jina na siku zilizobaki',()=>{
    const b=duka({name:'Duka la Asha',token_active:true,token_expiry:new Date(LEO+10*SIKU).toISOString()});
    const t=jazaNafasi('Habari {jina}, leseni yako inaisha baada ya siku {siku}.',b,LEO);
    expect(t).toBe('Habari Duka la Asha, leseni yako inaisha baada ya siku 10.');
  });
  it('duka lisilo na jina linapata maneno ya kawaida',()=>{
    expect(jazaNafasi('Habari {jina}',{},LEO)).toBe('Habari duka lako');
  });
  it('leseni iliyoisha inatoa siku 0, si namba hasi',()=>{
    const b=duka({token_active:true,token_expiry:new Date(LEO-10*SIKU).toISOString()});
    expect(jazaNafasi('{siku}',b,LEO)).toBe('0');
  });
  it('kila nafasi kwenye orodha inafanya kazi',()=>{
    const b=duka({name:'D',owner_name:'Asha',phone:'0712345678'});
    for(const n of NAFASI){
      const r=jazaNafasi(n.alama,b,LEO);
      expect(r.includes('{'),`${n.alama} haikubadilishwa`).toBe(false);
    }
  });
});

describe('vipandeVyaSms',()=>{
  it('herufi za kawaida ni GSM-7',()=>{
    const r=vipandeVyaSms('Habari yako');
    expect(r.aina).toBe('GSM-7'); expect(r.vipande).toBe(1); expect(r.kikomo).toBe(160);
  });
  it('160 ni kipande kimoja, 161 ni viwili',()=>{
    expect(vipandeVyaSms('a'.repeat(160)).vipande).toBe(1);
    expect(vipandeVyaSms('a'.repeat(161)).vipande).toBe(2);
    expect(vipandeVyaSms('a'.repeat(306)).vipande).toBe(2);
    expect(vipandeVyaSms('a'.repeat(307)).vipande).toBe(3);
  });
  it('emoji inabadilisha kuwa UCS-2 na kupunguza kikomo',()=>{
    const r=vipandeVyaSms('Karibu 🎉');
    expect(r.aina).toBe('UCS-2'); expect(r.kikomo).toBe(70);
    expect(vipandeVyaSms('a'.repeat(71)+'🎉').vipande).toBe(2);
  });
  it('ujumbe tupu ni vipande sifuri',()=>{
    expect(vipandeVyaSms('').vipande).toBe(0);
    expect(vipandeVyaSms(null).vipande).toBe(0);
  });
});

describe('gharamaYa',()=>{
  it('inazidisha vipande kwa walengwa kwa bei',()=>{
    expect(gharamaYa('Habari',100,20)).toBe(2000);
    expect(gharamaYa('a'.repeat(200),100,20)).toBe(4000);
  });
  it('emoji moja inaweza kuongeza gharama maradufu',()=>{
    const bila=gharamaYa('a'.repeat(100),500,20);
    const na=gharamaYa('a'.repeat(100)+'🎉',500,20);
    expect(na).toBeGreaterThan(bila);
  });
  it('namba mbovu hazitoi gharama hasi',()=>{
    expect(gharamaYa('Habari',-5,20)).toBe(0);
    expect(gharamaYa('Habari',100,-20)).toBe(0);
  });
});

describe('thibitisha',()=>{
  const sawa={...FOMU_MPYA,jina:'Ukumbusho wa mwezi',ujumbe:'Habari {jina}, kumbuka kulipa leseni.',tarehe_ya_mwezi:25,saa:'09:00'};
  it('fomu kamili inapita',()=>{
    expect(thibitisha(sawa).sawa).toBe(true);
  });
  it('fomu tupu inakataliwa na kila kosa linaelezwa',()=>{
    const r=thibitisha({});
    expect(r.sawa).toBe(false);
    expect(r.makosa.jina).toBeTruthy();
    expect(r.makosa.ujumbe).toBeTruthy();
  });
  it('ujumbe mfupi mno unakataliwa',()=>{
    expect(thibitisha({...sawa,ujumbe:'Habari'}).makosa.ujumbe).toBeTruthy();
  });
  it('ujumbe mrefu kuliko SMS nne unakataliwa',()=>{
    expect(thibitisha({...sawa,ujumbe:'a'.repeat(641)}).makosa.ujumbe).toBeTruthy();
  });
  it('kila mwezi inahitaji tarehe halali',()=>{
    expect(thibitisha({...sawa,tarehe_ya_mwezi:0}).makosa.tarehe_ya_mwezi).toBeTruthy();
    expect(thibitisha({...sawa,tarehe_ya_mwezi:32}).makosa.tarehe_ya_mwezi).toBeTruthy();
  });
  it('kila wiki inahitaji siku, na Jumapili (0) ni halali',()=>{
    const w={...sawa,mzunguko:'kila_wiki'};
    expect(thibitisha({...w,siku_ya_wiki:0}).sawa).toBe(true);
    expect(thibitisha({...w,siku_ya_wiki:7}).makosa.siku_ya_wiki).toBeTruthy();
  });
  it('mara moja inahitaji tarehe',()=>{
    expect(thibitisha({...sawa,mzunguko:'mara_moja',tarehe:''}).makosa.tarehe).toBeTruthy();
    expect(thibitisha({...sawa,mzunguko:'mara_moja',tarehe:'2027-01-05'}).sawa).toBe(true);
  });
  it('saa mbovu inakataliwa kwa ratiba zinazojirudia',()=>{
    expect(thibitisha({...sawa,saa:'9am'}).makosa.saa).toBeTruthy();
  });
});

describe('orodha za kuchagua',()=>{
  it('siku za wiki ni saba kuanzia Jumapili',()=>{
    expect(SIKU_ZA_WIKI).toHaveLength(7);
    expect(SIKU_ZA_WIKI[0]).toBe('Jumapili');
  });
  it('kila mzunguko una jina na maelezo',()=>{
    for(const m of MIZUNGUKO){expect(m.jina).toBeTruthy();expect(m.maelezo).toBeTruthy()}
  });
  it('fomu mpya inapita vipimo vya msingi',()=>{
    const r=thibitisha({...FOMU_MPYA,jina:'X',ujumbe:'Habari yako rafiki'});
    expect(r.sawa).toBe(true);
  });
});
