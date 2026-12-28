// Yönlendirme tablosu. Giriş yapılmadıysa her adres giriş ekranını gösterir; giriş yapan
// kullanıcı rolüne göre ayrı bir menü ve ayrı sayfalar görür (öğrenci ve danışman aynı
// adreste farklı ana sayfa). Sayfalar tembel (lazy) yüklenir.

import { lazy, Suspense, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Route, Routes, useParams } from 'react-router';
import { oturumHaric, useOturum } from '@/hooks/sorgular';
import { UygulamaKabugu } from '@/components/UygulamaKabugu';
import { HataKutusu, Iskelet } from '@/components/GeriBildirim';
import { TasarimSecici as Secici } from '@/components/TasarimSecici';
import { API } from '@/config';

const Giris = lazy(() => import('@/pages/Giris'));
// Öğrenci
const OgrenciPano = lazy(() => import('@/pages/OgrenciPano'));
const Islerim = lazy(() => import('@/pages/Islerim'));
const YeniIslem = lazy(() => import('@/pages/YeniIslem'));
const TalepDetay = lazy(() => import('@/pages/TalepDetay'));
const TalepOlustur = lazy(() => import('@/pages/TalepOlustur'));
const Basvuru = lazy(() => import('@/pages/Basvuru'));
const Randevu = lazy(() => import('@/pages/Randevu'));
const Profil = lazy(() => import('@/pages/Profil'));
const Bilgilerim = lazy(() => import('@/pages/Bilgilerim'));
// Danışman
const DanismanPano = lazy(() => import('@/pages/DanismanPano'));
const Ogrencilerim = lazy(() => import('@/pages/Ogrencilerim'));
const DanisanProfili = lazy(() => import('@/pages/Profil').then((m) => ({ default: m.DanisanProfili })));
const DanismanRandevular = lazy(() => import('@/pages/DanismanRandevular'));
const BasvuruArsivi = lazy(() => import('@/pages/BasvuruArsivi'));
const BolumOnaylari = lazy(() => import('@/pages/BolumOnaylari'));
const BolumOgrencileri = lazy(() => import('@/pages/BolumOgrencileri'));
// Süper yönetici
const YonetimPano = lazy(() => import('@/pages/yonetim/YonetimPano'));
const Hocalar = lazy(() => import('@/pages/yonetim/Hocalar'));
const DanismanAtama = lazy(() => import('@/pages/yonetim/DanismanAtama'));
const AkademikBirimler = lazy(() => import('@/pages/yonetim/AkademikBirimler'));
const DanismanDegisikligi = lazy(() => import('@/pages/yonetim/DanismanDegisikligi'));
const BursKriterleri = lazy(() => import('@/pages/yonetim/BursKriterleri'));
// Ortak
const Icerik = lazy(() => import('@/pages/yonetim/Icerik'));
const Esitleme = lazy(() => import('@/pages/yonetim/Esitleme'));
const ErisimKayitlari = lazy(() => import('@/pages/yonetim/ErisimKayitlari'));
const BasvuruDetay = lazy(() => import('@/pages/BasvuruDetay'));
const Rehber = lazy(() => import('@/pages/Rehber'));
const Bulunamadi = lazy(() => import('@/pages/Bulunamadi'));

// Tasarım karşılaştırması yalnızca demoda; gerçek sistemde tek tasarım var.
const TasarimSecici = () => (API.mod === 'mock' ? <Secici /> : null);
const Yukleniyor = () => <div className="kap sayfa-govde"><Iskelet satir={6} /></div>;
const S = ({ children }: { children: React.ReactNode }) => <Suspense fallback={<Yukleniyor />}>{children}</Suspense>;

// Eski adresler (e-posta bildirimlerindeki bağlantılar) yeni yerlerine
function EskiTalep() { const { id } = useParams(); return <Navigate replace to={id ? `/talepler/${id}` : '/islerim'} />; }
function EskiProfil() {
  const { sekme, id } = useParams();
  if (sekme === 'talepler') return <Navigate replace to={id ? `/talepler/${id}` : '/islerim'} />;
  if (sekme === 'basvurular' || sekme === 'randevular') return <Navigate replace to={sekme === 'randevular' ? '/randevu' : '/islerim'} />;
  return <Profil />;
}

