import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const isDev = process.env.CAPACITOR_ENV === 'development';

const devServerUrl =
  process.env.CAPACITOR_DEV_SERVER_URL || 'http://10.0.2.2:9002';

const prodServerUrl =
  process.env.CAPACITOR_SERVER_URL ||
  (process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://')
    ? process.env.NEXT_PUBLIC_APP_URL
    : undefined);

const activeServerUrl = isDev ? devServerUrl : prodServerUrl;

function getHostname(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

const serverHost = getHostname(activeServerUrl);

const config: CapacitorConfig = {
  appId: 'com.lifesync.studio',
  appName: 'LifeSync',
  webDir: 'capacitor-web',
  ...(activeServerUrl
    ? {
        server: {
          url: activeServerUrl,
          cleartext: isDev && activeServerUrl.startsWith('http://'),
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
