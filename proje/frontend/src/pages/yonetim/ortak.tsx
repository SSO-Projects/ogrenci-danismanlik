// Süper yönetici sayfalarının ortak parçaları.

import type { ReactNode } from 'react';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { Ikon } from '@/components/Ikon';

export function YonetimSayfasi({ baslik, aciklama, children }: { baslik: string; aciklama: string; children: ReactNode }) {
  return (
    <>
      <SayfaBasligi baslik={baslik} aciklama={aciklama} />
      <RolKapisi rol="yonetici"><div className="kap sayfa-govde">{children}</div></RolKapisi>
    </>
  );
}

export function Kpi({ ikon, deger, etiket, alt, uyari = false }: { ikon: string; deger: string; etiket: string; alt?: string; uyari?: boolean }) {
  return (
    <div className={`kart kpi${uyari ? ' kpi--uyari' : ''}`}>
      <span className="ikon-kutu"><Ikon ad={ikon} /></span>
      <div>
        <div className="kpi__deger">{deger}</div>
        <div className="kpi__etiket">{etiket}</div>
        {alt ? <div className="tablo__alt">{alt}</div> : null}
      </div>
    </div>
  );
}
