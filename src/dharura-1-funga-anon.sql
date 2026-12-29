-- ============================================================
-- DukaLangu — DHARURA: FUNGA MLANGO WA `anon`
--
-- TATIZO:
--   Sheria zote za `users` na `businesses` ziko kwa jukumu `public`
--   (yaani KILA jukumu, `anon` akiwemo) na sharti ni `true`.
--   Ukaguzi umethibitisha `anon` ana SELECT, INSERT, UPDATE na DELETE
--   kwenye jedwali zote mbili.
--
--   Ufunguo wa `anon` upo ndani ya msimbo wa kivinjari. Mtu yeyote
--   anaweza kuufungua. Kwa hiyo kwa sasa mtu yeyote duniani anaweza:
--     - kusoma orodha yote ya wateja na wafanyakazi
--     - kujibadilisha cheo na kuwa `admin`
--     - kufuta wateja wote na biashara zote
--
-- KINACHOFANYIKA HAPA:
--   Tunaondoa RUHUSA ya jedwali kwa `anon` pekee. Bila GRANT, RLS
--   haiangaliwi kabisa — ombi linakataliwa kabla halijafika kwenye
--   sheria. Hiyo ndiyo njia fupi na salama zaidi.
--
--   Sheria zenyewe (`users_write` n.k.) HAZIGUSWI leo. Kuzibadilisha
--   kunahitaji uangalifu zaidi kwa sababu `authenticated` anazitegemea.
--   Hiyo ni hatua ya pili.
--
-- KISICHOGUSWA, NA KWA NINI:
--   - SELECT ya `businesses` kwa anon INABAKI. Ukurasa wa umma
--     "Omba kubadilisha taarifa" (InfoUpdateRequest.jsx) unautumia
--     kabla mtu hajaingia. Nikiuzuia leo, ukurasa huo utakufa.
--     Ni shimo pia, na tunaliziba hatua ya pili kwa RPC.
--   - `authenticated` HAGUSWI kabisa. Mfumo utaendelea kama kawaida.
--
-- Endesha lote mara moja kwenye Supabase SQL Editor.
-- ============================================================

BEGIN;

-- ---------- users: funga kila kitu ----------
-- Hakuna ukurasa wowote wa kabla-ya-kuingia unaosoma `users`.
-- Nimekagua: AuthPage, OtpReset, SnapPay, RisitiPage, LandingPage,
-- InfoUpdateRequest — hakuna hata mmoja.
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.users FROM anon;

-- ---------- businesses: funga kuandika, acha kusoma ----------
REVOKE INSERT, UPDATE, DELETE ON public.businesses FROM anon;

COMMIT;


-- ============================================================
-- UTHIBITISHO — hiki ndicho utakachoona
-- ============================================================
WITH

-- A. Je, imefanya kazi?
sasa AS (
  SELECT
    'anon → ' || t.jedwali AS kipengele,
    COALESCE(NULLIF(concat_ws(', ',
      CASE WHEN has_table_privilege('anon','public.'||t.jedwali,'SELECT') THEN 'SELECT' END,
      CASE WHEN has_table_privilege('anon','public.'||t.jedwali,'INSERT') THEN 'INSERT' END,
      CASE WHEN has_table_privilege('anon','public.'||t.jedwali,'UPDATE') THEN 'UPDATE' END,
      CASE WHEN has_table_privilege('anon','public.'||t.jedwali,'DELETE') THEN 'DELETE' END
    ),''),'(hana chochote)') AS maelezo,
    CASE
      WHEN t.jedwali='users' AND NOT has_table_privilege('anon','public.users','SELECT')
       AND NOT has_table_privilege('anon','public.users','INSERT')
       AND NOT has_table_privilege('anon','public.users','UPDATE')
       AND NOT has_table_privilege('anon','public.users','DELETE')
        THEN 'SAWA — mlango umefungwa'
      WHEN t.jedwali='businesses' AND NOT has_table_privilege('anon','public.businesses','INSERT')
       AND NOT has_table_privilege('anon','public.businesses','UPDATE')
       AND NOT has_table_privilege('anon','public.businesses','DELETE')
        THEN 'SAWA — kuandika kumefungwa, kusoma kumebaki kwa makusudi'
      ELSE 'BADO WAZI — angalia upya'
    END AS hali,
    t.jedwali AS mpangilio
  FROM (VALUES ('users'), ('businesses')) AS t(jedwali)
),

