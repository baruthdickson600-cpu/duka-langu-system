-- ============================================================
-- DukaLangu — RAMANI YA JEDWALI ZOTE
--
-- HAIBADILISHI KITU. Inasoma tu.
-- Nakili lote, bandika kwenye Supabase SQL Editor, RUN mara moja.
--
-- KWA NINI:
--   Tunakwenda kufunga data ya kila duka isionekane na duka lingine.
--   Sheria ya RLS lazima iseme "onyesha safu za duka la mwenye
--   kuuliza" — nayo inahitaji kujua KILA jedwali inaunganishwaje na
--   duka. Si zote zina `business_id`. Baadhi zinaunganishwa kwa
--   mtumiaji, nyingine ni za mfumo mzima na hazihusiki na duka
--   lolote (mfano `system_settings`, `knowledge_base`).
--
--   Nikikisia, nitaandika sheria zitakazowafungia watu nje ya data
--   yao wenyewe. Kwa hiyo sitakisia.
--
-- Jibu lina safu nyingi. Bonyeza EXPORT → CSV na uniletee faili,
-- au picha ikiwa unaweza kuonyesha zote.
-- ============================================================

WITH jedwali AS (
  SELECT c.oid, c.relname::text AS jina, c.relrowsecurity AS rls
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
),
safu AS (
  SELECT table_name::text AS jina,
         array_agg(column_name::text ORDER BY ordinal_position) AS zote
  FROM information_schema.columns
  WHERE table_schema = 'public'
  GROUP BY table_name
),
sheria AS (
  SELECT tablename::text AS jina,
         count(*) AS idadi,
         count(*) FILTER (WHERE roles::text LIKE '%public%'
                            AND COALESCE(qual,'true')='true'
                            AND COALESCE(with_check,'true')='true') AS wazi
  FROM pg_policies WHERE schemaname='public'
  GROUP BY tablename
)
SELECT
  j.jina AS jedwali,

  -- Safu inayounganisha na duka. Ndiyo msingi wa sheria.
  COALESCE(NULLIF(concat_ws(', ',
    CASE WHEN 'business_id' = ANY(s.zote) THEN 'business_id' END,
    CASE WHEN 'biashara_id' = ANY(s.zote) THEN 'biashara_id' END,
    CASE WHEN 'shop_id'     = ANY(s.zote) THEN 'shop_id'     END,
    CASE WHEN 'user_id'     = ANY(s.zote) THEN 'user_id'     END,
    CASE WHEN 'owner_id'    = ANY(s.zote) THEN 'owner_id'    END,
    CASE WHEN 'created_by'  = ANY(s.zote) THEN 'created_by'  END,
    CASE WHEN 'agent_id'    = ANY(s.zote) THEN 'agent_id'    END,
    CASE WHEN 'staff_id'    = ANY(s.zote) THEN 'staff_id'    END
  ), ''), '— HAKUNA —') AS safu_ya_kuunganisha,

  -- Safu ngapi zipo ndani. Jedwali tupu ni rahisi kufunga.
  CASE WHEN c.reltuples < 0 THEN 'haijahesabiwa'
       ELSE c.reltuples::bigint::text END AS safu_takriban,

  CASE WHEN j.rls THEN 'ndiyo' ELSE 'HAPANA' END AS rls,
  COALESCE(sh.idadi, 0)::text || ' (' || COALESCE(sh.wazi, 0)::text || ' wazi)' AS sheria,

  concat_ws(',',
    CASE WHEN has_table_privilege('authenticated', j.oid, 'SELECT') THEN 'S' END,
    CASE WHEN has_table_privilege('authenticated', j.oid, 'INSERT') THEN 'I' END,
    CASE WHEN has_table_privilege('authenticated', j.oid, 'UPDATE') THEN 'U' END,
    CASE WHEN has_table_privilege('authenticated', j.oid, 'DELETE') THEN 'D' END
  ) AS ruhusa_za_aliyeingia,

  -- Safu zote, ili niweze kuona muundo bila kuuliza tena
  array_to_string(s.zote, ' ') AS safu_zote

FROM jedwali j
JOIN pg_class c ON c.oid = j.oid
LEFT JOIN safu   s  ON s.jina  = j.jina
LEFT JOIN sheria sh ON sh.jina = j.jina
ORDER BY
  CASE WHEN 'business_id' = ANY(s.zote) THEN 1
       WHEN 'user_id'     = ANY(s.zote) THEN 2
       ELSE 3 END,
  j.jina;
