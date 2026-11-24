// Mock adaptörün ilk açılışta depoya yazdığı örnek veri. Tarihler "şimdi"ye
// göre üretilir; böylece demo ne zaman açılırsa açılsın güncel görünür.
// Tüm kişi adları kurgusaldır.

import { KATEGORILER } from './kategoriler.js';
import { slaBitisHesapla, talepNoUret } from '../domain/talep.js';
import { slotlariUret } from '../domain/randevu.js';

const saatOnce = (simdi, s) => new Date(simdi.getTime() - s * 3600e3).toISOString();
const gunSonra = (simdi, g) => new Date(simdi.getTime() + g * 86400e3).toISOString();

export const DANISMAN = {
  id: 'd1',
  ad: 'Dr. Öğr. Üyesi Murat Demir',
  bolum: 'Bilgisayar Mühendisliği',
  ofis: 'Mühendislik Fakültesi B Blok, Oda 214',
  eposta: 'murat.demir@universite.edu.tr',
  ofisSaatleri: [
    { gun: 1, bas: '10:00', bit: '12:00' },
    { gun: 3, bas: '14:00', bit: '16:20' },
    { gun: 4, bas: '09:20', bit: '11:20' },
  ],
};

const OGRENCILER = [
  { no: '2023010245', ad: 'Elif Kaya', sinif: 3, gano: 2.84, akts: 128, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 21 },
  { no: '2023010112', ad: 'Ahmet Yılmaz', sinif: 3, gano: 1.78, akts: 96, basarisizDers: 3, devamsizlikUyari: 2, sonGorusmeGun: 120 },
  { no: '2023010187', ad: 'Zeynep Arslan', sinif: 3, gano: 3.41, akts: 132, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 40 },
  { no: '2023010203', ad: 'Mehmet Öztürk', sinif: 3, gano: 2.21, akts: 110, basarisizDers: 2, devamsizlikUyari: 1, sonGorusmeGun: 65 },
  { no: '2023010221', ad: 'Ayşe Çelik', sinif: 3, gano: 2.95, akts: 126, basarisizDers: 0, devamsizlikUyari: 1, sonGorusmeGun: 15 },
  { no: '2023010256', ad: 'Burak Şahin', sinif: 3, gano: 1.95, akts: 102, basarisizDers: 1, devamsizlikUyari: 3, sonGorusmeGun: 95 },
  { no: '2023010270', ad: 'Selin Aydın', sinif: 3, gano: 3.12, akts: 130, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 200 },
  { no: '2023010284', ad: 'Emre Koç', sinif: 3, gano: 2.48, akts: 118, basarisizDers: 1, devamsizlikUyari: 0, sonGorusmeGun: 30 },
  { no: '2023010299', ad: 'Deniz Kurt', sinif: 3, gano: 2.05, akts: 108, basarisizDers: 2, devamsizlikUyari: 2, sonGorusmeGun: 50 },
  { no: '2023010305', ad: 'Canan Polat', sinif: 3, gano: 3.67, akts: 134, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 10 },
].map((o) => ({ ...o, bolum: 'Bilgisayar Mühendisliği', danismanId: 'd1', eposta: `${o.ad.toLocaleLowerCase('tr').replace(/\s/g, '.').replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]))}@ogr.universite.edu.tr` }));

function talep(simdi, sira, { ogr, kat, baslik, aciklama, saat, durum, oncelik = 'normal', mesajlar = [], gecmisEk = [] }) {
  const o = OGRENCILER.find((x) => x.no === ogr);
  const k = KATEGORILER.find((x) => x.id === kat);
  const olusturma = saatOnce(simdi, saat);
  return {
    id: talepNoUret(sira, simdi.getFullYear()),
    ogrenciNo: o.no, ogrenciAd: o.ad,
    kategoriId: k.id, baslik, aciklama, oncelik, durum,
    gizli: !!k.gizli, iletisim: 'sistem', ekler: [],
    atananBirim: k.birim,
    olusturma, guncelleme: mesajlar.at(-1)?.zaman ?? olusturma,
    slaBitis: slaBitisHesapla(olusturma, k.slaGun, oncelik).toISOString(),
    gecmis: [{ zaman: olusturma, tur: 'durum', durum: 'alindi', metin: 'Talep oluşturuldu ve otomatik olarak yönlendirildi.', yazar: 'Sistem' }, ...gecmisEk],
    mesajlar,
  };
}

