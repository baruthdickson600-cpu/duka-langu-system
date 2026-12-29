-- ============================================================
-- DukaLangu — UKAGUZI WA PILI
--
-- Faili hili HALIBADILISHI KITU. Linasoma tu.
-- Nakili lote, bandika kwenye Supabase SQL Editor, RUN mara moja.
--
-- Ukaguzi wa kwanza ulionyesha sheria zote ziko kwa jukumu `public`
-- na sharti `true`. Swali kubwa sasa: je, `anon` ana RUHUSA ya
-- jedwali? Ufunguo wa `anon` upo ndani ya msimbo wa kivinjari —
-- yeyote mwenye kivinjari anao. Kama ana ruhusa, sheria hizo
-- zinamruhusu mtu yeyote duniani.
--
-- Pia linahesabu watumiaji wa Google, na linatafuta safu bandia
-- (zile zilizoandikwa na hitilafu ya `genId()`).
-- ============================================================

WITH

-- ---------- A. RUHUSA ZA JEDWALI (GRANT) ----------
-- Hii ndiyo lango la kwanza. Bila GRANT, RLS haiangaliwi kabisa.
-- Na RLS ikiwa `true`, GRANT ndiyo kinga pekee iliyobaki.
ruhusa AS (
  SELECT
    r.jukumu || ' → ' || t.jedwali AS kipengele,
    'SELECT: ' || CASE WHEN has_table_privilege(r.jukumu,'public.'||t.jedwali,'SELECT') THEN 'ndiyo' ELSE 'hapana' END
      || ' · INSERT: ' || CASE WHEN has_table_privilege(r.jukumu,'public.'||t.jedwali,'INSERT') THEN 'ndiyo' ELSE 'hapana' END
      || ' · UPDATE: ' || CASE WHEN has_table_privilege(r.jukumu,'public.'||t.jedwali,'UPDATE') THEN 'ndiyo' ELSE 'hapana' END
      || ' · DELETE: ' || CASE WHEN has_table_privilege(r.jukumu,'public.'||t.jedwali,'DELETE') THEN 'ndiyo' ELSE 'hapana' END
      AS maelezo,
    CASE
      WHEN r.jukumu = 'anon' AND (
           has_table_privilege('anon','public.'||t.jedwali,'INSERT')
        OR has_table_privilege('anon','public.'||t.jedwali,'UPDATE')
        OR has_table_privilege('anon','public.'||t.jedwali,'DELETE'))
        THEN 'HATARI — asiyeingia anaweza kuandika/kufuta'
      WHEN r.jukumu = 'anon' AND has_table_privilege('anon','public.'||t.jedwali,'SELECT')
        THEN 'HATARI — asiyeingia anaweza kusoma data yote'
      WHEN r.jukumu = 'anon'
        THEN 'Sawa — anon amefungiwa'
      ELSE 'Mtumiaji aliyeingia'
    END AS hali,
    r.jukumu || t.jedwali AS mpangilio
  FROM (VALUES ('anon'), ('authenticated')) AS r(jukumu),
       (VALUES ('users'), ('businesses'))   AS t(jedwali)
),

-- ---------- B. SHERIA KAMILI: `USING` NA `WITH CHECK` ----------
-- Ukaguzi wa kwanza ulionyesha `with_check` tu. Kwa SELECT, UPDATE
-- na DELETE, sharti halisi liko kwenye `USING` (qual) — ndilo
-- linalochuja safu zinazoonekana au kufutwa. Hapa zote mbili.
sheria AS (
  SELECT
    p.tablename::text AS jedwali,
    p.policyname::text || '  [' || p.cmd::text || ']' AS kipengele,
    'kwa: ' || p.roles::text
      || ' · USING: '      || COALESCE(left(p.qual, 70), '(hakuna)')
      || ' · WITH CHECK: ' || COALESCE(left(p.with_check, 70), '(hakuna)') AS maelezo,
    CASE
      WHEN p.roles::text LIKE '%public%'
       AND (COALESCE(p.qual,'true') = 'true' AND COALESCE(p.with_check,'true') = 'true')
        THEN 'WAZI KABISA — hakuna sharti lolote, kwa kila mtu'
      WHEN p.roles::text LIKE '%public%'
        THEN 'Jukumu `public` — linajumuisha anon'
      ELSE 'Ina mipaka'
    END AS hali,
    p.cmd::text AS mpangilio
  FROM pg_policies p
  WHERE p.schemaname = 'public'
    AND p.tablename IN ('users','businesses')
),

-- ---------- C. WATUMIAJI KWA NJIA YA KUINGIA ----------
-- Kama `google` haipo kabisa hapa, hakuna aliyewahi kumaliza hata
-- hatua ya pili — yaani Google hamrudishi mtu kabisa, na tatizo
-- ni usanidi, si msimbo wala database.
njia AS (
  SELECT
    COALESCE(x.njia, '?') AS kipengele,
    'jumla: ' || count(*)::text
      || ' · wamekwama: ' || count(*) FILTER (WHERE NOT x.ipo)::text AS maelezo,
    CASE
      WHEN count(*) FILTER (WHERE NOT x.ipo) = 0 THEN 'Wote wana safu kwenye public.users'
      ELSE count(*) FILTER (WHERE NOT x.ipo)::text || ' hawana safu kwenye public.users'
    END AS hali,
    COALESCE(x.njia, '?') AS mpangilio
  FROM (
    SELECT
      (a.raw_app_meta_data->>'provider') AS njia,
      EXISTS (
        SELECT 1 FROM public.users u
        WHERE u.id = a.id
           OR lower(btrim(u.email)) = lower(btrim(a.email))
      ) AS ipo
    FROM auth.users a
  ) x
  GROUP BY x.njia
),

-- ---------- D. SAFU BANDIA ----------
-- Hizi ni safu kwenye public.users zenye kitambulisho KISICHOKUWEPO
-- kwenye auth.users. Ndizo zilizoandikwa na hitilafu ya `genId()`:
-- mtu anaonekana kwenye orodha ya wafanyakazi, lakini auth.uid()
-- hailingani, kwa hiyo hawezi kuhifadhi chochote.
-- Hili ndilo lililompata LOVENESS.
bandia AS (
  SELECT
    COALESCE(u.email, '(hana barua pepe)')::text AS kipengele,
    'cheo: ' || COALESCE(u.role::text, '?') AS maelezo,
    'Kitambulisho hakipo kwenye auth.users — hawezi kuingia wala kuhifadhi' AS hali,
    COALESCE(u.email, 'zzz')::text AS mpangilio
  FROM public.users u
  WHERE NOT EXISTS (SELECT 1 FROM auth.users a WHERE a.id = u.id)
  LIMIT 30
)

SELECT 'A. Ruhusa za jedwali'  AS sehemu, kipengele, maelezo, hali, 1 AS n, mpangilio FROM ruhusa
UNION ALL
SELECT 'B. Sheria — users',       kipengele, maelezo, hali, 2, mpangilio FROM sheria WHERE jedwali='users'
UNION ALL
SELECT 'B. Sheria — businesses',  kipengele, maelezo, hali, 3, mpangilio FROM sheria WHERE jedwali='businesses'
UNION ALL
SELECT 'C. Njia za kuingia',      kipengele, maelezo, hali, 4, mpangilio FROM njia
UNION ALL
SELECT 'D. Safu bandia',          kipengele, maelezo, hali, 5, mpangilio FROM bandia
ORDER BY n, mpangilio, kipengele;
