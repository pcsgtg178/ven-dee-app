<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# VenDee Care — Agent Guide

Single-user personal companion PWA (Thai UI) for an emergency room (ER) nurse to manage hospital shifts, shift swaps/transfers/sales, homecare customer services, FIFO medication stock, clinic logs, personal events, and iPhone/Apple Calendar export.

- **Stack**: Next.js `16.3.5` (App Router), React `19`, Tailwind CSS `v4`, TypeScript (`strict`), Supabase PostgreSQL via Server Actions & Route Handlers (no Express API, no multi-tenant auth).
- **Commands**:
  - `npm test` — `node --experimental-strip-types --test lib/__tests__/*.test.ts`
  - `npm run lint` — `eslint`
  - `npm run build` — `next build` (note: `postbuild` uses Windows `xcopy`)

## Repository Map

- `app/actions/` — Next.js Server Actions (`shiftActions.ts`, `serviceActions.ts`, `stockActions.ts`, `medicationActions.ts`, `customerActions.ts`, `clinicActions.ts`, `personalEventActions.ts`, `todoActions.ts`, `calendarActions.ts`).
- `app/api/` — Route Handlers (`calendar/export`, `calendar/feed`, `medications`).
- `app/components/` — Reusable UI components and modals (`PascalCase.tsx`).
- `app/` feature pages — `/`, `/add`, `/customers`, `/customers/[id]`, `/dashboard`, `/medications`, `/settings`.
- `lib/` — Pure shared domain logic (`quota.ts`, `conflictEngine.ts`, `dateUtils.ts`, `shiftTransfer.ts`, `shiftSell.ts`, `swapRepair.ts`, `sortEvents.ts`, `stock.ts`, `actionHelper.ts`, `storage.ts`), `lib/supabase/`, `lib/calendar/`, and `lib/__tests__/`.
- `types/vendee.ts` — Canonical TypeScript domain types and UI config maps.
- `supabase/migrations/` — Versioned PostgreSQL migrations and transactional RPCs.
- `docs/` — Active backlog (`docs/BACKLOG.md`) and historical/deprecated archives (`docs/archive/`).

## Non-Negotiable Global Guardrails

1. **Integer Satang**: Store all money in integer Satang (`1 THB = 100 Satang`) to avoid floating-point drift.
2. **Server-First Persistence**: Always call Server Actions through `unwrap()` (`lib/actionHelper.ts`). Never mutate `localStorage` before the server returns `{ success: true }`.
3. **Timezone**: All date/time boundaries, grace periods, and auto-complete checks use **`Asia/Bangkok` (UTC+07:00)**.
4. **ER Specialization**: Do NOT add hospital department or ward fields/labels anywhere in forms, cards, or calendar exports.
5. **Creation Form Reset**: All creation forms/modals open with empty default fields and reset immediately after successful submission.

## Knowledge Map (Progressive Disclosure)

- **Always-on coding & architecture rules**: [.agents/rules/project-standards.md](./.agents/rules/project-standards.md)
- **Domain & UI Skills** (load only the relevant skill for your task):
  - `shift-domain` — [SKILL.md](./.agents/skills/shift-domain/SKILL.md): shifts, black quota, swaps/cascading chains, transfers, sales, grace periods, personal events, event sorting.
  - `service-finance-domain` — [SKILL.md](./.agents/skills/service-finance-domain/SKILL.md): homecare services, clinic logs, Satang ledger, discounts, medication usage cost, 1-month retroactive edits.
  - `medication-stock-domain` — [SKILL.md](./.agents/skills/medication-stock-domain/SKILL.md): append-only ledger, FIFO stock layers, RPCs, negative stock, auto-complete, archiving.
  - `calendar-export-domain` — [SKILL.md](./.agents/skills/calendar-export-domain/SKILL.md): RFC 5545 `.ics` export, WebCal live feed, `VTIMEZONE`, `VALARM`, feed tokens, privacy guard.
  - `ui-design-system` — [SKILL.md](./.agents/skills/ui-design-system/SKILL.md): Tailwind v4 `--ds-*` tokens, Light/Modern Minimal Dark themes, FullCalendar Monarch, mobile PWA ergonomics (points to [DESIGN.md](./DESIGN.md)).
- **Feature Verification Skills & Tooling**:
  - `dev-preview-env` — [SKILL.md](./.agents/skills/dev-preview-env/SKILL.md): Next.js preview server startup + current-month `Asia/Bangkok` `localStorage` seed generator (isolated default or live Supabase mode).
  - `ui-visual-verify` — [SKILL.md](./.agents/skills/ui-visual-verify/SKILL.md): Playwright 4-gate smoke/capture (`iPhone 15` `390×844` & `iPhone 17 Pro Max` `440×956`) + Chrome DevTools MCP / browser subagent interactive checks.
  - `feature-verify-loop` — [SKILL.md](./.agents/skills/feature-verify-loop/SKILL.md): closed-loop orchestrator (Test/Lint → Preview → Visual Verify → Fix & Re-verify, max 3 rounds; screenshots stored in Antigravity artifacts only).
  - Workspace Plugin: [`.agents/plugins/ven-dee-devtools/`](./.agents/plugins/ven-dee-devtools/mcp_config.json) (`chrome-devtools-mcp`).
- **Open work**: [docs/BACKLOG.md](./docs/BACKLOG.md) (completed phases and legacy Express specs live in `docs/archive/` — do NOT treat archived docs as active rules).
