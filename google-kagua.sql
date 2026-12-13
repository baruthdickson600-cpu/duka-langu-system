-- ============================================================
-- DukaLangu — KWA NINI KUJISAJILI KWA GOOGLE HAKUFANYI KAZI
--
-- Faili hili HALIBADILISHI KITU. Linasoma tu.
--
-- Ni swali MOJA. Nakili lote, bandika kwenye Supabase SQL Editor,
-- bonyeza RUN mara moja. Majibu yote yanakuja kwenye jedwali moja.
-- (SQL Editor inaonyesha jibu la swali la MWISHO tu, ndiyo maana
--  nimeyaunganisha yote kuwa swali moja.)
--
-- Kujisajili kwa Google kunapita hatua tano. Kila moja inaweza
-- kuvunjika peke yake:
--
--   1. Google anamrudisha mtu na tokeni          (usanidi wa Supabase)
--   2. Supabase anatengeneza safu kwenye auth.users
--   3. Mfumo unaandika safu kwenye public.users   <- sheria
--   4. Mfumo unaandika biashara                   <- sheria
--   5. Mfumo unaunganisha mtumiaji na biashara    <- sheria
--
-- Hatua 1 na 2 ni usanidi; haziangaliwi hapa. Hatua 3, 4 na 5 ni
-- database, na ndizo zinazoangaliwa.
--
-- SOMA JIBU HIVI:
--   Sehemu 4 ndiyo hukumu. Ikisema "Inaonekana sawa" kwa jedwali
--   zote mbili, tatizo liko kwenye usanidi (Redirect URLs za
--   Supabase, au Authorized redirect URI ya Google Cloud), si hapa.
-- ============================================================

WITH

-- ---------- 1. WATUMIAJI WA GOOGLE WALIOKWAMA ----------
-- Hawa wana akaunti ya kuingia lakini hawana safu kwenye
-- public.users. Wamebonyeza Google, Google amewakubali, kisha
-- kuandika safu kumeshindikana. Wanaingia na kutupwa nje kila mara.
kwama AS (
  SELECT
    a.email::text                                             AS kipengele,
    (a.created_at::date)::text
      || ' · ' || COALESCE(a.raw_app_meta_data->>'provider','?') AS maelezo,
    'Ana akaunti ya kuingia lakini hana safu kwenye public.users' AS hali,
    a.created_at
  FROM auth.users a
  LEFT JOIN public.users u
    ON u.id = a.id
    OR lower(btrim(u.email)) = lower(btrim(a.email))
  WHERE u.id IS NULL
  ORDER BY a.created_at DESC
  LIMIT 20
),

-- ---------- 2 na 3. SHERIA ZA RLS ----------
-- Hatua ya 3 inahitaji sheria ya INSERT kwenye `users` inayomruhusu
-- mtu aliyeingia kuandika safu YAKE MWENYEWE (id = auth.uid()).
-- Ikikosekana, usajili wote wa Google unakufa hapo.
sheria AS (
  SELECT
    p.tablename::text AS jedwali,
    p.policyname::text AS kipengele,
    p.cmd::text || ' · ' || p.roles::text AS maelezo,
    CASE WHEN p.with_check IS NULL
         THEN '(hakuna sharti la kuandika)'
         ELSE left(p.with_check, 120) END AS hali,
    p.cmd::text AS cmd
  FROM pg_policies p
  WHERE p.schemaname = 'public'
    AND p.tablename IN ('users','businesses')
),

-- ---------- 4. MUHTASARI ----------
-- Sheria za RLS zinaunganishwa kwa OR, lakini kila kitendo kinahitaji
-- sheria yake. Bila INSERT, hakuna anayeweza kuandika — hata kama
-- SELECT na UPDATE zipo. Na hata sheria zikiwepo, bila GRANT ya
-- jedwali, RLS haiangaliwi kabisa — inakataliwa mapema zaidi.
hesabu AS (
  SELECT tablename::text AS jedwali, cmd::text AS cmd, count(*) AS idadi
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename IN ('users','businesses')
  GROUP BY 1, 2
),
muhtasari AS (
  SELECT
    t.jedwali AS kipengele,
    'sheria za kuandika: '
      || COALESCE((SELECT sum(idadi) FROM hesabu h
                   WHERE h.jedwali = t.jedwali AND h.cmd IN ('INSERT','ALL')), 0)::text
      || ' · RLS: '
      || COALESCE((SELECT CASE WHEN relrowsecurity THEN 'imewashwa' ELSE 'imezimwa' END
                   FROM pg_class WHERE oid = ('public.' || t.jedwali)::regclass), '?')
      || ' · GRANT ya INSERT: '
      || CASE WHEN has_table_privilege('authenticated','public.'||t.jedwali,'INSERT')
              THEN 'ipo' ELSE 'HAIPO' END AS maelezo,
    CASE
      WHEN NOT has_table_privilege('authenticated','public.'||t.jedwali,'INSERT')
        THEN 'TATIZO — authenticated hana GRANT ya INSERT'
      WHEN COALESCE((SELECT sum(idadi) FROM hesabu h
                     WHERE h.jedwali = t.jedwali AND h.cmd IN ('INSERT','ALL')), 0) = 0
        THEN 'TATIZO — hakuna sheria ya INSERT, usajili hauwezi kukamilika'
      ELSE 'Inaonekana sawa'
    END AS hali
  FROM (VALUES ('users'), ('businesses')) AS t(jedwali)
)

SELECT '1. Waliokwama'          AS sehemu, kipengele, maelezo, hali,
       1 AS n, created_at::text AS mpangilio
FROM kwama

UNION ALL
SELECT '2. Sheria za users',     kipengele, maelezo, hali, 2, cmd
FROM sheria WHERE jedwali = 'users'

UNION ALL
SELECT '3. Sheria za businesses', kipengele, maelezo, hali, 3, cmd
FROM sheria WHERE jedwali = 'businesses'

UNION ALL
SELECT '4. HUKUMU',               kipengele, maelezo, hali, 4, kipengele
FROM muhtasari

ORDER BY n, mpangilio, kipengele;
