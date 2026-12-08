-- ============================================================
-- DukaLangu — KILA MFANYAKAZI AJAZE TAARIFA ZAKE MWENYEWE
--
-- Endesha kwenye Supabase SQL Editor. Salama kuendesha mara nyingi.
-- Inahitaji wafanyakazi-migration.sql iwe imeshaendeshwa.
--
-- KWANINI SI POLICY YA KAWAIDA?
--
-- Tungeweza kuruhusu "kila mtu asasishe safu yake" kwa RLS.
-- Lakini RLS inalinda SAFU, si NGUZO: afisa masoko angeweza
-- kutuma role='admin' kwenye ombi lile lile la kujaza NIDA, na
-- kujifanya msimamizi. Hakuna njia nzuri ya kuzuia hilo kwa
-- policy pekee.
--
-- Kwa hiyo tunatumia function. Function inajua NGUZO ZIPI
-- zinaruhusiwa — cheo, hali ya kazi na promo code haziguswi
-- kabisa. Hata mtu akibadilisha msimbo wa kivinjari, database
-- haitakubali.
-- ============================================================

CREATE OR REPLACE FUNCTION dl_wasifu_wangu(
  p_name            TEXT DEFAULT NULL,
  p_phone           TEXT DEFAULT NULL,
  p_nida            TEXT DEFAULT NULL,
  p_tarehe_kuzaliwa DATE DEFAULT NULL,
  p_jinsia          TEXT DEFAULT NULL,
  p_anwani          TEXT DEFAULT NULL,
  p_cheo_kazi       TEXT DEFAULT NULL,
  p_tarehe_kuanza   DATE DEFAULT NULL,
  p_ndugu_jina      TEXT DEFAULT NULL,
  p_ndugu_simu      TEXT DEFAULT NULL,
  p_maelezo         TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $f$
DECLARE
  v_id   UUID := auth.uid();
  v_hai  BOOLEAN;
  v_out  JSONB;
  v_simu TEXT;
  v_ndg  TEXT;
BEGIN
  IF v_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Hujaingia mfumoni.');
  END IF;

  SELECT COALESCE(is_active, true) INTO v_hai FROM users WHERE id = v_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Akaunti yako haipo kwenye mfumo.');
  END IF;
  IF NOT v_hai THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Akaunti yako imezimwa. Wasiliana na msimamizi.');
  END IF;

  -- Jina na simu ni lazima: bila simu hapokei arifa yoyote.
  IF btrim(COALESCE(p_name, '')) = '' THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Jina linahitajika.');
  END IF;
  -- Ukaguzi wa simu bila regex yenye nanga ya mwisho.
  --
  -- Hapo awali hapa kulikuwa na nanga ya mwisho ya regex. Alama
  -- ile ya dola ndani ya maandishi ilikuwa inachanganya SQL
  -- Editor ya Supabase: iliidhani ni mwisho wa block, ikalalamika
  -- "unterminated dollar-quoted string". Ukaguzi huu unafanya
  -- kazi ile ile bila kutumia alama ya dola wala mkwaju.
  v_simu := regexp_replace(COALESCE(p_phone, ''), '[^0-9+]', '', 'g');
  IF NOT (
       (length(v_simu) = 10 AND left(v_simu, 1) = '0')
    OR (length(v_simu) = 12 AND left(v_simu, 3) = '255')
    OR (length(v_simu) = 13 AND left(v_simu, 4) = '+255')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Namba ya simu si sahihi.');
  END IF;
  IF p_jinsia IS NOT NULL AND p_jinsia NOT IN ('ke','me') THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Jinsia si sahihi.');
  END IF;

  -- NIDA ya mtu mwingine haiwezi kuchukuliwa
  IF COALESCE(p_nida,'') <> '' AND EXISTS (
    SELECT 1 FROM users u
    WHERE u.nida = regexp_replace(p_nida, '[\s-]', '', 'g') AND u.id <> v_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'kosa',
      'NIDA hii tayari imesajiliwa kwa mfanyakazi mwingine. Hakiki namba yako.');
  END IF;

  v_ndg := NULLIF(regexp_replace(COALESCE(p_ndugu_simu, ''), '[^0-9+]', '', 'g'), '');

  -- Nguzo hizi PEKEE. role, is_active, promo_code, business_id,
  -- email na commission_rate haziguswi kwa makusudi.
  UPDATE users SET
    name            = btrim(p_name),
    phone           = v_simu,
    nida            = NULLIF(regexp_replace(COALESCE(p_nida,''), '[\s-]', '', 'g'), ''),
    tarehe_kuzaliwa = p_tarehe_kuzaliwa,
    jinsia          = p_jinsia,
    anwani          = NULLIF(btrim(COALESCE(p_anwani,'')), ''),
    cheo_kazi       = NULLIF(btrim(COALESCE(p_cheo_kazi,'')), ''),
    tarehe_kuanza   = p_tarehe_kuanza,
    ndugu_jina      = NULLIF(btrim(COALESCE(p_ndugu_jina,'')), ''),
    ndugu_simu      = v_ndg,
    maelezo         = NULLIF(btrim(COALESCE(p_maelezo,'')), '')
  WHERE id = v_id;

  SELECT to_jsonb(u) - 'password' INTO v_out FROM users u WHERE u.id = v_id;
  RETURN jsonb_build_object('ok', true, 'mtu', v_out);

EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'kosa',
      'NIDA hii tayari imesajiliwa kwa mfanyakazi mwingine.');
  WHEN check_violation THEN
    RETURN jsonb_build_object('ok', false, 'kosa', 'Taarifa moja haikubaliki. Hakiki tarehe na jinsia.');
END $f$;

REVOKE ALL ON FUNCTION dl_wasifu_wangu(TEXT,TEXT,TEXT,DATE,TEXT,TEXT,TEXT,DATE,TEXT,TEXT,TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dl_wasifu_wangu(TEXT,TEXT,TEXT,DATE,TEXT,TEXT,TEXT,DATE,TEXT,TEXT,TEXT) TO authenticated;

-- ============================================================
-- Kusoma wasifu wangu mwenyewe.
--
-- Inahitajika kwa sababu kinga ya users inaweza kumzuia
-- mfanyakazi asiye msimamizi kujisoma mwenyewe.
-- ============================================================
CREATE OR REPLACE FUNCTION dl_wasifu_soma()
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $f$
  SELECT to_jsonb(u) - 'password' FROM users u WHERE u.id = auth.uid()
$f$;

REVOKE ALL ON FUNCTION dl_wasifu_soma() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dl_wasifu_soma() TO authenticated;

NOTIFY pgrst, 'reload schema';

SELECT 'SAWA — kila mfanyakazi sasa anaweza kujaza taarifa zake mwenyewe.' AS status;
