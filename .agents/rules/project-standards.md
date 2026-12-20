# Project Tech Stack & Coding Standards

Always-on architecture and engineering standards for `ven-dee-app`. Load task-specific domain rules from `.agents/skills/` instead of duplicating them here.

## 1. Stack & Architecture

- **App Model**: Single-user personal companion PWA (Thai UI). No multi-tenant isolation or Express.js backend.
- **Framework**: Next.js `16.3.5` (App Router only — no Pages Router, no `getStaticProps` / `getServerSideProps`), React `19`.
- **Language**: TypeScript (`strict: true`). Canonical types and config maps live in `types/vendee.ts`.
- **Database**: Supabase PostgreSQL accessed directly from Server Actions (`app/actions/*.ts`) and Route Handlers (`app/api/**`) via `@supabase/supabase-js` and `@supabase/ssr`.
  - Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server/admin only).
- **Styling**: Tailwind CSS `v4` with `--ds-*` theme tokens defined in `app/globals.css` (`@theme inline`). Dark mode uses `.dark` on `<html>` (`@custom-variant dark`), persisted under `localStorage` key `vendee_theme`.
- **State Management**: React Server Components (RSC) by default. Add `'use client'` strictly for interactive state, browser APIs, PWA hooks, or `useEffect`. Keep client state local — do NOT introduce Redux or Zustand without explicit approval.

## 2. Directory & Naming Conventions

```text
ven-dee-app/
├── .agents/
│   ├── rules/project-standards.md   # Always-on tech & architecture rules
│   └── skills/<domain>/SKILL.md     # On-demand domain & UI skills
├── app/
│   ├── actions/                     # Next.js Server Actions (*Actions.ts)
│   ├── api/                         # Route Handlers (calendar export/feed, medications)
│   ├── components/                  # Reusable UI components & modals (PascalCase.tsx)
│   └── (pages)/                     # App Router routes (add, customers, dashboard, medications, settings)
├── lib/                             # Pure shared domain logic (camelCase.ts)
│   ├── __tests__/                   # Node test runner unit tests (*.test.ts)
│   ├── calendar/                    # RFC 5545 .ics generator & feed token helper
│   └── supabase/                    # client.ts, server.ts, middleware.ts
├── types/vendee.ts                  # Domain interfaces & UI config maps
├── supabase/migrations/             # PostgreSQL schema & RPC migrations
└── docs/                            # BACKLOG.md (open work) & archive/ (historical/deprecated)
```

- **Note**: Reusable components live under `app/components/` (NOT root `components/`).
- **Component Naming**: PascalCase (`ActivityCard.tsx`, `ModalShiftSwap.tsx`). Explicit TypeScript props interfaces (e.g., `interface ShiftCardProps`).
- **Exports**: Default export for page/layout files; named exports for reusable primitives/utilities.
- **Utilities**: camelCase in `lib/` (hooks, if added, start with `use`).

## 3. UI & Component Standards

- **Config Maps**: Reuse `SHIFT_CONFIG`, `SHIFT_CATEGORY_CONFIG`, `MEDICATION_CATEGORY_CONFIG`, `SERVICE_CONFIG`, and `RELATIONSHIP_CONFIG` from `types/vendee.ts` for badges, labels, and icons.
- **Creation Form Reset Policy**: Every creation modal/form (`ModalAddTodo`, `ModalAddPersonalEvent`, `ModalShiftSwap`, `ModalSellShift`, `ModalTransferShift`, service/medication/stock forms) MUST open with blank/default empty inputs and explicitly clear all state immediately after successful submission.
- **Settings Menu Standard**: App-level utilities live in `app/settings/page.tsx` (not scattered on header/home screens): (1) Sync Data button + sync status (last synced / syncing / error), (2) Theme switcher (`Light` / `Dark` / `System`, persisted).
- **Medication Entry Standard**: Service forms provide per-medication quantity input with live cost preview (Satang → THB) and include a `category` selector (`botox`, `meso`, `vitamin`, `meso_fat`, `filler`, `other`).
- **Shared Pure Logic**: Quota counts, medication/service costs, conflict checks, grace periods, stock helpers, and event sorting (`lib/sortEvents.ts`) MUST live in `lib/` as pure functions reused by all views and covered by unit tests in `lib/__tests__/`.

