export type ActivityTimerStatus = 'running' | 'idle';

/**
 * Persistent timer state stored in Capacitor Preferences ("CapacitorStorage"
 * SharedPreferences on Android) and mirrored in localStorage on web.
 *
 * Designed so a future Kotlin AppWidgetProvider + ForegroundService can read
 * and update the exact same JSON structure without requiring the WebView JS
 * runtime to stay alive.
 */
export interface ActiveActivityTimer {
  activityId: string;
  activityName: string;
  activityType: 'boolean' | 'time_minutes' | 'progress_percent' | 'number';
  activityIcon?: string;
  activityColor?: string;
  startTimestamp: number;
  status: ActivityTimerStatus;
  userId: string;
  startDate: string; // YYYY-MM-DD in local timezone when started
  timezone: string;
}

export interface TimerDateSlice {
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  startTimestamp: number;
  endTimestamp: number;
}

export interface StartTimerResult {
  started: boolean;
  conflict?: ActiveActivityTimer;
  timer?: ActiveActivityTimer;
}

export interface StopTimerResult {
  timer: ActiveActivityTimer;
  endTimestamp: number;
  totalElapsedMs: number;
  slices: TimerDateSlice[];
}

/**
 * Contract for future native Android notification rendering (Phase 7).
 * Actual foreground service & notification channel creation will be
 * implemented in Kotlin alongside the AppWidget in a later phase.
 */
export interface TimerNotificationPayload {
  activityId: string;
  activityName: string;
  startTimestamp: number;
  elapsedMs: number;
  stopActionId: 'STOP_ACTIVITY_TIMER';
}

export interface NativeTimerBridge {
  getActiveTimer(): Promise<ActiveActivityTimer | null>;
  syncTimerToNative(timer: ActiveActivityTimer | null): Promise<void>;
  requestNotificationPermissionIfNeeded?(): Promise<'granted' | 'denied' | 'prompt'>;
}

export const ACTIVE_TIMER_STORAGE_KEY = 'lifesync_active_timer_v1';
