// Danışmanın görüşme kayıtları: not ekleme formu (pencerede), öğrenci bazında görüşme
// geçmişi ve açık takipler. Kayıtlar yalnızca danışmana görünür; öğrenciye gösterilmez.
// Yönergedeki "takip eder, yönlendirir" görevinin kaydı burada tutulur.

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { gorece, isoGun, tarih } from '@/core/format';
import { GORUSME_KANALLARI, acikTakipler, type Takip } from '@/domain/danisman';
import type { DanisanOgrenci, Gorusme, GorusmeKanali, Kategori, Randevu } from '@/domain/tipler';
import { useDanismanNotu, useGorusmeEkle, useGorusmeGuncelle } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from './Ikon';
import { Modal } from './Katman';
import { Bos, Rozet } from './GeriBildirim';
import { useToast } from './Toast';

interface FormOzellik {
  kategoriler: Kategori[];
  ogrenciler?: DanisanOgrenci[];   // öğrenci sabit değilse seçim listesi
  ogrenciNo?: string;
  randevu?: Randevu;               // randevudan açıldıysa konu, kanal ve tarih oradan gelir
  onBitti: () => void;
}

function GorusmeFormu({ kategoriler, ogrenciler, ogrenciNo, randevu, onBitti }: FormOzellik) {
  const ekle = useGorusmeEkle();
  const toast = useToast();
  const birimler = [...new Set(kategoriler.map((k) => k.birim))].filter((b) => b !== 'Akademik Danışman');
  const [no, setNo] = useState(ogrenciNo ?? randevu?.ogrenciNo ?? '');
  const [gun, setGun] = useState(isoGun(randevu ? new Date(randevu.bas) : new Date()));
  const [kanal, setKanal] = useState<GorusmeKanali>(randevu ? (randevu.tur === 'cevrimici' ? 'cevrimici' : 'yuz-yuze') : 'yuz-yuze');
  const [kategoriId, setKategoriId] = useState(randevu?.kategoriId ?? kategoriler[0]!.id);
  const [not, setNot] = useState('');
  const [kararlar, setKararlar] = useState('');
  const [takip, setTakip] = useState('');
  const [birim, setBirim] = useState('');
  const [hata, setHata] = useState('');

  const gonder = (e: FormEvent) => {
    e.preventDefault();
    if (!no) { setHata('Öğrenci seç.'); return; }
    if (not.trim().length < 5) { setHata('Görüşmede ne konuşulduğunu birkaç kelimeyle yaz.'); return; }
    setHata('');
    ekle.mutate({
      ogrenciNo: no, tarih: (gun === isoGun(new Date()) ? new Date() : new Date(`${gun}T12:00:00`)).toISOString(), kanal, kategoriId, not, kararlar,
      takipTarihi: takip ? new Date(`${takip}T09:00:00`).toISOString() : undefined, yonlendirmeBirim: birim || undefined, randevuId: randevu?.id,
    }, {
      onSuccess: () => { toast('Görüşme notu kaydedildi'); onBitti(); },
      onError: (err) => setHata(hataMesaji(err)),
    });
  };

  return (
    <form className="gorusme-form" onSubmit={gonder} noValidate>
      {ogrenciler && !ogrenciNo && !randevu ? (
        <div className="alan">
          <label htmlFor="g-ogr">Öğrenci</label>
          <select id="g-ogr" className="secim" value={no} onChange={(e) => setNo(e.target.value)}>
            <option value="">Seç…</option>
            {ogrenciler.map((o) => <option key={o.no} value={o.no}>{o.ad} · {o.no}</option>)}
          </select>
        </div>
      ) : null}
      <div className="gorusme-form__satir">
        <div className="alan"><label htmlFor="g-gun">Tarih</label><input id="g-gun" type="date" className="girdi" value={gun} max={isoGun(new Date())} onChange={(e) => setGun(e.target.value)} /></div>
        <div className="alan">
          <label htmlFor="g-kanal">Kanal</label>
          <select id="g-kanal" className="secim" value={kanal} onChange={(e) => setKanal(e.target.value as GorusmeKanali)}>
            {(Object.keys(GORUSME_KANALLARI) as GorusmeKanali[]).map((k) => <option key={k} value={k}>{GORUSME_KANALLARI[k]}</option>)}
          </select>
        </div>
        <div className="alan">
          <label htmlFor="g-konu">Konu</label>
          <select id="g-konu" className="secim" value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
            {kategoriler.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}
          </select>
        </div>
      </div>
      <div className="alan">
        <label htmlFor="g-not">Görüşme notu</label>
        <textarea id="g-not" className="metin-alani metin-alani--kisa" maxLength={2000} value={not} onChange={(e) => setNot(e.target.value)}
          placeholder="Ne konuşuldu? Öğrencinin durumu, sorunu, sorduğu şey." aria-invalid={!!hata && not.trim().length < 5} />
      </div>
      <div className="alan">
        <label htmlFor="g-karar">Alınan karar ve yapılacaklar <span className="alan__ipucu">(isteğe bağlı)</span></label>
        <textarea id="g-karar" className="metin-alani metin-alani--kisa" maxLength={1000} value={kararlar} onChange={(e) => setKararlar(e.target.value)}
          placeholder="Örn. Ekle-bırak haftasında dilekçe verecek; bir ay sonra tekrar görüşülecek." />
      </div>
      <div className="gorusme-form__satir">
        <div className="alan">
          <label htmlFor="g-takip">Takip tarihi <span className="alan__ipucu">(isteğe bağlı)</span></label>
          <input id="g-takip" type="date" className="girdi" value={takip} min={isoGun(new Date())} onChange={(e) => setTakip(e.target.value)} />
          <span className="alan__ipucu">O gün iş kuyruğunda hatırlatılır.</span>
        </div>
        <div className="alan">
          <label htmlFor="g-birim">Yönlendirilen birim <span className="alan__ipucu">(isteğe bağlı)</span></label>
          <select id="g-birim" className="secim" value={birim} onChange={(e) => setBirim(e.target.value)}>
            <option value="">Yönlendirme yok</option>
            {birimler.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <span className="alan__ipucu">Sonucu gelene kadar takiplerde görünür.</span>
        </div>
      </div>
      {hata ? <p className="alan__hata" role="alert">{hata}</p> : null}
      <div className="gorusme-form__alt">
        <span className="soluk-metin"><Ikon ad="kilit" /> Not yalnızca sana görünür, öğrenciye gösterilmez.</span>
        <button className="btn btn--mavi" type="submit" disabled={ekle.isPending}><Ikon ad="tik" /> Kaydet</button>
      </div>
    </form>
  );
}

// Görüşme notu penceresi: açık değilken hiçbir şey çizmez; her açılışta form sıfırdan kurulur.
export function GorusmePenceresi({ acik, onKapat, ...p }: Omit<FormOzellik, 'onBitti'> & { acik: boolean; onKapat: () => void }) {
  const ad = p.randevu?.ogrenciAd ?? p.ogrenciler?.find((o) => o.no === p.ogrenciNo)?.ad;
  return (
    <Modal acik={acik} onKapat={onKapat} baslik={ad ? `Görüşme notu: ${ad}` : 'Görüşme notu'}>
      {acik ? <GorusmeFormu {...p} onBitti={onKapat} /> : null}
    </Modal>
  );
}

function YonlendirmeSonucu({ g }: { g: Gorusme }) {
  const guncelle = useGorusmeGuncelle();
  const toast = useToast();
  const [acik, setAcik] = useState(false);
  const [sonuc, setSonuc] = useState('');
  if (!acik) return <button type="button" className="btn btn--cizgi btn--sm" onClick={() => setAcik(true)}>Sonucu gir</button>;
  return (
    <form className="takip-sonuc" onSubmit={(e) => { e.preventDefault(); if (!sonuc.trim()) return; guncelle.mutate({ id: g.id, yonlendirmeSonuc: sonuc }, { onSuccess: () => toast('Yönlendirme sonuçlandı') }); }}>
      <label className="gizli-metin" htmlFor={`s-${g.id}`}>Yönlendirmenin sonucu</label>
      <input id={`s-${g.id}`} className="girdi" autoFocus value={sonuc} onChange={(e) => setSonuc(e.target.value)} placeholder="Örn. İki seansa katıldı, düzenli devam ediyor." />
      <button className="btn btn--mavi btn--sm" type="submit" disabled={guncelle.isPending || !sonuc.trim()}>Kaydet</button>
    </form>
  );
}

function TakipTamam({ g }: { g: Gorusme }) {
  const guncelle = useGorusmeGuncelle();
  const toast = useToast();
  return (
    <button type="button" className="btn btn--cizgi btn--sm" disabled={guncelle.isPending}
      onClick={() => guncelle.mutate({ id: g.id, takipTamam: true }, { onSuccess: () => toast('Takip tamamlandı') })}>
      <Ikon ad="tik" /> Tamamlandı
    </button>
  );
}

// Bir öğrencinin görüşme geçmişi (profil sekmesi).
export function GorusmeGecmisi({ liste, kategoriler }: { liste: Gorusme[]; kategoriler: Kategori[] }) {
  if (!liste.length) return <Bos ikon="mesaj" baslik="Henüz görüşme kaydı yok" metin="Öğrenciyle yaptığın her görüşmeyi buraya not et; danışman değişse de geçmiş kaybolmaz." />;
  return (
    <ol className="gorusme-gecmisi">
      {liste.map((g) => (
        <li key={g.id}>
          <div className="gorusme-gecmisi__bas">
            <b>{tarih(g.tarih)}</b>
            <Rozet ton="notr" duz>{GORUSME_KANALLARI[g.kanal]}</Rozet>
            <Rozet ton="bilgi" duz>{kategoriler.find((k) => k.id === g.kategoriId)?.ad ?? 'Genel'}</Rozet>
            {g.randevuId ? <span className="soluk-metin">randevudan</span> : null}
          </div>
          <p>{g.not}</p>
          {g.kararlar ? <p className="gorusme-gecmisi__karar"><span>Karar</span>{g.kararlar}</p> : null}
          <div className="gorusme-gecmisi__alt">
            {g.yonlendirme ? (
              <span className={`takip-etiket takip-etiket--${g.yonlendirme.durum}`}>
                <Ikon ad="yonlendir" /> {g.yonlendirme.birim}: {g.yonlendirme.durum === 'bekliyor' ? 'sonuç bekleniyor' : g.yonlendirme.sonuc}
              </span>
            ) : null}
            {g.yonlendirme?.durum === 'bekliyor' ? <YonlendirmeSonucu g={g} /> : null}
            {g.takipTarihi ? (
              <span className={`takip-etiket${g.takipTamam ? ' takip-etiket--sonuclandi' : ''}`}><Ikon ad="saat" /> Takip {tarih(g.takipTarihi)}{g.takipTamam ? ' · tamamlandı' : ''}</span>
            ) : null}
            {g.takipTarihi && !g.takipTamam ? <TakipTamam g={g} /> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

// İş kuyruğundaki takip kutusu: tarihi gelen takipler ve sonucu beklenen yönlendirmeler.
export function TakipKutusu({ gorusmeler }: { gorusmeler: Gorusme[] }) {
  const liste: Takip[] = acikTakipler(gorusmeler);
  return (
    <section className="kart yan-kutu" aria-labelledby="takip-baslik">
      <div className="yan-kutu__bas"><h2 id="takip-baslik"><Ikon ad="saat" /> Takip edilecekler</h2>{liste.length ? <Rozet ton={liste.some((t) => t.gecikti) ? 'tehlike' : 'uyari'}>{liste.length}</Rozet> : null}</div>
      {liste.length ? (
        <ul className="takip-liste">
          {liste.slice(0, 6).map((t) => (
            <li key={`${t.gorusme.id}-${t.tur}`} data-gecikti={t.gecikti || undefined}>
              <div>
                <Link to={`/ogrenci/${t.gorusme.ogrenciNo}/gorusmeler`}><b>{t.gorusme.ogrenciAd}</b></Link>
                <small>{t.tur === 'takip'
                  ? <>Takip {t.gecikti ? 'günü geçti' : 'günü'}: {tarih(t.tarih!)}{t.gorusme.kararlar ? ` · ${t.gorusme.kararlar}` : ''}</>
                  : <>{t.gorusme.yonlendirme!.birim} · {gorece(t.gorusme.tarih)} yönlendirildi, sonuç gelmedi</>}</small>
              </div>
              {t.tur === 'takip' ? <TakipTamam g={t.gorusme} /> : <Link className="btn btn--cizgi btn--sm" to={`/ogrenci/${t.gorusme.ogrenciNo}/gorusmeler`}>Sonuç</Link>}
            </li>
          ))}
        </ul>
      ) : <p className="soluk-metin yan-kutu__bos">Bekleyen takip yok.</p>}
    </section>
  );
}

// Danışmanın öğrenci hakkındaki kalıcı notu: görüşme kayıtlarından ayrı, tek ve her zaman
// düzenlenebilir bir not (öğrencinin durumu, hatırlanması gerekenler). Öğrenciye görünmez.
export function DanismanNotuKarti({ ogrenci }: { ogrenci: DanisanOgrenci }) {
  const kaydet = useDanismanNotu(ogrenci.no);
  const toast = useToast();
  const mevcut = ogrenci.danismanNotu;
  const [duzenle, setDuzenle] = useState(false);
  const [metin, setMetin] = useState(mevcut?.metin ?? '');
  const ac = () => { setMetin(mevcut?.metin ?? ''); setDuzenle(true); };
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    kaydet.mutate(metin, {
      onSuccess: (n) => { toast(n?.metin ? 'Not kaydedildi' : 'Not silindi'); setDuzenle(false); },
      onError: (err) => toast(hataMesaji(err), 'hata'),
    });
  };
  return (
    <section className="kart danisman-notu" aria-labelledby="dnot-baslik">
      <div className="danisman-notu__bas">
        <h3 id="dnot-baslik"><Ikon ad="dosya" /> Notlarım</h3>
        <span className="soluk-metin"><Ikon ad="kilit" /> Öğrenci görmez; danışman değişirse yeni danışmana geçer</span>
        {!duzenle && mevcut?.metin ? <button type="button" className="btn btn--cizgi btn--sm" onClick={ac}>Düzenle</button> : null}
      </div>
      {duzenle ? (
        <form onSubmit={gonder}>
          <label className="gizli-metin" htmlFor={`dnot-${ogrenci.no}`}>{ogrenci.ad} hakkında notun</label>
          <textarea id={`dnot-${ogrenci.no}`} className="metin-alani metin-alani--kisa" autoFocus maxLength={4000} value={metin} onChange={(e) => setMetin(e.target.value)}
            placeholder="Örn. Yarı zamanlı çalışıyor; sabah derslerine yetişemiyor. Burs başvurusunu hatırlat." />
          <div className="danisman-notu__alt">
            <span className="soluk-metin">{metin.length}/4000{mevcut && !metin.trim() ? ' · boş bırakırsan not silinir' : ''}</span>
            <button type="button" className="btn btn--cizgi btn--sm" onClick={() => setDuzenle(false)}>Vazgeç</button>
            <button type="submit" className="btn btn--mavi btn--sm" disabled={kaydet.isPending}>Kaydet</button>
          </div>
        </form>
      ) : mevcut?.metin ? (
        <>
          <p className="danisman-notu__metin">{mevcut.metin}</p>
          <small className="soluk-metin">{mevcut.yazan ? `${mevcut.yazan} · ` : ''}son güncelleme {gorece(mevcut.guncelleme)}</small>
        </>
      ) : (
        <button type="button" className="danisman-notu__bos" onClick={ac}><Ikon ad="arti" /> Bu öğrenci için not ekle</button>
      )}
      {mevcut?.oncekiler?.length ? (
        <div className="danisman-notu__oncekiler">
          <h4>Önceki danışmanların notları</h4>
          {mevcut.oncekiler.map((n, i) => (
            <blockquote key={i}>
              <p className="danisman-notu__metin">{n.metin}</p>
              <small className="soluk-metin">{n.yazan} · {gorece(n.guncelleme)}</small>
            </blockquote>
          ))}
        </div>
      ) : null}
    </section>
  );
}
