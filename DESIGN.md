---
name: VenDee Care
description: Mobile-first PWA for an ER nurse to log shifts, swap/transfer/sell shifts, manage homecare customer services and FIFO medication stock. Calm Minimal Light + Modern Minimal Dark themes, Thai-language UI.
colors:
  # --- Calm Minimal Light (--ds-color-*, Tailwind @theme inline --color-ds-*) ---
  ds-light:
    background: "#F8FAF6"
    surface: "#FFFFFF"
    surface-elevated: "#F3F6F2"
    surface-variant: "#EBEFEA"
    border: "#DCE3DA"
    divider: "#E6ECE4"
    primary: "#15803D"
    primary-hover: "#166534"
    primary-pressed: "#14532D"
    primary-container: "#DCFCE7"
    on-primary: "#FFFFFF"
    text-primary: "#0F172A"
    text-secondary: "#475569"
    text-tertiary: "#64748B"
    text-disabled: "#94A3B8"
    success: "#15803D"
    success-container: "#DCFCE7"
    warning: "#B45309"
    warning-container: "#FEF3C7"
    error: "#B91C1C"
    error-container: "#FEE2E2"
    info: "#0369A1"
    info-container: "#E0F2FE"
    icon-primary: "#334155"
    icon-secondary: "#64748B"
    icon-disabled: "#94A3B8"
    overlay: "rgb(15 23 42 / 48%)"
  # --- Modern Minimal Dark (.dark --ds-color-*) ---
  ds-dark:
    background: "#101114"
    surface: "#1A1B20"
    surface-elevated: "#22242A"
    surface-variant: "#282930"
    border: "#303139"
    divider: "#292A30"
    primary: "#A78BFA"
    primary-hover: "#B9A5FC"
    primary-pressed: "#8B6DE0"
    primary-container: "#30234B"
    on-primary: "#171020"
    text-primary: "#F1F1F3"
    text-secondary: "#A1A1AA"
    text-tertiary: "#777881"
    text-disabled: "#62636D"
    success: "#6EBA99"
    success-container: "#1C3029"
    warning: "#D6A45F"
    warning-container: "#352819"
    error: "#E47782"
    error-container: "#3A2027"
    info: "#79B8D9"
    info-container: "#1D2D39"
    icon-primary: "#D4D4D8"
    icon-secondary: "#A1A1AA"
    icon-disabled: "#62636D"
    overlay: "rgb(0 0 0 / 50%)"
  # --- Legacy Tailwind @theme aliases (still registered in globals.css) ---
  app-bg: "#F8FAF6"
  card-bg: "#FFFFFF"
  surface-subtle: "#EEF4EC"
  primary-light: "#DCFCE7"
  primary: "#16A34A"
  primary-dark: "#14532D"
  secondary-light: "#E0F2FE"
  secondary: "#0284C7"
  secondary-dark: "#0369A1"
  text-main: "#0F172A"
  text-muted: "#64748B"
  # --- Shift categories ---
  shift-black: "#1E293B"
  shift-black-badge: "#F1F5F9"
  shift-black-text: "#0F172A"
  shift-red: "#EF4444"
  shift-red-badge: "#FEE2E2"
  shift-red-text: "#B91C1C"
  shift-green: "#059669"   # emerald-600 (Refer R1/R2)
  shift-purple: "#9333EA"  # purple-600 (CTM/CTA, clinic)
  shift-gray: "#4B5563"    # gray-600 (Off)
  personal-event: "#F43F5E" # rose-500
  # --- Calendar (FullCalendar Monarch; permanently white for badge contrast) ---
  calendar-bg: "#FFFFFF"
  calendar-border: "#E2E8F0"
  calendar-strong-border: "#CBD5E1"
  calendar-header-text: "#334155"
  calendar-other-month: "#94A3B8"
  calendar-button-bg: "#F1F5F9"
