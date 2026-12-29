-- ============================================================
-- DukaLangu — HATUA 1: FUNGA DATA YA MAUZO KWA KILA DUKA
--
-- Endesha `rls-0-misingi.sql` KWANZA. Bila kazi zile, hii itakataa.
--
-- JEDWALI SABA, si zote. Hizi ndizo zenye data nyeti zaidi na
-- ambazo sheria zao za sasa ziko WAZI KABISA:
--
--   sales (26,893) · stock_history (35,976) · products (3,654)
--   expenses (1,000) · credit_transactions (88) · customers (74)
--   returns (44)
--
-- Sikugusa `purchases` wala `orders` hatua hii, ingawa nazo zina
-- `business_id`. Sheria zao za sasa SI wazi — zina masharti fulani
-- ambayo sijayaona. Nitaziangalia moja moja kabla sijazibadilisha.
-- Kubomoa sheria usiyoielewa ndiyo njia ya kuvunja mfumo.
--
-- SHERIA:
--   Wa DukaLangu (admin, marketing, accountant, supervisor) — wote.
--   Wengine — safu za duka lao pekee.
--
-- KUNA FAILI YA KURUDISHA NYUMA: `rls-1-rudisha.sql`.
-- Kitu kikienda vibaya, iendeshe, kila kitu kinarudi kama kilivyo
-- sasa ndani ya sekunde. Iweke tayari kabla hujaanza.
-- ============================================================

-- ---------- KIZUIZI: misingi lazima iwepo ----------
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
                 WHERE n.nspname='public' AND p.proname='dl_duka') THEN
    RAISE EXCEPTION 'SIMAMA — endesha rls-0-misingi.sql kwanza.';
  END IF;
END $$;

BEGIN;

-- ---------- 1. KUHARAKISHA ----------
-- Kila swali sasa litachuja kwa `business_id`. Bila index, database
-- itapitia safu 26,893 za mauzo kila mara. Hii ndiyo tofauti kati
-- ya mfumo wa haraka na wa kusuasua.
CREATE INDEX IF NOT EXISTS sales_business_idx              ON public.sales (business_id);
CREATE INDEX IF NOT EXISTS stock_history_business_idx      ON public.stock_history (business_id);
CREATE INDEX IF NOT EXISTS products_business_idx           ON public.products (business_id);
CREATE INDEX IF NOT EXISTS expenses_business_idx           ON public.expenses (business_id);
CREATE INDEX IF NOT EXISTS credit_transactions_business_idx ON public.credit_transactions (business_id);
CREATE INDEX IF NOT EXISTS customers_business_idx          ON public.customers (business_id);
CREATE INDEX IF NOT EXISTS returns_business_idx            ON public.returns (business_id);

-- ---------- 2. SHERIA ----------
DO $$
DECLARE
  t text;
  p record;
  sharti text := '(business_id = (SELECT public.dl_duka()) OR (SELECT public.dl_ni_wa_dukalangu()))';
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'sales','stock_history','products','expenses',
    'credit_transactions','customers','returns'
  ]
  LOOP
    -- Ondoa sheria zote za zamani za jedwali hili.
    -- Sheria za RLS zinaunganishwa kwa OR: ukiacha moja iliyo wazi,
    -- inabatilisha zote mpya. Hilo ndilo lililotokea mara ya mwisho.
    FOR p IN SELECT policyname FROM pg_policies
             WHERE schemaname='public' AND tablename=t
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', p.policyname, t);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    -- Sheria nne, moja kwa kila kitendo. Tukiacha kitendo bila
    -- sheria, hakiruhusiwi kabisa — kwa hiyo zote nne ni lazima.
    --
    -- `(SELECT dl_duka())` badala ya `dl_duka()`: ikiandikwa hivyo,
    -- database inaihesabu MARA MOJA kwa swali zima. Vinginevyo
    -- ingeihesabu kwa KILA safu — mara 26,893 kwenye mauzo.
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING %s',
      'dl_'||t||'_soma', t, sharti);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK %s',
      'dl_'||t||'_andika', t, sharti);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING %s WITH CHECK %s',
      'dl_'||t||'_hariri', t, sharti, sharti);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING %s',
      'dl_'||t||'_futa', t, sharti);

    RAISE NOTICE 'Imefungwa: %', t;
  END LOOP;
END $$;

-- ---------- 3. `anon` HAPEWI CHOCHOTE ----------
-- Bima. Alifungiwa tarehe 13 Desemba, lakini jedwali lolote lililo
-- na ruhusa ya zamani lingepita.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['sales','stock_history','products','expenses',
                           'credit_transactions','customers','returns']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
  END LOOP;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';


-- ============================================================
-- UTHIBITISHO
-- ============================================================
WITH sheria AS (
  SELECT
    tablename::text AS kipengele,
    count(*)::text || ' sheria · '
      || count(*) FILTER (WHERE roles::text LIKE '%public%')::text || ' kwa public' AS maelezo,
    CASE
      WHEN count(*) <> 4 THEN 'TATIZO — zinatakiwa ziwe 4'
      WHEN count(*) FILTER (WHERE roles::text LIKE '%public%') > 0
        THEN 'TATIZO — bado kuna sheria ya public'
      WHEN count(*) FILTER (WHERE COALESCE(qual,'true')='true'
                              AND COALESCE(with_check,'true')='true') > 0
        THEN 'TATIZO — bado kuna sheria wazi'
      ELSE 'SAWA'
    END AS hali
  FROM pg_policies
  WHERE schemaname='public'
    AND tablename IN ('sales','stock_history','products','expenses',
                      'credit_transactions','customers','returns')
  GROUP BY tablename
),
mgawanyo AS (
  -- Picha ya data: maduka mangapi, na duka kubwa lina mauzo mangapi.
  -- Baada ya sheria, mwenye duka ataona safu zake tu — hapa chini.
  SELECT
    'mgawanyo wa mauzo' AS kipengele,
    count(DISTINCT business_id)::text || ' maduka · jumla '
      || count(*)::text || ' mauzo' AS maelezo,
    'kubwa zaidi: ' || COALESCE(max(idadi)::text,'0') || ' mauzo' AS hali
  FROM public.sales s
  CROSS JOIN LATERAL (
    SELECT count(*) AS idadi FROM public.sales x WHERE x.business_id = s.business_id
  ) q
),
yatima AS (
  -- Safu zisizo na duka. Hizi hazitaonekana na mtu yeyote wa duka —
  -- wa DukaLangu pekee. Ni muhimu kujua kama zipo.
  SELECT
    'safu zisizo na business_id' AS kipengele,
    (SELECT count(*) FROM public.sales WHERE business_id IS NULL)::text || ' mauzo · '
      || (SELECT count(*) FROM public.products WHERE business_id IS NULL)::text || ' bidhaa · '
      || (SELECT count(*) FROM public.customers WHERE business_id IS NULL)::text || ' wateja' AS maelezo,
    CASE WHEN (SELECT count(*) FROM public.sales WHERE business_id IS NULL)
            + (SELECT count(*) FROM public.products WHERE business_id IS NULL)
            + (SELECT count(*) FROM public.customers WHERE business_id IS NULL) = 0
      THEN 'SAWA — hakuna'
      ELSE 'Hizi zitaonekana na wa DukaLangu pekee. Niambie.' END AS hali
)
SELECT kipengele, maelezo, hali FROM sheria
UNION ALL SELECT kipengele, maelezo, hali FROM mgawanyo
UNION ALL SELECT kipengele, maelezo, hali FROM yatima
ORDER BY 1;
