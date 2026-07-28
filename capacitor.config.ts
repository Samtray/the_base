import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thebase.app',
  appName: 'The Base',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
