import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastSaglayici } from '@/components/Toast';
import { ApiHatasi } from '@/services/hata';
import { tasarimUygula } from '@/core/tasarim';
import App from './App';
import './styles/main.css';

tasarimUygula();

const sorguIstemcisi = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      // 4xx (yetki, bulunamadı, doğrulama) tekrar denemekle düzelmez; yalnızca ağ/5xx denenir.
      retry: (sayac, hata) => !(hata instanceof ApiHatasi && hata.durum >= 400 && hata.durum < 500) && sayac < 2,
    },
  },
});

createRoot(document.getElementById('kok')!).render(
  <StrictMode>
    <QueryClientProvider client={sorguIstemcisi}>
      <BrowserRouter>
        <ToastSaglayici>
          <App />
        </ToastSaglayici>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
