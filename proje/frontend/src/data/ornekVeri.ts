// Mock adaptörün ilk açılışta depoya yazdığı örnek veri. Tarihler "şimdi"ye
// göre üretilir; böylece demo ne zaman açılırsa açılsın güncel görünür.
// Tüm kişi adları kurgusaldır. .NET tarafında aynı veri geliştirme ortamı
// tohum verisi (seed) olarak kullanılabilir.

import { KATEGORILER } from './kategoriler';
import { FORMLAR } from './formlar';
import { slaBitisHesapla, talepNoUret } from '@/domain/talep';
import { slotlariUret } from '@/domain/randevu';
import { isoGun } from '@/core/format';
import { adimlariKur, basvuruNoUret, kararUygula, sonTarihHesapla } from '@/domain/form';
import { PILOT_BIRIM_ID } from './akademikBirimler';
import type {
  Basvuru, BasvuruEki, Danisman, Dosya, Duyuru, FormDegerleri, GecmisKaydi, Mesaj, Ogrenci, Oncelik, Randevu, Rol, Talep, TalepDurumu,
  Gorusme, DersKaydiDurumu, DanismanNotu, Hoca, Yonetici, AtamaKaydi, Bildirim, BursKaydi, BursKriterleri, OgrenciProfili, ErisimKaydi, KategoriGirdisi, Sss,
} from '@/domain/tipler';
import { STANDART_BURSLAR, VARSAYILAN_BURS_KRITERLERI } from './burs';

// Yükleyen: öğrenci no ya da danışman kimliği. Dosyayı yalnızca yükleyen başvuruya ekleyebilir.
export type MockDosya = Dosya & { yukleyen: string };
// Depoda danışan sayısı tutulmaz; her listelemede öğrencilerden hesaplanır.
export type MockHoca = Omit<Hoca, 'danisanSayisi'>;
// alici: 'ogrenci:<no>' | 'danisman:<hocaId>' | 'yonetici:<id>' | 'yonetici:*' (bütün yöneticiler)
export type MockBildirim = Bildirim & { alici: string };

export interface MockDurum {
  surum: 3;
  sonTalepSira: number;
  sonBasvuruSira: number;
  talepler: Talep[];
  basvurular: Basvuru[];
  dosyalar: MockDosya[];
  randevular: Randevu[];
  duyurular: Duyuru[];
  ogrenciler: Ogrenci[];
  danisman: Danisman; // giriş yapmış danışmanın (hocanın) görünümü; girişte hocalar listesinden kurulur
  rol: Rol;
  aktifOgrenciNo: string;
  girisYapti?: boolean;
  gorusmeler?: Gorusme[]; // sonradan eklendi; eski demo verisinde yoksa tohumdan doldurulur
  danismanNotlari?: Record<string, DanismanNotu>; // öğrenci no → danışmanın kalıcı notu
  hocalar?: MockHoca[];   // yönetim paneli (sonradan eklendi; eskide yoksa tohumdan)
  yoneticiler?: Yonetici[];
  aktifYoneticiId?: string;
  atamalar?: AtamaKaydi[];       // danışman atama geçmişi (denetim kaydı)
  bildirimler?: MockBildirim[];
  // Öğrencinin beyan bilgileri ve bursları (öğrenci kaydından ayrı tutulur: oturum ve yönetim uçlarına sızmaz)
  profiller?: Record<string, OgrenciProfili>;
  burslar?: Record<string, BursKaydi[]>;
  bursKriterleri?: BursKriterleri;
  // Yöneticinin değiştirdiği içerik; yoksa kodla gelen katalog geçerlidir.
  sss?: Sss[];
  kategoriAyarlari?: Record<string, KategoriGirdisi>;
  birimEpostalari?: Record<string, string>;
  erisimKayitlari?: ErisimKaydi[];
}

const saatOnce = (simdi: Date, s: number) => new Date(simdi.getTime() - s * 3600e3).toISOString();
const gunSonra = (simdi: Date, g: number) => new Date(simdi.getTime() + g * 86400e3).toISOString();

const ASCII: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
const eposta = (ad: string) => `${ad.toLocaleLowerCase('tr').replace(/\s/g, '.').replace(/[çğıöşü]/g, (c) => ASCII[c] ?? c)}@ogr.universite.edu.tr`;

