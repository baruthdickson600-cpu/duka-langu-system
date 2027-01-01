import { describe, it, expect } from 'vitest';
import {
  sanifishaBarcode, kaguaBarcode, tafutaKwaBarcode, barcodeImeshatumika,
  niPharmacy, safuZaDawa, jinaKamiliLaDawa, onyoLaKuuza,
  VIPIMO_VYA_DAWA, MAUMBO_YA_DAWA,
} from './pharmacy.js';

// Barcode halisi zenye tarakimu sahihi ya ukaguzi
const HALALI = {
  'EAN-13': ['4006381333931', '9780201379624', '5901234123457'],
  'EAN-8':  ['96385074'],
  'UPC-A':  ['036000291452'],
};

describe('sanifishaBarcode', () => {
  it('inaondoa nafasi na vistari', () => {
    expect(sanifishaBarcode('400 638-1333931')).toBe('4006381333931');
  });
  it('inaondoa herufi', () => {
    expect(sanifishaBarcode('EAN 4006381333931')).toBe('4006381333931');
  });
  it('tupu inabaki tupu', () => {
    expect(sanifishaBarcode('')).toBe('');
    expect(sanifishaBarcode(null)).toBe('');
    expect(sanifishaBarcode(undefined)).toBe('');
  });
});

describe('kaguaBarcode — halali', () => {
  for (const [aina, orodha] of Object.entries(HALALI)) {
    for (const code of orodha) {
      it(`${code} ni ${aina}`, () => {
        const r = kaguaBarcode(code);
        expect(r.sawa).toBe(true);
        expect(r.aina).toBe(aina);
      });
    }
  }

  it('nafasi hazizuii', () => {
    expect(kaguaBarcode('400 6381 333931').sawa).toBe(true);
  });
});

describe('kaguaBarcode — mbovu', () => {
  it('tarakimu moja ikikosewa, inashikwa', () => {
    // 4006381333931 -> badilisha tarakimu ya tano
    expect(kaguaBarcode('4006481333931').sawa).toBe(false);
    expect(kaguaBarcode('4006481333931').sababu).toBe('ukaguzi');
  });

  it('tarakimu mbili zikibadilishana, inashikwa', () => {
    expect(kaguaBarcode('4006381333913').sawa).toBe(false);
  });

  it('urefu usio sahihi', () => {
    expect(kaguaBarcode('12345').sababu).toBe('urefu');
    expect(kaguaBarcode('123456789012345678').sababu).toBe('urefu');
  });

  it('tupu', () => {
    expect(kaguaBarcode('').sababu).toBe('tupu');
    expect(kaguaBarcode(null).sababu).toBe('tupu');
  });

  it('herufi pekee ni tupu baada ya kusanifisha', () => {
    expect(kaguaBarcode('abcdefghijklm').sababu).toBe('tupu');
  });

  it('haitoi aina kwa mbovu', () => {
    expect(kaguaBarcode('4006481333931').aina).toBeNull();
  });
});

describe('tafutaKwaBarcode', () => {
  const bidhaa = [
    { id: 'p1', name: 'Paracetamol', barcode: '4006381333931' },
    { id: 'p2', name: 'Amoxil 4006381333931 mg', barcode: '' },   // namba ndani ya jina
    { id: 'p3', name: 'Sabuni', barcode: '96385074' },
    { id: 'p4', name: 'Bila barcode' },
  ];

  it('inapata kwa barcode halisi', () => {
    expect(tafutaKwaBarcode(bidhaa, '4006381333931').id).toBe('p1');
  });

  it('HAIPATI kwa namba iliyomo kwenye jina', () => {
    // Ikilinganisha majina, 'p2' ingepatikana — si sahihi.
    const r = tafutaKwaBarcode(bidhaa, '4006381333931');
    expect(r.id).not.toBe('p2');
  });

  it('nafasi kwenye utafutaji hazizuii', () => {
    expect(tafutaKwaBarcode(bidhaa, '4006 3813 33931').id).toBe('p1');
  });

  it('isiyopo inarudisha null', () => {
    expect(tafutaKwaBarcode(bidhaa, '5901234123457')).toBeNull();
  });

  it('tupu inarudisha null', () => {
    expect(tafutaKwaBarcode(bidhaa, '')).toBeNull();
    expect(tafutaKwaBarcode([], '4006381333931')).toBeNull();
  });

  it('bidhaa isiyo na barcode hailinganishwi na tupu', () => {
    expect(tafutaKwaBarcode(bidhaa, null)).toBeNull();
  });
});

