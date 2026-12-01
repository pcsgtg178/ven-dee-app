-- Migration: Repair stock ledger, merge duplicate "Red lava", recompute upcoming service costs
-- Date: 2026-12-01
-- Append-only ledger rule (DOMAIN_RULES §3.7): nothing is deleted; mistakes are cancelled with reversal rows.
-- The whole script runs in ONE transaction and aborts (rolls back) if the final consistency assertions fail.

BEGIN;

-- ---------------------------------------------------------------------------
-- 0. Helper: FIFO cost estimate for [skip, skip+qty) units of a medication
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._tmp_fifo_estimate(p_med UUID, p_skip NUMERIC, p_qty NUMERIC)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
  v_layer RECORD;
  v_skip NUMERIC := COALESCE(p_skip, 0);
  v_need NUMERIC := COALESCE(p_qty, 0);
  v_avail NUMERIC;
  v_take NUMERIC;
  v_cost NUMERIC := 0;
  v_med public.medications%ROWTYPE;
BEGIN
  FOR v_layer IN
    SELECT * FROM public.stock_layers
     WHERE medication_id = p_med AND qty_remaining > 0
     ORDER BY received_at ASC, created_at ASC, id ASC
  LOOP
    EXIT WHEN v_need <= 0;
    v_avail := v_layer.qty_remaining;
    IF v_skip > 0 THEN
      v_take := LEAST(v_skip, v_avail);
      v_skip := v_skip - v_take;
      v_avail := v_avail - v_take;
    END IF;
    v_take := LEAST(v_need, v_avail);
    v_cost := v_cost + ROUND(v_take * v_layer.unit_cost_satang);
    v_need := v_need - v_take;
  END LOOP;

  IF v_need > 0 THEN
    SELECT * INTO v_med FROM public.medications WHERE id = p_med;
    IF FOUND AND COALESCE(v_med.pack_size, 0) > 0 AND COALESCE(v_med.ref_cost_per_pack_satang, 0) > 0 THEN
      v_cost := v_cost + ROUND(v_need * v_med.ref_cost_per_pack_satang / v_med.pack_size);
    END IF;
  END IF;
  RETURN v_cost;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. Merge duplicate "Red lava": keep 570e08c2 as per-bottle item (1 bottle = 1 bottle, 950 THB/bottle, 5 on hand)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_keep UUID := '570e08c2-50be-4c5a-9e28-b7b92be49f32';
  v_dup  UUID := 'f689409f-2279-46b1-8a46-22bb4e506bc1';
  v_mov  UUID;
BEGIN
  -- cancel both receive movements (each layer is still untouched)
  FOR v_mov IN
    SELECT id FROM public.stock_movements
     WHERE medication_id IN (v_keep, v_dup) AND type = 'receive' AND reversed = false
  LOOP
    PERFORM public.reverse_stock_movement(v_mov, 'ยุบรวมตัวยา Red lava ซ้ำ');
  END LOOP;

  UPDATE public.medications
     SET is_archived = true, updated_at = NOW()
   WHERE id = v_dup;

  UPDATE public.medications
     SET size = '1', pack_size = 1, unit = 'ขวด', pack_unit = 'ขวด', price = 0,
         ref_cost_per_pack_satang = 95000, updated_at = NOW()
   WHERE id = v_keep;

  PERFORM public.receive_stock(v_keep, 5, 95000, NULL, '2026-12-01T11:02:58.985+00:00'::timestamptz,
                               'รับเข้า Red lava 5 ขวด @ 950 บาท (ซ่อมข้อมูล)');

  UPDATE public.customer_services
     SET medication_usages = (
       SELECT COALESCE(jsonb_agg(
         CASE WHEN u->>'medicationId' = v_dup::text
              THEN jsonb_set(u, '{medicationId}', to_jsonb(v_keep::text))
              ELSE u END), '[]'::jsonb)
       FROM jsonb_array_elements(medication_usages) u)
   WHERE medication_usages::text LIKE '%' || v_dup::text || '%';
