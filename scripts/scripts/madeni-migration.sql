-- ============================================================
-- DukaLangu — MADENI YA WAFANYAKAZI
--
-- Endesha kwenye Supabase SQL Editor. Salama kuendesha mara nyingi.
--
-- Mhasibu anaandika madeni kwenye akaunti za wafanyakazi wote,
-- pamoja na yake mwenyewe. Hilo ndilo linalofanya kinga hapa
-- iwe muhimu kuliko urahisi:
--
--  1. KIASI HAKIHARIRIWI. Deni likikosewa, linafutwa kwa sababu
--     iliyoandikwa, na jipya linaandikwa. Hakuna kubadilisha
--     kimyakimya — kila kitu kinabaki kwenye rekodi.
--
--  2. MHASIBU HAWEZI KUJIFUTIA DENI LAKE. Anayeandika si yeye
--     anayefuta. Msimamizi pekee ndiye anayefuta la mhasibu.
--
--  3. MALIPO YANATHIBITISHWA NA SERVER PEKEE. Kivinjari
--     kinaweza kuanzisha malipo (pending), hakiwezi kamwe
--     kuyageuza kuwa 'paid'. Hiyo ni kazi ya webhook ya
--     Snippe, inayotumia service_role.
--
--  4. SALIO HALIHIFADHIWI. Linahesabiwa kutoka malipo
--     yaliyothibitishwa. Salio lililohifadhiwa ni namba
--     inayoweza kuandikwa — na haya ni madeni ya watu.
-- ============================================================

-- ---------- JEDWALI ----------
CREATE TABLE IF NOT EXISTS staff_debts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL,
  jina        TEXT,                 -- nakala ya jina wakati wa kuandika
  cheo        TEXT,
  kichwa      TEXT NOT NULL,        -- deni ni la nini
  maelezo     TEXT,
  amount      NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  due_date    DATE,
  status      TEXT NOT NULL DEFAULT 'unpaid'
              CHECK (status IN ('unpaid','partial','paid','cancelled')),
  created_by      UUID,
  created_by_name TEXT,
  created_at      TIMESTAMPTZ DEFAULT now(),
  cancelled_by      UUID,
  cancelled_by_name TEXT,
  cancelled_reason  TEXT,
  cancelled_at      TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS staff_debt_payments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id       UUID NOT NULL REFERENCES staff_debts(id) ON DELETE RESTRICT,
  user_id       UUID NOT NULL,
  amount        NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  phone         TEXT,
  njia          TEXT NOT NULL DEFAULT 'simu' CHECK (njia IN ('simu','mkono')),
  provider_ref  TEXT UNIQUE,
  external_id   TEXT,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','paid','failed')),
  recorded_by      UUID,            -- kwa malipo ya mkononi
  recorded_by_name TEXT,
  created_at    TIMESTAMPTZ DEFAULT now(),
  paid_at       TIMESTAMPTZ
);

-- Alama ya SMS ya deni jipya: ikiwa imewekwa, haitumwi tena.
-- Mhasibu akibofya mara mbili, mfanyakazi hapokei SMS mbili.
ALTER TABLE staff_debts ADD COLUMN IF NOT EXISTS sms_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS staff_debts_user_idx    ON staff_debts (user_id);
CREATE INDEX IF NOT EXISTS staff_debts_status_idx  ON staff_debts (status);
CREATE INDEX IF NOT EXISTS staff_debt_pay_debt_idx ON staff_debt_payments (debt_id);
CREATE INDEX IF NOT EXISTS staff_debt_pay_user_idx ON staff_debt_payments (user_id);

-- Deni haliwezi kuandikwa kwa mtu asiyekuwepo
DO $k$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='staff_debts_user_fk') THEN
    ALTER TABLE staff_debts ADD CONSTRAINT staff_debts_user_fk
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;
  END IF;
END $k$;

