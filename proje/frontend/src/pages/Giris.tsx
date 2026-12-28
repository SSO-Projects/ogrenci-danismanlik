// Giriş ekranı. Gerçek sistemde tek yol üniversitenin TekSifre hesabıdır; kişinin öğrenci mi,
// danışman mı, yönetici mi olduğu sistemdeki kaydından anlaşılır. Giriş kabul edilmezse TekSifre
// buraya ?teksifre_hata=<kod> ile döner ve nedeni açıklanır. Demo'da hazır hesaplardan biri seçilir: öğrenci, danışman (yöneticinin kaydettiği aktif, danışmanlık
// yapan öğretim elemanları) ya da süper yönetici.

import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { KURUM, KVKK_URL } from '@/config';
import { basHarfler } from '@/core/metin';
import type { Rol } from '@/domain/tipler';
import { useGiris, useGirisAyarlari, useGirisSecenekleri } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { HataKutusu, Iskelet, NotKutusu } from '@/components/GeriBildirim';
import { useToast } from '@/components/Toast';
import { ErisilebilirlikMenusu, erisilebilirlikAc } from '@/components/Erisilebilirlik';

const HATALAR: Record<string, string> = {
  kayit_yok: 'TekSifre hesabın doğru, ama bu sistemde öğrenci ya da danışman kaydın bulunamadı. Bölümün henüz sisteme alınmamış olabilir. Bölüm sekreterliğine başvur.',
  gorev_yok: 'Kaydın var, ama şu an açık bir danışmanlık görevin yok. Danışmanlık yöneticisine başvur.',
  hesap_cakismasi: 'Kaydın başka bir TekSifre hesabına bağlı görünüyor. Danışmanlık yöneticisine başvur.',
  erisim_yok: 'Hesabının bu sisteme girme yetkisi yok.',
};

