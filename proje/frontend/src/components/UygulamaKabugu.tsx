// Giriş yapan kullanıcının uygulama kabuğu. Seçili tasarıma göre beş yerleşimden birini
// kurar (core/tasarim.ts): klasik üst menü, sol menü, OBİS sekmeleri, simge şeridi, hap menü.
// Menü öğeleri, kullanıcı kutusu ve çıkış her yerleşimde aynı parçalardan gelir.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { API, KURUM, KVKK_URL } from '@/config';
import { basHarfler } from '@/core/metin';
import { useTasarim } from '@/core/tasarim';
import { acikBasvuruMu, siradaBendeMi } from '@/domain/form';
import { acikMi } from '@/domain/talep';
import { basvuruOzeti, talepOzeti } from '@/domain/durum';
import type { Oturum, Rol } from '@/domain/tipler';
import { useBasvurular, useCikis, useDemoSifirla, useGorevDegistir, useTalepler } from '@/hooks/sorgular';
import { Ikon } from './Ikon';
import { useToast } from './Toast';
import { hataMesaji } from '@/services/hata';
import { DisBaglanti } from './Baglantilar';
import { DesenSeridi } from './DesenSeridi';
import { ErisilebilirlikMenusu, erisilebilirlikAc } from './Erisilebilirlik';
import { BildirimZili } from './Bildirimler';

interface MenuOgesi { yol: string; ad: string; ikon: string; sayi?: number; vurgu?: boolean }

function useMenu(oturum: Oturum): MenuOgesi[] {
  const ogrenci = oturum.rol === 'ogrenci';
  const yonetici = oturum.rol === 'yonetici';
  // Yönetici öğrenci taleplerini görmez; başvurulardan yalnızca danışman değişikliği talepleri gelir.
  const basvurular = useBasvurular();
  const talepler = useTalepler({ kapsam: ogrenci ? 'benim' : 'danisman' }, !yonetici);
  const b = basvurular.data ?? [];
  const t = talepler.data ?? [];

  if (yonetici) {
    const bekleyen = b.filter((x) => x.durum === 'onayda').length;
    return [
      { yol: '/', ad: 'Genel bakış', ikon: 'pano' },
      { yol: '/hocalar', ad: 'Öğretim elemanları', ikon: 'kisiler' },
      { yol: '/danisman-atama', ad: 'Danışman ataması', ikon: 'yonlendir' },
      { yol: '/danisman-degisikligi', ad: 'Değişiklik talepleri', ikon: 'donus', sayi: bekleyen, vurgu: bekleyen > 0 },
      { yol: '/birimler', ad: 'Akademik birimler', ikon: 'katman' },
      { yol: '/burs-kriterleri', ad: 'Burs kriterleri', ikon: 'cuzdan' },
      { yol: '/icerik', ad: 'İçerik', ikon: 'dosya' },
      { yol: '/esitleme', ad: 'OBİS eşitleme', ikon: 'yenile' },
      { yol: '/erisim-kayitlari', ad: 'Erişim kayıtları', ikon: 'kalkan' },
    ];
  }
  if (ogrenci) {
    const sende = b.filter((x) => basvuruOzeti(x).bekleyenSensin).length + t.filter((x) => talepOzeti(x).bekleyenSensin).length;
    const surecte = b.filter(acikBasvuruMu).length + t.filter(acikMi).length;
    return [
      { yol: '/', ad: 'Ana sayfa', ikon: 'ev' },
      { yol: '/islerim', ad: 'İşlerim', ikon: 'gelen', sayi: sende || surecte, vurgu: sende > 0 },
      { yol: '/yeni', ad: 'Yeni işlem', ikon: 'arti' },
      { yol: '/randevu', ad: 'Randevular', ikon: 'takvim' },
      { yol: '/profil', ad: 'Profilim', ikon: 'kisi' },
      { yol: '/bilgilerim', ad: 'Bilgilerim ve burslarım', ikon: 'cuzdan' },
      { yol: '/rehber', ad: 'Rehber ve SSS', ikon: 'kitap' },
    ];
  }
  const onay = b.filter(siradaBendeMi).length;
  const yanit = t.filter((x) => x.durum === 'alindi' || x.durum === 'inceleniyor').length;
  const bolumde = b.filter((x) => x.kararSifati === 'bolum-baskani').length;
  return [
    { yol: '/', ad: 'İş kuyruğu', ikon: 'gelen', sayi: onay + yanit, vurgu: onay + yanit > 0 },
    { yol: '/ogrencilerim', ad: 'Öğrencilerim', ikon: 'kisiler' },
    ...(oturum.gorevler?.bolumBaskani ? [
      { yol: '/bolum-onaylari', ad: 'Bölüm onayları', ikon: 'onay', sayi: bolumde, vurgu: bolumde > 0 },
      { yol: '/bolum-ogrencileri', ad: 'Bölüm öğrencileri', ikon: 'kisiler' },
    ] : []),
    { yol: '/randevularim', ad: 'Randevular', ikon: 'takvim' },
    { yol: '/arsiv', ad: 'Başvuru arşivi', ikon: 'katman' },
    { yol: '/rehber', ad: 'Rehber ve SSS', ikon: 'kitap' },
  ];
}

