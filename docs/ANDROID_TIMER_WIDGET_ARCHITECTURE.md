# LifeSync Android Activity Timer Widget & Notification Architecture

This document defines the modular integration boundary between the Next.js + Capacitor WebView app and the future native Android Kotlin `AppWidgetProvider` and Foreground Service.

## 1. Persistent Timer State (Single Source of Truth)

- **Storage Location**: `@capacitor/preferences` (`SharedPreferences` file `"CapacitorStorage"` on Android, mirrored to `localStorage` on web).
- **Active Timer Key**: `lifesync_active_timer_v1`
- **Schema** (`ActiveActivityTimer` in `src/lib/capacitor/timer-types.ts`):
  - `activityId`: `string`
  - `activityName`: `string`
  - `activityType`: `'boolean' | 'time_minutes' | 'progress_percent' | 'number'`
  - `activityIcon?: string`
  - `activityColor?: string`
  - `startTimestamp`: `number` (UTC epoch milliseconds)
  - `status`: `'running' | 'idle'`
  - `userId`: `string`
  - `startDate`: `string` (`YYYY-MM-DD` in device local timezone)
  - `timezone`: `string` (IANA timezone, e.g. `Asia/Kolkata`)

Elapsed time is always computed as `currentTimestamp - startTimestamp` so Android background/doze/process termination never causes timer drift.

## 2. Single Active Timer & Daily Check-in Integration

- Implemented in `src/lib/capacitor/activity-timer.ts`:
  - `startActivityTimer()` checks for an existing running timer and returns `{ started: false, conflict }` so the UI can prompt the user before stopping/saving the previous activity.
  - `splitDurationAcrossDates(startTimestamp, endTimestamp)` splits sessions that cross local midnight across each relevant `YYYY-MM-DD` date while preserving total rounded minutes.
  - `stopAndSaveActivityTimer()` writes directly into the existing `daily_logs` / `daily_log_items` Supabase model via `getDailyLog()` and `saveDailyLog()`:
    - Preserves all existing `daily_log_items` (both `'done'` and `'skipped'`), notes, values, durations, and metadata.
    - Preserves `reflection`, `mood`, and `energy` on the `daily_logs` record.
    - Deduplicates by `activity_id` + `metadata.timerStartTimestamp`.
    - Serializes concurrent stop requests via an in-flight promise lock.
    - Aborts without clearing `lifesync_active_timer_v1` if `getDailyLog()` or `saveDailyLog()` fails, allowing safe retry.

## 3. Future Native Kotlin Widget & Foreground Service Boundary

1. **Independence from WebView**:
   - The Kotlin `AppWidgetProvider` and `TimerForegroundService` read/write `"CapacitorStorage"` (`lifesync_active_timer_v1`) directly.
   - Starting or stopping from the widget or notification does not require the WebView to be alive.
   - When the WebView is active, `NativeTimerBridge` (`src/lib/capacitor/timer-types.ts`) provides the TypeScript contract to sync state between JS and native.
2. **Offline & Background Pending Queue**:
   - When the native widget/service stops a timer while offline or while the WebView is closed, it should append the completed `{ timer, endTimestamp }` record to a pending queue key in `"CapacitorStorage"` (e.g., `lifesync_pending_timer_sessions_v1`) and clear `lifesync_active_timer_v1`.
   - When LifeSync opens or returns to the foreground (`lifesync:app-resumed`) or regains connectivity (`lifesync:network-online`), the WebView flushes queued sessions through `splitDurationAcrossDates()` and `saveDailyLog()`, deduplicating by `metadata.timerStartTimestamp`.
3. **Notification Requirements (Future Native Phase)**:
   - Android 13+ (API 33+): request `android.permission.POST_NOTIFICATIONS` at runtime only when the user enables timer notifications.
   - Android 14+ (API 34+): declare `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_SPECIAL_USE` (or `dataSync`) in `AndroidManifest.xml` when the native timer service is added.
   - Notification payload (`TimerNotificationPayload`): `activityId`, `activityName`, `startTimestamp`, `elapsedMs` (rendered with Android `Chronometer` using `SystemClock.elapsedRealtime()` offset from `startTimestamp`), and a `PendingIntent` action `STOP_ACTIVITY_TIMER`.
