-- ============================================================
-- DukaLangu — RUHUSU MALIPO YA NYONGEZA KWA MWEZI MMOJA
--
-- TATIZO:
--   Index ya kipekee (run_id, user_id) ilizuia mtu kuwekwa mara
--   mbili kwenye mzunguko mmoja. Ilikuwa sahihi kwa kuzuia makosa,
--   lakini inazuia pia hali halisi: mtu kulipwa sehemu leo na
--   salio lake baadaye mwezi uleule.
--
-- SULUHISHO:
--   Safu inapata namba ya mlolongo. Mtu anaweza kuwa na malipo
--   zaidi ya moja kwa mwezi, lakini kila moja ni safu yake yenye
--   kumbukumbu yake.
--
-- KINGA HAIJAONDOLEWA:
--   Kinga halisi ya kulipa mara mbili ni payout_id — index ya
--   kipekee kwenye kila safu, pamoja na kudai safu kabla ya
--   kutuma. Hiyo haijaguswa. Ukurasa pia hauruhusu kumwongeza
--   mtu mwenye malipo ambayo BADO hayajatoka.
-- ============================================================

ALTER TABLE public.payroll
  ADD COLUMN IF NOT EXISTS mlolongo integer DEFAULT 1;

DROP INDEX IF EXISTS payroll_mtu_mara_moja;

CREATE UNIQUE INDEX IF NOT EXISTS payroll_mtu_mara_moja
  ON public.payroll (run_id, user_id, mlolongo)
  WHERE run_id IS NOT NULL AND user_id IS NOT NULL;

NOTIFY pgrst, 'reload schema';

SELECT
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND indexname='payroll_mtu_mara_moja')  AS kinga_ya_mlolongo,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND indexname='payroll_payout_mara_moja') AS kinga_ya_kulipa_mara_mbili,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='payroll' AND column_name='mlolongo') AS safu_ya_mlolongo;

-- ============================================================
-- NJIA YA MALIPO: SIMU AU BENKI
-- Kila mfanyakazi anachagua. Chaguo linabaki kwenye safu yake
-- na linanakiliwa mwezi unaofuata.
-- ============================================================
ALTER TABLE public.payroll
  ADD COLUMN IF NOT EXISTS njia             text DEFAULT 'mobile',
  ADD COLUMN IF NOT EXISTS bank_code        text,
  ADD COLUMN IF NOT EXISTS namba_ya_akaunti text;

NOTIFY pgrst, 'reload schema';

SELECT string_agg(column_name, ', ' ORDER BY column_name) AS safu_mpya
FROM information_schema.columns
WHERE table_schema='public' AND table_name='payroll'
  AND column_name IN ('mlolongo','njia','bank_code','namba_ya_akaunti');
