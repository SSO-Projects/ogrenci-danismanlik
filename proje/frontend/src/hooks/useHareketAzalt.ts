import { useSyncExternalStore } from 'react';

// Kullanıcı işletim sisteminde "hareketi azalt" seçtiyse true döner;
// otomatik slider ve sayaç animasyonları buna göre kapanır.
const sorgu = '(prefers-reduced-motion: reduce)';

export function useHareketAzalt() {
  return useSyncExternalStore(
    (dinle) => {
      const mq = window.matchMedia(sorgu);
      mq.addEventListener('change', dinle);
      return () => mq.removeEventListener('change', dinle);
    },
    () => window.matchMedia(sorgu).matches,
    () => false,
  );
}
