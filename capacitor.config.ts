import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.unified.marketing',
  appName: 'Unified Marketing',
  webDir: '.next',
  server: {
    androidScheme: 'https'
  }
};

export default config;