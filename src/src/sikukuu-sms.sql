-- ============================================================
-- DukaLangu — SMS ZA MSIMU WA SIKUKUU KWA WATEJA
--
-- Ujumbe nne kwa msimu mzima: tar 10, 15, 24 na 31 Desemba.
--
-- KUJITOA:
--   Mfumo hauna njia ya kupokea SMS za kurudi, kwa hiyo
--   "Jibu ACHA" ingekuwa ahadi isiyotimizwa. Badala yake kuna
--   swichi kwenye akaunti ya mteja, na ujumbe unamwambia hivyo.
--
-- KUZUIA KURUDIA:
--   Kila kampeni inaandikwa kwenye kumbukumbu yenye index ya
--   kipekee. Cron ikiendeshwa mara mbili siku moja, mteja
--   hapokei SMS mbili. Kinga iko kwenye DATABASE, si kwenye
--   msimbo.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

-- ---------- 1. SWICHI YA MTEJA ----------
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS sms_matangazo boolean DEFAULT true;

-- ---------- 2. SWICHI KUU ----------
INSERT INTO public.system_settings (key, value)
SELECT 'sms_sikukuu', 'washa'
WHERE NOT EXISTS (SELECT 1 FROM public.system_settings WHERE key = 'sms_sikukuu');

-- ---------- 3. KUMBUKUMBU YA KAMPENI ----------
CREATE TABLE IF NOT EXISTS public.sms_kampeni_log (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  kampeni     text NOT NULL,
  mwaka       integer NOT NULL,
  simu        text,
  imetumwa    boolean DEFAULT true,
  kosa        text,
  saa         timestamptz DEFAULT now()
);

-- Mteja mmoja, kampeni moja, mwaka mmoja — mara MOJA.
CREATE UNIQUE INDEX IF NOT EXISTS sms_kampeni_mara_moja
  ON public.sms_kampeni_log (business_id, kampeni, mwaka);

ALTER TABLE public.sms_kampeni_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sms_kampeni_log FROM anon, authenticated;
GRANT ALL ON public.sms_kampeni_log TO service_role;

-- Msimamizi na mhasibu waone kilichotumwa
DROP POLICY IF EXISTS dl_kampeni_soma ON public.sms_kampeni_log;
CREATE POLICY dl_kampeni_soma ON public.sms_kampeni_log
  FOR SELECT TO authenticated
  USING (dl_cheo_changu() IN ('admin','accountant','marketing'));
GRANT SELECT ON public.sms_kampeni_log TO authenticated;

-- ---------- 4. MAUZO YA MWAKA KWA KILA BIASHARA ----------
-- Inahesabiwa na database, si kwa kusoma safu zote kwenye
-- kivinjari. Mauzo ya mwaka mzima ya wateja wote ni mamilioni
-- ya safu — kuzileta zote kungevunja kila kitu.
CREATE OR REPLACE FUNCTION public.dl_mauzo_ya_mwaka(p_mwaka integer)
RETURNS TABLE (business_id uuid, jumla numeric, risiti bigint)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $f$
  SELECT s.business_id,
         COALESCE(SUM(s.total), 0)::numeric AS jumla,
         COUNT(*)::bigint                   AS risiti
    FROM sales s
   WHERE s.created_at >= make_date(p_mwaka, 1, 1)
     AND s.created_at <  make_date(p_mwaka + 1, 1, 1)
     AND s.business_id IS NOT NULL
   GROUP BY s.business_id
$f$;
GRANT EXECUTE ON FUNCTION public.dl_mauzo_ya_mwaka(integer) TO service_role;

NOTIFY pgrst, 'reload schema';

-- ---------- 5. THIBITISHA ----------
SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='businesses'
      AND column_name='sms_matangazo')                                  AS swichi_ya_mteja,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND indexname='sms_kampeni_mara_moja')    AS kinga_ya_kurudia,
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace nsp ON nsp.oid=p.pronamespace
    WHERE nsp.nspname='public' AND p.proname='dl_mauzo_ya_mwaka')       AS hesabu_ya_mauzo,
  (SELECT value FROM public.system_settings WHERE key='sms_sikukuu')    AS swichi_kuu;
