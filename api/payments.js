import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { beiYaUwakala } from '../src/utils/wakala.js';
import { ujumbeWaRisiti, kifurushiJina, RISITI } from '../src/utils/risiti.js';
import { smsTiketiKazi, wapokeajiWaTiketi } from '../src/utils/tiketi.js';
import { smsLimelipwa, smsAsantePoMalipo, smsDeniJipya, wapokeajiWaArifa } from '../src/utils/madeni.js';
import { ujumbeWaAsubuhi } from '../src/utils/asubuhi.js';
import { kampeniYaLeo, wanaostahili, ujumbeWa } from '../src/utils/sikukuu.js';
import { beiYaMwezi, sikuKutokaKiasi } from '../src/utils/malipoMuda.js';
import { PLANS } from '../src/config/plans.js';
import { kalendaYaEat, inatakiwaLeo, chaguaWalengwa, jazaNafasi } from '../src/utils/smsOtomatiki.js';
import { simuSahihi } from '../src/utils/smsOtomatiki.js';

// ============================================================
// DukaLangu — Mfumo wa Malipo (Auto-activation) — SNIPPE
// Endpoint moja, actions kadhaa (ili tusizidi kikomo cha Vercel):
//   POST /api/payments?action=initiate  -> anzisha malipo (USSD push kwa simu)
//   POST /api/payments?action=webhook   -> Snippe inathibitisha -> mfumo unajifungua
//   GET  /api/payments?action=status&ref=-> angalia hali (+ polling ya Snippe)
//
// ENV za Vercel zinazohitajika:
//   SUPABASE_SERVICE_ROLE_KEY   (au VITE_SUPABASE_KEY)
//   VITE_SUPABASE_URL
//   SNIPPE_API_KEY              (secret key ya Snippe — inaanza na snp_live_... / snp_test_...)
//   SNIPPE_WEBHOOK_SECRET       (secret ya uthibitisho wa webhook — HMAC)
//   APP_URL                     (mf. https://dukalangu.com)
//
// Webhook URL ya kuweka kwenye dashboard ya Snippe:
//   https://dukalangu.com/api/payments?action=webhook
// ============================================================

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_KEY;

// Je tunatumia ufunguo wa service_role kweli, au tumeshuka kwenye
// ufunguo wa anon? Tofauti hii ni kubwa: service_role inapita RLS
// zote, anon inazuiwa nazo.
//
// MUHIMU: hatuangalii tu kama kigezo KIPO. Kigezo kinaweza kuwepo
// na kikabeba ufunguo wa anon — ndivyo ilivyokuwa kwenye mfumo huu,
// na kila ombi lilirudisha "Deni halijapatikana" wakati tatizo
// lilikuwa ufunguo, si deni. Tunasoma CHEO kilichomo ndani yake.
function cheoChaUfunguo(k) {
  const s = String(k || '');
  if (!s) return 'hakuna';
  if (s.startsWith('sb_secret_')) return 'service_role';
  if (s.startsWith('sb_publishable_')) return 'anon';
  const sehemu = s.split('.');
  if (sehemu.length !== 3) return 'haijulikani';
  try {
    const p = JSON.parse(Buffer.from(
      sehemu[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return String(p.role || 'haijulikani');
  } catch { return 'haijulikani'; }
}
const CHEO_UFUNGUO = cheoChaUfunguo(SERVICE_KEY);
const NI_SERVICE = CHEO_UFUNGUO === 'service_role';
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '')
  .toLowerCase().trim();
const ONYO_UFUNGUO = CHEO_UFUNGUO === 'hakuna'
  ? 'SUPABASE_SERVICE_ROLE_KEY haijawekwa kwenye Vercel. Iweke, kisha deploy upya.'
  : `SUPABASE_SERVICE_ROLE_KEY kwenye Vercel ina ufunguo wa "${CHEO_UFUNGUO}", si service_role. Badilisha thamani yake, kisha deploy upya.`;

// Kosa la RLS lisionekane kama tatizo la jedwali wakati ni la ufunguo
function kosaLaDb(e) {
  const m = e?.message || String(e || '');
  if (/permission denied|row-level security|42501/i.test(m) && !NI_SERVICE) {
    return `${m} — ${ONYO_UFUNGUO}`;
  }
  return m;
}
const SNIPPE_KEY = process.env.SNIPPE_API_KEY || process.env.PAYMENT_API_KEY || '';
const WEBHOOK_SECRET = process.env.SNIPPE_WEBHOOK_SECRET || process.env.PAYMENT_WEBHOOK_SECRET || '';
const APP_URL = process.env.APP_URL || process.env.VITE_APP_URL || 'https://dukalangu.com';
const SNIPPE_BASE = 'https://api.snippe.sh';
const SNIPPE_VERSION = '2026-01-25';
const ABLINER_KEY = process.env.ABLINER_API_KEY;
const ABLINER_BASE = 'https://abliner.net/api/v1';

// Vercel: tunahitaji RAW body kwa uthibitisho wa saini ya webhook
export const config = { api: { bodyParser: false } };

function db() {
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
}

// Soma raw body (Vercel bodyParser imezimwa)
async function readRawBody(req) {
  return await new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(data));
    req.on('error', () => resolve(''));
  });
}
function parseJSON(raw) { try { return JSON.parse(raw || '{}'); } catch { return {}; } }

// Namba ya simu iwe 255XXXXXXXXX (Snippe inataka 255...)
function toMsisdn(p) {
  let x = String(p || '').replace(/[^\d]/g, '');
  if (x.startsWith('0')) x = '255' + x.slice(1);
  if (x.length === 9) x = '255' + x;
  return x; // 255XXXXXXXXX
}
// Gawanya jina kuwa firstname + lastname
function splitName(name) {
  const parts = String(name || 'DukaLangu Mteja').trim().split(/\s+/);
  return { firstname: parts[0] || 'DukaLangu', lastname: parts.slice(1).join(' ') || 'Mteja' };
}

// ---- Snippe: anzisha malipo (USSD push) ----
async function snippeInitiate({ amount, phone, reference, email, name }) {
  const nm = splitName(name);
  const r = await fetch(`${SNIPPE_BASE}/v1/payments`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SNIPPE_KEY}`,
      'Snippe-Version': SNIPPE_VERSION,
      'Idempotency-Key': reference,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      payment_type: 'mobile',
      details: { amount: Math.round(parseFloat(amount) || 0), currency: 'TZS' },
      phone_number: toMsisdn(phone),
      customer: { firstname: nm.firstname, lastname: nm.lastname, email: email || 'malipo@dukalangu.com' },
      webhook_url: `${APP_URL}/api/payments?action=webhook`,
      metadata: { reference },
    }),
  });
  const d = await r.json().catch(() => ({}));
  const data = d.data || d;
  if (!r.ok) return { ok: false, error: data.message || d.message || d.error?.message || 'Snippe: imeshindwa kuanzisha malipo.' };
  // Response: { data: { reference, status } }
  return { ok: true, snippeRef: data.reference || reference, status: data.status };
}

// ---- Snippe: soma hali ya malipo (polling) ----
async function snippeStatus(reference) {
  try {
    const r = await fetch(`${SNIPPE_BASE}/v1/payments/${encodeURIComponent(reference)}`, {
      headers: { 'Authorization': `Bearer ${SNIPPE_KEY}`, 'Snippe-Version': SNIPPE_VERSION },
    });
    const d = await r.json().catch(() => ({}));
    const data = d.data || d;
    const st = (data.status || '').toLowerCase();
    return { paid: ['completed', 'success', 'successful', 'paid'].includes(st), failed: ['failed', 'cancelled', 'reversed'].includes(st), status: st, raw: data };
  } catch { return null; }
}

// ---- Thibitisha saini ya webhook (HMAC-SHA256 ya raw body) ----
function verifyWebhook(req, rawBody) {
  if (!WEBHOOK_SECRET) return true; // dev mode (hakuna secret)
  const sig = req.headers['snippe-signature'] || req.headers['x-snippe-signature'] || req.headers['x-signature'];
  const ts = req.headers['snippe-timestamp'] || req.headers['x-snippe-timestamp'];
  if (!sig) return false;
  // Kataa kama timestamp ina tofauti zaidi ya dakika 5 (kama ipo)
  if (ts) { const now = Math.floor(Date.now() / 1000); if (Math.abs(now - parseInt(ts)) > 300) return false; }
  // Snippe: HMAC-SHA256 juu ya raw body (au "timestamp.body" kama timestamp ipo)
  const payloads = ts ? [`${ts}.${rawBody}`, rawBody] : [rawBody];
  for (const pl of payloads) {
    const hex = crypto.createHmac('sha256', WEBHOOK_SECRET).update(pl).digest('hex');
    const provided = String(sig).replace(/^sha256=/, '').replace(/^v1=/, '');
    try { if (crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(hex))) return true; } catch { /* endelea */ }
  }
  return false;
}

// ============================================================
// SNIPPE PAYOUTS — kutoa pesa (withdrawal) kwenda M-Pesa/Tigo/benki
// ============================================================

// Salio la akaunti ya Snippe
// Salio halisi la akaunti ya Snippe (pale pesa za wateja zinapoingia).
// Tunajaribu njia kadhaa kwa sababu jina la endpoint linaweza kutofautiana.
// Snippe hurudisha pesa kama { value, currency }. Hapa tunachukua
// `available` (inayotumika) kabla ya `balance` (jumla) — ni yale
// yanayoweza kutoka sasa hivi, si yale yaliyopo kwenye karatasi.
function pickBalance(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const d = obj.data || obj;
  const num = v => {
    if (v == null) return null;
    const n = Number(typeof v === 'object' ? (v.value ?? v.amount) : v);
    return Number.isFinite(n) ? n : null;
  };
  const cands = [
    d.available, d.available_balance, d.balance, d.current_balance,
    d.amount, d.wallet?.available, d.wallet?.balance,
  ];
  for (const v of cands) { const n = num(v); if (n != null) return n; }
  return null;
}

async function snippeBalance() {
  // /v1/payments/balance ndiyo rasmi (SDK za Snippe zinaitumia).
  // Zingine ni za kurudi nyuma endapo watabadilisha.
  const paths = ['/v1/payments/balance', '/v1/balance', '/v1/account/balance', '/v1/wallet'];
  let lastErr = 'Salio halikupatikana kutoka Snippe.';
  for (const path of paths) {
    try {
      const r = await fetch(`${SNIPPE_BASE}${path}`, {
        headers: { 'Authorization': `Bearer ${SNIPPE_KEY}`, 'Snippe-Version': SNIPPE_VERSION },
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { lastErr = (d && (d.message || d.error)) || `Snippe ${r.status} (${path})`; continue; }
      const bal = pickBalance(d);
      if (bal == null) { lastErr = `Snippe: muundo wa salio haujulikani (${path}).`; continue; }
      return { ok: true, balance: bal, source: path };
    } catch (e) { lastErr = e.message; }
  }
  return { ok: false, error: lastErr };
}

// Ada ya kutoa (fee)
async function snippeFee(amount) {
  try {
    const r = await fetch(`${SNIPPE_BASE}/v1/payouts/fee?amount=${Math.round(amount)}`, {
      headers: { 'Authorization': `Bearer ${SNIPPE_KEY}`, 'Snippe-Version': SNIPPE_VERSION },
    });
    const d = await r.json().catch(() => ({}));
    const data = d.data || d;
    // Snippe: { amount, fee_amount, total_amount, currency }
    const fee = Number(data.fee_amount ?? data.fee ?? 0);
    const total = Number(data.total_amount ?? (Number(data.amount || amount) + fee));
    return { ok: r.ok, fee: Number.isFinite(fee) ? fee : 0, total, raw: data };
  } catch { return { ok: false, fee: 0 }; }
}

// Tuma pesa (payout)
// Muundo huu unatoka kwenye nyaraka rasmi za Snippe (disbursements).
// Ule wa zamani (payout_type + details{}) haukuwa wa Snippe kabisa,
// ndiyo maana kutoa pesa hakukuwahi kufanya kazi.
export function payoutBody({ amount, method, recipientNumber, recipientName, bankCode, reference, narration, webhookUrl }) {
  const pamoja = {
    amount: Math.round(Number(amount) || 0),
    recipient_name: String(recipientName || '').trim() || 'DukaLangu',
    narration: String(narration || 'DukaLangu payout').slice(0, 100),
    webhook_url: webhookUrl || `${APP_URL}/api/payments?action=webhook`,
    metadata: { reference },
  };
  return method === 'bank'
    ? { ...pamoja, channel: 'bank', recipient_bank: String(bankCode || '').trim().toUpperCase(), recipient_account: String(recipientNumber || '').trim() }
    : { ...pamoja, channel: 'mobile', recipient_phone: toMsisdn(recipientNumber) };
}

async function snippeSendPayout({ amount, method, recipientNumber, recipientName, bankCode, reference, narration }) {
  const body = payoutBody({ amount, method, recipientNumber, recipientName, bankCode, reference, narration });
  const r = await fetch(`${SNIPPE_BASE}/v1/payouts/send`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SNIPPE_KEY}`,
      'Snippe-Version': SNIPPE_VERSION,
      'Idempotency-Key': reference,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  const data = d.data || d;
  if (!r.ok) return { ok: false, error: data.message || d.message || 'Snippe: imeshindwa kutoa pesa.' };
  return { ok: true, snippeRef: data.reference || reference, status: data.status };
}

// ---- Arifa kwa waidhinishaji (Admin + Marketing) kuhusu ombi la kutoa pesa ----
async function notifyApprovers(supabase, po) {
  try {
    const { data: wote } = await supabase.from('users')
      .select('name,phone,email,role,is_active').in('role', ['admin', 'marketing']);
    // Aliyeacha kazi haendelei kupokea arifa za pesa
    const staff = (wote || []).filter(s => s.is_active !== false);
    if (!staff.length) return;
    const amount = (po.amount || 0).toLocaleString();
    const by = po.requested_by || 'Mhasibu';
    const reason = po.reason || '—';
    const to = po.recipient_name || po.recipient_number || '—';

    const msg = `OMBI LA KUTOA PESA - DukaLangu\n\nKiasi: TZS ${amount}\nKwenda: ${to}\nSababu: ${reason}\nAmeomba: ${by}\n\nTafadhali ingia mfumoni uidhinishe/ukatae. Pesa haitatoka bila idhini yako na mwenzako.`;
    const smsJobs = staff.filter(s => s.phone).map(s =>
      fetch(`${APP_URL}/api/send-sms`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: s.phone, message: msg }) }).catch(() => {}));

    const subject = `🔔 Ombi la Kutoa Pesa — TZS ${amount} (linahitaji idhini)`;
    const html = `
      <div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto">
        <div style="background:linear-gradient(135deg,#C2412D,#9B3322);color:#fff;padding:22px;border-radius:14px 14px 0 0">
          <div style="font-size:13px;opacity:.9;letter-spacing:.5px">OMBI LA KUTOA PESA — LINAHITAJI IDHINI</div>
          <div style="font-size:26px;font-weight:800;margin-top:4px">TZS ${amount}</div>
        </div>
        <div style="background:#fff;border:1px solid #F0D9D4;border-top:none;border-radius:0 0 14px 14px;padding:22px">
          <table style="width:100%;font-size:14px;color:#17231D;border-collapse:collapse">
            <tr><td style="padding:7px 0;color:#5C6A62">Kwenda</td><td style="padding:7px 0;font-weight:700;text-align:right">${to}</td></tr>
            <tr><td style="padding:7px 0;color:#5C6A62">Sababu</td><td style="padding:7px 0;font-weight:700;text-align:right">${reason}</td></tr>
            <tr><td style="padding:7px 0;color:#5C6A62">Ameomba</td><td style="padding:7px 0;font-weight:700;text-align:right">${by}</td></tr>
          </table>
          <div style="margin-top:16px;padding:12px 14px;background:#FBECE9;border-radius:10px;font-size:13px;color:#C2412D;font-weight:600">
            ⚠️ Pesa haitatoka mpaka Admin NA Marketing waidhinishe. Ingia mfumoni uidhinishe au ukatae.
          </div>
        </div>
      </div>`;
    const emailJobs = staff.filter(s => s.email).map(s =>
      fetch(`${APP_URL}/api/send-email`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: s.email, subject, html }) }).catch(() => {}));

    // Arifa ndani ya mfumo
    await supabase.from('notifications').insert({
      target_type: 'role', target_id: 'approvers', type: 'warning',
      title: '🔔 Ombi Jipya la Kutoa Pesa',
      message: `Ombi la TZS ${amount} kwenda ${to} linasubiri idhini yako. Ameomba: ${by}.`,
    }).then(() => {}, () => {});

    await Promise.all([...smsJobs, ...emailJobs]);
  } catch { /* usivunje ombi kwa kosa la arifa */ }
}

