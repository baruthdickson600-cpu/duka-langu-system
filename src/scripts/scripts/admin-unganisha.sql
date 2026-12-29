-- ============================================================
-- DukaLangu — UNGANISHA AKAUNTI YA ADMIN NA SUPABASE AUTH
--
-- TATIZO:
--   auth.users.id   = 0271c329-3415-467c-929f-762f0776d69f  (halisi)
--   public.users.id = 00000000-0000-0000-0000-0000000000..  (ya kubuni)
--   Havilingani, kwa hiyo auth.uid() haimtambui admin na kinga
--   (RLS) inamzuia kila kitu — ndiyo maana SMS imeshindwa.
--
-- HII INAFANYA NINI:
--   Inabadilisha kitambulisho cha admin kwenye public.users kiwe
--   kile cha Supabase Auth, na inahamisha KILA rejeleo kwenye
--   jedwali zote (mauzo, madeni, tiketi, kumbukumbu, n.k.) ili
--   kisipotee hata kimoja.
--
-- USALAMA:
--   - Yote ndani ya muamala mmoja. Ikikwama, hakuna kinachobadilika.
--   - Haifuti safu yoyote. Inabadilisha kitambulisho tu.
--   - Ikiwa tayari vimeungana, inasimama na kukuambia.
--   - Salama kuendesha mara nyingi.
-- ============================================================

-- ---------- HATUA 1: ONYESHA ITAKACHOGUSA (haibadilishi kitu) ----------
SELECT
  c.conrelid::regclass::text AS jedwali,
  a.attname                  AS safu,
  c.conname                  AS kizuizi
FROM pg_constraint c
JOIN LATERAL unnest(c.conkey) AS k(attnum) ON true
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
WHERE c.contype = 'f'
  AND c.confrelid = 'public.users'::regclass
ORDER BY 1, 2;

-- ---------- HATUA 2: UNGANISHA ----------
DO $unganisha$
DECLARE
  v_barua   text := 'baruthdickson600@gmail.com';
  v_mpya    uuid;
  v_zamani  uuid;
  v_fk      jsonb;
  v_idadi   bigint;
  v_jumla   bigint := 0;
  r         record;
BEGIN
  -- 2a. Pata vitambulisho vyote viwili
  SELECT a.id INTO v_mpya
    FROM auth.users a
   WHERE lower(btrim(COALESCE(a.email, ''))) = v_barua
   LIMIT 1;

  SELECT u.id INTO v_zamani
    FROM public.users u
   WHERE lower(btrim(COALESCE(u.email, ''))) = v_barua
   LIMIT 1;

  IF v_mpya IS NULL THEN
    RAISE EXCEPTION 'Hakuna akaunti ya Supabase Auth kwa %. Simama hapa.', v_barua;
  END IF;

  IF v_zamani IS NULL THEN
    RAISE EXCEPTION 'Hakuna safu kwenye public.users kwa %. Simama hapa.', v_barua;
  END IF;

  IF v_zamani = v_mpya THEN
    RAISE NOTICE 'TAYARI VIMEUNGANA (%). Hakuna la kufanya.', v_mpya;
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM public.users WHERE id = v_mpya) THEN
    RAISE EXCEPTION
      'Kuna safu NYINGINE kwenye public.users yenye kitambulisho %. Simama — niambie, kuna safu mbili.',
      v_mpya;
  END IF;

  RAISE NOTICE 'Nabadilisha % --> %', v_zamani, v_mpya;

  -- 2b. Kataa vizuizi vya safu nyingi (hatuvitegemei hapa)
  IF EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE contype = 'f'
       AND confrelid = 'public.users'::regclass
       AND COALESCE(array_length(conkey, 1), 1) > 1
  ) THEN
    RAISE EXCEPTION 'Kuna kizuizi cha safu nyingi kinachoelekeza users. Simama — niambie.';
  END IF;

  -- 2c. Hifadhi maelezo ya vizuizi kisha viondoe kwa muda
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'jina',    c.conname,
           'jedwali', c.conrelid::regclass::text,
           'maelezo', pg_get_constraintdef(c.oid)
         )), '[]'::jsonb)
    INTO v_fk
    FROM pg_constraint c
   WHERE c.contype = 'f'
     AND c.confrelid = 'public.users'::regclass;

  FOR r IN SELECT e.j FROM jsonb_array_elements(v_fk) AS e(j) LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I',
                   r.j->>'jedwali', r.j->>'jina');
  END LOOP;

  RAISE NOTICE 'Vizuizi vilivyoondolewa kwa muda: %', jsonb_array_length(v_fk);

  -- 2d. Badilisha kitambulisho chenyewe
  UPDATE public.users SET id = v_mpya WHERE id = v_zamani;

  -- 2e. Hamisha KILA rejeleo kwenye jedwali zote za public.
  --     Kitambulisho cha zamani ni cha kipekee kabisa, kwa hiyo
  --     hakuna hatari ya kugusa data ya mtu mwingine.
  FOR r IN
    SELECT c.table_name AS jedwali, c.column_name AS safu
      FROM information_schema.columns c
      JOIN information_schema.tables t
        ON t.table_schema = c.table_schema
       AND t.table_name   = c.table_name
       AND t.table_type   = 'BASE TABLE'
     WHERE c.table_schema = 'public'
       AND COALESCE(c.is_generated, 'NEVER') <> 'ALWAYS'
       AND (
             c.data_type = 'uuid'
             -- Safu za maandishi pia: baadhi ya jedwali zinahifadhi
             -- kitambulisho kama text. Tunaacha zile fupi kuliko
             -- herufi 36 — haziwezi kubeba uuid hata kidogo.
          OR (c.data_type IN ('text', 'character varying')
              AND COALESCE(c.character_maximum_length, 1000) >= 36)
           )
       AND NOT (c.table_name = 'users' AND c.column_name = 'id')
  LOOP
    EXECUTE format(
      'UPDATE public.%I SET %I = %L WHERE %I::text = %L',
      r.jedwali, r.safu, v_mpya, r.safu, v_zamani::text
    );
    GET DIAGNOSTICS v_idadi = ROW_COUNT;
    IF v_idadi > 0 THEN
      v_jumla := v_jumla + v_idadi;
      RAISE NOTICE '  %.% — safu % zimehamishwa', r.jedwali, r.safu, v_idadi;
    END IF;
  END LOOP;

  RAISE NOTICE 'Jumla ya rejeleo yaliyohamishwa: %', v_jumla;

  -- 2f. Rudisha vizuizi vyote jinsi vilivyokuwa
  FOR r IN SELECT e.j FROM jsonb_array_elements(v_fk) AS e(j) LOOP
    EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s',
                   r.j->>'jedwali', r.j->>'jina', r.j->>'maelezo');
  END LOOP;

  RAISE NOTICE 'Vizuizi vimerudishwa. IMEKAMILIKA.';
END
$unganisha$;

-- ---------- HATUA 3: THIBITISHA ----------
SELECT
  a.id   AS auth_id,
  u.id   AS users_id,
  u.email,
  u.role,
  u.is_active,
  CASE WHEN u.id = a.id THEN 'VIMEUNGANA SAWA — endelea'
       ELSE 'BADO HAVILINGANI — nijulishe' END AS hali
FROM auth.users a
JOIN public.users u ON lower(btrim(u.email)) = lower(btrim(a.email))
WHERE lower(btrim(a.email)) = 'baruthdickson600@gmail.com';
