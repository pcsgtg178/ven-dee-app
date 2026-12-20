---
name: calendar-export-domain
description: >-
  Use this skill when modifying or debugging iPhone / Apple Calendar export,
  RFC 5545 .ics generation, WebCal live feed subscriptions, VTIMEZONE, VALARM
  reminders, deterministic UIDs, feed token security, or ModalExportCalendar.
  Thai triggers: ปฏิทิน iPhone, Apple Calendar, ส่งออกปฏิทิน, .ics, WebCal,
  ซิงก์ปฏิทิน, VALARM, token ปฏิทิน.
---

# iPhone / Apple Calendar Export & WebCal Domain Rules

Canonical rules verified against `lib/calendar/icsGenerator.ts`, `lib/calendar/feedToken.ts`, `app/api/calendar/export/route.ts`, `app/api/calendar/feed/route.ts`, and `app/components/ModalExportCalendar.tsx`.

## 1. Architecture & Sync Lifecycle

- **Unidirectional Source of Truth**: `VenDee → Apple Calendar`. Edits or deletions inside iOS Calendar never write back to VenDee.
- **Endpoints**:
  - `app/api/calendar/export/route.ts` — One-time `.ics` file download (supports `month`, `startDate`, `endDate`, `includeOff`, `categories`).
  - `app/api/calendar/feed/route.ts` — Live WebCal subscription supporting `https://` and `webcal://` URL schemes.
- **Generator**: `lib/calendar/icsGenerator.ts` — pure TypeScript, zero unvetted external dependencies.
- **UI**: `app/components/ModalExportCalendar.tsx` (direct download, WebCal copy/subscribe, category filters: เวร รพ., งานเคหะ, ธุระส่วนตัว, เวรออฟ).

## 2. HTTP Headers & Token Security

- **Direct Download**:
  - `Content-Type: text/calendar; charset=utf-8`
  - `Content-Disposition: attachment; filename="vendee-{month}.ics"`
- **Live WebCal Feed**:
  - `Content-Type: text/calendar; charset=utf-8`
  - `Content-Disposition: inline; filename="vendee-feed.ics"`
  - `Cache-Control: no-cache, no-store, max-age=0, must-revalidate`
- **Feed Token Security** (`lib/calendar/feedToken.ts`):
  - Require persistent cryptographically secure token query parameter: `/api/calendar/feed?token=<secure_token>`.
  - Return HTTP `401` (`UNAUTHORIZED`) for missing/invalid tokens.
  - Provide UI option to regenerate the token if compromised.

## 3. Strict RFC 5545 Formatting

- **Line Terminators**: CRLF (`\r\n`) strictly enforced. Bare LF (`\n`) is prohibited.
- **Line Folding**: UTF-8 byte-aware folding at 75 octets using `\r\n ` (CRLF + single space) so multibyte Thai/emoji characters are never split mid-character.
- **Escaping**: Escape `\\`, `\;`, `\,`, and newlines (`\n`) in text fields (`SUMMARY`, `DESCRIPTION`, `LOCATION`).
- **Timezone**: Embed standard `VTIMEZONE` block for **`Asia/Bangkok`** (UTC+07:00, no DST) and emit `DTSTART;TZID=Asia/Bangkok:...` (or `VALUE=DATE` for all-day events).

## 4. Export Scope & Deterministic UIDs

- **Shifts**: Export ONLY `status === "active"` as regular events. Exclude `swapped_out`, `sold_out`, `transferred`, and `cancelled` (or emit `STATUS:CANCELLED` in live feeds so iOS removes/strikes them).
- **Off Days (`off`)**: Controlled by `includeOffDays` opt-in toggle (**default: `false`**).
- **Other Types**: Homecare services (`upcoming` and `completed`; skip `cancelled`), personal events (`isAllDay` → `VALUE=DATE`), clinic work logs.
- **Deterministic UIDs** (prevent duplicate events on re-import/sync):
  - Shift: `vendee-shift-{shift.id}@vendee.app`
  - Service: `vendee-service-{service.id}@vendee.app`
  - Personal event: `vendee-event-{event.id}@vendee.app`
  - Clinic duty: `vendee-clinic-{clinic.id}@vendee.app`

## 5. Glanceable Summaries, Privacy Guard & `VALARM`

Current `lib/calendar/icsGenerator.ts` formats (ER-specialized — NO hospital department/ward):

| Event | Summary | Time / Type | `VALARM` Trigger |
| --- | --- | --- | --- |
| Morning (Black / Red) | `☀️ [เวรเช้า]` / `🔴 [เวรแดง OT] เช้า` | `08:00–16:00` | `-PT90M` |
| Afternoon (Black / Red) | `🌤️ [เวรบ่าย]` / `🔴 [เวรแดง OT] บ่าย` | `16:00–24:00` | `-PT2H` |
| Night (Black / Red) | `🌙 [เวรดึก]` / `🔴 [เวรแดง OT] ดึก` | `00:00–08:00` | `-PT4H` (20:00) & `-PT2H` (22:00) |
| Refer `r1` / `r2` | `🚑 [เวร Refer] ทีม {1\|2} (Standby 24 ชม.)` | All-day (`VALUE=DATE`) | `-PT0M` |
| CT Morning / Afternoon | `🩺 [เวร CT เช้า]` / `🩺 [เวร CT บ่าย]` | `08:00–16:00` / `12:00–20:00` | `-PT90M` / `-PT2H` |
| Off Duty | `☕ [เวรออฟ] วันหยุด` | All-day (`VALUE=DATE`) | None |
| Homecare Service | `💉 เคหะ: คุณ{customerName} ({serviceLabels})` | `time` + `durationHours` (default 1h) | `-PT60M` |
| Personal Event | `🌸 ธุระ: {title}` | All-day or `startTime–endTime` | `-PT30M` |
| Clinic Duty | `🏥 คลินิก: {presetShift}` | Preset range | `-PT60M` |

- **Patient Privacy Guard**: Never include detailed medical history or national ID numbers in public calendar `SUMMARY` or `DESCRIPTION`.

## Key Files

- `lib/calendar/icsGenerator.ts`, `lib/calendar/feedToken.ts`, `app/api/calendar/export/route.ts`, `app/api/calendar/feed/route.ts`, `app/actions/calendarActions.ts`, `app/components/ModalExportCalendar.tsx`.
