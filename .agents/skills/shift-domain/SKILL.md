---
name: shift-domain
description: >-
  Use this skill when modifying or debugging hospital shifts, monthly black
  shift quota, shift swaps, cascading top-up swap chains, swap undo/repair,
  one-way shift transfers, shift sales, conflict detection, retroactive grace
  periods, personal events, or unified event sorting. Thai triggers: เวร, เวรดำ,
  โควตาเวรดำ, เวรแดง OT, เวร Refer, แลกเวร, คืนเวร, แลกต่อยอด, ยกเวร, ขายเวร,
  ธุระส่วนตัว, เรียงลำดับกิจกรรม.
---

# Hospital Shift, Swap, Transfer, Sale & Personal Event Domain Rules

Canonical business invariants reconciled against the live codebase (`app/actions/shiftActions.ts`, `lib/quota.ts`, `lib/conflictEngine.ts`, `lib/dateUtils.ts`, `lib/shiftTransfer.ts`, `lib/shiftSell.ts`, `lib/swapRepair.ts`, `lib/sortEvents.ts`).

## 1. Shift Types, Boundaries & Categories

| `shiftType` | Code | Label | Overlap Window `[start, end)` (`conflictEngine.ts`) | Sort Minute (`sortEvents.ts`) |
| --- | --- | --- | --- | --- |
| `night` | `1` | เวรดึก | `[00:00, 08:00)` (end `07:59:59.999`) | `00:00` |
| `morning` | `2` | เวรเช้า | `[08:00, 16:00)` | `08:00` |
| `afternoon` | `3` | เวรบ่าย | `[16:00, 24:00)` (end `23:59:59.999`) | `16:00` |
| `ctm` | `CTM` | เวร CT เช้า | `[08:00, 12:00)` | `07:30` |
| `cta` | `CTA` | เวร CT บ่าย | `[12:00, 16:00)` | `12:00` |
| `r1` / `r2` | `R1` / `R2` | Refer ทีม 1/2 | `null` (24h standby; exempt from blocking services) | `null` (all-day) |
| `off` | `0` | เวรหยุด | `null` (all-day) | `null` (all-day) |

Categories (`ShiftCategory` in `types/vendee.ts`):
- `black` (**เวรดำ**): Mandatory monthly quota shifts. Cannot be transferred one-way.
- `red` (**เวรแดง / OT**): Overtime/extra shifts. Swappable & transferrable without affecting black quota. Supports `receivedFrom` (e.g., `"พี่เปิ้ล"` → displayed as `OT (รับจาก: [ชื่อ])`).
- `green` (**เวร R / Refer**): Emergency 24h standby (`r1`, `r2`). Quota-exempt; sellable & transferrable.
- `purple` (**เวร CT**): Special CT Scan slots (`ctm`, `cta`).
- `gray` (**เวรออฟ**): Day off / leave.

## 2. Monthly Black Shift Quota (`lib/quota.ts`)

- **Formula**: `quotaHours = countWeekdays(Mon–Fri in month) × 8`, then `quotaShifts = quotaHours / 8` (never hardcode `14`; fallback constant `DEFAULT_BLACK_SHIFT_QUOTA = 22`).
- **Count Invariant**: Count ONLY shifts with `category === "black"` and `status === "active"` inside `[monthStart, nextMonthStart)`, deduplicated by `id`. Exclude `swapped_out`, `sold_out`, `transferred`, `cancelled`, and other colors. Include received `black` shifts that are `active`.
- Single source of truth: calendar widget and dashboard summaries MUST call `lib/quota.ts`.
- Swapping out black shifts below the monthly quota triggers `QUOTA_DEFICIT_WARNING`.

## 3. Shift Safety & Conflict Detection (`lib/conflictEngine.ts`)

- **Forbidden Same-Day Combination**: `night` (`00:00–08:00`) + `morning` (`08:00–16:00`) on the same calendar date is strictly rejected (`INVALID_SHIFT_COMBINATION`).
- **Permitted After `night`**: `night` + `afternoon`, `night` + `r1`/`r2`, or `night` + `ctm`/`cta` on the same day.
- **Service Overlap**: Active `morning`, `afternoon`, `night`, `ctm`, `cta` shifts block homecare services inside `[start, end)` (`CONFLICT_WITH_SHIFT` / `CONFLICT_WITH_SERVICE`). Refer (`r1`/`r2`) and `off` shifts do NOT block services.
- **Personal Event Overlap**: Non-blocking warning (`PERSONAL_EVENT_OVERLAP_WARNING`) when overlapping active shifts (excluding Refer/Off) or non-cancelled services (assumed 1 hr).

## 4. Shift Swaps & Cascading Chains (Phase 10 `shift_swaps`)

