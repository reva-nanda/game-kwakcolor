import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.reva.kwacolor',
  appName: 'kwacolor',
  webDir: 'www',

  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      BackgroundColor: '#1A1A1A',
      showSpinner: false,
    },
    ScreenOrientation: {
      default: 'potrait' //lock 
    }
  }
};

export default config;
