import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// public/surumler eski tasarımların arşividir; yalnızca demoda işe yarar, gerçek sisteme girmez.
const arsiviCikar = (): Plugin => {
  let cikti = '';
  return {
    name: 'surum-arsivini-cikar',
    apply: 'build',
    configResolved(c) { cikti = resolve(c.root, c.build.outDir); },
    closeBundle() { rmSync(resolve(cikti, 'surumler'), { recursive: true, force: true }); },
  };
};

// Geliştirmede /api istekleri .NET backend'ine vekil (proxy) edilir; böylece
// tarayıcı açısından aynı köken olur, CORS ve çerez sorunu yaşanmaz.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // changeOrigin yok: TekSifre dönüş adresini tarayıcının gördüğü adresten (localhost:5271) kurar.
  const vekil = { target: env.BACKEND_URL || 'http://localhost:5270', secure: false };
  return {
    plugins: [react(), ...(mode === 'demo' ? [] : [arsiviCikar()])],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: mode === 'api' ? 5271 : 8890, // 5271: TekSifre kaydındaki arayüz portu
      strictPort: mode === 'api',
      proxy: {
        '/api': vekil,
        '/signin-oidc': vekil,
        '/signout-callback-oidc': vekil,
      },
    },
    build: { outDir: 'dist', sourcemap: false },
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
