---
name: dev-preview-env
description: >-
  Use this skill to prepare dependencies, start the local Next.js dev server,
  and inject safe current-month (Asia/Bangkok) test seed data into localStorage
  without polluting Supabase. Supports isolated local mode (default) and live
  Supabase mode. Thai triggers: รันเซิร์ฟเวอร์ทดสอบ, เตรียมข้อมูลจำลอง,
  เปิดแอปดูหน้าตา, dev server, preview, seed localStorage, mock data.
---

# Dev Preview Environment & Safe Seed Setup

Prepares a reliable, repeatable local preview server for `ven-dee-app` before visual or interactive verification.

## 1. Prerequisites

- If `node_modules/` is missing:
  ```bash
  npm ci
  ```
- Do NOT overwrite an existing `.env.local` file.

## 2. Choose Data Mode

### A. Isolated Local Seed Mode (DEFAULT — safe, never writes to Supabase)
- Uses `isDbSyncDisabled()` (`lib/dbSyncConfig.ts`) so mutations stay in `localStorage`.
- Start as a background daemon (`run_command` with `IsDaemon: true`):
  ```bash
  NEXT_PUBLIC_DISABLE_DB_SYNC=true npm run dev -- --port 3000
  ```
- Wait until Next.js prints `Ready` (or check readiness before running Playwright — note: do NOT probe the port with `curl` before handing off to the Antigravity `browser` subagent).

### B. Live Supabase Mode (ONLY when verifying Server Actions / Postgres RPCs)
- Requires valid `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and (if needed) `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
- Start as a background daemon:
  ```bash
  NEXT_PUBLIC_DISABLE_DB_SYNC=false npm run dev -- --port 3000
  ```
- **Cleanup rule**: Delete or reverse every synthetic record created during live verification (for stock movements, use `reverse_stock_movement` — never mutate/delete append-only rows directly).

## 3. Generate Current-Month `Asia/Bangkok` Seed Data

Static samples in `lib/storage.ts` are pinned to September 2026. Always use the helper script [generate_seed_payload.mjs](./scripts/generate_seed_payload.mjs) so shifts, services, swaps, clinic logs, personal events, and low-stock medication alerts appear in the **current Bangkok month**:

```bash
# JSON map of exact localStorage keys (isolated + light theme)
node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs

# Dark mode or empty-state testing
node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs --theme dark
node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs --empty

# Ready-to-inject JS snippet (for Playwright add_init_script or Chrome DevTools evaluate_script)
node .agents/skills/dev-preview-env/scripts/generate_seed_payload.mjs --browser-init-js
```

Seeded keys match `lib/storage.ts`:
- `vendee_disable_db_sync`, `vendee_theme`
- `vendee_shifts_v3` (black morning/afternoon/night, red OT with `receivedFrom`, swapped shift with `swapMeta`, green Refer R1)
- `vendee_customers_v1` (3 customers: `cust-001`..`cust-003`)
- `vendee_services_v1` (completed service with discount & usages, upcoming services)
- `vendee_medications_v1` & `vendee_stock_layers_v1` (`Botox`, `Vitamin B12`, low-stock `Red Lava`)
- `vendee_clinic_logs_v1`, `vendee_personal_events_v1`

## 4. Stopping the Server

When verification finishes, stop the background dev server task cleanly (unless the user wants to keep previewing it).