-- ---------- SALIO LINALOHESABIWA ----------
-- Chanzo kimoja cha ukweli. Kurasa zote zinasoma hapa.
--
-- security_invoker = true NI LAZIMA. Bila yake, view inakimbia
-- kwa ruhusa za MWENYE view, si za anayeisoma — yaani inapita
-- kinga ya jedwali kabisa. Kila mfanyakazi angeona madeni ya
-- kila mtu, pamoja na advance ya mshahara ya mhasibu.
-- Nililithibitisha hili kwenye Postgres: bila mstari huu,
-- wakala alikuwa anaona madeni yote mawili.
DROP VIEW IF EXISTS staff_debts_view;
CREATE VIEW staff_debts_view WITH (security_invoker = true) AS
SELECT
  d.*,
  COALESCE(p.kulipwa, 0)                                   AS kulipwa,
  GREATEST(0, d.amount - COALESCE(p.kulipwa, 0))           AS salio,
  CASE
    WHEN d.status = 'cancelled'                       THEN 'cancelled'
    WHEN COALESCE(p.kulipwa,0) >= d.amount            THEN 'paid'
    WHEN COALESCE(p.kulipwa,0) > 0                    THEN 'partial'
    ELSE 'unpaid'
  END                                                      AS hali,
  (d.due_date IS NOT NULL
     AND d.status <> 'cancelled'
     AND COALESCE(p.kulipwa,0) < d.amount
     AND d.due_date < ((now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date)) AS limechelewa
FROM staff_debts d
LEFT JOIN (
  SELECT debt_id, SUM(amount) AS kulipwa
  FROM staff_debt_payments WHERE status = 'paid' GROUP BY debt_id
) p ON p.debt_id = d.id;

-- ---------- MSAIDIZI WA VYEO ----------
-- lower(btrim(...)) kwa makusudi: safu halisi zina nafasi na
-- herufi kubwa (' Accountant '), na ulinganisho wa moja kwa
-- moja ulikwisha kuzuia mfanyakazi halisi.
CREATE OR REPLACE FUNCTION dl_cheo_changu()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $f$
  SELECT lower(btrim(COALESCE(role,''))) FROM users
   WHERE id = auth.uid() AND COALESCE(is_active, true)
$f$;
GRANT EXECUTE ON FUNCTION dl_cheo_changu() TO authenticated, service_role;

-- ---------- KINGA ----------
ALTER TABLE staff_debts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_debt_payments ENABLE ROW LEVEL SECURITY;

-- KUSOMA: kila mtu anaona lake; mhasibu na msimamizi wanaona yote.
DROP POLICY IF EXISTS dl_madeni_soma ON staff_debts;
CREATE POLICY dl_madeni_soma ON staff_debts FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR dl_cheo_changu() IN ('accountant','admin'));

DROP POLICY IF EXISTS dl_malipo_soma ON staff_debt_payments;
CREATE POLICY dl_malipo_soma ON staff_debt_payments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR dl_cheo_changu() IN ('accountant','admin'));

-- KUANDIKA DENI: mhasibu na msimamizi pekee.
DROP POLICY IF EXISTS dl_madeni_andika ON staff_debts;
CREATE POLICY dl_madeni_andika ON staff_debts FOR INSERT TO authenticated
  WITH CHECK (dl_cheo_changu() IN ('accountant','admin'));

-- KUBADILISHA DENI: HAKUNA.
--
-- Hakuna policy ya UPDATE wala DELETE kwa makusudi. Kiasi,
-- mdaiwa na kichwa havibadiliki baada ya kuandikwa — hata na
-- msimamizi. Kufuta kunafanywa na function ya chini, ambayo
-- inakagua nani anafuta nini, na inaacha rekodi.

-- KUANZISHA MALIPO: kila mtu anaanzisha ya kwake, na YAKIWA
-- 'pending' PEKEE. Kugeuza kuwa 'paid' ni kazi ya webhook.
DROP POLICY IF EXISTS dl_malipo_anzisha ON staff_debt_payments;
CREATE POLICY dl_malipo_anzisha ON staff_debt_payments FOR INSERT TO authenticated
  WITH CHECK (
    status = 'pending'
    AND (
      (njia = 'simu'  AND user_id = auth.uid())
      OR
      -- Malipo ya mkononi (mtu amelipa fedha taslimu) — mhasibu
      -- au msimamizi anayaandika. Bado yanaonekana kwa wote na
      -- SMS inakwenda kwa msimamizi, kwa hiyo mhasibu
      -- anayejisamehe anaonekana.
      (njia = 'mkono' AND dl_cheo_changu() IN ('accountant','admin'))
    )
  );

-- KUBADILISHA MALIPO: HAKUNA policy ya UPDATE/DELETE.
-- Webhook inatumia service_role, ambayo inapita RLS.

-- Kivinjari: kusoma na kuanzisha pekee. Hakuna UPDATE wala DELETE.
GRANT SELECT, INSERT ON staff_debts         TO authenticated;
GRANT SELECT, INSERT ON staff_debt_payments TO authenticated;
GRANT SELECT ON staff_debts_view TO authenticated;

