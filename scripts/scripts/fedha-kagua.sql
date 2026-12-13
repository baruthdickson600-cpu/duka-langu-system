-- ============================================================
-- DukaLangu — KAGUA KINGA YA JEDWALI ZA FEDHA
--
-- HAIBADILISHI KITU. Inasoma tu.
--
-- Jedwali za fedha (payroll, system_expenses, budgets,
-- payment_requests) hazipo kwenye hatua zozote za RLS
-- tulizoandika. Hii inaangalia hali yao halisi.
-- ============================================================

SELECT
  c.relname                                   AS jedwali,
  CASE WHEN c.relrowsecurity THEN 'IMEWASHWA'
       ELSE 'IMEZIMWA — mtu yeyote aliyeingia anaona yote'
  END                                         AS kinga,
  COALESCE(p.idadi, 0)                        AS sheria,
  CASE WHEN c.relrowsecurity AND COALESCE(p.idadi, 0) = 0
         THEN 'IMEWASHWA BILA SHERIA — hakuna anayeona kitu'
       WHEN NOT c.relrowsecurity
         THEN 'WAZI KWA WOTE'
       ELSE 'ina sheria'
  END                                         AS hali
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN (
  SELECT schemaname, tablename, count(*) AS idadi
    FROM pg_policies
   WHERE schemaname = 'public'
   GROUP BY 1, 2
) p ON p.schemaname = n.nspname AND p.tablename = c.relname
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN ('payroll', 'system_expenses', 'budgets',
                    'payment_requests', 'payouts', 'staff_debts',
                    'staff_debt_payments', 'audit_logs')
ORDER BY c.relrowsecurity, c.relname;

-- Nani anaweza kusoma kwa ufunguo wa anon (kivinjari cha mtu yeyote)?
SELECT
  table_name AS jedwali,
  grantee    AS anayeruhusiwa,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS ruhusa
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated')
  AND table_name IN ('payroll', 'system_expenses', 'budgets',
                     'payment_requests', 'payouts')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;
