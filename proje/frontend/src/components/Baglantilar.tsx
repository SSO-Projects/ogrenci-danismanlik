// Kurum dışı (selcuk.edu.tr vb.) bağlantılar. Hep yeni sekmede açılır; `noopener noreferrer`
// açılan sayfanın bizim sekmemize erişmesini ve gönderen adresini görmesini engeller.
// Ekran okuyucular için "yeni sekmede açılır" bilgisi eklenir.

import type { ReactNode } from 'react';
import type { Baglanti } from '@/domain/tipler';
import { Ikon } from './Ikon';

export function DisBaglanti({ url, children, className }: { url: string; children: ReactNode; className?: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="gizli-metin"> (yeni sekmede açılır)</span>
    </a>
  );
}

// Bir konunun resmî bağlantıları (rehber, yönlendirme sonucu, talep yan paneli)
export function ResmiBaglantilar({ baglantilar, baslik = 'Resmî bağlantılar' }: { baglantilar?: Baglanti[]; baslik?: string }) {
  if (!baglantilar?.length) return null;
  return (
    <div className="resmi-baglantilar">
      <h4>{baslik}</h4>
      <ul>
        {baglantilar.map((b) => (
          <li key={b.url}>
            <DisBaglanti url={b.url}><Ikon ad="dis" />{b.ad}</DisBaglanti>
          </li>
        ))}
      </ul>
    </div>
  );
}
