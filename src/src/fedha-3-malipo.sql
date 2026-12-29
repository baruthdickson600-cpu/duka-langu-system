-- ============================================================
-- DukaLangu — FEDHA HATUA 3: KINGA YA payment_requests
--
-- HALI ILIYOKUTWA (sheria 8):
--   payment_requests_all  ALL     true/true   ← inafungua kila kitu
--   pr_del                DELETE  true
--   pr_write              INSERT  true
--   pr_read               SELECT  true
--   pr_edit               UPDATE  true
--   Payment requests insert/read/update       ← hizi ni sahihi
--
--   Sheria za RLS zinaunganishwa kwa "AU". Kwa hiyo sheria moja
--   inayosema `true` inazifuta nguvu zote za zile sahihi. Hapa
--   kulikuwa na tano kati ya nane.
--
-- NILICHOHAKIKI KWENYE MSIMBO KABLA YA KUANDIKA:
--   · Mhasibu ANAIDHINISHA, ANAKATAA na ANAWEKA ALAMA malipo
--     (AccountantPages 302, 303, 310) — hakuna sheria iliyokuwa
--     inamtaja hata mara moja. Angezuiwa.
--   · Admin ANAINGIZA mapato kwa mkono (quickExtend) — sheria
--     ya INSERT ilikuwa ya business_id pekee. Angezuiwa.
--   · Admin ANAFUTA akaunti ya mteja pamoja na maombi yake
--     (deleteAllCustomerData) — hakukuwa na sheria sahihi ya
--     DELETE hata moja.
--   · Mmiliki wa duka HAHITAJI kubadilisha ombi lake baada ya
--     kulituma. Sheria ya zamani ilimruhusu — maana yake
--     angeweza kujiwekea status='approved' na kujipa token bure.
--     Hilo limefungwa.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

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

-- ---------- 1. BIASHARA ZANGU ----------
-- Njia mbili kwa makusudi: safu ya users, NA umiliki wa biashara.
-- Wakati wa kujisajili, business_id inawekwa kwenye users baada ya
-- biashara kuundwa. Hatua hiyo ikishindikana kwa sababu yoyote,
-- njia ya pili inamnusuru mteja asishindwe kulipa kabisa.
CREATE OR REPLACE FUNCTION dl_biashara_zangu()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $f$
  SELECT business_id FROM users
   WHERE id = auth.uid() AND business_id IS NOT NULL
  UNION
  SELECT id FROM businesses WHERE owner_id = auth.uid()
$f$;
GRANT EXECUTE ON FUNCTION dl_biashara_zangu() TO authenticated, service_role;

-- ---------- 2. ONDOA SHERIA ZOTE ZILIZOPO ----------
DO $futa$
DECLARE r record;
BEGIN
  FOR r IN SELECT policyname FROM pg_policies
            WHERE schemaname = 'public' AND tablename = 'payment_requests'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.payment_requests', r.policyname);
    RAISE NOTICE 'Imeondolewa: %', r.policyname;
  END LOOP;
END
$futa$;

-- ---------- 3. SHERIA MPYA ----------
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

-- KUSOMA: msimamizi na mhasibu wanaona yote; mteja anaona ya kwake.
CREATE POLICY dl_pr_soma ON public.payment_requests
  FOR SELECT TO authenticated
  USING (
    dl_cheo_changu() IN ('admin','accountant')
    OR business_id IN (SELECT dl_biashara_zangu())
  );

-- KUTUMA OMBI: mteja kwa biashara yake; msimamizi anaingiza mapato
-- kwa mkono (quickExtend).
CREATE POLICY dl_pr_tuma ON public.payment_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    dl_cheo_changu() = 'admin'
    OR business_id IN (SELECT dl_biashara_zangu())
  );

-- KUIDHINISHA / KUKATAA / KUWEKA ALAMA: msimamizi na mhasibu PEKEE.
-- Mteja hajumuishwi kwa makusudi — angejiidhinishia.
CREATE POLICY dl_pr_amua ON public.payment_requests
  FOR UPDATE TO authenticated
  USING      (dl_cheo_changu() IN ('admin','accountant'))
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

-- KUFUTA: msimamizi pekee (kufuta akaunti ya mteja).
CREATE POLICY dl_pr_futa ON public.payment_requests
  FOR DELETE TO authenticated
  USING (dl_cheo_changu() = 'admin');

-- ---------- 4. RUHUSA ----------
REVOKE ALL ON public.payment_requests FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.payment_requests FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_requests TO authenticated;
GRANT ALL ON public.payment_requests TO service_role;

-- ---------- 5. THIBITISHA ----------
SELECT
  policyname AS sheria,
  cmd        AS tendo,
  COALESCE(qual = 'true', false)       AS kusoma_wazi,
  COALESCE(with_check = 'true', false) AS kuandika_wazi
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'payment_requests'
ORDER BY cmd, policyname;

-- Unachotarajia: sheria 4 pekee, na `wazi` zote ni false.
