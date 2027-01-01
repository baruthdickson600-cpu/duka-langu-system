import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useLugha } from '../context/LughaContext';
import { kaguaBarcode, sanifishaBarcode } from '../utils/pharmacy';
import { mlioWaDhahabu } from '../utils/sauti';

// ============================================================
// Kiskana — kusoma barcode kwa kamera ya simu
//
// MAAMUZI MATATU:
//
// 1. MAKTABA INAPAKIWA PALE TU INAPOHITAJIKA.
//    html5-qrcode ni 367KB. Wauzaji wengi hawatumii kamera
//    kabisa — wanaandika jina. Kuipakia kwenye bundle kuu
//    kungewafanya wote wasubiri kitu wasichokitumia, na kwenye
//    mtandao wa Tanzania hiyo ni sekunde za kweli.
//
// 2. KAMERA INAZIMWA KWA LAZIMA.
//    Kamera ikibaki wazi, taa inabaki inawaka na betri inaisha.
//    `stop()` inaitwa kwenye kufunga NA kwenye unmount.
//
// 3. MDOMO WA KUANDIKA UPO DAIMA.
//    Kamera inaweza kukataliwa, kukosekana, au barcode
//    ikachakaa. Bila njia ya kuandika kwa mkono, mtu angekwama
//    kabisa. Sanduku la kuandika lipo chini, wakati wote.
// ============================================================

const KITAMBULISHO = 'dl-kiskana-eneo';