-- B. Jedwali NYINGINE zote ambazo `anon` bado anazifikia.
--    Ukaguzi wa awali uliangalia `users` na `businesses` pekee.
--    Hapa tunaona mfumo mzima. Hii ndiyo kazi ya hatua ya pili.
-- (Tunatumia `oid` badala ya jina la maandishi. Postgres hupanga upya
--  masharti, na ikijenga jina kama 'public.'||jina inaweza kujaribu
--  jedwali za mfumo kabla ya kuchuja — na kutoa kosa.)
jedwali AS (
  SELECT c.oid, c.relname::text AS jina
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r','p')
    AND c.relname NOT IN ('users','businesses')
),
nyingine AS (
  SELECT
    j.jina AS kipengele,
    concat_ws(', ',
      CASE WHEN has_table_privilege('anon', j.oid, 'SELECT') THEN 'SELECT' END,
      CASE WHEN has_table_privilege('anon', j.oid, 'INSERT') THEN 'INSERT' END,
      CASE WHEN has_table_privilege('anon', j.oid, 'UPDATE') THEN 'UPDATE' END,
      CASE WHEN has_table_privilege('anon', j.oid, 'DELETE') THEN 'DELETE' END
    ) AS maelezo,
    CASE
      WHEN has_table_privilege('anon', j.oid, 'DELETE')
        THEN 'HATARI KUBWA — mtu yeyote anaweza kufuta'
      WHEN has_table_privilege('anon', j.oid, 'UPDATE')
        THEN 'HATARI — mtu yeyote anaweza kubadilisha'
      WHEN has_table_privilege('anon', j.oid, 'INSERT')
        THEN 'Anaweza kuandika'
      ELSE 'Anasoma tu'
    END AS hali,
    j.jina AS mpangilio
  FROM jedwali j
  WHERE has_table_privilege('anon', j.oid, 'SELECT')
     OR has_table_privilege('anon', j.oid, 'INSERT')
     OR has_table_privilege('anon', j.oid, 'UPDATE')
     OR has_table_privilege('anon', j.oid, 'DELETE')
),

-- C. Je, "Confirm email" imezimwa?
--    Kama imewashwa, kujisajili kunaandika kama `anon` (hakuna session
--    mpaka barua pepe ithibitishwe) — na REVOKE hapo juu ingevunja
--    usajili. Kama imezimwa, usajili unaandika kama `authenticated`
--    na hakuna kitakachovunjika.
thibitisho AS (
  SELECT
    'akaunti za auth' AS kipengele,
    'jumla: ' || count(*)::text
      || ' · zilizothibitishwa: ' || count(*) FILTER (WHERE email_confirmed_at IS NOT NULL)::text AS maelezo,
    CASE
      WHEN count(*) = 0 THEN 'Hakuna akaunti'
      WHEN count(*) FILTER (WHERE email_confirmed_at IS NULL) = 0
        THEN 'SAWA — Confirm email imezimwa, usajili hauvunjiki'
      WHEN count(*) FILTER (WHERE email_confirmed_at IS NULL) * 100 / count(*) > 20
        THEN 'ANGALIA — wengi hawajathibitishwa; huenda Confirm email imewashwa. Jaribu kujisajili mara moja.'
      ELSE 'Wengi wamethibitishwa — inaonekana imezimwa'
    END AS hali,
    'z' AS mpangilio
  FROM auth.users
)

SELECT 'A. Baada ya kufunga' AS sehemu, kipengele, maelezo, hali, 1 AS n, mpangilio FROM sasa
UNION ALL
SELECT 'B. Jedwali nyingine zenye anon', kipengele, maelezo, hali, 2, mpangilio FROM nyingine
UNION ALL
SELECT 'C. Confirm email',               kipengele, maelezo, hali, 3, mpangilio FROM thibitisho
ORDER BY n, mpangilio;