typography:
  font-family:
    sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif'
  scale:
    micro:    { fontSize: 10px,    fontWeight: 700 }  # status chips
    caption:  { fontSize: 11px,    fontWeight: 600 }  # tags, meta
    small:    { fontSize: 12px,    fontWeight: 500 }  # text-xs
    body:     { fontSize: 14px,    fontWeight: 700 }  # text-sm card titles
    body-lg:  { fontSize: 16px,    fontWeight: 700 }  # text-base; min input size (iOS no-zoom)
    code-pill:{ fontSize: 20px,    fontWeight: 900 }  # shift code (2xl on sm+: 24px)
    calendar-title: { fontSize: 1.05rem, fontWeight: 700, letterSpacing: -0.01em }
    calendar-day:   { fontSize: 0.8rem,  fontWeight: 700 }
    calendar-event: { fontSize: 0.72rem, fontWeight: 700 }
  smoothing: antialiased
rounded:
  xs: 6px     # calendar events
  sm: 8px     # rounded-lg, icon buttons, inline actions
  md: 12px    # rounded-xl, badges, inner info boxes, inputs
  lg: 16px    # rounded-2xl, cards
  xl: 24px    # rounded-3xl, profile banners & sheets
  full: 9999px # pills, calendar buttons
spacing:
  base: 4px
  "0.5": 2px
  "1": 4px
  "1.5": 6px
  "2": 8px
  "2.5": 10px
  "3": 12px
  "3.5": 14px   # card padding
  "4": 16px
  card-padding: 14px
  stripe-width: 6px      # w-1.5 left color stripe
  tap-target-min: 44px
elevation:
  ds-card-light: "0 2px 8px rgb(15 23 42 / 5%)"
  ds-popover-light: "0 8px 24px rgb(15 23 42 / 14%)"
  ds-card-dark: "0 2px 8px rgb(0 0 0 / 16%)"
  ds-popover-dark: "0 8px 24px rgb(0 0 0 / 28%)"
motion:
  transition-default: "all 150ms ease-in-out"
  press: "active:scale-95"
  sync-beam: "1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite"
layout:
  safe-area: ["pt-safe", "pb-safe", "pl-safe", "pr-safe"]  # env(safe-area-inset-*)
  viewport: "device-width, initial-scale 1, maximum-scale 1, no user scaling, viewport-fit cover, interactiveWidget resizes-content"
  theme-color: { light: "#FFFFFF", dark: "#101114" }
---

# VenDee Care — Design System

Canonical visual specification synced with [`app/globals.css`](app/globals.css), [`app/layout.tsx`](app/layout.tsx), [`types/vendee.ts`](types/vendee.ts), and `app/components/`.

## 1. Principles

- **Neutral surfaces first; color encodes meaning**: Both themes rely on calm, neutral surfaces so shift category badges and semantic states stand out cleanly without visual clutter.
- **Dual-theme `--ds-*` tokens**:
  - **Light (`:root`) — Calm Minimal Light**: off-white-green canvas (`#F8FAF6`), crisp white cards, healthcare green primary (`#15803D`).
  - **Dark (`.dark`) — Modern Minimal Dark**: deep neutral charcoal canvas (`#101114`), layered surfaces (`#1A1B20` / `#22242A` / `#282930`), muted purple primary (`#A78BFA`), toned-down semantic accents.
  - Controlled via `.dark` class on `<html>` (`@custom-variant dark`), persisted under `localStorage` key `vendee_theme` (`light` | `dark` | `system`).
- **Mobile-first iOS PWA**: touch targets ≥ 44px, safe-area padding, no tap highlight, `touch-action: manipulation`, inputs ≥ 16px on ≤ 768px (prevents iOS Safari auto-zoom), scrollable modals with `max-h`.
- **Calendar is permanently white**: FullCalendar Monarch ignores dark mode so shift badges stay high-contrast in both themes.

## 2. Color Tokens (`@theme inline` in `app/globals.css`)

Prefer `ds-*` utility classes (`bg-ds-surface`, `text-ds-text-secondary`, `border-ds-border`, `shadow-ds-card`, etc.) for all new and updated UI.