export default function Kiskana({ wazi, funga, soma, ruhusuKuandika = true }) {
  const { t } = useLugha();
  const [hali, setHali] = useState('inaanza');   // inaanza | tayari | kosa | haipo
  const [ujumbe, setUjumbe] = useState('');
  const [mkono, setMkono] = useState('');
  const [kosaLaMkono, setKosaLaMkono] = useState('');
  const kisomaji = useRef(null);
  const imeshasoma = useRef(false);

  // Funga kwa Esc
  useEffect(() => {
    if (!wazi) return;
    const k = (e) => { if (e.key === 'Escape') funga?.(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [wazi, funga]);

  const zima = useCallback(async () => {
    const k = kisomaji.current;
    kisomaji.current = null;
    if (!k) return;
    try { await k.stop(); } catch { /* ilikwisha simama */ }
    try { k.clear(); } catch { /* hakuna kitu cha kusafisha */ }
  }, []);

  const ilipatikana = useCallback((maandishi) => {
    // Scanner inaweza kusoma barcode ile ile mara kadhaa kwa
    // sekunde moja. Tunakubali ya kwanza pekee.
    if (imeshasoma.current) return;
    imeshasoma.current = true;
    try { mlioWaDhahabu(); } catch { /* sauti si lazima */ }
    zima();
    soma?.(sanifishaBarcode(maandishi));
  }, [soma, zima]);

  useEffect(() => {
    if (!wazi) { zima(); return; }

    imeshasoma.current = false;
    setHali('inaanza');
    setUjumbe('');
    let imefutwa = false;

    (async () => {
      try {
        const lib = await import('html5-qrcode');
        if (imefutwa) return;

        const { Html5Qrcode, Html5QrcodeSupportedFormats } = lib;
        const aina = [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.QR_CODE,
        ].filter(x => x !== undefined);

        const k = new Html5Qrcode(KITAMBULISHO, { formatsToSupport: aina, verbose: false });
        kisomaji.current = k;

        await k.start(
          { facingMode: 'environment' },          // kamera ya nyuma
          { fps: 10, qrbox: { width: 260, height: 160 }, aspectRatio: 1.4 },
          ilipatikana,
          () => { /* kila frame isiyo na barcode — si kosa */ }
        );
        if (imefutwa) { zima(); return; }
        setHali('tayari');
      } catch (e) {
        if (imefutwa) return;
        const m = String(e?.message || e || '');
        if (/permission|denied|NotAllowed/i.test(m)) {
          setHali('kosa');
          setUjumbe(t('Umekataa ruhusa ya kamera. Ifungue kwenye mipangilio ya kivinjari, au andika namba kwa mkono hapa chini.'));
        } else if (/NotFound|no camera|NotReadable|device/i.test(m)) {
          setHali('haipo');
          setUjumbe(t('Hakuna kamera kwenye kifaa hiki. Andika namba ya barcode kwa mkono.'));
        } else if (/secure|https/i.test(m)) {
          setHali('kosa');
          setUjumbe(t('Kamera inahitaji muunganisho salama (https).'));
        } else {
          setHali('kosa');
          setUjumbe(t('Kamera haikufunguka. Andika namba kwa mkono hapa chini.'));
        }
      }
    })();

    return () => { imefutwa = true; zima(); };
  }, [wazi, ilipatikana, zima, t]);

  const tumaMkono = (e) => {
    e?.preventDefault?.();
    const r = kaguaBarcode(mkono);
    if (!r.sawa) {
      setKosaLaMkono(
        r.sababu === 'urefu' ? t('Barcode ina tarakimu 8, 12, 13 au 14. Hesabu tena.')
        : r.sababu === 'ukaguzi' ? t('Namba haiendani — kuna tarakimu iliyokosewa. Iangalie tena.')
        : t('Andika namba ya barcode.')
      );
      return;
    }
    setKosaLaMkono('');
    soma?.(r.code);
  };

  if (!wazi) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) funga?.(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(10,20,15,.72)', zIndex: 4000,
               display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div style={{ background: '#fff', borderRadius: 18, width: '100%', maxWidth: 420,
                    overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,.35)' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '14px 16px', borderBottom: '1px solid #E6F2EC' }}>
          <strong style={{ fontSize: 15, color: '#17231D' }}>{t('Piga barcode')}</strong>
          <button
            onClick={funga}
            aria-label={t('Funga')}
            style={{ border: 0, background: '#F6F8F7', width: 32, height: 32, borderRadius: 16,
                     cursor: 'pointer', fontSize: 18, lineHeight: 1, color: '#5C6A62' }}
          >×</button>
        </div>

        {/* Eneo la kamera lipo DAIMA kwenye DOM: maktaba inahitaji
            kipengele kilichopo kabla ya start(). */}
        <div style={{ background: '#17231D', position: 'relative', minHeight: 230 }}>
          <div id={KITAMBULISHO} style={{ width: '100%' }} />

          {hali === 'inaanza' && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                          justifyContent: 'center', color: '#D6E2DB', fontSize: 13 }}>
              {t('Inafungua kamera…')}
            </div>
          )}

          {(hali === 'kosa' || hali === 'haipo') && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                          justifyContent: 'center', padding: 22, textAlign: 'center',
                          color: '#D6E2DB', fontSize: 13, lineHeight: 1.6 }}>
              <div>
                <div style={{ fontSize: 30, marginBottom: 8 }}>📷</div>
                {ujumbe}
              </div>
            </div>
          )}

          {hali === 'tayari' && (
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 8, textAlign: 'center',
                          color: '#D6E2DB', fontSize: 12 }}>
              {t('Weka barcode ndani ya mstari')}
            </div>
          )}
        </div>

        {ruhusuKuandika && (
          <form onSubmit={tumaMkono} style={{ padding: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600,
                            color: '#5C6A62', marginBottom: 6 }}>
              {t('Au andika namba ya barcode')}
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={mkono}
                onChange={(e) => { setMkono(e.target.value); setKosaLaMkono(''); }}
                inputMode="numeric"
                autoComplete="off"
                placeholder="4006381333931"
                style={{ flex: 1, padding: '10px 12px', borderRadius: 10,
                         border: `1px solid ${kosaLaMkono ? '#C2412D' : '#D6E2DB'}`,
                         fontSize: 14, fontVariantNumeric: 'tabular-nums' }}
              />
              <button
                type="submit"
                style={{ border: 0, background: '#0A6E47', color: '#fff', borderRadius: 10,
                         padding: '10px 18px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
              >{t('Tafuta')}</button>
            </div>
            {kosaLaMkono && (
              <div style={{ color: '#C2412D', fontSize: 12, marginTop: 6 }}>{kosaLaMkono}</div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
