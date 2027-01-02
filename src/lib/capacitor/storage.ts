import { Preferences } from '@capacitor/preferences';
import { isCapacitorNative } from './platform';

const keyWriteQueues = new Map<string, Promise<void>>();

/**
 * Serializes async storage mutations per key so rapid set/remove calls do not
 * race on Capacitor Preferences.
 */
function enqueueKeyOperation(key: string, op: () => Promise<void>): Promise<void> {
  const previous = keyWriteQueues.get(key) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(op)
    .catch((error) => {
      console.warn(`[appStorage] Operation failed for "${key}":`, error);
    });

  keyWriteQueues.set(key, next);
  void next.finally(() => {
    if (keyWriteQueues.get(key) === next) {
      keyWriteQueues.delete(key);
    }
  });
  return next;
}

/**
 * Unified key-value storage abstraction.
 * - On Android (Capacitor native): persists to Android SharedPreferences via
 *   @capacitor/preferences (under the "CapacitorStorage" preferences file) and
 *   mirrors non-sensitive UI preferences to localStorage for synchronous reads.
 * - On Web / PWA: uses window.localStorage.
 *
 * Note: Do NOT store raw passwords or high-privilege secrets here. Auth sessions
 * continue to use Supabase's existing cookie-based SSR flow.
 */
export const appStorage = {
  async getItem(key: string): Promise<string | null> {
    if (typeof window === 'undefined') return null;

    const pendingWrite = keyWriteQueues.get(key);
    if (pendingWrite) {
      await pendingWrite.catch(() => undefined);
    }

    if (isCapacitorNative()) {
      try {
        const { value } = await Preferences.get({ key });
        if (value !== null) return value;
      } catch (error) {
        console.warn(`[appStorage] Preferences.get failed for "${key}":`, error);
      }
    }

    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (typeof window === 'undefined') return;

    return enqueueKeyOperation(key, async () => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Ignore localStorage quota/availability errors
      }

      if (isCapacitorNative()) {
        try {
          await Preferences.set({ key, value });
        } catch (error) {
          console.warn(`[appStorage] Preferences.set failed for "${key}":`, error);
        }
      }
    });
  },

  async removeItem(key: string): Promise<void> {
    if (typeof window === 'undefined') return;

    return enqueueKeyOperation(key, async () => {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore localStorage availability errors
      }

      if (isCapacitorNative()) {
        try {
          await Preferences.remove({ key });
        } catch (error) {
          console.warn(`[appStorage] Preferences.remove failed for "${key}":`, error);
        }
      }
    });
  },

  async getJSON<T>(key: string): Promise<T | null> {
    const raw = await this.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async setJSON<T>(key: string, value: T): Promise<void> {
    let serialized: string;
    try {
      serialized = JSON.stringify(value);
    } catch (error) {
      console.warn(`[appStorage] JSON.stringify failed for "${key}":`, error);
      return;
    }
    await this.setItem(key, serialized);
  },
};
