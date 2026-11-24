// Kurumsal ayarlar ve veri kaynağı seçimi.
// Başka bir üniversiteye uyarlamak için kurum bilgisi ve bağlantılar yalnızca burada değişir;
// API modu ise ortam dosyalarından (.env.development / .env.api / .env.production) gelir.
// Bağlantılar selcuk.edu.tr'den alındı ve tek tek açılıp doğrulandı (25 Eylül 2026).

import type { Baglanti } from '@/domain/tipler';

const SU = 'https://selcuk.edu.tr';

export const KURUM = {
  universite: 'Selçuk Üniversitesi',
  merkez: 'Öğrenci Danışmanlık Merkezi',
  kisaAd: 'ÖDM',
  webSitesi: SU,
  eposta: 'selcukuniversitesi@hs01.kep.tr', // resmî KEP adresi
  telefon: '0 (332) 241 00 41',             // kampüs santrali
  rektorlukSantral: '0 (332) 223 80 00',
  adres: 'Alaeddin Keykubat Yerleşkesi, Akademi Mah. Yeni İstanbul Cad. No:369, 42130 Selçuklu / Konya',
  calismaSaatleri: 'Hafta içi 08:30 – 17:30',
} as const;

// Öğrencinin her gün kullandığı sistemler — üst bar, ana sayfa "Öğrenci Hizmetleri",
// Hızlı Menü ve footer buradan beslenir.
export interface KurumBaglantisi extends Baglanti {
  ikon: string;
  aciklama?: string;
}

export const OGRENCI_SISTEMLERI: KurumBaglantisi[] = [
  { ad: 'Öğrenci Bilgi Sistemi (OBİS)', url: 'https://obis.selcuk.edu.tr', ikon: 'ekran', aciklama: 'Ders kaydı, notlar, transkript' },
  { ad: 'Öğrenci E-posta', url: 'https://ogrposta.selcuk.edu.tr', ikon: 'eposta', aciklama: 'Kurumsal e-posta hesabın' },
  { ad: 'Uzaktan Eğitim Sistemi', url: 'https://uzaktanogrenme.selcuk.edu.tr/', ikon: 'video', aciklama: 'Çevrim içi dersler ve materyaller' },
  { ad: 'Uzaktan Sınav Sistemi', url: 'https://uzaktansinav.selcuk.edu.tr/', ikon: 'pano', aciklama: 'Çevrim içi sınavlar' },
  { ad: 'Akademik Takvim 2026–2027', url: `${SU}/uploads/Contents/kurumsal-iletisim/Dosyalar/49/2026_2027_Akademik_Takvim_29072026140930.pdf`, ikon: 'takvim', aciklama: 'Kayıt, sınav ve tatil tarihleri (PDF)' },
  { ad: 'Yemek Rezervasyon', url: 'https://yemek.selcuk.edu.tr/', ikon: 'yemek', aciklama: 'Yemekhane menüsü ve rezervasyon' },
  { ad: 'Kütüphane Katalog Tarama', url: 'https://kutuphaneotomasyon.selcuk.edu.tr/yordam/', ikon: 'kutuphane', aciklama: 'Kitap arama ve ödünç işlemleri' },
  { ad: 'Ödeme Sistemi', url: 'https://odeme.selcuk.edu.tr', ikon: 'cuzdan', aciklama: 'Harç ve katkı payı ödemeleri' },
];

// Danışmanlıkla ilgili resmî birimler
export const KURUM_BIRIMLERI: Baglanti[] = [
  { ad: 'Öğrenci İşleri Daire Başkanlığı', url: `${SU}/birim/ogrenci_isleri/5360` },
  { ad: 'Sağlık, Kültür ve Spor Daire Başkanlığı', url: `${SU}/birim/saglik_kultur/5355` },
  { ad: 'Psikolojik Danışmanlık ve Rehberlik Merkezi', url: `${SU}/birim/psikolojik_danismanlik_ve_rehberlik_uygulama_ve_arastirma_merkezi/5417` },
  { ad: 'Kariyer Planlama Merkezi', url: `${SU}/birim/kariyer_planlama_uyg_ve_ars_mrkz/5435` },
  { ad: 'Engelli Öğrenci Birimi', url: `${SU}/birim/engelli_ogrenci/5477` },
  { ad: 'Uluslararası İlişkiler Koordinatörlüğü', url: `${SU}/birim/uluslararasi_iliskiler_koordinatorlugu-koordinatorluk/5465` },
  { ad: 'Öğrenci Toplulukları Koordinatörlüğü', url: `${SU}/birim/ogrenci_topluluklari/5462` },
];

// Yardım ve başvuru kanalları
export const DESTEK_KANALLARI: Baglanti[] = [
  { ad: 'Selçuk Destek (Bilgi İşlem yardım masası)', url: 'https://destek.selcuk.edu.tr' },
  { ad: 'SİMER — İletişim Merkezi başvurusu', url: 'https://simer.selcuk.edu.tr' },
  { ad: 'Öğrenci Duyuruları', url: `${SU}/icerik/ogrenciduyurulari` },
  { ad: 'Mevzuat ve Yönetmelikler', url: `${SU}/birim/icerik/0/mevzuat-75136` },
  { ad: 'Telefon Rehberi', url: `${SU}/icerik/telefon-rehberi` },
];

export const SOSYAL_MEDYA: KurumBaglantisi[] = [
  { ad: 'Instagram', url: 'https://www.instagram.com/selcukuniresmi/', ikon: 'instagram' },
  { ad: 'X', url: 'https://x.com/selcukuniresmi', ikon: 'x' },
  { ad: 'YouTube', url: 'https://www.youtube.com/channel/UCVDVbJUoX7dxcCVjNR1N8Vw', ikon: 'youtube' },
  { ad: 'Facebook', url: 'https://www.facebook.com/selcukuniresmi', ikon: 'facebook' },
];

export const KVKK_URL = `${SU}/Anasayfa/Kvkk`;
export const OGRENCI_DUYURULARI_URL = `${SU}/icerik/ogrenciduyurulari`;
export const PDR_URL = `${SU}/birim/psikolojik_danismanlik_ve_rehberlik_uygulama_ve_arastirma_merkezi/5417`;

export const API = {
  mod: (import.meta.env.VITE_API_MODU === 'http' ? 'http' : 'mock') as 'http' | 'mock',
  tabanUrl: import.meta.env.VITE_API_TABAN ?? '/api/v1',
  mockGecikmeMs: import.meta.env.MODE === 'test' ? 0 : 150,
};

// Yalnızca doğrulanmış numaralar. Birimlerin doğrudan hattı bilinmediği için uydurulmaz;
// PDR için merkezin resmî sayfasına yönlendirilir (Anasayfa acil paneli).
export const ACIL_HATLAR = [
  { ad: 'Acil Çağrı', numara: '112' },
  { ad: 'Kampüs Santrali', numara: KURUM.telefon },
] as const;

export const telLink = (numara: string) => `tel:${numara.replace(/\D/g, '')}`;
