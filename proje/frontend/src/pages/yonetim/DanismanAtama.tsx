// Süper yönetici: öğrencilere akademik danışman atama. Öğrenciler seçilir, aktif ve danışmanlık
// yapan bir öğretim elemanı seçilip toplu atanır. Öğrencinin bölümü ile danışmanın bölümü farklıysa
// uyarı gösterilir (yasak değil: çift ana dal, bölüm içi yük dengeleme gibi durumlar olabilir).
// ?uyusmayan=1 yalnızca bölümü uyuşmayan atamaları gösterir.

import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { normallestir } from '@/core/metin';
import { tarihSaat } from '@/core/format';
import { STATULER, bolumAdi, hocaTamAd, statuKapaliMi } from '@/domain/yonetim';
import type { EkDanisman, Hoca, Ogrenci, OgrenciStatusu } from '@/domain/tipler';
import { useAtamaGecmisi, useBirimler, useDanismanAta, useEkDanismanlar, useHocalar, useStatuGuncelle, useYonetimOgrencileri } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { Cekmece } from '@/components/Katman';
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
  const [acik, setAcik] = useState<string | null>(null);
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
  const acikOgrenci = ogrenciler.data.find((o) => o.no === acik);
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
            <th>Öğrenci</th><th>Bölüm</th><th>Sınıf</th><th>Statü</th><th>Danışman</th><th><span className="gizli-metin">İşlem</span></th>
          </tr></thead>
          <tbody>
            {liste.map(({ o, dn, uyusmuyor, gecersiz }) => (
              <tr key={o.no}>
                <td><input type="checkbox" aria-label={`${o.ad} seç`} checked={secili.has(o.no)} onChange={() => sec(o.no)} /></td>
                <td><span className="tablo__ana">{o.ad}</span><div className="tablo__alt">{o.no}</div></td>
                <td>{o.bolum}</td>
                <td>{o.sinif}</td>
                <td><Rozet ton={STATULER[o.statu ?? 'aktif'].ton} duz>{STATULER[o.statu ?? 'aktif'].ad}</Rozet></td>
                <td>
                  {dn ? dn.ad : <Rozet ton="tehlike" duz>Atanmamış</Rozet>}
                  {dn && gecersiz ? <div><Rozet ton="tehlike" duz>Danışman pasif</Rozet></div> : null}
                  {uyusmuyor ? <div className="tablo__alt uyari-metin">Danışmanın bölümü: {dn?.bolum}</div> : null}
                  {(o.ekDanismanlar ?? []).map((e) => (
                    <div key={e.program} className="tablo__alt">{e.tur === 'cap' ? 'ÇAP' : 'Yan dal'} ({e.program}): {hocaBilgi.get(e.danismanId)?.ad ?? '?'}</div>
                  ))}
                </td>
                <td><button type="button" className="btn btn--sm btn--hayalet" aria-label={`${o.ad} ayrıntıları`} onClick={() => setAcik(o.no)}>Ayrıntı</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ) : <Bos ikon="kisiler" baslik="Bu filtrede öğrenci yok" />}
      <Cekmece acik={!!acikOgrenci} onKapat={() => setAcik(null)} baslik={acikOgrenci ? acikOgrenci.ad : ''} ust={acikOgrenci ? <small className="soluk-metin">{acikOgrenci.no} · {acikOgrenci.bolum}</small> : null}>
        {acikOgrenci ? <OgrenciCekmecesi o={acikOgrenci} danismanlar={danismanlar} hocaAd={(id) => hocaBilgi.get(id)?.ad ?? '?'} /> : null}
      </Cekmece>
      <div className="gizlilik-notu"><Ikon ad="bilgi" /> Öğrenci listesi OBİS'ten gelir; yönetici yalnızca danışman atamasını değiştirir. Not, GANO ve başvuru bilgileri bu ekranda gösterilmez. Her atama gerekçesiyle geçmişe yazılır; öğrenci ve iki danışman bilgilendirilir (gerekçe onlara gösterilmez).</div>
    </div>
  );
}

