-- ============================================================
-- DukaLangu — FEDHA HATUA 1: ONDOA RUHUSA ZA ANON
--
-- TATIZO:
--   payroll, payouts, budgets, payment_requests, system_expenses
--   zimempa `anon` ruhusa ya DELETE, INSERT, SELECT, TRUNCATE,
--   UPDATE. `anon` ni ufunguo wa hadharani ulio ndani ya faili
--   inayopakuliwa na kila anayefungua tovuti. Kwa hiyo mtu yeyote
--   mwenye kivinjari anaweza kusoma mishahara yote au kufuta
--   jedwali zima.
--
-- HII INAFANYA NINI:
--   1. Inaonyesha hali ya kinga (RLS) ya kila jedwali
--   2. Inaonyesha safu zilizomo (kwa hatua inayofuata)
--   3. Inaondoa ruhusa ZOTE za `anon`
--   4. Inaondoa ruhusa za kuharibu kwa `authenticated`
--      (TRUNCATE, REFERENCES, TRIGGER) — hizi hakuna ukurasa
--      unaozihitaji
--
-- HAIVUNJI KITU:
--   Kurasa zote zinazosoma jedwali hizi zinafanya kazi BAADA ya
--   mtu kuingia mfumoni — wakati huo yeye ni `authenticated`,
--   si `anon`. Nimehakiki kila mahali kwenye msimbo.
--
-- Salama kuendesha mara nyingi.
-- ============================================================

-- ---------- 1. HALI YA KINGA KABLA ----------
SELECT
  c.relname AS jedwali,
  CASE WHEN c.relrowsecurity THEN 'IMEWASHWA' ELSE 'IMEZIMWA' END AS kinga,
  COALESCE(p.idadi, 0) AS sheria
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN (SELECT schemaname, tablename, count(*) AS idadi
             FROM pg_policies WHERE schemaname='public' GROUP BY 1,2) p
  ON p.schemaname = n.nspname AND p.tablename = c.relname
WHERE n.nspname='public' AND c.relkind='r'
  AND c.relname IN ('payroll','payouts','budgets',
                    'payment_requests','system_expenses')
ORDER BY c.relname;

-- ---------- 2. SAFU ZILIZOMO (kwa hatua ya 2) ----------
SELECT table_name AS jedwali,
       string_agg(column_name, ', ' ORDER BY ordinal_position) AS safu
FROM information_schema.columns
WHERE table_schema='public'
  AND table_name IN ('payroll','payouts','budgets',
                     'payment_requests','system_expenses')
GROUP BY table_name
ORDER BY table_name;

-- ---------- 3. ONDOA RUHUSA ----------
DO $ziba$
DECLARE
  j text;
  v_orodha text[] := ARRAY['payroll','payouts','budgets',
                           'payment_requests','system_expenses'];
BEGIN
  FOREACH j IN ARRAY v_orodha LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname='public' AND c.relname=j AND c.relkind='r'
    ) THEN
      RAISE NOTICE 'Jedwali % halipo — naruka.', j;
      CONTINUE;
    END IF;

    -- anon: hakuna kitu kabisa
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', j);

    -- authenticated: ondoa za kuharibu tu. SELECT/INSERT/UPDATE/DELETE
    -- zinabaki, na zitadhibitiwa na sheria za RLS hatua inayofuata.
    EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.%I FROM authenticated', j);

    RAISE NOTICE '% — anon imeondolewa, authenticated imepunguzwa.', j;
  END LOOP;
END
$ziba$;

-- ---------- 4. THIBITISHA ----------
SELECT
  table_name AS jedwali,
  grantee    AS anayeruhusiwa,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS ruhusa
FROM information_schema.role_table_grants
WHERE table_schema='public'
  AND grantee IN ('anon','authenticated')
  AND table_name IN ('payroll','payouts','budgets',
                     'payment_requests','system_expenses')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;

-- anon haipaswi kuonekana hata mara moja kwenye jedwali hilo juu.