// ---- Tekeleza payout kupitia Snippe (idhini zote mbili zikiisha) ----
async function executePayout(supabase, po) {
  const reference = po.provider_ref || ('PO-' + Date.now().toString(36).toUpperCase());
  const gw = await snippeSendPayout({
    amount: po.amount, method: po.method,
    recipientNumber: po.recipient_number, recipientName: po.recipient_name,
    bankCode: po.bank_code, reference, narration: po.reason,
  });
  await supabase.from('payouts').update({
    status: gw.ok ? (gw.status || 'pending') : 'failed',
    provider_ref: gw.ok ? gw.snippeRef : reference,
  }).eq('id', po.id);

  // Arifa mhasibu
  await supabase.from('notifications').insert({
    target_type: 'role', target_id: 'accountant', type: gw.ok ? 'success' : 'error',
    title: gw.ok ? '✅ Pesa Imetumwa' : '❌ Kutoa Pesa Kumeshindwa',
    message: gw.ok
      ? `Ombi lako la TZS ${(po.amount || 0).toLocaleString()} limeidhinishwa na pesa imetumwa.`
      : `Ombi la TZS ${(po.amount || 0).toLocaleString()} limeshindwa kutumwa: ${gw.error || 'hitilafu'}.`,
  }).then(() => {}, () => {});

  return gw;
}

// ---- TAREHE YA LEO KWA SAA ZA AFRIKA MASHARIKI ----
// Seva ya Vercel iko UTC. Bila kuongeza saa 3, mzunguko wa tarehe
// 28 ungetumwa tarehe 27 usiku kwa saa zetu.
function leoEAT() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

// ---- SMS MOJA ----
// Njia ileile inayotumika na mfumo mzima. SMS ikishindwa,
// malipo hayafutwi — pesa imeshatoka. Kosa linaandikwa tu.
async function tumaSmsMoja(phone, message) {
  if (!phone) return { ok: false };
  try {
    const r = await fetch(`${APP_URL}/api/send-sms`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message }),
    });
    const d = await r.json().catch(() => ({}));
    return { ok: !!d?.success, error: d?.error };
  } catch (e) { return { ok: false, error: e?.message }; }
}

// ---- ARIFA YA SMS KWA VIONGOZI ----
// Msimamizi, Mhasibu na Afisa Masoko. Pesa inapotoka, wanaojibika
// wanatakiwa kujua mara moja — si kusubiri kufungua mfumo.
//
// Waliotoka kazini hawajumuishwi (is_active = false). Namba
// zinazojirudia zinatumiwa mara moja.
const VYEO_VYA_ARIFA = ['admin', 'accountant', 'marketing'];

async function arifaViongozi(supabase, ujumbe) {
  try {
    const { data } = await supabase
      .from('users').select('name,phone,role,is_active');
    const namba = [...new Set((data || [])
      .filter(u => u.is_active !== false
                && VYEO_VYA_ARIFA.includes(String(u.role || '').trim().toLowerCase())
                && u.phone)
      .map(u => String(u.phone).trim()))];
    await Promise.all(namba.map(p => tumaSmsMoja(p, ujumbe)));
    return namba.length;
  } catch (_) { return 0; }
}

// ---- KUTUMA MISHAHARA YA MZUNGUKO MMOJA ----
// Mpangilio wa hatua hapa ni wa makusudi:
//   1. Angalia salio KABLA ya kutuma hata mmoja. Mishahara
//      ikikatika katikati, baadhi wamelipwa na baadhi hapana —
//      hali mbaya kuliko kutolipa kabisa leo.
//   2. DAI safu kabla ya kutuma (weka payout_id). Index ya
//      kipekee kwenye database inahakikisha hata cron
//      ikiendeshwa mara kumi, mtu halipwi mara mbili.
//   3. Tuma, kisha andika matokeo.
async function tumaMzunguko(supabase, run) {
  const { data: safu, error } = await supabase
    .from('payroll')
    .select('id,user_id,employee_name,phone,net_pay,payout_id,pay_status,njia,bank_code,namba_ya_akaunti')
    .eq('run_id', run.id);
  if (error) return { ok: false, error: 'DB: ' + kosaLaDb(error) };

  const zaKulipa = (safu || []).filter(s => !s.payout_id && (+s.net_pay || 0) > 0);
  if (!zaKulipa.length) {
    await supabase.from('payroll_runs')
      .update({ hali: 'imelipwa', imetumwa_saa: new Date().toISOString() }).eq('id', run.id);
    return { ok: true, wamelipwa: 0, ujumbe: 'Hakuna aliyebaki kulipwa.' };
  }

  const jumla = zaKulipa.reduce((t, s) => t + (+s.net_pay || 0), 0);

  // 1. Salio
  const bal = await snippeBalance();
  if (bal.ok && (bal.balance || 0) < jumla) {
    await supabase.from('payroll_runs')
      .update({ maelezo: `Salio halitoshi tarehe ${leoEAT()}: lina ${bal.balance}, linahitajika ${jumla}.` })
      .eq('id', run.id);
    await supabase.from('notifications').insert([
      { target_type: 'role', target_id: 'accountant', type: 'error',
        title: '❌ Mishahara Haijatumwa',
        message: `Salio halitoshi. Linahitajika TZS ${jumla.toLocaleString()}, lipo TZS ${(bal.balance || 0).toLocaleString()}.` },
      { target_type: 'admin', type: 'error',
        title: '❌ Mishahara Haijatumwa',
        message: `Salio halitoshi kwa mishahara ya ${run.mwezi}. Linahitajika TZS ${jumla.toLocaleString()}.` },
    ]).then(() => {}, () => {});
    await arifaViongozi(supabase,
      `Mishahara ${run.mwezi} HAIJATUMWA: salio halitoshi. Inahitajika TZS ${jumla.toLocaleString()}. DUKALANGU`);
    return { ok: false, error: `Salio halitoshi: lipo ${bal.balance}, linahitajika ${jumla}.`, wamelipwa: 0 };
  }

  await supabase.from('payroll_runs').update({ hali: 'inatumwa' }).eq('id', run.id);

  let wamelipwa = 0, wameshindwa = 0, kiasiKilichotoka = 0;
  for (const s of zaKulipa) {
    // Simu au benki — kila mfanyakazi kama alivyochagua.
    const njia = String(s.njia || 'mobile').toLowerCase() === 'bank' ? 'bank' : 'mobile';
    const lengo = njia === 'bank' ? String(s.namba_ya_akaunti || '').trim() : s.phone;
    const kasoro = njia === 'bank'
      ? (!String(s.bank_code || '').trim() ? 'Hana msimbo wa benki.'
         : !lengo ? 'Hana namba ya akaunti ya benki.' : null)
      : (!lengo ? 'Hana namba ya simu.' : null);
    if (kasoro) {
      await supabase.from('payroll')
        .update({ pay_status: 'imeshindwa', pay_error: kasoro }).eq('id', s.id);
      wameshindwa++; continue;
    }

    const reference = 'MSH-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();
    const ada = await snippeFee(s.net_pay);

    const { data: po, error: pe } = await supabase.from('payouts').insert({
      amount: s.net_pay, fee: ada.fee || 0, method: njia,
      bank_code: njia === 'bank' ? String(s.bank_code || '').trim().toUpperCase() : null,
      recipient_name: s.employee_name || null, recipient_number: lengo,
      reason: `Mshahara ${run.mwezi}`, provider: 'snippe', provider_ref: reference,
      status: 'approved', admin_approved: true, marketing_approved: true,
      admin_approved_by: run.admin_jina || 'Msimamizi',
      marketing_approved_by: run.masoko_jina || 'Afisa Masoko',
      requested_by: 'Mishahara', requested_by_id: run.imeandaliwa_na || null,
    }).select().single();
    if (pe || !po) {
      await supabase.from('payroll')
        .update({ pay_status: 'imeshindwa', pay_error: 'DB: ' + kosaLaDb(pe) }).eq('id', s.id);
      wameshindwa++; continue;
    }

    // 2. DAI safu. Ikiwa mtu mwingine ameshaidai, hakuna safu
    // itakayorudi — na hapo tunaruka badala ya kulipa mara mbili.
    const { data: imedaiwa } = await supabase.from('payroll')
      .update({ payout_id: po.id, pay_status: 'inatumwa' })
      .eq('id', s.id).is('payout_id', null).select('id');
    if (!imedaiwa || !imedaiwa.length) {
      await supabase.from('payouts').update({ status: 'cancelled' }).eq('id', po.id).then(() => {}, () => {});
      continue;
    }

    // 3. Tuma
    const gw = await executePayout(supabase, po);
    await supabase.from('payroll').update({
      pay_status: gw.ok ? 'imetumwa' : 'imeshindwa',
      pay_error: gw.ok ? null : (gw.error || 'hitilafu'),
      paid_at: gw.ok ? new Date().toISOString() : null,
      status: gw.ok ? 'paid' : 'pending',
    }).eq('id', s.id);

    if (gw.ok) {
      wamelipwa++;
      kiasiKilichotoka += (+s.net_pay || 0);
      // SMS inakwenda kwenye simu yake hata kama pesa imeenda benki.
      // Asiye na simu hapati SMS, lakini malipo yamekwisha fanikiwa.
      const mahali = njia === 'bank'
        ? `akaunti yako ya ${String(s.bank_code || '').toUpperCase()}`
        : lengo;
      await tumaSmsMoja(s.phone,
        `Mshahara wako wa ${run.mwezi} TZS ${(+s.net_pay).toLocaleString()} umetumwa kwenye ${mahali}. DUKALANGU`);
    } else {
      wameshindwa++;
    }
  }

  const zote = (safu || []).length;
  const bado = zote - wamelipwa;
  await supabase.from('payroll_runs').update({
    hali: wameshindwa ? 'imeidhinishwa' : 'imelipwa',
    imetumwa_saa: new Date().toISOString(),
    maelezo: `Wamelipwa ${wamelipwa}/${zote}${wameshindwa ? `, wameshindwa ${wameshindwa}` : ''}.`,
  }).eq('id', run.id);

  await supabase.from('notifications').insert([
    { target_type: 'role', target_id: 'accountant', type: wameshindwa ? 'warning' : 'success',
      title: wameshindwa ? '⚠️ Mishahara: Baadhi Imeshindwa' : '✅ Mishahara Imetumwa',
      message: `${run.mwezi}: wamelipwa ${wamelipwa}/${zote}${wameshindwa ? `, wameshindwa ${wameshindwa}` : ''}.` },
    { target_type: 'admin', type: wameshindwa ? 'warning' : 'success',
      title: wameshindwa ? '⚠️ Mishahara: Baadhi Imeshindwa' : '✅ Mishahara Imetumwa',
      message: `${run.mwezi}: wamelipwa ${wamelipwa}/${zote}.` },
  ]).then(() => {}, () => {});

  // SMS kwa viongozi. Kiasi ni kile KILICHOTOKA hasa, kilichohesabiwa
  // wakati wa kulipa — si kile kilichopangwa. Baadhi wanaweza kuwa
  // wameshindikana, na arifa isiyo sahihi ni mbaya kuliko kutokuwepo.
  const arifa = wameshindwa
    ? `Mishahara ${run.mwezi}: wamelipwa ${wamelipwa}/${zote}, wameshindwa ${wameshindwa}. Angalia mfumo. DUKALANGU`
    : `Mishahara ${run.mwezi} imetumwa: watu ${wamelipwa}, TZS ${Math.round(kiasiKilichotoka).toLocaleString('en-US')}. DUKALANGU`;
  const waliopata = await arifaViongozi(supabase, arifa);

  return { ok: true, wamelipwa, wameshindwa, waliobaki: bado, viongozi_waliopata_sms: waliopata };
}