| Utility Token | Light (Calm Minimal) | Dark (Modern Minimal) | Use |
| --- | --- | --- | --- |
| `ds-bg` | `#F8FAF6` | `#101114` | Page background |
| `ds-surface` | `#FFFFFF` | `#1A1B20` | Primary cards, modals |
| `ds-surface-elevated` | `#F3F6F2` | `#22242A` | Nested panels, elevated pills |
| `ds-surface-variant` | `#EBEFEA` | `#282930` | Neutral badges, segmented tab tracks, hover fills |
| `ds-border` | `#DCE3DA` | `#303139` | Card/input borders |
| `ds-divider` | `#E6ECE4` | `#292A30` | Hairline separators |
| `ds-primary` | `#15803D` | `#A78BFA` | Primary CTAs, active tabs, focus ring |
| `ds-primary-hover` | `#166534` | `#B9A5FC` | Primary hover |
| `ds-primary-pressed` | `#14532D` | `#8B6DE0` | Primary active/pressed |
| `ds-primary-container` | `#DCFCE7` | `#30234B` | Soft primary tint surface |
| `ds-on-primary` | `#FFFFFF` | `#171020` | Text/icon on `ds-primary` |
| `ds-text` | `#0F172A` | `#F1F1F3` | Primary text |
| `ds-text-secondary` | `#475569` | `#A1A1AA` | Supporting text |
| `ds-text-tertiary` | `#64748B` | `#777881` | Meta/tertiary text |
| `ds-text-disabled` | `#94A3B8` | `#62636D` | Disabled text |
| `ds-success` / `-container` | `#15803D` / `#DCFCE7` | `#6EBA99` / `#1C3029` | Completed, paid, positive |
| `ds-warning` / `-container` | `#B45309` / `#FEF3C7` | `#D6A45F` / `#352819` | Pending, retroactive alert, low stock |
| `ds-error` / `-container` | `#B91C1C` / `#FEE2E2` | `#E47782` / `#3A2027` | Destructive, conflict, discount tag |
| `ds-info` / `-container` | `#0369A1` / `#E0F2FE` | `#79B8D9` / `#1D2D39` | Info, swap/highlight |
| `ds-icon-primary` / `-secondary` / `-disabled` | `#334155` / `#64748B` / `#94A3B8` | `#D4D4D8` / `#A1A1AA` / `#62636D` | Icon states |
| `ds-overlay` | `rgb(15 23 42 / 48%)` | `rgb(0 0 0 / 50%)` | Modal backdrop |

### Shift Category & Type Tokens (`types/vendee.ts`)

| Category | Code Pill / Badge | Meaning |
| --- | --- | --- |
| `black` (เวรดำ) | `shift-black` `#1E293B` + white (dark: `slate-100` on `slate-900`) | Mandatory regular shifts |
| `red` (เวรแดง OT) | `shift-red-badge` `#FEE2E2`, text `#B91C1C`, border `#EF4444` (dark: `rose-950/80`, `rose-200`, `rose-400`) | Overtime / extra shifts |
| `green` (เวร R) | `emerald-600` + white | Refer R1/R2 (24h standby) |
| `purple` (เวร CT) | `purple-600` + white | CT Scan slots (CTM/CTA) |
| `gray` (เวรออฟ) | `gray-600` + white | Off / holiday |

### Neutral Badge Policy (`types/vendee.ts`)

- `SERVICE_CONFIG` (ฉีดยา, ทำแผล, ปรึกษา, วัดสัญญาณชีพ, บริการอื่น) and `MEDICATION_CATEGORY_CONFIG` (Botox, Meso, Vitamin, MesoFat, Filler, อื่นๆ) share the neutral badge class:
  `bg-ds-surface-variant text-ds-text-secondary border border-ds-border/60`
- `RELATIONSHIP_CONFIG` retains subtle pastel/dark hue pills (`pink`, `purple`, `indigo`, `sky`, `rose`, `slate`).