export const DANISMAN: Danisman = {
  id: 'd1',
  ad: 'Dr. Öğr. Üyesi Murat Demir',
  bolum: 'Bilgisayar Mühendisliği',
  ofis: 'Teknoloji Fakültesi B Blok, Oda 214',
  eposta: 'murat.demir@universite.edu.tr',
  ofisSaatleri: [
    { gun: 1, bas: '10:00', bit: '12:00' },
    { gun: 3, bas: '14:00', bit: '16:20' },
    { gun: 4, bas: '09:20', bit: '11:20' },
  ],
};

// Teknoloji Fakültesi (pilot) öğretim elemanları. Kurgusal kişiler; bölümler gerçek.
// d1 yukarıdaki demo danışmanıdır; diğerlerini süper yönetici panelden düzenleyebilir.
const kayit = '2026-09-01T09:00:00+03:00';
// d3: Makine bölüm başkanı. d4: doğum izninde, vekili d3 (bugünden 3 gün önce başladı, 30 gün sonra biter).
export const ornekHocalar = (simdi = new Date()): MockHoca[] => [
  { id: 'd1', unvan: 'Dr. Öğr. Üyesi', ad: 'Murat', soyad: 'Demir', eposta: DANISMAN.eposta, birimId: PILOT_BIRIM_ID, bolumId: 'bilgisayar', ofis: DANISMAN.ofis, ofisSaatleri: DANISMAN.ofisSaatleri, danismanlik: true, bolumBaskani: false, aktif: true, olusturma: kayit },
  { id: 'd2', unvan: 'Doç. Dr.', ad: 'Ayşe', soyad: 'Yıldız', eposta: 'ayse.yildiz@universite.edu.tr', birimId: PILOT_BIRIM_ID, bolumId: 'elektrik-elektronik', ofis: 'Teknoloji Fakültesi A Blok, Oda 108', ofisSaatleri: [{ gun: 2, bas: '10:00', bit: '12:00' }, { gun: 4, bas: '13:30', bit: '15:30' }], danismanlik: true, bolumBaskani: false, aktif: true, olusturma: kayit },
  { id: 'd3', unvan: 'Prof. Dr.', ad: 'Hasan', soyad: 'Tekin', eposta: 'hasan.tekin@universite.edu.tr', birimId: PILOT_BIRIM_ID, bolumId: 'makine', ofis: 'Teknoloji Fakültesi C Blok, Oda 301', ofisSaatleri: [{ gun: 1, bas: '14:00', bit: '16:00' }], danismanlik: true, bolumBaskani: true, aktif: true, olusturma: kayit },
  { id: 'd4', unvan: 'Dr. Öğr. Üyesi', ad: 'Fatma', soyad: 'Ergün', eposta: 'fatma.ergun@universite.edu.tr', birimId: PILOT_BIRIM_ID, bolumId: 'mekatronik', ofis: 'Teknoloji Fakültesi B Blok, Oda 122', ofisSaatleri: [{ gun: 3, bas: '09:30', bit: '11:30' }, { gun: 5, bas: '10:00', bit: '11:00' }], danismanlik: true, bolumBaskani: false, aktif: true, olusturma: kayit,
    vekalet: { vekilId: 'd3', bas: isoGun(new Date(simdi.getTime() - 3 * 86400e3)), bit: isoGun(new Date(simdi.getTime() + 30 * 86400e3)), neden: 'Doğum izni' } },
  { id: 'd5', unvan: 'Doç. Dr.', ad: 'Kemal', soyad: 'Aksoy', eposta: 'kemal.aksoy@universite.edu.tr', birimId: PILOT_BIRIM_ID, bolumId: 'metalurji-malzeme', ofis: 'Teknoloji Fakültesi D Blok, Oda 015', ofisSaatleri: [{ gun: 2, bas: '14:00', bit: '16:00' }], danismanlik: true, bolumBaskani: false, aktif: true, olusturma: kayit },
  { id: 'd6', unvan: 'Öğr. Gör.', ad: 'Serkan', soyad: 'Uçar', eposta: 'serkan.ucar@universite.edu.tr', birimId: PILOT_BIRIM_ID, bolumId: 'bilgisayar', ofis: 'Teknoloji Fakültesi Laboratuvar Binası, Oda 4', ofisSaatleri: [], danismanlik: false, bolumBaskani: false, aktif: true, olusturma: kayit },
];

