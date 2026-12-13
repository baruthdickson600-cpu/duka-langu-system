-- ============================================================
-- DukaLangu — MATUMIZI YAWE NA MTIRIRIKO WA MALIPO
--
-- TATIZO:
--   Matumizi yaliandikwa (system_expenses) na pesa ikatoka
--   (payouts) bila kitu kuviunganisha. Ungeweza kuandika
--   usiyolipa, au kulipa usiyoandika — vitabu na benki
--   vikatofautiana bila mtu kugundua.
--
-- SASA:
--   Kila matumizi yana mpokeaji, njia na hali. Yaliyolipwa kwa
--   taslimu yanaandikwa kuwa yameisha. Yanayohitaji kutumwa
--   yanabaki kwenye orodha mpaka pesa itoke kweli, na
--   yanafungamanishwa na malipo kwa payout_id.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

ALTER TABLE public.system_expenses
  ADD COLUMN IF NOT EXISTS mpokeaji      text,
  ADD COLUMN IF NOT EXISTS njia          text DEFAULT 'taslimu',
  ADD COLUMN IF NOT EXISTS namba         text,
  ADD COLUMN IF NOT EXISTS bank_code     text,
  ADD COLUMN IF NOT EXISTS hali          text DEFAULT 'imeandikwa',
  ADD COLUMN IF NOT EXISTS payout_id     uuid,
  ADD COLUMN IF NOT EXISTS paid_at       timestamptz,
  ADD COLUMN IF NOT EXISTS pay_error     text,
  ADD COLUMN IF NOT EXISTS created_by_id uuid;

-- Malipo moja tu kwa kila matumizi — hata ukibonyeza mara kumi.
CREATE UNIQUE INDEX IF NOT EXISTS matumizi_payout_mara_moja
  ON public.system_expenses (payout_id) WHERE payout_id IS NOT NULL;

-- Rekodi za zamani hazikuwa na hali. Zote zilikuwa zimeshalipwa
-- kwa mkono, kwa hiyo hazipaswi kuonekana kama deni jipya.
UPDATE public.system_expenses
   SET hali = 'imelipwa', njia = COALESCE(njia, 'taslimu')
 WHERE hali IS NULL OR hali = 'imeandikwa';

GRANT ALL ON public.system_expenses TO service_role;

NOTIFY pgrst, 'reload schema';

SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='system_expenses'
      AND column_name IN ('mpokeaji','njia','namba','bank_code','hali','payout_id')) AS safu_mpya,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND indexname='matumizi_payout_mara_moja') AS kinga_ya_malipo,
  (SELECT count(*) FROM public.system_expenses WHERE hali='imelipwa') AS rekodi_za_zamani;
