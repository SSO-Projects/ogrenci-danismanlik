// Süper yönetici: öğrencilere akademik danışman atama. Öğrenciler seçilir, aktif ve danışmanlık
// yapan bir öğretim elemanı seçilip toplu atanır. Öğrencinin bölümü ile danışmanın bölümü farklıysa
// uyarı gösterilir (yasak değil: çift ana dal, bölüm içi yük dengeleme gibi durumlar olabilir).
// ?uyusmayan=1 yalnızca bölümü uyuşmayan atamaları gösterir.

import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { normallestir } from '@/core/metin';
import { tarihSaat } from '@/core/format';
import { bolumAdi, hocaTamAd } from '@/domain/yonetim';
import { useAtamaGecmisi, useBirimler, useDanismanAta, useHocalar, useYonetimOgrencileri } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Bos, HataKutusu, Iskelet, Rozet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { useToast } from '@/components/Toast';
import { YonetimSayfasi } from './ortak';

export default function DanismanAtama() {
  return (
    <YonetimSayfasi baslik="Danışman ataması" aciklama="Öğrencileri seç, danışmanlarını ata ya da değiştir. Yeni danışman öğrenciyi, taleplerini ve başvurularını hemen görür.">
      <Atama />
      <AtamaGecmisi />
    </YonetimSayfasi>
  );
}