## 4. Data Layer, Server Actions & Error Codes

- **Server-First Client Flow**: Wrap Server Action calls with `unwrap()` (`lib/actionHelper.ts`) so errors throw immediately and `localStorage` is never updated on failure.
- **Action Result Envelope** (`ActionResult<T>` in `types/vendee.ts`):
  ```ts
  { success: true, data: T, message?: string, warnings?: StockWarning[] }
  { success: false, error: { code: string, message: string, details?: any[] } }
  ```
- **Atomic Transactions**: Multi-row state changes (shift swaps/undos and all stock ledger updates) MUST execute inside PostgreSQL RPCs (`perform_shift_swap`, `undo_shift_swap`, `receive_stock`, `issue_stock`, `adjust_stock_to_count`, `consume_stock_for_service`, `restore_stock_for_service`, `reconsume_stock_for_service`, `reverse_stock_movement`, `complete_due_services`).
- **Always Check Errors**: Inspect Supabase `error` on every query/RPC response; never swallow failures silently.
- **Standard Error Codes**:
  - Shifts & Swaps: `DUPLICATE_SHIFT`, `INVALID_SHIFT_COMBINATION`, `CONFLICT_WITH_SHIFT`, `CONFLICT_WITH_SERVICE`, `SHIFT_NOT_FOUND`, `SHIFT_ALREADY_SWAPPED`, `SHIFT_IS_LOCKED`, `DOWNSTREAM_SWAP_ACTIVE`, `PARENT_SHIFT_NOT_FOUND`, `INVALID_SWAP_STATE`, `DELETION_RESTRICTED`, `QUOTA_DEFICIT_WARNING`
  - Transfers & Sales: `INVALID_TRANSFER_OPERATION`, `SHIFT_ALREADY_SOLD`, `CANNOT_SELL_LOCKED_SHIFT`, `INVALID_SALE_OPERATION`
  - Services & Stock: `SERVICE_IS_LOCKED`, `STOCK_NEGATIVE`, `MEDICATION_HAS_MOVEMENTS`, `LOCAL_ONLY_MEDICATION`, `STOCK_RPC_ERROR`
  - Calendar & Platform: `UNAUTHORIZED`, `NOT_FOUND`, `DATABASE_ERROR`, `SERVER_ERROR`

## 5. Domain Skill Index

Load only the skill matching your task:

- `shift-domain` — Hospital shifts, monthly black quota, swaps/cascading chains, transfers, sales, grace periods, personal events, sorting (`lib/quota.ts`, `lib/conflictEngine.ts`, `lib/dateUtils.ts`, `lib/sortEvents.ts`).
- `service-finance-domain` — Homecare services, clinic logs, Satang ledger, discounts, medication usage costs, 1-month retroactive edits.
- `medication-stock-domain` — Append-only `stock_movements`, FIFO `stock_layers`, stock RPCs, negative stock, auto-complete, archiving (`lib/stock.ts`).
- `calendar-export-domain` — RFC 5545 `.ics` export, WebCal live feed, `VTIMEZONE`, `VALARM`, feed token security (`lib/calendar/icsGenerator.ts`).
- `ui-design-system` — Tailwind v4 `--ds-*` tokens, Light/Modern Minimal Dark themes, FullCalendar Monarch, mobile PWA ergonomics (`DESIGN.md`, `app/globals.css`).
- `dev-preview-env` — Safe Next.js preview server startup and dynamic `Asia/Bangkok` seed injection (isolated default, optional live Supabase).
- `ui-visual-verify` — Playwright 4-gate smoke/screenshot capture (`iPhone 15` `390×844` & `iPhone 17 Pro Max` `440×956`) + Chrome DevTools MCP / browser subagent interactive checks.
- `feature-verify-loop` — Closed-loop verification orchestrator (max 3 fix/re-verify rounds; evidence stored in artifacts only).