export const ornekYoneticiler = (): Yonetici[] => [
  { id: 'y1', ad: 'Sistem Yöneticisi', gorev: 'Teknoloji Fakültesi Dekanlığı · Süper yönetici' },
];

type OgrenciTohum = Pick<Ogrenci, 'no' | 'ad' | 'sinif' | 'gano' | 'akts' | 'basarisizDers' | 'devamsizlikUyari' | 'sonGorusmeGun'>;
const OGRENCILER: Ogrenci[] = ([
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
] satisfies OgrenciTohum[]).map((o): Ogrenci => ({
  ...o, bolum: 'Bilgisayar Mühendisliği', danismanId: 'd1', eposta: eposta(o.ad),
  // Zeynep: Elektrik-Elektronik'te çift ana dal; o programın danışmanı d2
  ...(o.no === '2023010187' ? { ekDanismanlar: [{ tur: 'cap' as const, program: 'Elektrik-Elektronik Mühendisliği', danismanId: 'd2' }] } : {}),
}));

// Teknoloji Fakültesi'nin diğer bölümlerinden öğrenciler; her biri kendi bölümündeki hocaya atanmış.
export const EK_OGRENCILER: Ogrenci[] = ([
  { no: '2024020131', ad: 'Yusuf Erdem', sinif: 2, gano: 2.67, akts: 60, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 35, bolum: 'Elektrik-Elektronik Mühendisliği', danismanId: 'd2' },
  { no: '2024030147', ad: 'Merve Güneş', sinif: 2, gano: 3.22, akts: 62, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 12, bolum: 'Makine Mühendisliği', danismanId: 'd3' },
  { no: '2023040158', ad: 'Onur Bulut', sinif: 3, gano: 1.92, akts: 98, basarisizDers: 2, devamsizlikUyari: 1, sonGorusmeGun: 80, bolum: 'Mekatronik Mühendisliği', danismanId: 'd4', statu: 'dondurmus' },
  { no: '2025050163', ad: 'İrem Taş', sinif: 1, gano: 2.90, akts: 30, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 25, bolum: 'Metalurji ve Malzeme Mühendisliği', danismanId: 'd5' },
] satisfies Omit<Ogrenci, 'eposta'>[]).map((o) => ({ ...o, eposta: eposta(o.ad) }));

interface TalepTohum {
  ogr: string;
  kat: string;
  baslik: string;
  aciklama: string;
  saat: number;
  durum: TalepDurumu;
  oncelik?: Oncelik;
  mesajlar?: Mesaj[];
  gecmisEk?: GecmisKaydi[];
}

function talep(simdi: Date, sira: number, t: TalepTohum): Talep {
  const o = OGRENCILER.find((x) => x.no === t.ogr)!;
  const k = KATEGORILER.find((x) => x.id === t.kat)!;
  const olusturma = saatOnce(simdi, t.saat);
  const oncelik = t.oncelik ?? 'normal';
  const mesajlar = t.mesajlar ?? [];
  return {
    id: talepNoUret(sira, simdi.getFullYear()),
    ogrenciNo: o.no, ogrenciAd: o.ad,
    kategoriId: k.id, baslik: t.baslik, aciklama: t.aciklama, oncelik, durum: t.durum,
    gizli: !!k.gizli, iletisim: 'sistem', ekler: [],
    atananBirim: k.birim,
    olusturma, guncelleme: mesajlar.at(-1)?.zaman ?? olusturma,
    slaBitis: slaBitisHesapla(olusturma, k.slaGun, oncelik).toISOString(),
    gecmis: [{ zaman: olusturma, tur: 'durum', durum: 'alindi', metin: 'Talep oluşturuldu ve otomatik olarak yönlendirildi.', yazar: 'Sistem' }, ...(t.gecmisEk ?? [])],
    mesajlar,
  };
}

