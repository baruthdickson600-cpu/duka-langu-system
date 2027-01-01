-- ============================================================
-- PHARMACY NA BARCODE
--
-- Inaongeza safu kwenye `products`. HAIGUSI data iliyopo —
-- kila safu mpya ni NULL kwa bidhaa zote zilizopo, na mfumo
-- unaendelea kama kawaida kwa maduka yasiyo ya pharmacy.
--
-- Endesha mara moja. Ikikatika, iendeshe tena — ni salama.
-- ============================================================

-- ---------- BARCODE (kwa duka lolote) ----------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS barcode text;

COMMENT ON COLUMN public.products.barcode IS
  'EAN-13/EAN-8/UPC-A. Tarakimu pekee. Inakaguliwa kwa check digit kabla ya kuhifadhiwa.';

-- Barcode isirudiwe NDANI YA DUKA MOJA.
-- Si kwa mfumo mzima: maduka mawili tofauti yanauza Panadol ile
-- ile, na kila moja lina haki ya kuihifadhi kwa barcode yake.
CREATE UNIQUE INDEX IF NOT EXISTS products_barcode_biz_idx
  ON public.products (business_id, barcode)
  WHERE barcode IS NOT NULL AND barcode <> '';

-- Kutafuta kwa scanner lazima kuwe kwa haraka — mtu yupo
-- kwenye kaunta na mstari unasubiri.
CREATE INDEX IF NOT EXISTS products_barcode_idx
  ON public.products (barcode)
  WHERE barcode IS NOT NULL AND barcode <> '';

-- ---------- DAWA (pharmacy pekee) ----------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS strength text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS dosage_form text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS requires_prescription boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_controlled boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.products.strength IS
  'Nguvu ya dawa kama ilivyoandikwa kwenye kibandiko: 500mg, 250mg/5ml.';
COMMENT ON COLUMN public.products.dosage_form IS
  'vidonge, kapsuli, sirapu, sindano, marhamu, matone, poda, mvuke.';
COMMENT ON COLUMN public.products.requires_prescription IS
  'Dawa ya agizo la daktari (POM). Mfumo unaonya, HAUZUII mauzo.';
COMMENT ON COLUMN public.products.is_controlled IS
  'Dawa inayodhibitiwa. Sheria inataka daftari lake maalum kwa miaka 5.';

-- Dawa zinazodhibitiwa ni chache kuliko zote — index ya sehemu
-- inabaki ndogo na ya haraka.
CREATE INDEX IF NOT EXISTS products_controlled_idx
  ON public.products (business_id)
  WHERE is_controlled = true;

NOTIFY pgrst, 'reload schema';

-- ---------- UKAGUZI ----------
SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='products'
      AND column_name IN ('barcode','strength','dosage_form',
                          'requires_prescription','is_controlled')) AS safu_mpya,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND tablename='products'
      AND indexname IN ('products_barcode_biz_idx','products_barcode_idx',
                        'products_controlled_idx'))                 AS index_mpya,
  (SELECT count(*) FROM public.products)                            AS bidhaa_zote,
  (SELECT count(*) FROM public.products WHERE barcode IS NOT NULL)   AS zenye_barcode;
