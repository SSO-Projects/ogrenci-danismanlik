// Giriş ekranı. Gerçek sistemde tek yol Selçuk Merkezi Giriş (SSO, e-Devlet dahil);
// öğrenci mi danışman mı olduğu SSO'dan gelen rolden anlaşılır. Demo'da SSO yerine
// hazır hesaplardan biri seçilir: öğrenci, danışman (yöneticinin kaydettiği aktif, danışmanlık
// yapan öğretim elemanları) ya da süper yönetici.

import { useState } from 'react';
import { KURUM } from '@/config';
import { basHarfler } from '@/core/metin';
import type { Rol } from '@/domain/tipler';
import { useGiris, useGirisSecenekleri } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { HataKutusu, Iskelet } from '@/components/GeriBildirim';
import { useToast } from '@/components/Toast';
import { ErisilebilirlikMenusu, erisilebilirlikAc } from '@/components/Erisilebilirlik';

export default function Giris() {
  const [rol, setRol] = useState<Rol>('ogrenci');
  const secenekler = useGirisSecenekleri();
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

        <button type="button" className="btn btn--mavi btn--blok giris__sso" disabled title="Demo sürümde SSO bağlı değil">
          <Ikon ad="giris" /> Selçuk Merkezi Giriş ile devam et
        </button>
        <p className="giris__not"><Ikon ad="bilgi" /> Demo sürüm: Merkezi Giriş bağlanana kadar aşağıdaki hazır hesaplardan biriyle gir.</p>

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
        <p className="giris__kvkk">Giriş yaparak kişisel verilerinin danışmanlık hizmeti için işlenmesine ilişkin aydınlatma metnini kabul edersin. Kimlik, GANO ve ders bilgileri yalnızca OBİS'ten okunur; burada değiştirilmez.</p>
      </section>
      <ErisilebilirlikMenusu tetikGizli />
    </div>
  );
}