function kullanici(oturum: Oturum) {
  if (oturum.rol === 'yonetici') return { ad: oturum.yonetici?.ad ?? '', alt: 'Süper yönetici' };
  if (oturum.rol === 'ogrenci') return { ad: oturum.ogrenci?.ad ?? '', alt: `${oturum.ogrenci?.no} · Öğrenci` };
  return { ad: oturum.danisman?.ad ?? '', alt: 'Akademik Danışman' };
}

// Menü bağlantıları: her yerleşim kendi sınıf önekini verir (ör. "sekme-menu" → .sekme-menu__link).
function MenuLinkleri({ menu, onek }: { menu: MenuOgesi[]; onek: string }) {
  // Dar ekranda menü yana kayar: açık sayfanın sekmesi görünür alana getirilir.
  const liste = useRef<HTMLUListElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const l = liste.current, a = l?.querySelector<HTMLElement>('[aria-current="page"]');
    if (l && a) l.scrollLeft = a.offsetLeft - l.offsetLeft - (l.clientWidth - a.offsetWidth) / 2;
  }, [pathname]);
  return (
    <ul className={`${onek}__liste`} ref={liste}>
      {menu.map((m) => (
        <li key={m.yol}>
          <NavLink to={m.yol} end={m.yol === '/'} className={`${onek}__link`}>
            <span className={`${onek}__ikon`}>
              <Ikon ad={m.ikon} />
              {m.sayi ? <span className={`menu-sayi${m.vurgu ? ' menu-sayi--vurgu' : ''}`}>{m.sayi}</span> : null}
            </span>
            <span className={`${onek}__ad`}>{m.ad}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

// Hem öğretim elemanı hem yönetici olan kişi görevleri arasında geçer.
const GOREV_ADI: Record<Rol, string> = { ogrenci: 'Öğrenci', danisman: 'Danışman', yonetici: 'Yönetici' };
function GorevDegistir({ oturum }: { oturum: Oturum }) {
  const degistir = useGorevDegistir();
  const navigate = useNavigate();
  const toast = useToast();
  return (oturum.roller ?? []).filter((r) => r !== oturum.rol).map((r) => (
    <button key={r} type="button" className="arac" disabled={degistir.isPending}
      onClick={() => degistir.mutate(r, { onSuccess: () => navigate('/', { replace: true }), onError: (e) => toast(hataMesaji(e), 'hata') })}>
      <Ikon ad="donus" /><span>{GOREV_ADI[r]} görevine geç</span>
    </button>
  ));
}

function CikisDugmesi({ className, adres }: { className: string; adres?: string }) {
  const cikis = useCikis();
  const navigate = useNavigate();
  // TekSifre çıkışı form POST'uyla: tarayıcı üniversitenin çıkış sayfasına gider, oradaki oturum da kapanır.
  if (adres) return (
    <form method="post" action={adres} className="cikis-formu">
      <button type="submit" className={className} aria-label="Çıkış yap" title="Çıkış yap"><Ikon ad="cikis" /></button>
    </form>
  );
  return (
    <button type="button" className={className} disabled={cikis.isPending} aria-label="Çıkış yap" title="Çıkış yap"
      onClick={() => cikis.mutate(undefined, { onSuccess: () => navigate('/', { replace: true }) })}>
      <Ikon ad="cikis" />
    </button>
  );
}

function KullaniciKutusu({ oturum, className = 'kisi-kutu' }: { oturum: Oturum; className?: string }) {
  const { ad, alt } = kullanici(oturum);
  return (
    <div className={className}>
      <span className="kisi-kutu__avatar" aria-hidden="true">{basHarfler(ad)}</span>
      <span className="kisi-kutu__ad"><b>{ad}</b><small>{alt}</small></span>
      <CikisDugmesi className="kisi-kutu__cikis" adres={oturum.cikisAdresi} />
    </div>
  );
}

function Araclar({ oturum }: { oturum: Oturum }) {
  return (
    <>
      <GorevDegistir oturum={oturum} />
      <BildirimZili />
      <DisBaglanti url="https://obis.selcuk.edu.tr" className="arac"><Ikon ad="ekran" /><span>OBİS</span></DisBaglanti>
      <button type="button" className="arac" onClick={erisilebilirlikAc} aria-label="Erişilebilirlik"><Ikon ad="erisim" /><span>Erişilebilirlik</span></button>
    </>
  );
}

function Amblem({ logo = 'amblem' }: { logo?: 'amblem' | 'yatay' }) {
  return (
    <Link className={`marka-k marka-k--${logo}`} to="/" aria-label={`${KURUM.universite} ${KURUM.merkez}: ana sayfa`}>
      {logo === 'yatay'
        ? <img className="marka-k__yatay" src="/logo/selcuk-logo-yatay.png" alt="" width={154} height={48} />
        : <img className="marka-k__amblem" src="/logo/selcuk-amblem.png" alt="" width={40} height={40} />}
      <span className="marka-k__yazi"><small>{logo === 'yatay' ? KURUM.kisaAd : KURUM.universite}</small><b>{KURUM.merkez}</b></span>
    </Link>
  );
}

export function UygulamaKabugu({ oturum }: { oturum: Oturum }) {
  const { yerlesim } = useTasarim();
  const menu = useMenu(oturum);
  const { pathname } = useLocation();
  const [cekmece, setCekmece] = useState(false);
  useEffect(() => { setCekmece(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!cekmece) return;
    const tus = (e: KeyboardEvent) => e.key === 'Escape' && setCekmece(false);
    document.addEventListener('keydown', tus);
    return () => document.removeEventListener('keydown', tus);
  }, [cekmece]);
  const menuAc = <button type="button" className="menu-ac" onClick={() => setCekmece(true)} aria-label="Menüyü aç" aria-expanded={cekmece}><Ikon ad="menu" /></button>;
  const perde = cekmece ? <div className="kenar-perde" onClick={() => setCekmece(false)} aria-hidden="true" /> : null;

  return (
    <div className={`uygulama uygulama--${yerlesim}`}>
      <a className="atla" href="#icerik">İçeriğe atla</a>

      {yerlesim === 'klasik' ? (
        <header className="klasik-ust">
          <div className="klasik-ust__bar">
            <div className="klasik-ust__ic">
              <DisBaglanti url={KURUM.webSitesi} className="klasik-ust__kurum">{KURUM.universite}</DisBaglanti>
              <span className="klasik-ust__araclar"><Araclar oturum={oturum} /><KullaniciKutusu oturum={oturum} className="kisi-kutu kisi-kutu--duz" /></span>
            </div>
          </div>
          <nav className="klasik-nav" aria-label="Ana menü">
            <div className="klasik-ust__ic">
              <Amblem logo="yatay" />
              <MenuLinkleri menu={menu} onek="klasik-nav" />
            </div>
          </nav>
        </header>
      ) : null}

      {yerlesim === 'sekme' ? (
        <>
          <header className="ust">
            <div className="ust__ic">
              <Amblem />
              <div className="ust__sag"><Araclar oturum={oturum} /><KullaniciKutusu oturum={oturum} /></div>
            </div>
          </header>
          <nav className="sekme-menu" aria-label="Ana menü"><MenuLinkleri menu={menu} onek="sekme-menu" /></nav>
        </>
      ) : null}

      {yerlesim === 'hap' ? (
        <header className="hap-ust">
          <div className="hap-ust__ic">
            <Amblem />
            <nav className="hap-menu" aria-label="Ana menü"><MenuLinkleri menu={menu} onek="hap-menu" /></nav>
            <div className="hap-ust__sag"><Araclar oturum={oturum} /><KullaniciKutusu oturum={oturum} /></div>
          </div>
        </header>
      ) : null}

      {yerlesim === 'kenar' ? (
        <>
          <header className="mobil-ust"><Amblem />{menuAc}</header>
          {perde}
          <nav className={`kenar${cekmece ? ' kenar--acik' : ''}`} aria-label="Ana menü">
            <div className="kenar__bas">
              <Amblem />
              <button type="button" className="kenar__kapat" onClick={() => setCekmece(false)} aria-label="Menüyü kapat"><Ikon ad="kapat" /></button>
            </div>
            <MenuLinkleri menu={menu} onek="kenar" />
            <div className="kenar__alt">
              <Araclar oturum={oturum} />
              <KullaniciKutusu oturum={oturum} />
            </div>
          </nav>
        </>
      ) : null}

      {yerlesim === 'ray' ? (
        <nav className="ray" aria-label="Ana menü">
          <Link className="ray__amblem" to="/" aria-label={`${KURUM.merkez}: ana sayfa`}><img src="/logo/selcuk-amblem.png" alt="" width={40} height={40} /></Link>
          <MenuLinkleri menu={menu} onek="ray" />
        </nav>
      ) : null}

      <div className="uygulama__govde">
        {yerlesim === 'ray' ? (
          <header className="ray-ust">
            <div className="ray-ust__yazi"><small>{KURUM.universite}</small><b>{KURUM.merkez}</b></div>
            <div className="ray-ust__sag"><Araclar oturum={oturum} /><KullaniciKutusu oturum={oturum} /></div>
          </header>
        ) : null}
        <main id="icerik" className="uygulama__icerik"><Outlet /></main>
        {yerlesim === 'klasik' ? <DesenSeridi /> : null}
        <AltBilgi />
      </div>
      <ErisilebilirlikMenusu tetikGizli />
    </div>
  );
}

function AltBilgi() {
  const sifirla = useDemoSifirla();
  const toast = useToast();
  return (
    <footer className="alt-bilgi">
      <span>© {new Date().getFullYear()} {KURUM.universite} · {KURUM.merkez}</span>
      <span className="alt-bilgi__linkler">
        <DisBaglanti url={KVKK_URL}>KVKK</DisBaglanti>
        <DisBaglanti url={KURUM.webSitesi}>selcuk.edu.tr</DisBaglanti>
        {API.mod === 'mock' ? <button type="button" onClick={() => sifirla.mutate(undefined, { onSuccess: () => toast('Demo verisi yeniden oluşturuldu') })}>Demo verisini sıfırla</button> : null}
      </span>
    </footer>
  );
}

// Sayfa başlık şeridi; görünümü tasarıma göre CSS'te değişir.
export function SayfaUst({ baslik, aciklama, geri, aksiyon }: { baslik: string; aciklama?: string; geri?: { yol: string; ad: string }; aksiyon?: ReactNode }) {
  return (
    <header className="sayfa-ust">
      <title>{`${baslik} · ${KURUM.merkez}`}</title>
      {geri ? <Link className="geri-baglanti" to={geri.yol}><Ikon ad="sol" /> {geri.ad}</Link> : null}
      <div className="sayfa-ust__satir">
        <div>
          <h1>{baslik}</h1>
          {aciklama ? <p>{aciklama}</p> : null}
        </div>
        {aksiyon ? <div className="sayfa-ust__aksiyon">{aksiyon}</div> : null}
      </div>
    </header>
  );
}
