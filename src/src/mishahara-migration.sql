-- ============================================================
-- DukaLangu — MISHAHARA: MZUNGUKO, IDHINI MAPEMA, MALIPO KWA SIMU
--
-- KINACHOBADILIKA:
--   1. Mshahara unaunganishwa na MFANYAKAZI HALISI (user_id),
--      si jina la kuandikwa kwa mkono. Namba ya simu inatoka
--      kwenye wasifu wake.
--   2. Mishahara inapangwa kwa MZUNGUKO wa mwezi (payroll_runs)
--      wenye tarehe moja ya kulipa kwa wote.
--   3. Admin na Afisa Masoko wanaidhinisha MAPEMA. Tarehe
--      ikifika, seva inatuma tu kilichoidhinishwa.
--
-- KINGA DHIDI YA KULIPA MARA MBILI (muhimu zaidi):
--   · Mzunguko mmoja tu kwa mwezi        (UNIQUE mwezi)
--   · Mfanyakazi mmoja mara moja kwa mzunguko (UNIQUE run_id,user_id)
--   · Malipo (payout) moja tu kwa kila safu (UNIQUE payout_id)
--   Hizi ni kinga za DATABASE, si za msimbo. Hata cron
--   ikiendeshwa mara kumi usiku mmoja, haiwezi kulipa mara mbili.
--
-- KINGA YA IDHINI:
--   Safu za idhini haziwezi kubadilishwa na kivinjari hata kidogo.
--   Ni seva pekee (service_role). Kigezo kinachokagua ni
--   current_user — si kitu kinachotumwa na mtumiaji.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

DO $hakiki$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
                  WHERE n.nspname='public' AND p.proname='dl_cheo_changu') THEN
    RAISE EXCEPTION 'dl_cheo_changu() haipo. Endesha madeni-migration.sql kwanza.';
  END IF;
END
$hakiki$;

-- ---------- 1. MZUNGUKO WA MWEZI ----------
CREATE TABLE IF NOT EXISTS public.payroll_runs (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mwezi               text        NOT NULL,          -- 'YYYY-MM'
  tarehe_ya_kulipa    date        NOT NULL,
  hali                text        NOT NULL DEFAULT 'rasimu',
  jumla               numeric     NOT NULL DEFAULT 0,
  idadi               integer     NOT NULL DEFAULT 0,
  admin_ameidhinisha    boolean DEFAULT false,
  admin_jina            text,
  admin_saa             timestamptz,
  masoko_ameidhinisha   boolean DEFAULT false,
  masoko_jina           text,
  masoko_saa            timestamptz,
  imeandaliwa_na      uuid,
  imeandaliwa_saa     timestamptz DEFAULT now(),
  imetumwa_saa        timestamptz,
  maelezo             text,
  CONSTRAINT payroll_runs_hali_sahihi CHECK (
    hali IN ('rasimu','inasubiri_idhini','imeidhinishwa','inatumwa','imelipwa','imeghairiwa')
  )
);

-- Mzunguko mmoja tu kwa mwezi
CREATE UNIQUE INDEX IF NOT EXISTS payroll_runs_mwezi_moja
  ON public.payroll_runs (mwezi);

-- ---------- 2. UNGANISHA payroll NA MFANYAKAZI HALISI ----------
ALTER TABLE public.payroll
  ADD COLUMN IF NOT EXISTS phone       text,
  ADD COLUMN IF NOT EXISTS net_pay     numeric,
  ADD COLUMN IF NOT EXISTS month       text,
  ADD COLUMN IF NOT EXISTS status      text DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS run_id      uuid,
  ADD COLUMN IF NOT EXISTS user_id     uuid,
  ADD COLUMN IF NOT EXISTS payout_id   uuid,
  ADD COLUMN IF NOT EXISTS pay_status  text DEFAULT 'inasubiri',
  ADD COLUMN IF NOT EXISTS pay_error   text,
  ADD COLUMN IF NOT EXISTS paid_at     timestamptz,
  ADD COLUMN IF NOT EXISTS jina_halisi text;

DO $fk$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='payroll_run_fk') THEN
    ALTER TABLE public.payroll
      ADD CONSTRAINT payroll_run_fk FOREIGN KEY (run_id)
      REFERENCES public.payroll_runs(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='payroll_user_fk') THEN
    ALTER TABLE public.payroll
      ADD CONSTRAINT payroll_user_fk FOREIGN KEY (user_id)
      REFERENCES public.users(id) ON DELETE SET NULL;
  END IF;
END
$fk$;

-- Mfanyakazi mmoja mara MOJA tu kwa mzunguko
CREATE UNIQUE INDEX IF NOT EXISTS payroll_mtu_mara_moja
  ON public.payroll (run_id, user_id)
  WHERE run_id IS NOT NULL AND user_id IS NOT NULL;

-- Malipo moja tu kwa kila safu — hata cron ikirudiwa
CREATE UNIQUE INDEX IF NOT EXISTS payroll_payout_mara_moja
  ON public.payroll (payout_id)
  WHERE payout_id IS NOT NULL;

