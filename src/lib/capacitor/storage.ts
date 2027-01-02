import { Preferences } from '@capacitor/preferences';
import { isCapacitorNative } from './platform';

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
  },

  async removeItem(key: string): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }

    if (isCapacitorNative()) {
      try {
        await Preferences.remove({ key });
      } catch (error) {
        console.warn(`[appStorage] Preferences.remove failed for "${key}":`, error);
      }
    }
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
    await this.setItem(key, JSON.stringify(value));
  },
};
