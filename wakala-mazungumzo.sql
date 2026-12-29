-- ============================================================
-- DukaLangu — KUMBUKUMBU YA SIMU ZA WAKALA
--
-- Wakala akibonyeza "Piga", simu inafunguliwa NA kumbukumbu
-- inawekwa: nani, duka gani, lini. Kwa hiyo:
--   - mteja akirudi, wakala anaona alishampigia
--   - wewe unaona kazi ya wakala bila kumwuliza
--
-- Inaweza kuendeshwa mara nyingi.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.simu_kumbukumbu (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid,
  user_id     uuid,
  user_name   text,
  user_role   text,
  phone       text,
  note        text,
  created_at  timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS simu_kumbukumbu_biz_idx  ON public.simu_kumbukumbu (business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS simu_kumbukumbu_user_idx ON public.simu_kumbukumbu (user_id, created_at DESC);

ALTER TABLE public.simu_kumbukumbu ENABLE ROW LEVEL SECURITY;

-- Ondoa sheria za zamani ikiwa tunaendesha mara ya pili
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies
           WHERE schemaname='public' AND tablename='simu_kumbukumbu'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.simu_kumbukumbu', p.policyname);
  END LOOP;
END $$;

-- Wafanyakazi wa DukaLangu pekee. Mwenye duka haoni nani
-- alimpigia wala lini — si taarifa yake.
--
-- Zinategemea `dl_ni_wa_dukalangu()` na `dl_ni_wakala()` kutoka
-- `rls-0-misingi.sql`. Kama hujaiendesha, endesha kwanza.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
                 WHERE n.nspname='public' AND p.proname='dl_ni_wa_dukalangu') THEN
    RAISE EXCEPTION 'SIMAMA — endesha rls-0-misingi.sql kwanza.';
  END IF;
END $$;

CREATE POLICY dl_simu_soma ON public.simu_kumbukumbu
  FOR SELECT TO authenticated
  USING ((SELECT public.dl_ni_wa_dukalangu()) OR (SELECT public.dl_ni_wakala()));

CREATE POLICY dl_simu_andika ON public.simu_kumbukumbu
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.dl_ni_wa_dukalangu()) OR (SELECT public.dl_ni_wakala()));

-- Hakuna sheria ya kubadilisha wala kufuta. Kumbukumbu ya kazi
-- haipaswi kuhaririwa — ikiwa inaweza kufutwa, haina maana.

REVOKE ALL ON public.simu_kumbukumbu FROM anon;
GRANT SELECT, INSERT ON public.simu_kumbukumbu TO authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT ALL ON public.simu_kumbukumbu TO service_role';
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';


-- ============================================================
-- UTHIBITISHO
-- ============================================================
SELECT
  'jedwali' AS kipengele,
  (SELECT count(*)::text FROM information_schema.columns
    WHERE table_schema='public' AND table_name='simu_kumbukumbu') || ' safu' AS maelezo,
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables
                    WHERE table_schema='public' AND table_name='simu_kumbukumbu')
       THEN 'SAWA' ELSE 'HAIPO' END AS hali
UNION ALL
SELECT 'sheria',
  (SELECT count(*)::text FROM pg_policies
    WHERE schemaname='public' AND tablename='simu_kumbukumbu') || ' (soma + andika)',
  CASE WHEN (SELECT count(*) FROM pg_policies
             WHERE schemaname='public' AND tablename='simu_kumbukumbu')=2
       THEN 'SAWA — hakuna ya kufuta wala kubadilisha' ELSE 'ANGALIA' END
UNION ALL
SELECT 'anon',
  CASE WHEN has_table_privilege('anon','public.simu_kumbukumbu','SELECT')
         OR has_table_privilege('anon','public.simu_kumbukumbu','INSERT')
       THEN 'anafikia' ELSE 'hafikii' END,
  CASE WHEN has_table_privilege('anon','public.simu_kumbukumbu','SELECT')
         OR has_table_privilege('anon','public.simu_kumbukumbu','INSERT')
       THEN 'TATIZO' ELSE 'SAWA' END;
