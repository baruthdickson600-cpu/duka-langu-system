-- ============================================================
-- DukaLangu — OTP YA KUSAHAU NENOSIRI KWA SMS
--
-- Endesha lote mara moja kwenye Supabase SQL Editor.
-- Inaweza kuendeshwa MARA NYINGI bila madhara.
--
-- Jedwali `otp_codes` tayari lipo kwenye mfumo wako, lakini
-- sijui lina safu gani. Kwa hiyo kila kitu hapa ni
-- `IF NOT EXISTS` — kilichopo kinabaki, kinachokosekana
-- kinaongezwa. Hakuna safu inayofutwa wala kubadilishwa.
--
-- MUHIMU KUHUSU USALAMA:
--   Code YENYEWE haihifadhiwi hapa. Tunahifadhi alama yake tu
--   (SHA-256 pamoja na siri ya seva). Mtu akiiba jedwali hili,
--   hawezi kurudisha code. Ni kama nenosiri.
--
--   Jedwali hili linaguswa na SEVA pekee (service_role).
--   `anon` na `authenticated` hawapewi chochote — hata kusoma.
-- ============================================================

-- ---------- 1. JEDWALI ----------
CREATE TABLE IF NOT EXISTS public.otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid()
);

-- ---------- 2. SAFU ----------
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS email              text;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS phone              text;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS njia               text;        -- 'sms' au 'email'
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS code_hash          text;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS expires_at         timestamptz;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS attempts           int  DEFAULT 0;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS used_at            timestamptz;
-- Tiketi: baada ya code kuthibitishwa, mtumiaji anapewa tiketi ya
-- muda mfupi. Ndiyo inayomruhusu kuweka nenosiri jipya. Bila hii,
-- code ingeweza kutumika mara mbili.
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS tiketi_hash        text;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS tiketi_expires_at  timestamptz;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS tiketi_used_at     timestamptz;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS created_at         timestamptz DEFAULT now();

-- ---------- 3. KUHARAKISHA UTAFUTAJI ----------
CREATE INDEX IF NOT EXISTS otp_codes_email_idx   ON public.otp_codes (lower(email), created_at DESC);
CREATE INDEX IF NOT EXISTS otp_codes_created_idx ON public.otp_codes (created_at DESC);

-- ---------- 4. KINGA ----------
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;

-- Ondoa sheria zozote za zamani zilizo wazi. `public` inajumuisha
-- `anon` — ufunguo wa anon upo ndani ya kivinjari cha kila mtu.
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies
           WHERE schemaname='public' AND tablename='otp_codes'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.otp_codes', p.policyname);
    RAISE NOTICE 'Sheria imeondolewa: %', p.policyname;
  END LOOP;
END $$;

-- Hakuna sheria yoyote inayobaki. Bila sheria na bila GRANT,
-- hakuna anayeweza kugusa jedwali hili isipokuwa service_role,
-- ambaye hupita RLS kwa asili yake.
REVOKE ALL ON public.otp_codes FROM anon;
REVOKE ALL ON public.otp_codes FROM authenticated;
REVOKE ALL ON public.otp_codes FROM PUBLIC;