export default function App() {
  const oturum = useOturum();
  const qc = useQueryClient();
  // Çıkıştan sonra (oturum açıkken kapandığında, giriş ekranı açılınca) önceki kullanıcının
  // verisini önbellekten sil. Giriş ekranının kendi sorgusuna dokunulmaz.
  const onceki = useRef(oturum.data);
  useEffect(() => {
    if (onceki.current && oturum.data === null) qc.removeQueries(oturumHaric);
    onceki.current = oturum.data;
  }, [oturum.data, qc]);
  if (oturum.isError) return <div className="kap sayfa-govde"><HataKutusu hata={oturum.error} /></div>;
  if (oturum.isPending) return <Yukleniyor />;
  if (!oturum.data) return <><S><Giris /></S><TasarimSecici /></>;

  const { rol } = oturum.data;
  if (rol === 'yonetici') {
    return (
      <>
      <Routes>
        <Route element={<UygulamaKabugu oturum={oturum.data} />}>
          <Route index element={<S><YonetimPano /></S>} />
          <Route path="hocalar" element={<S><Hocalar /></S>} />
          <Route path="danisman-atama" element={<S><DanismanAtama /></S>} />
          <Route path="birimler" element={<S><AkademikBirimler /></S>} />
          <Route path="danisman-degisikligi" element={<S><DanismanDegisikligi /></S>} />
          <Route path="burs-kriterleri" element={<S><BursKriterleri /></S>} />
          <Route path="icerik" element={<S><Icerik /></S>} />
          <Route path="esitleme" element={<S><Esitleme /></S>} />
          <Route path="erisim-kayitlari" element={<S><ErisimKayitlari /></S>} />
          <Route path="basvurular/:no" element={<S><BasvuruDetay /></S>} />
          <Route path="giris-yapilamadi" element={<Navigate replace to="/" />} />
          <Route path="*" element={<S><Bulunamadi /></S>} />
        </Route>
      </Routes>
      <TasarimSecici />
      </>
    );
  }
  const ogrenci = rol === 'ogrenci';
  return (
    <>
    <Routes>
      <Route element={<UygulamaKabugu oturum={oturum.data} />}>
        {ogrenci ? (
          <>
            <Route index element={<S><OgrenciPano /></S>} />
            <Route path="islerim" element={<S><Islerim /></S>} />
            <Route path="yeni" element={<S><YeniIslem /></S>} />
            <Route path="talepler/:id" element={<S><TalepDetay /></S>} />
            <Route path="talep" element={<S><TalepOlustur /></S>} />
            <Route path="basvuru/:formId?" element={<S><Basvuru /></S>} />
            <Route path="randevu" element={<S><Randevu /></S>} />
            <Route path="bilgilerim" element={<S><Bilgilerim /></S>} />
            <Route path="profil/:sekme?/:id?" element={<S><EskiProfil /></S>} />
            <Route path="taleplerim/:id?" element={<EskiTalep />} />
          </>
        ) : (
          <>
            <Route index element={<S><DanismanPano /></S>} />
            <Route path="ogrencilerim" element={<S><Ogrencilerim /></S>} />
            <Route path="ogrenci/:no/:sekme?" element={<S><DanisanProfili /></S>} />
            <Route path="randevularim" element={<S><DanismanRandevular /></S>} />
            <Route path="arsiv" element={<S><BasvuruArsivi /></S>} />
            <Route path="bolum-onaylari" element={<S><BolumOnaylari /></S>} />
            <Route path="bolum-ogrencileri" element={<S><BolumOgrencileri /></S>} />
            <Route path="danisman" element={<Navigate replace to="/" />} />
            <Route path="basvuru/:formId?" element={<S><Basvuru /></S>} />
          </>
        )}
        <Route path="basvurular/:no" element={<S><BasvuruDetay /></S>} />
        <Route path="giris-yapilamadi" element={<Navigate replace to="/" />} />
        <Route path="rehber" element={<S><Rehber /></S>} />
        <Route path="*" element={<S><Bulunamadi /></S>} />
      </Route>
    </Routes>
    <TasarimSecici />
    </>
  );
}