END $$;

-- ---------------------------------------------------------------------------
-- 2. Duplicate NABUTA receive (16 Nov 18:46, 4 bottles @1,900) — cancel manually
--    (reverse_stock_movement refuses because its layer absorbed old negative stock)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_mov public.stock_movements%ROWTYPE;
BEGIN
  SELECT * INTO v_mov FROM public.stock_movements
   WHERE id = 'e1bd5d22-5bc0-43b4-bb9a-f67ad94f6c9a' AND reversed = false;
  IF FOUND THEN
    INSERT INTO public.stock_movements (medication_id, type, quantity, cost_satang, is_estimated_cost,
                                        reverses_movement_id, occurred_at, note)
    VALUES (v_mov.medication_id, 'reversal', -v_mov.quantity, v_mov.cost_satang, false,
            v_mov.id, NOW(), 'ยกเลิกรายการรับเข้าซ้ำ 16 พ.ย. (ซ่อมข้อมูล)');
    UPDATE public.stock_movements SET reversed = true WHERE id = v_mov.id;
    UPDATE public.stock_layers SET qty_remaining = 0 WHERE receive_movement_id = v_mov.id;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 3. Cancel pre-go-live "use" movements (occurred before 16 Nov 2026) that drove stock negative
-- ---------------------------------------------------------------------------
CREATE TEMP TABLE _precut_deficit ON COMMIT DROP AS
SELECT medication_id, SUM(-quantity) AS deficit
  FROM public.stock_movements m
 WHERE type = 'use' AND reversed = false
   AND occurred_at < '2026-11-16T00:00:00+07:00'::timestamptz
   AND NOT EXISTS (SELECT 1 FROM public.stock_layer_consumptions c WHERE c.movement_id = m.id)
 GROUP BY medication_id;

INSERT INTO public.stock_movements (medication_id, type, quantity, cost_satang, is_estimated_cost,
                                    service_id, reverses_movement_id, occurred_at, note)
SELECT m.medication_id, 'reversal', -m.quantity, 0, true, m.service_id, m.id, NOW(),
       'ล้างผลกระทบงานก่อนเริ่มระบบสต็อก (ซ่อมข้อมูล)'
  FROM public.stock_movements m
 WHERE m.type = 'use' AND m.reversed = false
   AND m.occurred_at < '2026-11-16T00:00:00+07:00'::timestamptz
   AND NOT EXISTS (SELECT 1 FROM public.stock_layer_consumptions c WHERE c.movement_id = m.id);

UPDATE public.stock_movements m
   SET reversed = true
 WHERE m.type = 'use' AND m.reversed = false
   AND m.occurred_at < '2026-11-16T00:00:00+07:00'::timestamptz
   AND NOT EXISTS (SELECT 1 FROM public.stock_layer_consumptions c WHERE c.movement_id = m.id);

-- ---------------------------------------------------------------------------
-- 4. Give the absorbed deficit back to the FIFO layers that swallowed it
--    (NABUTA excluded: its deficit was absorbed by the duplicate receive cancelled in step 2)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_def RECORD;
  v_layer RECORD;
  v_left NUMERIC;
  v_real_cons NUMERIC;
  v_absorbed NUMERIC;
  v_add NUMERIC;