// Tek öğrencinin yönetimi: kayıt statüsü, ÇAP/yan dal danışmanları ve atama geçmişi.
function OgrenciCekmecesi({ o, danismanlar, hocaAd }: { o: Ogrenci; danismanlar: Hoca[]; hocaAd: (id: string) => string }) {
  const statuGuncelle = useStatuGuncelle();
  const ekGuncelle = useEkDanismanlar();
  const gecmis = useAtamaGecmisi(o.no);
  const toast = useToast();
  const mevcut = o.statu ?? 'aktif';
  const [statu, setStatu] = useState<OgrenciStatusu>(mevcut);
  const [statuNot, setStatuNot] = useState('');
  const [ekler, setEkler] = useState<EkDanisman[]>(o.ekDanismanlar ?? []);
  const adaylar = danismanlar.filter((h) => h.id !== o.danismanId);
  const ekDegisti = JSON.stringify(ekler) !== JSON.stringify(o.ekDanismanlar ?? []);

  const statuKaydet = () => statuGuncelle.mutate({ no: o.no, statu, aciklama: statuNot }, {
    onSuccess: () => { toast(`Statü güncellendi: ${STATULER[statu].ad}`); setStatuNot(''); },
    onError: (e) => toast(hataMesaji(e), 'hata'),
  });
  const ekKaydet = () => ekGuncelle.mutate({ no: o.no, ekler }, {
    onSuccess: () => toast('Program danışmanları kaydedildi'),
    onError: (e) => toast(hataMesaji(e), 'hata'),
  });
  const ekDegis = (i: number, p: Partial<EkDanisman>) => setEkler((l) => l.map((e, j) => (j === i ? { ...e, ...p } : e)));

  return (
    <div className="cekmece-bolumler">
      <section aria-labelledby="oc-statu">
        <h3 id="oc-statu">Kayıt statüsü</h3>
        <p className="soluk-metin">Şu an: <Rozet ton={STATULER[mevcut].ton} duz>{STATULER[mevcut].ad}</Rozet>.{o.obisDurumu ? ` OBİS'teki durumu: ${o.obisDurumu}.` : ''} OBİS'teki durum değişince statü eşitlemeyle güncellenir.</p>
        <div className="alan">
          <label htmlFor="oc-statu-sec">Yeni statü</label>
          <select className="secim" id="oc-statu-sec" value={statu} onChange={(e) => setStatu(e.target.value as OgrenciStatusu)}>
            {(Object.keys(STATULER) as OgrenciStatusu[]).map((s) => <option key={s} value={s}>{STATULER[s].ad}</option>)}
          </select>
          <span className="alan__ipucu">{STATULER[statu].aciklama}</span>
        </div>
        <div className="alan">
          <label htmlFor="oc-statu-not">Gerekçe / karar bilgisi</label>
          <input className="girdi" id="oc-statu-not" maxLength={200} placeholder="ör. Yönetim Kurulu kararı 2026/45" value={statuNot} onChange={(e) => setStatuNot(e.target.value)} />
        </div>
        {statuKapaliMi(statu) && !statuKapaliMi(mevcut) ? (
          <NotKutusu tur="tehlike" ikon="uyari">Kayıt kapanınca öğrencinin açık başvuruları geri çekilir, açık talepleri kapanır ve gelecek randevuları iptal edilir.</NotKutusu>
        ) : null}
        <button type="button" className="btn btn--mavi btn--sm" disabled={statu === mevcut || statuNot.trim().length < 3 || statuGuncelle.isPending} onClick={statuKaydet}>Statüyü kaydet</button>
      </section>

      <section aria-labelledby="oc-ek">
        <h3 id="oc-ek">Çift ana dal / yan dal danışmanları</h3>
        <p className="soluk-metin">Ana program danışmanı: <b>{hocaAd(o.danismanId)}</b>. Her ek program için ayrı danışman atanır; o programa ait dilekçeler bu danışmana gider.</p>
        {ekler.length ? ekler.map((e, i) => (
          <fieldset key={i} className="ek-danisman">
            <legend className="gizli-metin">Ek program {i + 1}</legend>
            <div className="alan">
              <label htmlFor={`oc-tur-${i}`}>Tür</label>
              <select className="secim" id={`oc-tur-${i}`} value={e.tur} onChange={(ev) => ekDegis(i, { tur: ev.target.value as EkDanisman['tur'] })}>
                <option value="cap">Çift ana dal</option><option value="yandal">Yan dal</option>
              </select>
            </div>
            <div className="alan">
              <label htmlFor={`oc-program-${i}`}>Program</label>
              <input className="girdi" id={`oc-program-${i}`} placeholder="ör. Elektrik-Elektronik Mühendisliği" value={e.program} onChange={(ev) => ekDegis(i, { program: ev.target.value })} />
            </div>
            <div className="alan">
              <label htmlFor={`oc-dn-${i}`}>Danışman</label>
              <select className="secim" id={`oc-dn-${i}`} value={e.danismanId} onChange={(ev) => ekDegis(i, { danismanId: ev.target.value })}>
                <option value="">Danışman seç…</option>
                {adaylar.map((h) => <option key={h.id} value={h.id}>{hocaTamAd(h)}</option>)}
              </select>
            </div>
            <button type="button" className="btn-baglanti" onClick={() => setEkler((l) => l.filter((_, j) => j !== i))}>Bu programı kaldır</button>
          </fieldset>
        )) : <p className="soluk-metin">Ek program yok.</p>}
        <div className="form-alt">
          <button type="button" className="btn btn--sm btn--hayalet" onClick={() => setEkler((l) => [...l, { tur: 'cap', program: '', danismanId: '' }])}>+ Program ekle</button>
          <button type="button" className="btn btn--mavi btn--sm" disabled={!ekDegisti || ekGuncelle.isPending} onClick={ekKaydet}>Program danışmanlarını kaydet</button>
        </div>
      </section>

      <section aria-labelledby="oc-gecmis">
        <h3 id="oc-gecmis">Atama geçmişi</h3>
        {gecmis.error ? <HataKutusu hata={gecmis.error} /> : !gecmis.data ? <Iskelet satir={2} /> : gecmis.data.length ? (
          <ol className="zaman-cizelgesi">
            {gecmis.data.map((a) => (
              <li key={a.id}>
                <div><b>{a.eskiDanismanAd ?? 'Atanmamış'} → {a.yeniDanismanAd}</b></div>
                <div className="tablo__alt">{tarihSaat(a.zaman)} · {a.yapan} · {a.aciklama}</div>
              </li>
            ))}
          </ol>
        ) : <p className="soluk-metin">Bu öğrencinin atama değişikliği yok.</p>}
      </section>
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
                    {a.neden === 'danisman-degisikligi' ? <Rozet ton="mor" duz>Öğrenci başvurusu {a.basvuruNo}</Rozet> : a.neden === 'obis' ? <Rozet ton="notr" duz>OBİS</Rozet> : <Rozet ton="bilgi" duz>Yönetici ataması</Rozet>}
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
