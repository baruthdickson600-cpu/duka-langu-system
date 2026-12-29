-- ============================================================
-- DukaLangu — DHARURA YA PILI: FUNGA MFUMO MZIMA KWA `anon`
--
-- Ukaguzi umeonyesha jedwali 60 — karibu zote — zina SELECT, INSERT,
-- UPDATE na DELETE kwa `anon`. Ikiwemo:
--   sales, products, customers, expenses, purchases, debt_payments,
--   payment_transactions, snippe_payments, otp_codes, tokens,
--   audit_logs, system_settings, wakala_* zote.
--
-- Ufunguo wa `anon` upo ndani ya msimbo wa kivinjari. Kwa hiyo sasa
-- hivi mtu yeyote anaweza kufuta mauzo yote ya wateja wako 272,
-- kusoma madeni na mapato yao, au kubadilisha `otp_codes` na kuingia
-- kama mtu mwingine.
--
-- KINACHOFANYIKA:
--   1. Kizuizi cha usalama — kinasimamisha kila kitu kama `dl_risiti`
--      si SECURITY DEFINER (risiti za hadhara zingekufa).
--   2. Kuondoa ruhusa ZOTE za `anon` kwenye jedwali zote.
--   3. Kurudisha ruhusa TATU tu zinazohitajika kweli.
--   4. Kuzuia jedwali mpya zisipewe `anon` moja kwa moja.
--
-- NILIVYOPATA HIZO TATU:
--   Nimekagua kila ukurasa unaoonekana kabla ya kuingia —
--   LandingPage, AuthPage, OtpReset, RisitiPage, LegalPages,
--   InfoUpdateRequest, GoogleOnboarding — na kila `useEffect` ya
--   AppContext. Mmoja tu ndiye anayegusa jedwali moja kwa moja:
--   InfoUpdateRequest.jsx. Wengine wote ama hawagusi, ama wanagusa
--   baada ya session kuwepo (yaani kama `authenticated`).
--
--   RisitiPage inatumia RPC `dl_risiti`, si jedwali — ndiyo maana
--   kizuizi cha hatua ya 1 kipo.
--
-- `authenticated` HAGUSWI. Mfumo wa ndani hauvunjiki.
--
-- Endesha lote mara moja kwenye Supabase SQL Editor.
-- ============================================================

-- ---------- 1. KIZUIZI CHA USALAMA ----------
DO $$
DECLARE sd boolean;
BEGIN
  SELECT p.prosecdef INTO sd
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname = 'dl_risiti'
  LIMIT 1;

  IF sd IS NULL THEN
    RAISE NOTICE 'dl_risiti haipo. Risiti za hadhara haziitumii. Tunaendelea.';
  ELSIF NOT sd THEN
    RAISE EXCEPTION 'SIMAMA — dl_risiti si SECURITY DEFINER. Ikibaki hivi, kuondoa ruhusa za anon kutaua risiti za hadhara. Niambie, tutairekebisha kwanza.';
  ELSE
    RAISE NOTICE 'dl_risiti ni SECURITY DEFINER. Risiti za hadhara ziko salama.';
  END IF;
END $$;


BEGIN;

-- ---------- 2. ONDOA KILA KITU ----------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- ---------- 3. RUDISHA KIWANGO CHA CHINI KABISA ----------
-- Hizi tatu peke yake ndizo InfoUpdateRequest.jsx inahitaji.
GRANT SELECT ON public.businesses           TO anon;  -- kutafuta mteja
GRANT INSERT ON public.info_update_requests TO anon;  -- kutuma ombi
GRANT INSERT ON public.notifications        TO anon;  -- kumjulisha admin

-- ---------- 4. JEDWALI MPYA ZISIFUNGUKE TENA ----------
-- Supabase huweka "default privileges" zinazompa `anon` ruhusa zote
-- kwenye KILA jedwali jipya. Ndiyo maana zote 60 ziko wazi — si
-- kwamba uliziweka moja moja. Tusipozuia hapa, jedwali utakalotengeneza
-- kesho litakuwa wazi vilevile.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon;

COMMIT;


