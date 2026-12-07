import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.aninotes.app",
  appName: "AniNotes",
  webDir: "mobile-web",
  server: {
    url: "https://aninotes.vercel.app",
    cleartext: false,
    androidScheme: "https",
  },
  android: {
    backgroundColor: "#130d10",
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#130d10",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#130d10",
      overlaysWebView: false,
    },
  },
};

export default config;
