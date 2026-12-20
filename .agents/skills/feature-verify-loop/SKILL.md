---
name: feature-verify-loop
description: >-
  Use this skill after implementing a feature or fixing a bug to run a
  closed-loop verification workflow: unit tests/lint, dev preview server,
  screenshot & semantic UI verification (iPhone 15 and iPhone 17 Pro Max),
  and automatic fix-and-reverify iterations (max 3 rounds). Thai triggers:
  ตรวจสอบฟีเจอร์, เทสต์และแก้ซ้ำ, เช็กงานที่แก้, verify feature, verify loop,
  fix and re-verify, QA หลังแก้โค้ด.
---

# Feature Verification Loop (Max 3 Iterations)

Orchestrates [`dev-preview-env`](../dev-preview-env/SKILL.md) and [`ui-visual-verify`](../ui-visual-verify/SKILL.md) into a closed fix-and-reverify loop before reporting a task complete or opening a PR.

## Loop Rules

- **Strict retry cap**: `attempt = 1 .. 3`. Never loop indefinitely.
- **Stop early on external blockers**: If the same failure repeats twice due to missing env vars, database credentials, or platform restrictions, stop immediately and ask the user.
- **Evidence storage**: Save screenshots and `summary.json` ONLY inside the conversation's Antigravity Artifact Directory (`<ArtifactDir>/scratch/ui-verify/` for working runs, copying key final images to `<ArtifactDir>/` for display). **Never commit screenshot PNGs into Git.**

## Loop Procedure

For `attempt` in `1, 2, 3`:

### Phase A — Static & Unit Gate
1. Run targeted unit tests for modified logic (and `npm test` if shared helpers changed):
   ```bash
   node --experimental-strip-types --test lib/__tests__/<relevant>.test.ts
   ```
   *(Note: if unrelated pre-existing date-hardcoded tests fail in `npm test`, call them out explicitly instead of mutating unrelated tests.)*
2. Run ESLint on touched files:
   ```bash
   npx eslint <touched-files>
   ```
3. If Phase A fails → fix code, increment `attempt`, and restart Phase A before opening a browser.

### Phase B — Preview Environment Gate (`dev-preview-env`)
1. Confirm the Next.js dev server is running (`IsDaemon: true`) on `http://localhost:3000`.
2. Use **Isolated Local Seed** (`NEXT_PUBLIC_DISABLE_DB_SYNC=true`) by default. Switch to **Live Supabase** only when verifying Server Actions or PostgreSQL RPC changes (and clean up any synthetic DB rows afterward).

### Phase C — Visual & Interactive Gate (`ui-visual-verify`)
1. Run automated Playwright capture & 4-gate check on the affected routes:
   - Default viewports: `iphone15,iphone17promax` (`390×844` and `440×956`), theme `light`.
   - Add `dark` theme and `desktop` viewport when changes touch styling, CSS tokens, or responsive layout.
2. Open the captured PNGs with `view_file` and verify semantics (meaning, Satang → THB numbers, Thai labels, badge alignment, no overflow/clipping, no leftover department/ward copy).
3. Run interactive flow verification (Chrome DevTools MCP if active, otherwise Antigravity `browser` subagent) for user actions touched by the task (modal open/scroll, form submit, empty form reset, state update).

### Phase D — Decision
- **ALL GATES PASS**:
  1. Copy the final key evidence screenshots (at minimum `iphone15` and `iphone17promax` views) into `<ArtifactDir>/` and summarize the checks concisely (with pass/fail table and artifact links).
  2. Stop temporary dev server if no longer needed for preview.
  3. Confirm `git status` contains zero temporary screenshots or `summary.json` files.
- **ANY GATE FAILS & `attempt < 3`**:
  1. Record which gate failed (runtime/console, network, semantic content, layout overflow, or interactive flow).
  2. Diagnose the root cause in source code and apply a minimal targeted fix.
  3. Increment `attempt` and re-run from **Phase A**.
- **STILL FAILS at `attempt == 3`**:
  1. Stop looping.
  2. Copy the failing screenshots into `<ArtifactDir>/`.
  3. Report the exact root cause, attempted fixes across all 3 rounds, failing console/network output, and concrete options for the user to decide.
