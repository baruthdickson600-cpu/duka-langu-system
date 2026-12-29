-- ============================================================
-- DukaLangu — FEDHA HATUA 2: SHERIA HALISI ZA KINGA
--
-- HALI ILIYOKUTWA:
--   payroll         → sheria moja: payroll_all, ALL, USING (true)
--   system_expenses → sheria moja: system_expenses_all, ALL, true
--   budgets         → sheria moja: ALL, true
--   payouts         → payouts_public, ALL, kwa anon NA authenticated, true
--
--   RLS ilikuwa IMEWASHWA kwenye zote — lakini sheria zinazosema
--   `true` haziruhusu tu, zinafungua. Ni kufuli lililowekwa
--   mlangoni, mlango ukaachwa wazi. Mteja yeyote wa duka
--   aliyeingia mfumoni angeweza kusoma mshahara wa kila
--   mfanyakazi wako, na kuubadilisha.
--
-- HII INAFANYA NINI:
--   payroll, system_expenses, budgets → msimamizi na mhasibu pekee
--   payouts                           → seva pekee (kivinjari hakiguswi)
--
-- KWA NINI HAKUNA SHERIA YA KUFUTA (DELETE):
--   Rekodi za fedha hazifutwi. Ikikosewa, inarekebishwa kwa
--   rekodi nyingine inayoonekana. Hii ndiyo falsafa tuliyotumia
--   kwenye madeni, na ndiyo inayofanya ukaguzi uwezekane.
--   Seva (service_role) bado inaweza, ikihitajika.
--
-- HAIGUSI payment_requests — ina sheria 8, baadhi ni sahihi.
-- Hiyo tutaiangalia peke yake ili tusivunje usajili wa wateja.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

-- ---------- 0. HAKIKISHA dl_cheo_changu() IPO ----------
-- (Inatoka madeni-migration.sql. Ikikosekana, SQL nzima inasimama
--  badala ya kuandika sheria zisizoweza kufanya kazi.)
DO $hakiki$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public' AND p.proname = 'dl_cheo_changu'
  ) THEN
    RAISE EXCEPTION 'dl_cheo_changu() haipo. Endesha madeni-migration.sql kwanza.';
  END IF;
END
$hakiki$;

-- ---------- 1. ONDOA RUHUSA ZA anon (tena, kwa uhakika) ----------
DO $ziba$
DECLARE
  j text;
BEGIN
  FOREACH j IN ARRAY ARRAY['payroll','payouts','budgets','system_expenses'] LOOP
    IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                WHERE n.nspname='public' AND c.relname=j AND c.relkind='r') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon', j);
      EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.%I FROM authenticated', j);
    END IF;
  END LOOP;
END
$ziba$;

-- ---------- 2. ONDOA SHERIA ZINAZOSEMA `true` ----------
-- Tunaziondoa kwa jina lililopo kwenye database, si kwa kubahatisha.
DO $futa$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename IN ('payroll','system_expenses','budgets','payouts')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
    RAISE NOTICE 'Imeondolewa: %.%', r.tablename, r.policyname;
  END LOOP;
END
$futa$;

-- ---------- 3. PAYROLL — msimamizi na mhasibu pekee ----------
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;

CREATE POLICY dl_payroll_soma ON public.payroll
  FOR SELECT TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant'));

CREATE POLICY dl_payroll_andika ON public.payroll
  FOR INSERT TO authenticated
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

-- Kubadilisha hali kuwa 'imelipwa' kunahitaji UPDATE
CREATE POLICY dl_payroll_sahihisha ON public.payroll
  FOR UPDATE TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant'))
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

-- ---------- 4. SYSTEM_EXPENSES ----------
ALTER TABLE public.system_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY dl_matumizi_soma ON public.system_expenses
  FOR SELECT TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant'));

CREATE POLICY dl_matumizi_andika ON public.system_expenses
  FOR INSERT TO authenticated
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

-- ---------- 5. BUDGETS ----------
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY dl_bajeti_soma ON public.budgets
  FOR SELECT TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant'));

CREATE POLICY dl_bajeti_andika ON public.budgets
  FOR INSERT TO authenticated
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

CREATE POLICY dl_bajeti_sahihisha ON public.budgets
  FOR UPDATE TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant'))
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

-- ---------- 6. PAYOUTS — seva pekee ----------
-- Nimehakiki msimbo wote: hakuna mahali kivinjari kinaposoma au
-- kuandika `payouts`. Kinapitia /api/payments pekee, ambayo
-- inatumia ufunguo wa seva. Kwa hiyo hakuna sheria inayohitajika
-- kwa authenticated — na bila sheria, RLS inazuia kila kitu.
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payouts FROM anon, authenticated;

-- ---------- 6b. SEVA LAZIMA IBAKI NA RUHUSA ----------
-- Bila hii, /api/payments ingekufa kimya kimya: kuidhinisha
-- malipo, webhook ya Snippe, na orodha ya malipo zote zingekataliwa.
-- Jaribio langu lilikamata hili — seva ilizuiwa pamoja na wengine.
GRANT ALL ON public.payouts         TO service_role;
GRANT ALL ON public.payroll         TO service_role;
GRANT ALL ON public.system_expenses TO service_role;
GRANT ALL ON public.budgets         TO service_role;

-- ---------- 7. THIBITISHA ----------
SELECT
  c.relname AS jedwali,
  CASE WHEN c.relrowsecurity THEN 'imewashwa' ELSE 'IMEZIMWA' END AS kinga,
  COALESCE((SELECT count(*) FROM pg_policies pp
             WHERE pp.schemaname='public' AND pp.tablename=c.relname), 0) AS sheria,
  COALESCE((SELECT string_agg(DISTINCT grantee, ', ' ORDER BY grantee)
              FROM information_schema.role_table_grants g
             WHERE g.table_schema='public' AND g.table_name=c.relname
               AND g.grantee IN ('anon','authenticated')), '(hakuna)') AS wenye_ruhusa,
  COALESCE((SELECT bool_or(pp.qual = 'true' OR pp.with_check = 'true')
              FROM pg_policies pp
             WHERE pp.schemaname='public' AND pp.tablename=c.relname), false) AS ina_sheria_wazi
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
  AND c.relname IN ('payroll','system_expenses','budgets','payouts')
ORDER BY c.relname;

-- Unachotarajia:
--   kinga           = imewashwa kwa zote
--   ina_sheria_wazi = false kwa zote
--   payouts         → wenye_ruhusa = (hakuna)
--   zingine         → wenye_ruhusa = authenticated
