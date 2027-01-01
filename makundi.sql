-- ============================================================
-- MAKUNDI YA BIDHAA (product_batches)
--
-- KWA NINI JEDWALI, SI SAFU KWENYE `products`:
--   Paracetamol ile ile inaingia mara nyingi. Kundi la Machi
--   linaisha Juni 2028; la Julai linaisha Desemba 2029. Zote ni
--   bidhaa MOJA. Safu moja ya `expiry_date` haiwezi kuwakilisha
--   zote — na TMDA inahitaji namba ya batch kwa kurudisha dawa
--   sokoni.
--
-- MAKUNDI NI NYONGEZA, SI BADALA:
--   `products.quantity` inabaki kuwa jumla rasmi ya stock.
--   Jedwali hili linaeleza jumla hiyo imekaaje. Duka
--   lisilotumia makundi halibadiliki hata kidogo.
--
-- ENDESHA MARA MOJA. Ikikatika, iendeshe tena — kila hatua ina
-- IF NOT EXISTS.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.product_batches (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid NOT NULL,
  product_id   uuid NOT NULL,
  branch_id    uuid,

  batch_no     text,               -- namba ya kundi kutoka kwa mtengenezaji
  expiry_date  date,               -- NULL = hatujui (si "haina mwisho")
  quantity     numeric NOT NULL DEFAULT 0,
  buy_price    numeric,            -- bei ya kundi HILI, inaweza kutofautiana
  manufacturer text,
  supplier     text,
  note         text,

  received_at  timestamptz NOT NULL DEFAULT now(),
  created_by   uuid,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE  public.product_batches IS
  'Makundi ya bidhaa yenye tarehe ya kuisha na namba ya batch. Nyongeza juu ya products.quantity.';
COMMENT ON COLUMN public.product_batches.expiry_date IS
  'NULL inamaanisha hatujui tarehe — SI kwamba haiishi.';
COMMENT ON COLUMN public.product_batches.quantity IS
  'Kiasi kilichobaki kwenye kundi hili. Mauzo yanapunguza kwa FEFO.';

-- Kiasi hasi si stock — ni kosa.
ALTER TABLE public.product_batches DROP CONSTRAINT IF EXISTS product_batches_quantity_check;
ALTER TABLE public.product_batches
  ADD CONSTRAINT product_batches_quantity_check CHECK (quantity >= 0);

-- ---------- INDEX ----------
-- Swali la kawaida: "makundi ya bidhaa hii, linaloisha kwanza".
CREATE INDEX IF NOT EXISTS product_batches_fefo_idx
  ON public.product_batches (product_id, expiry_date NULLS LAST)
  WHERE quantity > 0;

-- Swali la pili: "bidhaa zinazoisha kwenye duka hili".
CREATE INDEX IF NOT EXISTS product_batches_biz_expiry_idx
  ON public.product_batches (business_id, expiry_date)
  WHERE quantity > 0 AND expiry_date IS NOT NULL;

-- Kundi moja kwa bidhaa: namba ile ile isirudiwe kwa bahati mbaya.
CREATE UNIQUE INDEX IF NOT EXISTS product_batches_no_idx
  ON public.product_batches (product_id, batch_no)
  WHERE batch_no IS NOT NULL AND batch_no <> '';

-- ---------- updated_at ----------
CREATE OR REPLACE FUNCTION public.dl_gusa_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS product_batches_updated_at ON public.product_batches;
CREATE TRIGGER product_batches_updated_at
  BEFORE UPDATE ON public.product_batches
  FOR EACH ROW EXECUTE FUNCTION public.dl_gusa_updated_at();

-- ---------- ULINZI (RLS) ----------
-- Duka lisione makundi ya duka lingine.
--
-- KWA NINI FUNCTION, SI SUBQUERY MOJA KWA MOJA:
--   Sheria ya RLS inaendeshwa kwa ruhusa za anayeuliza. Subquery
--   inayogusa `businesses` moja kwa moja inashindwa kwa mtumiaji
--   asiye na SELECT kwenye jedwali hilo — na kosa linaonekana kama
--   "permission denied for table businesses", ambalo halielezi
--   chochote. SECURITY DEFINER inaondoa utegemezi huo.
CREATE OR REPLACE FUNCTION public.dl_maduka_yangu()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.id FROM public.businesses b WHERE b.owner_id = auth.uid()
  UNION
  SELECT u.business_id FROM public.users u
   WHERE u.id = auth.uid() AND u.business_id IS NOT NULL
$$;

REVOKE ALL ON FUNCTION public.dl_maduka_yangu() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dl_maduka_yangu() FROM anon;
GRANT EXECUTE ON FUNCTION public.dl_maduka_yangu() TO authenticated;
GRANT EXECUTE ON FUNCTION public.dl_maduka_yangu() TO service_role;

ALTER TABLE public.product_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_batches_biz ON public.product_batches;
CREATE POLICY product_batches_biz ON public.product_batches
  FOR ALL TO authenticated
  USING      (business_id IN (SELECT public.dl_maduka_yangu()))
  WITH CHECK (business_id IN (SELECT public.dl_maduka_yangu()));

-- anon haiguswi kabisa: ufunguo wa anon upo kwenye kivinjari
-- cha kila mtu duniani.
REVOKE ALL ON public.product_batches FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_batches TO authenticated;
GRANT ALL ON public.product_batches TO service_role;

NOTIFY pgrst, 'reload schema';

-- ---------- UKAGUZI ----------
SELECT
  (SELECT count(*) FROM information_schema.tables
    WHERE table_schema='public' AND table_name='product_batches')      AS jedwali_lipo,
  (SELECT count(*) FROM pg_indexes
    WHERE schemaname='public' AND tablename='product_batches')         AS index_zipo,
  (SELECT relrowsecurity FROM pg_class
    WHERE oid='public.product_batches'::regclass)                      AS rls_imewashwa,
  (SELECT count(*) FROM pg_policies
    WHERE schemaname='public' AND tablename='product_batches')         AS sheria_zipo,
  (SELECT has_table_privilege('anon','public.product_batches','SELECT')) AS anon_inaweza,
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname='dl_maduka_yangu')          AS kinga_ipo,
  (SELECT count(*) FROM public.product_batches)                        AS makundi_yaliyopo;
-- Unachotegemea:
--   jedwali_lipo = 1, index_zipo = 4, rls_imewashwa = true,
--   sheria_zipo = 1, anon_inaweza = FALSE, kinga_ipo = 1,
--   makundi_yaliyopo = 0
