import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    console.log("Build Mode:", mode);
    console.log("Loaded Env Keys:", Object.keys(env).filter(k => !k.startsWith('npm_'))); 
    
    // Debug value presence (don't log full key)
    const apiKey = env.VITE_FIREBASE_API_KEY || env.FIREBASE_API_KEY || env.apiKey;
    console.log(`API Key found: ${!!apiKey}, Length: ${apiKey ? apiKey.length : 0}`);

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        '__FIREBASE_CONFIG__': JSON.stringify({
          apiKey: apiKey,
          authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || env.FIREBASE_AUTH_DOMAIN || env.authDomain,
          projectId: env.VITE_FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID || env.projectId,
          storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || env.FIREBASE_STORAGE_BUCKET || env.storageBucket,
          messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || env.FIREBASE_MESSAGING_SENDER_ID || env.messagingSenderId,
          appId: env.VITE_FIREBASE_APP_ID || env.FIREBASE_APP_ID || env.appId
        })
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});