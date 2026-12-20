# VenDee Care — Active Backlog

Only genuinely open tasks live here. Completed phases (Phases 1–18), resolved issue logs, and legacy specs are archived under [`docs/archive/`](./archive/).

## Phase 3: PWA & Vercel Deployment Integration

- [ ] **3.1 PWA Fullstack Offline & Sync Strategy**
  - Verify Web App Manifest (`app/manifest.json`) and Service Worker (`public/sw.js`) for reliable installation.
  - Implement client-side cache & offline fallback for schedule views with Supabase sync upon reconnection.
- [ ] **3.2 Vercel Deployment & Environment Setup**
  - Connect repository to Vercel.
  - Configure Supabase environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
  - Verify production build (`npm run build` — note: `postbuild` currently uses Windows `xcopy`) and serverless response times.

## Phase 14: Medication Stock Management (Remaining)

Phases 14.1–14.5 and 14.8–14.9 are implemented (note: `medication_promotions` was intentionally omitted per `supabase/migrations/20261115_phase14_1_medication_restructure.sql`, and retroactive service medication editing within the 1-month grace period is already enabled via `canEditService()` in `app/customers/[id]/page.tsx`).

- [ ] **14.6 Customer Detail Estimated-Cost Badge (`app/customers/[id]/page.tsx`)**
  - Display a "ต้นทุนประมาณ" badge on `ServiceDetailCard` when a completed service used estimated FIFO cost (`is_estimated_cost = true`).
- [ ] **14.7 Production Go-Live Operational Checklist**
  1. Back up database, then verify migrations `20261106_medication_stock.sql`, `20261115_phase14_1_medication_restructure.sql`, `20261115_phase14_3_stock_rpcs.sql`, and `20261201_repair_stock_and_service_costs.sql` are applied cleanly.
  2. Configure `pack_size`, `ref_cost_per_pack_satang`, and `reorder_point_packs` for each active medication.
  3. Use "นับสต็อก" or "รับเข้า" to establish opening stock balances and FIFO layer costs.

## Archive Reference

- [BACKLOG_PHASES_1_TO_18.md](./archive/BACKLOG_PHASES_1_TO_18.md) — Completed roadmap (Phases 1–18).
- [BACKLOG_STOCK_PHASE14.md](./archive/BACKLOG_STOCK_PHASE14.md) — Full Phase 14 stock design log & decisions (D1–D19).
- [BACKLOG_MIGRATE_PHASE10.md](./archive/BACKLOG_MIGRATE_PHASE10.md) — Phase 10 `shift_swaps` migration spec.
- [BACKLOG_ISSUE_RESOLVED.md](./archive/BACKLOG_ISSUE_RESOLVED.md) — Resolved issues (ISSUE-1 through ISSUE-4).
- [Issue_20261103.md](./archive/Issue_20261103.md) — Cascading shift swap bug investigation.
- [nextjs_modern_minimal_dark_design_tokens.md](./archive/nextjs_modern_minimal_dark_design_tokens.md) — Original dark token reference (superseded by [DESIGN.md](../DESIGN.md)).
- [legacy-express/](./archive/legacy-express/) — Deprecated Express.js multi-user specs (`API_REQUIREMENTS.md`, `SYSTEM_DESIGN.md`).
