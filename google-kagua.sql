-- ============================================================
-- DukaLangu — KWA NINI KUJISAJILI KWA GOOGLE HAKUFANYI KAZI
--
-- Faili hili HALIBADILISHI KITU. Linasoma tu.
-- Endesha lote kwa mara moja kwenye Supabase SQL Editor.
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
-- ============================================================

-- ---------- 1. WATUMIAJI WA GOOGLE WALIOKWAMA ----------
--
-- Hawa wana akaunti ya kuingia lakini hawana safu kwenye
-- public.users. Wamebonyeza Google, Google amewakubali, kisha
-- kuandika safu kumeshindikana. Wanaingia na kutupwa nje kila mara.
SELECT
  '1. Waliokwama' AS jaribio,
  a.email,
  a.created_at::date AS alijisajili,
  (a.raw_app_meta_data->>'provider') AS njia,
  'Ana akaunti ya kuingia lakini hana safu kwenye public.users' AS hali
FROM auth.users a
LEFT JOIN public.users u ON u.id = a.id OR lower(btrim(u.email)) = lower(btrim(a.email))
WHERE u.id IS NULL
ORDER BY a.created_at DESC
LIMIT 20;


-- ---------- 2. RLS: JE, MTU ANARUHUSIWA KUJIANDIKA MWENYEWE? ----------
--
-- Hatua ya 3 inahitaji sheria ya INSERT kwenye `users` inayomruhusu
-- mtu aliyeingia kuandika safu YAKE MWENYEWE (id = auth.uid()).
-- Ikikosekana, usajili wote wa Google unakufa hapa.
SELECT
  '2. Sheria za users' AS jaribio,
  p.policyname AS sheria,
  p.cmd        AS kitendo,
  p.roles::text AS kwa_nani,
  CASE WHEN p.with_check IS NULL THEN '(hakuna)' ELSE left(p.with_check, 90) END AS sharti
FROM pg_policies p
WHERE p.schemaname='public' AND p.tablename='users'
ORDER BY p.cmd, p.policyname;


-- ---------- 3. RLS: JE, ANARUHUSIWA KUFUNGUA BIASHARA? ----------
SELECT
  '3. Sheria za businesses' AS jaribio,
  p.policyname AS sheria,
  p.cmd        AS kitendo,
  p.roles::text AS kwa_nani,
  CASE WHEN p.with_check IS NULL THEN '(hakuna)' ELSE left(p.with_check, 90) END AS sharti
FROM pg_policies p
WHERE p.schemaname='public' AND p.tablename='businesses'
ORDER BY p.cmd, p.policyname;


-- ---------- 4. MUHTASARI ----------
--
-- Sheria za RLS zinaunganishwa kwa OR, lakini kila kitendo kinahitaji
-- sheria yake. Bila INSERT, hakuna anayeweza kuandika — hata kama
-- SELECT na UPDATE zipo.
WITH z AS (
  SELECT tablename, cmd, count(*) AS idadi
  FROM pg_policies
  WHERE schemaname='public' AND tablename IN ('users','businesses')
  GROUP BY tablename, cmd
)
SELECT
  '4. Muhtasari' AS jaribio,
  t.tablename AS jedwali,
  COALESCE((SELECT idadi FROM z WHERE z.tablename=t.tablename AND z.cmd IN ('INSERT','ALL')),0) AS sheria_za_kuandika,
  (SELECT relrowsecurity FROM pg_class WHERE oid=('public.'||t.tablename)::regclass) AS rls_imewashwa,
  has_table_privilege('authenticated','public.'||t.tablename,'INSERT') AS ruhusa_ya_jedwali,
  CASE
    WHEN NOT has_table_privilege('authenticated','public.'||t.tablename,'INSERT')
      THEN 'TATIZO — authenticated hana GRANT ya INSERT'
    WHEN COALESCE((SELECT idadi FROM z WHERE z.tablename=t.tablename AND z.cmd IN ('INSERT','ALL')),0) = 0
      THEN 'TATIZO — hakuna sheria ya INSERT, usajili hauwezi kukamilika'
    ELSE 'Inaonekana sawa'
  END AS hali
FROM (VALUES ('users'),('businesses')) AS t(tablename);