export function ornekVeriUret(simdi = new Date()) {
  const talepler = [
    talep(simdi, 41, {
      ogr: '2023010245', kat: 'ders-kaydi', saat: 30, durum: 'yanit-bekleniyor',
      baslik: 'Veri Tabanı Sistemleri dersinin kontenjanı doldu',
      aciklama: 'BİL301 Veri Tabanı Sistemleri dersi zorunlu ama kontenjan dolduğu için seçemiyorum. Bu dönem almazsam staj takvimim kayıyor.',
      gecmisEk: [
        { zaman: saatOnce(simdi, 26), tur: 'durum', durum: 'inceleniyor', metin: 'Danışman talebi incelemeye aldı.', yazar: DANISMAN.ad },
        { zaman: saatOnce(simdi, 20), tur: 'durum', durum: 'yanit-bekleniyor', metin: 'Öğrenciden ek bilgi istendi.', yazar: DANISMAN.ad },
      ],
      mesajlar: [{ id: 'm1', zaman: saatOnce(simdi, 20), yazar: 'danisman', yazarAd: DANISMAN.ad, metin: 'Kontenjan artırımı için bölüm başkanlığına yazacağım. Staj takviminin bu dersle bağlantısını birkaç cümleyle açıklar mısın? Talebe eklerim.' }],
    }),
    talep(simdi, 38, {
      ogr: '2023010245', kat: 'staj', saat: 54, durum: 'yonlendirildi',
      baslik: 'Yaz stajı için SGK giriş işlemi',
      aciklama: 'Staj kabul yazımı aldım, 1 Temmuz\'da başlıyorum. SGK girişimin yapılması için başka ne yapmam gerekiyor?',
      gecmisEk: [{ zaman: saatOnce(simdi, 40), tur: 'yonlendirme', durum: 'yonlendirildi', metin: 'Bölüm Staj Komisyonu\'na yönlendirildi.', yazar: DANISMAN.ad }],
      mesajlar: [{ id: 'm2', zaman: saatOnce(simdi, 40), yazar: 'danisman', yazarAd: DANISMAN.ad, metin: 'Talebini staj komisyonuna ilettim, SGK girişini onlar yapacak.' }],
    }),
    talep(simdi, 22, {
      ogr: '2023010245', kat: 'belge', saat: 240, durum: 'cozuldu',
      baslik: 'İngilizce onaylı transkript',
      aciklama: 'Yaz okulu başvurusu için 2 adet İngilizce onaylı transkripte ihtiyacım var.',
      gecmisEk: [{ zaman: saatOnce(simdi, 200), tur: 'durum', durum: 'cozuldu', metin: 'Belgeler hazırlandı, Öğrenci İşleri bankosundan teslim alınabilir.', yazar: 'Öğrenci İşleri' }],
      mesajlar: [{ id: 'm3', zaman: saatOnce(simdi, 200), yazar: 'birim', yazarAd: 'Öğrenci İşleri', metin: 'İki adet onaylı transkriptin hazır. Kimliğinle bankodan teslim alabilirsin.' }],
    }),
    talep(simdi, 44, {
      ogr: '2023010112', kat: 'akademik', saat: 5, durum: 'alindi', oncelik: 'yuksek',
      baslik: 'Üç dersten kaldım, bu dönemi nasıl planlamalıyım?',
      aciklama: 'Geçen dönem üç dersten kaldım ve ortalamam 2\'nin altına düştü. Bu dönem hangi dersleri almam gerektiğini bilmiyorum.',
    }),
    talep(simdi, 36, {
      ogr: '2023010256', kat: 'devamsizlik', saat: 90, durum: 'inceleniyor',
      baslik: 'Rapor yükledim ama devamsızlıktan kaldım görünüyor',
      aciklama: 'Mart ayında 10 günlük raporum vardı, OBS\'de hâlâ devamsızlıktan kaldı yazıyor.',
      gecmisEk: [{ zaman: saatOnce(simdi, 70), tur: 'durum', durum: 'inceleniyor', metin: 'Danışman talebi incelemeye aldı.', yazar: DANISMAN.ad }],
    }),
    talep(simdi, 43, {
      ogr: '2023010299', kat: 'not-itiraz', saat: 20, durum: 'alindi',
      baslik: 'Fizik II final notuma itiraz',
      aciklama: 'FİZ102 finalinde 3. sorunun puanı toplama eklenmemiş gibi görünüyor.',
    }),
    talep(simdi, 45, {
      ogr: '2023010203', kat: 'ders-kaydi', saat: 2, durum: 'alindi',
      baslik: 'Üst sınıftan ders alabilir miyim?',
      aciklama: 'Bu dönem ders yüküm az, 4. sınıftan bir seçmeli almak istiyorum.',
    }),
    talep(simdi, 30, {
      ogr: '2023010270', kat: 'degisim', saat: 150, durum: 'cozuldu',
      baslik: 'Erasmus öğrenim anlaşması imzası',
      aciklama: 'Öğrenim anlaşmamın bölüm koordinatörü tarafından imzalanması gerekiyor.',
      gecmisEk: [{ zaman: saatOnce(simdi, 120), tur: 'durum', durum: 'cozuldu', metin: 'Anlaşma imzalandı.', yazar: DANISMAN.ad }],
      mesajlar: [{ id: 'm4', zaman: saatOnce(simdi, 120), yazar: 'danisman', yazarAd: DANISMAN.ad, metin: 'Anlaşman imzalandı, Dış İlişkiler Ofisi\'ne iletildi.' }],
    }),
  ];

  const gunler = slotlariUret({ ofisSaatleri: DANISMAN.ofisSaatleri, baslangic: simdi, gunSayisi: 10 });
  const tumSlotlar = gunler.flatMap((g) => g.slotlar);
  const randevular = [
    { idx: 1, ogr: '2023010112', konu: 'akademik', not: 'Ders planlaması' },
    { idx: 3, ogr: '2023010245', konu: 'ders-kaydi', not: 'Kontenjan sorunu hakkında görüşme' },
    { idx: 4, ogr: '2023010256', konu: 'devamsizlik', not: '' },
    { idx: 8, ogr: '2023010299', konu: 'not-itiraz', not: '' },
  ].filter((r) => tumSlotlar[r.idx]).map((r, i) => {
    const o = OGRENCILER.find((x) => x.no === r.ogr);
    return {
      id: `R${100 + i}`, danismanId: 'd1', ogrenciNo: o.no, ogrenciAd: o.ad,
      bas: tumSlotlar[r.idx].bas, sureDk: 20, kategoriId: r.konu, not: r.not,
      tur: i % 2 ? 'cevrimici' : 'yuzyuze', durum: 'onaylandi', olusturma: saatOnce(simdi, 12),
    };
  });

  const duyurular = [
    { id: 'n1', tur: 'takvim', tarih: gunSonra(simdi, 3), baslik: 'Ekle-bırak haftası başlıyor', ozet: 'Ders ekleme ve bırakma işlemleri danışman onayıyla yapılabilir.' },
    { id: 'n2', tur: 'takvim', tarih: gunSonra(simdi, 12), baslik: 'Muafiyet başvurularının son günü', ozet: 'Yeni kayıtlı ve yatay geçişle gelen öğrenciler için.' },
    { id: 'n3', tur: 'takvim', tarih: gunSonra(simdi, 26), baslik: 'Ara sınav haftası', ozet: 'Sınav programı bölüm sayfalarında ilan edilecek.' },
    { id: 'n4', tur: 'duyuru', tarih: saatOnce(simdi, 30), baslik: 'Danışman ofis saatleri güncellendi', ozet: 'Randevu sayfasından yeni saatleri görebilirsin.' },
    { id: 'n5', tur: 'duyuru', tarih: saatOnce(simdi, 72), baslik: 'Sınav kaygısı atölyesi — PDR Merkezi', ozet: 'Ücretsiz, ön kayıtlı, 20 kişilik gruplarla.' },
    { id: 'n6', tur: 'duyuru', tarih: saatOnce(simdi, 120), baslik: 'Kısmi zamanlı çalışma başvuruları açıldı', ozet: 'Başvurular SKS üzerinden dönem sonuna kadar.' },
  ];

  return { surum: 1, sonTalepSira: 45, talepler, randevular, duyurular, ogrenciler: OGRENCILER, danisman: DANISMAN, rol: 'ogrenci', aktifOgrenciNo: '2023010245' };
}
