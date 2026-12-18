import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moongirl.app',
  appName: 'دختر ماه',
  webDir: 'dist',
  loggingBehavior: 'none',
  server: { androidScheme: 'https' },
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
};

export default config;
