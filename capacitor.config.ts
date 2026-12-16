import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'de.wgplan.app',
  appName: 'WG Plan',
  webDir: 'www',
  backgroundColor: '#000000',
  android: { adjustMarginsForEdgeToEdge: 'force' }
};

export default config;
