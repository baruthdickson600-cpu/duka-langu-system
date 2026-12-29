import {describe,it,expect} from 'vitest';
import {
  tengenezaCode, alamaYaCode, alamaZinalingana, tengenezaTiketi,
  sanifishaSimu, fichaSimu, nenosiriSahihi, ujumbeWaCode,
  anawezaKutuma, codeHai, tiketiHai,
  URefu_WA_CODE, MAJARIBIO_MAX, KIKOMO_CHA_SAA, PUMZIKO,
} from './otpSms.js';

describe('kutengeneza code',()=>{
  it('ina tarakimu 6 pekee',()=>{
    for(let i=0;i<200;i++){
      const c=tengenezaCode();
      expect(c).toMatch(/^\d{6}$/);
      expect(c.length).toBe(URefu_WA_CODE);
    }
  });

  it('inaruhusu sufuri za mwanzo — 000123 ni code halali',()=>{
    let n=0;
    const c=tengenezaCode(()=>0);
    expect(c).toBe('000000');
    // isiwe imegeuzwa kuwa namba (ingepoteza sufuri)
    expect(typeof c).toBe('string');
    n++; expect(n).toBe(1);
  });

  it('haijirudii mara kwa mara',()=>{
    const seti=new Set();
    for(let i=0;i<500;i++) seti.add(tengenezaCode());
    // kati ya 500, tunategemea karibu zote ziwe tofauti
    expect(seti.size).toBeGreaterThan(480);
  });
});

