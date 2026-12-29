-- ============================================================
-- DukaLangu — KUREKEBISHA KITAMBULISHO CHA LOVENESS
--
-- TATIZO:
--   Ana akaunti ya kuingia (ameingia leo), lakini safu yake
--   kwenye `public.users` ina kitambulisho TOFAUTI. Kwa hiyo
--   `auth.uid()` haimkuti — hawezi kuhifadhi taarifa zake, na
--   sheria za RLS tukiziwasha, hataona chochote.
--
--   Chanzo ni hitilafu ya `|| genId()` tuliyoiondoa tarehe 13
--   Desemba. Iliandika safu zenye vitambulisho vya kubuni.
--
-- KINACHOFANYIKA:
--   1. Tunatafuta vitambulisho vyake viwili
--   2. Tunachunguza KILA safu ya uuid kwenye mfumo mzima,
--      tukitafuta kitambulisho chake cha zamani
--   3. Tunatengeneza safu mpya yenye kitambulisho sahihi
--   4. Tunasogeza kila alipotajwa — mauzo, ziara, tiketi, kila kitu
--   5. Tunafuta safu ya zamani
--
--   Vyote ndani ya muamala MMOJA. Kitu kikikwama, hakuna
--   kinachobadilika — si nusu hapa na nusu pale.
--
-- Inaweza kuendeshwa mara nyingi. Ikiwa ameshakuwa sawa,
-- inasema hivyo na haifanyi kitu.
-- ============================================================

DO $$
DECLARE
  barua   text := 'lovenessjohnloveness4@gmail.com';
  zamani  uuid;
  mpya    uuid;
  s       record;
  n       bigint;
  jumla   bigint := 0;
  orodha  text := '';
BEGIN
  -- ---------- 1. MTAFUTE ----------
  -- Kama ana safu zaidi ya moja kwenye orodha, kuunganisha
  -- kunahitaji maamuzi — ipi ni sahihi, ipi ifutwe. Hayo si yangu
  -- kuyafanya kimya kimya.
  SELECT count(*) INTO n FROM public.users u
   WHERE lower(btrim(u.email)) = lower(barua);
  IF n > 1 THEN
    RAISE EXCEPTION 'SIMAMA — ana safu % kwenye public.users zenye email hii. Niambie kwanza.', n;
  END IF;

  SELECT u.id INTO zamani FROM public.users u
   WHERE lower(btrim(u.email)) = lower(barua) LIMIT 1;

  SELECT a.id INTO mpya FROM auth.users a
   WHERE lower(btrim(a.email)) = lower(barua) LIMIT 1;

  IF zamani IS NULL THEN
    RAISE EXCEPTION 'SIMAMA — hana safu kwenye public.users. Email: %', barua;
  END IF;
  IF mpya IS NULL THEN
    RAISE EXCEPTION 'SIMAMA — hana akaunti ya kuingia. Email: %', barua;
  END IF;
  IF zamani = mpya THEN
    RAISE NOTICE 'Yuko sawa tayari. Hakuna cha kufanya.';
    RETURN;
  END IF;

  -- Kama kitambulisho sahihi tayari kina safu yake, ni hali
  -- nyingine kabisa — ana safu MBILI. Hapo kuunganisha kunahitaji
  -- maamuzi ambayo si yangu kuyafanya kimya kimya.
  IF EXISTS (SELECT 1 FROM public.users WHERE id = mpya) THEN
    RAISE EXCEPTION 'SIMAMA — ana safu mbili kwenye public.users (% na %). Niambie, tutashughulikia kwa mkono.', zamani, mpya;
  END IF;

  RAISE NOTICE 'Kitambulisho cha zamani: %', zamani;
  RAISE NOTICE 'Kitambulisho sahihi:     %', mpya;

  -- ---------- 2. SAFU MPYA ----------
  -- Tunanakili safu yake yote, tukibadilisha kitambulisho pekee.
  -- Tunaiweka KABLA ya kusogeza alipotajwa, ili mahusiano
  -- yasikatike hata kwa sekunde moja.
  --
  -- LAKINI: `users.email` ni ya KIPEKEE. Safu mbili zenye email
  -- moja haziwezi kukaa pamoja, hata kwa muda wa sekunde. Kwa
  -- hiyo tunaihamisha ya zamani kwanza — inarudi kufutwa hatua
  -- ya nne, na kama kitu kitakwama, muamala unairudisha yote.
  UPDATE public.users
     SET email = email || '.inahamishwa'
   WHERE id = zamani;

  INSERT INTO public.users
  SELECT r.*
  FROM public.users u,
       LATERAL jsonb_populate_record(
         NULL::public.users,
         to_jsonb(u) || jsonb_build_object('id', mpya::text, 'email', barua)
       ) r
  WHERE u.id = zamani;

  -- ---------- 3. KILA ALIPOTAJWA ----------
  -- Tunapita kwenye KILA safu ya uuid kwenye mfumo mzima.
  -- Kitambulisho ni cha nasibu na cha kipekee, kwa hiyo mahali
  -- popote kinapopatikana, ni yeye — hakuna uwezekano wa kugonga
  -- kitu kingine.
  FOR s IN
    SELECT c.table_name, c.column_name
    FROM information_schema.columns c
    JOIN pg_class p ON p.relname = c.table_name
    JOIN pg_namespace ns ON ns.oid = p.relnamespace AND ns.nspname = 'public'
    WHERE c.table_schema = 'public'
      AND c.data_type = 'uuid'
      AND p.relkind IN ('r','p')
      AND NOT (c.table_name = 'users' AND c.column_name = 'id')
    ORDER BY c.table_name, c.column_name
  LOOP
    EXECUTE format('UPDATE public.%I SET %I = $1 WHERE %I = $2',
                   s.table_name, s.column_name, s.column_name)
      USING mpya, zamani;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n > 0 THEN
      jumla := jumla + n;
      orodha := orodha || format('  %s.%s — %s', s.table_name, s.column_name, n) || E'\n';
    END IF;
  END LOOP;

  -- ---------- 4. ONDOA YA ZAMANI ----------
  DELETE FROM public.users WHERE id = zamani;

  RAISE NOTICE 'Imekamilika. Safu % zimesogezwa:', jumla;
  IF jumla > 0 THEN RAISE NOTICE '%', orodha; ELSE RAISE NOTICE '  (hakuna mahali alipotajwa)'; END IF;
END $$;


-- ============================================================
-- UTHIBITISHO
-- ============================================================
SELECT
  u.name AS jina,
  u.email,
  u.role AS cheo,
  CASE WHEN EXISTS (SELECT 1 FROM auth.users a WHERE a.id = u.id)
       THEN 'SAWA — anaweza kuingia na kuhifadhi'
       ELSE 'BADO HAKULINGANI' END AS hali,
  COALESCE(u.business_id::text,'(hana duka — ni wa DukaLangu)') AS duka
FROM public.users u
WHERE lower(btrim(u.email)) = lower('lovenessjohnloveness4@gmail.com');
