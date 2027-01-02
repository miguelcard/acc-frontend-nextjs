import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';
import { Style as StatusBarStyle } from '@capacitor/status-bar';

// When CAP_LIVE_RELOAD=true, the app connects to your local dev server
// instead of using the bundled static files.
const liveReload = process.env.CAP_LIVE_RELOAD === 'true';
// CAP_LOCAL_BACKEND=true is set by the npm scripts that build against a local http:// backend.
const localDev = liveReload || process.env.CAP_LOCAL_BACKEND === 'true';

const config: CapacitorConfig = {
  appId: 'com.avidhabits.app',
  appName: 'AvidHabits',
  webDir: 'out',
  server: {
    // Android serves the app from https://localhost. For local development only it is served over http://,
    // which prevents "Mixed Content" errors when calling a local HTTP backend (10.0.2.2:8000).
    // Release builds must not use http: changing the scheme later changes the WebView origin, which wipes
    // local storage, including the sign-in (guests would lose their data).
    ...(localDev ? { androidScheme: 'http' } : {}),

    // Live-reload: point the app at your Next.js dev server.
    // Automatically set by `npm run cap:live-reload`.
    // Override with CAP_SERVER_URL for a real device (e.g. http://192.168.0.128:3000).
    ...(liveReload ? { url: process.env.CAP_SERVER_URL ?? 'http://10.0.2.2:3000', cleartext: true } : {}),
  },
  plugins: {
    SplashScreen: {
      // How long to show the native splash before auto-hiding (ms).
      // Set to 0 and call SplashScreen.hide() manually for more control.
      launchAutoHide: true,
      launchShowDuration: 2000,
      // Capacitor 9 changed the Android default from 200 to 0; keep the previous fade-out.
      launchFadeOutDuration: 200,
      backgroundColor: '#84cec1', // matches your primary color
      showSpinner: false,
      // Android-only: use the full-screen splash layout
      splashFullScreen: false,
      splashImmersive: false,
    },
    Keyboard: {
      // Do NOT let Capacitor auto-resize anything — we reposition dialogs
      // ourselves via CSS (--keyboard-height + .keyboard-open class).
      // Combined with adjustNothing in AndroidManifest this gives us full control.
      resize: KeyboardResize.None,
      style: KeyboardStyle.Light,
    },
    StatusBar: {
      // Overlay mode: web content extends behind the status bar icons.
      // The space page header fills this area with its glassmorphism background.
      // Other pages are already padded via --safe-area-inset-top.
      style: StatusBarStyle.Light,    // dark/black icons for light backgrounds
      overlaysWebView: true,
    },
    SystemBars: {
      // Capacitor 9 changed the Android default to 'native', which stops injecting the
      // --safe-area-inset-* CSS variables the layout relies on. Keep the previous behavior.
      insetsHandling: 'css',
    },
  },
};

export default config;
