-- ============================================================
-- MTEJA-DUKA (mnunuzi wa jumla)
--
-- Pharmacy inauza kwa watu NA kwa maduka mengine. Mteja
-- anayewekwa alama ya 'duka' anapata bei ya jumla yenyewe.
--
-- Pia inawasha bei ya jumla kwa pharmacy zote zilizopo.
--
-- Endesha mara moja. Ikikatika, iendeshe tena — ni salama.
-- ============================================================

-- ---------- AINA YA MTEJA ----------
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS customer_type text NOT NULL DEFAULT 'mtu';

-- Wateja wote waliopo ni watu binafsi mpaka mmiliki abadilishe.
-- DEFAULT hapo juu inawafanya hivyo bila kugusa data.

ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_type_check;
ALTER TABLE public.customers
  ADD CONSTRAINT customers_type_check CHECK (customer_type IN ('mtu','duka'));

COMMENT ON COLUMN public.customers.customer_type IS
  'mtu = mnunuzi wa kawaida (rejareja). duka = biashara nyingine (jumla otomatiki).';

-- Namba ya leseni ya duka linalonunua. Kwa pharmacy, kumbukumbu
-- za mauzo ya jumla ya dawa zinahitaji kujua uliyemuuzia.
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS license_no text;

COMMENT ON COLUMN public.customers.license_no IS
  'Namba ya leseni ya duka linalonunua kwa jumla. Si lazima.';

-- Kuchuja maduka kwa haraka kwenye ripoti za jumla.
CREATE INDEX IF NOT EXISTS customers_duka_idx
  ON public.customers (business_id)
  WHERE customer_type = 'duka';

-- ---------- PHARMACY INAPATA JUMLA ----------
-- Pharmacy inauza jumla kwa asili ya kazi yake. Zilizojisajili
-- tayari hazipaswi kusubiri mtu awashie kwa mkono.
UPDATE public.businesses
   SET wholesale_enabled = true
 WHERE business_type = 'pharmacy'
   AND wholesale_enabled IS DISTINCT FROM true;

NOTIFY pgrst, 'reload schema';

-- ---------- UKAGUZI ----------
SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='customers'
      AND column_name IN ('customer_type','license_no'))          AS safu_mpya,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND indexname='customers_duka_idx')  AS index_ipo,
  (SELECT count(*) FROM public.customers)                          AS wateja_wote,
  (SELECT count(*) FROM public.customers WHERE customer_type='duka') AS maduka,
  (SELECT count(*) FROM public.businesses WHERE business_type='pharmacy') AS pharmacy_zote,
  (SELECT count(*) FROM public.businesses
    WHERE business_type='pharmacy' AND wholesale_enabled=true)      AS pharmacy_zenye_jumla;