export function ornekVeriUret(simdi = new Date()): MockDurum {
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

  const tumSlotlar = slotlariUret({ ofisSaatleri: DANISMAN.ofisSaatleri, baslangic: simdi, gunSayisi: 10 }).flatMap((g) => g.slotlar);
  const randevuTohum = [
    { idx: 1, ogr: '2023010112', konu: 'akademik', not: 'Ders planlaması' },
    { idx: 3, ogr: '2023010245', konu: 'ders-kaydi', not: 'Kontenjan sorunu hakkında görüşme' },
    { idx: 4, ogr: '2023010256', konu: 'devamsizlik', not: '' },
    { idx: 8, ogr: '2023010299', konu: 'not-itiraz', not: '' },
  ];
  const randevular: Randevu[] = [...ornekGecmisRandevular(simdi), ...randevuTohum.flatMap((r, i): Randevu[] => {
    const slot = tumSlotlar[r.idx];
    const o = OGRENCILER.find((x) => x.no === r.ogr)!;
    if (!slot) return [];
    return [{
      id: `R${100 + i}`, danismanId: 'd1', ogrenciNo: o.no, ogrenciAd: o.ad,
      bas: slot.bas, sureDk: 20, kategoriId: r.konu, not: r.not,
      tur: i % 2 ? 'cevrimici' : 'yuzyuze', durum: 'onaylandi', olusturma: saatOnce(simdi, 12),
    }];
  })];

  const duyurular: Duyuru[] = [
    { id: 'n1', tur: 'takvim', tarih: gunSonra(simdi, 3), baslik: 'Ekle-bırak haftası başlıyor', ozet: 'Ders ekleme ve bırakma işlemleri danışman onayıyla yapılabilir.' },
    { id: 'n2', tur: 'takvim', tarih: gunSonra(simdi, 12), baslik: 'Muafiyet başvurularının son günü', ozet: 'Yeni kayıtlı ve yatay geçişle gelen öğrenciler için.' },
    { id: 'n3', tur: 'takvim', tarih: gunSonra(simdi, 26), baslik: 'Ara sınav haftası', ozet: 'Sınav programı bölüm sayfalarında ilan edilecek.' },
    { id: 'n4', tur: 'duyuru', tarih: saatOnce(simdi, 30), baslik: 'Danışman ofis saatleri güncellendi', ozet: 'Randevu sayfasından yeni saatleri görebilirsin.' },
    { id: 'n5', tur: 'duyuru', tarih: saatOnce(simdi, 72), baslik: 'Sınav kaygısı atölyesi — PDR Merkezi', ozet: 'Ücretsiz, ön kayıtlı, 20 kişilik gruplarla.' },
    { id: 'n6', tur: 'duyuru', tarih: saatOnce(simdi, 120), baslik: 'Kısmi zamanlı çalışma başvuruları açıldı', ozet: 'Başvurular SKS üzerinden dönem sonuna kadar.' },
  ];

  const { basvurular, dosyalar } = ornekBasvurular(simdi);
  return {
    surum: 3, sonTalepSira: 45, sonBasvuruSira: 14, talepler, basvurular, dosyalar, randevular, duyurular,
    // Kopya: atama öğrenci nesnesini değiştirir; modül sabitleri bozulmasın (demo sıfırlama ve testler).
    ogrenciler: structuredClone([...OGRENCILER, ...EK_OGRENCILER]), danisman: DANISMAN, rol: 'ogrenci', aktifOgrenciNo: '2023010245', gorusmeler: ornekGorusmeler(simdi), danismanNotlari: ornekDanismanNotlari(simdi),
    hocalar: ornekHocalar(simdi), yoneticiler: ornekYoneticiler(), atamalar: [], bildirimler: ornekBildirimler(simdi),
    profiller: ornekProfiller(simdi), burslar: ornekBurslar(), bursKriterleri: ornekBursKriterleri(),
  };
}

// ---------- Dijital başvurular ----------
// Demo ekleri gerçek (küçük) PDF dosyalarıdır; içerikleri id'den yeniden üretilir,
// böylece sayfa yenilense de indirilebilirler. .NET tohumu aynı başvuruları üretir.

export const DEMO_DOSYA_ON_EKI = 'demo-';