### Calendar (FullCalendar Monarch, permanently white)

`--fc-monarch-primary: #0284C7` · hover `#0369A1` · down `#075985` · background `#FFFFFF` · foreground `#0F172A` · border `#E2E8F0` · strong border `#CBD5E1` · muted `#F1F5F9` · highlight `rgba(2, 132, 199, 0.08)` · selected `#0284C7`.

## 3. Typography

- **Family**: system UI stack (zero webfont load, strong Thai fallback).
- **Weights**: `700` titles/badges, `900` shift code pill, `600` tags, `500` meta.
- **Scale**: `10 / 11 / 12 / 14 / 16 / 20–24 px`.
- Line height: `leading-snug` on card titles; `-webkit-font-smoothing: antialiased`.

## 4. Shape, Spacing & Elevation

- **Radius**: banners/sheets `24px` (`rounded-3xl`), cards `16px` (`rounded-2xl`), badges/info boxes/inputs `12px` (`rounded-xl`), icon buttons `8px` (`rounded-lg`), calendar events `6px`, pills `9999px`.
- **Spacing**: Tailwind 4px grid; card padding `14px`–`16px`; content indented `pl-2` next to left color stripe (`w-1` or `w-1.5`).
- **Elevation**: `shadow-ds-card` for cards, `shadow-ds-popover` for floating sheets/popovers.

## 5. Motion

- Default transition: `all 150ms ease-in-out`.
- Press feedback: `active:scale-95`.
- Sync loading beam: `.animate-sync-beam` (`translateX(-100% → 100%)`, `1.5s`, `cubic-bezier(0.4, 0, 0.2, 1)`, infinite).

## 6. Component Recipes

**Card (`ds-*` tokens)**
```tsx
className="relative overflow-hidden rounded-2xl border border-ds-border bg-ds-surface p-4 shadow-ds-card transition-all"
```

**Primary action**
```tsx
className="rounded-xl bg-ds-primary px-3.5 py-2 text-xs font-bold text-ds-on-primary shadow-xs hover:bg-ds-primary-hover active:scale-95 transition-all"
```

**Icon button**
```tsx
className="rounded-lg p-1.5 text-ds-icon-secondary hover:bg-ds-surface-variant hover:text-ds-text active:scale-95 transition-all"
```

**Neutral service / medication badge**
```tsx
className="inline-flex items-center gap-1 rounded-lg border border-ds-border/60 bg-ds-surface-variant px-2.5 py-1 text-xs font-bold text-ds-text-secondary"
```

**Semantic status chip**
```tsx
className="rounded-full bg-ds-success-container px-2.5 py-0.5 text-[10px] font-bold text-ds-success"
// swap `success` with `warning`, `error`, or `info`
```

## 7. Accessibility & Platform

- Global `:focus-visible` ring: `2px solid var(--ds-color-primary)`, `outline-offset: 2px`.
- `[role="dialog"]` sets `overscroll-behavior: contain`.
- Min tap target `44px`; date/time inputs forced to `44px` height on iOS Safari; `16px` minimum input font size on `≤ 768px`.
- Safe-area helpers: `.pt-safe`, `.pb-safe`, `.pl-safe`, `.pr-safe`.
- Viewport `themeColor`: light `#FFFFFF`, dark `#101114`; `lang="th"`.

## 8. Legacy Notes

- `@theme` legacy aliases (`app-bg`, `card-bg`, `surface-subtle`, `primary`, `secondary`, `text-main`, `text-muted`) remain in `app/globals.css` for older pages (e.g., loading fallbacks) — migrate them to `ds-*` opportunistically rather than introducing new usages.
- `nextjs_modern_minimal_dark_design_tokens.md` (the original dark token reference) is archived in [`docs/archive/nextjs_modern_minimal_dark_design_tokens.md`](docs/archive/nextjs_modern_minimal_dark_design_tokens.md).
