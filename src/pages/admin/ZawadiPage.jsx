// ============================================================
// ZawadiPage.jsx — walioshinda zawadi ya siku 5 ya mwaka 2027
//
// Inasoma `businesses` moja kwa moja: safu `ofa_2027_at`
// (lini alichukua) na `ofa_2027_sms` (SMS ilifikaje).
//
// Hakuna jedwali jipya kwa makusudi — zawadi ni mara moja kwa
// duka, kwa hiyo safu mbili kwenye duka lenyewe zinatosha.
// Jedwali jipya lingekuwa na hatari ya kutoafikiana na ukweli.
// ============================================================
import React, { useState, useEffect, useMemo } from 'react';
import {useLugha} from '../../context/LughaContext';
import { supabase } from '../../config/supabase';

const K = {
  kijani: '#0A6E47', kijaniIvu: '#06502F', dhahabu: '#F2B705',
  nyeusi: '#17231D', kijivu: '#5C6A62', laini: '#F6F8F7',
  mstari: '#D6E2DB', kijaniLaini: '#E6F2EC', nyekundu: '#C2412D',
};

const tarehe = v => {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d)) return '—';
  return d.toLocaleString('sw-TZ', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
};

const sikuZilizobaki = b => {
  const mwisho = b.token_active && b.token_expiry ? b.token_expiry : b.trial_end;
  if (!mwisho) return 0;
  const d = Math.ceil((new Date(mwisho) - new Date()) / 86400000);
  return isFinite(d) ? Math.max(0, d) : 0;
};

const SMS_MAANA = {
  imetumwa: { t: 'Imetumwa', bg: '#E6F2EC', fg: '#06502F' },
  'hana-simu': { t: 'Hana simu', bg: '#FFF4E0', fg: '#8A5A00' },
  imeshindikana: { t: 'Imeshindikana', bg: '#FDEBE8', fg: '#8E2F20' },
  haijatumwa: { t: 'Haijatumwa', bg: '#F1F3F2', fg: '#5C6A62' },
};

