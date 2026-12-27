import type { CapacitorConfig } from '@capacitor/cli';

// Included plugin: @capacitor/app
// Included plugin: @capacitor/splash-screen
// Included plugin: @capacitor/status-bar
// Included plugin: @capacitor/network

const config: CapacitorConfig = {
  appId: 'com.mospark.webapp',
  appName: 'My Web App',
  webDir: 'www',
  server: {
    url: "https://dotasknow.xyz/",
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: ["dotasknow.xyz","*.dotasknow.xyz"],
  },
  android: {
    allowMixedContent: false,
    minWebViewVersion: 80,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#0F172A',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0F172A',
      overlaysWebView: false,
    },
    AdMob: {
      appId: 'ca-app-pub-1621437411635895~8202699272',
      initializeForTesting: false,
    },
  },
};

export default config;
