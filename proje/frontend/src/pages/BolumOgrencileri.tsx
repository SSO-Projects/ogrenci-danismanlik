// Bölüm başkanının "Bölüm öğrencileri" sayfası: bölümdeki bütün öğrenciler ve her birinin danışmanı.
// Yalnız kimlik, sınıf, statü ve danışman gösterilir; akademik durum, talep, başvuru ve notlar
// danışmanın kendisindedir. Danışman ataması süper yöneticide kalır; bu sayfa yalnızca okur.

import { useDeferredValue, useMemo, useState } from 'react';
import { normallestir } from '@/core/metin';
import { STATULER } from '@/domain/yonetim';
import { useBolumOgrencileri, useOturum } from '@/hooks/sorgular';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';

const ATANMAMIS = '-';

export default function BolumOgrencileri() {
  return (
    <>
      <SayfaBasligi baslik="Bölüm öğrencileri" aciklama="Bölümündeki bütün öğrenciler ve her birinin akademik danışmanı." />
      <RolKapisi rol="danisman"><div className="kap sayfa-govde"><Liste /></div></RolKapisi>
    </>
  );
}

function Liste() {
  const oturum = useOturum();
  const baskan = !!oturum.data?.gorevler?.bolumBaskani;
  const ogrenciler = useBolumOgrencileri(baskan);
  const [arama, setArama] = useState('');
  const [danisman, setDanisman] = useState('');
  const [sinif, setSinif] = useState('');
  const q = normallestir(useDeferredValue(arama));

  // Danışman başına öğrenci sayısı: süzgeç seçenekleri ve özet satırı buradan çıkar.
  const danismanlar = useMemo(() => {
    const m = new Map<string, { id: string; ad: string; sayi: number }>();
    for (const o of ogrenciler.data ?? []) {
      const id = o.danismanId ?? ATANMAMIS;
      const k = m.get(id) ?? { id, ad: o.danismanAd ?? 'Danışman atanmamış', sayi: 0 };
      k.sayi += 1;
      m.set(id, k);
    }
    return [...m.values()].sort((a, b) => (a.id === ATANMAMIS ? 1 : b.id === ATANMAMIS ? -1 : a.ad.localeCompare(b.ad, 'tr')));
  }, [ogrenciler.data]);
  const siniflar = useMemo(() => [...new Set((ogrenciler.data ?? []).map((o) => o.sinif))].sort((a, b) => a - b), [ogrenciler.data]);

  const liste = useMemo(() => (ogrenciler.data ?? []).filter((o) =>
    (!danisman || (o.danismanId ?? ATANMAMIS) === danisman)
    && (!sinif || String(o.sinif) === sinif)
    && (!q || normallestir(`${o.ad} ${o.no} ${o.danismanAd ?? ''}`).includes(q))), [ogrenciler.data, danisman, sinif, q]);

  if (!oturum.data) return <div className="kart"><Iskelet satir={6} /></div>;
  if (!baskan) {
    return <NotKutusu tur="bilgi" ikon="bilgi">Bu sayfa yalnızca bölüm başkanlarına açık. Bölüm başkanlığı görevi süper yönetici tarafından tanımlanır.</NotKutusu>;
  }
  if (ogrenciler.error) return <HataKutusu hata={ogrenciler.error} />;
  if (!ogrenciler.data) return <div className="kart"><Iskelet satir={6} /></div>;

  return (
    <div className="kart">
      <div className="arac-cubugu">
        <label className="gizli-metin" htmlFor="bo-ara">Öğrenci ara</label>
        <input className="girdi" id="bo-ara" type="search" placeholder="Ad, numara ya da danışman adıyla ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
        <label className="gizli-metin" htmlFor="bo-danisman">Danışman</label>
        <select className="secim" id="bo-danisman" value={danisman} onChange={(e) => setDanisman(e.target.value)}>
          <option value="">Tüm danışmanlar ({ogrenciler.data.length})</option>
          {danismanlar.map((d) => <option key={d.id} value={d.id}>{d.ad} ({d.sayi})</option>)}
        </select>
        <label className="gizli-metin" htmlFor="bo-sinif">Sınıf</label>
        <select className="secim" id="bo-sinif" value={sinif} onChange={(e) => setSinif(e.target.value)}>
          <option value="">Tüm sınıflar</option>
          {siniflar.map((s) => <option key={s} value={s}>{s}. sınıf</option>)}
        </select>
      </div>

      {liste.length ? (
        <div className="tablo-sar"><table className="tablo">
          <caption className="gizli-metin">Bölüm öğrencileri ve danışmanları</caption>
          <thead><tr><th>Öğrenci</th><th>Sınıf</th><th>Durum</th><th>Danışman</th></tr></thead>
          <tbody>
            {liste.map((o) => {
              const statu = STATULER[o.statu ?? 'aktif'];
              return (
                <tr key={o.no}>
                  <td><span className="tablo__ana">{o.ad}</span><div className="tablo__alt">{o.no}</div></td>
                  <td>{o.sinif}. sınıf</td>
                  <td><Rozet ton={statu.ton}>{statu.ad}</Rozet></td>
                  <td>
                    {o.danismanAd ?? <Rozet ton="uyari">Danışman atanmamış</Rozet>}
                    {o.vekilAd ? <div className="tablo__alt">Vekâleten: {o.vekilAd}</div> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      ) : <Bos ikon="kisiler" baslik={ogrenciler.data.length ? 'Bu süzgece uyan öğrenci yok' : 'Bölümde kayıtlı öğrenci yok'} metin={ogrenciler.data.length ? 'Aramayı ya da süzgeçleri değiştir.' : 'Öğrenciler bölüme kaydedildikçe burada listelenir.'} />}
      <div className="gizlilik-notu">Burada yalnızca öğrencinin kimliği, sınıfı, kayıt durumu ve danışmanı görünür. Akademik durum, sorular, dilekçeler ve görüşme notları öğrencinin danışmanındadır. Danışman atamasını süper yönetici yapar.</div>
    </div>
  );
}
