-- ============================================================
-- OFA YA MWAKA MPYA 2027 — SIKU 5 ZA ZAWADI
--
-- Mteja anayebonyeza "Ingia kwenye duka langu" kwenye skrini ya
-- 2027 anapata siku 5 ZINAZOONGEZWA juu ya alizolipia, si
-- kuzibadilisha.
--
-- KWA NINI NI FUNCTION, SI UPDATE YA KAWAIDA:
--   Mtu akibonyeza mara mbili haraka (au akafungua madirisha
--   mawili), maombi mawili yangefika kwa pamoja, yote yakasoma
--   "bado hajachukua", na akapata siku 10. Hapa kusoma na
--   kuandika ni sentensi MOJA yenye masharti — Postgres
--   inahakikisha ni mmoja tu anayeshinda.
--
-- KWA NINI SI RPC YA ANON:
--   Inaweza kuitwa na service_role pekee (seva). Kivinjari
--   hakiwezi kuiita moja kwa moja.
--
-- ENDESHA MARA MOJA. Ikikatika katikati, iendeshe tena —
-- kila hatua ina IF NOT EXISTS.
-- ============================================================

-- ---------- 1. ALAMA YA ALIYECHUKUA ----------
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS ofa_2027_at timestamptz;

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS ofa_2027_sms text;

COMMENT ON COLUMN public.businesses.ofa_2027_at IS
  'Lini biashara hii ilichukua ofa ya siku 5 ya mwaka 2027. NULL = bado.';
COMMENT ON COLUMN public.businesses.ofa_2027_sms IS
  'SMS ya zawadi ilifikaje: imetumwa / hana-simu / imeshindikana.';

-- Ukurasa wa admin unachuja kwa safu hii. Maduka ni machache,
-- lakini index inagharimu bure na inaondoa skana ya jedwali zima.
CREATE INDEX IF NOT EXISTS businesses_ofa_2027_idx
  ON public.businesses (ofa_2027_at DESC)
  WHERE ofa_2027_at IS NOT NULL;

-- ---------- 2. FUNCTION YA KUTOA OFA ----------
DROP FUNCTION IF EXISTS public.dl_ofa_2027(uuid);

CREATE FUNCTION public.dl_ofa_2027(p_business uuid)
RETURNS TABLE (
  imetolewa  boolean,
  sababu     text,
  mwisho     timestamptz,
  siku_zote  integer,
  simu       text,
  jina       text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
BEGIN
  -- Sentensi MOJA: kusoma, kuhesabu na kuandika kwa pamoja.
  -- Sharti `ofa_2027_at IS NULL` ndilo linalozuia mara ya pili.
  UPDATE public.businesses b
     SET ofa_2027_at  = now(),
         token_active = true,
         is_suspended = false,
         token_expiry = GREATEST(
             -- Mahali tunapoanzia: mwisho wa sasa, au leo kama
             -- umeshapita. Hivi ndivyo siku zinavyoongezeka
             -- JUU ya alizolipia badala ya kuzifuta.
             COALESCE(
               CASE WHEN b.token_active THEN b.token_expiry END,
               b.trial_end,
               now()
             ),
             now()
           ) + interval '5 days'
   WHERE b.id = p_business
     AND b.ofa_2027_at IS NULL
  RETURNING b.token_expiry, b.phone, b.name
       INTO r;

  IF FOUND THEN
    RETURN QUERY SELECT
      true,
      'imetolewa'::text,
      r.token_expiry,
      GREATEST(0, CEIL(EXTRACT(EPOCH FROM (r.token_expiry - now())) / 86400))::integer,
      r.phone,
      r.name;
    RETURN;
  END IF;

  -- Haikufanikiwa: ama hayupo, ama ameshachukua.
  SELECT b.token_expiry, b.phone, b.name, b.ofa_2027_at
    INTO r
    FROM public.businesses b
   WHERE b.id = p_business;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'hakuna-biashara'::text,
      NULL::timestamptz, 0, NULL::text, NULL::text;
  ELSE
    RETURN QUERY SELECT false, 'ameshachukua'::text,
      r.token_expiry,
      GREATEST(0, CEIL(EXTRACT(EPOCH FROM (COALESCE(r.token_expiry, now()) - now())) / 86400))::integer,
      r.phone, r.name;
  END IF;
END;
$$;

-- Seva pekee. Kivinjari (anon / authenticated) hakiruhusiwi.
REVOKE ALL ON FUNCTION public.dl_ofa_2027(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dl_ofa_2027(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.dl_ofa_2027(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.dl_ofa_2027(uuid) TO service_role;

-- PostgREST haioni function mpya hadi iambiwe.
NOTIFY pgrst, 'reload schema';

-- ---------- 3. UKAGUZI ----------
SELECT
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='businesses'
      AND column_name='ofa_2027_at')                              AS safu_ipo,
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname='dl_ofa_2027')          AS function_ipo,
  (SELECT has_function_privilege('service_role',
      'public.dl_ofa_2027(uuid)', 'EXECUTE'))                      AS seva_inaweza,
  (SELECT has_function_privilege('anon',
      'public.dl_ofa_2027(uuid)', 'EXECUTE'))                      AS anon_inaweza,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema='public' AND table_name='businesses'
      AND column_name='ofa_2027_sms')                              AS safu_ya_sms,
  (SELECT count(*) FROM public.businesses WHERE ofa_2027_at IS NOT NULL)
                                                                   AS walioshachukua;
-- Unachotegemea:
--   safu_ipo = 1, function_ipo = 1,
--   seva_inaweza = true, anon_inaweza = FALSE,
--   safu_ya_sms = 1, walioshachukua = 0
