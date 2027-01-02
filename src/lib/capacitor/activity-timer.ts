import { format } from 'date-fns';
import type { Activity } from '@/lib/types';
import { getDailyLog, saveDailyLog } from '@/lib/supabase/daily-logs';
import { appStorage } from './storage';
import {
  ACTIVE_TIMER_STORAGE_KEY,
  type ActiveActivityTimer,
  type StartTimerResult,
  type StopTimerResult,
  type TimerDateSlice,
} from './timer-types';

export interface ActivityTimerDeps {
  getDailyLog: typeof getDailyLog;
  saveDailyLog: typeof saveDailyLog;
  storage: Pick<typeof appStorage, 'getJSON' | 'setJSON' | 'removeItem'>;
}

const defaultDeps: ActivityTimerDeps = {
  getDailyLog,
  saveDailyLog,
  storage: appStorage,
};

let inFlightStopPromise: Promise<StopTimerResult | null> | null = null;

/**
 * Returns elapsed milliseconds using persistent timestamps.
 * Never relies on background JS intervals for accuracy.
 */
export function calculateElapsedMs(
  timer: Pick<ActiveActivityTimer, 'startTimestamp' | 'status'>,
  currentTimestamp: number = Date.now()
): number {
  if (timer.status !== 'running') return 0;
  return Math.max(0, currentTimestamp - timer.startTimestamp);
}

/**
 * Splits a timer session between startTimestamp and endTimestamp into
 * per-calendar-day slices in the device's local timezone so activities that
 * cross midnight are attributed accurately to each date.
 */
export function splitDurationAcrossDates(
  startTimestamp: number,
  endTimestamp: number
): TimerDateSlice[] {
  const safeEnd = Math.max(startTimestamp, endTimestamp);
  const totalElapsedMs = safeEnd - startTimestamp;
  if (totalElapsedMs <= 0) {
    return [
      {
        date: format(new Date(startTimestamp), 'yyyy-MM-dd'),
        durationMinutes: 0,
        startTimestamp,
        endTimestamp: safeEnd,
      },
    ];
  }

  const slices: Array<{
    date: string;
    startTimestamp: number;
    endTimestamp: number;
    rawMs: number;
  }> = [];

  let cursor = startTimestamp;
  while (cursor < safeEnd) {
    const cursorDate = new Date(cursor);
    const nextMidnight = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() + 1,
      0,
      0,
      0,
      0
    ).getTime();

    const sliceEnd = Math.min(safeEnd, nextMidnight);
    slices.push({
      date: format(cursorDate, 'yyyy-MM-dd'),
      startTimestamp: cursor,
      endTimestamp: sliceEnd,
      rawMs: sliceEnd - cursor,
    });
    cursor = sliceEnd;
  }

  // Convert ms to integer minutes while guaranteeing the sum equals totalMinutes.
  const totalMinutes = Math.max(1, Math.round(totalElapsedMs / 60_000));
  let allocated = 0;

  return slices.map((slice, index) => {
    const isLast = index === slices.length - 1;
    const remaining = Math.max(0, totalMinutes - allocated);
    const rawMinutes = Math.round((slice.rawMs / totalElapsedMs) * totalMinutes);
    const minutes = isLast ? remaining : Math.min(rawMinutes, remaining);
    allocated += minutes;

    return {
      date: slice.date,
      durationMinutes: minutes,
      startTimestamp: slice.startTimestamp,
      endTimestamp: slice.endTimestamp,
    };
  });
}

export async function getActiveActivityTimer(
  deps: ActivityTimerDeps = defaultDeps
): Promise<ActiveActivityTimer | null> {
  const timer = await deps.storage.getJSON<ActiveActivityTimer>(
    ACTIVE_TIMER_STORAGE_KEY
  );
  if (!timer || timer.status !== 'running') return null;
  return timer;
}

/**
 * Starts a persistent timer for the given activity.
 * Enforces a single active timer at a time: if another timer is already running,
 * returns `{ started: false, conflict }` so the caller can prompt the user.
 */