-- ---------- 3. DENI LILILOBAKI LA MFANYAKAZI ----------
-- Kwa makato ya kiotomatiki. Inasoma madeni na malipo yake.
CREATE OR REPLACE FUNCTION public.dl_deni_lililobaki(p_user uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $f$
  SELECT COALESCE(SUM(GREATEST(0, d.amount - COALESCE(l.kiasi, 0))), 0)
    FROM staff_debts d
    LEFT JOIN (
      SELECT debt_id, SUM(amount) AS kiasi
        FROM staff_debt_payments
       WHERE status = 'paid'
       GROUP BY debt_id
    ) l ON l.debt_id = d.id
   WHERE d.user_id = p_user
     AND COALESCE(d.status, '') <> 'cancelled'
$f$;
GRANT EXECUTE ON FUNCTION public.dl_deni_lililobaki(uuid) TO authenticated, service_role;

-- ---------- 4. LINDA SAFU ZA IDHINI ----------
-- Idhini haiwezi kuwekwa na kivinjari hata kwa mhasibu au admin.
-- Ni seva pekee. Hivi ndivyo tunavyozuia mtu kujiidhinishia
-- mshahara kwa kubadilisha ombi analolituma.
-- SI SECURITY DEFINER kwa makusudi. Ikiwa DEFINER, current_user
-- ndani ya trigger inakuwa mmiliki (postgres) kila wakati, na
-- ukaguzi unajipitisha wenyewe — kivinjari kingeweza kuidhinisha.
-- Jaribio langu lilikamata hilo.
CREATE OR REPLACE FUNCTION public.dl_linda_idhini()
RETURNS trigger LANGUAGE plpgsql AS $t$
BEGIN
  IF current_user IN ('service_role','postgres','supabase_admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.admin_ameidhinisha  IS DISTINCT FROM OLD.admin_ameidhinisha
     OR NEW.masoko_ameidhinisha IS DISTINCT FROM OLD.masoko_ameidhinisha
     OR NEW.admin_saa        IS DISTINCT FROM OLD.admin_saa
     OR NEW.masoko_saa       IS DISTINCT FROM OLD.masoko_saa
     OR NEW.imetumwa_saa     IS DISTINCT FROM OLD.imetumwa_saa
  THEN
    RAISE EXCEPTION 'Idhini haiwekwi hapa. Pitia mfumo wa idhini.';
  END IF;
  RETURN NEW;
END
$t$;

DROP TRIGGER IF EXISTS dl_payroll_runs_idhini ON public.payroll_runs;
CREATE TRIGGER dl_payroll_runs_idhini
  BEFORE UPDATE ON public.payroll_runs
  FOR EACH ROW EXECUTE FUNCTION public.dl_linda_idhini();

-- ---------- 5. KINGA (RLS) ----------
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;

DO $futa$
DECLARE r record;
BEGIN
  FOR r IN SELECT policyname FROM pg_policies
            WHERE schemaname='public' AND tablename IN ('payroll_runs')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.payroll_runs', r.policyname);
  END LOOP;
END
$futa$;

CREATE POLICY dl_mzunguko_soma ON public.payroll_runs
  FOR SELECT TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant','marketing'));

CREATE POLICY dl_mzunguko_andaa ON public.payroll_runs
  FOR INSERT TO authenticated
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

CREATE POLICY dl_mzunguko_hariri ON public.payroll_runs
  FOR UPDATE TO authenticated
  USING      (dl_cheo_changu() IN ('admin','accountant'))
  WITH CHECK (dl_cheo_changu() IN ('admin','accountant'));

REVOKE ALL ON public.payroll_runs FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.payroll_runs TO authenticated;
GRANT ALL ON public.payroll_runs TO service_role;

-- payroll: mfanyakazi aone mshahara WAKE pia
DROP POLICY IF EXISTS dl_payroll_soma ON public.payroll;
CREATE POLICY dl_payroll_soma ON public.payroll
  FOR SELECT TO authenticated
  USING (
    dl_cheo_changu() IN ('admin','accountant')
    OR user_id = auth.uid()
  );

-- ---------- 6. TAREHE YA KAWAIDA YA MSHAHARA ----------
INSERT INTO public.system_settings (key, value)
SELECT 'siku_ya_mshahara', '28'
WHERE NOT EXISTS (SELECT 1 FROM public.system_settings WHERE key = 'siku_ya_mshahara');

-- Supabase inahifadhi ramani ya jedwali kwenye kumbukumbu. Bila
-- hii, inaweza kuendelea kusema safu mpya haipo kwa sekunde kadhaa.
NOTIFY pgrst, 'reload schema';

-- ---------- 7. THIBITISHA ----------
SELECT
  'payroll_runs' AS jedwali,
  (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='payroll_runs') AS sheria,
  (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname='payroll_runs_mwezi_moja') AS kinga_mwezi,
  (SELECT count(*) FROM pg_trigger WHERE tgname='dl_payroll_runs_idhini') AS kinga_ya_idhini
UNION ALL
SELECT
  'payroll',
  (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='payroll'),
  (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname='payroll_mtu_mara_moja'),
  (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname='payroll_payout_mara_moja');
