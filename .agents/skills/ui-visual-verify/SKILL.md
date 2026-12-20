---
name: ui-visual-verify
description: >-
  Use this skill to visually capture screenshots and verify UI pages, modals,
  content accuracy, responsive layout, console errors, and network responses
  across iPhone 15 (390x844) and iPhone 17 Pro Max (440x956) using Playwright,
  Chrome DevTools MCP, or the Antigravity browser subagent. Thai triggers:
  แคปหน้าจอ, ตรวจหน้าเว็บ, ตรวจ UI, เช็กการแสดงผล, screenshot, visual verify,
  iPhone 15, iPhone 17 Pro Max, Chrome DevTools, เทสต์หน้าจอ.
---

# UI Visual & Semantic Verification (Dual-Engine)

Combines fast repeatable Playwright captures with interactive AI inspection to catch layout bugs, console/network errors, and semantic content mismatches **without brittle line-by-line text diffs**.

## Target Viewports & Theme Policy

- **Default on every feature verification (Light mode)**:
  - `iphone15`: `390 × 844` (`@3x`, mobile/touch)
  - `iphone17promax`: `440 × 956` (`@3x`, mobile/touch — physical `1320 × 2868`)
- **Conditional (when changes touch colors, themes, `globals.css`, or desktop layout)**:
  - Dark mode (`--themes light,dark`) on both iPhone viewports
  - Desktop (`--viewports iphone15,iphone17promax,desktop`)

## Step 1: Automated Playwright Smoke & Screenshot Capture

Requires a running dev server from `dev-preview-env`. Always store outputs inside the conversation's Antigravity Artifact Directory (`<ArtifactDir>/scratch/ui-verify/`), **never inside the Git repo**:

```bash
python3 .agents/skills/ui-visual-verify/scripts/playwright_verify.py \
  --base-url http://localhost:3000 \
  --routes /,/customers,/medications,/dashboard,/settings \
  --viewports iphone15,iphone17promax \
  --themes light \
  --out-dir <ArtifactDir>/scratch/ui-verify
```

Optional flags:
- `--routes /,/customers/cust-001` — narrow to touched pages for faster loops.
- `--expect-text "ข้อความ1,ข้อความ2"` / `--forbid-text "ต้องไม่มีคำนี้"` — lightweight semantic text checks.
- `--full-page` — capture full scrollable height.
- `--empty` / `--no-seed` — test empty states or existing live browser data.

The script enforces **4 Gates** automatically (exits `0` pass, `1` fail) and writes `summary.json`:
1. **Runtime Gate**: Zero `pageerror`, zero `console.error`, no Next.js error/hydration overlay.
2. **Network Gate**: Zero same-origin HTTP `>= 400` responses.
3. **Content Sanity Gate**: Non-empty text, no `undefined`, `NaN`, `[object Object]`, `฿NaN`, or `Invalid date`.
4. **Layout Gate**: `scrollWidth <= innerWidth + 1` (no unintended horizontal overflow).

**Mandatory Visual Step**: Open the generated PNG files with `view_file` and inspect them visually — automated gates cannot catch overlapping badges, clipped Thai tone marks/ascenders, cramped modals, or misaligned icons.

## Step 2: Interactive Flow Inspection

Use the best available interactive engine:

### Path A — Chrome DevTools MCP (preferred when active in session)
Configured in [`.agents/plugins/ven-dee-devtools/mcp_config.json`](../../plugins/ven-dee-devtools/mcp_config.json) (MCP servers load at conversation start; you can also enable Antigravity's built-in **Chrome DevTools** plugin).
1. `new_page` / `navigate_page` to `http://localhost:3000/<route>`.
2. Emulate viewport (`390×844` and `440×956`) and inject seed JS if needed via `evaluate_script` (`generate_seed_payload.mjs --browser-init-js`).
3. `take_snapshot` → interact via `click` / `fill` using element `uid`s (test modals, form submission, creation-form reset, scroll reachability).
4. Inspect `list_console_messages`, `list_network_requests`, and `take_screenshot`.

### Path B — Antigravity `browser` Subagent (fallback / remote VMs)
When Chrome DevTools MCP tools (`list_pages`, `take_screenshot`, etc.) are not loaded in the current session, delegate interactive multi-step flows directly to the `browser` subagent targeting `http://localhost:3000` with explicit completion criteria and semantic checks (e.g., open `+` modal → confirm fields start blank → submit a record → confirm it renders → reopen modal to confirm reset).

## Step 3: Semantic Content Rubric (Do NOT Diff Exact Line Breaks)

Evaluate what the user sees by **meaning and correctness**:
- Numbers & currency: Satang converts cleanly to THB (`฿3,500`, discount struck through accurately, quota count matches active black shifts).
- Thai domain accuracy: correct labels (`เวรดำ`, `เวรแดง OT`, `เวร Refer`, `เคหะบริบาล`, `ต้นทุนประมาณ`).
- ER Specialization: zero leftover hospital department/ward labels.
- Visual polish: FullCalendar remains crisp white even in Dark mode; badges don't wrap awkwardly or clip; tap targets ≥ 44px; modals scroll smoothly on iPhone 15 and iPhone 17 Pro Max.
- No unwanted leftovers: no debug text, placeholder Lorem Ipsum, or stale data after form reset.
