-- ============================================================
-- DukaLangu — WAFANYAKAZI WA DUKALANGU WALIOPO KWENYE MFUMO
--
-- HAIBADILISHI KITU. Inasoma tu.
-- Nakili lote, bandika kwenye Supabase SQL Editor, RUN mara moja.
--
-- Inaonyesha wasio wa duka lolote: admin, marketing, accountant,
-- supervisor na agent. Wa maduka (office, employee) hawamo —
-- ni 243, wangejaza skrini.
--
-- Safu ya "anaweza kuingia" ndiyo ya muhimu zaidi. Mtu anaweza
-- kuwa kwenye orodha yako lakini asiwe na akaunti ya kuingia
-- inayolingana — hapo hawezi kuingia wala kuhifadhi taarifa zake,
-- na hakuna kosa linaloonekana popote. Ndilo lililompata LOVENESS.
-- ============================================================

SELECT
  COALESCE(NULLIF(btrim(u.role),''), '(hakuna cheo)') AS cheo,
  COALESCE(NULLIF(btrim(u.name),''), '(hana jina)')   AS jina,
  u.email,
  COALESCE(NULLIF(btrim(u.phone),''), '—')            AS simu,

  CASE
    WHEN u.is_active IS FALSE THEN 'AMEZIMWA'
    ELSE 'hai'
  END AS hali,

  -- Je, ana akaunti ya kuingia?
  CASE
    WHEN EXISTS (SELECT 1 FROM auth.users a WHERE a.id = u.id)
      THEN 'ndiyo'
    WHEN EXISTS (SELECT 1 FROM auth.users a
                 WHERE lower(btrim(a.email)) = lower(btrim(u.email)))
      THEN 'NDIYO LAKINI KITAMBULISHO HAKILINGANI'
    ELSE 'HAPANA — hawezi kuingia'
  END AS anaweza_kuingia,

  COALESCE(to_char(u.last_login, 'DD Mon YYYY'), 'hajawahi') AS mara_ya_mwisho,
  COALESCE(to_char(u.created_at, 'DD Mon YYYY'), '—')        AS alisajiliwa,

  -- Kazi anazozifanya, kwa wale walio na taarifa hizo
  COALESCE(NULLIF(btrim(u.cheo_kazi),''), NULLIF(btrim(u.kazi),''), '—') AS kazi

FROM public.users u
WHERE lower(btrim(COALESCE(u.role,'')))
      IN ('admin','marketing','accountant','supervisor','agent')
   OR u.business_id IS NULL

ORDER BY
  CASE lower(btrim(COALESCE(u.role,'')))
    WHEN 'admin'      THEN 1
    WHEN 'marketing'  THEN 2
    WHEN 'accountant' THEN 3
    WHEN 'supervisor' THEN 4
    WHEN 'agent'      THEN 5
    ELSE 6
  END,
  u.is_active IS FALSE,
  u.name;