// ---- KUANGALIA JINA LA MMILIKI WA NAMBA (Abliner) ----
// Hutumika KABLA ya kutoa pesa ili pesa isiende kwa mtu asiye sahihi.
async function lookupName(phone) {
  if (!ABLINER_KEY) return { ok: false, error: 'Huduma ya kuangalia jina haijawekwa.', code: 'not_configured' };
  const msisdn = toMsisdn(phone);
  if (!msisdn || msisdn.length < 11) return { ok: false, error: 'Namba si sahihi.', code: 'bad_phone' };
  try {
    const r = await fetch(`${ABLINER_BASE}/lookup?phone=${encodeURIComponent(msisdn)}`, {
      headers: { 'Authorization': `Bearer ${ABLINER_KEY}` },
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 404) return { ok: false, error: 'Jina halikupatikana kwa namba hii. Hakiki namba.', code: 'name_not_found' };
    if (!r.ok || d.status !== 'success') {
      return { ok: false, error: (d && (d.message || d.error)) || `Imeshindwa kuangalia jina (${r.status}).`, code: 'lookup_failed' };
    }
    const data = d.data || {};
    if (!data.name) return { ok: false, error: 'Jina halikupatikana.', code: 'name_not_found' };
    return { ok: true, name: data.name, network: data.network || null, phone: data.phone || msisdn };
  } catch (e) {
    return { ok: false, error: 'Mtandao: ' + (e.message || ''), code: 'network' };
  }
}

// ---- BANDO LA SMS ----
// Bando la mwezi (kutoka kifurushi) + bando alilonunua.
// Kanuni: bando la mwezi linakwisha mwisho wa mwezi; alilonunua halikwishi.
const PLAN_SMS_QUOTA = { basic: 50, premium: 100, biashara: 150, enterprise: 150, branch2: 100 };

// Mifuko miwili:
//   sms_quota_balance = bando la mwezi (LINAKWISHA mwisho wa mwezi)
//   sms_balance       = alilonunua      (HALIKWISHI)
// Salio analoona mteja = jumla ya mifuko yote miwili.

// Ongeza SMS alizonunua (hazikwishi)
async function creditSms(supabase, businessId, count, note) {
  if (!businessId || !count) return;
  const { data: b } = await supabase.from('businesses')
    .select('sms_balance, sms_quota_balance').eq('id', businessId).maybeSingle();
  const bought = (b?.sms_balance || 0) + count;
  await supabase.from('businesses').update({ sms_balance: bought }).eq('id', businessId);
  const total = bought + (b?.sms_quota_balance || 0);
  if (note) {
    await supabase.from('notifications').insert({
      target_type: 'business', target_id: businessId, type: 'success',
      title: '📨 Bando la SMS', message: `${note} Salio lako sasa ni SMS ${total}.`,
    }).then(() => {}, () => {});
  }
  return total;
}

// Weka bando la mwezi. Mwezi mpya LINAWEKWA UPYA (si kuongeza) —
// zisizotumika za mwezi uliopita zinapotea, kama tulivyokubaliana.
async function grantMonthlyQuota(supabase, businessId) {
  if (!businessId) return null;
  const month = new Date().toISOString().slice(0, 7);
  const { data: b } = await supabase.from('businesses')
    .select('sms_balance, sms_quota_balance, sms_quota_month, plan').eq('id', businessId).maybeSingle();
  if (!b) return null;
  const bought = b.sms_balance || 0;
  if (b.sms_quota_month === month) return bought + (b.sms_quota_balance || 0);
  const quota = PLAN_SMS_QUOTA[String(b.plan || 'basic').toLowerCase()] ?? PLAN_SMS_QUOTA.basic;
  await supabase.from('businesses')
    .update({ sms_quota_balance: quota, sms_quota_month: month }).eq('id', businessId);
  return bought + quota;
}

// ---- Tuma SMS + Email kwa staff wa DukaLangu (admin, marketing, accountant) ----
async function notifyStaff(supabase, tx) {
  try {
    // Tunavuta wote kisha tunachuja hapa, si kwa `.in('role',...)`.
    // Sababu: cheo kilichohifadhiwa kinaweza kuwa 'Admin' au ' admin '
    // kikiingizwa kwa mkono. `.in()` inalinganisha herufi kwa herufi,
    // kwa hiyo mtu mmoja mwenye herufi kubwa angeachwa kimya kimya
    // bila mtu kujua arifa hazimfikii.
    const { data: wote } = await supabase.from('users')
      .select('name,phone,email,role,is_active');
    const staff = (wote || []).filter(s =>
      s.is_active !== false &&
      VYEO_VYA_ARIFA.includes(String(s.role || '').trim().toLowerCase()));
    if (!staff.length) return;

    const amount = (tx.amount || 0).toLocaleString();
    const biz = tx.business_name || '—';
    const plan = (tx.plan || 'basic');
    const days = tx.days || 30;
    const phone = tx.phone || '—';
    const when = new Date().toLocaleString('sw-TZ', { timeZone: 'Africa/Dar_es_Salaam' });

    // ---- SMS ----
    const msg = `MALIPO MAPYA - DukaLangu\n\nMteja: ${biz}\nKiasi: TZS ${amount}\nPlan: ${plan} siku ${days}\nSimu: ${phone}\n\nMteja amelipa na mfumo umejifungua.`;
    const smsJobs = staff.filter(s => s.phone).map(s =>
      fetch(`${APP_URL}/api/send-sms`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: s.phone, message: msg }),
      }).catch(() => {})
    );

    // ---- Email ----
    const subject = `💰 Malipo Mapya — ${biz} (TZS ${amount})`;
    const html = `
      <div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto">
        <div style="background:linear-gradient(135deg,#0A6E47,#06502F);color:#fff;padding:22px;border-radius:14px 14px 0 0">
          <div style="font-size:13px;opacity:.85;letter-spacing:.5px">MALIPO MAPYA</div>
          <div style="font-size:26px;font-weight:800;margin-top:4px">TZS ${amount}</div>
        </div>
        <div style="background:#fff;border:1px solid #E6F2EC;border-top:none;border-radius:0 0 14px 14px;padding:22px">
          <table style="width:100%;font-size:14px;color:#17231D;border-collapse:collapse">
            <tr><td style="padding:7px 0;color:#5C6A62">Mteja (Biashara)</td><td style="padding:7px 0;font-weight:700;text-align:right">${biz}</td></tr>
            <tr><td style="padding:7px 0;color:#5C6A62">Plan</td><td style="padding:7px 0;font-weight:700;text-align:right">${plan} — siku ${days}</td></tr>
            <tr><td style="padding:7px 0;color:#5C6A62">Simu ya Mteja</td><td style="padding:7px 0;font-weight:700;text-align:right">${phone}</td></tr>
            <tr><td style="padding:7px 0;color:#5C6A62">Muda</td><td style="padding:7px 0;font-weight:700;text-align:right">${when}</td></tr>
          </table>
          <div style="margin-top:16px;padding:12px 14px;background:#E6F2EC;border-radius:10px;font-size:13px;color:#0A6E47;font-weight:600">
            ✅ Mteja amelipa na mfumo umejifungua wenyewe.
          </div>
        </div>
      </div>`;
    const emailJobs = staff.filter(s => s.email).map(s =>
      fetch(`${APP_URL}/api/send-email`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: s.email, subject, html }),
      }).catch(() => {})
    );

    await Promise.all([...smsJobs, ...emailJobs]);
  } catch { /* usivunje activation kwa kosa la arifa */ }
}

// ============================================================
// RISITI
//
// Namba ya risiti inatengenezwa na database (trigger), si hapa —
// wateja wawili wakilipa sekunde moja wasipate namba moja.
// Kazi yetu hapa ni kuisoma na kuituma kwa SMS.
//
// Kila kitu hapa ni cha HIARI: migration ya risiti isipoendeshwa,
// malipo bado yanapita na mfumo bado unajifungua.
// ============================================================
async function somaRisiti(supabase, table, id) {
  try {
    const { data, error } = await supabase.from(table)
      .select('risiti_no,inaisha,risiti_sms_at').eq('id', id).maybeSingle();
    if (error) return null;   // safu za risiti hazipo bado
    return data || null;
  } catch { return null; }
}

async function wekaInaisha(supabase, table, id, iso) {
  try { await supabase.from(table).update({ inaisha: iso }).eq('id', id); } catch { /* safu haipo */ }
}

// Tuma risiti kwa SMS kwa mteja aliyelipa.
// HAKUNA business_id: risiti ni gharama ya DukaLangu, si bando la mteja.
async function tumaRisiti(supabase, { table, id, phone, risiti_no, amount, kifurushi, days, inaisha, sms_at }) {
  try {
    if (!phone || !risiti_no || sms_at) return false;   // tayari imetumwa
    const message = ujumbeWaRisiti({ no: risiti_no, kiasi: amount, kifurushi, siku: days, inaisha });
    const r = await fetch(`${APP_URL}/api/send-sms`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message }),
    });
    const d = await r.json().catch(() => ({}));
    if (!d?.success) return false;
    try { await supabase.from(table).update({ risiti_sms_at: new Date().toISOString() }).eq('id', id); } catch { /* safu haipo */ }
    return true;
  } catch { return false; }   // SMS isivunje malipo
}

// ============================================================
// NANI ANAOMBA
//
// Utambulisho unatoka kwenye token ya mtu aliyeingia, NA cheo
// kinasomwa kutoka database. Vyote viwili kwa makusudi: ombi
// la kivinjari linaweza kudanganya, token haiwezi.
// ============================================================
async function mwombaji(supabase, req) {
  try {
    const h = req.headers?.authorization || req.headers?.Authorization || '';
    const token = String(h).replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return null;
    const au = data.user;
    const { data: row, error: rErr } = await supabase.from('users')
      .select('id,name,email,role,is_active').eq('id', au.id).maybeSingle();
    if (row && row.is_active === false) return null;

    const email = (au.email || row?.email || '').toLowerCase().trim();

    // Msimamizi anatambulika kwa barua pepe pia, si kwa safu ya
    // users pekee. Kusoma users kukishindwa — mfano ufunguo wa
    // server ukiwa si sahihi — msimamizi angefungiwa nje ya
    // vitendo vyake vyote, pamoja na kile cha kuchunguza tatizo
    // lenyewe.
    const niAdminKwaBarua = ADMIN_EMAIL && email === ADMIN_EMAIL;

    return {
      id: au.id,
      email,
      name: row?.name || null,
      role: niAdminKwaBarua ? 'admin' : String(row?.role || '').trim().toLowerCase(),
      // Kweli ikiwa hatukuweza kusoma safu yake kabisa
      safu_imeshindikana: !!rErr || (!row && !niAdminKwaBarua),
      kosa_la_safu: rErr?.message || null,
    };
  } catch { return null; }
}

// ============================================================
// MADENI — malipo yamethibitishwa
//
// Inaitwa na webhook PEKEE, baada ya Snippe kuthibitisha. Hapa
// ndipo deni linapopungua; si kwenye kivinjari.
//
// SMS zinakwenda kwa: mlipaji (asante + salio) na kwa
// msimamizi, mhasibu na afisa masoko (ombi la Baruth). Hata
// malipo ya mkononi yanayoandikwa na mhasibu yanatangazwa, ili
// mhasibu akijisamehe mwenyewe ionekane.
// ============================================================
async function deniLimelipwa(supabase, lipo) {
  try {
    const { data: deni } = await supabase.from('staff_debts_view')
      .select('*').eq('id', lipo.debt_id).maybeSingle();
    const { data: mdaiwa } = await supabase.from('users')
      .select('id,name,phone').eq('id', lipo.user_id).maybeSingle();

    const salio = Number(deni?.salio || 0);
    const jina = mdaiwa?.name || deni?.jina || 'Mfanyakazi';
    const tuma = (phone, message) => phone
      ? fetch(`${APP_URL}/api/send-sms`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, message }),
        }).then(r => r.json()).catch(() => ({}))
      : Promise.resolve({});

    const kazi = [];
    // 1. Mlipaji
    if (mdaiwa?.phone)
      kazi.push(tuma(mdaiwa.phone, smsAsantePoMalipo({ kiasi: lipo.amount, salio })));

    // 2. Msimamizi, mhasibu, afisa masoko
    const { data: wote } = await supabase.from('users').select('id,name,phone,role,is_active');
    const arifa = smsLimelipwa({ jina, kiasi: lipo.amount, salio, njia: lipo.njia });
    wapokeajiWaArifa(wote || [])
      .filter(u => u.id !== lipo.user_id)      // mlipaji amepata yake tayari
      .forEach(u => kazi.push(tuma(u.phone, arifa)));

    await Promise.allSettled(kazi);
    return true;
  } catch (e) {
    console.warn('[deni sms]', e?.message || e);
    return false;   // SMS isivunje malipo
  }
}

// Risiti ya uwakala — inaitwa baada ya dl_wakala_activate
async function risitiYaUwakala(supabase, ref, act) {
  try {
    if (!act?.risiti_no) return;   // migration ya risiti haijaendeshwa
    const { data: pay } = await supabase.from('wakala_payments')
      .select('id,business_id,amount,days,phone,risiti_sms_at').eq('provider_ref', ref).maybeSingle();
    if (!pay) return;
    const { data: bz } = await supabase.from('businesses')
      .select('akaunti_aina,phone').eq('id', pay.business_id).maybeSingle();
    await tumaRisiti(supabase, {
      table: 'wakala_payments', id: pay.id,
      phone: pay.phone || bz?.phone, risiti_no: act.risiti_no,
      amount: pay.amount, days: pay.days, inaisha: act.inaisha || act.paid_until,
      sms_at: pay.risiti_sms_at,
      kifurushi: kifurushiJina({ aina: RISITI.uwakala, akaunti: bz?.akaunti_aina }),
    });
  } catch { /* risiti isivunje malipo */ }
}

// ---- Jifungue: washa biashara baada ya malipo kuthibitika ----
async function activateBusiness(supabase, tx) {
  const days = parseInt(tx.days) || 30;

  // Siku zisipotee: akilipa kabla hazijaisha, siku mpya zinapangwa
  // JUU ya zilizobaki — si kuanza upya leo. (Uwakala tayari ulikuwa
  // unafanya hivi; duka lilikuwa linapoteza siku.)
  const { data: bz } = await supabase.from('businesses')
    .select('token_expiry,akaunti_aina,name,phone').eq('id', tx.business_id).maybeSingle();
  const cur = bz?.token_expiry ? new Date(bz.token_expiry).getTime() : 0;
  const base = Math.max(Number.isFinite(cur) ? cur : 0, Date.now());
  const exp = new Date(base + days * 86400000).toISOString();

  await supabase.from('businesses').update({
    token_active: true, token_expiry: exp, plan: tx.plan || 'basic', is_suspended: false,
  }).eq('id', tx.business_id);
  await supabase.from('notifications').insert({
    target_type: 'business', target_id: tx.business_id, type: 'success',
    title: '🎉 Malipo Yamethibitishwa!',
    message: `Malipo yako ya TZS ${(tx.amount || 0).toLocaleString()} yamethibitishwa. Mfumo umefunguliwa kwa siku ${days}.`,
  }).then(() => {}, () => {});

  // Risiti: hifadhi tarehe ya mwisho kwenye muamala ili risiti ya leo
  // isiseme uongo baada ya mteja kuongeza siku nyingine mwezi ujao.
  await wekaInaisha(supabase, 'payment_transactions', tx.id, exp);
  const r = await somaRisiti(supabase, 'payment_transactions', tx.id);
  await tumaRisiti(supabase, {
    table: 'payment_transactions', id: tx.id,
    phone: tx.phone || bz?.phone, risiti_no: r?.risiti_no,
    amount: tx.amount, days, inaisha: exp, sms_at: r?.risiti_sms_at,
    kifurushi: kifurushiJina({ aina: RISITI.duka, plan: tx.plan }),
  });

  // Arifa kwa staff wa DukaLangu (SMS)
  await notifyStaff(supabase, tx);
  return { days, exp, risiti_no: r?.risiti_no || null };
}

