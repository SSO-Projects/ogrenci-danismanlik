// Küçük sunum bileşenleri: rozetler, boş durum, yükleniyor iskeleti, hata kutusu.

import type { ReactNode } from 'react';
import { Ikon } from './Ikon';
import { DURUMLAR, ONCELIKLER, slaDurumu, type Ton } from '@/domain/talep';
import { hataMesaji } from '@/services/hata';
import type { Oncelik, Talep, TalepDurumu } from '@/domain/tipler';

export function Rozet({ ton = 'notr', duz = false, children }: { ton?: Ton; duz?: boolean; children: ReactNode }) {
  return <span className={`rozet rozet--${ton}${duz ? ' rozet--duz' : ''}`}>{children}</span>;
}

export const DurumRozeti = ({ durum }: { durum: TalepDurumu }) => <Rozet ton={DURUMLAR[durum].ton}>{DURUMLAR[durum].ad}</Rozet>;

export const OncelikRozeti = ({ oncelik }: { oncelik: Oncelik }) =>
  oncelik === 'normal' ? null : <Rozet ton={ONCELIKLER[oncelik].ton} duz>{ONCELIKLER[oncelik].ad}</Rozet>;

export function SlaRozeti({ talep }: { talep: Pick<Talep, 'durum' | 'slaBitis'> }) {
  const s = slaDurumu(talep);
  return <Rozet ton={s.ton} duz><Ikon ad="saat" />{s.metin}</Rozet>;
}

export function Bos({ ikon = 'gelen', gorsel, baslik, metin, children }: { ikon?: string; gorsel?: ReactNode; baslik: string; metin?: string; children?: ReactNode }) {
  return (
    <div className="bos">
      {gorsel ? <div className="bos__gorsel">{gorsel}</div> : <div className="ikon-kutu"><Ikon ad={ikon} /></div>}
      <h3>{baslik}</h3>
      {metin ? <p>{metin}</p> : null}
      {children}
    </div>
  );
}

export function Iskelet({ satir = 3 }: { satir?: number }) {
  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }} aria-busy="true" aria-label="Yükleniyor">
      {Array.from({ length: satir }, (_, i) => <div key={i} className="iskelet" style={{ width: `${90 - i * 15}%` }} />)}
    </div>
  );
}

export function HataKutusu({ hata }: { hata: unknown }) {
  return <div className="not-kutu not-kutu--tehlike" role="alert"><Ikon ad="uyari" /><p>{hataMesaji(hata)}</p></div>;
}

export function NotKutusu({ tur = 'bilgi', ikon = 'bilgi', children, style }: { tur?: 'bilgi' | 'sari' | 'tehlike'; ikon?: string; children: ReactNode; style?: React.CSSProperties }) {
  return <div className={`not-kutu not-kutu--${tur}`} style={style}><Ikon ad={ikon} /><p>{children}</p></div>;
}