function Atama() {
  const birimler = useBirimler();
  const hocalar = useHocalar();
  const ogrenciler = useYonetimOgrencileri();
  const ata = useDanismanAta();
  const toast = useToast();
  const [params] = useSearchParams();
  const [arama, setArama] = useState('');
  const [bolum, setBolum] = useState('');
  const [danisman, setDanisman] = useState('');
  const [uyusmayan, setUyusmayan] = useState(params.get('uyusmayan') === '1');
  const [secili, setSecili] = useState<Set<string>>(new Set());
  const [hedef, setHedef] = useState('');
  const [gerekce, setGerekce] = useState('');
  const q = normallestir(useDeferredValue(arama));

  const hocaBilgi = useMemo(() => new Map((hocalar.data ?? []).map((h) => [h.id, {
    h, ad: hocaTamAd(h), bolum: birimler.data ? bolumAdi(birimler.data, h.birimId, h.bolumId) : '',
  }])), [hocalar.data, birimler.data]);

  const satirlar = useMemo(() => (ogrenciler.data ?? []).map((o) => {
    const dn = hocaBilgi.get(o.danismanId);
    return { o, dn, uyusmuyor: !!dn && dn.bolum !== o.bolum, gecersiz: !dn || !dn.h.aktif || !dn.h.danismanlik };
  }), [ogrenciler.data, hocaBilgi]);

  const liste = useMemo(() => satirlar
    .filter((s) => !bolum || s.o.bolum === bolum)
    .filter((s) => !danisman || s.o.danismanId === danisman)
    .filter((s) => !uyusmayan || s.uyusmuyor || s.gecersiz)
    .filter((s) => !q || normallestir(`${s.o.ad} ${s.o.no} ${s.dn?.ad ?? ''}`).includes(q)),
  [satirlar, bolum, danisman, uyusmayan, q]);

  const hata = birimler.error ?? hocalar.error ?? ogrenciler.error;
  if (hata) return <HataKutusu hata={hata} />;
  if (!birimler.data || !hocalar.data || !ogrenciler.data) return <div className="kart"><Iskelet satir={8} /></div>;

  const danismanlar = hocalar.data.filter((h) => h.aktif && h.danismanlik);
  const bolumler = [...new Set(ogrenciler.data.map((o) => o.bolum))].sort((a, b) => a.localeCompare(b, 'tr'));
  const secilenler = liste.filter((s) => secili.has(s.o.no));
  const hepsiSecili = liste.length > 0 && secilenler.length === liste.length;
  const sec = (no: string) => setSecili((s) => { const y = new Set(s); if (y.has(no)) y.delete(no); else y.add(no); return y; });
  const hedefBilgi = hedef ? hocaBilgi.get(hedef) : undefined;
  const farkliBolum = hedefBilgi ? secilenler.filter((s) => s.o.bolum !== hedefBilgi.bolum).length : 0;

  const gerekceTamam = gerekce.trim().length >= 5;
  const uygula = () => {
    if (!hedef || !secilenler.length || !gerekceTamam) return;
    ata.mutate({ ogrenciNolar: secilenler.map((s) => s.o.no), hocaId: hedef, aciklama: gerekce }, {
      onSuccess: ({ guncellenen }) => {
        toast(guncellenen ? `${guncellenen} öğrencinin danışmanı ${hedefBilgi?.ad} olarak güncellendi` : 'Seçilen öğrencilerin danışmanı zaten bu öğretim elemanı');
        setSecili(new Set());
        setGerekce('');
      },
      onError: (e) => toast(hataMesaji(e), 'hata'),
    });
  };

  return (
    <div className="kart">
      <div className="arac-cubugu">
        <label className="gizli-metin" htmlFor="a-ara">Öğrenci ara</label>
        <input className="girdi" id="a-ara" type="search" placeholder="Öğrenci adı, numarası ya da danışman adı…" value={arama} onChange={(e) => setArama(e.target.value)} />
        <label className="gizli-metin" htmlFor="a-bolum">Bölüm</label>
        <select className="secim" id="a-bolum" value={bolum} onChange={(e) => setBolum(e.target.value)}>
          <option value="">Tüm bölümler</option>
          {bolumler.map((b) => <option key={b}>{b}</option>)}
        </select>
        <label className="gizli-metin" htmlFor="a-danisman">Mevcut danışman</label>
        <select className="secim" id="a-danisman" value={danisman} onChange={(e) => setDanisman(e.target.value)}>
          <option value="">Tüm danışmanlar</option>
          {hocalar.data.filter((h) => h.danisanSayisi).map((h) => <option key={h.id} value={h.id}>{hocaTamAd(h)} ({h.danisanSayisi})</option>)}
        </select>
        <label className="onay arac-cubugu__onay"><input type="checkbox" checked={uyusmayan} onChange={(e) => setUyusmayan(e.target.checked)} /><span>Yalnızca sorunlu atamalar</span></label>
      </div>

      {secilenler.length ? (
        <div className="secim-cubugu" role="region" aria-label="Seçili öğrencilere danışman ata">
          <span>{secilenler.length} öğrenci seçili</span>
          <label className="gizli-metin" htmlFor="a-hedef">Atanacak danışman</label>
          <select className="secim" id="a-hedef" value={hedef} onChange={(e) => setHedef(e.target.value)}>
            <option value="">Danışman seç…</option>
            {danismanlar.map((h) => <option key={h.id} value={h.id}>{hocaTamAd(h)} · {hocaBilgi.get(h.id)?.bolum} ({h.danisanSayisi} danışan)</option>)}
          </select>
          <label className="gizli-metin" htmlFor="a-gerekce">Atama gerekçesi</label>
          <input className="girdi secim-cubugu__gerekce" id="a-gerekce" maxLength={300} placeholder="Gerekçe (ör. yük dengeleme, danışman emekli oldu)" value={gerekce} onChange={(e) => setGerekce(e.target.value)} />
          <button type="button" className="btn btn--mavi btn--sm" disabled={!hedef || !gerekceTamam || ata.isPending} onClick={uygula}
            title={!gerekceTamam ? 'Gerekçe denetim kaydına girer; en az 5 karakter yaz.' : undefined}><Ikon ad="yonlendir" /> Danışman olarak ata</button>
          {farkliBolum ? <span className="uyari-metin"><Ikon ad="uyari" /> {farkliBolum} öğrencinin bölümü danışmandan farklı</span> : null}
          <span className="secim-cubugu__bosluk" />
          <button type="button" className="btn-baglanti" onClick={() => setSecili(new Set())}>Seçimi kaldır</button>
        </div>
      ) : null}

      {liste.length ? (
        <div className="tablo-sar"><table className="tablo">
          <thead><tr>
            <th><input type="checkbox" aria-label="Listedeki tüm öğrencileri seç" checked={hepsiSecili} onChange={() => setSecili(hepsiSecili ? new Set() : new Set(liste.map((s) => s.o.no)))} /></th>
            <th>Öğrenci</th><th>Bölüm</th><th>Sınıf</th><th>Danışman</th>
          </tr></thead>
          <tbody>
            {liste.map(({ o, dn, uyusmuyor, gecersiz }) => (
              <tr key={o.no}>
                <td><input type="checkbox" aria-label={`${o.ad} seç`} checked={secili.has(o.no)} onChange={() => sec(o.no)} /></td>
                <td><span className="tablo__ana">{o.ad}</span><div className="tablo__alt">{o.no}</div></td>
                <td>{o.bolum}</td>
                <td>{o.sinif}</td>
                <td>
                  {dn ? dn.ad : <Rozet ton="tehlike" duz>Atanmamış</Rozet>}
                  {dn && gecersiz ? <div><Rozet ton="tehlike" duz>Danışman pasif</Rozet></div> : null}
                  {uyusmuyor ? <div className="tablo__alt uyari-metin">Danışmanın bölümü: {dn?.bolum}</div> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ) : <Bos ikon="kisiler" baslik="Bu filtrede öğrenci yok" />}
      <div className="gizlilik-notu"><Ikon ad="bilgi" /> Öğrenci listesi OBİS'ten gelir; yönetici yalnızca danışman atamasını değiştirir. Not, GANO ve başvuru bilgileri bu ekranda gösterilmez. Her atama gerekçesiyle geçmişe yazılır; öğrenci ve iki danışman bilgilendirilir (gerekçe onlara gösterilmez).</div>
    </div>
  );
}

// Denetim kaydı: kim, kimi, kimden kime, ne zaman, neden atadı. Silinmez, düzenlenmez.
function AtamaGecmisi() {
  const gecmis = useAtamaGecmisi();
  const [arama, setArama] = useState('');
  const q = normallestir(useDeferredValue(arama));
  if (gecmis.error) return <HataKutusu hata={gecmis.error} />;
  if (!gecmis.data) return <div className="kart"><Iskelet satir={4} /></div>;
  const liste = gecmis.data.filter((a) => !q || normallestir(`${a.ogrenciAd} ${a.ogrenciNo} ${a.eskiDanismanAd ?? ''} ${a.yeniDanismanAd} ${a.aciklama}`).includes(q));
  return (
    <section className="kart" aria-labelledby="atama-gecmisi">
      <div className="kart__bas"><h2 id="atama-gecmisi">Atama geçmişi</h2><span className="soluk-metin">{gecmis.data.length} kayıt</span></div>
      {gecmis.data.length ? (
        <>
          <div className="arac-cubugu">
            <label className="gizli-metin" htmlFor="g-ara">Geçmişte ara</label>
            <input className="girdi" id="g-ara" type="search" placeholder="Öğrenci, danışman ya da gerekçede ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
          </div>
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Tarih</th><th>Öğrenci</th><th>Değişiklik</th><th>Neden</th><th>Yapan</th></tr></thead>
            <tbody>
              {liste.map((a) => (
                <tr key={a.id}>
                  <td>{tarihSaat(a.zaman)}</td>
                  <td><span className="tablo__ana">{a.ogrenciAd}</span><div className="tablo__alt">{a.ogrenciNo}</div></td>
                  <td>{a.eskiDanismanAd ?? 'Atanmamış'} <Ikon ad="ok" /> <b>{a.yeniDanismanAd}</b></td>
                  <td>
                    {a.neden === 'danisman-degisikligi' ? <Rozet ton="mor" duz>Öğrenci başvurusu {a.basvuruNo}</Rozet> : <Rozet ton="bilgi" duz>Yönetici ataması</Rozet>}
                    <div className="tablo__alt">{a.aciklama}</div>
                  </td>
                  <td>{a.yapan}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      ) : <Bos ikon="saat" baslik="Henüz atama değişikliği yok" metin="Yapılan her atama burada gerekçesiyle listelenir." />}
    </section>
  );
}
