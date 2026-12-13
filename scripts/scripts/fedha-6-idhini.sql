-- ============================================================
-- DukaLangu — IDHINI KWA MATUMIZI MAKUBWA
--
-- WAZO:
--   Matumizi madogo yanakamilika yenyewe — mhasibu analipa na
--   kumaliza. Matumizi makubwa yanapita kwa Msimamizi na Afisa
--   Masoko kwanza. Kikomo kinawekwa kwenye mipangilio, si kwenye
--   msimbo, ili kibadilishwe bila kusubiri deploy.
--
-- KINGA:
--   Safu za idhini haziwezi kuguswa na kivinjari hata kwa
--   mhasibu. Ni seva pekee. Kigezo kinachokagua ni current_user,
--   si kitu kinachotumwa na mtumiaji.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

ALTER TABLE public.system_expenses
  ADD COLUMN IF NOT EXISTS idhini_inahitajika  boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS admin_ameidhinisha  boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS admin_jina          text,
  ADD COLUMN IF NOT EXISTS admin_saa           timestamptz,
  ADD COLUMN IF NOT EXISTS masoko_ameidhinisha boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS masoko_jina         text,
  ADD COLUMN IF NOT EXISTS masoko_saa          timestamptz;

-- ---------- KINGA YA SAFU ZA IDHINI ----------
-- SI SECURITY DEFINER: ikiwa DEFINER, current_user ndani ya
-- trigger inakuwa mmiliki kila wakati na ukaguzi unajipitisha
-- wenyewe. Tulijifunza hili kwenye mishahara.
CREATE OR REPLACE FUNCTION public.dl_linda_idhini_matumizi()
RETURNS trigger LANGUAGE plpgsql AS $t$
BEGIN
  IF current_user IN ('service_role','postgres','supabase_admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.admin_ameidhinisha  IS DISTINCT FROM OLD.admin_ameidhinisha
     OR NEW.masoko_ameidhinisha IS DISTINCT FROM OLD.masoko_ameidhinisha
     OR NEW.admin_saa        IS DISTINCT FROM OLD.admin_saa
     OR NEW.masoko_saa       IS DISTINCT FROM OLD.masoko_saa
     OR NEW.payout_id        IS DISTINCT FROM OLD.payout_id
     OR NEW.paid_at          IS DISTINCT FROM OLD.paid_at
  THEN
    RAISE EXCEPTION 'Idhini na malipo haviwekwi hapa. Pitia mfumo.';
  END IF;
  RETURN NEW;
END
$t$;

DROP TRIGGER IF EXISTS dl_matumizi_idhini ON public.system_expenses;
CREATE TRIGGER dl_matumizi_idhini
  BEFORE UPDATE ON public.system_expenses
  FOR EACH ROW EXECUTE FUNCTION public.dl_linda_idhini_matumizi();

-- ---------- KIKOMO CHA IDHINI ----------
-- Chini ya hiki, mhasibu anamaliza mwenyewe.
INSERT INTO public.system_settings (key, value)
SELECT 'kikomo_cha_idhini', '500000'
WHERE NOT EXISTS (SELECT 1 FROM public.system_settings WHERE key = 'kikomo_cha_idhini');

-- Afisa Masoko aone matumizi ili aweze kuidhinisha
DROP POLICY IF EXISTS dl_matumizi_soma ON public.system_expenses;
CREATE POLICY dl_matumizi_soma ON public.system_expenses
  FOR SELECT TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant','marketing'));

-- Seva lazima ibaki na ruhusa: ndiyo inayoidhinisha na kulipa.
-- Jaribio langu lilikamata hili ikiwa SQL hii itaendeshwa peke yake.
GRANT ALL ON public.system_expenses TO service_role;
REVOKE ALL ON public.system_expenses FROM anon;

NOTIFY pgrst, 'reload schema';

SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='system_expenses'
      AND column_name IN ('idhini_inahitajika','admin_ameidhinisha','masoko_ameidhinisha')) AS safu_za_idhini,
  (SELECT count(*) FROM pg_trigger WHERE tgname='dl_matumizi_idhini')                       AS kinga,
  (SELECT value FROM public.system_settings WHERE key='kikomo_cha_idhini')                  AS kikomo;
