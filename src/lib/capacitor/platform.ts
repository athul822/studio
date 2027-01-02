import { Capacitor } from '@capacitor/core';

/**
 * Returns true when running inside a native Capacitor container (Android/iOS).
 * Safe to call during SSR and in standard web browsers.
 */
export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  return Capacitor.isNativePlatform();
}

/**
 * Returns true when running inside the Android Capacitor app.
 */
export function isAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

/**
 * Returns true when running in a standard web browser / PWA.
 */
export function isWebBrowser(): boolean {
  return !isCapacitorNative();
}