describe('alama ya code',()=>{
  it('code moja na pilipili moja hutoa alama ile ile',()=>{
    expect(alamaYaCode('123456','siri')).toBe(alamaYaCode('123456','siri'));
  });

  it('pilipili tofauti hubadilisha alama kabisa',()=>{
    expect(alamaYaCode('123456','siri1')).not.toBe(alamaYaCode('123456','siri2'));
  });

  it('haionyeshi code yenyewe',()=>{
    const a=alamaYaCode('123456','siri');
    expect(a).not.toContain('123456');
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('ulinganishi unakubali zinazolingana na kukataa zisizo',()=>{
    const a=alamaYaCode('111111','s');
    expect(alamaZinalingana(a,a)).toBe(true);
    expect(alamaZinalingana(a,alamaYaCode('111112','s'))).toBe(false);
    expect(alamaZinalingana(a,'fupi')).toBe(false);
    expect(alamaZinalingana(a,null)).toBe(false);
  });
});

describe('tiketi',()=>{
  it('ni ndefu na haijirudii',()=>{
    const seti=new Set();
    for(let i=0;i<100;i++){
      const t=tengenezaTiketi();
      expect(t).toMatch(/^[0-9a-f]{64}$/);
      seti.add(t);
    }
    expect(seti.size).toBe(100);
  });
});

describe('namba ya simu',()=>{
  it('inakubali mitindo yote ya Tanzania',()=>{
    expect(sanifishaSimu('0789123770')).toBe('255789123770');
    expect(sanifishaSimu('255789123770')).toBe('255789123770');
    expect(sanifishaSimu('+255 789 123 770')).toBe('255789123770');
    expect(sanifishaSimu('789123770')).toBe('255789123770');
    expect(sanifishaSimu('0712-000-111')).toBe('255712000111');
  });

  it('inakataa zisizo sahihi',()=>{
    expect(sanifishaSimu('0812345678')).toBeNull();   // 08 si ya Tanzania
    expect(sanifishaSimu('078912377')).toBeNull();    // fupi
    expect(sanifishaSimu('07891237701')).toBeNull();  // ndefu
    expect(sanifishaSimu('')).toBeNull();
    expect(sanifishaSimu(null)).toBeNull();
    expect(sanifishaSimu('abcdefghij')).toBeNull();
  });

  it('kuficha kunaonyesha mwanzo na mwisho tu',()=>{
    expect(fichaSimu('0789123770')).toBe('0789 *** 770');
    expect(fichaSimu('255712000111')).toBe('0712 *** 111');
    expect(fichaSimu('mbaya')).toBe('');
  });

  it('iliyofichwa haina tarakimu za katikati',()=>{
    const kamili='0789123770';
    const fiche=fichaSimu(kamili);
    expect(fiche).not.toContain('1237');
    expect(fiche.replace(/\D/g,'').length).toBeLessThan(kamili.length);
  });
});

describe('nenosiri',()=>{
  it('linakataa fupi',()=>{
    expect(nenosiriSahihi('12345').ok).toBe(false);
    expect(nenosiriSahihi('').ok).toBe(false);
    expect(nenosiriSahihi(null).ok).toBe(false);
  });
  it('linakubali la herufi 6 na zaidi',()=>{
    expect(nenosiriSahihi('123456').ok).toBe(true);
    expect(nenosiriSahihi('nenosiri refu kiasi').ok).toBe(true);
  });
  it('linakataa refu kupita kiasi (bcrypt ina ukomo)',()=>{
    expect(nenosiriSahihi('a'.repeat(73)).ok).toBe(false);
    expect(nenosiriSahihi('a'.repeat(72)).ok).toBe(true);
  });
});

describe('ujumbe wa SMS',()=>{
  it('una code na onyo',()=>{
    const u=ujumbeWaCode('123456');
    expect(u).toContain('123456');
    expect(u).toContain('DukaLangu');
    expect(u.toLowerCase()).toContain('usimpe');
  });

  it('hauzidi herufi 160 — SMS moja, gharama moja',()=>{
    expect(ujumbeWaCode('123456').length).toBeLessThanOrEqual(160);
  });

  it('hautumii herufi zisizo za GSM-7',()=>{
    // Herufi kama ✓ au emoji hubadilisha SMS kuwa UCS-2:
    // herufi 70 badala ya 160, yaani vipande zaidi.
    expect(ujumbeWaCode('123456')).toMatch(/^[\x20-\x7E]+$/);
  });
});

describe('kikomo cha kutuma',()=>{
  const sasa=Date.parse('2026-12-28T10:00:00Z');

  it('inaruhusu ya kwanza',()=>{
    expect(anawezaKutuma([],sasa).ok).toBe(true);
  });

  it('inazuia kutuma mara mbili haraka',()=>{
    const r=anawezaKutuma([new Date(sasa-10*1000).toISOString()],sasa);
    expect(r.ok).toBe(false);
    expect(r.subiri).toBe(50);
    expect(r.error).toContain('50');
  });

  it('inaruhusu baada ya pumziko kuisha',()=>{
    expect(anawezaKutuma([new Date(sasa-PUMZIKO-1000).toISOString()],sasa).ok).toBe(true);
  });

  it('inazuia baada ya code tatu ndani ya saa moja',()=>{
    const h=[
      new Date(sasa-5*60*1000).toISOString(),
      new Date(sasa-20*60*1000).toISOString(),
      new Date(sasa-50*60*1000).toISOString(),
    ];
    const r=anawezaKutuma(h,sasa);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('saa moja');
  });

  it('za zaidi ya saa moja hazihesabiwi',()=>{
    const h=[
      new Date(sasa-61*60*1000).toISOString(),
      new Date(sasa-70*60*1000).toISOString(),
      new Date(sasa-80*60*1000).toISOString(),
      new Date(sasa-90*60*1000).toISOString(),
    ];
    expect(anawezaKutuma(h,sasa).ok).toBe(true);
  });

  it('kikomo ni tatu, si zaidi',()=>{
    expect(KIKOMO_CHA_SAA).toBe(3);
  });

  it('haivunjiki kwa tarehe mbovu',()=>{
    expect(anawezaKutuma(['si-tarehe',null,undefined],sasa).ok).toBe(true);
  });
});

describe('code bado hai?',()=>{
  const sasa=Date.parse('2026-12-28T10:00:00Z');
  const nzuri={expires_at:new Date(sasa+5*60*1000).toISOString(),attempts:0,used_at:null};

  it('nzuri inapita',()=>{
    expect(codeHai(nzuri,sasa).ok).toBe(true);
  });
  it('iliyoisha inakataliwa',()=>{
    expect(codeHai({...nzuri,expires_at:new Date(sasa-1000).toISOString()},sasa))
      .toEqual({ok:false,sababu:'imeisha'});
  });
  it('iliyotumika haitumiki tena',()=>{
    expect(codeHai({...nzuri,used_at:new Date(sasa).toISOString()},sasa))
      .toEqual({ok:false,sababu:'imetumika'});
  });
  it('majaribio yakiisha inakufa',()=>{
    expect(codeHai({...nzuri,attempts:MAJARIBIO_MAX},sasa))
      .toEqual({ok:false,sababu:'majaribio'});
    expect(codeHai({...nzuri,attempts:MAJARIBIO_MAX-1},sasa).ok).toBe(true);
  });
  it('isiyokuwepo inakataliwa',()=>{
    expect(codeHai(null,sasa).ok).toBe(false);
  });
  it('tarehe mbovu inahesabiwa kama imeisha',()=>{
    expect(codeHai({...nzuri,expires_at:'takataka'},sasa).sababu).toBe('imeisha');
  });
});

describe('tiketi bado hai?',()=>{
  const sasa=Date.parse('2026-12-28T10:00:00Z');
  const nzuri={tiketi_expires_at:new Date(sasa+60*1000).toISOString(),tiketi_used_at:null};

  it('nzuri inapita',()=>expect(tiketiHai(nzuri,sasa).ok).toBe(true));
  it('iliyotumika inakataliwa',()=>
    expect(tiketiHai({...nzuri,tiketi_used_at:new Date(sasa).toISOString()},sasa).ok).toBe(false));
  it('iliyoisha inakataliwa',()=>
    expect(tiketiHai({...nzuri,tiketi_expires_at:new Date(sasa-1).toISOString()},sasa).ok).toBe(false));
});