// Tek sayfalık, metni okunabilen en küçük geçerli PDF (yalnızca ASCII metin).
export function ornekPdf(baslik: string): Uint8Array {
  const metin = baslik.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/[()\\]/g, '');
  const icerik = `BT /F1 18 Tf 72 760 Td (${metin}) Tj 0 -28 Td /F1 11 Tf (Ornek belge - Ogrenci Danismanlik Merkezi demo verisi) Tj ET`;
  const nesneler = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${icerik.length} >>\nstream\n${icerik}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const konumlar: number[] = [];
  nesneler.forEach((n, i) => { konumlar.push(pdf.length); pdf += `${i + 1} 0 obj\n${n}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${nesneler.length + 1}\n0000000000 65535 f \n${konumlar.map((k) => `${String(k).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${nesneler.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

function ornekBasvurular(simdi: Date): { basvurular: Basvuru[]; dosyalar: MockDosya[] } {
  const dosyalar: MockDosya[] = [];
  const gun = (g: number) => isoGun(new Date(simdi.getTime() + g * 86400e3));
  const once = (saat: number) => saatOnce(simdi, saat);

  const dosya = (yukleyen: string, ad: string, saat: number): Dosya => {
    const d: MockDosya = {
      id: `${DEMO_DOSYA_ON_EKI}${dosyalar.length + 1}`, ad, boyut: ornekPdf(ad).length, tur: 'application/pdf',
      sha256: 'demo-dosyasi', yukleme: once(saat), yukleyen,
    };
    dosyalar.push(d);
    const { yukleyen: _y, ...meta } = d;
    void _y;
    return meta;
  };

  const b = (sira: number, ogrNo: string, formId: string, degerler: FormDegerleri, saat: number, ekler: [string, string][] = []): Basvuru => {
    const form = FORMLAR.find((f) => f.id === formId)!;
    const o = OGRENCILER.find((x) => x.no === ogrNo)!;
    const z = once(saat);
    const ekListe: BasvuruEki[] = ekler.map(([ekId, ad]) => ({ ekId, dosya: dosya(o.no, ad, saat) }));
    return {
      no: basvuruNoUret(sira, simdi.getFullYear()), formId, formAd: form.ad,
      ogrenci: { no: o.no, ad: o.ad, bolum: o.bolum, sinif: o.sinif, gano: o.gano, eposta: o.eposta, danismanAd: DANISMAN.ad },
      degerler, ekler: ekListe, adimlar: adimlariKur(form), durum: 'onayda', kanal: 'sistem', gizli: !!form.gizli, danismanId: o.danismanId,
      sonTarih: sonTarihHesapla(form, degerler), dogrulamaKodu: `DEMO-${String(sira).padStart(4, '0')}`,
      olusturma: z, guncelleme: z, gecmis: [{ zaman: z, metin: `Başvuru gönderildi; ${form.onayZinciri[0]?.ad} onayına iletildi.`, yazar: o.ad }],
    };
  };
  const d = DANISMAN.ad;

  const basvurular: Basvuru[] = [
    b(12, '2023010245', 'mazeret-sinavi', {
      dersler: ['BİL305 İşletim Sistemleri', 'MAT201 Olasılık ve İstatistik'], mazeretBitis: gun(-2),
      mazeret: 'Ara sınav haftasında üç gün hastanede yattım; taburcu belgem ve raporum ekte.',
    }, 20, [['mazeret-belgesi', 'saglik-raporu.pdf']]),
    kararUygula(b(10, '2023010245', 'staj-basvuru', {
      stajTuru: 'Staj 1', kurum: 'Konya Teknokent Yazılım A.Ş.', adres: 'Selçuk Üniversitesi Teknokent, Selçuklu / Konya',
      baslangic: gun(45), bitis: gun(75),
    }, 70, [['kabul', 'staj-kabul-belgesi.pdf']]), 'onayla', d, '', once(60)),
    kararUygula(b(7, '2023010245', 'ogrenci-bilgi', {
      telefon: '0 (5xx) xxx xx xx', adres: 'Bosna Hersek Mah., Selçuklu / Konya', acilKisi: 'Annesi — 0 (5xx) xxx xx xx',
      barinma: 'KYK yurdu', calisma: 'Hayır',
    }, 400), 'onayla', d, 'Bilgiler alındı.', once(390)),
    kararUygula(b(14, '2023010245', 'genel-dilekce', {
      konu: 'Islak imzalı İngilizce transkript', metin: 'Yurt dışı yaz okulu başvurusu için ıslak imzalı transkript istiyorum.',
    }, 8), 'iade', d, 'Kaç adet ve hangi dilde (Türkçe/İngilizce) olacağını metne ekler misin?', once(4)),
    b(13, '2023010112', 'ekle-birak', {
      donem: '2026–2027 Güz', eklenecek: ['BİL203 Veri Yapıları'], birakilacak: ['BİL305 İşletim Sistemleri'],
      gerekce: 'Geçen dönem Veri Yapıları\'ndan kaldım; önce onu tamamlayıp yükümü dengelemek istiyorum.',
    }, 6),
    b(9, '2023010299', 'not-itirazi', {
      ders: 'FİZ102 Fizik II', sinavTuru: 'Yarıyıl sonu (final)', ilanTarihi: gun(-1),
      gerekce: '3. sorunun puanı toplama eklenmemiş görünüyor; sınav kâğıdımın yeniden incelenmesini istiyorum.',
    }, 18),
    kararUygula(b(11, '2023010256', 'mazeretli-kayit', {
      donem: '2026–2027 Güz', mazeret: 'Kayıt haftasında ameliyat oldum.', dersler: ['BİL301 Veri Tabanı Sistemleri', 'BİL303 Bilgisayar Ağları'],
    }, 50, [['mazeret-belgesi', 'epikriz.pdf']]), 'iade', d, 'Yüklenen belgenin tarihi okunmuyor; daha net bir tarama yükle.', once(30)),
  ];
  let secil = kararUygula(b(8, '2023010270', 'degisim-onay', {
    program: 'Erasmus+ öğrenim', universite: 'Universidade do Porto', donem: '2026–2027 Bahar',
    dersler: ['Software Engineering ↔ BİL401 Yazılım Mühendisliği', 'Distributed Systems ↔ BİL413 Dağıtık Sistemler'],
  }, 300, [['anlasma', 'learning-agreement.pdf']]), 'onayla', d, '', once(280));
  secil = kararUygula(secil, 'onayla', 'Bölüm Değişim Koordinatörü', '', once(200));
  secil = kararUygula(secil, 'onayla', 'Bölüm Başkanlığı', 'Uygundur.', once(150), '2026/41');
  basvurular.push(secil);
  // Gizli başvuru: Engelli Öğrenci Birimi'ne gider; akademik danışman listede görmez.
  basvurular.push(b(6, '2023010203', 'engelli-destek', { destek: 'Sınav düzenlemesi', aciklama: 'Sınavlarda ek süreye ihtiyacım var.' }, 100));
  // Gizli: danışman değişikliği talebi mevcut danışmana (d1) gösterilmez; yönetici işler.
  basvurular.push(b(5, '2023010112', 'danisman-degisikligi', {
    talepEdilen: 'Bölümümüzden ders aldığım bir hoca olabilir',
    gerekce: 'Yarı zamanlı çalıştığım için danışmanımın ofis saatlerine hiç denk gelemiyorum; öğleden sonra ofis saati olan bir danışman istiyorum.',
  }, 30));
  return { basvurular, dosyalar };
}


// ---------- Danışman: OBİS ders kaydı durumu ve görüşme kayıtları (demo) ----------
// Gerçekte ders kaydı durumu ve kayıtlı AKTS OBİS'ten okunur.
export const DERS_KAYDI_TOHUM: Record<string, { durum: DersKaydiDurumu; akts: number }> = {
  '2023010245': { durum: 'onayli', akts: 30 },
  '2023010112': { durum: 'onay-bekliyor', akts: 24 },
  '2023010187': { durum: 'onayli', akts: 32 },
  '2023010203': { durum: 'onay-bekliyor', akts: 28 },
  '2023010221': { durum: 'onayli', akts: 30 },
  '2023010256': { durum: 'kayit-yok', akts: 0 },
  '2023010270': { durum: 'onay-bekliyor', akts: 30 },
  '2023010284': { durum: 'onayli', akts: 30 },
  '2023010299': { durum: 'onayli', akts: 26 },
  '2023010305': { durum: 'onayli', akts: 34 },
};

export function ornekGorusmeler(simdi = new Date()): Gorusme[] {
  const gunOnce = (g: number) => new Date(simdi.getTime() - g * 86400e3).toISOString();
  const ad = (no: string) => OGRENCILER.find((o) => o.no === no)!.ad;
  const g = (id: string, no: string, x: Omit<Gorusme, 'id' | 'ogrenciNo' | 'ogrenciAd' | 'yazan'>): Gorusme => ({ id, ogrenciNo: no, ogrenciAd: ad(no), yazan: DANISMAN.ad, ...x });
  return [
    g('G-3', '2023010245', { tarih: gunOnce(21), kanal: 'yuz-yuze', kategoriId: 'staj', randevuId: 'R90', not: 'Yaz stajı için iki firma arasında kararsız. Staj yönergesini birlikte okuduk.', kararlar: 'Staj yeri kesinleşince başvuru formunu sistemden verecek.', takipTarihi: gunOnce(-5) }),
    g('G-2', '2023010112', { tarih: gunOnce(120), kanal: 'yuz-yuze', kategoriId: 'akademik', not: 'İki dersten kaldı, devamsızlık sorunu var. Çalışma düzeni kurmakta zorlanıyor.', kararlar: 'PDR Merkezi\'ne yönlendirildi. Bir sonraki dönem başında tekrar görüşülecek.', takipTarihi: gunOnce(10), yonlendirme: { birim: 'Psikolojik Danışmanlık ve Rehberlik Merkezi', durum: 'bekliyor' } }),
    g('G-4', '2023010299', { tarih: gunOnce(50), kanal: 'cevrimici', kategoriId: 'kariyer', not: 'Mezuniyet sonrası yüksek lisans ile iş arasında kararsız.', kararlar: 'Kariyer Merkezi\'nin CV atölyesine yönlendirildi.', yonlendirme: { birim: 'Kariyer Planlama Merkezi', durum: 'sonuclandi', sonuc: 'Atölyeye katıldı, CV\'si hazır.' } }),
    g('G-1', '2023010221', { tarih: gunOnce(15), kanal: 'telefon', kategoriId: 'ders-kaydi', not: 'Üst yarıyıldan ders alma koşullarını sordu; GANO 2,95 olduğu için koşul sağlanmıyor.', kararlar: 'Gelecek dönem tekrar değerlendirilecek.' }),
  ];
}

// Geçmiş görüşmeler: biri notlu (G-3), ikisi notsuz; danışman ekranında "not eksik" uyarısı için.
export function ornekGecmisRandevular(simdi = new Date()): Randevu[] {
  const gun = (g: number, sa: number) => { const t = new Date(simdi.getTime() - g * 86400e3); t.setHours(sa, 0, 0, 0); return t.toISOString(); };
  const r = (id: string, no: string, bas: string, kategoriId: string, tur: Randevu['tur']): Randevu => ({
    id, danismanId: 'd1', ogrenciNo: no, ogrenciAd: OGRENCILER.find((o) => o.no === no)!.ad, bas, sureDk: 20, kategoriId, not: '', tur, durum: 'onaylandi', olusturma: gun(30, 9),
  });
  return [
    r('R90', '2023010245', gun(21, 10), 'staj', 'yuzyuze'),
    r('R91', '2023010203', gun(2, 14), 'akademik', 'yuzyuze'),
    r('R92', '2023010284', gun(6, 10), 'kariyer', 'cevrimici'),
  ];
}

export function ornekBildirimler(simdi = new Date()): MockBildirim[] {
  return [{
    id: 'b1', alici: 'yonetici:*', zaman: saatOnce(simdi, 30), okundu: false,
    baslik: 'Yeni danışman değişikliği talebi', metin: 'Ahmet Yılmaz (2023010112) danışman değişikliği istedi.', baglanti: '/danisman-degisikligi',
  }];
}

export function ornekDanismanNotlari(simdi = new Date()): Record<string, DanismanNotu> {
  const g = (gun: number) => new Date(simdi.getTime() - gun * 86400e3).toISOString();
  return {
    '2023010112': { metin: 'Yarı zamanlı çalışıyor, sabah derslerine yetişmekte zorlanıyor. Ders programını öğleden sonraya kaydırmak için yardım istedi.', guncelleme: g(30), yazan: DANISMAN.ad },
    '2023010270': { metin: 'Erasmus\'a gitmek istiyor (Almanya). Dil belgesi bekleniyor.', guncelleme: g(90), yazan: DANISMAN.ad },
  };
}

// ---------- Öğrenci beyan bilgileri ve burslar (demo; kurgusal) ----------
export function ornekProfiller(simdi = new Date()): Record<string, OgrenciProfili> {
  const z = new Date(simdi.getTime() - 20 * 86400e3).toISOString();
  const p = (x: OgrenciProfili, ozel = false): OgrenciProfili => ({ ...x, guncelleme: z, ...(ozel ? { rizaZamani: z } : {}) });
  return {
    '2023010245': p({ dogumYeri: 'Konya', aileIli: 'Konya', kanGrubu: 'A Rh+', sehitGaziYakini: false, engel: 'yok', haneGeliri: 42000, haneKisi: 4, okuyanKardes: 1, barinma: 'aile', aileDurumu: 'birlikte' }, true),
    '2023010112': p({ dogumYeri: 'Ankara', aileIli: 'Ankara', kanGrubu: '0 Rh+', sehitGaziYakini: false, engel: 'yok', haneGeliri: 18000, haneKisi: 5, okuyanKardes: 2, barinma: 'ev', aileDurumu: 'ayri' }, true),
    '2023010187': p({ dogumYeri: 'İzmir', aileIli: 'Ankara', kanGrubu: 'AB Rh+', sehitGaziYakini: true, engel: 'yok', haneGeliri: 30000, haneKisi: 3, okuyanKardes: 0, barinma: 'kyk-yurdu', aileDurumu: 'biri-vefat' }, true),
    '2023010203': p({ dogumYeri: 'Karaman', aileIli: 'Karaman', kanGrubu: 'B Rh+', sehitGaziYakini: false, engel: 'resmi', haneGeliri: 22000, haneKisi: 4, okuyanKardes: 1, barinma: 'kyk-yurdu', aileDurumu: 'birlikte' }, true),
    '2023010221': p({ dogumYeri: 'Ankara', aileIli: 'Konya', haneGeliri: 55000, haneKisi: 4, okuyanKardes: 1, barinma: 'aile', aileDurumu: 'birlikte' }),
    '2023010256': p({ dogumYeri: 'Şanlıurfa', aileIli: 'Şanlıurfa', kanGrubu: 'A Rh-', sehitGaziYakini: false, engel: 'beyan', haneGeliri: 20000, haneKisi: 7, okuyanKardes: 3, barinma: 'ozel-yurt', aileDurumu: 'birlikte' }, true),
    '2023010270': p({ dogumYeri: 'Antalya', aileIli: 'Antalya', kanGrubu: 'AB Rh+', sehitGaziYakini: false, engel: 'yok', haneGeliri: 90000, haneKisi: 3, okuyanKardes: 0, barinma: 'ev', aileDurumu: 'birlikte' }, true),
    '2023010305': p({ dogumYeri: 'Aksaray', aileIli: 'Aksaray', kanGrubu: '0 Rh-', sehitGaziYakini: true, engel: 'yok', haneGeliri: 16000, haneKisi: 6, okuyanKardes: 2, barinma: 'kyk-yurdu', aileDurumu: 'biri-vefat' }, true),
  };
}

export function ornekBurslar(): Record<string, BursKaydi[]> {
  const s = (no: string, i: number, id: string, aylikTutar: number): BursKaydi => {
    const b = STANDART_BURSLAR.find((x) => x.id === id)!;
    return { id: `BR-${no}-${i}`, standartId: b.id, kurum: b.kurum, ad: b.ad, karsiliksiz: b.karsiliksiz, aylikTutar };
  };
  return {
    '2023010112': [s('2023010112', 1, 'kyk-kredi', 3000)],
    '2023010187': [s('2023010187', 1, 'kyk-burs', 3000), s('2023010187', 2, 'tubitak-2205', 4500)],
    '2023010203': [s('2023010203', 1, 'kyk-burs', 3000)],
    '2023010256': [s('2023010256', 1, 'kyk-kredi', 3000), { id: 'BR-2023010256-2', kurum: 'Şanlıurfa Eğitim Vakfı', ad: 'Başarı Bursu', karsiliksiz: true, aylikTutar: 2000 }],
    '2023010305': [s('2023010305', 1, 'kyk-burs', 3000), s('2023010305', 2, 'vgm', 2500), s('2023010305', 3, 'su-yemek', 0)],
  };
}

export const ornekBursKriterleri = (): BursKriterleri => ({ kriterler: structuredClone(VARSAYILAN_BURS_KRITERLERI) });