export async function startActivityTimer(
  userId: string,
  activity: Pick<Activity, 'id' | 'name' | 'type' | 'icon' | 'color'>,
  now: number = Date.now(),
  deps: ActivityTimerDeps = defaultDeps
): Promise<StartTimerResult> {
  const existing = await getActiveActivityTimer(deps);
  if (existing) {
    return { started: false, conflict: existing };
  }

  const timer: ActiveActivityTimer = {
    activityId: activity.id,
    activityName: activity.name,
    activityType: activity.type,
    activityIcon: activity.icon,
    activityColor: activity.color,
    startTimestamp: now,
    status: 'running',
    userId,
    startDate: format(new Date(now), 'yyyy-MM-dd'),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  };

  await deps.storage.setJSON(ACTIVE_TIMER_STORAGE_KEY, timer);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('lifesync:timer-updated', { detail: timer })
    );
  }

  return { started: true, timer };
}

/**
 * Stops the currently active timer, splits duration across midnight if needed,
 * and saves the resulting entry into the existing Daily Check-in model.
 * Concurrent calls share the same in-flight stop operation to prevent duplicates.
 */
export async function stopAndSaveActivityTimer(
  endTimestamp: number = Date.now(),
  deps: ActivityTimerDeps = defaultDeps
): Promise<StopTimerResult | null> {
  if (inFlightStopPromise) {
    return inFlightStopPromise;
  }

  const runStop = async (): Promise<StopTimerResult | null> => {
    const timer = await getActiveActivityTimer(deps);
    if (!timer) return null;

    const slices = splitDurationAcrossDates(timer.startTimestamp, endTimestamp);

    for (const slice of slices) {
      if (slice.durationMinutes <= 0 && slices.length > 1) continue;

      const { log, items } = await deps.getDailyLog(timer.userId, slice.date);

      // Preserve ALL existing entries (done and skipped) along with notes, values & metadata
      const existingItems = items.map((item) => ({
        activity_id: item.activity_id,
        status: item.status,
        duration_minutes: item.duration_minutes,
        value: item.value,
        note: item.note,
        metadata: item.metadata,
      }));

      // Prevent duplicate entries for the exact same timer session
      const alreadyRecorded = existingItems.some(
        (item) =>
          item.activity_id === timer.activityId &&
          item.metadata?.timerStartTimestamp === timer.startTimestamp
      );

      if (!alreadyRecorded) {
        existingItems.push({
          activity_id: timer.activityId,
          status: 'done',
          duration_minutes: slice.durationMinutes,
          value:
            timer.activityType === 'time_minutes'
              ? slice.durationMinutes
              : undefined,
          note: undefined,
          metadata: {
            source: 'activity_timer',
            timerStartTimestamp: timer.startTimestamp,
            timerEndTimestamp: slice.endTimestamp,
            timezone: timer.timezone,
          },
        });

        await deps.saveDailyLog(
          timer.userId,
          slice.date,
          existingItems,
          log?.reflection,
          log?.mood,
          log?.energy
        );
      }
    }

    // Remove the active timer only after all database writes have succeeded
    await deps.storage.removeItem(ACTIVE_TIMER_STORAGE_KEY);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lifesync:timer-updated', { detail: null }));
      window.dispatchEvent(new CustomEvent('lifesync:checkin-saved'));
    }

    return {
      timer,
      endTimestamp,
      totalElapsedMs: calculateElapsedMs(timer, endTimestamp),
      slices,
    };
  };

  inFlightStopPromise = runStop();
  try {
    return await inFlightStopPromise;
  } finally {
    inFlightStopPromise = null;
  }
}

/**
 * Resolves a single-timer conflict by stopping and saving the previous timer
 * first, then starting the new activity timer.
 */
export async function switchActivityTimer(
  userId: string,
  nextActivity: Pick<Activity, 'id' | 'name' | 'type' | 'icon' | 'color'>,
  now: number = Date.now(),
  deps: ActivityTimerDeps = defaultDeps
): Promise<{ previous: StopTimerResult | null; current: StartTimerResult }> {
  const previous = await stopAndSaveActivityTimer(now, deps);
  const current = await startActivityTimer(userId, nextActivity, now, deps);
  return { previous, current };
}
