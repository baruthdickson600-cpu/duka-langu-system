-- ============================================================
-- DukaLangu — JE, SHERIA ZINAFANYA KAZI KWELI?
--
-- HAIBADILISHI KITU. Inasoma tu, ndani ya muamala mmoja.
--
-- Inajifanya kuwa mwenye duka halisi — mmoja aliye na mauzo mengi
-- zaidi — kisha inahesabu anachokiona. Hutahitaji nenosiri lake
-- wala kuingia kwa akaunti yake.
--
-- Nakili lote, bandika kwenye Supabase SQL Editor, RUN mara moja.
-- ============================================================

BEGIN;

-- 1. Chagua mwenye duka halisi: si wa DukaLangu, ana duka,
--    na duka lake lina mauzo. Tunamchagua kabla ya kubadilisha
--    jukumu, tukiwa bado na ruhusa kamili.
SELECT set_config('dl.mtu', (
  SELECT u.id::text
  FROM public.users u
  JOIN public.businesses b ON b.id = u.business_id
  WHERE lower(btrim(coalesce(u.role,'')))
        NOT IN ('admin','marketing','accountant','supervisor','agent')
    AND u.business_id IS NOT NULL
    AND coalesce(u.is_active, true) IS NOT FALSE
  ORDER BY (SELECT count(*) FROM public.sales s WHERE s.business_id = u.business_id) DESC
  LIMIT 1
), false);

SELECT set_config('dl.duka', (
  SELECT business_id::text FROM public.users WHERE id = current_setting('dl.mtu')::uuid
), false);

-- 2. Hesabu jumla halisi, tukiwa bado hatujafungwa
SELECT set_config('dl.jumla_mauzo',  (SELECT count(*)::text FROM public.sales), false);
SELECT set_config('dl.jumla_bidhaa', (SELECT count(*)::text FROM public.products), false);
SELECT set_config('dl.jumla_wateja', (SELECT count(*)::text FROM public.customers), false);
SELECT set_config('dl.lake_mauzo', (
  SELECT count(*)::text FROM public.sales WHERE business_id = current_setting('dl.duka')::uuid), false);
SELECT set_config('dl.lake_bidhaa', (
  SELECT count(*)::text FROM public.products WHERE business_id = current_setting('dl.duka')::uuid), false);
SELECT set_config('dl.lake_wateja', (
  SELECT count(*)::text FROM public.customers WHERE business_id = current_setting('dl.duka')::uuid), false);

-- 3. Sasa tunakuwa yeye
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', current_setting('dl.mtu'), true);

-- 4. Anaona nini?
--    Kipimo ni kimoja: anachokiona lazima kilingane KABISA na
--    kilicho cha duka lake. Si zaidi, si pungufu.
SELECT
  kitu AS kipengele,
  'anaona ' || anaona::text || ' · za duka lake ' || lake::text
    || ' · jumla mfumoni ' || jumla::text AS maelezo,
  CASE
    WHEN jumla = 0            THEN 'Hakuna data ya kupima'
    WHEN anaona = lake AND jumla > lake THEN 'SAWA — anaona ya kwake pekee'
    WHEN anaona = lake        THEN 'SAWA (duka lake ndilo pekee lenye data hii)'
    WHEN anaona > lake        THEN 'TATIZO — anaona za maduka mengine'
    ELSE                           'TATIZO — hata zake hazionekani'
  END AS hali
FROM (
  SELECT 'mauzo' AS kitu, (SELECT count(*) FROM public.sales) AS anaona,
         current_setting('dl.lake_mauzo')::bigint AS lake,
         current_setting('dl.jumla_mauzo')::bigint AS jumla
  UNION ALL
  SELECT 'bidhaa', (SELECT count(*) FROM public.products),
         current_setting('dl.lake_bidhaa')::bigint,
         current_setting('dl.jumla_bidhaa')::bigint
  UNION ALL
  SELECT 'wateja', (SELECT count(*) FROM public.customers),
         current_setting('dl.lake_wateja')::bigint,
         current_setting('dl.jumla_wateja')::bigint
) x
ORDER BY 1;
