---
name: ui-design-system
description: >-
  Use this skill when building, restyling, or fixing UI components, pages,
  modals, badges, cards, light/dark themes, Tailwind v4 tokens, FullCalendar
  Monarch styles, or mobile PWA ergonomics. Thai triggers: UI, ดีไซน์, ธีม,
  Dark mode, สี, ปุ่ม, การ์ด, Modal, ปฏิทิน, มือถือ.
---

# VenDee Care UI & Design System

Before writing or editing UI styles, read the canonical sources:
- **[DESIGN.md](../../../DESIGN.md)** — full design tokens, typography, spacing, radius, motion, and component recipes.
- **[app/globals.css](../../../app/globals.css)** — live CSS custom properties and Tailwind v4 `@theme inline` definitions.

## Core Design Rules

1. **Prefer `--ds-*` Semantic Tokens (Tailwind v4 `@theme inline`)**:
   - Use `bg-ds-bg`, `bg-ds-surface`, `bg-ds-surface-elevated`, `bg-ds-surface-variant`, `border-ds-border`, `border-ds-divider`, `text-ds-text`, `text-ds-text-secondary`, `text-ds-text-tertiary`, `bg-ds-primary` / `text-ds-on-primary`, `bg-ds-success-container` / `text-ds-success`, `bg-ds-warning-container` / `text-ds-warning`, `bg-ds-error-container` / `text-ds-error`, `bg-ds-info-container` / `text-ds-info`.
   - Light theme (**Calm Minimal Light**): canvas `#f8faf6`, surface `#ffffff`, primary `#15803d`.
   - Dark theme (**Modern Minimal Dark**, `.dark` class): canvas `#101114`, surface `#1a1b20`, elevated `#22242a`, primary muted purple `#a78bfa`, muted semantic accents.
   - Theme preference is stored in `localStorage` key `vendee_theme` (`light` | `dark` | `system`) and initialized in `app/layout.tsx` (`themeColor`: `#ffffff` / `#101114`).

2. **Neutral Badges vs. Meaningful Color**:
   - Service type tags (`SERVICE_CONFIG`) and medication category badges (`MEDICATION_CATEGORY_CONFIG`) use neutral `bg-ds-surface-variant text-ds-text-secondary border border-ds-border/60` styling to keep visual noise low.
   - Reserve saturated colors for shift categories (`SHIFT_CATEGORY_CONFIG` / `SHIFT_CONFIG`: black, red OT, emerald Refer, purple CT, gray Off), personal events (`rose-500`), and semantic alerts (success/warning/error/info).

3. **FullCalendar Monarch Is Permanently Crisp White**:
   - Do NOT dark-theme `.fc` or `.fc-theme-monarch` containers; calendar stays `#ffffff` with `#0f172a` text so shift category badges maintain high contrast in both app themes.

4. **Mobile-First iOS PWA Ergonomics**:
   - Minimum tap target: `44px` (`min-h-[44px]`).
   - Mobile input font size: `≥ 16px` (`max-width: 768px` rule in `app/globals.css`) to prevent iOS Safari auto-zoom.
   - Safe area utilities: `pt-safe`, `pb-safe`, `pl-safe`, `pr-safe` (`viewportFit: "cover"`).
   - Date/time inputs stay normalized to `44px` height on iOS Safari.
   - Modals (`BottomModalSheet` / medication & stock modals) MUST enable vertical scrolling with `max-h` so forms remain reachable on iPhone screens.
   - Accessible focus indicator: keep `:focus-visible` `2px solid var(--ds-color-primary)`.

5. **Concise Thai UI Copy (ER Specialization)**:
   - Keep UI copy minimal and scannable (Phase 11.3 declutter style).
   - Never add hospital department/ward labels or selectors (Phase 13 ER specialization).
   - Utilities (Sync Data, theme toggle) stay inside `app/settings/page.tsx`.