-- Server (webhook ya Snippe) — ndiyo pekee inayothibitisha malipo.
-- Inatolewa wazi hapa badala ya kutegemea mipangilio ya Supabase,
-- ili webhook isigome kimyakimya na mtu akalipa bila deni
-- kupungua.
GRANT SELECT, INSERT, UPDATE ON staff_debts         TO service_role;
GRANT SELECT, INSERT, UPDATE ON staff_debt_payments TO service_role;
GRANT SELECT ON staff_debts_view TO service_role;

-- ============================================================
-- KUFUTA DENI
--
-- Si DELETE: safu inabaki, imewekwa alama ya 'cancelled' pamoja
-- na nani alifuta, lini na kwa nini. Deni lililofutwa bado
-- linaonekana kwenye rekodi — ndiyo maana ya uwazi.
-- ============================================================
CREATE OR REPLACE FUNCTION dl_deni_futa(p_id UUID, p_sababu TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $f$
DECLARE
  v_cheo TEXT := dl_cheo_changu();
  v_me   UUID := auth.uid();
  v_d    staff_debts%ROWTYPE;
  v_lipwa NUMERIC;
BEGIN
  IF v_me IS NULL THEN RETURN jsonb_build_object('ok',false,'kosa','Hujaingia mfumoni.'); END IF;
  IF v_cheo NOT IN ('accountant','admin') THEN
    RETURN jsonb_build_object('ok',false,'kosa','Hauruhusiwi kufuta madeni.');
  END IF;
  IF btrim(COALESCE(p_sababu,'')) = '' THEN
    RETURN jsonb_build_object('ok',false,'kosa','Andika sababu ya kufuta.');
  END IF;

  SELECT * INTO v_d FROM staff_debts WHERE id = p_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'kosa','Deni halijapatikana.'); END IF;
  IF v_d.status = 'cancelled' THEN
    RETURN jsonb_build_object('ok',false,'kosa','Deni hili tayari limefutwa.');
  END IF;

  SELECT COALESCE(SUM(amount),0) INTO v_lipwa
    FROM staff_debt_payments WHERE debt_id = p_id AND status = 'paid';
  IF v_lipwa > 0 THEN
    RETURN jsonb_build_object('ok',false,'kosa',
      'Deni lenye malipo haliwezi kufutwa. Lipwe lililobaki badala yake.');
  END IF;

  -- Mhasibu hawezi kujifutia deni lake mwenyewe
  IF v_cheo = 'accountant' AND v_d.user_id = v_me THEN
    RETURN jsonb_build_object('ok',false,'kosa',
      'Huwezi kufuta deni lako mwenyewe. Mwombe msimamizi alifute.');
  END IF;

  UPDATE staff_debts SET
    status = 'cancelled',
    cancelled_by = v_me,
    cancelled_by_name = (SELECT name FROM users WHERE id = v_me),
    cancelled_reason = btrim(p_sababu),
    cancelled_at = now()
  WHERE id = p_id;

  RETURN jsonb_build_object('ok',true,'deni',(SELECT to_jsonb(x) FROM staff_debts x WHERE x.id = p_id));
END $f$;

REVOKE ALL ON FUNCTION dl_deni_futa(UUID,TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dl_deni_futa(UUID,TEXT) TO authenticated;

-- ============================================================
-- WENYE MADENI (kwa ukumbusho wa asubuhi)
--
-- Inatumiwa na cron kupitia service_role. Inarudisha mtu mmoja
-- kwa kila mdaiwa, si deni moja kwa kila safu — SMS moja kwa
-- mtu, si tano.
-- ============================================================
CREATE OR REPLACE FUNCTION dl_wadaiwa()
RETURNS TABLE (
  user_id UUID, jina TEXT, phone TEXT, role TEXT,
  salio NUMERIC, madeni INT, zimechelewa INT, tarehe_karibu DATE
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $f$
  SELECT u.id, u.name, u.phone, u.role,
         SUM(v.salio)::NUMERIC,
         COUNT(*)::INT,
         COUNT(*) FILTER (WHERE v.limechelewa)::INT,
         MIN(v.due_date)
  FROM staff_debts_view v
  JOIN users u ON u.id = v.user_id
  WHERE v.salio > 0 AND v.hali <> 'cancelled'
    AND COALESCE(u.is_active, true)
    AND COALESCE(u.phone,'') <> ''
  GROUP BY u.id, u.name, u.phone, u.role
  ORDER BY SUM(v.salio) DESC
$f$;
GRANT EXECUTE ON FUNCTION dl_wadaiwa() TO service_role, authenticated;

NOTIFY pgrst, 'reload schema';

SELECT 'MADENI SAWA — mhasibu anaandika, msimamizi anasahihisha, server pekee inathibitisha malipo.' AS status;
