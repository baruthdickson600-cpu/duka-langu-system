#!/usr/bin/env node
// ============================================================
// DukaLangu — ENDESHA SQL BILA DASHBOARD
//
// SQL Editor ya Supabase ikigoma kufunguka, tumia hii. Inaunganisha
// moja kwa moja na Postgres na kuendesha faili za migration.
//
// MATUMIZI
//   node scripts/endesha-sql.mjs madeni-migration.sql
//   node scripts/endesha-sql.mjs madeni-migration.sql wasifu-wangu.sql
//   node scripts/endesha-sql.mjs --zote          (migration zote muhimu)
//   node scripts/endesha-sql.mjs --angalia       (unganisho pekee)
//
// NENOSIRI
//   Linatoka kwenye DATABASE_URL ndani ya .env.local — SI kwenye
//   amri, kwa sababu amri zinahifadhiwa kwenye historia ya terminal.
//
//   .env.local:
//     DATABASE_URL=postgresql://postgres.xxxx:NENO@aws-0-...:5432/postgres
//
//   Unaipata: Supabase → Settings → Database → Connection string → URI
//
// USALAMA
//   · .env.local haipandi GitHub (iko kwenye .gitignore)
//   · Script hii HAICHAPISHI nenosiri popote, hata kwenye makosa
//   · Kila faili inaendeshwa ndani ya TRANSACTION: kosa likitokea
//     katikati, hakuna kinachobaki nusunusu
// ============================================================

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const MIZIZI = process.cwd();

// Migration zote kwa mpangilio sahihi — zinazotegemeana zinafuatana
const ZOTE = [
  'wafanyakazi-migration.sql',
  'wasifu-wangu.sql',
  'tiketi-migration.sql',
  'tiketi-realtime.sql',
  'madeni-migration.sql',
];

const rangi = (c, s) => process.stdout.isTTY ? `\x1b[${c}m${s}\x1b[0m` : s;
const kijani = s => rangi(32, s), nyekundu = s => rangi(31, s),
      manjano = s => rangi(33, s), hafifu = s => rangi(90, s);

// Ondoa nenosiri kwenye ujumbe wowote unaochapishwa
const safisha = (s) => String(s || '')
  .replace(/(postgres(?:ql)?:\/\/[^:]+:)[^@]+(@)/gi, '$1••••••$2')
  .replace(/password=\S+/gi, 'password=••••••');

function somaEnv() {
  for (const f of ['.env.local', '.env']) {
    const p = path.join(MIZIZI, f);
    if (!existsSync(p)) continue;
    try {
      const txt = require('node:fs').readFileSync(p, 'utf8');
      for (const line of txt.split('\n')) {
        const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
        if (m && !process.env[m[1]]) {
          process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
        }
      }
    } catch { /* faili haisomeki */ }
  }
}

function pataPg() {
  try { return require('pg'); }
  catch {
    console.error(nyekundu('\n  Kifurushi `pg` hakipo.\n'));
    console.error('  Kisakinishe mara moja:\n');
    console.error(kijani('    npm install pg --save-dev\n'));
    process.exit(1);
  }
}

