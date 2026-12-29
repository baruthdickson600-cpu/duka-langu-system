-- ============================================================
-- DukaLangu — HATUA 0: MISINGI YA KUFUNGA DATA YA KILA DUKA
--
-- HAIBADILISHI SHERIA YOYOTE. Haigusi jedwali lolote.
-- Inatengeneza kazi tatu tu, ambazo sheria zitazitegemea baadaye.
-- Kwa hiyo haiwezi kuvunja mfumo. Endesha bila wasiwasi.
--
-- Inaweza kuendeshwa mara nyingi.
--
-- ------------------------------------------------------------
-- KANUNI TULIYOKUBALIANA:
--
--   Wa DukaLangu (wanaona maduka YOTE):
--     admin · marketing · accountant · supervisor
--
--   Wakala wa DukaLangu (`agent`):
--     anatembelea wateja. Hataona mauzo ya maduka. Ataona kazi
--     zake — ziara na malengo — kwenye hatua yake mwenyewe.
--
--   Wa duka (`office`, `employee`, na kingine chochote):
--     wanaona duka lao PEKEE.
-- ------------------------------------------------------------
--
-- KWA NINI `SECURITY DEFINER`:
--   Kazi hizi zinasoma `public.users`. Zikitumika ndani ya sheria
--   ya `users` yenyewe na zisiwe DEFINER, database ingeingia
--   kwenye mzunguko: ili kujua kama unaruhusiwa kusoma `users`,
--   inahitaji kusoma `users`. SECURITY DEFINER inakata mzunguko
--   huo kwa kusoma bila kupita kwenye sheria.
--
-- KWA NINI `SET search_path = public`:
--   Bila hiyo, mtu mwenye ruhusa ya kutengeneza jedwali angeweza
--   kuweka `users` bandia kwenye njia ya kutafutia, na kazi hii
--   ingeisoma yake badala ya yako.
-- ============================================================

-- ---------- 1. DUKA LA MWENYE KUULIZA ----------
-- Inarudisha NULL kwa asiye na duka (wafanyakazi wa DukaLangu,
-- na mtu asiyeingia). NULL haifanani na chochote kwenye SQL, kwa
-- hiyo sheria `business_id = dl_duka()` haitamwonyesha kitu —
-- ndiyo tabia tunayoitaka.
CREATE OR REPLACE FUNCTION public.dl_duka()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.business_id FROM public.users u WHERE u.id = auth.uid() LIMIT 1
$$;

-- ---------- 2. JE, NI MFANYAKAZI WA DUKALANGU? ----------
-- Aliyezimwa (`is_active = false`) harudishiwi `true`. Mtu
-- akiondoka kazini, kumzima kunamfungia nje mara moja.
CREATE OR REPLACE FUNCTION public.dl_ni_wa_dukalangu()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND lower(btrim(coalesce(u.role,''))) IN ('admin','marketing','accountant','supervisor')
      AND coalesce(u.is_active, true) IS NOT FALSE
  )
$$;

-- ---------- 3. JE, NI WAKALA WA DUKALANGU? ----------
CREATE OR REPLACE FUNCTION public.dl_ni_wakala()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND lower(btrim(coalesce(u.role,''))) = 'agent'
      AND coalesce(u.is_active, true) IS NOT FALSE
  )
$$;

-- ---------- RUHUSA ----------
-- Sheria hupimwa kwa jukumu la mwenye kuuliza, kwa hiyo
-- `authenticated` lazima aruhusiwe kuziita. `anon` hapewi —
-- hana ruhusa ya jedwali lolote tena.
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['dl_duka()','dl_ni_wa_dukalangu()','dl_ni_wakala()']
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC', f);
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
    END IF;
  END LOOP;
END $$;

-- Kuharakisha. Sheria zitapima `business_id` mara nyingi sana.
CREATE INDEX IF NOT EXISTS users_id_business_idx ON public.users (id, business_id);

NOTIFY pgrst, 'reload schema';


-- ============================================================
-- UTHIBITISHO
-- ============================================================
WITH zipo AS (
  SELECT
    p.proname::text AS kipengele,
    CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'invoker' END
      || ' · ' || CASE WHEN p.provolatile='s' THEN 'STABLE' ELSE p.provolatile::text END
      || ' · authenticated: '
      || CASE WHEN has_function_privilege('authenticated', p.oid, 'EXECUTE') THEN 'ndiyo' ELSE 'HAPANA' END
      || ' · anon: '
      || CASE WHEN has_function_privilege('anon', p.oid, 'EXECUTE') THEN 'NDIYO' ELSE 'hapana' END AS maelezo,
    CASE
      WHEN NOT p.prosecdef THEN 'TATIZO — si SECURITY DEFINER'
      WHEN has_function_privilege('anon', p.oid, 'EXECUTE') THEN 'TATIZO — anon anaweza kuiita'
      WHEN NOT has_function_privilege('authenticated', p.oid, 'EXECUTE') THEN 'TATIZO — aliyeingia hawezi kuiita'
      ELSE 'SAWA'
    END AS hali
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname IN ('dl_duka','dl_ni_wa_dukalangu','dl_ni_wakala')
),
hesabu AS (
  -- Watakaoonyeshwa nini, kwa hesabu. Hii ndiyo picha ya kesho.
  SELECT
    'watu watakaoona maduka yote' AS kipengele,
    count(*) FILTER (WHERE lower(btrim(coalesce(role,'')))
                     IN ('admin','marketing','accountant','supervisor')
                     AND coalesce(is_active,true) IS NOT FALSE)::text
      || ' kati ya ' || count(*)::text AS maelezo,
    'wa DukaLangu walio hai · waliozimwa: '
      || count(*) FILTER (WHERE lower(btrim(coalesce(role,'')))
                     IN ('admin','marketing','accountant','supervisor')
                     AND is_active IS FALSE)::text AS hali
  FROM public.users
  UNION ALL
  SELECT 'watu watakaoona duka lao tu',
    count(*) FILTER (WHERE lower(btrim(coalesce(role,'')))
                     NOT IN ('admin','marketing','accountant','supervisor','agent')
                     AND business_id IS NOT NULL)::text,
    'hawa ni wa maduka'
  FROM public.users
  UNION ALL
  SELECT 'HATARI: wa duka wasio na business_id',
    count(*) FILTER (WHERE lower(btrim(coalesce(role,'')))
                     NOT IN ('admin','marketing','accountant','supervisor','agent')
                     AND business_id IS NULL)::text,
    'hawa HAWATAONA CHOCHOTE sheria zikianza. Lazima turekebishe kwanza.'
  FROM public.users
)
SELECT kipengele, maelezo, hali FROM zipo
UNION ALL SELECT kipengele, maelezo, hali FROM hesabu
ORDER BY 1;
