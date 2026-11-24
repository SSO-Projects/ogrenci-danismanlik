// Uygulama çapında bildirim (toast). Context ile sağlanır; herhangi bir
// bileşen `const toast = useToast(); toast('Kaydedildi')` diyebilir.

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Ikon } from './Ikon';

type ToastTuru = 'bilgi' | 'hata';
interface ToastOgesi { id: number; mesaj: string; tur: ToastTuru }

const ToastBaglami = createContext<(mesaj: string, tur?: ToastTuru) => void>(() => {});

let sayac = 0;

export function ToastSaglayici({ children }: { children: ReactNode }) {
  const [liste, setListe] = useState<ToastOgesi[]>([]);
  const goster = useCallback((mesaj: string, tur: ToastTuru = 'bilgi') => {
    const id = ++sayac;
    setListe((l) => [...l, { id, mesaj, tur }]);
    setTimeout(() => setListe((l) => l.filter((t) => t.id !== id)), 3800);
  }, []);

  return (
    <ToastBaglami.Provider value={goster}>
      {children}
      <div className="toastlar" role="status" aria-live="polite">
        {liste.map((t) => (
          <div key={t.id} className={`toast${t.tur === 'hata' ? ' toast--hata' : ''}`}>
            <Ikon ad={t.tur === 'hata' ? 'uyari' : 'onay'} /><span>{t.mesaj}</span>
          </div>
        ))}
      </div>
    </ToastBaglami.Provider>
  );
}

export const useToast = () => useContext(ToastBaglami);
