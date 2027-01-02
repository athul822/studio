import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const isDev = process.env.CAPACITOR_ENV === 'development';

function parseValidUrl(rawUrl?: string): URL | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed);
  } catch {
    return null;
  }
}

function resolveServerUrl(): URL | null {
  if (isDev) {
    const rawDevUrl =
      process.env.CAPACITOR_DEV_SERVER_URL?.trim() || 'http://10.0.2.2:9002';
    const parsed = parseValidUrl(rawDevUrl);
    if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
      throw new Error(
        `Invalid CAPACITOR_DEV_SERVER_URL: "${rawDevUrl}". Expected an http:// or https:// URL.`
      );
    }
    return parsed;
  }

  const rawProdUrl =
    process.env.CAPACITOR_SERVER_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (!rawProdUrl) {
    return null;
  }

  const parsed = parseValidUrl(rawProdUrl);
  if (!parsed || parsed.protocol !== 'https:') {
    throw new Error(
      `Invalid production Capacitor server URL: "${rawProdUrl}". Production builds require a valid https:// URL.`
    );
  }

  return parsed;
}

const activeServerUrl = resolveServerUrl();
const serverHost = activeServerUrl?.hostname ?? null;

const config: CapacitorConfig = {
  appId: 'com.lifesync.studio',
  appName: 'LifeSync',
  webDir: 'capacitor-web',
  ...(activeServerUrl
    ? {
        server: {
          url: activeServerUrl.toString().replace(/\/$/, ''),
          cleartext: isDev && activeServerUrl.protocol === 'http:',
          androidScheme: 'https',
          allowNavigation: [
            ...(serverHost ? [serverHost] : []),
            '*.supabase.co',
          ],
        },
      }
    : {
        server: {
          androidScheme: 'https',
        },
      }),
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: isDev,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#5ea39d',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#f0f4f2',
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      resizeOnFullScreen: true,
    },
  },
};

export default config;