- **Dedicated Table**: `public.shift_swaps` stores swap relationships (`given_shift_id`, `received_shift_id`, `swapped_with`, `original_owner`, `swap_date`, `swap_reason`, `swap_history`). `shifts` holds FK `swap_id` ONLY on the given shift (`status: "swapped_out"`). The received shift stays `status: "active"` with `parent_shift_id`.
- **Atomic RPCs**: Execute swaps via `perform_shift_swap` and rollbacks via `undo_shift_swap` (`app/actions/shiftActions.ts`).
- **Top-Up Chains**: A received shift from Swap A can become the given shift in Swap B without `swap_id` collision; preserve `swappedWith` (direct partner), `originalOwner`, and `swapHistory`.
- **Same-Day Same-Type Exception**: Allowed ONLY when converting between `black` and `red` (e.g., Morning Black ↔ Morning Red). Same category on the same date is rejected (`DUPLICATE_SHIFT`).
- **Bidirectional Undo & Hard Delete (Reconciled Truth)**:
  - `undo_shift_swap` accepts either the given shift ID or the received shift ID.
  - Restores original shift to `status: "active"` with `swap_id = NULL`.
  - **Hard-deletes** the `shift_swaps` row AND the received shift inside the same transaction. *(Legacy soft-cancel `status: "cancelled"` is deprecated.)*
- **Downstream Chain Guard (Reconciled Truth)**:
  - If the received shift from Swap A was swapped again in Swap B, undoing Swap A is **strictly blocked** with `DOWNSTREAM_SWAP_ACTIVE`. User must undo Swap B first. *(Legacy 2-option override dialog is superseded.)*
- **Auto-Repair Guard (`lib/swapRepair.ts`)**: When detecting orphan `swapped_out` parents on the client, treat BOTH `active` AND `swapped_out` child shifts as valid parents — otherwise cascading swaps (`A → B → C`) falsely resurrect `A` as `active`.

## 5. One-Way Shift Transfer (`lib/shiftTransfer.ts`) & Shift Sales (`lib/shiftSell.ts`)

- **One-Way Transfer (Phase 11)**:
  - Permitted for **Refer** (`r1`, `r2`, `green`) and **OT** (`red`) ONLY (`INVALID_TRANSFER_OPERATION` for `black`).
  - Sets `status: "transferred"` and `transferMeta` (`recipientName`, `transferredDate`, optional `note`). Non-financial (no Satang, no payment status) and quota-exempt.
  - Hidden from normal active calendar duties; **no hard delete**.
  - Undo (`undoTransferShiftAction`) restores `status: "active"` and clears `transferMeta`.
- **Shift Sale**:
  - Sets `status: "sold_out"` and `saleMeta` (`buyerName`, `salePriceSatang`, `soldDate`, `paymentStatus: "unpaid" | "paid"`, optional `note`).
  - Undo (`undoSellShiftAction`) restores `status: "active"` and clears `saleMeta`.

## 6. Retroactive Grace Period, Locking & Deletion (`lib/dateUtils.ts`)

All checks use **`Asia/Bangkok` (UTC+07:00)**:
- **Grace Window** (`isDateWithinGracePeriod`):
  - **Current month** (`YYYY-MM`): allowed.
  - **Previous month** (`YYYY-MM`): allowed ONLY when today's day of month is **`1–7`**.
  - **Older months**: locked (`SHIFT_IS_LOCKED`).
- **Scope**:
  - **Swap, Undo Swap, Edit, Delete** (Phases 16 & 18): Grace window applies to **ALL shift types** (`isShiftSwapEligible`, `isShiftUndoSwapEligible`, `isShiftLocked`, `isShiftEditable`, `isShiftDeletable`). Destination date on edit/swap must also fall within the grace window.
  - **Transfer / Undo Transfer** (`transferShiftAction`, `undoTransferShiftAction` in `app/actions/shiftActions.ts`): Today/future works for Refer & OT; past grace window currently checks `isRefer && isReferShiftWithinGracePeriod`.
- **UI Warning**: `ModalEditShift` displays an orange warning banner for retroactive edits.
- **Deletion Safety**: Never hard-delete `swapped_out`, `sold_out`, `transferred`, or parent shifts (`DELETION_RESTRICTED`) — require Undo Swap / Undo Sale / Undo Transfer first.

## 7. Personal Events & Unified Event Sorting

- **Personal Event (`personal_event`)**: Fields `title`, `eventDate`, `startTime` & `endTime` (or `isAllDay: true`), optional `notes` (rose/pink accent `#f43f5e`). Keep recording lightweight (avoid mandatory attendee/location inputs).
- **Sorting (`lib/sortEvents.ts`)**: All day/list views MUST use `compareEventsByStartTime` / `sortEventsByStartTime`: date asc → all-day (`null`) first → start minutes asc → `createdAt` tie-breaker only. Never sort primarily by `createdAt`.

## Key Files & Unit Tests

- Code: `app/actions/shiftActions.ts`, `lib/quota.ts`, `lib/conflictEngine.ts`, `lib/dateUtils.ts`, `lib/shiftTransfer.ts`, `lib/shiftSell.ts`, `lib/swapRepair.ts`, `lib/sortEvents.ts`, `app/components/ModalShiftSwap.tsx`, `app/components/ModalEditShift.tsx`, `app/components/ModalTransferShift.tsx`, `app/components/ModalSellShift.tsx`.
- Tests: `lib/__tests__/quota.test.ts`, `shiftSwaps.test.ts`, `swapUndoRepair.test.ts`, `shiftRetroactive.test.ts`, `referRetroactive.test.ts`, `transferShift.test.ts`, `dateUtils.test.ts`, `sortEvents.test.ts`.
