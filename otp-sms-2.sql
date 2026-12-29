-- ============================================================
-- DukaLangu — REKEBISHA JEDWALI LA otp_codes
--
-- TATIZO LILILOPATIKANA:
--   null value in column "code" of relation "otp_codes"
--   violates not-null constraint
--
-- Jedwali `otp_codes` lilitengenezwa na mfumo wa zamani, nao
-- ulikuwa unahifadhi code YENYEWE kwenye safu `code`, na safu hiyo
-- ni ya LAZIMA.
--
-- Mfumo mpya hauhifadhi code wazi — unahifadhi alama yake tu
-- (`code_hash`). Ukiacha code wazi kwenye database, mtu akiiba
-- jedwali anaweza kuingia kwenye akaunti yoyote. Kwa hiyo
-- hatutaijaza; tutaiondolea ulazima.
--
-- Hakuna sehemu yoyote ya mfumo inayosoma `otp_codes.code` —
-- nimekagua. Inatumika na kazi ya kufuta za zamani pekee.
--
-- Endesha lote mara moja. Inaweza kuendeshwa mara nyingi.
-- Endesha `otp-sms.sql` kwanza ikiwa hujaifanya.
-- ============================================================

-- ---------- 1. ONDOA ULAZIMA KWENYE SAFU TUSIZOZIJAZA ----------
-- Tunagusa safu ambazo mfumo mpya hauandiki, na ambazo hazina
-- thamani ya kujiwekea. Safu tunazoziandika zinabaki kama zilivyo.
DO $$
DECLARE s record; idadi int := 0;
BEGIN
  FOR s IN
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema='public' AND table_name='otp_codes'
      AND is_nullable='NO'
      AND column_default IS NULL
      AND column_name NOT IN (
        'id','email','phone','njia','code_hash','expires_at',
        'attempts','created_at','used_at',
        'tiketi_hash','tiketi_expires_at','tiketi_used_at'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.otp_codes ALTER COLUMN %I DROP NOT NULL', s.column_name);
    RAISE NOTICE 'Ulazima umeondolewa: %', s.column_name;
    idadi := idadi + 1;
  END LOOP;

  IF idadi = 0 THEN
    RAISE NOTICE 'Hakuna safu iliyokuwa ikizuia. Pengine imeshafanyika.';
  END IF;
END $$;

-- ---------- 2. FUTA CODE ZILIZOHIFADHIWA WAZI ----------
-- Hizi ni za mfumo wa zamani. Zimeshaisha muda, lakini code wazi
-- haipaswi kukaa kwenye database hata ikiwa imeisha.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='otp_codes' AND column_name='code') THEN
    EXECUTE 'UPDATE public.otp_codes SET code = NULL WHERE code IS NOT NULL';
    RAISE NOTICE 'Code za zamani zilizokuwa wazi zimefutwa.';
  END IF;
END $$;


-- ============================================================
-- UTHIBITISHO — tunajaribu kuandika kweli, kisha tunaifuta.
-- Hii ndiyo njia pekee ya kujua kwa uhakika kabla hujajaribu
-- kwenye tovuti.
-- ============================================================
DO $$
DECLARE kitambulisho uuid;
BEGIN
  INSERT INTO public.otp_codes (email, phone, njia, code_hash, expires_at, attempts, created_at)
  VALUES ('__jaribio__@mfano.invalid', '255700000000', 'sms',
          repeat('0', 64), now() + interval '10 minutes', 0, now())
  RETURNING id INTO kitambulisho;

  DELETE FROM public.otp_codes WHERE id = kitambulisho;
  RAISE NOTICE 'JARIBIO LIMEFANIKIWA — mfumo sasa unaweza kuandika code.';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'JARIBIO LIMESHINDWA: %', SQLERRM;
END $$;


-- ---------- MUHTASARI ----------
SELECT
  'safu za lazima zilizobaki' AS kipengele,
  COALESCE(string_agg(column_name, ', ' ORDER BY column_name), '(hakuna)') AS maelezo,
  CASE WHEN count(*)=0 THEN 'SAWA — hakuna inayozuia'
       ELSE 'Hizi bado ni za lazima — niambie' END AS hali
FROM information_schema.columns
WHERE table_schema='public' AND table_name='otp_codes'
  AND is_nullable='NO' AND column_default IS NULL
  AND column_name NOT IN (
    'id','email','phone','njia','code_hash','expires_at',
    'attempts','created_at','used_at',
    'tiketi_hash','tiketi_expires_at','tiketi_used_at'
  )

UNION ALL

SELECT
  'code zilizohifadhiwa wazi',
  COALESCE((SELECT count(*)::text FROM public.otp_codes
            WHERE EXISTS (SELECT 1 FROM information_schema.columns
                          WHERE table_schema='public' AND table_name='otp_codes'
                            AND column_name='code')
              AND code IS NOT NULL), '0'),
  'Inatakiwa iwe 0';
