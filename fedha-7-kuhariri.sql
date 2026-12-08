-- ============================================================
-- DukaLangu — KUHARIRI MATUMIZI NA BAJETI, KWA USALAMA
--
-- HATARI ILIYOKUWA WAZI:
--   Matumizi ya TZS 400,000 yangeidhinishwa, kisha kiasi
--   kikabadilishwa kuwa TZS 5,000,000, na yakalipwa kwa idhini
--   ya kiasi cha zamani. Idhini ingekuwa ya kitu kingine.
--
-- SULUHISHO:
--   Kiasi kikibadilika, idhini zote zinafutwa zenyewe ndani ya
--   database. Si kwa kuomba kivinjari kifanye hivyo — kivinjari
--   kinaweza kukataa. Trigger inafanya, na haiwezi kupitwa.
--
--   Seva pia inahesabu upya kama idhini inahitajika wakati wa
--   kulipa, kwa kiasi kilichopo SASA, si kile cha wakati wa
--   kuandika.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

CREATE OR REPLACE FUNCTION public.dl_linda_idhini_matumizi()
RETURNS trigger LANGUAGE plpgsql AS $t$
BEGIN
  IF current_user IN ('service_role','postgres','supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Malipo hayaguswi na kivinjari kamwe.
  IF NEW.payout_id IS DISTINCT FROM OLD.payout_id
     OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
  THEN
    RAISE EXCEPTION 'Malipo hayawekwi hapa. Pitia mfumo.';
  END IF;

  -- Yaliyokwisha lipwa hayabadilishwi hata kidogo.
  IF OLD.hali IN ('inatumwa','imelipwa') THEN
    RAISE EXCEPTION 'Matumizi yaliyolipwa hayabadilishwi.';
  END IF;

  -- Kiasi kikibadilika, idhini inakufa. Idhini ilikuwa ya kiasi
  -- kile, si cha sasa. Hii inafanywa hapa badala ya kuzuia
  -- kuhariri, ili mhasibu aweze kurekebisha kosa — lakini
  -- waidhinishaji waulizwe tena.
  IF NEW.amount IS DISTINCT FROM OLD.amount THEN
    NEW.admin_ameidhinisha  := false;
    NEW.admin_jina          := NULL;
    NEW.admin_saa           := NULL;
    NEW.masoko_ameidhinisha := false;
    NEW.masoko_jina         := NULL;
    NEW.masoko_saa          := NULL;
    RETURN NEW;
  END IF;

  -- Kiasi hakijabadilika: idhini haiguswi na kivinjari.
  IF NEW.admin_ameidhinisha  IS DISTINCT FROM OLD.admin_ameidhinisha
     OR NEW.masoko_ameidhinisha IS DISTINCT FROM OLD.masoko_ameidhinisha
     OR NEW.admin_saa        IS DISTINCT FROM OLD.admin_saa
     OR NEW.masoko_saa       IS DISTINCT FROM OLD.masoko_saa
  THEN
    RAISE EXCEPTION 'Idhini haiwekwi hapa. Pitia mfumo wa idhini.';
  END IF;

  RETURN NEW;
END
$t$;

DROP TRIGGER IF EXISTS dl_matumizi_idhini ON public.system_expenses;
CREATE TRIGGER dl_matumizi_idhini
  BEFORE UPDATE ON public.system_expenses
  FOR EACH ROW EXECUTE FUNCTION public.dl_linda_idhini_matumizi();

-- ---------- KUFUTA MATUMIZI YASIYOLIPWA ----------
-- Rekodi ya matumizi yaliyolipwa haifutwi — pesa ilitoka.
-- Ya rasimu inaweza kufutwa ikiwa imeandikwa kwa makosa.
DROP POLICY IF EXISTS dl_matumizi_futa ON public.system_expenses;
CREATE POLICY dl_matumizi_futa ON public.system_expenses
  FOR DELETE TO authenticated
  USING (
    dl_cheo_changu() IN ('admin','accountant')
    AND payout_id IS NULL
    AND COALESCE(hali,'imeandikwa') NOT IN ('inatumwa','imelipwa')
  );
GRANT DELETE ON public.system_expenses TO authenticated;

-- ---------- BAJETI: KUHARIRI NA KUFUTA ----------
-- Bajeti ni mpango, si rekodi ya pesa iliyotoka. Inaweza
-- kurekebishwa na kufutwa.
DROP POLICY IF EXISTS dl_bajeti_futa ON public.budgets;
CREATE POLICY dl_bajeti_futa ON public.budgets
  FOR DELETE TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant'));
GRANT DELETE ON public.budgets TO authenticated;

NOTIFY pgrst, 'reload schema';

SELECT
  (SELECT count(*) FROM pg_policies WHERE schemaname='public'
     AND tablename='system_expenses' AND policyname='dl_matumizi_futa')  AS futa_matumizi,
  (SELECT count(*) FROM pg_policies WHERE schemaname='public'
     AND tablename='budgets' AND policyname='dl_bajeti_futa')            AS futa_bajeti,
  (SELECT count(*) FROM pg_trigger WHERE tgname='dl_matumizi_idhini')    AS kinga;
