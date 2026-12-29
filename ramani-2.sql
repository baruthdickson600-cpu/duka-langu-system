-- ============================================================
-- DukaLangu — MASWALI MANNE KABLA YA KUANDIKA SHERIA
-- HAIBADILISHI KITU. Nakili lote, RUN mara moja.
-- ============================================================
WITH

-- 1. Vyeo vilivyopo, na wangapi kila kimoja.
--    Sheria zitatofautisha wafanyakazi wa DukaLangu na wa duka.
vyeo AS (
  SELECT '1. Vyeo' AS sehemu,
         COALESCE(NULLIF(btrim(role),''),'(hakuna cheo)') AS kipengele,
         count(*)::text || ' watu' AS maelezo,
         count(*) FILTER (WHERE business_id IS NULL)::text || ' hawana duka' AS ziada
  FROM public.users GROUP BY 2
),

-- 2. `notifications` ina safu 692,620. Sheria yake lazima iwe sahihi
--    na nyepesi. Ninahitaji kujua `target_type` inachukua thamani gani.
arifa AS (
  SELECT '2. notifications.target_type',
         COALESCE(NULLIF(btrim(target_type),''),'(tupu)'),
         count(*)::text || ' safu',
         'target_id tupu: ' || count(*) FILTER (WHERE target_id IS NULL)::text
  FROM public.notifications GROUP BY 2
),

-- 3. Kazi za `dl_` zilizopo tayari. Nisije nikaandika zinazogongana
--    na zilizopo, au kufuta kitu kinachotumika.
kazi AS (
  SELECT '3. Kazi za dl_',
         p.proname::text,
         CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'invoker' END,
         left(regexp_replace(pg_get_functiondef(p.oid), '\s+', ' ', 'g'), 150)
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname='public' AND p.proname LIKE 'dl\_%'
),

-- 4. Je, kila mtu ana duka lake sahihi? Sheria itategemea
--    `users.business_id`. Likiwa tupu au lisilokuwepo, mtu huyo
--    hataona chochote — ni bora tujue sasa kuliko baadaye.
afya AS (
  SELECT '4. Afya ya users.business_id',
         'wasio na duka',
         count(*) FILTER (WHERE business_id IS NULL)::text || ' kati ya ' || count(*)::text,
         'wengi wao ni wafanyakazi wa DukaLangu?'
  FROM public.users
  UNION ALL
  SELECT '4. Afya ya users.business_id',
         'duka lisilokuwepo',
         count(*)::text,
         'business_id haipo kwenye jedwali la businesses'
  FROM public.users u
  WHERE u.business_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = u.business_id)
  UNION ALL
  SELECT '4. Afya ya users.business_id',
         'maduka yasiyo na mmiliki',
         count(*)::text,
         'businesses.owner_id haipo kwenye users'
  FROM public.businesses b
  WHERE b.owner_id IS NULL
     OR NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = b.owner_id)
)

SELECT sehemu, kipengele, maelezo, ziada FROM vyeo
UNION ALL SELECT * FROM arifa
UNION ALL SELECT * FROM kazi
UNION ALL SELECT * FROM afya
ORDER BY 1, 2;
