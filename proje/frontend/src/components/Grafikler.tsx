// Danışman paneli grafikleri — kütüphanesiz, düz HTML/CSS (çubuklar div, erişilebilir metin).
// Kurallar (dataviz rehberi):
//  - Tek seri → tek renk (kurumsal mavi), lejant yok; başlık neyin çizildiğini söyler.
//  - Durum dağılımı → ayrılmış durum renkleri (kırmızı/amber/yeşil) + ikon + etiket;
//    renk tek başına anlam taşımaz. Üçlü doğrulayıcıdan geçti (CVD ΔE 14,7).
//  - Çubuk ≤ 24px kalın, veri ucu 4px yuvarlak, taban düz; parçalar arası 2px boşluk.
//  - Metin veri rengini giymez; değerler çubuk ucunda metin renginde.
//  - Fareyle/klavyeyle üzerine gelince ipucu; her değer ayrıca "Tablo olarak göster"de.

import { useId, useState, type FocusEvent, type PointerEvent } from 'react';
import { sayi } from '@/core/format';
import { Ikon } from './Ikon';

interface Ipucu { x: number; y: number; deger: string; etiket: string }

function useIpucu() {
  const [ipucu, setIpucu] = useState<Ipucu | null>(null);
  const goster = (e: PointerEvent<HTMLElement> | FocusEvent<HTMLElement>, deger: string, etiket: string) => {
    const kap = (e.currentTarget.closest('.grafik') as HTMLElement).getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    setIpucu({ x: r.left - kap.left + r.width / 2, y: r.top - kap.top, deger, etiket });
  };
  const gizle = () => setIpucu(null);
  const katman = ipucu ? (
    <div className="grafik__ipucu" style={{ left: ipucu.x, top: ipucu.y }} role="status">
      <b>{ipucu.deger}</b><span>{ipucu.etiket}</span>
    </div>
  ) : null;
  return { goster, gizle, katman };
}

function TabloGorunumu({ basliklar, satirlar }: { basliklar: [string, string]; satirlar: [string, number][] }) {
  return (
    <details className="grafik__tablo">
      <summary>Tablo olarak göster</summary>
      <table className="tablo">
        <thead><tr><th>{basliklar[0]}</th><th style={{ textAlign: 'right' }}>{basliklar[1]}</th></tr></thead>
        <tbody>{satirlar.map(([e, d]) => <tr key={e}><td>{e}</td><td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{sayi(d)}</td></tr>)}</tbody>
      </table>
    </details>
  );
}

// ---------- Yatay çubuk (tek seri, büyükten küçüğe) ----------

export interface CubukVerisi { etiket: string; deger: number }

export function YatayCubukGrafik({ baslik, aciklama, veri, birim }: { baslik: string; aciklama?: string; veri: CubukVerisi[]; birim: string }) {
  const { goster, gizle, katman } = useIpucu();
  const id = useId();
  const enBuyuk = Math.max(1, ...veri.map((v) => v.deger));
  return (
    <figure className="kart grafik" aria-labelledby={id}>
      <figcaption className="grafik__bas">
        <h3 id={id}>{baslik}</h3>
        {aciklama ? <p>{aciklama}</p> : null}
      </figcaption>
      {veri.length === 0 ? <p className="grafik__bos">Gösterilecek veri yok.</p> : (
        <ul className="cubuklar">
          {veri.map((v) => (
            <li key={v.etiket} className="cubuk">
              <span className="cubuk__etiket">{v.etiket}</span>
              <span className="cubuk__iz">
                <span
                  className="cubuk__dolgu"
                  style={{ width: `${(v.deger / enBuyuk) * 100}%` }}
                  tabIndex={0}
                  aria-label={`${v.etiket}: ${v.deger} ${birim}`}
                  onPointerMove={(e) => goster(e, `${sayi(v.deger)} ${birim}`, v.etiket)}
                  onPointerLeave={gizle}
                  onFocus={(e) => goster(e, `${sayi(v.deger)} ${birim}`, v.etiket)}
                  onBlur={gizle}
                />
                <span className="cubuk__deger">{sayi(v.deger)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {katman}
      <TabloGorunumu basliklar={['Konu', birim[0]!.toLocaleUpperCase('tr') + birim.slice(1)]} satirlar={veri.map((v) => [v.etiket, v.deger])} />
    </figure>
  );
}

// ---------- Durum dağılımı (parçadan bütüne, tek yığılı çubuk) ----------

export type DurumTonu = 'kritik' | 'uyari' | 'iyi';
const DURUM_IKON: Record<DurumTonu, string> = { kritik: 'uyari', uyari: 'saat', iyi: 'onay' };

export interface DurumParcasi { etiket: string; deger: number; ton: DurumTonu }

export function DurumDagilimi({ baslik, aciklama, parcalar, birim }: { baslik: string; aciklama?: string; parcalar: DurumParcasi[]; birim: string }) {
  const { goster, gizle, katman } = useIpucu();
  const id = useId();
  const toplam = parcalar.reduce((a, p) => a + p.deger, 0);
  const oran = (d: number) => (toplam ? Math.round((d / toplam) * 100) : 0);
  return (
    <figure className="kart grafik" aria-labelledby={id}>
      <figcaption className="grafik__bas">
        <h3 id={id}>{baslik}</h3>
        {aciklama ? <p>{aciklama}</p> : null}
      </figcaption>
      <div className="grafik__toplam"><b>{sayi(toplam)}</b> {birim}</div>
      {toplam === 0 ? <p className="grafik__bos">Gösterilecek veri yok.</p> : (
        <div className="yigin" role="img" aria-label={parcalar.map((p) => `${p.etiket}: ${p.deger}`).join(', ')}>
          {parcalar.filter((p) => p.deger > 0).map((p) => (
            <span
              key={p.etiket}
              className={`yigin__parca yigin__parca--${p.ton}`}
              style={{ flexGrow: p.deger }}
              tabIndex={0}
              aria-label={`${p.etiket}: ${p.deger} ${birim} (%${oran(p.deger)})`}
              onPointerMove={(e) => goster(e, `${sayi(p.deger)} ${birim} · %${oran(p.deger)}`, p.etiket)}
              onPointerLeave={gizle}
              onFocus={(e) => goster(e, `${sayi(p.deger)} ${birim} · %${oran(p.deger)}`, p.etiket)}
              onBlur={gizle}
            />
          ))}
        </div>
      )}
      <ul className="lejant">
        {parcalar.map((p) => (
          <li key={p.etiket}>
            <span className={`lejant__isaret lejant__isaret--${p.ton}`}><Ikon ad={DURUM_IKON[p.ton]} /></span>
            <span className="lejant__etiket">{p.etiket}</span>
            <b className="lejant__deger">{sayi(p.deger)}</b>
          </li>
        ))}
      </ul>
      {katman}
      <TabloGorunumu basliklar={['Durum', 'Sayı']} satirlar={parcalar.map((p) => [p.etiket, p.deger])} />
    </figure>
  );
}