describe('barcodeImeshatumika', () => {
  const bidhaa = [
    { id: 'p1', name: 'Paracetamol', barcode: '4006381333931' },
    { id: 'p2', name: 'Sabuni', barcode: '96385074' },
  ];

  it('inashika barcode inayorudiwa', () => {
    expect(barcodeImeshatumika(bidhaa, '4006381333931').id).toBe('p1');
  });

  it('bidhaa ikijihariri yenyewe, haijizuii', () => {
    // Bila hii, mtu asingeweza kuhifadhi bidhaa yake mwenyewe tena.
    expect(barcodeImeshatumika(bidhaa, '4006381333931', 'p1')).toBeNull();
  });

  it('barcode mpya ni huru', () => {
    expect(barcodeImeshatumika(bidhaa, '5901234123457')).toBeNull();
  });
});

describe('niPharmacy', () => {
  it('pharmacy ndiyo pekee', () => {
    expect(niPharmacy('pharmacy')).toBe(true);
    expect(niPharmacy('PHARMACY')).toBe(true);
  });
  it('nyingine hapana', () => {
    for (const x of ['retail', 'agrovet', 'hardware', null, '']) {
      expect(niPharmacy(x)).toBe(false);
    }
  });
});

describe('safuZaDawa', () => {
  it('pharmacy inapata safu nne', () => {
    expect(safuZaDawa('pharmacy')).toEqual(
      ['strength', 'dosage_form', 'requires_prescription', 'is_controlled']);
  });
  it('duka la kawaida halipati yoyote', () => {
    expect(safuZaDawa('retail')).toEqual([]);
  });
});

describe('jinaKamiliLaDawa', () => {
  it('jina, nguvu na umbo', () => {
    expect(jinaKamiliLaDawa({ name: 'Amoxicillin', strength: '250mg', dosage_form: 'kapsuli' }))
      .toBe('Amoxicillin 250mg (kapsuli)');
  });
  it('bila umbo', () => {
    expect(jinaKamiliLaDawa({ name: 'Amoxicillin', strength: '250mg' }))
      .toBe('Amoxicillin 250mg');
  });
  it('jina pekee', () => {
    expect(jinaKamiliLaDawa({ name: 'Sabuni' })).toBe('Sabuni');
  });
  it('tupu haianguki', () => {
    expect(jinaKamiliLaDawa(null)).toBe('');
    expect(jinaKamiliLaDawa({})).toBe('');
  });
  it('nafasi za ziada zinaondolewa', () => {
    expect(jinaKamiliLaDawa({ name: '  Amoxicillin  ', strength: ' 250mg ' }))
      .toBe('Amoxicillin 250mg');
  });
});

describe('onyoLaKuuza', () => {
  it('dawa inayodhibitiwa inaonya', () => {
    const z = onyoLaKuuza({ is_controlled: true });
    expect(z).toHaveLength(1);
    expect(z[0].aina).toBe('controlled');
  });
  it('dawa ya agizo inaonya', () => {
    expect(onyoLaKuuza({ requires_prescription: true })[0].aina).toBe('prescription');
  });
  it('zote mbili zinaonya mara mbili', () => {
    expect(onyoLaKuuza({ is_controlled: true, requires_prescription: true })).toHaveLength(2);
  });
  it('bidhaa ya kawaida haina onyo', () => {
    expect(onyoLaKuuza({ name: 'Sabuni' })).toEqual([]);
    expect(onyoLaKuuza(null)).toEqual([]);
  });
});

describe('orodha za dawa', () => {
  it('kila kipimo kina value na label', () => {
    for (const v of VIPIMO_VYA_DAWA) {
      expect(v.value).toBeTruthy();
      expect(v.label).toBeTruthy();
    }
  });
  it('hakuna value inayojirudia', () => {
    const v = VIPIMO_VYA_DAWA.map(x => x.value);
    expect(new Set(v).size).toBe(v.length);
    const m = MAUMBO_YA_DAWA.map(x => x.value);
    expect(new Set(m).size).toBe(m.length);
  });
});
