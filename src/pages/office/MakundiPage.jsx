// ============================================================
// MakundiPage.jsx — makundi ya bidhaa na onyo la kuisha muda
//
// Hesabu zote ziko src/utils/makundi.js (majaribio 42).
//
// KWA NINI ONYO KABLA, SI BAADA:
//   Mfumo ulikuwa unaonyesha mstari mwekundu bidhaa ILIPOKWISHA
//   kuisha — wakati hasara imeshatokea. Dawa inayoisha baada ya
//   siku 60 bado inaweza kuuzwa, kupunguzwa bei, au kurudishwa
//   kwa msambazaji. Iliyoisha ni hasara kamili.
// ============================================================
import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useLugha } from '../../context/LughaContext';
import { fmtMoney } from '../../utils/helpers';
import {
  onyoLaKuisha, muhtasariWaBidhaa, pangaFEFO, haliYaKundi, sikuHadiKuisha, HALI,
} from '../../utils/makundi';

const K = {
  kijani: '#0A6E47', kijaniIvu: '#06502F', dhahabu: '#F2B705',
  nyeusi: '#17231D', kijivu: '#5C6A62', laini: '#F6F8F7',
  mstari: '#D6E2DB', kijaniLaini: '#E6F2EC', nyekundu: '#C2412D',
};