export default function Giris() {
  const [params] = useSearchParams();
  const konum = useLocation();
  const hataKodu = params.get('teksifre_hata');
  const ayarlar = useGirisAyarlari();
  const demo = !!ayarlar.data?.demo;
  // Girişten sonra istenen sayfaya dönülür (e-postadaki bağlantılar için).
  const donus = hataKodu || konum.pathname === '/giris-yapilamadi' ? '/' : konum.pathname + konum.search;
  const [rol, setRol] = useState<Rol>('ogrenci');
  const secenekler = useGirisSecenekleri(demo);
  const giris = useGiris();
  const toast = useToast();

  const gir = (kimlik: string) => giris.mutate({ rol, kimlik }, { onError: (e) => toast(hataMesaji(e), 'hata') });

  return (
    <div className="giris">
      <title>{`Giriş · ${KURUM.merkez}`}</title>
      <section className="giris__tanitim" aria-label={KURUM.merkez}>
        <img className="giris__logo" src="/logo/selcuk-logo-yatay.png" alt={KURUM.universite} width={205} height={64} />
        <div>
          <span className="giris__etiket">{KURUM.merkez}</span>
          <h1>Dilekçen, sorun ve randevun tek yerde.</h1>
          <ul className="giris__maddeler">
            <li><Ikon ad="dosya" /><span><b>Kâğıt dilekçe yok.</b> Formu doldur, belgeni yükle; onaylar sistemden verilsin.</span></li>
            <li><Ikon ad="saat" /><span><b>Nerede olduğunu gör.</b> Her işin "şu an ne oldu, senden ne bekleniyor" diye yazar.</span></li>
            <li><Ikon ad="mesaj" /><span><b>Danışmanına doğrudan ulaş.</b> Soru sor, ofis saatinden randevu al.</span></li>
          </ul>
        </div>
        <p className="giris__dipnot">{KURUM.universite} · {KURUM.adres}</p>
      </section>

      <section className="giris__kart" aria-labelledby="giris-baslik">
        <div className="giris__ust">
          <h2 id="giris-baslik">Giriş yap</h2>
          <button type="button" className="giris__erisim" onClick={erisilebilirlikAc}><Ikon ad="erisim" /> Erişilebilirlik</button>
        </div>
        <p className="soluk-metin">Üniversite hesabınla giriş yap. Öğrenci ya da danışman olduğun hesabından anlaşılır.</p>

        {hataKodu ? <NotKutusu tur="sari" ikon="uyari"><b>Giriş yapılamadı.</b> {HATALAR[hataKodu] ?? 'TekSifre girişi tamamlanamadı. Yeniden dene.'}</NotKutusu> : null}
        {ayarlar.error ? <HataKutusu hata={ayarlar.error} /> : null}

        {ayarlar.data?.sso ? (
          <a className="btn btn--mavi btn--blok giris__sso" href={`/api/auth/login?returnUrl=${encodeURIComponent(donus)}`}><Ikon ad="giris" /> TekSifre ile giriş yap</a>
        ) : (
          <button type="button" className="btn btn--mavi btn--blok giris__sso" disabled title="Demo sürümde TekSifre bağlı değil"><Ikon ad="giris" /> TekSifre ile giriş yap</button>
        )}
        {demo ? (
        <>
        <p className="giris__not"><Ikon ad="bilgi" /> Demo sürüm: aşağıdaki hazır hesaplardan biriyle gir.</p>

        <div className="giris__sekmeler" role="tablist" aria-label="Hesap türü">
          <button type="button" role="tab" aria-selected={rol === 'ogrenci'} onClick={() => setRol('ogrenci')}><Ikon ad="kep" /> Öğrenci</button>
          <button type="button" role="tab" aria-selected={rol === 'danisman'} onClick={() => setRol('danisman')}><Ikon ad="kisiler" /> Danışman</button>
          <button type="button" role="tab" aria-selected={rol === 'yonetici'} onClick={() => setRol('yonetici')}><Ikon ad="kalkan" /> Yönetici</button>
        </div>

        <div role="tabpanel" className="giris__hesaplar">
          {secenekler.error ? <HataKutusu hata={secenekler.error} />
            : !secenekler.data ? <Iskelet satir={4} />
            : rol === 'ogrenci'
              ? secenekler.data.ogrenciler.map((o, i) => (
                <button key={o.no} type="button" className="giris__hesap" disabled={giris.isPending} onClick={() => gir(o.no)}>
                  <span className="avatar avatar--sm" aria-hidden="true">{basHarfler(o.ad)}</span>
                  <span>
                    <b>{o.ad}{i === 0 ? <span className="giris__oneri">Örnek veriler bu hesapta</span> : null}</b>
                    <small>{o.no} · {o.bolum} · {o.sinif}. sınıf</small>
                  </span>
                  <Ikon ad="sag" />
                </button>
              ))
              : rol === 'danisman'
                ? secenekler.data.danismanlar.map((d) => (
                  <button key={d.id} type="button" className="giris__hesap" disabled={giris.isPending} onClick={() => gir(d.id)}>
                    <span className="avatar avatar--sm" aria-hidden="true">{basHarfler(d.ad)}</span>
                    <span><b>{d.ad}</b><small>{d.bolum} · {d.danisanSayisi} danışan{d.bolumBaskani ? ' · Bölüm başkanı' : ''}</small></span>
                    <Ikon ad="sag" />
                  </button>
                ))
                : secenekler.data.yoneticiler.map((y) => (
                  <button key={y.id} type="button" className="giris__hesap" disabled={giris.isPending} onClick={() => gir(y.id)}>
                    <span className="avatar avatar--sm" aria-hidden="true">{basHarfler(y.ad)}</span>
                    <span><b>{y.ad}</b><small>{y.gorev}</small></span>
                    <Ikon ad="sag" />
                  </button>
                ))}
        </div>
        </>
        ) : null}
        <p className="giris__kvkk">Kişisel verilerin danışmanlık hizmeti için işlenir: <a href={KVKK_URL} target="_blank" rel="noreferrer">KVKK aydınlatma metni</a>. Kimlik, GANO ve ders bilgileri yalnızca OBİS'ten okunur; burada değiştirilmez.</p>
      </section>
      <ErisilebilirlikMenusu tetikGizli />
    </div>
  );
}