export default async function handler(req, res) {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return res.status(500).json({ success: false, error: 'Server haijawekwa (SUPABASE_SERVICE_ROLE_KEY).' });
  }
  const action = (req.query?.action || '').toLowerCase();
  const supabase = db();

  // ============================================================
  // SIKU ZINAHESABIWA NA SEVA, SI NA KIVINJARI
  //
  // Zamani `days` ilitoka kwenye ombi la kivinjari na ikahifadhiwa
  // kama ilivyo. Mtu angeweza kutuma kiasi cha mwezi mmoja na
  // siku 3650. Sasa siku zinatokana na KIASI na BEI halisi
  // iliyoko kwenye database — chochote kinachotumwa na kivinjari
  // kinapuuzwa.
  // ============================================================
  const sikuHalisi = async ({ amount, plan }) => {
    let settings = {};
    try {
      const { data } = await supabase.from('system_settings').select('key,value')
        .in('key', ['system_price']);
      (data || []).forEach(r => { settings[r.key] = r.value; });
    } catch {}
    const bei = beiYaMwezi({ plan, settings, plans: PLANS });
    const r = sikuKutokaKiasi({ kiasi: amount, bei });
    return { ...r, bei };
  };

  try {
    // ===== 1. INITIATE =====
    if (action === 'initiate' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { business_id, business_name, user_email, phone, amount, plan, days, channel } = body;
      if (!business_id || !amount || !phone) {
        return res.status(400).json({ success: false, error: 'business_id, amount na namba ya simu zinahitajika.' });
      }
      // Kagua namba KABLA ya kugusa Snippe.
      //
      // `toMsisdn` inabadilisha chochote: '0812345678' inakuwa
      // '255812345678' — namba isiyopo Tanzania. Snippe anaikataa kwa
      // ujumbe wa Kiingereza wa kiufundi, na mteja anaona "malipo
      // yamegoma" bila kujua kosa liko kwenye namba yake.
      //
      // Ukaguzi ni ule ule uliopimwa unaotumika kwenye SMS: namba za
      // Tanzania zinaanza 06 au 07.
      const simuYaMalipo = simuSahihi(phone);
      if (!simuYaMalipo) {
        return res.status(400).json({ success: false,
          error: 'Namba ya simu si sahihi. Tumia namba ya Tanzania inayoanza 06 au 07, mfano 0712345678.' });
      }
      // Siku za kweli — kabla hatujamwomba mteja pesa.
      const muda = await sikuHalisi({ amount, plan });
      if (!muda.sawa) {
        return res.status(400).json({ success: false, error: muda.kosa });
      }

      const reference = 'DL-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();

      if (!SNIPPE_KEY) return res.status(500).json({ success: false, error: 'Snippe API key haijawekwa kwenye server.' });

      // Anzisha Snippe kwanza (USSD push kwa simu ya mteja)
      const gw = await snippeInitiate({ amount, phone: simuYaMalipo, reference, email: user_email, name: business_name });
      if (!gw.ok) return res.status(400).json({ success: false, error: gw.error });

      // Hifadhi muamala (pending) — provider_ref = reference ya Snippe (kwa webhook + polling)
      const { data: tx, error } = await supabase.from('payment_transactions').insert({
        business_id, business_name: business_name || null, user_email: user_email || null,
        // `days` ya kivinjari inapuuzwa kwa makusudi — ona maelezo juu.
        phone: simuYaMalipo, amount, plan: plan || 'basic', days: muda.siku,
        channel: channel || null, provider: 'snippe',
        provider_ref: gw.snippeRef, external_id: gw.snippeRef || null, status: 'pending',
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      return res.status(200).json({
        success: true, reference: gw.snippeRef, transaction_id: tx.id, mode: 'gateway',
        message: '📲 Angalia simu yako — weka PIN kuthibitisha malipo.',
      });
    }

    // ===== 1B. TEST (jaribu malipo bila gateway — inaiga malipo yaliyofaulu) =====
    if (action === 'test' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { business_id, business_name, user_email, phone, amount, plan, days } = body;
      if (!business_id) return res.status(400).json({ success: false, error: 'business_id inahitajika.' });
      const mudaT = await sikuHalisi({ amount: amount || 0, plan });
      const reference = 'TEST-' + Date.now().toString(36).toUpperCase();
      // Tengeneza muamala tayari umelipwa
      const { data: tx, error } = await supabase.from('payment_transactions').insert({
        business_id, business_name: business_name || null, user_email: user_email || null,
        phone: phone || null, amount: amount || 0, plan: plan || 'basic',
        days: mudaT.sawa ? mudaT.siku : 30,
        provider: 'test', provider_ref: reference, status: 'paid', paid_at: new Date().toISOString(),
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });
      // Washa biashara + tuma SMS kwa staff (kama malipo halisi)
      const act = await activateBusiness(supabase, tx);
      return res.status(200).json({ success: true, test: true, reference, message: '✅ JARIBIO: Malipo yameigwa, mfumo umejifungua, SMS zimetumwa kwa staff.', ...act });
    }

    // ===== MALIPO YALIYOKWAMA =====
    //
    // Hii ndiyo sababu halisi ya "nimelipa lakini mfumo haujafunguka".
    //
    // Mfumo ulikuwa unategemea njia mbili pekee: webhook ya Snippe, au
    // kivinjari kikiuliza kila sekunde 5 kwa dakika tatu. Zote mbili
    // zina mwanya:
    //   - Mteja akifunga app baada ya kuweka PIN, kivinjari kinakufa.
    //   - Dakika tatu zikiisha kabla hajamaliza, kivinjari kinaacha.
    //   - Webhook ikikosa kufika (mtandao, usanidi, saini), hakuna
    //     anayejua.
    // Matokeo: pesa imechukuliwa, muamala umekwama 'pending' milele,
    // na mteja amefungiwa nje akiwa amelipa.
    //
    // Kitendo hiki kinapitia miamala yote iliyokwama na kuuliza Snippe
    // moja kwa moja. Hakuna muamala unaobaki bila jibu.
    if (action === 'malipo_kagua') {
      const siri = process.env.CRON_SECRET;
      const kichwa = req.headers?.authorization || '';
      // Ruhusa: cron yenye siri, AU ombi la duka lenyewe kwa ref yake.
      const refMoja = req.query?.ref || '';
      if (!refMoja) {
        if (!siri) return res.status(503).json({ success: false, error: 'CRON_SECRET haijawekwa.' });
        if (kichwa !== `Bearer ${siri}`) return res.status(401).json({ success: false, error: 'Hairuhusiwi.' });
      }
      if (!SNIPPE_KEY) return res.status(503).json({ success: false, error: 'SNIPPE_KEY haijawekwa.' });

      // Siku 7 za nyuma zinatosha: zaidi ya hapo Snippe mwenyewe
      // ameshafuta muamala.
      const tangu = new Date(Date.now() - 7 * 86400000).toISOString();
      let q = supabase.from('payment_transactions').select('*').eq('status', 'pending');
      if (refMoja) q = q.eq('provider_ref', refMoja);
      else q = q.gte('created_at', tangu).limit(200);
      const { data: zilizokwama, error: ze } = await q;
      if (ze) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ze) });

      const matokeo = { zimekaguliwa: 0, zimefunguliwa: 0, zimeshindwa: 0, bado: 0 };
      for (const tx of (zilizokwama || [])) {
        matokeo.zimekaguliwa++;
        let gs = null;
        try { gs = await snippeStatus(tx.provider_ref); } catch (_) { gs = null; }
        if (!gs) { matokeo.bado++; continue; }

        if (gs.paid) {
          const { data: dai } = await supabase.from('payment_transactions')
            .update({ status: 'paid', paid_at: new Date().toISOString() })
            .eq('id', tx.id).eq('status', 'pending').select();
          if (!dai || !dai.length) continue;      // mwingine ameshaidai
          await activateBusiness(supabase, tx);
          matokeo.zimefunguliwa++;
        } else if (gs.failed) {
          await supabase.from('payment_transactions').update({ status: 'failed' }).eq('id', tx.id);
          matokeo.zimeshindwa++;
        } else {
          matokeo.bado++;
        }
      }

      // Mwambie admin pale tu kuna kilichofunguliwa — ukimya ni
      // habari njema, na SMS zisizo na habari zinafundisha watu
      // kuzipuuza.
      if (matokeo.zimefunguliwa > 0 && !refMoja) {
        await arifaViongozi(supabase,
          `Malipo ${matokeo.zimefunguliwa} yaliyokuwa yamekwama yamekamilishwa na mifumo yao imefunguliwa. DUKALANGU`);
      }
      return res.status(200).json({ success: true, ...matokeo });
    }

    // ===== 2. WEBHOOK (Snippe inathibitisha) =====
    if (action === 'webhook' && req.method === 'POST') {
      const raw = await readRawBody(req);
      if (!verifyWebhook(req, raw)) return res.status(401).json({ success: false, error: 'Webhook si halali.' });
      const payload = parseJSON(raw);
      const data = payload.data || {};
      const ref = data.reference || data.public_reference || data.metadata?.reference || payload.reference;
      const evt = (payload.type || payload.event || '').toLowerCase();
      const st = (data.status || '').toLowerCase();
      const isPaid = evt === 'payment.completed' || ['completed', 'succeeded', 'success', 'successful', 'paid'].includes(st);
      const isFailed = evt === 'payment.failed' || ['failed', 'voided', 'expired', 'reversed', 'cancelled'].includes(st);
      if (!ref) return res.status(400).json({ success: false, error: 'Hakuna reference.' });

      // Kama ni ununuzi wa BANDO LA SMS (reference inaanza na SMS-)
      if (String(ref).startsWith('SMS-')) {
        const { data: buy } = await supabase.from('sms_purchases').select('*').eq('provider_ref', ref).maybeSingle();
        if (!buy) return res.status(200).json({ success: true, message: 'Ununuzi haujapatikana (imepuuzwa).' });
        if (buy.status === 'paid') return res.status(200).json({ success: true, message: 'Tayari imethibitishwa.' });
        if (isPaid) {
          await supabase.from('sms_purchases').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', buy.id);
          await creditSms(supabase, buy.business_id, buy.sms_count, `Umenunua bando la SMS ${buy.sms_count}.`);
          return res.status(200).json({ success: true, message: 'Bando la SMS limeongezwa.' });
        }
        if (isFailed) {
          await supabase.from('sms_purchases').update({ status: 'failed' }).eq('id', buy.id);
        }
        return res.status(200).json({ success: true, message: 'Imepokewa.' });
      }

      // Kama ni MALIPO YA DENI LA MFANYAKAZI (DENI-)
      //
      // Hapa ndipo deni linapungua. Kivinjari hakiwezi kufika
      // hapa: kinga inaruhusu kuanzisha 'pending' pekee.
      if (String(ref).startsWith('DENI-')) {
        const { data: lipo } = await supabase.from('staff_debt_payments')
          .select('*').eq('provider_ref', ref).maybeSingle();
        if (!lipo) return res.status(200).json({ success: true, message: 'Malipo ya deni hayajapatikana (imepuuzwa).' });
        if (lipo.status === 'paid') return res.status(200).json({ success: true, message: 'Tayari imethibitishwa.' });
        if (isPaid) {
          const { error: uErr } = await supabase.from('staff_debt_payments').update({
            status: 'paid', paid_at: new Date().toISOString(),
            external_id: data.transaction_id || lipo.external_id,
          }).eq('id', lipo.id);
          if (uErr) {
            // Mtu amelipa pesa yake. Kama hatukuweza kuandika,
            // LAZIMA tuseme — si kurudisha 200 kimyakimya.
            console.error('[DENI] malipo yameshindwa kuandikwa:', ref, uErr.message);
            return res.status(500).json({ success: false,
              error: 'Malipo yamepokewa lakini hayakuandikwa: ' + kosaLaDb(uErr) });
          }
          await deniLimelipwa(supabase, { ...lipo, status: 'paid' });
          return res.status(200).json({ success: true, message: 'Deni limepunguzwa.' });
        }
        if (isFailed) await supabase.from('staff_debt_payments').update({ status: 'failed' }).eq('id', lipo.id);
        return res.status(200).json({ success: true, message: 'Imepokewa.' });
      }

      // Kama ni MALIPO YA UWAKALA (reference inaanza na WK-)
      // Hii inarudi hapa hapa, kwa hiyo haifiki kamwe kwenye
      // activateBusiness() — malipo ya uwakala HAYAFUNGUI duka.
      if (String(ref).startsWith('WK-')) {
        const { data: pay } = await supabase.from('wakala_payments')
          .select('*').eq('provider_ref', ref).maybeSingle();
        if (!pay) return res.status(200).json({ success: true, message: 'Malipo ya uwakala hayajapatikana (imepuuzwa).' });
        if (pay.status === 'paid') return res.status(200).json({ success: true, message: 'Tayari imethibitishwa.' });
        if (isPaid) {
          await supabase.from('wakala_payments')
            .update({ external_id: data.transaction_id || pay.external_id }).eq('id', pay.id);
          const { data: act } = await supabase.rpc('dl_wakala_activate', { p_ref: ref });
          await risitiYaUwakala(supabase, ref, act);
          return res.status(200).json({ success: true, message: 'Uwakala umeongezewa siku.', ...(act || {}) });
        }
        if (isFailed) await supabase.from('wakala_payments').update({ status: 'failed' }).eq('id', pay.id);
        return res.status(200).json({ success: true, message: 'Imepokewa.' });
      }

      // Kama ni event ya PAYOUT (kutoa pesa), sasisha jedwali la payouts
      if (evt.startsWith('payout')) {
        const { data: po } = await supabase.from('payouts').select('*').eq('provider_ref', ref).maybeSingle();
        if (po && po.status !== 'completed') {
          const newSt = evt === 'payout.completed' || isPaid ? 'completed' : (isFailed ? 'failed' : po.status);
          await supabase.from('payouts').update({ status: newSt, external_id: data.transaction_id || po.external_id, completed_at: newSt === 'completed' ? new Date().toISOString() : null }).eq('id', po.id);
        }
        return res.status(200).json({ success: true, message: 'Payout imepokewa.' });
      }

      const { data: tx } = await supabase.from('payment_transactions').select('*').eq('provider_ref', ref).maybeSingle();
      if (!tx) return res.status(200).json({ success: true, message: 'Muamala haujapatikana (imepuuzwa).' });
      if (tx.status === 'paid') return res.status(200).json({ success: true, message: 'Tayari imethibitishwa.' });

      if (isPaid) {
        // Dai safu KABLA ya kuwasha. `.eq('status','pending')` inamaanisha
        // mshindi mmoja tu: webhook na kivinjari vikifika pamoja, wa pili
        // anakuta safu haipo tena na anaruka. Bila hili mteja angeweza
        // kupata siku 60 badala ya 30, na wafanyakazi SMS mbili.
        const { data: dai } = await supabase.from('payment_transactions')
          .update({ status: 'paid', external_id: data.transaction_id || tx.external_id, paid_at: new Date().toISOString() })
          .eq('id', tx.id).eq('status', 'pending').select();
        if (!dai || !dai.length)
          return res.status(200).json({ success: true, message: 'Tayari imethibitishwa na njia nyingine.' });
        const act = await activateBusiness(supabase, tx);
        return res.status(200).json({ success: true, message: 'Malipo yamethibitishwa, mfumo umefunguliwa.', risiti_no: act.risiti_no });
      } else if (isFailed) {
        await supabase.from('payment_transactions').update({ status: 'failed', external_id: data.transaction_id || tx.external_id }).eq('id', tx.id);
        return res.status(200).json({ success: true, message: 'Malipo hayakufaulu.' });
      }
      return res.status(200).json({ success: true, message: 'Imepokewa.' });
    }

    // ===== 3. STATUS (+ polling ya Snippe kama webhook imechelewa) =====
    if (action === 'status') {
      const ref = req.query?.ref;
      if (!ref) return res.status(400).json({ success: false, error: 'ref inahitajika.' });
      const { data: tx } = await supabase.from('payment_transactions').select('*').eq('provider_ref', ref).maybeSingle();
      if (!tx) return res.status(404).json({ success: false, error: 'Haijapatikana.' });

      if (tx.status === 'pending' && SNIPPE_KEY) {
        const gs = await snippeStatus(ref);
        if (gs?.paid) {
          const { data: dai } = await supabase.from('payment_transactions')
            .update({ status: 'paid', paid_at: new Date().toISOString() })
            .eq('id', tx.id).eq('status', 'pending').select();
          if (!dai || !dai.length) {
            // Webhook imeshatangulia. Soma risiti iliyopo badala ya
            // kuwasha mara ya pili.
            const rs2 = await somaRisiti(supabase, 'payment_transactions', tx.id);
            return res.status(200).json({ success: true, status: 'paid', amount: tx.amount, days: tx.days, activated: true, risiti_no: rs2?.risiti_no || null, inaisha: rs2?.inaisha || null });
          }
          const act = await activateBusiness(supabase, tx);
          return res.status(200).json({ success: true, status: 'paid', amount: tx.amount, days: tx.days, activated: true, risiti_no: act.risiti_no, inaisha: act.exp });
        } else if (gs?.failed) {
          await supabase.from('payment_transactions').update({ status: 'failed' }).eq('id', tx.id);
          return res.status(200).json({ success: true, status: 'failed', amount: tx.amount, days: tx.days });
        }
      }
      // Webhook ikiwa imeshathibitisha kabla yetu, risiti tayari ipo
      const rs = tx.status === 'paid' ? await somaRisiti(supabase, 'payment_transactions', tx.id) : null;
      return res.status(200).json({
        success: true, status: tx.status, amount: tx.amount, days: tx.days, paid_at: tx.paid_at,
        risiti_no: rs?.risiti_no || null, inaisha: rs?.inaisha || null,
        external_id: tx.external_id || null, channel: tx.channel || null, plan: tx.plan || null,
      });
    }

    // ============================================================
    // TIKETI: ARIFA KWA WAFANYAKAZI
    //
    // Hii lazima iwe hapa, si kwenye kivinjari. Mteja anayetuma
    // tiketi hana ruhusa ya kusoma orodha ya wapokeaji (RLS
    // inamzuia, kwa usahihi) — kwa hiyo kivinjari chake kiliona
    // orodha tupu na hakuna SMS iliyowahi kutoka.
    //
    // Pia: namba za simu za wafanyakazi hazipaswi kushuka
    // kwenye kivinjari cha mteja hata kidogo.
    //
    // Kurudiwa kunazuiwa na `sms_kazi_at`: tiketi moja, arifa moja.
    // ============================================================
    if (action === 'tiketi_arifa' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const id = body?.ticket_id;
      if (!id) return res.status(400).json({ success: false, error: 'ticket_id inahitajika.' });

      const { data: t, error: te } = await supabase.from('support_tickets').select('*').eq('id', id).maybeSingle();
      if (te || !t) return res.status(404).json({ success: false, error: 'Tiketi haijapatikana.' });
      if (t.sms_kazi_at) return res.status(200).json({ success: true, skipped: true, reason: 'Arifa tayari imetumwa.' });

      const { data: cfgRows } = await supabase.from('settings').select('key,value')
        .in('key', ['arifa_kazi_enabled', 'arifa_tiketi_enabled']);
      const c = {}; (cfgRows || []).forEach(r => { c[r.key] = r.value; });
      if (c.arifa_kazi_enabled === 'false' || c.arifa_tiketi_enabled === 'false')
        return res.status(200).json({ success: true, skipped: true, reason: 'Arifa za tiketi zimezimwa.' });

      // Wapokeaji wanatoka kwenye `users` kwa cheo chao — hakuna
      // orodha nyingine ya kutunza. Mtu akiajiriwa au kuondoka,
      // arifa zinafuata mara moja.
      let watu = [];
      try {
        const { data, error } = await supabase.from('users').select('*');
        if (error) return res.status(200).json({ success: true, sent: 0, reason: 'Imeshindikana kusoma wafanyakazi.' });
        watu = data || [];
      } catch { return res.status(200).json({ success: true, sent: 0 }); }

      // Wakala apate za wateja WAKE pekee — promo code inatoka
      // kwenye biashara yenyewe, si kwenye ombi la kivinjari.
      let promo = null;
      if (t.business_id) {
        const { data: bz } = await supabase.from('businesses').select('promo_code').eq('id', t.business_id).maybeSingle();
        promo = bz?.promo_code || null;
      }

      const wapokeaji = wapokeajiWaTiketi(watu, { priority: t.priority, promo_code: promo });
      const ujumbe = smsTiketiKazi({
        no: t.ticket_no, biashara: t.business_name, kitengo: t.kitengo,
        priority: t.priority, simu: t.phone,
      });

      let sent = 0;
      for (const m of wapokeaji) {
        if (!m.phone) continue;
        try {
          // Hakuna business_id: arifa ni gharama ya DukaLangu
          const r = await fetch(`${APP_URL}/api/send-sms`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: m.phone, message: ujumbe }),
          });
          const d = await r.json().catch(() => ({}));
          if (d?.success) sent++;
        } catch { /* mmoja akishindikana, wengine waendelee */ }
      }

      try { await supabase.from('support_tickets').update({ sms_kazi_at: new Date().toISOString() }).eq('id', id); } catch { /* safu haipo */ }
      return res.status(200).json({ success: true, sent, waliopangwa: wapokeaji.length });
    }

    // ===== 4. PAYOUT: SALIO (balance) =====
    if (action === 'payout_balance') {
      if (!SNIPPE_KEY) return res.status(500).json({ success: false, error: 'Snippe API key haijawekwa.' });
      const b = await snippeBalance();
      return res.status(b.ok ? 200 : 400).json({ success: b.ok, balance: b.balance || 0, error: b.error });
    }

    // ===== 5. PAYOUT: ADA (fee) =====
    if (action === 'payout_fee') {
      const amount = parseFloat(req.query?.amount || '0');
      if (!amount) return res.status(400).json({ success: false, error: 'amount inahitajika.' });
      const f = await snippeFee(amount);
      // `raw` inarudishwa ili mhasibu aone Snippe wenyewe walisemaje —
      // kiasi, ada na jumla — badala ya kuamini hesabu yetu tu.
      return res.status(200).json({ success: true, fee: f.fee || 0, total: f.total || 0, raw: f.raw || null });
    }

    // ===== 6. PAYOUT: ANZISHA OMBI (request) — mhasibu, hakuna pesa inayotoka bado =====
    if (action === 'payout_request' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { amount, method = 'mobile', channel, recipient_number, recipient_name, bank_code, reason } = body;

      // Hapo awali kitendo hiki hakikuwa na uthibitisho wowote:
      // yeyote angeweza kutengeneza ombi la malipo, na jina la
      // "aliyeomba" liliandikwa na anayetuma ombi lenyewe. Pesa
      // haikuweza kutoka bila idhini, lakini kumbukumbu
      // ingeweza kudanganya kuhusu nani aliomba.
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      if (!['admin', 'accountant', 'marketing'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Hauruhusiwi kuomba malipo.' });
      const requested_by = mimi.name || mimi.email;
      const requested_by_id = mimi.id;

      if (!amount || amount <= 0) return res.status(400).json({ success: false, error: 'Weka kiasi sahihi.' });
      if (!recipient_number) return res.status(400).json({ success: false, error: 'Weka namba ya kupokea.' });
      if (!reason || !reason.trim()) return res.status(400).json({ success: false, error: 'Andika sababu ya matumizi.' });

      const reference = 'PO-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();
      const feeRes = await snippeFee(amount);

      // Thibitisha jina la mpokeaji hapa server — tusiamini kilichotumwa na client
      let verifiedName = null, verifyNote = null;
      if (method === 'mobile') {
        const lk = await lookupName(recipient_number);
        if (lk.ok) verifiedName = lk.name;
        else verifyNote = lk.error;
      }

      const { data: po, error } = await supabase.from('payouts').insert({
        amount, fee: feeRes.fee || 0, method, channel: channel || null,
        recipient_name: verifiedName || recipient_name || null,
        verified_name: verifiedName, verify_note: verifyNote,
        recipient_number, bank_code: bank_code || null,
        reason: reason.trim(), provider: 'snippe', provider_ref: reference,
        status: 'pending_approval', admin_approved: false, marketing_approved: false,
        requested_by: requested_by || null, requested_by_id: requested_by_id || null,
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      // Arifa Admin + Marketing waidhinishe
      await notifyApprovers(supabase, po);

      return res.status(200).json({
        success: true, payout_id: po.id, fee: feeRes.fee || 0,
        verified_name: verifiedName, verify_note: verifyNote,
        message: verifiedName
          ? `✅ Ombi limetumwa kwa idhini. Mpokeaji amethibitishwa: ${verifiedName}.`
          : '✅ Ombi limetumwa kwa Admin na Marketing kwa idhini.',
      });
    }

    // ===== 7. PAYOUT: IDHINISHA (approve) — Admin au Marketing =====
    if (action === 'payout_approve' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { payout_id } = body;
      if (!payout_id) return res.status(400).json({ success: false, error: 'payout_id inahitajika.' });

      // Cheo kinatoka kwenye TOKENI, si kwenye ombi.
      // Hapo awali `role` na `approver_name` zilichukuliwa kutoka
      // kwenye ombi bila kuthibitishwa — mtu yeyote angeweza
      // kutuma maombi mawili, moja likisema 'admin' na jingine
      // 'marketing', na pesa ikatoka bila mtu kuidhinisha.
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      const role = mimi.role;
      const approver_name = mimi.name || (role === 'admin' ? 'Msimamizi' : 'Afisa Masoko');
      if (!['admin', 'marketing'].includes(role))
        return res.status(403).json({ success: false, error: 'Ni Msimamizi au Afisa Masoko pekee wanaoidhinisha.' });

      const { data: po, error: ge } = await supabase.from('payouts').select('*').eq('id', payout_id).single();
      if (ge || !po) return res.status(404).json({ success: false, error: 'Ombi halikupatikana.' });
      if (po.status !== 'pending_approval' && po.status !== 'approved')
        return res.status(400).json({ success: false, error: 'Ombi hili haliwezi kuidhinishwa (hali: ' + po.status + ').' });

      const now = new Date().toISOString();
      const upd = {};
      if (role === 'admin') { upd.admin_approved = true; upd.admin_approved_by = approver_name || 'Admin'; upd.admin_approved_at = now; }
      if (role === 'marketing') { upd.marketing_approved = true; upd.marketing_approved_by = approver_name || 'Marketing'; upd.marketing_approved_at = now; }

      const adminOk = role === 'admin' ? true : po.admin_approved;
      const mktOk = role === 'marketing' ? true : po.marketing_approved;
      const bothApproved = adminOk && mktOk;
      upd.status = bothApproved ? 'approved' : 'pending_approval';

      const { data: updated, error: ue } = await supabase.from('payouts').update(upd).eq('id', payout_id).select().single();
      if (ue) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ue) });

      // Idhini zote mbili zikiisha → tuma pesa otomatiki
      if (bothApproved) {
        if (!SNIPPE_KEY) return res.status(500).json({ success: false, error: 'Snippe API key haijawekwa; idhini imehifadhiwa lakini pesa haijatoka.' });
        const gw = await executePayout(supabase, updated);
        if (!gw.ok) return res.status(200).json({ success: true, approved: true, dispatched: false, error: gw.error, message: '⚠️ Idhini zote zimekamilika lakini kutuma pesa kumeshindwa: ' + (gw.error || '') });
        return res.status(200).json({ success: true, approved: true, dispatched: true, message: '✅ Idhini zote zimekamilika — pesa imetumwa.' });
      }
      const waiting = role === 'admin' ? 'Marketing' : 'Admin';
      return res.status(200).json({ success: true, approved: true, dispatched: false, message: `✅ Umeidhinisha. Sasa inasubiri idhini ya ${waiting}.` });
    }

    // ===== 8. PAYOUT: KATAA (reject) — Admin au Marketing =====
    if (action === 'payout_reject' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { payout_id, reason } = body;
      if (!payout_id) return res.status(400).json({ success: false, error: 'payout_id inahitajika.' });
      // Cheo kutoka kwenye tokeni, si kwenye ombi. Kukataa hakutoi
      // pesa, lakini mtu asiyehusika angeweza kuzuia malipo yote.
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      const role = mimi.role;
      const approver_name = mimi.name || role;
      if (!['admin', 'marketing'].includes(role)) return res.status(403).json({ success: false, error: 'Ni Msimamizi au Afisa Masoko pekee wanaoweza kukataa.' });
      const { data: updated, error } = await supabase.from('payouts').update({
        status: 'rejected', rejected_by: approver_name || role, rejected_reason: reason || null,
      }).eq('id', payout_id).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });
      await supabase.from('notifications').insert({
        target_type: 'role', target_id: 'accountant', type: 'error',
        title: '❌ Ombi la Kutoa Pesa Limekataliwa',
        message: `Ombi lako la TZS ${(updated.amount || 0).toLocaleString()} limekataliwa na ${approver_name || role}.${reason ? ' Sababu: ' + reason : ''}`,
      }).then(() => {}, () => {});
      return res.status(200).json({ success: true, message: 'Ombi limekataliwa.' });
    }

    // ===== 9. PAYOUT: ORODHA (list) =====
    if (action === 'payout_list') {
      const status = req.query?.status;
      let q = supabase.from('payouts').select('*').order('created_at', { ascending: false }).limit(50);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });
      return res.status(200).json({ success: true, payouts: data || [] });
    }

    // ===== 10. SMS: SALIO LA DUKA (+ bando la mwezi) =====
    if (action === 'sms_balance') {
      const businessId = req.query?.business_id;
      if (!businessId) return res.status(400).json({ success: false, error: 'business_id inahitajika.' });
      const balance = await grantMonthlyQuota(supabase, businessId);
      if (balance == null) return res.status(404).json({ success: false, error: 'Biashara haijapatikana.' });
      return res.status(200).json({ success: true, balance });
    }

    // ===== 11. SMS: NUNUA BANDO =====
    if (action === 'sms_buy' && req.method === 'POST') {
      if (!SNIPPE_KEY) return res.status(500).json({ success: false, error: 'Snippe API key haijawekwa.' });
      const body = parseJSON(await readRawBody(req));
      const { business_id, business_name, phone, bundle_id, sms_count, amount, user_email } = body;
      if (!business_id || !phone || !sms_count || !amount) {
        return res.status(400).json({ success: false, error: 'business_id, simu, sms_count na amount zinahitajika.' });
      }
      const reference = 'SMS-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();
      const gw = await snippeInitiate({ amount, phone, reference, email: user_email, name: business_name });
      if (!gw.ok) return res.status(400).json({ success: false, error: gw.error });

      const { data: buy, error } = await supabase.from('sms_purchases').insert({
        business_id, bundle_id: bundle_id || null, sms_count, amount,
        provider: 'snippe', provider_ref: gw.snippeRef, status: 'pending',
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      return res.status(200).json({
        success: true, reference: gw.snippeRef, purchase_id: buy.id,
        message: '📲 Angalia simu yako — weka PIN kununua bando.',
      });
    }

    // ===== 12. SMS: HALI YA UNUNUZI (polling) =====
    if (action === 'sms_status') {
      const ref = req.query?.reference;
      if (!ref) return res.status(400).json({ success: false, error: 'reference inahitajika.' });
      const { data: buy } = await supabase.from('sms_purchases').select('*').eq('provider_ref', ref).maybeSingle();
      if (!buy) return res.status(404).json({ success: false, error: 'Ununuzi haujapatikana.' });
      if (buy.status === 'paid') {
        const { data: b } = await supabase.from('businesses').select('sms_balance').eq('id', buy.business_id).maybeSingle();
        return res.status(200).json({ success: true, status: 'paid', balance: b?.sms_balance || 0 });
      }
      // Bado pending — uliza Snippe moja kwa moja (webhook inaweza kuchelewa)
      const gw = await snippeStatus(ref);
      if (gw.ok && ['completed', 'succeeded', 'success', 'successful', 'paid'].includes(String(gw.status || '').toLowerCase())) {
        await supabase.from('sms_purchases').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', buy.id);
        const balance = await creditSms(supabase, buy.business_id, buy.sms_count, `Umenunua bando la SMS ${buy.sms_count}.`);
        return res.status(200).json({ success: true, status: 'paid', balance });
      }
      return res.status(200).json({ success: true, status: buy.status });
    }

    // ===== 13. ANGALIA JINA LA MMILIKI WA NAMBA =====
    // ===== MALIPO YA UWAKALA =====
    // 18,300 kwa asiye na duka; 13,000 kwa aliye nalo (jumla 28,000).
    // Ni tofauti kabisa na malipo ya duka: jedwali lake, reference
    // yake (WK-), na haiwashi duka hata kidogo.
    // ============================================================
    // DENI: ARIFA YA DENI JIPYA
    //
    // Inatumwa na SERVER, si na kivinjari cha mhasibu. Kivinjari
    // kikifungwa au mtandao ukikatika baada ya kuhifadhi deni,
    // mfanyakazi asingejua kabisa kwamba anadaiwa.
    //
    // sms_at inazuia kurudia: mhasibu akibofya mara mbili,
    // mfanyakazi hapokei SMS mbili.
    //
    // Pia inaandika kwenye arifa_kazi_log ili ukumbusho wa
    // asubuhi usimtumie SMS ya pili siku ile ile.
    // ============================================================
    // ============================================================
    // UCHUNGUZI WA UFUNGUO
    //
    // Kuwepo kwa SUPABASE_SERVICE_ROLE_KEY kwenye Vercel
    // HAKUTOSHI — thamani yake inaweza kuwa ufunguo wa anon
    // uliobandikwa mahali pabaya. Hapo API inajiona ina mamlaka
    // wakati haina, na kila kosa linaonekana kama "data haipo".
    //
    // Hii inasoma cheo kilichomo NDANI ya ufunguo (si ufunguo
    // wenyewe) na kujaribu kusoma jedwali linalolindwa.
    // Hairudishi siri yoyote.
    // ============================================================
    if (action === 'afya_ufunguo') {
      // Uchunguzi hauwezi kutegemea kitu kinachochunguzwa.
      // Kuthibitisha kwa token PEKEE — si kwa kusoma jedwali la
      // users, kwa sababu kusoma huko ndiko kunakoweza kuwa
      // kumevunjika. Mwanzoni kadi hii ilijifungia yenyewe nje.
      const h = req.headers?.authorization || req.headers?.Authorization || '';
      const token = String(h).replace(/^Bearer\s+/i, '').trim();
      const niCron = process.env.CRON_SECRET && token === process.env.CRON_SECRET;

      let ameingia = false, baruaYake = '';
      if (token && !niCron) {
        const { data: au } = await supabase.auth.getUser(token);
        if (au?.user) { ameingia = true; baruaYake = (au.user.email || '').toLowerCase().trim(); }
      }
      if (!ameingia && !niCron)
        return res.status(401).json({ success: false,
          error: 'Ingia mfumoni kwanza, kisha jaribu tena.' });

      const mimi = await mwombaji(supabase, req);

      // Cheo kinatoka kwenye kipimo kimoja kinachotumika na API nzima
      // (CHEO_UFUNGUO juu). Kisiwe na nakala mbili zinazoweza kutofautiana.
      const cheoUf = CHEO_UFUNGUO;

      const jaribu = async (t) => {
        const { error, count } = await supabase.from(t)
          .select('id', { count: 'exact', head: true });
        return error ? { ok: false, kosa: error.message, code: error.code } : { ok: true, idadi: count };
      };

      return res.status(200).json({
        success: true,
        ufunguo_umewekwa: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        cheo_cha_ufunguo: cheoUf,
        ni_sahihi: NI_SERVICE,
        barua_yako: baruaYake || '(cron)',
        unaonekana_kama: mimi?.role || '(server haikuweza kusoma cheo chako)',
        safu_yako_imesomeka: mimi ? !mimi.safu_imeshindikana : false,
        kosa_la_safu_yako: mimi?.kosa_la_safu || null,
        admin_email_imewekwa: !!ADMIN_EMAIL,
        staff_debts: await jaribu('staff_debts'),
        users: await jaribu('users'),
        ushauri: NI_SERVICE
          ? 'Ufunguo unaonekana sawa.'
          : cheoUf === 'hakuna'
            ? 'Hakuna ufunguo. Weka SUPABASE_SERVICE_ROLE_KEY kwenye Vercel, kisha Redeploy.'
            : cheoUf === 'haijulikani'
              ? 'Ufunguo haueleweki. Hakiki umenakili ufunguo mzima wa service_role.'
              : `Ufunguo uliowekwa ni wa ${cheoUf.toUpperCase()}, si service_role. Badilisha thamani yake kwenye Vercel, kisha Redeploy.`,
      });
    }

    if (action === 'deni_arifa' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { debt_id } = body;
      if (!debt_id) return res.status(400).json({ success: false, error: 'debt_id inahitajika.' });

      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia upya kisha jaribu tena.' });
      if (!['accountant', 'admin'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Mhasibu au msimamizi pekee.' });

      // Kosa la kusoma LAZIMA lisemwe. Likifichwa, kinga
      // inayozuia kusoma inaonekana kama "deni halipo" — na mtu
      // anatafuta tatizo mahali pasipo na tatizo.
      const { data: deni, error: dErr } = await supabase.from('staff_debts')
        .select('*').eq('id', debt_id).maybeSingle();
      if (dErr) return res.status(500).json({ success: false,
        error: 'Server imeshindwa kusoma deni: ' + kosaLaDb(dErr) });
      if (!deni) return res.status(404).json({ success: false,
        error: NI_SERVICE
          ? 'Deni halijapatikana.'
          : 'Server haioni deni hili. ' + ONYO_UFUNGUO });
      if (deni.sms_at) return res.status(200).json({ success: true, tayari: true, message: 'SMS tayari imetumwa.' });

      const { data: mtu, error: uErr } = await supabase.from('users')
        .select('id,name,phone,is_active').eq('id', deni.user_id).maybeSingle();
      if (uErr) return res.status(500).json({ success: false,
        error: 'Server imeshindwa kusoma mfanyakazi: ' + kosaLaDb(uErr) });
      if (!mtu?.phone)
        return res.status(200).json({ success: true, hakuna_simu: true,
          message: `${mtu?.name || 'Mfanyakazi'} hana namba ya simu — hajaarifiwa.` });

      const message = smsDeniJipya({
        kichwa: deni.kichwa, kiasi: deni.amount, due_date: deni.due_date,
      });
      const r = await fetch(`${APP_URL}/api/send-sms`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: mtu.phone, message }),
      });
      const d = await r.json().catch(() => ({}));
      if (!d?.success)
        return res.status(400).json({ success: false, error: d?.error || 'SMS imeshindwa kutumwa.' });

      await supabase.from('staff_debts')
        .update({ sms_at: new Date().toISOString() }).eq('id', debt_id);

      // Asipate SMS mbili leo (hii + ukumbusho wa asubuhi)
      try {
        await supabase.from('arifa_kazi_log').insert({
          aina: 'deni', simu: mtu.phone, kitu: '', ujumbe: String(message).slice(0, 400),
        });
      } catch { /* jedwali halipo */ }

      return res.status(200).json({ success: true, message: `SMS imetumwa kwa ${mtu.name || 'mfanyakazi'}.` });
    }

    // ============================================================
    // DENI: ANZISHA MALIPO (push ya USSD kwenye simu)
    //
    // Mfanyakazi anaweka namba yake na kiasi anacholipa, anapokea
    // push, anaweka PIN. Deni linapungua pale webhook
    // inapothibitisha — si hapa.
    //
    // KIASI kinakaguliwa dhidi ya salio halisi. Mtu asiweze
    // kutuma kiasi kikubwa kuliko deni lake na kupoteza pesa,
    // wala kutuma sifuri.
    // ============================================================
    if (action === 'deni_lipa' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { debt_id, phone, amount } = body;
      if (!debt_id || !phone || !amount)
        return res.status(400).json({ success: false, error: 'debt_id, namba ya simu na kiasi zinahitajika.' });
      if (!SNIPPE_KEY) return res.status(500).json({ success: false, error: 'Snippe API key haijawekwa kwenye server.' });

      // NANI analipa — kutoka token, si kutoka ombi
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia upya kisha jaribu tena.' });

      const { data: deni, error: dErr } = await supabase.from('staff_debts_view')
        .select('*').eq('id', debt_id).maybeSingle();
      if (dErr) return res.status(500).json({ success: false,
        error: 'Server imeshindwa kusoma deni: ' + kosaLaDb(dErr) });
      if (!deni) return res.status(404).json({ success: false,
        error: NI_SERVICE ? 'Deni halijapatikana.' : 'Server haioni deni hili. ' + ONYO_UFUNGUO });
      if (deni.user_id !== mimi.id)
        return res.status(403).json({ success: false, error: 'Hili si deni lako.' });
      if (deni.status === 'cancelled')
        return res.status(400).json({ success: false, error: 'Deni hili limefutwa — hakuna cha kulipa.' });

      const salio = Number(deni.salio || 0);
      if (salio <= 0) return res.status(400).json({ success: false, error: 'Deni hili limeshalipwa.' });

      const kiasi = Math.min(Math.round(Number(amount) || 0), Math.round(salio));
      if (kiasi < 1) return res.status(400).json({ success: false, error: 'Kiasi si sahihi.' });

      // Malipo yanayosubiri tayari? Yasijirudie bila sababu.
      const { data: zinazosubiri } = await supabase.from('staff_debt_payments')
        .select('id,created_at').eq('debt_id', debt_id).eq('status', 'pending')
        .gte('created_at', new Date(Date.now() - 5 * 60000).toISOString());
      if (zinazosubiri && zinazosubiri.length)
        return res.status(400).json({ success: false,
          error: 'Kuna malipo unayosubiri tayari. Angalia simu yako, au subiri dakika 5.' });

      const reference = 'DENI-' + Date.now().toString(36).toUpperCase()
        + Math.random().toString(36).substr(2, 4).toUpperCase();

      const gw = await snippeInitiate({ amount: kiasi, phone, reference, email: mimi.email, name: mimi.name });
      if (!gw.ok) return res.status(400).json({ success: false, error: gw.error });

      const { data: lipo, error } = await supabase.from('staff_debt_payments').insert({
        debt_id, user_id: mimi.id, amount: kiasi, phone, njia: 'simu',
        provider_ref: gw.snippeRef || reference, external_id: gw.snippeRef || null,
        status: 'pending',
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      return res.status(200).json({
        success: true, payment_id: lipo.id, reference: gw.snippeRef || reference, amount: kiasi,
        message: `📲 Angalia simu yako — weka PIN kuthibitisha TZS ${kiasi.toLocaleString('en-US')}.`,
      });
    }

    // Hali ya malipo ya deni (kama webhook imechelewa)
    if (action === 'deni_status') {
      const ref = String(req.query.reference || '');
      if (!ref) return res.status(400).json({ success: false, error: 'reference inahitajika.' });
      const { data: lipo } = await supabase.from('staff_debt_payments')
        .select('*').eq('provider_ref', ref).maybeSingle();
      if (!lipo) return res.status(404).json({ success: false, error: 'Malipo hayajapatikana.' });

      // Webhook ikichelewa, uliza Snippe moja kwa moja
      if (lipo.status === 'pending') {
        // snippeStatus inarudisha null ikishindwa — si { ok }
        const st = await snippeStatus(ref);
        if (st?.paid) {
          await supabase.from('staff_debt_payments')
            .update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', lipo.id);
          await deniLimelipwa(supabase, { ...lipo, status: 'paid' });
          lipo.status = 'paid';
        } else if (st?.failed) {
          await supabase.from('staff_debt_payments').update({ status: 'failed' }).eq('id', lipo.id);
          lipo.status = 'failed';
        }
      }
      const { data: deni } = await supabase.from('staff_debts_view')
        .select('salio,hali').eq('id', lipo.debt_id).maybeSingle();
      return res.status(200).json({ success: true, status: lipo.status,
        amount: lipo.amount, salio: deni?.salio ?? null, hali: deni?.hali ?? null });
    }

    // ============================================================
    // DENI: MALIPO YA MKONONI (mhasibu anaandika fedha taslimu)
    //
    // Haipitii Snippe, kwa hiyo inakuwa 'paid' mara moja. Ndiyo
    // maana SMS inakwenda kwa msimamizi pia — mhasibu
    // anayejiandikia malipo asiyoyapokea anaonekana.
    // ============================================================
    if (action === 'deni_mkono' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { debt_id, amount, maelezo } = body;
      if (!debt_id || !amount)
        return res.status(400).json({ success: false, error: 'debt_id na kiasi zinahitajika.' });

      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia upya kisha jaribu tena.' });
      if (!['accountant', 'admin'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Mhasibu au msimamizi pekee.' });

      const { data: deni, error: dErr } = await supabase.from('staff_debts_view')
        .select('*').eq('id', debt_id).maybeSingle();
      if (dErr) return res.status(500).json({ success: false,
        error: 'Server imeshindwa kusoma deni: ' + kosaLaDb(dErr) });
      if (!deni) return res.status(404).json({ success: false,
        error: NI_SERVICE ? 'Deni halijapatikana.' : 'Server haioni deni hili. ' + ONYO_UFUNGUO });
      if (deni.status === 'cancelled')
        return res.status(400).json({ success: false, error: 'Deni hili limefutwa.' });

      const salio = Number(deni.salio || 0);
      if (salio <= 0) return res.status(400).json({ success: false, error: 'Deni hili limeshalipwa.' });
      const kiasi = Math.min(Math.round(Number(amount) || 0), Math.round(salio));
      if (kiasi < 1) return res.status(400).json({ success: false, error: 'Kiasi si sahihi.' });

      const { data: lipo, error } = await supabase.from('staff_debt_payments').insert({
        debt_id, user_id: deni.user_id, amount: kiasi, njia: 'mkono',
        provider_ref: 'MKONO-' + Date.now().toString(36).toUpperCase(),
        status: 'paid', paid_at: new Date().toISOString(),
        recorded_by: mimi.id, recorded_by_name: mimi.name || mimi.email,
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      await deniLimelipwa(supabase, lipo);
      return res.status(200).json({ success: true, payment_id: lipo.id, amount: kiasi,
        message: 'Malipo yameandikwa na SMS zimetumwa.' });
    }

    if (action === 'wakala_pay' && req.method === 'POST') {
      const body = parseJSON(await readRawBody(req));
      const { business_id, business_name, user_email, phone, days } = body;
      if (!business_id || !phone) {
        return res.status(400).json({ success: false, error: 'business_id na namba ya simu zinahitajika.' });
      }
      if (!SNIPPE_KEY) return res.status(500).json({ success: false, error: 'Snippe API key haijawekwa kwenye server.' });

      // ⚠️ Bei HAITOKI kwa kivinjari. Mtu angeweza kutuma amount=100
      // na kupata mwezi mzima. Inatoka kwenye aina ya akaunti yake.
      const { data: bz } = await supabase.from('businesses')
        .select('akaunti_aina').eq('id', business_id).maybeSingle();
      const amt = beiYaUwakala(bz?.akaunti_aina);
      // Siku nazo hazitoki kwa kivinjari. Bei ya uwakala ni ya mwezi
      // mmoja, kwa hiyo siku ni 30 — hakuna la kujadili.
      const dys = 30;
      const reference = 'WK-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();

      const gw = await snippeInitiate({ amount: amt, phone, reference, email: user_email, name: business_name });
      if (!gw.ok) return res.status(400).json({ success: false, error: gw.error });

      const { data: pay, error } = await supabase.from('wakala_payments').insert({
        business_id, amount: amt, days: dys, phone,
        provider: 'snippe', provider_ref: gw.snippeRef || reference,
        external_id: gw.snippeRef || null, status: 'pending',
      }).select().single();
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      return res.status(200).json({
        success: true, reference: gw.snippeRef || reference, payment_id: pay.id,
        amount: amt,
        message: `📲 Angalia simu yako — weka PIN kuthibitisha TZS ${amt.toLocaleString('en-US')}.`,
      });
    }

    // Hali ya malipo ya uwakala (kama webhook imechelewa)
    if (action === 'wakala_pay_status') {
      const ref = req.query?.ref;
      if (!ref) return res.status(400).json({ success: false, error: 'ref inahitajika.' });
      const { data: pay } = await supabase.from('wakala_payments')
        .select('*').eq('provider_ref', ref).maybeSingle();
      if (!pay) return res.status(404).json({ success: false, error: 'Malipo hayajapatikana.' });
      if (pay.status === 'paid') {
        const rw = await somaRisiti(supabase, 'wakala_payments', pay.id);
        return res.status(200).json({
          success: true, status: 'paid', amount: pay.amount, days: pay.days,
          risiti_no: rw?.risiti_no || null, inaisha: rw?.inaisha || null,
        });
      }

      // Uliza Snippe moja kwa moja
      const st = await snippeStatus(ref);   // inarudisha null ikishindikana
      if (st && st.paid) {
        const { data: act } = await supabase.rpc('dl_wakala_activate', { p_ref: ref });
        await risitiYaUwakala(supabase, ref, act);
        return res.status(200).json({ success: true, status: 'paid', ...(act || {}) });
      }
      return res.status(200).json({ success: true, status: pay.status });
    }

    // ================================================================
    // MISHAHARA — idhini mapema, malipo kwa simu, tarehe moja kwa wote
    //
    // Falsafa: idhini inatolewa KABLA ya tarehe. Tarehe ikifika,
    // seva inatuma tu kilichoidhinishwa — hakuna anayehitajika
    // kuwepo usiku wa malipo.
    // ================================================================

    // ----- IDHINISHA MZUNGUKO (Admin au Masoko) -----
    if (action === 'mshahara_idhinisha' && req.method === 'POST') {
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      // Cheo kinatoka kwenye TOKENI, si kwenye ombi. Mtumiaji
      // anaweza kubadilisha anachotuma; hawezi kubadilisha tokeni.
      if (!['admin', 'marketing', 'accountant'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Ni Mhasibu, Msimamizi au Afisa Masoko pekee wanaoidhinisha.' });

      const { run_id } = parseJSON(await readRawBody(req));
      if (!run_id) return res.status(400).json({ success: false, error: 'run_id inahitajika.' });

      const { data: run, error: ge } = await supabase
        .from('payroll_runs').select('*').eq('id', run_id).maybeSingle();
      if (ge) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ge) });
      if (!run) return res.status(404).json({ success: false, error: 'Mzunguko haujapatikana.' });
      if (!['rasimu', 'inasubiri_idhini', 'imeidhinishwa'].includes(run.hali))
        return res.status(400).json({ success: false, error: `Mzunguko huu hauwezi kuidhinishwa (hali: ${run.hali}).` });

      // Idhini moja au mbili? Inatoka kwenye mipangilio, si kwenye
      // msimbo, ili ibadilishwe bila kusubiri deploy.
      //   'mmoja'  — mhasibu anaweza kuidhinisha na kutuma peke yake
      //   'wawili' — Msimamizi NA Afisa Masoko wote wanahitajika
      let mtindo = 'mmoja';
      try {
        const { data: st } = await supabase.from('system_settings')
          .select('value').eq('key', 'idhini_ya_mshahara').maybeSingle();
        if (st?.value) mtindo = String(st.value).trim().toLowerCase();
      } catch (_) { /* mipangilio haijasomeka — tunabaki na 'mmoja' */ }

      const sasa = new Date().toISOString();
      const jinaLangu = mimi.name || mimi.email || 'Mtumiaji';
      const lebo = { admin: 'Msimamizi', accountant: 'Mhasibu', marketing: 'Afisa Masoko' }[mimi.role];
      const upd = {};
      if (mimi.role === 'marketing') {
        upd.masoko_ameidhinisha = true; upd.masoko_jina = `${lebo}: ${jinaLangu}`; upd.masoko_saa = sasa;
      } else {
        // Mhasibu na Msimamizi wanashiriki nafasi moja. Jina
        // linaandikwa na cheo chake ili kumbukumbu iseme ukweli
        // kuhusu NANI aliidhinisha.
        upd.admin_ameidhinisha = true; upd.admin_jina = `${lebo}: ${jinaLangu}`; upd.admin_saa = sasa;
      }

      const upandeMmoja  = mimi.role === 'marketing' ? true : !!run.admin_ameidhinisha;
      const upandePili   = mimi.role === 'marketing' ? !!run.admin_ameidhinisha : !!run.masoko_ameidhinisha;
      const zoteMbili    = mimi.role === 'marketing' ? (upandeMmoja && upandePili) : true;
      const imetosha     = mtindo === 'wawili' ? (upandeMmoja && upandePili) : true;
      upd.hali = imetosha ? 'imeidhinishwa' : 'inasubiri_idhini';

      const { error: ue } = await supabase.from('payroll_runs').update(upd).eq('id', run_id);
      if (ue) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ue) });

      return res.status(200).json({
        success: true, imeidhinishwa: imetosha, mtindo,
        message: imetosha
          ? `✅ Imeidhinishwa. Mishahara itatumwa tarehe ${run.tarehe_ya_kulipa}.`
          : '✅ Umeidhinisha. Sasa inasubiri idhini ya pili.',
      });
    }

    // ----- TUMA SASA (Msimamizi pekee, kwa mkono) -----
    if (action === 'mshahara_tuma' && req.method === 'POST') {
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      if (!['admin', 'accountant'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Ni Mhasibu au Msimamizi pekee wanaoweza kutuma.' });

      const { run_id } = parseJSON(await readRawBody(req));
      if (!run_id) return res.status(400).json({ success: false, error: 'run_id inahitajika.' });
      const { data: run } = await supabase.from('payroll_runs').select('*').eq('id', run_id).maybeSingle();
      if (!run) return res.status(404).json({ success: false, error: 'Mzunguko haujapatikana.' });
      if (run.hali !== 'imeidhinishwa')
        return res.status(400).json({ success: false, error: `Mzunguko haujaidhinishwa kikamilifu (hali: ${run.hali}).` });

      const jibu = await tumaMzunguko(supabase, run);
      return res.status(jibu.ok ? 200 : 400).json({ success: jibu.ok, ...jibu });
    }

    // ----- CRON YA KILA SIKU -----
    // Inaendeshwa na Vercel. Vercel inatuma CRON_SECRET kama
    // Bearer token. Bila siri hiyo, ombi linakataliwa — hii ni
    // njia inayotoa PESA, kwa hiyo inashindwa kwa kufunga,
    // si kwa kufungua.
    if (action === 'mshahara_cron') {
      const siri = process.env.CRON_SECRET;
      if (!siri) {
        return res.status(503).json({
          success: false,
          error: 'CRON_SECRET haijawekwa kwenye Vercel. Mishahara haitatumwa mpaka iwekwe.',
        });
      }
      if ((req.headers?.authorization || '') !== `Bearer ${siri}`)
        return res.status(401).json({ success: false, error: 'Hairuhusiwi.' });

      const leo = leoEAT();
      const { data: runs, error } = await supabase
        .from('payroll_runs').select('*')
        .eq('hali', 'imeidhinishwa')
        .lte('tarehe_ya_kulipa', leo);
      if (error) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(error) });

      const matokeo = [];
      for (const run of (runs || [])) matokeo.push({ mwezi: run.mwezi, ...(await tumaMzunguko(supabase, run)) });
      return res.status(200).json({ success: true, leo, mizunguko: matokeo.length, matokeo });
    }

    // ----- SMS ZA MSIMU WA SIKUKUU KWA WATEJA -----
    // Ujumbe nne kwa msimu mzima: tar 10, 15, 24 na 31 Desemba.
    if (action === 'sikukuu_cron') {
      const siri = process.env.CRON_SECRET;
      if (!siri) return res.status(503).json({ success: false, error: 'CRON_SECRET haijawekwa kwenye Vercel.' });
      if ((req.headers?.authorization || '') !== `Bearer ${siri}`)
        return res.status(401).json({ success: false, error: 'Hairuhusiwi.' });

      const leo = leoEAT();
      const kampeni = kampeniYaLeo(leo);
      if (!kampeni) return res.status(200).json({ success: true, leo, kampeni: null, sababu: 'Si siku ya kampeni.' });

      // Swichi kuu — msimamizi anaweza kuzima zote bila deploy.
      const { data: sw } = await supabase.from('system_settings')
        .select('value').eq('key', 'sms_sikukuu').maybeSingle();
      if (String(sw?.value || 'washa').toLowerCase() === 'zima')
        return res.status(200).json({ success: true, leo, kampeni, sababu: 'Zimezimwa na msimamizi.' });

      const mwaka = parseInt(leo.slice(0, 4), 10);
      const { data: biz, error: be } = await supabase.from('businesses')
        .select('id,name,phone,token_active,token_expiry,trial_end,is_suspended,sms_matangazo');
      if (be) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(be) });

      const orodha = wanaostahili(kampeni, biz || [], leo);

      // Takwimu za mauzo zinahesabiwa na database, si kwa kusoma
      // safu zote. Mauzo ya mwaka mzima ya wateja wote ni
      // mamilioni ya safu.
      let mauzo = {};
      if (kampeni === 'mwaka') {
        const { data: mz } = await supabase.rpc('dl_mauzo_ya_mwaka', { p_mwaka: mwaka });
        (mz || []).forEach(r => { mauzo[r.business_id] = r; });
      }

      let zimetumwa = 0, zimerukwa = 0, zimeshindwa = 0;
      for (const b of orodha) {
        // DAI kwanza, tuma baadaye. Index ya kipekee kwenye
        // database inazuia SMS mbili hata cron ikiendeshwa mara
        // mbili siku moja.
        const { error: le } = await supabase.from('sms_kampeni_log')
          .insert({ business_id: b.id, kampeni, mwaka, simu: b.phone });
        if (le) { zimerukwa++; continue; }

        const m = mauzo[b.id] || {};
        const ujumbe = ujumbeWa(kampeni, b, {
          mwaka, jumla: m.jumla || 0, risiti: m.risiti || 0,
        });
        if (!ujumbe) { zimerukwa++; continue; }

        const r = await tumaSmsMoja(b.phone, ujumbe);
        if (r.ok) zimetumwa++;
        else {
          zimeshindwa++;
          await supabase.from('sms_kampeni_log')
            .update({ imetumwa: false, kosa: String(r.error || '').slice(0, 200) })
            .eq('business_id', b.id).eq('kampeni', kampeni).eq('mwaka', mwaka)
            .then(() => {}, () => {});
        }
      }

      await arifaViongozi(supabase,
        `Kampeni ya sikukuu (${kampeni}): zimetumwa ${zimetumwa} kati ya ${orodha.length}. DUKALANGU`);

      return res.status(200).json({
        success: true, leo, kampeni,
        wanaostahili: orodha.length, zimetumwa, zimerukwa, zimeshindwa,
      });
    }

    // ===== SMS ZINAZOJITUMA ZA ADMIN =====
    // Admin anaunda SMS zake kwenye Kituo cha SMS: ujumbe, walengwa,
    // ratiba. Cron hii inapitia jedwali `sms_otomatiki` kila siku na
    // kutuma zinazostahili LEO kwa saa za Tanzania.
    //
    // Mambo matatu ya ulinzi hapa:
    //  1. CRON_SECRET — bila yake hakuna kinachotumwa (fail-closed).
    //  2. Dai safu KABLA ya kutuma (mwisho_kutumwa). Cron ikikimbia
    //     mara mbili, ya pili inakuta tayari imedaiwa na inaruka.
    //     Kutuma kisha kuandika kungeleta SMS mara mbili kwa wateja.
    //  3. Namba zinazojirudia zinahesabiwa mara moja.
    if (action === 'sms_otomatiki_cron') {
      const siri = process.env.CRON_SECRET;
      if (!siri) return res.status(503).json({ success: false, error: 'CRON_SECRET haijawekwa kwenye Vercel.' });
      if ((req.headers?.authorization || '') !== `Bearer ${siri}`)
        return res.status(401).json({ success: false, error: 'Hairuhusiwi.' });

      const k = kalendaYaEat(new Date());
      // Mwanzo wa siku KWA SAA ZA TANZANIA, ukirudishwa UTC — ndio
      // mpaka wa "imeshatumwa leo".
      const mwanzoWaSiku = new Date(Date.parse(k.iso + 'T00:00:00Z') - 3 * 3600e3).toISOString();
      const { data: zote, error: ze } = await supabase
        .from('sms_otomatiki').select('*').eq('hai', true);
      if (ze) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ze) });

      const { data: biz, error: be } = await supabase.from('businesses')
        .select('id,name,owner_name,phone,token_active,token_expiry,trial_end,created_at,wakala_enabled,is_suspended');
      if (be) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(be) });

      const matokeo = [];
      for (const sms of (zote || [])) {
        if (!inatakiwaLeo(sms, new Date())) continue;

        // Dai safu kwanza. `.is('mwisho_kutumwa', null).or(...)` haiwezi
        // kutumika kwa usalama hapa, kwa hiyo tunatumia sharti la tarehe:
        // safu inadaiwa tu kama haijatumwa leo.
        const { data: dai, error: de } = await supabase
          .from('sms_otomatiki')
          .update({ mwisho_kutumwa: new Date().toISOString() })
          .eq('id', sms.id)
          .or(`mwisho_kutumwa.is.null,mwisho_kutumwa.lt.${mwanzoWaSiku}`)
          .select('id');
        if (de || !dai || !dai.length) continue;   // mwingine ameshaidai

        const walengwa = chaguaWalengwa(sms.walengwa, (biz || []).filter(b => !b.is_suspended), Date.now());
        let zimetumwa = 0, zimeshindwa = 0;
        for (const b of walengwa) {
          const ujumbe = jazaNafasi(sms.ujumbe, b, Date.now());
          const ok = await tumaSmsMoja(b.simu, ujumbe);
          if (ok) zimetumwa++; else zimeshindwa++;
        }

        await supabase.from('sms_otomatiki').update({
          mara_ngapi: (+sms.mara_ngapi || 0) + 1,
          jumla_zilizotumwa: (+sms.jumla_zilizotumwa || 0) + zimetumwa,
          kosa_la_mwisho: zimeshindwa ? `${zimeshindwa} hazikufika` : null,
          // Ya mara moja inajizima yenyewe baada ya kutumwa, ili
          // isibaki kwenye orodha ikionekana kama inasubiri.
          ...(sms.mzunguko === 'mara_moja' ? { hai: false } : {}),
        }).eq('id', sms.id);

        matokeo.push({ id: sms.id, jina: sms.jina, walengwa: walengwa.length, zimetumwa, zimeshindwa });
      }

      if (matokeo.length) {
        const jumla = matokeo.reduce((a, m) => a + m.zimetumwa, 0);
        await arifaViongozi(supabase,
          `SMS zinazojituma: kampeni ${matokeo.length}, jumbe ${jumla} zimetumwa. DUKALANGU`);
      }

      return res.status(200).json({ success: true, leo: k.iso, kampeni: matokeo.length, matokeo });
    }

    // ----- SMS YA ASUBUHI KWA MHASIBU -----
    // Inatumwa TU kukiwa na kitu cha kufanya. Barua pepe ya
    // asubuhi inabeba maelezo marefu; hii ni ya kinachogharimu
    // pesa kisipofanyika leo.
    if (action === 'mhasibu_asubuhi') {
      const siri = process.env.CRON_SECRET;
      if (!siri) return res.status(503).json({ success: false, error: 'CRON_SECRET haijawekwa kwenye Vercel.' });
      if ((req.headers?.authorization || '') !== `Bearer ${siri}`)
        return res.status(401).json({ success: false, error: 'Hairuhusiwi.' });

      const leo = leoEAT();
      const mweziHuu = leo.slice(0, 7);
      const wikiNyuma = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

      const [mz, msh, mat, maombi, tx] = await Promise.all([
        supabase.from('payroll_runs').select('*').eq('mwezi', mweziHuu).maybeSingle(),
        supabase.from('payroll').select('net_pay,pay_status,run_id'),
        supabase.from('system_expenses').select('amount,hali,idhini_inahitajika,admin_ameidhinisha,masoko_ameidhinisha'),
        supabase.from('payment_requests').select('amount,status').eq('status', 'pending'),
        supabase.from('payment_transactions').select('amount,paid_at,created_at').eq('status', 'paid').gte('created_at', wikiNyuma),
      ]);

      const mzunguko = mz.data || null;
      const safuZote = msh.data || [];
      const matumizi = mat.data || [];

      // Ahadi: mishahara iliyoidhinishwa bado haijalipwa, pamoja
      // na matumizi yaliyopata idhini zote.
      const mishaharaAhadi = (mzunguko && mzunguko.hali === 'imeidhinishwa')
        ? safuZote.filter(s => s.run_id === mzunguko.id && s.pay_status !== 'imetumwa')
            .reduce((t, s) => t + (+s.net_pay || 0), 0)
        : 0;
      const matumiziAhadi = matumizi
        .filter(m => m.hali === 'inasubiri_malipo'
                  && (!m.idhini_inahitajika || (m.admin_ameidhinisha && m.masoko_ameidhinisha)))
        .reduce((t, m) => t + (+m.amount || 0), 0);

      const bal = await snippeBalance();

      const mshFail = safuZote.filter(s => s.pay_status === 'imeshindwa');
      const matFail = matumizi.filter(m => m.hali === 'imeshindwa');

      const wikiMapato = (tx.data || []).reduce((t, x) => t + (+x.amount || 0), 0);
      const wikiMatumizi = matumizi.filter(m => m.hali === 'imelipwa')
        .reduce((t, m) => t + (+m.amount || 0), 0);

      const orodha = ujumbeWaAsubuhi({
        leo,
        mzunguko,
        salio: bal.ok ? (bal.balance || 0) : null,
        ahadi: mishaharaAhadi + matumiziAhadi,
        yaliyoshindwa: {
          mishahara: mshFail.length, matumizi: matFail.length,
          jumla: mshFail.reduce((t, s) => t + (+s.net_pay || 0), 0)
               + matFail.reduce((t, m) => t + (+m.amount || 0), 0),
        },
        maombi: {
          idadi: (maombi.data || []).length,
          jumla: (maombi.data || []).reduce((t, p) => t + (+p.amount || 0), 0),
        },
        wiki: { mapato: wikiMapato, matumizi: wikiMatumizi },
      });

      if (!orodha.length)
        return res.status(200).json({ success: true, leo, zimetumwa: 0, sababu: 'Hakuna la kufanya.' });

      const { data: watu } = await supabase.from('users').select('phone,role,is_active');
      const simu = (cheo) => [...new Set((watu || [])
        .filter(u => u.is_active !== false && u.phone
                  && String(u.role || '').trim().toLowerCase() === cheo)
        .map(u => String(u.phone).trim()))];

      const wahasibu = simu('accountant');
      const wasimamizi = simu('admin');

      let zimetumwa = 0;
      for (const m of orodha) {
        const namba = m.kwaMsimamizi
          ? [...new Set([...wahasibu, ...wasimamizi])]
          : wahasibu;
        for (const p of namba) {
          const r = await tumaSmsMoja(p, m.ujumbe);
          if (r.ok) zimetumwa++;
        }
      }

      return res.status(200).json({
        success: true, leo, ujumbe: orodha.length, zimetumwa,
        aina: orodha.map(m => m.aina),
      });
    }

    // ----- IDHINISHA MATUMIZI MAKUBWA -----
    if (action === 'matumizi_idhinisha' && req.method === 'POST') {
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      if (!['admin', 'marketing'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Ni Msimamizi au Afisa Masoko pekee wanaoidhinisha.' });

      const { expense_id } = parseJSON(await readRawBody(req));
      if (!expense_id) return res.status(400).json({ success: false, error: 'expense_id inahitajika.' });

      const { data: m, error: ge } = await supabase
        .from('system_expenses').select('*').eq('id', expense_id).maybeSingle();
      if (ge) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ge) });
      if (!m) return res.status(404).json({ success: false, error: 'Matumizi hayajapatikana.' });
      if (['inatumwa', 'imelipwa'].includes(m.hali))
        return res.status(400).json({ success: false, error: 'Yameshalipwa.' });

      const sasa = new Date().toISOString();
      const jina = mimi.name || mimi.email || mimi.role;
      const upd = mimi.role === 'admin'
        ? { admin_ameidhinisha: true, admin_jina: jina, admin_saa: sasa }
        : { masoko_ameidhinisha: true, masoko_jina: jina, masoko_saa: sasa };

      const adminOk  = mimi.role === 'admin'     ? true : !!m.admin_ameidhinisha;
      const masokoOk = mimi.role === 'marketing' ? true : !!m.masoko_ameidhinisha;
      const zote = adminOk && masokoOk;

      const { error: ue } = await supabase.from('system_expenses').update(upd).eq('id', expense_id);
      if (ue) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ue) });

      return res.status(200).json({
        success: true, imekamilika: zote,
        message: zote
          ? 'Idhini zote mbili zimekamilika. Yanaweza kulipwa sasa.'
          : `Umeidhinisha. Inasubiri idhini ya ${mimi.role === 'admin' ? 'Afisa Masoko' : 'Msimamizi'}.`,
      });
    }

    // ----- LIPA MATUMIZI -----
    // Matumizi na malipo vilikuwa mifumo miwili isiyogusana:
    // ungeweza kuandika usiyolipa, au kulipa usiyoandika. Hapa
    // kumbukumbu na pesa vinafungamanishwa kwa payout_id mmoja.
    if (action === 'matumizi_lipa' && req.method === 'POST') {
      const mimi = await mwombaji(supabase, req);
      if (!mimi) return res.status(401).json({ success: false, error: 'Ingia mfumoni kwanza.' });
      if (!['admin', 'accountant'].includes(mimi.role))
        return res.status(403).json({ success: false, error: 'Ni Mhasibu au Msimamizi pekee wanaolipa matumizi.' });

      const { expense_id } = parseJSON(await readRawBody(req));
      if (!expense_id) return res.status(400).json({ success: false, error: 'expense_id inahitajika.' });

      const { data: m, error: ge } = await supabase
        .from('system_expenses').select('*').eq('id', expense_id).maybeSingle();
      if (ge) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(ge) });
      if (!m) return res.status(404).json({ success: false, error: 'Matumizi hayajapatikana.' });
      if (m.payout_id) return res.status(400).json({ success: false, error: 'Yameshalipwa.' });

      // Matumizi makubwa hayalipwi kabla ya idhini zote mbili.
      // Ukaguzi huu uko SEVA, si kwenye kivinjari — kivinjari
      // kinaweza kuficha kitufe, lakini ombi bado lingeweza
      // kutumwa kwa mkono.
      //
      // Kikomo kinahesabiwa upya hapa kwa kiasi KILICHOPO SASA,
      // si kile cha wakati wa kuandika. Matumizi yangeweza
      // kuandikwa madogo kisha yakaongezwa baada ya kuhifadhiwa.
      let kikomo = 500000;
      try {
        const { data: st } = await supabase.from('system_settings')
          .select('value').eq('key', 'kikomo_cha_idhini').maybeSingle();
        if (st?.value) kikomo = parseFloat(st.value) || kikomo;
      } catch (_) { /* tunabaki na chaguo-msingi */ }
      const inahitaji = m.idhini_inahitajika || (+m.amount || 0) >= kikomo;

      if (inahitaji && !(m.admin_ameidhinisha && m.masoko_ameidhinisha)) {
        const bado = [];
        if (!m.admin_ameidhinisha) bado.push('Msimamizi');
        if (!m.masoko_ameidhinisha) bado.push('Afisa Masoko');
        return res.status(403).json({
          success: false,
          error: `Inasubiri idhini ya ${bado.join(' na ')}.`,
        });
      }

      const njia = String(m.njia || 'taslimu').toLowerCase();
      if (!['mobile', 'bank'].includes(njia))
        return res.status(400).json({ success: false, error: 'Haya ni ya taslimu — hayatumwi na mfumo.' });
      const lengo = String(m.namba || '').trim();
      if (!lengo) return res.status(400).json({ success: false, error: 'Hakuna namba ya mpokeaji.' });
      if (njia === 'bank' && !String(m.bank_code || '').trim())
        return res.status(400).json({ success: false, error: 'Hakuna msimbo wa benki.' });

      const reference = 'MAT-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();
      const ada = await snippeFee(m.amount);

      const { data: po, error: pe } = await supabase.from('payouts').insert({
        amount: m.amount, fee: ada.fee || 0, method: njia,
        bank_code: njia === 'bank' ? String(m.bank_code).trim().toUpperCase() : null,
        recipient_name: m.mpokeaji || null, recipient_number: lengo,
        reason: `Matumizi: ${m.category || ''}`.trim(),
        provider: 'snippe', provider_ref: reference,
        status: 'approved', admin_approved: true, marketing_approved: true,
        admin_approved_by: mimi.name || 'Msimamizi',
        marketing_approved_by: mimi.name || 'Mhasibu',
        requested_by: mimi.name || mimi.email, requested_by_id: mimi.id,
      }).select().single();
      if (pe || !po) return res.status(400).json({ success: false, error: 'DB: ' + kosaLaDb(pe) });

      // Dai safu kabla ya kutuma. Index ya kipekee kwenye
      // payout_id inazuia malipo mawili kwa matumizi moja.
      const { data: imedaiwa } = await supabase.from('system_expenses')
        .update({ payout_id: po.id, hali: 'inatumwa' })
        .eq('id', m.id).is('payout_id', null).select('id');
      if (!imedaiwa || !imedaiwa.length) {
        await supabase.from('payouts').update({ status: 'cancelled' }).eq('id', po.id).then(() => {}, () => {});
        return res.status(409).json({ success: false, error: 'Mtu mwingine ameshaanza kulipa haya.' });
      }

      const gw = await executePayout(supabase, po);
      await supabase.from('system_expenses').update({
        hali: gw.ok ? 'imelipwa' : 'imeshindwa',
        pay_error: gw.ok ? null : (gw.error || 'hitilafu'),
        paid_at: gw.ok ? new Date().toISOString() : null,
        // Yakishindwa, alama inafutwa ili yajaribiwe tena —
        // pesa haikutoka, mtoa huduma aliikataa.
        ...(gw.ok ? {} : { payout_id: null }),
      }).eq('id', m.id);

      if (gw.ok) {
        const kiasi = Math.round(+m.amount || 0).toLocaleString('en-US');
        await arifaViongozi(supabase,
          `Matumizi: ${m.category || 'bila aina'} TZS ${kiasi} yametumwa kwa ${m.mpokeaji || lengo}. DUKALANGU`);
      }

      return res.status(gw.ok ? 200 : 400).json({
        success: !!gw.ok,
        message: gw.ok ? 'Matumizi yamelipwa.' : null,
        error: gw.ok ? null : (gw.error || 'Malipo yameshindwa.'),
      });
    }

    if (action === 'name_lookup') {
      const phone = req.query?.phone;
      if (!phone) return res.status(400).json({ success: false, error: 'phone inahitajika.' });
      const r = await lookupName(phone);
      if (!r.ok) return res.status(200).json({ success: false, error: r.error, code: r.code });
      return res.status(200).json({ success: true, name: r.name, network: r.network, phone: r.phone });
    }

    return res.status(400).json({ success: false, error: 'Action si sahihi. Tumia initiate | webhook | status | payout_* | sms_balance | sms_buy | sms_status | wakala_pay | name_lookup.' });
  } catch (err) {
    console.error('[payments]', err?.message);
    return res.status(500).json({ success: false, error: 'Tatizo la mfumo: ' + (err?.message || '') });
  }
}
