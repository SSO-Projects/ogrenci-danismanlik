import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Geliştirmede /api istekleri .NET backend'ine vekil (proxy) edilir; böylece
// tarayıcı açısından aynı köken olur, CORS ve çerez sorunu yaşanmaz.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 8890,
      proxy: {
        '/api': { target: env.BACKEND_URL || 'http://localhost:5080', changeOrigin: true, secure: false },
      },
    },
    build: { outDir: 'dist', sourcemap: true },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/kurulum.ts'],
      css: false,
      // Uçtan uca kullanıcı akışı testleri paralel koşarken yavaş makinelerde 5 sn'yi aşabiliyor.
      testTimeout: 15_000,
    },
  };
});
