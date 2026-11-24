// Süper yönetici: Selçuk Üniversitesi'nin bütün akademik birimleri (selcuk.edu.tr'den).
// Sistemde açık olan (pilot) birim bölümleri ve öğretim elemanı sayılarıyla gösterilir;
// diğerleri "planlandı" olarak listelenir ve resmî sayfalarına bağlanır.

import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { normallestir } from '@/core/metin';
import type { AkademikBirim, BirimTuru } from '@/domain/tipler';
import { useBirimler, useHocalar } from '@/hooks/sorgular';
import { DisBaglanti } from '@/components/Baglantilar';
import { HataKutusu, Iskelet, Rozet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { Kpi, YonetimSayfasi } from './ortak';

const TURLER: Record<BirimTuru, { cogul: string; ikon: string }> = {
  fakulte: { cogul: 'Fakülteler', ikon: 'kep' },
  enstitu: { cogul: 'Enstitüler', ikon: 'kitap' },
  yuksekokul: { cogul: 'Yüksekokullar', ikon: 'katman' },
  myo: { cogul: 'Meslek Yüksekokulları', ikon: 'canta' },
  konservatuvar: { cogul: 'Konservatuvarlar', ikon: 'yildiz' },
};

export default function AkademikBirimler() {
  return (
    <YonetimSayfasi baslik="Akademik birimler" aciklama="Selçuk Üniversitesi'nin fakülte, enstitü ve yüksekokulları. Sistem şimdilik Teknoloji Fakültesi'nde açık; diğer birimler sırayla eklenecek.">
      <Birimler />
    </YonetimSayfasi>
  );
}

function Birimler() {
  const birimler = useBirimler();
  const hocalar = useHocalar();
  const [arama, setArama] = useState('');
  const q = normallestir(useDeferredValue(arama));

  const gruplar = useMemo(() => (Object.keys(TURLER) as BirimTuru[]).map((tur) => ({
    tur,
    birimler: (birimler.data ?? []).filter((b) => b.tur === tur && (!q || normallestir(b.ad).includes(q))),
    toplam: (birimler.data ?? []).filter((b) => b.tur === tur).length,
  })), [birimler.data, q]);

  if (birimler.error) return <HataKutusu hata={birimler.error} />;
  if (!birimler.data) return <div className="kart"><Iskelet satir={8} /></div>;

  const pilot = birimler.data.filter((b) => b.aktif);
  return (
    <>
      <div className="kpi-izgara">
        {(['fakulte', 'enstitu', 'yuksekokul', 'myo'] as BirimTuru[]).map((t) => (
          <Kpi key={t} ikon={TURLER[t].ikon} deger={String(gruplar.find((g) => g.tur === t)?.toplam ?? 0)} etiket={TURLER[t].cogul} />
        ))}
      </div>

      {pilot.map((b) => <PilotBirim key={b.id} birim={b} hocaSayisi={(bolumId) => (hocalar.data ?? []).filter((h) => h.birimId === b.id && h.bolumId === bolumId && h.aktif).length} />)}

      <div className="kart">
        <div className="arac-cubugu">
          <label className="gizli-metin" htmlFor="b-ara">Birim ara</label>
          <input className="girdi" id="b-ara" type="search" placeholder="Fakülte, enstitü ya da yüksekokul ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
        </div>
        <div className="kart__govde birim-gruplari">
          {gruplar.filter((g) => g.birimler.length).map((g) => (
            <section key={g.tur} aria-labelledby={`bg-${g.tur}`}>
              <h2 className="birim-gruplari__baslik" id={`bg-${g.tur}`}><Ikon ad={TURLER[g.tur].ikon} /> {TURLER[g.tur].cogul} <span className="soluk-metin">({g.toplam})</span></h2>
              <ul className="birim-listesi">
                {g.birimler.map((b) => (
                  <li key={b.id} className={b.aktif ? 'birim-listesi__oge birim-listesi__oge--aktif' : 'birim-listesi__oge'}>
                    <DisBaglanti url={b.url}>{b.ad}</DisBaglanti>
                    {b.aktif ? <Rozet ton="basari" duz>Sistemde</Rozet> : <Rozet ton="notr" duz>Planlandı</Rozet>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!gruplar.some((g) => g.birimler.length) ? <p className="soluk-metin">Aramaya uyan birim yok.</p> : null}
        </div>
        <div className="gizlilik-notu"><Ikon ad="bilgi" /> Liste selcuk.edu.tr Akademik sayfasından alındı (24 Kasım 2026). Birim adı ya da adresi değişirse <code>data/akademikBirimler.ts</code> güncellenir.</div>
      </div>
    </>
  );
}

function PilotBirim({ birim, hocaSayisi }: { birim: AkademikBirim; hocaSayisi: (bolumId: string) => number }) {
  return (
    <div className="kart">
      <div className="kart__bas">
        <h2>{birim.ad} <Rozet ton="basari" duz>Pilot · sistemde</Rozet></h2>
        <DisBaglanti url={birim.url} className="btn btn--cizgi btn--sm"><Ikon ad="dis" /> Resmî sayfa</DisBaglanti>
      </div>
      <ul className="kart__govde bolum-kartlari">
        {birim.bolumler.map((b) => (
          <li key={b.id} className="bolum-karti">
            <b>{b.ad}</b>
            <span className="soluk-metin">{hocaSayisi(b.id)} öğretim elemanı</span>
            <span className="bolum-karti__linkler">
              <Link to={`/hocalar?bolum=${b.id}`}>Öğretim elemanları</Link>
              <DisBaglanti url={b.url}>Bölüm sayfası</DisBaglanti>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
