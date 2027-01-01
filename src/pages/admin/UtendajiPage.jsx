// ============================================================
// UtendajiPage.jsx — utendaji wa wafanyakazi wa DukaLangu
//
// Hesabu zote ziko src/utils/utendaji.js (zina majaribio 37).
// Hapa ni kusoma data na kuionyesha.
//
// KILICHOACHWA NJE KWA MAKUSUDI:
//   Hakuna alama ya jumla ya "ubora" wala daraja (A/B/C).
//   Namba hizi zinaweza kutumika kumhukumu mtu kazini, na alama
//   niliyoibuni ingeonekana sawa na ukweli bila kuwa ukweli.
//   Mfumo unaonyesha alichofanya; hukumu ni yako.
// ============================================================
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../config/supabase';
import { useLugha } from '../../context/LughaContext';
import {
  hesabuUtendaji, uwajibikajiWaLeo, safuZaCheo, sikuYa, sikuKatiYa, LEBO,
} from '../../utils/utendaji';

const K = {
  kijani: '#0A6E47', kijaniIvu: '#06502F', dhahabu: '#F2B705',
  nyeusi: '#17231D', kijivu: '#5C6A62', laini: '#F6F8F7',
  mstari: '#D6E2DB', kijaniLaini: '#E6F2EC', nyekundu: '#C2412D',
};

const CHEO_RANGI = {
  admin: '#8B5CF6', marketing: '#3B82F6', supervisor: '#0A6E47',
  agent: '#F2B705', accountant: '#14B8A6',
};

/** Siku ya leo kwa saa za Tanzania. */
const leo = () => sikuYa(new Date().toISOString());
const sikuNyuma = n => sikuYa(new Date(Date.now() - n * 86400000).toISOString());

const mudaTangu = (iso, t) => {
  if (!iso) return t('Hajawahi');
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (!isFinite(d)) return '—';
  // Saa ya seva na ya kifaa hazilingani daima. Tofauti ndogo
  // isionekane kama kosa; kubwa ndiyo inayostahili '—'.
  if (d < 0) return d > -180 ? t('sasa hivi') : '—';
  if (d < 2) return t('sasa hivi');
  if (d < 60) return t('dakika {n} zilizopita', { n: d });
  const s = Math.floor(d / 60);
  if (s < 24) return t('saa {n} zilizopita', { n: s });
  const sk = Math.floor(s / 24);
  return t('siku {n} zilizopita', { n: sk });
};

