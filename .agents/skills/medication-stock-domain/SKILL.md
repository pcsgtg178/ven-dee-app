---
name: medication-stock-domain
description: >-
  Use this skill when modifying or debugging medication inventory, append-only
  stock ledger, FIFO stock layers, receive/issue/count/reverse stock RPCs,
  negative stock warnings, auto-completing due services, or archiving
  medications. Thai triggers: สต็อกยา, คลังยา, ตัวยา, รับเข้ายา, เบิกยา,
  นับสต็อก, FIFO, ต้นทุนประมาณ, สต็อกติดลบ, กลับรายการ, ปิดงานอัตโนมัติ.
---

# Medication Stock & FIFO Inventory Domain Rules (Phase 14)

Canonical rules verified against `app/actions/stockActions.ts`, `app/actions/serviceActions.ts`, `lib/stock.ts`, `types/vendee.ts`, and `supabase/migrations/20261115_phase14_1_medication_restructure.sql` & `20261115_phase14_3_stock_rpcs.sql`.

## 1. Medication Schema & Separation of Cost vs. Selling Price

- Key fields (`Medications` in `types/vendee.ts`):
  - `packSize`: usage units per pack/bottle (e.g., `200` units/bottle).
  - `packUnit`: package unit label (e.g., `ขวด`, `กล่อง`, `แผง`).
  - `refCostPerPackSatang`: reference cost per pack in Satang (updated by `receive_stock` or manually).
  - `stockOnHand`: cached on-hand balance in usage units (maintained ONLY by stock RPCs).
  - `reorderPointPacks`: low-stock alert threshold in packs (`0` disables alert).
  - `isArchived`: hides retired/merged medications while keeping historical snapshots readable.
- **Selling Price Rule**: Legacy `price` / `price_satang` is reference-only and MUST NEVER be used to compute inventory or service medication cost.
- No `medication_promotions` table exists in the schema (intentionally omitted in Phase 14.1 migration).

## 2. Append-Only Ledger & Transactional RPCs

- `stock_movements` is **append-only**: NEVER `UPDATE` or `DELETE` historical movement rows. To undo a mistake, call `reverse_stock_movement`, which inserts a `reversal` row.
- `stock_layers` tracks remaining FIFO lots (`received_at`, `qty_received`, `qty_remaining`, `unit_cost_satang`).
- Movement types (`StockMovementType`): `receive`, `use`, `waste`, `giveaway`, `adjust`, `reversal`.
- Issue reasons (`StockIssueReason`): `expired`, `damaged`, `personal`, `free`, `sample`, `other`.
- **All stock mutations MUST run via atomic PostgreSQL RPCs**:
  - `receive_stock` — add stock layer (after offsetting negative deficit).
  - `issue_stock` — deduct `waste` / `giveaway` via FIFO.
  - `adjust_stock_to_count` — reconcile stock to physical count.
  - `reverse_stock_movement` — append reversal compensating entry.
  - `consume_stock_for_service` — deduct FIFO layers when service completes.
  - `restore_stock_for_service` — restore stock when reverting/cancelling/deleting a service.
  - `reconsume_stock_for_service` — restore & re-deduct when editing usages on a completed service.
  - `complete_due_services` — auto-complete past-due `upcoming` services (`Asia/Bangkok`).
- Always parse RPC errors in `app/actions/stockActions.ts` (`parseRpcError`) to preserve domain codes (`LOCAL_ONLY_MEDICATION`, `MEDICATION_HAS_MOVEMENTS`, `STOCK_RPC_ERROR`).

## 3. FIFO Costing & Negative Stock Policy

- Consume oldest `stock_layers` by `received_at` first.
- If on-hand quantity is insufficient:
  - Value the shortfall at `ref_cost_per_pack_satang / pack_size` and flag `is_estimated_cost = true`.
  - Allow negative stock (non-blocking) and return warning `{ code: "STOCK_NEGATIVE", medicationId, onHand }` in `ActionResult.warnings`.
- **Subsequent Receive (D9)**: `receive_stock` first absorbs any negative deficit before assigning `qty_remaining` on the new layer. Do NOT retroactively rewrite costs of past completed services.

## 4. Consumption Timing, Auto-Complete & Cascade Safety

- **`upcoming` services**: Do NOT deduct real stock; show estimated FIFO cost via `lib/stock.ts`.
- **`completed` services**: Deduct real stock via `consume_stock_for_service` (either manually or via `complete_due_services` in `Asia/Bangkok`).
- **Revert `completed → upcoming`**: MUST call `restore_stock_for_service` and set `auto_complete_opt_out = true` so `complete_due_services` does not immediately re-complete the service.
- **Cancel / Delete Service / Delete Customer**: MUST call `restore_stock_for_service` BEFORE deleting or cancelling (`serviceActions.ts`).

## 5. Archive vs. Delete

- Any medication referenced by `stock_movements` CANNOT be hard-deleted (`MEDICATION_HAS_MOVEMENTS`).
- Set `is_archived = true` instead and hide archived medications from creation/usage selectors (`MedicationUsageEditor`) while preserving past ledger/service history.

## 6. Pure Helpers (`lib/stock.ts`) & UI Notes

- Reuse `packsToUnits()`, `formatOnHand()`, `isLowStock()`, `isNegativeStock()`, `isPackSizeUnset()`, and FIFO estimator helpers in `lib/stock.ts`.
- Notice `isLowStock()` triggers when `reorderPointPacks > 0` and `0 <= stockOnHand < reorderPointPacks * packSize` (negative stock is checked separately by `isNegativeStock()`).
- Stock & medication modals must support vertical scrolling with max-height on mobile and follow the creation form reset policy.
- Stock history ledger (`ModalStockHistory`) links directly to the associated customer service (`/customers/[id]?serviceId=...`).

## Key Files & Unit Tests

- Code: `app/actions/stockActions.ts`, `app/actions/serviceActions.ts`, `app/actions/medicationActions.ts`, `lib/stock.ts`, `app/components/ModalStockReceive.tsx`, `ModalStockIssue.tsx`, `ModalStockCount.tsx`, `ModalStockHistory.tsx`, `MedicationUsageEditor.tsx`.
- Migrations: `supabase/migrations/20261106_medication_stock.sql`, `20261115_phase14_1_medication_restructure.sql`, `20261115_phase14_3_stock_rpcs.sql`, `20261201_repair_stock_and_service_costs.sql`.
- Tests: `lib/__tests__/stock.test.ts`.