-- ============================================================
-- UTHIBITISHO
-- ============================================================
WITH
jedwali AS (
  SELECT c.oid, c.relname::text AS jina
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
),
bado AS (
  SELECT
    j.jina AS kipengele,
    concat_ws(', ',
      CASE WHEN has_table_privilege('anon', j.oid, 'SELECT') THEN 'SELECT' END,
      CASE WHEN has_table_privilege('anon', j.oid, 'INSERT') THEN 'INSERT' END,
      CASE WHEN has_table_privilege('anon', j.oid, 'UPDATE') THEN 'UPDATE' END,
      CASE WHEN has_table_privilege('anon', j.oid, 'DELETE') THEN 'DELETE' END
    ) AS maelezo,
    CASE
      WHEN j.jina='businesses'           AND NOT has_table_privilege('anon', j.oid,'INSERT')
                                         AND NOT has_table_privilege('anon', j.oid,'UPDATE')
                                         AND NOT has_table_privilege('anon', j.oid,'DELETE')
        THEN 'SAWA — kusoma tu, kwa fomu ya umma'
      WHEN j.jina IN ('info_update_requests','notifications')
                                         AND NOT has_table_privilege('anon', j.oid,'UPDATE')
                                         AND NOT has_table_privilege('anon', j.oid,'DELETE')
        THEN 'SAWA — kuandika tu, kwa fomu ya umma'
      ELSE 'HAIKUFUNGWA — niambie'
    END AS hali,
    j.jina AS mpangilio
  FROM jedwali j
  WHERE has_table_privilege('anon', j.oid, 'SELECT')
     OR has_table_privilege('anon', j.oid, 'INSERT')
     OR has_table_privilege('anon', j.oid, 'UPDATE')
     OR has_table_privilege('anon', j.oid, 'DELETE')
),
hesabu AS (
  SELECT
    'jumla' AS kipengele,
    'jedwali zote: ' || count(*)::text
      || ' · ambazo anon anazifikia: '
      || count(*) FILTER (
           WHERE has_table_privilege('anon', j.oid,'SELECT')
              OR has_table_privilege('anon', j.oid,'INSERT')
              OR has_table_privilege('anon', j.oid,'UPDATE')
              OR has_table_privilege('anon', j.oid,'DELETE'))::text AS maelezo,
    CASE
      WHEN count(*) FILTER (
           WHERE has_table_privilege('anon', j.oid,'SELECT')
              OR has_table_privilege('anon', j.oid,'INSERT')
              OR has_table_privilege('anon', j.oid,'UPDATE')
              OR has_table_privilege('anon', j.oid,'DELETE')) = 3
        THEN 'SAWA — tatu tu, kama ilivyokusudiwa'
      ELSE 'Hesabu haikukaa sawa — niletee jibu hili'
    END AS hali,
    'a' AS mpangilio
  FROM jedwali j
),
chaguomsingi AS (
  SELECT
    'jedwali mpya' AS kipengele,
    COALESCE(
      (SELECT string_agg(DISTINCT d.defaclacl::text, ' | ')
       FROM pg_default_acl d JOIN pg_namespace n ON n.oid = d.defaclnamespace
       WHERE n.nspname='public' AND d.defaclobjtype='r'),
      '(hakuna default privileges)') AS maelezo,
    CASE
      WHEN EXISTS (
        SELECT 1 FROM pg_default_acl d JOIN pg_namespace n ON n.oid=d.defaclnamespace
        WHERE n.nspname='public' AND d.defaclobjtype='r' AND d.defaclacl::text LIKE '%anon=%')
        THEN 'BADO — jedwali jipya litapewa anon. Niambie.'
      ELSE 'SAWA — jedwali jipya halitapewa anon'
    END AS hali,
    'b' AS mpangilio
)

SELECT 'A. Hesabu'               AS sehemu, kipengele, maelezo, hali, 1 AS n, mpangilio FROM hesabu
UNION ALL
SELECT 'B. Zilizobaki kwa anon',    kipengele, maelezo, hali, 2, mpangilio FROM bado
UNION ALL
SELECT 'C. Jedwali za baadaye',     kipengele, maelezo, hali, 3, mpangilio FROM chaguomsingi
ORDER BY n, mpangilio;