-- ---------- 5. KUMTAFUTA MTUMIAJI KWA EMAIL ----------
-- Email zilihifadhiwa jinsi mtu alivyoziandika — "Bakari@Duka.com".
-- Lakini Supabase humwingiza bila kujali herufi kubwa au ndogo, kwa
-- hiyo mtu anaweza asijue email yake ina herufi kubwa. Akiandika
-- "bakari@duka.com" tunatakiwa tumpate.
--
-- Kazi hii ni ya SEVA PEKEE. Ikiwa wazi kwa `anon`, mtu yeyote
-- angeweza kuandika email na kujua kama imesajiliwa — na mbaya
-- zaidi, kupata namba ya simu ya mwenye duka.
CREATE OR REPLACE FUNCTION public.dl_tafuta_kwa_email(p_email text)
RETURNS TABLE(id text, email text, phone text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id::text, u.email, u.phone
  FROM public.users u
  WHERE lower(btrim(u.email)) = lower(btrim(p_email))
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.dl_tafuta_kwa_email(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.dl_tafuta_kwa_email(text) FROM anon;
REVOKE ALL ON FUNCTION public.dl_tafuta_kwa_email(text) FROM authenticated;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.dl_tafuta_kwa_email(text) TO service_role';
  END IF;
END $$;

-- Kuharakisha utafutaji huo
CREATE INDEX IF NOT EXISTS users_email_lower_idx ON public.users (lower(btrim(email)));

-- MUHIMU: ONYESHA KAZI MPYA KWA PostgREST
--
-- Supabase hafikii database moja kwa moja — anapita kwa PostgREST,
-- naye anashikilia orodha ya kazi zilizopo kwenye kumbukumbu yake.
-- Kazi mpya haionekani mpaka orodha hiyo isomwe upya. Mara nyingi
-- hufanyika yenyewe, lakini si mara zote.
--
-- Ikiwa haijaonekana, `dl_tafuta_kwa_email` inashindikana, mfumo
-- unarudi kwenye utafutaji wa kawaida, nao unalinganisha email
-- HASWA — kwa hiyo email yenye nafasi mwishoni au herufi kubwa
-- haipatikani, na mtu anapelekwa kwenye email bila sababu yoyote
-- kuonekana.
NOTIFY pgrst, 'reload schema';

-- Hakikisha seva bado ina ruhusa. Tuliondoa ruhusa za PUBLIC juu,
-- nayo inajumuisha kila jukumu — hii ni bima.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.otp_codes TO service_role';
    EXECUTE 'GRANT SELECT ON public.users TO service_role';
  END IF;
END $$;

-- ---------- 6. USAFI ----------
-- Code za zamani hazina matumizi. Seva inafuta za zaidi ya saa 24
-- kila inapotuma code mpya, lakini tunasafisha mara moja hapa pia.
DELETE FROM public.otp_codes WHERE created_at < now() - interval '24 hours';


-- ============================================================
-- UTHIBITISHO
-- ============================================================
WITH safu AS (
  SELECT
    'safu zinazohitajika' AS kipengele,
    count(*)::text || ' kati ya 11 zipo' AS maelezo,
    CASE WHEN count(*)=11 THEN 'SAWA' ELSE 'PUNGUFU — niambie' END AS hali,
    'a' AS mpangilio
  FROM information_schema.columns
  WHERE table_schema='public' AND table_name='otp_codes'
    AND column_name IN ('email','phone','njia','code_hash','expires_at',
                        'attempts','used_at','tiketi_hash','tiketi_expires_at',
                        'tiketi_used_at','created_at')
),
kinga AS (
  SELECT
    'kinga' AS kipengele,
    'RLS: ' || CASE WHEN relrowsecurity THEN 'imewashwa' ELSE 'IMEZIMWA' END
      || ' · sheria: ' || (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='otp_codes')::text
      || ' · anon: ' || CASE WHEN has_table_privilege('anon','public.otp_codes','SELECT')
                              OR has_table_privilege('anon','public.otp_codes','INSERT')
                         THEN 'ANAFIKIA' ELSE 'hafikii' END
      || ' · authenticated: ' || CASE WHEN has_table_privilege('authenticated','public.otp_codes','SELECT')
                                       OR has_table_privilege('authenticated','public.otp_codes','INSERT')
                                  THEN 'ANAFIKIA' ELSE 'hafikii' END AS maelezo,
    CASE
      WHEN NOT relrowsecurity THEN 'TATIZO — RLS imezimwa'
      WHEN has_table_privilege('anon','public.otp_codes','SELECT')
        OR has_table_privilege('anon','public.otp_codes','INSERT')
        OR has_table_privilege('authenticated','public.otp_codes','SELECT')
        OR has_table_privilege('authenticated','public.otp_codes','INSERT')
        THEN 'TATIZO — bado kuna anayefikia'
      ELSE 'SAWA — seva pekee'
    END AS hali,
    'b' AS mpangilio
  FROM pg_class WHERE oid='public.otp_codes'::regclass
),
nafasi AS (
  -- Email zenye nafasi mwanzo au mwisho, au herufi kubwa.
  -- Hizi hazipatikani kwa utafutaji wa kawaida — ndiyo maana
  -- `dl_tafuta_kwa_email` ipo, na ndiyo maana `NOTIFY` juu ni muhimu.
  SELECT
    'email zinazohitaji kazi ya kutafuta' AS kipengele,
    count(*) FILTER (WHERE email <> btrim(email))::text || ' zenye nafasi · '
      || count(*) FILTER (WHERE btrim(email) <> lower(btrim(email)))::text || ' zenye herufi kubwa' AS maelezo,
    CASE
      WHEN count(*) FILTER (WHERE email <> btrim(email)
                               OR btrim(email) <> lower(btrim(email)))=0
        THEN 'SAWA — zote ni safi'
      ELSE 'Hizi zinategemea dl_tafuta_kwa_email ifanye kazi'
    END AS hali,
    'ba' AS mpangilio
  FROM public.users
),
simu AS (
  SELECT
    'watumiaji wenye namba ya simu' AS kipengele,
    count(*) FILTER (WHERE phone IS NOT NULL AND btrim(phone)<>'')::text
      || ' kati ya ' || count(*)::text AS maelezo,
    CASE
      WHEN count(*)=0 THEN 'Hakuna watumiaji'
      WHEN count(*) FILTER (WHERE phone IS NULL OR btrim(phone)='')=0
        THEN 'SAWA — wote watapata SMS'
      ELSE count(*) FILTER (WHERE phone IS NULL OR btrim(phone)='')::text
           || ' hawana simu — hao watapata code kwa email kama zamani'
    END AS hali,
    'c' AS mpangilio
  FROM public.users
)
SELECT kipengele, maelezo, hali FROM safu
UNION ALL SELECT kipengele, maelezo, hali FROM kinga
UNION ALL SELECT kipengele, maelezo, hali FROM nafasi
UNION ALL SELECT kipengele, maelezo, hali FROM simu
ORDER BY 1;