export default function ZawadiPage() {
  const{t}=useLugha();
  const [safu, setSafu] = useState([]);
  const [hali, setHali] = useState('inapakia');  // inapakia | tayari | kosa
  const [kosa, setKosa] = useState('');
  const [tafuta, setTafuta] = useState('');
  const [chuja, setChuja] = useState('zote');    // zote | imetumwa | shida

  const pakua = async () => {
    setHali('inapakia'); setKosa('');
    const { data, error } = await supabase
      .from('businesses')
      .select('id,name,phone,email,ofa_2027_at,ofa_2027_sms,token_active,token_expiry,trial_end')
      .not('ofa_2027_at', 'is', null)
      .order('ofa_2027_at', { ascending: false });

    if (error) {
      // Safu bado haijaongezwa = ofa-2027.sql haijaendeshwa.
      const haipo = /ofa_2027/.test(error.message || '');
      setKosa(haipo
        ? 'Safu za ofa hazipo bado kwenye database. Endesha ofa-2027.sql kwenye Supabase.'
        : (error.message || t('Imeshindikana kusoma.')));
      setHali('kosa');
      return;
    }
    setSafu(Array.isArray(data) ? data : []);
    setHali('tayari');
  };

  useEffect(() => { pakua(); }, []);

  const zilizochujwa = useMemo(() => {
    const t = tafuta.trim().toLowerCase();
    return safu.filter(b => {
      if (chuja === 'imetumwa' && b.ofa_2027_sms !== 'imetumwa') return false;
      if (chuja === 'shida' && b.ofa_2027_sms === 'imetumwa') return false;
      if (!t) return true;
      return [b.name, b.phone, b.email].some(x => String(x || '').toLowerCase().includes(t));
    });
  }, [safu, tafuta, chuja]);

  const hesabu = useMemo(() => ({
    jumla: safu.length,
    smsZimetumwa: safu.filter(b => b.ofa_2027_sms === 'imetumwa').length,
    smsShida: safu.filter(b => b.ofa_2027_sms && b.ofa_2027_sms !== 'imetumwa').length,
    sikuZilizotolewa: safu.length * 5,
  }), [safu]);

  const pakuaCSV = () => {
    const vichwa = [t('Jina la duka'), t('Simu'), 'Email', 'Alichukua lini', 'SMS', t('Siku zilizobaki')];
    const mistari = zilizochujwa.map(b => [
      b.name || '', b.phone || '', b.email || '',
      tarehe(b.ofa_2027_at), SMS_MAANA[b.ofa_2027_sms]?.t || '—',
      sikuZilizobaki(b),
    ]);
    const kuzunguka = v => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [vichwa, ...mistari].map(r => r.map(kuzunguka).join(',')).join('\n');
    // BOM ili Excel isome herufi za Kiswahili vizuri
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `zawadi-2027-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div style={{ padding: '18px 16px 40px', fontFamily: 'Inter,system-ui,sans-serif' }}>
      {/* kichwa */}
      <div style={{
        background: `linear-gradient(135deg,${K.kijaniIvu},${K.kijani})`,
        borderRadius: 18, padding: '22px 24px', color: '#fff', marginBottom: 18,
      }}>
        <div style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: 2, color: K.dhahabu, marginBottom: 7 }}>{t('MWAKA MPYA 2027')}</div>
        <h1 style={{ fontSize: 'clamp(21px,2.6vw,28px)', fontWeight: 900, margin: '0 0 6px', letterSpacing: -0.7 }}>{t('Walioshinda zawadi ya siku 5')}</h1>
        <p style={{ fontSize: 13.5, opacity: 0.8, margin: 0, lineHeight: 1.6 }}>
          Maduka yaliyobonyeza &ldquo;Ingia kwenye duka langu&rdquo; kwenye skrini ya mwaka mpya.
          Kila duka linaweza kuchukua mara moja tu.
        </p>
      </div>

      {/* hesabu */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(160px,100%),1fr))',
        gap: 12, marginBottom: 18,
      }}>
        {[
          ['Maduka yaliyochukua', hesabu.jumla, K.kijani],
          [t('Siku zilizotolewa'), hesabu.sikuZilizotolewa, K.dhahabu],
          ['SMS zilizofika', hesabu.smsZimetumwa, K.kijani],
          ['SMS zenye shida', hesabu.smsShida, hesabu.smsShida ? K.nyekundu : K.kijivu],
        ].map(([l, n, rangi], i) => (
          <div key={i} style={{
            background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 14, padding: '16px 18px',
          }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: rangi, letterSpacing: -1 }}>{n}</div>
            <div style={{ fontSize: 12, color: K.kijivu, fontWeight: 600, marginTop: 2 }}>{l}</div>
          </div>
        ))}
      </div>

      {/* vidhibiti */}
      <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
        <input
          value={tafuta}
          onChange={e => setTafuta(e.target.value)}
          placeholder={t('Tafuta kwa jina, simu au email…')}
          style={{
            flex: '1 1 240px', minWidth: 180, padding: '10px 14px', borderRadius: 11,
            border: `1px solid ${K.mstari}`, fontSize: 13.5, outline: 'none',
          }}
        />
        {[['zote', 'Zote'], ['imetumwa', 'SMS imefika'], ['shida', 'SMS yenye shida']].map(([id, l]) => (
          <button key={id} onClick={() => setChuja(id)} style={{
            padding: '9px 15px', borderRadius: 30, cursor: 'pointer', fontWeight: 800, fontSize: 12.5,
            border: `1.5px solid ${chuja === id ? K.kijani : K.mstari}`,
            background: chuja === id ? K.kijani : '#fff',
            color: chuja === id ? '#fff' : K.kijivu,
          }}>{l}</button>
        ))}
        <button onClick={pakua} style={{
          padding: '9px 15px', borderRadius: 11, cursor: 'pointer', fontWeight: 800, fontSize: 12.5,
          border: `1px solid ${K.mstari}`, background: '#fff', color: K.nyeusi,
        }}>↻ Onyesha upya</button>
        <button onClick={pakuaCSV} disabled={!zilizochujwa.length} style={{
          padding: '9px 15px', borderRadius: 11, fontWeight: 800, fontSize: 12.5, border: 'none',
          cursor: zilizochujwa.length ? 'pointer' : 'not-allowed',
          background: zilizochujwa.length ? K.dhahabu : K.laini,
          color: zilizochujwa.length ? K.nyeusi : '#98A2B3',
        }}>⬇ Pakua CSV</button>
      </div>

      {/* jedwali */}
      {hali === 'inapakia' && (
        <div style={{ padding: 40, textAlign: 'center', color: K.kijivu, fontSize: 14 }}>{t('Inapakia…')}</div>
      )}

      {hali === 'kosa' && (
        <div style={{
          background: '#FDEBE8', border: '1px solid #F3C4BC', borderRadius: 14,
          padding: '16px 18px', color: '#8E2F20', fontSize: 13.5, lineHeight: 1.6,
        }}>{kosa}</div>
      )}

      {hali === 'tayari' && !zilizochujwa.length && (
        <div style={{
          background: '#fff', border: `1px dashed ${K.mstari}`, borderRadius: 16,
          padding: '44px 20px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: K.nyeusi, marginBottom: 6 }}>
            {safu.length ? 'Hakuna linalolingana na utafutaji' : t('Bado hakuna aliyechukua zawadi')}
          </div>
          <div style={{ fontSize: 13, color: K.kijivu, lineHeight: 1.6 }}>
            {safu.length ? 'Jaribu kubadilisha utafutaji.'
              : 'Wateja wakianza kubonyeza kwenye skrini ya mwaka mpya, wataonekana hapa.'}
          </div>
        </div>
      )}

      {hali === 'tayari' && !!zilizochujwa.length && (
        <div style={{
          background: '#fff', border: `1px solid ${K.mstari}`,
          borderRadius: 16, overflow: 'hidden',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 660 }}>
              <thead>
                <tr style={{ background: K.laini }}>
                  {['#', t('Duka'), t('Simu'), 'Alichukua lini', 'SMS', t('Siku zilizobaki')].map((h, i) => (
                    <th key={i} style={{
                      textAlign: i >= 4 ? 'center' : 'left', padding: '12px 14px',
                      fontSize: 11.5, fontWeight: 900, letterSpacing: 0.8,
                      color: K.kijivu, whiteSpace: 'nowrap',
                      borderBottom: `1px solid ${K.mstari}`,
                    }}>{h.toUpperCase()}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {zilizochujwa.map((b, i) => {
                  const s = SMS_MAANA[b.ofa_2027_sms] || SMS_MAANA.haijatumwa;
                  const siku = sikuZilizobaki(b);
                  return (
                    <tr key={b.id} style={{ borderBottom: `1px solid ${K.laini}` }}>
                      <td style={{ padding: '12px 14px', fontSize: 12.5, color: '#98A2B3' }}>{i + 1}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontSize: 13.5, fontWeight: 800, color: K.nyeusi }}>{b.name || '—'}</div>
                        {b.email && <div style={{ fontSize: 11.5, color: '#98A2B3', marginTop: 1 }}>{b.email}</div>}
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: 13, color: K.kijivu, whiteSpace: 'nowrap' }}>
                        {b.phone
                          ? <a href={`tel:${b.phone}`} style={{ color: K.kijani, textDecoration: 'none', fontWeight: 700 }}>{b.phone}</a>
                          : '—'}
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: 12.5, color: K.kijivu, whiteSpace: 'nowrap' }}>
                        {tarehe(b.ofa_2027_at)}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <span style={{
                          background: s.bg, color: s.fg, fontSize: 11.5, fontWeight: 800,
                          padding: '4px 11px', borderRadius: 20, whiteSpace: 'nowrap',
                        }}>{s.t}</span>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <span style={{
                          fontSize: 13, fontWeight: 900,
                          color: siku > 0 ? K.kijani : K.nyekundu,
                        }}>{siku}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{
            padding: '11px 14px', background: K.laini, fontSize: 12, color: K.kijivu,
            borderTop: `1px solid ${K.mstari}`,
          }}>
            Inaonyesha {zilizochujwa.length} kati ya {safu.length}
          </div>
        </div>
      )}
    </div>
  );
}
