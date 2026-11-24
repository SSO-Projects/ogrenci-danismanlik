// Süper yönetici ana sayfası: pilot fakültenin (Teknoloji) bölüm bölüm durumu, danışman yükü
// ve dikkat gerektiren durumlar (danışmanı olmayan bölüm, bölümü uyuşmayan atama, pasif hoca).

import { useMemo } from 'react';
import { Link } from 'react-router';
import { ondalik } from '@/core/format';
import { bolumAdi } from '@/domain/yonetim';
import { useBirimler, useHocalar, useYonetimOgrencileri } from '@/hooks/sorgular';
import { HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { Kpi, YonetimSayfasi } from './ortak';

export default function YonetimPano() {
  return (
    <YonetimSayfasi baslik="Genel bakış" aciklama="Pilot fakülte Teknoloji Fakültesi: öğretim elemanları, danışman yükü ve atama durumu.">
      <Pano />
    </YonetimSayfasi>
  );
}

function Pano() {
  const birimler = useBirimler();
  const hocalar = useHocalar();
  const ogrenciler = useYonetimOgrencileri();

  const ozet = useMemo(() => {
    if (!birimler.data || !hocalar.data || !ogrenciler.data) return null;
    const pilot = birimler.data.filter((b) => b.aktif);
    const hocaBolumu = new Map(hocalar.data.map((h) => [h.id, bolumAdi(birimler.data, h.birimId, h.bolumId)]));
    const danismanlar = hocalar.data.filter((h) => h.aktif && h.danismanlik);
    const bolumler = pilot.flatMap((b) => b.bolumler.map((bl) => {
      const bh = hocalar.data.filter((h) => h.birimId === b.id && h.bolumId === bl.id && h.aktif);
      const bd = bh.filter((h) => h.danismanlik);
      const bo = ogrenciler.data.filter((o) => o.bolum === bl.ad);
      return { birim: b, bolum: bl, hoca: bh.length, danisman: bd.length, ogrenci: bo.length };
    }));
    const uyusmayan = ogrenciler.data.filter((o) => hocaBolumu.has(o.danismanId) && hocaBolumu.get(o.danismanId) !== o.bolum);
    const danismansiz = ogrenciler.data.filter((o) => !danismanlar.some((h) => h.id === o.danismanId));
    return {
      pilot, bolumler, danismanlar, uyusmayan, danismansiz,
      aktifHoca: hocalar.data.filter((h) => h.aktif).length,
      pasifHoca: hocalar.data.filter((h) => !h.aktif).length,
      fakulte: birimler.data.filter((b) => b.tur === 'fakulte').length,
      ortYuk: danismanlar.length ? ogrenciler.data.length / danismanlar.length : 0,
    };
  }, [birimler.data, hocalar.data, ogrenciler.data]);

  const hata = birimler.error ?? hocalar.error ?? ogrenciler.error;
  if (hata) return <HataKutusu hata={hata} />;
  if (!ozet || !birimler.data || !ogrenciler.data) return <div className="kart"><Iskelet satir={8} /></div>;

  const bolumsuzDanisman = ozet.bolumler.filter((b) => b.ogrenci > 0 && b.danisman === 0);
  return (
    <>
      <div className="kpi-izgara">
        <Kpi ikon="katman" deger={String(birimler.data.length)} etiket="Akademik birim" alt={`${ozet.fakulte} fakülte · ${ozet.pilot.length} birim sistemde`} />
        <Kpi ikon="kisiler" deger={String(ozet.aktifHoca)} etiket="Aktif öğretim elemanı" alt={`${ozet.danismanlar.length} danışman${ozet.pasifHoca ? ` · ${ozet.pasifHoca} pasif` : ''}`} />
        <Kpi ikon="kep" deger={String(ogrenciler.data.length)} etiket="Öğrenci" alt={`${ozet.bolumler.length} bölüm`} />
        <Kpi ikon="grafik" deger={ondalik(ozet.ortYuk, 1)} etiket="Danışman başına öğrenci" uyari={ozet.ortYuk > 40} />
      </div>

      {bolumsuzDanisman.length || ozet.uyusmayan.length || ozet.danismansiz.length ? (
        <div className="kart yonetim-uyarilar">
          <div className="kart__bas"><h2><Ikon ad="uyari" /> Dikkat gerektirenler</h2></div>
          <ul className="kart__govde">
            {bolumsuzDanisman.map((b) => (
              <li key={b.bolum.id}><b>{b.bolum.ad}</b>: {b.ogrenci} öğrenci var ama bölümde danışmanlık yapan öğretim elemanı yok. <Link to="/hocalar?yeni=1">Öğretim elemanı ekle</Link></li>
            ))}
            {ozet.uyusmayan.length ? <li><b>{ozet.uyusmayan.length} öğrenci</b> kendi bölümü dışından bir danışmana atanmış. <Link to="/danisman-atama?uyusmayan=1">Atamaları gör</Link></li> : null}
            {ozet.danismansiz.length ? <li><b>{ozet.danismansiz.length} öğrencinin</b> danışmanı pasif ya da danışmanlık yapmıyor. <Link to="/danisman-atama">Danışman ata</Link></li> : null}
          </ul>
        </div>
      ) : <NotKutusu tur="bilgi" ikon="onay">Her öğrencinin kendi bölümünden aktif bir danışmanı var.</NotKutusu>}

      {ozet.pilot.map((b) => (
        <div className="kart" key={b.id}>
          <div className="kart__bas">
            <h2>{b.ad} <Rozet ton="basari" duz>Pilot · sistemde</Rozet></h2>
            <Link className="btn btn--mavi btn--sm" to="/hocalar?yeni=1"><Ikon ad="arti" /> Öğretim elemanı ekle</Link>
          </div>
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Bölüm</th><th>Öğretim elemanı</th><th>Danışman</th><th>Öğrenci</th><th>Danışman başına</th></tr></thead>
            <tbody>
              {ozet.bolumler.filter((x) => x.birim.id === b.id).map((x) => (
                <tr key={x.bolum.id}>
                  <td><Link className="tablo__ana" to={`/hocalar?bolum=${x.bolum.id}`}>{x.bolum.ad}</Link></td>
                  <td>{x.hoca}</td>
                  <td>{x.danisman || <Rozet ton="tehlike" duz>Yok</Rozet>}</td>
                  <td>{x.ogrenci}</td>
                  <td>{x.danisman ? ondalik(x.ogrenci / x.danisman, 1) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      ))}
    </>
  );
}
