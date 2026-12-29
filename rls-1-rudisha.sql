-- ============================================================
-- DukaLangu — KURUDISHA NYUMA HATUA YA 1
--
-- Endesha HII ikiwa `rls-1-mauzo.sql` imeleta tatizo lolote:
-- mtu hawezi kuuza, orodha imetokea tupu, mfumo umekuwa mzito.
--
-- Inarudisha jedwali saba kwenye hali yake ya SASA: wazi kwa
-- yeyote aliyeingia. Si salama — ndiyo hali tunayoitatua — lakini
-- ni bora kuliko mfumo usiofanya kazi wakati wa biashara.
--
-- Index zinabaki. Hazileti madhara, zinaharakisha tu.
--
-- Endesha, kisha niambie kilichotokea. Tutarekebisha na kurudi.
-- ============================================================

BEGIN;

DO $$
DECLARE t text; p record;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'sales','stock_history','products','expenses',
    'credit_transactions','customers','returns'
  ]
  LOOP
    FOR p IN SELECT policyname FROM pg_policies
             WHERE schemaname='public' AND tablename=t AND policyname LIKE 'dl\_%'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', p.policyname, t);
    END LOOP;

    -- Rudisha sheria wazi kama zilivyokuwa kabla ya hatua ya 1
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t||'_wazi_tena', t);

    RAISE NOTICE 'Imerudishwa: %', t;
  END LOOP;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- ---------- UTHIBITISHO ----------
SELECT
  tablename::text AS jedwali,
  count(*)::text || ' sheria' AS maelezo,
  CASE WHEN count(*) FILTER (WHERE policyname LIKE 'dl\_%') = 0
       THEN 'SAWA — imerudi kama zamani'
       ELSE 'Sheria mpya bado zipo' END AS hali
FROM pg_policies
WHERE schemaname='public'
  AND tablename IN ('sales','stock_history','products','expenses',
                    'credit_transactions','customers','returns')
GROUP BY tablename
ORDER BY 1;