async function main() {
  somaEnv();
  const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

  if (!url) {
    console.error(nyekundu('\n  DATABASE_URL haijawekwa.\n'));
    console.error('  1. Supabase → Settings → Database → Connection string → URI');
    console.error('  2. Iweke kwenye ' + kijani('.env.local') + ' hivi:\n');
    console.error(hafifu('     DATABASE_URL=postgresql://postgres.xxxx:NENO@aws-0-...:5432/postgres\n'));
    console.error('  Usiweke nenosiri kwenye amri — historia ya terminal inahifadhi amri.\n');
    process.exit(1);
  }

  const hoja = process.argv.slice(2);
  const niZote = hoja.includes('--zote');
  const niAngalia = hoja.includes('--angalia');
  const faili = niZote ? ZOTE : hoja.filter(a => !a.startsWith('--'));

  if (!niAngalia && !faili.length) {
    console.error(nyekundu('\n  Hujataja faili ya SQL.\n'));
    console.error('  Mfano:  node scripts/endesha-sql.mjs madeni-migration.sql');
    console.error('  Au:     node scripts/endesha-sql.mjs --zote\n');
    process.exit(1);
  }

  const { Client } = pataPg();

  // Supabase inahitaji TLS (na cheti chake ni cha ndani, kwa hiyo
  // rejectUnauthorized:false). Postgres ya kwenye kompyuta yako
  // mara nyingi haina TLS kabisa — ikiwashwa, unganisho linagoma
  // na ujumbe "server does not support SSL connections".
  let mwenyeji = '';
  try { mwenyeji = new URL(url).hostname; } catch { /* URI isiyoeleweka */ }
  const niHapaHapa = /^(localhost|127\.0\.0\.1|::1)$/i.test(mwenyeji);
  const ssl = process.env.PGSSL === 'off' || niHapaHapa
    ? false : { rejectUnauthorized: false };

  const client = new Client({ connectionString: url, ssl, statement_timeout: 120000 });

  console.log('\n  Inaunganisha na database…');
  try {
    await client.connect();
  } catch (e) {
    console.error(nyekundu('\n  Imeshindwa kuunganisha: ') + safisha(e.message) + '\n');
    const m = String(e.message || '');
    if (/password authentication|SASL/i.test(m))
      console.error('  Nenosiri si sahihi. Lichukue upya: Settings → Database → Reset password.\n');
    else if (/ENOTFOUND|EAI_AGAIN/i.test(m))
      console.error('  Anwani ya server haipatikani. Hakiki umenakili URI nzima.\n');
    else if (/timeout|ETIMEDOUT/i.test(m))
      console.error('  Mtandao umekataa. Jaribu "Session pooler" badala ya "Direct connection".\n');
    process.exit(1);
  }

  const { rows: [info] } = await client.query(
    'SELECT current_database() AS db, version() AS v, now() AS sasa');
  console.log(kijani('  Imeunganishwa') + hafifu(` · ${info.db} · ${String(info.v).split(',')[0]}`));

  if (niAngalia) {
    const { rows } = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema='public' ORDER BY table_name`);
    console.log(hafifu(`\n  Majedwali (${rows.length}): `) + rows.map(r => r.table_name).join(', ') + '\n');
    await client.end();
    return;
  }

  let makosa = 0;
  for (const f of faili) {
    const p = path.join(MIZIZI, f);
    if (!existsSync(p)) {
      console.log(manjano(`\n  ⚠ ${f} — haipo, imerukwa`));
      continue;
    }
    const sql = await readFile(p, 'utf8');
    process.stdout.write(`\n  ${f} … `);
    try {
      // Transaction: kosa likitokea katikati, hakuna kinachobaki nusunusu.
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('COMMIT');
      console.log(kijani('sawa'));
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      makosa++;
      console.log(nyekundu('imeshindwa'));
      console.log(nyekundu('    ' + safisha(e.message)));
      if (e.position) {
        // Onyesha mstari wenye tatizo — si namba ya herufi tu
        const hadi = sql.slice(0, Number(e.position));
        const mstari = hadi.split('\n').length;
        const maandishi = sql.split('\n')[mstari - 1] || '';
        console.log(hafifu(`    mstari ${mstari}: ${maandishi.trim().slice(0, 90)}`));
      }
      if (e.hint) console.log(hafifu('    dokezo: ' + e.hint));

      // Migration zinategemeana: wasifu-wangu.sql inahitaji
      // wafanyakazi-migration.sql iwe imepita. Kuendelea baada ya
      // kosa kungeleta makosa ya kufuatana yasiyo ya kweli, na
      // kuficha tatizo halisi la kwanza.
      if (!hoja.includes('--endelea') && faili.length > 1) {
        console.log(manjano('\n    Nimesimama hapa. Rekebisha hili kwanza —'
          + ' zinazofuata zinategemea hili.'));
        console.log(hafifu('    (tumia --endelea kama unataka kuendelea hata hivyo)'));
        break;
      }
    }
  }

  // PostgREST isome upya schema, vinginevyo safu mpya hazitaonekana
  try { await client.query(`NOTIFY pgrst, 'reload schema'`); } catch { /* sawa */ }

  await client.end();
  console.log(makosa
    ? nyekundu(`\n  ${makosa} kati ya ${faili.length} zimeshindwa.\n`)
    : kijani(`\n  Zote ${faili.length} zimeendeshwa.\n`));
  process.exit(makosa ? 1 : 0);
}

main().catch(e => {
  console.error(nyekundu('\n  Hitilafu: ') + safisha(e?.message || e) + '\n');
  process.exit(1);
});