BEGIN
  FOR v_def IN SELECT * FROM _precut_deficit
                WHERE medication_id <> 'eb296ae3-bd2e-475b-aad5-fe7aa1289909'
  LOOP
    v_left := v_def.deficit;
    FOR v_layer IN
      SELECT l.* FROM public.stock_layers l
        JOIN public.stock_movements rm ON rm.id = l.receive_movement_id AND rm.reversed = false
       WHERE l.medication_id = v_def.medication_id
       ORDER BY l.received_at ASC, l.created_at ASC, l.id ASC
    LOOP
      EXIT WHEN v_left <= 0;
      SELECT COALESCE(SUM(c.quantity), 0) INTO v_real_cons
        FROM public.stock_layer_consumptions c
        JOIN public.stock_movements um ON um.id = c.movement_id AND um.reversed = false
       WHERE c.layer_id = v_layer.id;
      v_absorbed := v_layer.qty_received - v_layer.qty_remaining - v_real_cons;
      v_add := LEAST(v_left, GREATEST(v_absorbed, 0));
      IF v_add > 0 THEN
        UPDATE public.stock_layers SET qty_remaining = qty_remaining + v_add WHERE id = v_layer.id;
        v_left := v_left - v_add;
      END IF;
    END LOOP;
    IF v_left > 0 THEN
      RAISE EXCEPTION 'REPAIR_FAILED: could not restore % units for medication %', v_left, v_def.medication_id;
    END IF;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 5. Recompute stock_on_hand from the ledger and assert it matches FIFO layers
-- ---------------------------------------------------------------------------
UPDATE public.medications m
   SET stock_on_hand = COALESCE((SELECT SUM(quantity) FROM public.stock_movements s WHERE s.medication_id = m.id), 0),
       updated_at = NOW();

DO $$
DECLARE
  v_bad RECORD;
BEGIN
  SELECT m.name, m.stock_on_hand,
         COALESCE((SELECT SUM(qty_remaining) FROM public.stock_layers l WHERE l.medication_id = m.id), 0) AS layers
    INTO v_bad
    FROM public.medications m
   WHERE m.stock_on_hand >= 0
     AND m.stock_on_hand <> COALESCE((SELECT SUM(qty_remaining) FROM public.stock_layers l WHERE l.medication_id = m.id), 0)
   LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'REPAIR_FAILED: stock_on_hand (%) <> layers (%) for %', v_bad.stock_on_hand, v_bad.layers, v_bad.name;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 6. Recompute upcoming services' medication cost from current FIFO layers / reference cost (never the selling price)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_svc RECORD;
  v_u JSONB;
  v_new JSONB;
  v_cum JSONB;
  v_med TEXT;
  v_qty NUMERIC;
  v_skip NUMERIC;
  v_line NUMERIC;
  v_total NUMERIC;
BEGIN
  FOR v_svc IN
    SELECT id, medication_usages FROM public.customer_services
     WHERE status = 'upcoming' AND jsonb_typeof(medication_usages) = 'array' AND jsonb_array_length(medication_usages) > 0
  LOOP
    v_new := '[]'::jsonb; v_cum := '{}'::jsonb; v_total := 0;
    FOR v_u IN SELECT * FROM jsonb_array_elements(v_svc.medication_usages)
    LOOP
      v_med := v_u->>'medicationId';
      v_qty := COALESCE((v_u->>'quantity')::NUMERIC, 0);
      IF v_qty > 0 AND v_med ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
        v_skip := COALESCE((v_cum->>v_med)::NUMERIC, 0);
        v_line := public._tmp_fifo_estimate(v_med::UUID, v_skip, v_qty);
        v_cum := jsonb_set(v_cum, ARRAY[v_med], to_jsonb(v_skip + v_qty));
        v_u := v_u || jsonb_build_object('lineCostSatang', v_line, 'unitCostSatang', ROUND(v_line / v_qty));
        v_total := v_total + v_line;
      END IF;
      v_new := v_new || jsonb_build_array(v_u);
    END LOOP;
    UPDATE public.customer_services
       SET medication_usages = v_new, medication_cost_satang = v_total::BIGINT
     WHERE id = v_svc.id;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 7. Prevent duplicate active medication names
-- ---------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS idx_medications_unique_active_name
  ON public.medications (LOWER(BTRIM(name)))
  WHERE is_archived = false;

DROP FUNCTION IF EXISTS public._tmp_fifo_estimate(UUID, NUMERIC, NUMERIC);

COMMIT;