export default function UtendajiPage() {
  const { t } = useLugha();
  const [kipindi, setKipindi] = useState('leo');   // leo | wiki | mwezi
  const [hali, setHali] = useState('inapakia');
  const [kosa, setKosa] = useState('');
  const [data, setData] = useState(null);
  const [aliyechaguliwa, setAliyechaguliwa] = useState(null);

  const [kuanzia, hadi] = useMemo(() => {
    const mwisho = leo();
    if (kipindi === 'leo') return [mwisho, mwisho];
    if (kipindi === 'wiki') return [sikuNyuma(6), mwisho];
    return [sikuNyuma(29), mwisho];
  }, [kipindi]);

  // ---------- KUSOMA ----------
  const pakua = useCallback(async () => {
    setHali('inapakia'); setKosa('');
    // Tunasoma tangu mwanzo wa kipindi pekee — si historia yote.
    const tangu = new Date(kuanzia + 'T00:00:00Z');
    tangu.setUTCDate(tangu.getUTCDate() - 1);   // mpaka wa saa za eneo
    const T = tangu.toISOString();

    // Chanzo kikikosekana (jedwali halipo bado), tunaendelea na
    // vingine badala ya kuacha ukurasa mzima bila kitu.
    const soma = async (jedwali, safu, safuYaMuda = 'created_at') => {
      try {
        let q = supabase.from(jedwali).select(safu);
        if (safuYaMuda) q = q.gte(safuYaMuda, T);
        const { data, error } = await q.limit(5000);
        if (error) return { data: [], kosa: error.message };
        return { data: data || [], kosa: null };
      } catch (e) { return { data: [], kosa: e?.message || 'kosa' }; }
    };

    const [watu, logins, tiketi, ujumbe, ziara, simu, maduka, malipo] = await Promise.all([
      soma('users', 'id,name,email,phone,role,is_active,promo_code', null),
      soma('login_logs', 'user_id,created_at'),
      soma('support_tickets', 'id,assigned_to,assigned_name,status,created_at,closed_at'),
      soma('ticket_messages', 'ticket_id,sender_id,sender_role,ni_ndani,created_at'),
      soma('customer_visits', 'agent_id,agent_name,status,created_at'),
      soma('simu_kumbukumbu', 'user_id,user_name,created_at'),
      soma('businesses', 'id,created_by,promo_code,created_at'),
      soma('payment_requests', 'id,approved_by,processed_by,created_at'),
    ]);

    if (watu.kosa) { setKosa(watu.kosa); setHali('kosa'); return; }

    // Chanzo kisichopatikana kinaonyeshwa wazi badala ya kuonekana
    // kama "hakuna kazi iliyofanyika".
    const vilivyokosekana = [];
    const orodha = [
      ['login_logs', logins, t('kuingia mfumoni')],
      ['support_tickets', tiketi, t('tiketi')],
      ['ticket_messages', ujumbe, t('majibu')],
      ['customer_visits', ziara, t('ziara')],
      ['simu_kumbukumbu', simu, t('simu')],
      ['payment_requests', malipo, t('malipo')],
    ];
    for (const [, r, lab] of orodha) if (r.kosa) vilivyokosekana.push(lab);

    setData({
      safu: hesabuUtendaji({
        watu: watu.data, logins: logins.data, tiketi: tiketi.data,
        ujumbe: ujumbe.data, ziara: ziara.data, simu: simu.data,
        maduka: maduka.data, malipo: malipo.data, kuanzia, hadi,
      }),
      vilivyokosekana,
    });
    setHali('tayari');
  }, [kuanzia, hadi, t]);

  useEffect(() => { pakua(); }, [pakua]);

  const safu = data?.safu || [];
  const hai = useMemo(() => safu.filter(p => p.hai), [safu]);
  const uw = useMemo(() => uwajibikajiWaLeo(safu), [safu]);
  const mtu = useMemo(
    () => safu.find(p => p.id === aliyechaguliwa) || null,
    [safu, aliyechaguliwa]
  );

  const pakuaCSV = () => {
    const safuZote = ['sikuZaKuingia', 'tiketiAlizochukua', 'tiketiAlizofunga',
      'majibuKwaWateja', 'ziara', 'simuAlizopiga', 'watejaWapya',
      'malipoAliyoshughulikia', 'vitendoJumla'];
    const vichwa = [t('Jina'), t('Cheo'), t('Hali'), ...safuZote.map(x => t(LEBO[x])),
                    t('Wastani wa kujibu (saa)'), t('Kitendo cha mwisho')];
    const mistari = safu.map(p => [
      p.jina, p.cheo, p.hai ? t('Yupo kazini') : t('Ameacha kazi'),
      ...safuZote.map(x => p[x]),
      p.wastaniWaKujibuSaa ?? '', p.mwisho || '',
    ]);
    const z = v => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [vichwa, ...mistari].map(r => r.map(z).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `utendaji-${kuanzia}-hadi-${hadi}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <div style={{ padding: '18px 16px 40px', fontFamily: 'Inter,system-ui,sans-serif' }}>
      {/* ---------- KICHWA ---------- */}
      <div style={{
        background: `linear-gradient(135deg,${K.kijaniIvu},${K.kijani})`,
        borderRadius: 18, padding: '22px 24px', color: '#fff', marginBottom: 16,
      }}>
        <div style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: 2, color: K.dhahabu, marginBottom: 7 }}>
          {t('UTENDAJI WA WAFANYAKAZI')}
        </div>
        <h1 style={{ fontSize: 'clamp(21px,2.6vw,28px)', fontWeight: 900, margin: '0 0 6px', letterSpacing: -0.7 }}>
          {t('Nani amefanya nini')}
        </h1>
        <p style={{ fontSize: 13.5, opacity: 0.82, margin: 0, lineHeight: 1.6 }}>
          {t('Kila namba hapa inatoka kwenye kitendo halisi kilichorekodiwa mfumoni, chenye muda na jina.')}
        </p>
      </div>

      {/* ---------- VIDHIBITI ---------- */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
        {[['leo', t('Leo')], ['wiki', t('Siku 7')], ['mwezi', t('Siku 30')]].map(([id, lab]) => (
          <button key={id} onClick={() => { setKipindi(id); setAliyechaguliwa(null); }} style={{
            padding: '9px 17px', borderRadius: 30, cursor: 'pointer', fontWeight: 800, fontSize: 12.5,
            border: `1.5px solid ${kipindi === id ? K.kijani : K.mstari}`,
            background: kipindi === id ? K.kijani : '#fff',
            color: kipindi === id ? '#fff' : K.kijivu,
          }}>{lab}</button>
        ))}
        <div style={{ flex: 1 }} />
        <button onClick={pakua} style={{
          padding: '9px 15px', borderRadius: 11, cursor: 'pointer', fontWeight: 800, fontSize: 12.5,
          border: `1px solid ${K.mstari}`, background: '#fff', color: K.nyeusi,
        }}>{t('Onyesha upya')}</button>
        <button onClick={pakuaCSV} disabled={!safu.length} style={{
          padding: '9px 15px', borderRadius: 11, fontWeight: 800, fontSize: 12.5, border: 'none',
          cursor: safu.length ? 'pointer' : 'not-allowed',
          background: safu.length ? K.dhahabu : K.laini, color: safu.length ? K.nyeusi : '#98A2B3',
        }}>{t('Pakua CSV')}</button>
      </div>

      {hali === 'inapakia' && (
        <div style={{ padding: 40, textAlign: 'center', color: K.kijivu, fontSize: 14 }}>{t('Inapakia…')}</div>
      )}

      {hali === 'kosa' && (
        <div style={{
          background: '#FDEBE8', border: '1px solid #F3C4BC', borderRadius: 14,
          padding: '16px 18px', color: '#8E2F20', fontSize: 13.5, lineHeight: 1.6,
        }}>{kosa}</div>
      )}

      {hali === 'tayari' && <>
        {/* Chanzo kisichopatikana — tunasema wazi */}
        {!!data.vilivyokosekana.length && (
          <div style={{
            background: '#FFF4E0', border: '1px solid #F2D98B', borderRadius: 13,
            padding: '12px 15px', marginBottom: 14, fontSize: 12.5, color: '#8A5A00', lineHeight: 1.6,
          }}>
            {t('Hatukuweza kusoma: {x}. Namba zake zinaonyesha sufuri — haimaanishi hakuna kazi iliyofanyika.',
               { x: data.vilivyokosekana.join(', ') })}
          </div>
        )}

        {/* ---------- UWAJIBIKAJI ---------- */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(190px,100%),1fr))',
          gap: 12, marginBottom: 16,
        }}>
          {[
            [t('Wafanyakazi'), uw.jumla, K.kijani],
            [kipindi === 'leo' ? t('Wameingia leo') : t('Wameingia'), uw.wameingia,
              uw.wameingia === uw.jumla ? K.kijani : K.dhahabu],
            [t('Wamefanya kazi'), uw.wamefanyaKazi,
              uw.wamefanyaKazi === uw.jumla ? K.kijani : K.dhahabu],
            [t('Hawajaingia'), uw.hawajaingia.length,
              uw.hawajaingia.length ? K.nyekundu : K.kijivu],
          ].map(([lab, n, rangi], i) => (
            <div key={i} style={{
              background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 14, padding: '16px 18px',
            }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: rangi, letterSpacing: -1 }}>{n}</div>
              <div style={{ fontSize: 12, color: K.kijivu, fontWeight: 600, marginTop: 2 }}>{lab}</div>
            </div>
          ))}
        </div>

        {/* Majina ya wasiokuwepo — ndiyo kitu cha kwanza mtu anachotaka */}
        {(!!uw.hawajaingia.length || !!uw.wameingiaBilaKazi.length) && (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(280px,100%),1fr))',
            gap: 12, marginBottom: 16,
          }}>
            {!!uw.hawajaingia.length && (
              <Kikundi rangi={K.nyekundu} kichwa={t('Hawajaingia mfumoni')}
                watu={uw.hawajaingia} onBonyeza={setAliyechaguliwa} t={t} />
            )}
            {!!uw.wameingiaBilaKazi.length && (
              <Kikundi rangi="#B45309" kichwa={t('Wameingia bila kufanya kitu')}
                watu={uw.wameingiaBilaKazi} onBonyeza={setAliyechaguliwa} t={t} />
            )}
          </div>
        )}

        {/* ---------- JEDWALI ---------- */}
        {!hai.length ? (
          <div style={{
            background: '#fff', border: `1px dashed ${K.mstari}`, borderRadius: 16,
            padding: '44px 20px', textAlign: 'center', color: K.kijivu, fontSize: 14,
          }}>{t('Hakuna mfanyakazi wa DukaLangu kwenye mfumo.')}</div>
        ) : (
          <div style={{ background: '#fff', border: `1px solid ${K.mstari}`, borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
                <thead>
                  <tr style={{ background: K.laini }}>
                    {[t('Mfanyakazi'), t('Siku aliyoingia'), t('Tiketi'), t('Majibu'),
                      t('Ziara'), t('Simu'), t('Wateja'), t('Malipo'),
                      t('Vitendo'), t('Kitendo cha mwisho')].map((h, i) => (
                      <th key={i} style={{
                        textAlign: i === 0 ? 'left' : i === 9 ? 'right' : 'center',
                        padding: '12px 12px', fontSize: 11, fontWeight: 900, letterSpacing: 0.7,
                        color: K.kijivu, whiteSpace: 'nowrap', borderBottom: `1px solid ${K.mstari}`,
                      }}>{h.toUpperCase()}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {safu.map(p => {
                    const zake = safuZaCheo(p.cheo);
                    const muhimu = x => zake.includes(x);
                    const Kisanduku = ({ n, x }) => (
                      <td style={{
                        padding: '12px', textAlign: 'center', fontSize: 13.5,
                        fontWeight: muhimu(x) ? 800 : 500,
                        color: !muhimu(x) ? '#C9D6CE' : n > 0 ? K.nyeusi : '#98A2B3',
                      }}>{n}</td>
                    );
                    return (
                      <tr key={p.id}
                        onClick={() => setAliyechaguliwa(p.id === aliyechaguliwa ? null : p.id)}
                        style={{
                          borderBottom: `1px solid ${K.laini}`, cursor: 'pointer',
                          background: p.id === aliyechaguliwa ? K.kijaniLaini : 'transparent',
                          opacity: p.hai ? 1 : 0.55,
                        }}>
                        <td style={{ padding: '12px', minWidth: 190 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                              width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                              background: (CHEO_RANGI[p.cheo] || K.kijivu) + '22',
                              color: CHEO_RANGI[p.cheo] || K.kijivu,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontWeight: 900, fontSize: 13,
                            }}>{(p.jina || '?')[0].toUpperCase()}</div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 13.5, fontWeight: 800, color: K.nyeusi }}>{p.jina}</div>
                              <div style={{ fontSize: 11, color: CHEO_RANGI[p.cheo] || '#98A2B3', fontWeight: 700 }}>
                                {p.cheo.toUpperCase()}{!p.hai && ` · ${t('ameacha kazi')}`}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <span style={{
                            fontSize: 13, fontWeight: 900,
                            color: p.sikuZaKuingia === 0 ? K.nyekundu
                                 : p.sikuZaKuingia === p.sikuZote ? K.kijani : '#B45309',
                          }}>{p.sikuZaKuingia}/{p.sikuZote}</span>
                        </td>
                        <Kisanduku n={`${p.tiketiAlizochukua}/${p.tiketiAlizofunga}`} x="tiketiAlizochukua" />
                        <Kisanduku n={p.majibuKwaWateja} x="majibuKwaWateja" />
                        <Kisanduku n={p.ziara} x="ziara" />
                        <Kisanduku n={p.simuAlizopiga} x="simuAlizopiga" />
                        <Kisanduku n={p.watejaWapya} x="watejaWapya" />
                        <Kisanduku n={p.malipoAliyoshughulikia} x="malipoAliyoshughulikia" />
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <span style={{
                            background: p.vitendoJumla > 0 ? K.kijaniLaini : '#F1F3F2',
                            color: p.vitendoJumla > 0 ? K.kijaniIvu : '#98A2B3',
                            fontWeight: 900, fontSize: 13, padding: '4px 12px', borderRadius: 20,
                          }}>{p.vitendoJumla}</span>
                        </td>
                        <td style={{
                          padding: '12px', textAlign: 'right', fontSize: 12,
                          color: p.mwisho ? K.kijivu : '#C9D6CE', whiteSpace: 'nowrap',
                        }}>{mudaTangu(p.mwisho, t)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{
              padding: '11px 14px', background: K.laini, fontSize: 11.5,
              color: K.kijivu, borderTop: `1px solid ${K.mstari}`, lineHeight: 1.6,
            }}>
              {t('Tiketi: alizochukua/alizofunga. Safu zisizokolea hazihusu cheo chake. Bonyeza jina kuona siku kwa siku.')}
            </div>
          </div>
        )}

        {/* ---------- MTU MMOJA ---------- */}
        {mtu && <Mchanganuo mtu={mtu} kuanzia={kuanzia} hadi={hadi}
                  onFunga={() => setAliyechaguliwa(null)} t={t} />}
      </>}
    </div>
  );
}

// ---------- kikundi cha majina ----------
function Kikundi({ rangi, kichwa, watu, onBonyeza, t }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${rangi}33`, borderLeft: `3px solid ${rangi}`,
      borderRadius: 13, padding: '13px 15px',
    }}>
      <div style={{ fontSize: 11.5, fontWeight: 900, color: rangi, letterSpacing: .8, marginBottom: 9 }}>
        {kichwa.toUpperCase()} · {watu.length}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {watu.map(p => (
          <button key={p.id} onClick={() => onBonyeza(p.id)} style={{
            border: `1px solid ${K.mstari}`, background: K.laini, borderRadius: 20,
            padding: '5px 12px', fontSize: 12, fontWeight: 700, color: K.nyeusi,
            cursor: 'pointer', fontFamily: 'inherit',
          }}>{p.jina}</button>
        ))}
      </div>
    </div>
  );
}

