---
name: service-finance-domain
description: >-
  Use this skill when modifying or debugging customer homecare services, clinic
  work logs, customer records, financial ledger calculations, Satang currency
  handling, service discounts, per-service medication usage cost previews, or
  1-calendar-month retroactive service edits/deletes. Thai triggers: งานเคหะ,
  บริการลูกค้า, ลูกค้า, คลินิก, การเงิน, รายรับ, ส่วนลด, สตางค์, กำไรสุทธิ,
  ค่ายา, แก้บริการย้อนหลัง.
---

# Homecare Service, Clinic & Financial Ledger Domain Rules

Canonical rules verified against `app/actions/serviceActions.ts`, `app/actions/customerActions.ts`, `app/actions/clinicActions.ts`, `lib/conflictEngine.ts`, `lib/dateUtils.ts`, and `types/vendee.ts`.

## 1. Integer Satang Standard

- Store ALL monetary values (service fees, discounts, medication costs, travel/other expenses, shift sale prices, net profit) as **integer Satang** (`1 THB = 100 Satang`) to prevent floating-point drift.
- Use `thbToSatang()` and `satangToThb()` from `lib/conflictEngine.ts` at UI boundaries.

## 2. Service Financial Ledger & Formulas (`lib/conflictEngine.ts`)

- **Core Fields** (`CustomerServiceRecord`):
  - Required: `customerId`, `date` (`YYYY-MM-DD`), `time` (`HH:mm`), `serviceFeeSatang`, `medicationCostSatang` (default `0`).
  - Optional: `discountSatang` (default `0`), `durationHours`, `travelExpenseSatang` (default `0`), `otherExpensesSatang` (default `0`), `note`.
- **Formulas**:
  - `Net Revenue = max(0, serviceFeeSatang - discountSatang)` (`calculateNetRevenueSatang`)
  - `Total Expenses = medicationCostSatang + (travelExpenseSatang ?? 0) + (otherExpensesSatang ?? 0)`
  - `Net Profit = Net Revenue - Total Expenses` (`calculateNetProfitSatang`)
  - `Effective Hourly Rate = durationHours > 0 ? round(Net Profit / durationHours) : null` (`calculateEffectiveHourlyRateSatang`)
  - **Dashboard Period Net**: `sum(Service Net Profit) - Waste Cost - Giveaway Cost` (stock purchases/remaining inventory value are NOT expenses).
  - **Shift Sale Aggregation**: `Total Net Income = sum(Service Net Profit) + sum(paid salePriceSatang)` (`calculateTotalNetIncomeSatang`; only `paymentStatus === "paid"` counts).
- Always use `getServicePricingBreakdownSatang()` / `getServicePricingBreakdown()` to display gross fee, discount, and net revenue consistently across cards and dashboards.

## 3. Medication Usage per Service Event

- Each line (`MedicationUsageLine` in `types/vendee.ts`) records:
  - `medicationId`, `name` (snapshot), `category` (snapshot), `quantity > 0` (decimals allowed, e.g., `0.5` cc / `20` units), `unit` (snapshot), `unitCostSatang` (snapshot), `lineCostSatang = round(quantity × unitCostSatang)`.
- `medicationCostSatang = sum(lineCostSatang)` (`calculateMedicationCostSatang`). Do NOT let users overwrite `medicationCostSatang` when usage lines are present.
- **Cost Source Rule**: Preview unit cost comes from FIFO layers (`lib/stock.ts`) or `refCostPerPackSatang / packSize` (`calculateUnitCostSatang` in `lib/conflictEngine.ts` — legacy selling `price` is **ignored**). Actual cost on `completed` comes from atomic FIFO RPCs (see `medication-stock-domain` skill).
- **Medication Categories** (`MEDICATION_CATEGORIES` / `MEDICATION_CATEGORY_CONFIG`): `botox` (`Botox`), `meso` (`Meso`), `vitamin` (`Vitamin`), `meso_fat` (`MesoFat`), `filler` (`Filler`), `other` (`อื่นๆ` default). Infer legacy uncategorized rows with `resolveMedicationCategory()`.

## 4. Retroactive Service Editing & Deletion (Phase 17)

Separate from the hospital shift day 1–7 cutoff! Uses **`Asia/Bangkok`** via `isServiceDateWithinGracePeriod()` in `lib/dateUtils.ts`:
- **Current Calendar Month** (`YYYY-MM`): edit & delete allowed.
- **Full Previous Calendar Month** (`YYYY-MM`): edit & delete allowed **all month long** (no day-7 cutoff; handles Jan → Dec rollover).
- **Older Months**: permanently locked (`SERVICE_IS_LOCKED`) on both client and server.
- *Creating* new services (`createServiceAction`) has no retroactive date restriction.
- **Status Scope**:
  - `upcoming` and `completed` records (including toggling `upcoming ↔ completed`) are editable within the 1-month calendar grace period on both schedule views and `/customers/[id]`.
  - `cancelled` records remain permanently locked (`isServiceEditable` returns `false`).
- **Consistency**:
  - Retroactive date/time edits MUST still run `checkServiceShiftOverlap()` (exempts Refer/Off shifts).
  - Always persist Server-First via `unwrap()` so `/dashboard` totals stay aligned with Supabase.
  - Coordinate stock RPCs (`consume_stock_for_service`, `restore_stock_for_service`, `reconsume_stock_for_service`) whenever status or medication usages change (see `medication-stock-domain`).

## 5. Clinic Work Logs (`app/actions/clinicActions.ts`)

- Preset shifts (`ClinicPresetShift`): `"12:30 - 17:30"`, `"17:00 - 19:30"`, `"12:30 - 19:30"`.
- Store `date` (`YYYY-MM-DD`), `presetShift`, optional `note`. Persist Server-First via `unwrap()`.

## Key Files & Unit Tests

- Code: `app/actions/serviceActions.ts`, `app/actions/customerActions.ts`, `app/actions/clinicActions.ts`, `lib/conflictEngine.ts`, `lib/dateUtils.ts`, `app/customers/[id]/page.tsx`, `app/components/ModalEditService.tsx`, `app/components/MedicationUsageEditor.tsx`.
- Tests: `lib/__tests__/serviceDiscount.test.ts`, `lib/__tests__/serviceRetroactive.test.ts`, `lib/__tests__/actionHelper.test.ts`.
