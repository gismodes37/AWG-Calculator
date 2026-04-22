import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
    appId: 'com.awg.calculator',
    appName: 'Calculadora AWG',
    webDir: 'frontend',
    server: {
        androidScheme: 'https',
    },
    plugins: {
        SplashScreen: {
            launchShowDuration: 2000,
            backgroundColor: '#1A1D2E',
            showSpinner: true,
            spinnerColor: '#5CB85C',
        },
    },
};

export default config;