// ---------- siku kwa siku ----------
function Mchanganuo({ mtu, kuanzia, hadi, onFunga, t }) {
  const siku = sikuKatiYa(kuanzia, hadi);
  const kubwa = Math.max(1, ...siku.map(s => {
    const d = mtu.kwaSiku[s]; if (!d) return 0;
    return d.tiketi + d.kufunga + d.majibu + d.ziara + d.simu + d.wateja + d.malipo;
  }));

  return (
    <div style={{
      marginTop: 16, background: '#fff', border: `1px solid ${K.mstari}`,
      borderRadius: 16, padding: '18px 20px 20px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 }}>
        <div>
          <div style={{ fontSize: 16.5, fontWeight: 900, color: K.nyeusi }}>{mtu.jina}</div>
          <div style={{ fontSize: 12, color: K.kijivu, marginTop: 2 }}>
            {mtu.cheo.toUpperCase()}{mtu.email && ` · ${mtu.email}`}{mtu.simu && ` · ${mtu.simu}`}
          </div>
        </div>
        <button onClick={onFunga} style={{
          border: `1px solid ${K.mstari}`, background: '#fff', borderRadius: 10,
          width: 30, height: 30, cursor: 'pointer', color: K.kijivu, fontSize: 15,
        }}>×</button>
      </div>

      {/* hesabu zake */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(140px,100%),1fr))',
        gap: 10, margin: '16px 0 18px',
      }}>
        {[
          ['sikuZaKuingia', `${mtu.sikuZaKuingia}/${mtu.sikuZote}`],
          ['tiketiAlizochukua', mtu.tiketiAlizochukua],
          ['tiketiAlizofunga', mtu.tiketiAlizofunga],
          ['majibuKwaWateja', mtu.majibuKwaWateja],
          ['ziara', mtu.ziara],
          ['simuAlizopiga', mtu.simuAlizopiga],
          ['watejaWapya', mtu.watejaWapya],
          ['malipoAliyoshughulikia', mtu.malipoAliyoshughulikia],
        ].map(([k, v]) => (
          <div key={k} style={{ background: K.laini, borderRadius: 11, padding: '11px 13px' }}>
            <div style={{ fontSize: 19, fontWeight: 900, color: K.nyeusi, letterSpacing: -0.5 }}>{v}</div>
            <div style={{ fontSize: 10.5, color: K.kijivu, fontWeight: 600, marginTop: 1, lineHeight: 1.35 }}>
              {t(LEBO[k])}
            </div>
          </div>
        ))}
      </div>

      {mtu.wastaniWaKujibuSaa !== null && (
        <div style={{
          background: K.kijaniLaini, border: '1px solid #C2DED1', borderRadius: 11,
          padding: '11px 14px', fontSize: 12.5, color: K.kijaniIvu, fontWeight: 700, marginBottom: 18,
        }}>
          {t('Wastani wa kujibu tiketi: saa {n}', { n: mtu.wastaniWaKujibuSaa })}
        </div>
      )}

      {/* siku kwa siku */}
      <div style={{ fontSize: 11, fontWeight: 900, color: K.kijivu, letterSpacing: .8, marginBottom: 10 }}>
        {t('SIKU KWA SIKU').toUpperCase()}
      </div>
      <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', minHeight: 80, overflowX: 'auto', paddingBottom: 4 }}>
        {siku.map(s => {
          const d = mtu.kwaSiku[s];
          const n = d ? d.tiketi + d.kufunga + d.majibu + d.ziara + d.simu + d.wateja + d.malipo : 0;
          const h = Math.round((n / kubwa) * 58);
          return (
            <div key={s} title={`${s} · ${n}`} style={{
              flex: '1 0 14px', minWidth: 14, display: 'flex',
              flexDirection: 'column', alignItems: 'center', gap: 4,
            }}>
              <div style={{ fontSize: 9, color: K.kijivu, fontWeight: 700 }}>{n || ''}</div>
              <div style={{
                width: '100%', height: Math.max(3, h), borderRadius: 3,
                background: n > 0 ? K.kijani : '#EDF1EF',
              }} />
              <div style={{
                width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                background: d?.ameingia ? K.kijani : '#E3EBE7',
              }} title={d?.ameingia ? t('Aliingia') : t('Hakuingia')} />
              <div style={{ fontSize: 8.5, color: '#98A2B3', whiteSpace: 'nowrap' }}>{s.slice(8)}</div>
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: '#98A2B3', marginTop: 10, lineHeight: 1.6 }}>
        {t('Mstari = vitendo vya siku hiyo. Duara la kijani = aliingia mfumoni siku hiyo.')}
      </div>
    </div>
  );
}
