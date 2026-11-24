// Bileşen testleri için tam uygulamayı (router + query + toast) bellekte kurar.
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastSaglayici } from '@/components/Toast';
import App from '@/App';
import { mockGirisVarMi, mockOturumAc } from '@/services/adapters/mock';

// Varsayılan: giriş yapılmamışsa örnek öğrenci (Elif Kaya) olarak girer.
// { rol } verilirse o rolle, { girisYok: true } ile giriş ekranından başlar.
export function uygulamayiAc(yol = '/', { rol, girisYok = false }: { rol?: 'ogrenci' | 'danisman' | 'yonetici'; girisYok?: boolean } = {}) {
  if (!girisYok && (rol || !mockGirisVarMi())) mockOturumAc(rol ?? 'ogrenci');
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[yol]}>
        <ToastSaglayici><App /></ToastSaglayici>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