export default function MakundiPage() {
  const { t } = useLugha();
  const { products = [], makundi = [], currency, ongezaKundi, futaKundi, biz } = useApp();
  const cur = currency || 'TZS';
  const fm = n => fmtMoney(n, cur);

  const [kichujio, setKichujio] = useState('yote');   // yote | imeisha | siku30 | siku90
  const [tafuta, setTafuta] = useState('');
  const [fomu, setFomu] = useState(null);             // { product_id } au null

  const onyo = useMemo(() => onyoLaKuisha({ bidhaa: products, makundi }), [products, makundi]);

  const safu = useMemo(() => {
    const neno = tafuta.trim().toLowerCase();
    return onyo.safu.filter(x => {
      if (kichujio === 'imeisha' && x.hali.id !== 'imeisha') return false;
      if (kichujio === 'siku30' && !(x.siku >= 0 && x.siku <= 30)) return false;
      if (kichujio === 'siku90' && !(x.siku >= 0 && x.siku <= 90)) return false;
      if (!neno) return true;
      return [x.jina, x.batch_no].some(v => String(v || '').toLowerCase().includes(neno));
    });
  }, [onyo, kichujio, tafuta]);

  const bidhaaZenyeMakundi = useMemo(() => {
    const ids = new Set(makundi.map(k => String(k.product_id)));
    return products.filter(p => ids.has(String(p.id)));
  }, [products, makundi]);

  return (
    <div style={{ padding: '18px 16px 40px', fontFamily: 'Inter,system-ui,sans-serif' }}>
      {/* kichwa */}
      <div style={{
        background: `linear-gradient(135deg,${K.kijaniIvu},${K.kijani})`,
        borderRadius: 18, padding: '22px 24px', color: '#fff', marginBottom: 16,
      }}>
        <div style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: 2, color: K.dhahabu, marginBottom: 7 }}>
          {t('MAKUNDI NA MUDA WA KUISHA')}
        </div>
        <h1 style={{ fontSize: 'clamp(21px,2.6vw,28px)', fontWeight: 900, margin: '0 0 6px', letterSpacing: -0.7 }}>
          {t('Nini kinaisha, na lini')}
        </h1>
        <p style={{ fontSize: 13.5, opacity: 0.82, margin: 0, lineHeight: 1.6 }}>
          {t('Bidhaa ile ile inaweza kuwa na makundi yenye tarehe tofauti. Linaloisha kwanza linauzwa kwanza.')}
        </p>
      </div>

      {/* hesabu */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(190px,100%),1fr))',
        gap: 12, marginBottom: 16,
      }}>
        {[
          [t('Makundi yaliyoisha'), onyo.zilizoisha, onyo.zilizoisha ? K.nyekundu : K.kijivu],
          [t('Hasara iliyoshatokea'), fm(onyo.thamaniIliyoisha), onyo.zilizoisha ? K.nyekundu : K.kijivu],
          [t('Yanayoisha ndani ya siku 90'), onyo.zinazokaribia, onyo.zinazokaribia ? '#B45309' : K.kijani],
          [t('Thamani iliyo hatarini'), fm(onyo.thamaniInayokaribia), onyo.zinazokaribia ? '#B45309' : K.kijani],
        ].map(([lab, v, rangi], i) => (
          <div key={i} style={{
            background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 14, padding: '16px 18px',
          }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: rangi, letterSpacing: -0.8 }}>{v}</div>
            <div style={{ fontSize: 12, color: K.kijivu, fontWeight: 600, marginTop: 3, lineHeight: 1.35 }}>{lab}</div>
          </div>
        ))}
      </div>

      {/* vidhibiti */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
        <input value={tafuta} onChange={e => setTafuta(e.target.value)}
          placeholder={t('Tafuta bidhaa au namba ya kundi…')}
          style={{
            flex: '1 1 220px', minWidth: 170, padding: '10px 14px', borderRadius: 11,
            border: `1px solid ${K.mstari}`, fontSize: 13.5, outline: 'none', fontFamily: 'inherit',
          }} />
        {[['yote', t('Makundi yote')], ['imeisha', t('Zimeisha')],
          ['siku30', t('Siku 30')], ['siku90', t('Siku 90')]].map(([id, lab]) => (
          <button key={id} onClick={() => setKichujio(id)} style={{
            padding: '9px 15px', borderRadius: 30, cursor: 'pointer', fontWeight: 800, fontSize: 12.5,
            border: `1.5px solid ${kichujio === id ? K.kijani : K.mstari}`,
            background: kichujio === id ? K.kijani : '#fff',
            color: kichujio === id ? '#fff' : K.kijivu, fontFamily: 'inherit',
          }}>{lab}</button>
        ))}
        <button onClick={() => setFomu({ product_id: '' })} style={{
          padding: '9px 16px', borderRadius: 11, border: 'none', cursor: 'pointer',
          fontWeight: 900, fontSize: 12.5, background: K.dhahabu, color: K.nyeusi, fontFamily: 'inherit',
        }}>+ {t('Ongeza Kundi')}</button>
      </div>

      {/* onyo */}
      {!safu.length ? (
        <div style={{
          background: '#fff', border: `1px dashed ${K.mstari}`, borderRadius: 16,
          padding: '44px 20px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: K.nyeusi, marginBottom: 6 }}>
            {makundi.length
              ? t('Hakuna kundi linaloisha ndani ya siku 90')
              : t('Bado hakuna makundi')}
          </div>
          <div style={{ fontSize: 13, color: K.kijivu, lineHeight: 1.6 }}>
            {makundi.length
              ? t('Hii ni habari njema.')
              : t('Bonyeza "Ongeza Kundi" kuanza kurekodi tarehe za kuisha.')}
          </div>
        </div>
      ) : (
        <div style={{ background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
              <thead>
                <tr style={{ background: K.laini }}>
                  {[t('Jina la bidhaa'), t('Kundi'), t('Inaisha'), t('Zimebaki'),
                    t('Kiasi'), t('Thamani ya hasara'), ''].map((h, i) => (
                    <th key={i} style={{
                      textAlign: i === 0 || i === 1 ? 'left' : i === 6 ? 'right' : 'center',
                      padding: '12px', fontSize: 11, fontWeight: 900, letterSpacing: .7,
                      color: K.kijivu, whiteSpace: 'nowrap', borderBottom: `1px solid ${K.mstari}`,
                    }}>{h.toUpperCase()}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {safu.map(x => (
                  <tr key={x.batch_id} style={{ borderBottom: `1px solid ${K.laini}` }}>
                    <td style={{ padding: '12px', fontSize: 13.5, fontWeight: 800, color: K.nyeusi }}>{x.jina}</td>
                    <td style={{
                      padding: '12px', fontSize: 12.5, color: x.batch_no ? K.kijivu : '#C9D6CE',
                      fontFamily: x.batch_no ? 'ui-monospace,Menlo,monospace' : 'inherit',
                    }}>{x.batch_no || t('(hakuna namba)')}</td>
                    <td style={{ padding: '12px', textAlign: 'center', fontSize: 12.5, color: K.kijivu, whiteSpace: 'nowrap' }}>
                      {x.expiry_date}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span style={{
                        background: x.hali.rangi + '1A', color: x.hali.rangi,
                        fontSize: 12, fontWeight: 900, padding: '4px 11px', borderRadius: 20, whiteSpace: 'nowrap',
                      }}>
                        {x.siku < 0
                          ? t('imeisha siku {n}', { n: Math.abs(x.siku) })
                          : x.siku === 0 ? t('inaisha leo') : t('siku {n}', { n: x.siku })}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center', fontSize: 13.5, fontWeight: 800, color: K.nyeusi }}>
                      {x.kiasi} <span style={{ fontSize: 11, color: '#98A2B3', fontWeight: 600 }}>{x.kipimo}</span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center', fontSize: 13, fontWeight: 800, color: x.hali.rangi }}>
                      {fm(x.thamani)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button onClick={() => {
                        if (window.confirm(t('Ondoa kundi hili? Stock itapunguzwa kwa {n}.', { n: x.kiasi })))
                          futaKundi(x.batch_id);
                      }} style={{
                        background: '#FBECE9', border: 'none', borderRadius: 8, padding: '5px 11px',
                        color: K.nyekundu, cursor: 'pointer', fontSize: 11.5, fontWeight: 800, fontFamily: 'inherit',
                      }}>{t('Ondoa')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{
            padding: '11px 14px', background: K.laini, fontSize: 11.5,
            color: K.kijivu, borderTop: `1px solid ${K.mstari}`, lineHeight: 1.6,
          }}>
            {t('Thamani inatumia bei ya kununua — ndiyo hasara halisi, si bei ya kuuza.')}
          </div>
        </div>
      )}

      {/* makundi yote ya kila bidhaa */}
      {!!bidhaaZenyeMakundi.length && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 900, color: K.kijivu, letterSpacing: .8, marginBottom: 10 }}>
            {t('MAKUNDI YOTE').toUpperCase()}
          </div>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(300px,100%),1fr))', gap: 12,
          }}>
            {bidhaaZenyeMakundi.map(p => {
              const yake = makundi.filter(k => String(k.product_id) === String(p.id));
              const m = muhtasariWaBidhaa({ makundi: yake });
              return (
                <div key={p.id} style={{
                  background: '#fff', border: `1px solid ${K.mstari}`,
                  borderLeft: `3px solid ${m.hali.rangi}`, borderRadius: 13, padding: '13px 15px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: K.nyeusi }}>{p.name}</div>
                    <button onClick={() => setFomu({ product_id: p.id })} style={{
                      background: K.kijaniLaini, border: 'none', borderRadius: 8, padding: '4px 10px',
                      color: K.kijani, cursor: 'pointer', fontSize: 11, fontWeight: 800, fontFamily: 'inherit',
                    }}>+ {t('Kundi')}</button>
                  </div>
                  <div style={{ fontSize: 11.5, color: K.kijivu, marginTop: 3 }}>
                    {t('Jumla {n}', { n: m.jumla })} {p.unit || ''}
                    {m.zilizoisha > 0 && ` · ${t('{n} zimeisha', { n: m.zilizoisha })}`}
                  </div>
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {pangaFEFO(yake).map(k => {
                      const h = haliYaKundi(k.expiry_date);
                      const n = sikuHadiKuisha(k.expiry_date);
                      return (
                        <div key={k.id} style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          gap: 8, fontSize: 12, padding: '6px 9px', borderRadius: 8, background: K.laini,
                        }}>
                          <span style={{ fontFamily: 'ui-monospace,Menlo,monospace', color: K.kijivu }}>
                            {k.batch_no || '—'}
                          </span>
                          <span style={{ color: h.rangi, fontWeight: 800, whiteSpace: 'nowrap' }}>
                            {k.expiry_date || t('hakuna tarehe')}
                            {n !== null && ` · ${n < 0 ? t('imeisha') : t('siku {n}', { n })}`}
                          </span>
                          <b style={{ color: K.nyeusi }}>{k.quantity}</b>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {fomu && <FomuYaKundi awali={fomu} products={products} onFunga={() => setFomu(null)}
                 onHifadhi={async k => { await ongezaKundi(k); setFomu(null); }} t={t} />}
    </div>
  );
}

// ---------- fomu ----------
function FomuYaKundi({ awali, products, onFunga, onHifadhi, t }) {
  const [f, setF] = useState({
    product_id: awali.product_id || '',
    batch_no: '', expiry_date: '', quantity: '',
    buy_price: '', manufacturer: '', note: '',
  });
  const [busy, setBusy] = useState(false);
  const [kosa, setKosa] = useState('');

  const siku = f.expiry_date ? sikuHadiKuisha(f.expiry_date) : null;
  const hali = f.expiry_date ? haliYaKundi(f.expiry_date) : null;

  const hifadhi = async () => {
    if (!f.product_id) return setKosa(t('Chagua bidhaa.'));
    const n = Number(f.quantity);
    if (!isFinite(n) || n <= 0) return setKosa(t('Weka idadi sahihi.'));
    setBusy(true); setKosa('');
    try { await onHifadhi({ ...f, quantity: n, buy_price: f.buy_price === '' ? null : Number(f.buy_price) }); }
    catch (e) { setKosa(e?.message || t('Imeshindikana kuhifadhi.')); setBusy(false); }
  };

  const Ingizo = ({ lebo, ...p }) => (
    <label style={{ display: 'block', marginBottom: 11 }}>
      <span style={{ fontSize: 11.5, fontWeight: 800, color: K.kijivu, display: 'block', marginBottom: 5 }}>{lebo}</span>
      <input {...p} style={{
        width: '100%', padding: '11px 13px', borderRadius: 10, border: `1px solid ${K.mstari}`,
        fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
      }} />
    </label>
  );

  return (
    <div onClick={onFunga} style={{
      position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(2,26,15,.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#fff', borderRadius: 20, width: '100%', maxWidth: 430,
        maxHeight: '90vh', overflowY: 'auto', padding: '22px 22px 24px',
        fontFamily: 'Inter,system-ui,sans-serif',
      }}>
        <div style={{ fontSize: 17, fontWeight: 900, color: K.nyeusi, marginBottom: 4 }}>
          {t('Ongeza Kundi')}
        </div>
        <div style={{ fontSize: 12.5, color: K.kijivu, marginBottom: 16, lineHeight: 1.6 }}>
          {t('Kundi ni stock iliyoingia kwa pamoja, yenye tarehe moja ya kuisha.')}
        </div>

        <label style={{ display: 'block', marginBottom: 11 }}>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: K.kijivu, display: 'block', marginBottom: 5 }}>
            {t('Jina la bidhaa')} *
          </span>
          <select value={f.product_id} onChange={e => setF({ ...f, product_id: e.target.value })}
            style={{
              width: '100%', padding: '11px 13px', borderRadius: 10, border: `1px solid ${K.mstari}`,
              fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', background: '#fff',
            }}>
            <option value="">{t('Chagua…')}</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>

        <Ingizo lebo={`${t('Idadi ya kundi')} *`} type="number" inputMode="numeric" value={f.quantity}
          onChange={e => setF({ ...f, quantity: e.target.value })} placeholder="100" />

        <Ingizo lebo={t('Namba ya kundi (batch)')} value={f.batch_no}
          onChange={e => setF({ ...f, batch_no: e.target.value })} placeholder={t('Mf: A2024-118')} />

        <Ingizo lebo={t('Tarehe ya kuisha')} type="date" value={f.expiry_date}
          onChange={e => setF({ ...f, expiry_date: e.target.value })} />

        {hali && (
          <div style={{
            background: hali.rangi + '14', border: `1px solid ${hali.rangi}44`, borderRadius: 10,
            padding: '10px 13px', fontSize: 12.5, color: hali.rangi, fontWeight: 800,
            marginTop: -4, marginBottom: 12, lineHeight: 1.5,
          }}>
            {siku < 0
              ? t('⚠️ Tarehe hii imeshapita kwa siku {n}.', { n: Math.abs(siku) })
              : t('Inaisha baada ya siku {n}.', { n: siku })}
          </div>
        )}

        <Ingizo lebo={t('Bei ya kununua (kila kimoja)')} type="number" inputMode="numeric"
          value={f.buy_price} onChange={e => setF({ ...f, buy_price: e.target.value })} placeholder="50" />

        <Ingizo lebo={t('Mtengenezaji')} value={f.manufacturer}
          onChange={e => setF({ ...f, manufacturer: e.target.value })} />

        {kosa && (
          <div style={{
            background: '#FBECE9', color: '#B91C1C', padding: '10px 13px', borderRadius: 10,
            fontSize: 12.5, marginBottom: 12, lineHeight: 1.5,
          }}>{kosa}</div>
        )}

        <div style={{ display: 'flex', gap: 9 }}>
          <button onClick={onFunga} style={{
            flex: 1, padding: 13, borderRadius: 12, border: `1px solid ${K.mstari}`,
            background: '#fff', color: K.kijivu, fontWeight: 800, fontSize: 14,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>{t('Ghairi')}</button>
          <button onClick={hifadhi} disabled={busy} style={{
            flex: 2, padding: 13, borderRadius: 12, border: 'none',
            background: busy ? '#C9D6CE' : `linear-gradient(135deg,${K.kijani},${K.kijaniIvu})`,
            color: '#fff', fontWeight: 900, fontSize: 14,
            cursor: busy ? 'default' : 'pointer', fontFamily: 'inherit',
          }}>{busy ? t('Inahifadhi…') : t('Hifadhi Kundi')}</button>
        </div>
      </div>
    </div>
  );
}
