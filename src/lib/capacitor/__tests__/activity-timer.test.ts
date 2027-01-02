import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateElapsedMs,
  splitDurationAcrossDates,
  startActivityTimer,
  stopAndSaveActivityTimer,
  switchActivityTimer,
  getActiveActivityTimer,
  type ActivityTimerDeps,
} from '../activity-timer';
import {
  ACTIVE_TIMER_STORAGE_KEY,
  type ActiveActivityTimer,
} from '../timer-types';
import type { DailyLog, DailyLogItem } from '@/lib/types';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    store,
    async getJSON<T>(key: string): Promise<T | null> {
      const raw = store.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    },
    async setJSON<T>(key: string, value: T): Promise<void> {
      store.set(key, JSON.stringify(value));
    },
    async removeItem(key: string): Promise<void> {
      store.delete(key);
    },
  };
}

const sampleActivity = {
  id: 'act-1',
  name: 'Deep Work',
  type: 'time_minutes' as const,
  icon: 'Laptop',
  color: 'text-blue-500',
};

describe('Activity Timer', () => {
  it('handles a normal timer session from start to stop', async () => {
    const storage = createMemoryStorage();
    const savedCalls: Array<{
      userId: string;
      date: string;
      items: any[];
      reflection?: string;
      mood?: number;
      energy?: number;
    }> = [];

    const deps: ActivityTimerDeps = {
      storage,
      getDailyLog: async () => ({ log: null, items: [] }),
      saveDailyLog: async (userId, date, items, reflection, mood, energy) => {
        savedCalls.push({ userId, date, items, reflection, mood, energy });
      },
    };

    const startTime = new Date(2027, 0, 2, 10, 0, 0).getTime();
    const endTime = new Date(2027, 0, 2, 10, 45, 0).getTime();

    const startResult = await startActivityTimer(
      'user-1',
      sampleActivity,
      startTime,
      deps
    );
    assert.equal(startResult.started, true);
    assert.ok(startResult.timer);
    assert.equal(calculateElapsedMs(startResult.timer, endTime), 45 * 60_000);

    const stopResult = await stopAndSaveActivityTimer(endTime, deps);
    assert.ok(stopResult);
    assert.equal(stopResult.totalElapsedMs, 45 * 60_000);
    assert.equal(stopResult.slices.length, 1);
    assert.equal(stopResult.slices[0].durationMinutes, 45);

    assert.equal(savedCalls.length, 1);
    assert.equal(savedCalls[0].items.length, 1);
    assert.equal(savedCalls[0].items[0].activity_id, 'act-1');
    assert.equal(savedCalls[0].items[0].status, 'done');
    assert.equal(savedCalls[0].items[0].duration_minutes, 45);
    assert.equal(savedCalls[0].items[0].value, 45);
    assert.equal(savedCalls[0].items[0].metadata.source, 'activity_timer');
    assert.equal(savedCalls[0].items[0].metadata.timerStartTimestamp, startTime);

    // Active timer should be cleared after successful save
    const remaining = await getActiveActivityTimer(deps);
    assert.equal(remaining, null);
  });

  it('splits a timer crossing midnight accurately across dates', () => {
    const startTime = new Date(2027, 0, 2, 23, 30, 0).getTime(); // 23:30 Jan 2
    const endTime = new Date(2027, 0, 3, 0, 45, 0).getTime(); // 00:45 Jan 3 (75 min)

    const slices = splitDurationAcrossDates(startTime, endTime);
    assert.equal(slices.length, 2);
    assert.equal(slices[0].date, '2027-01-02');
    assert.equal(slices[0].durationMinutes, 30);
    assert.equal(slices[1].date, '2027-01-03');
    assert.equal(slices[1].durationMinutes, 45);
    assert.equal(
      slices.reduce((sum, s) => sum + s.durationMinutes, 0),
      75
    );
  });

  it('preserves total rounded minutes across multi-day spans and handles zero-duration slices', () => {
    const startTime = new Date(2027, 0, 1, 23, 59, 50).getTime(); // 10s before midnight
    const endTime = new Date(2027, 0, 2, 0, 0, 50).getTime(); // 50s after midnight (total 1 min)

    const slices = splitDurationAcrossDates(startTime, endTime);
    assert.equal(slices.length, 2);
    assert.equal(
      slices.reduce((sum, s) => sum + s.durationMinutes, 0),
      1
    );
    assert.equal(slices[0].durationMinutes, 0);
    assert.equal(slices[1].durationMinutes, 1);
  });

  it('preserves existing skipped activities, notes, metadata, reflection, mood, and energy', async () => {
    const storage = createMemoryStorage();
    const startTime = new Date(2027, 0, 2, 14, 0, 0).getTime();
    const endTime = new Date(2027, 0, 2, 14, 20, 0).getTime();

    await startActivityTimer('user-1', sampleActivity, startTime, {
      storage,
      getDailyLog: async () => ({ log: null, items: [] }),
      saveDailyLog: async () => {},
    });

    const existingItems: DailyLogItem[] = [
      {
        id: 'item-skipped',
        daily_log_id: 'log-1',
        user_id: 'user-1',
        activity_id: 'act-skipped',
        status: 'skipped',
        note: 'Rest day',
        metadata: { reason: 'recovery' },
        created_at: '2027-01-02T08:00:00Z',
        updated_at: '2027-01-02T08:00:00Z',
      },
      {
        id: 'item-done',
        daily_log_id: 'log-1',
        user_id: 'user-1',
        activity_id: 'act-reading',
        status: 'done',
        value: 25,
        duration_minutes: 30,
        note: 'Read 25 pages',
        metadata: { book_id: 'book-1', start_page: 10, end_page: 35 },
        created_at: '2027-01-02T09:00:00Z',
        updated_at: '2027-01-02T09:00:00Z',
      },
    ];

    const existingLog: DailyLog = {
      id: 'log-1',
      user_id: 'user-1',
      date: '2027-01-02',
      reflection: 'Focused afternoon',
      mood: 4,
      energy: 5,
      items: existingItems,
      created_at: '2027-01-02T00:00:00Z',
      updated_at: '2027-01-02T00:00:00Z',
    };

    let savedArgs: any = null;
    const deps: ActivityTimerDeps = {
      storage,
      getDailyLog: async () => ({ log: existingLog, items: existingItems }),
      saveDailyLog: async (userId, date, items, reflection, mood, energy) => {
        savedArgs = { userId, date, items, reflection, mood, energy };
      },
    };

    await stopAndSaveActivityTimer(endTime, deps);

    assert.ok(savedArgs);
    assert.equal(savedArgs.reflection, 'Focused afternoon');
    assert.equal(savedArgs.mood, 4);
    assert.equal(savedArgs.energy, 5);
    assert.equal(savedArgs.items.length, 3);

    const skipped = savedArgs.items.find((i: any) => i.activity_id === 'act-skipped');
    assert.ok(skipped);
    assert.equal(skipped.status, 'skipped');
    assert.equal(skipped.note, 'Rest day');
    assert.deepEqual(skipped.metadata, { reason: 'recovery' });

    const done = savedArgs.items.find((i: any) => i.activity_id === 'act-reading');
    assert.ok(done);
    assert.equal(done.status, 'done');
    assert.equal(done.value, 25);
    assert.equal(done.duration_minutes, 30);
    assert.equal(done.note, 'Read 25 pages');
    assert.deepEqual(done.metadata, { book_id: 'book-1', start_page: 10, end_page: 35 });
  });

  it('prevents duplicate timer records if the same session was already saved', async () => {
    const storage = createMemoryStorage();
    const startTime = new Date(2027, 0, 2, 16, 0, 0).getTime();
    const endTime = new Date(2027, 0, 2, 16, 15, 0).getTime();

    const timer: ActiveActivityTimer = {
      activityId: 'act-1',
      activityName: 'Deep Work',
      activityType: 'time_minutes',
      startTimestamp: startTime,
      status: 'running',
      userId: 'user-1',
      startDate: '2027-01-02',
      timezone: 'UTC',
    };
    await storage.setJSON(ACTIVE_TIMER_STORAGE_KEY, timer);

    let saveCount = 0;
    const deps: ActivityTimerDeps = {
      storage,
      getDailyLog: async () => ({
        log: null,
        items: [
          {
            id: 'existing-1',
            daily_log_id: 'log-1',
            user_id: 'user-1',
            activity_id: 'act-1',
            status: 'done',
            duration_minutes: 15,
            value: 15,
            metadata: {
              source: 'activity_timer',
              timerStartTimestamp: startTime,
              timerEndTimestamp: endTime,
            },
            created_at: '2027-01-02T16:15:00Z',
            updated_at: '2027-01-02T16:15:00Z',
          },
        ],
      }),
      saveDailyLog: async () => {
        saveCount += 1;
      },
    };

    await stopAndSaveActivityTimer(endTime, deps);
    assert.equal(saveCount, 0);
    assert.equal(await getActiveActivityTimer(deps), null);
  });

  it('preserves active timer and aborts without overwriting on database retrieval failure', async () => {
    const storage = createMemoryStorage();
    const startTime = new Date(2027, 0, 2, 18, 0, 0).getTime();
    const endTime = new Date(2027, 0, 2, 18, 10, 0).getTime();

    await startActivityTimer('user-1', sampleActivity, startTime, {
      storage,
      getDailyLog: async () => ({ log: null, items: [] }),
      saveDailyLog: async () => {},
    });

    let saveCalled = false;
    const deps: ActivityTimerDeps = {
      storage,
      getDailyLog: async () => {
        throw new Error('Network timeout');
      },
      saveDailyLog: async () => {
        saveCalled = true;
      },
    };

    await assert.rejects(
      () => stopAndSaveActivityTimer(endTime, deps),
      /Network timeout/
    );
    assert.equal(saveCalled, false);

    // Active timer MUST still exist so the user can retry
    const active = await getActiveActivityTimer(deps);
    assert.ok(active);
    assert.equal(active.startTimestamp, startTime);
  });

  it('deduplicates concurrent stopAndSaveActivityTimer calls', async () => {
    const storage = createMemoryStorage();
    const startTime = new Date(2027, 0, 2, 19, 0, 0).getTime();
    const endTime = new Date(2027, 0, 2, 19, 30, 0).getTime();

    await startActivityTimer('user-1', sampleActivity, startTime, {
      storage,
      getDailyLog: async () => ({ log: null, items: [] }),
      saveDailyLog: async () => {},
    });

    let saveCount = 0;
    const deps: ActivityTimerDeps = {
      storage,
      getDailyLog: async () => {
        await new Promise((r) => setTimeout(r, 20));
        return { log: null, items: [] };
      },
      saveDailyLog: async () => {
        await new Promise((r) => setTimeout(r, 20));
        saveCount += 1;
      },
    };

    const [res1, res2] = await Promise.all([
      stopAndSaveActivityTimer(endTime, deps),
      stopAndSaveActivityTimer(endTime, deps),
    ]);

    assert.equal(saveCount, 1);
    assert.ok(res1);
    assert.ok(res2);
    assert.equal(res1.timer.startTimestamp, res2.timer.startTimestamp);
  });

  it('enforces single active timer and supports switching activities', async () => {
    const storage = createMemoryStorage();
    const deps: ActivityTimerDeps = {
      storage,
      getDailyLog: async () => ({ log: null, items: [] }),
      saveDailyLog: async () => {},
    };

    const t1 = new Date(2027, 0, 2, 9, 0, 0).getTime();
    const t2 = new Date(2027, 0, 2, 9, 25, 0).getTime();

    const first = await startActivityTimer('user-1', sampleActivity, t1, deps);
    assert.equal(first.started, true);

    const nextActivity = {
      id: 'act-2',
      name: 'Reading',
      type: 'number' as const,
      icon: 'Book',
      color: 'text-emerald-500',
    };

    const conflict = await startActivityTimer('user-1', nextActivity, t2, deps);
    assert.equal(conflict.started, false);
    assert.equal(conflict.conflict?.activityId, 'act-1');

    const switched = await switchActivityTimer('user-1', nextActivity, t2, deps);
    assert.ok(switched.previous);
    assert.equal(switched.previous.timer.activityId, 'act-1');
    assert.equal(switched.current.started, true);
    assert.equal(switched.current.timer?.activityId, 'act-2');
  });
});
