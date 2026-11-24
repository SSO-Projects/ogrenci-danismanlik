// Dijital dilekçe ve form kataloğu. Selçuk Üniversitesi fakültelerinin kâğıt formları
// (belgeler/katalog.json, 210 form) incelenip aynı işi gören formlar tek bir dijital
// tanımda birleştirildi. Her tanım:
//  - alanlar: öğrenciden istenen bilgi. Kimlik, numara, bölüm, sınıf, GANO ve danışman
//    alan olarak SORULMAZ; OBİS'ten (oturumdan) otomatik gelir → tek veri girişi.
//  - ekler: yüklenecek belgeler (ıslak imzalı asıl yerine taranmış kopya).
//  - onayZinciri: ıslak imza ve kaşe yerine sırayla verilen elektronik onaylar.
//  - sure: yönetmelikteki süre kuralı; öğrenciye son gün hesaplanıp gösterilir.
//  - kaynakFormlar: bu tanımın yerine geçtiği kâğıt formlar (npm run formlar:esle).
// Madde numaraları: Selçuk Üniversitesi Ön Lisans ve Lisans Eğitim-Öğretim ve Sınav
// Yönetmeliği (RG 07.05.2023, son değişiklik 24.07.2025), metin belgeler/metin/mevzuat'ta.

import type { FormAlani, FormTanimi, KaynakForm, OnayAdimiTanimi } from '@/domain/tipler';
import KAYNAK from './kaynakFormlar.json';

const YONETMELIK = 'Ön Lisans ve Lisans Eğitim-Öğretim ve Sınav Yönetmeliği';

// ---------- Onay makamları ----------
const DANISMAN: OnayAdimiTanimi = { ad: 'Akademik Danışman', rol: 'danisman' };
const BOLUM: OnayAdimiTanimi = { ad: 'Bölüm Başkanlığı', rol: 'birim' };
const YK: OnayAdimiTanimi = { ad: 'Fakülte Yönetim Kurulu', rol: 'birim' };
const DEKANLIK: OnayAdimiTanimi = { ad: 'Dekanlık / Müdürlük', rol: 'birim' };
const OGRENCI_ISLERI: OnayAdimiTanimi = { ad: 'Öğrenci İşleri', rol: 'birim' };

// ---------- Sık kullanılan alanlar ----------
const DONEM: FormAlani = { id: 'donem', etiket: 'Dönem', tur: 'secim', zorunlu: true, secenekler: ['2026–2027 Güz', '2026–2027 Bahar'] };
const GEREKCE: FormAlani = { id: 'gerekce', etiket: 'Gerekçe', tur: 'uzunMetin', zorunlu: true, ipucu: 'Durumunu kısa ve açık yaz; tarih ve ders kodu gibi somut bilgiler süreci hızlandırır.' };
const dersler = (id: string, etiket: string, enFazla = 8, zorunlu = true): FormAlani =>
  ({ id, etiket, tur: 'dersler', zorunlu, enFazla, ipucu: 'Her satıra bir ders: kod ve ad (ör. BİL301 Veri Tabanı Sistemleri).' });

const kaynak = (id: string): KaynakForm[] => (KAYNAK as Record<string, KaynakForm[]>)[id] ?? [];

type Tanim = Omit<FormTanimi, 'kaynakFormlar' | 'ekler' | 'onayZinciri' | 'alanlar' | 'yontem'> &
  Partial<Pick<FormTanimi, 'ekler' | 'onayZinciri' | 'alanlar' | 'yontem'>>;

const tanim = (t: Tanim): FormTanimi => ({ yontem: 'basvuru', alanlar: [], ekler: [], onayZinciri: [], ...t, kaynakFormlar: kaynak(t.id) });

export const FORMLAR: FormTanimi[] = [
  // ---------- Ders ve kayıt ----------
  tanim({
    id: 'ders-kaydi-onay', ad: 'Ders Kaydı Danışman Onayı', grup: 'Ders ve kayıt', yontem: 'harici',
    ozet: 'Ders kaydının danışman onayı yalnızca OBİS\'te verilir. Ayrıca imzalı onay formu doldurulmaz.',
    hariciUrl: 'https://obis.selcuk.edu.tr',
    hariciNot: 'Bu form çifte onaydı: aynı kayıt hem OBİS\'te hem kâğıtta onaylanıyordu. Tek kaynak OBİS\'tir; dersini OBİS\'te seçip "Danışman Onayına Gönder" demen yeterli.',
    dayanak: `${YONETMELIK}, Md. 6/1 ve 9/1-a`,
  }),
  tanim({
    id: 'ekle-birak', ad: 'Ders Ekleme / Bırakma', grup: 'Ders ve kayıt',
    ozet: 'Ekle-bırak haftasında ya da süre dışında ders ekleme ve bırakma talebi.',
    alanlar: [DONEM, dersler('eklenecek', 'Eklenecek dersler', 6, false), dersler('birakilacak', 'Bırakılacak dersler', 6, false), GEREKCE],
    onayZinciri: [DANISMAN, BOLUM, YK],
    dayanak: `${YONETMELIK}, Md. 6/4 (ekle-bırak tarihleri akademik takvimde)`,
  }),
  tanim({
    id: 'mazeretli-kayit', ad: 'Mazeretli Ders Kaydı', grup: 'Ders ve kayıt',
    ozet: 'Kayıt yenileme süresini mazeretin yüzünden kaçırdıysan geç kayıt başvurusu.',
    alanlar: [DONEM, { id: 'mazeret', etiket: 'Mazeretin', tur: 'uzunMetin', zorunlu: true }, dersler('dersler', 'Kaydolmak istediğin dersler', 12)],
    ekler: [{ id: 'mazeret-belgesi', ad: 'Mazeretini gösteren belge', zorunlu: true, aciklama: 'Sağlık raporu, resmî yazı vb.' }],
    onayZinciri: [DANISMAN, YK],
    dayanak: `${YONETMELIK}, Md. 6/3 (mazeretli geç kayıt son başvuru tarihine kadar)`,
  }),
  tanim({
    id: 'ust-yariyil', ad: 'Üst Yarıyıldan Ders Alma', grup: 'Ders ve kayıt',
    ozet: 'Bulunduğun yarıyıl AKTS\'sinin %20\'sine kadar üst yarıyıldan ders alma.',
    alanlar: [DONEM, dersler('dersler', 'Almak istediğin üst yarıyıl dersleri', 3), GEREKCE],
    onayZinciri: [{ ad: 'Akademik Danışman (olumlu görüş zorunlu)', rol: 'danisman' }, BOLUM, YK],
    kosul: { ganoEnAz: 3, metin: 'Tüm derslerden başarılı olmak ve GANO\'nun en az 3,00 olması gerekir.' },
    dayanak: `${YONETMELIK}, Md. 9/1-ç`,
  }),
  tanim({
    id: 'not-yukseltme', ad: 'Not Yükseltmek İçin Ders Tekrarı', grup: 'Ders ve kayıt',
    ozet: 'BB\'den düşük notla geçtiğin dersi notunu yükseltmek için yeniden alma.',
    alanlar: [DONEM, dersler('dersler', 'Tekrar almak istediğin dersler (mevcut notuyla)', 6), GEREKCE],
    onayZinciri: [DANISMAN, BOLUM],
    dayanak: `${YONETMELIK}, Md. 9/1-d (alınan son not geçerli olur)`,
  }),
  tanim({
    id: 'cakisan-ders', ad: 'Çakışan Ders Alma', grup: 'Ders ve kayıt',
    ozet: 'Ders programında saatleri çakışan derslerin alınması.',
    alanlar: [DONEM, dersler('dersler', 'Çakışan dersler', 4), GEREKCE],
    onayZinciri: [DANISMAN, BOLUM],
    dayanak: `${YONETMELIK}, Md. 9/1-b`,
  }),
  tanim({
    id: 'bolum-disi-ders', ad: 'Bölüm Dışından Ders Alma', grup: 'Ders ve kayıt',
    ozet: 'Başka bölüm ya da birimden (yaygın seçmeli dahil) ders alma.',
    alanlar: [DONEM, dersler('dersler', 'Almak istediğin dersler', 4), { id: 'birim', etiket: 'Dersi veren bölüm / birim', tur: 'metin', zorunlu: true }, GEREKCE],
    onayZinciri: [DANISMAN, { ad: 'Dersin Sorumlu Öğretim Elemanı', rol: 'birim' }, BOLUM, DEKANLIK],
    dayanak: `${YONETMELIK}, Md. 9/1-ı`,
  }),
  tanim({
    id: 'devamsizlik-duzeltme', ad: 'Devam Durumu Düzeltme', grup: 'Ders ve kayıt',
    ozet: 'Kod değişikliği ya da hatalı yoklama nedeniyle devamsız görünmen.',
    alanlar: [DONEM, dersler('dersler', 'İlgili dersler', 4), GEREKCE],
    onayZinciri: [DANISMAN, BOLUM],
    dayanak: `${YONETMELIK}, Md. 10`,
  }),

  // ---------- Sınav ve not ----------
  tanim({
    id: 'mazeret-sinavi', ad: 'Mazeret Sınavı (Ara Sınav)', grup: 'Sınav ve not',
    ozet: 'Haklı ve geçerli mazeretin nedeniyle giremediğin ara sınav için başvuru.',
    alanlar: [
      dersler('dersler', 'Giremediğin ara sınavlar', 6),
      { id: 'mazeretBitis', etiket: 'Mazeretinin bittiği tarih', tur: 'tarih', zorunlu: true },
      { id: 'mazeret', etiket: 'Mazeretin', tur: 'uzunMetin', zorunlu: true },
    ],
    ekler: [{ id: 'mazeret-belgesi', ad: 'Sağlık raporu / mazeret belgesi', zorunlu: true, aciklama: 'Aslının taranmış kopyası. Aslını istenirse birime ibraz edersin.' }],
    onayZinciri: [DANISMAN, BOLUM, YK],
    sure: { alanId: 'mazeretBitis', gun: 5, yon: 'sonra', metin: 'Mazeretin bitiminden itibaren en geç 5 iş günü içinde başvurulur.' },
    dayanak: `${YONETMELIK}, Md. 11/1-d ve Md. 17/1`,
  }),
  tanim({
    id: 'not-itirazi', ad: 'Sınav Sonucuna Maddi Hata İtirazı', grup: 'Sınav ve not',
    ozet: 'Sınav notunda toplama, okuma ya da aktarım hatası olduğunu düşünüyorsan.',
    alanlar: [
      { id: 'ders', etiket: 'Ders (kod ve ad)', tur: 'metin', zorunlu: true },
      { id: 'sinavTuru', etiket: 'Sınav türü', tur: 'secim', zorunlu: true, secenekler: ['Ara sınav', 'Yarıyıl sonu (final)', 'Bütünleme', 'Mazeret', 'Üç ders / ek sınav'] },
      { id: 'ilanTarihi', etiket: 'Notun ilan edildiği tarih', tur: 'tarih', zorunlu: true },
      { id: 'gerekce', etiket: 'İtiraz gerekçen', tur: 'uzunMetin', zorunlu: true },
    ],
    onayZinciri: [DANISMAN, BOLUM, DEKANLIK],
    sure: { alanId: 'ilanTarihi', gun: 5, yon: 'sonra', metin: 'Notların ilanından itibaren en geç 5 iş günü içinde yazılı itiraz edilir.' },
    dayanak: `${YONETMELIK}, Md. 12`,
  }),
  tanim({
    id: 'uc-ders', ad: 'Tek / Üç Ders Sınavı', grup: 'Sınav ve not',
    ozet: 'Mezuniyetine en çok üç dersin kaldıysa üç ders sınavı başvurusu.',
    alanlar: [dersler('dersler', 'Kalan dersler', 3)],
    onayZinciri: [DANISMAN, DEKANLIK],
    dayanak: `${YONETMELIK}, Md. 11/1-ç`,
  }),
  tanim({
    id: 'ek-sinav', ad: 'Ek Sınav (Azami Süre Sonu)', grup: 'Sınav ve not',
    ozet: 'Azami öğrenim süren dolduysa başarısız derslerin için ek sınav hakkı.',
    alanlar: [dersler('dersler', 'Başarısız olduğun dersler', 12)],
    onayZinciri: [DANISMAN, DEKANLIK],
    dayanak: `${YONETMELIK}, Md. 11/1-f ve Md. 16; Azami Süre Sonu Ek Sınavlar Uygulama Esasları`,
  }),
  tanim({
    id: 'muafiyet', ad: 'Ders Muafiyeti ve İntibak', grup: 'Sınav ve not',
    ozet: 'Daha önce başka bir programda başarılı olduğun derslerden muaf olma.',
    alanlar: [
      { id: 'oncekiKurum', etiket: 'Dersleri aldığın kurum ve program', tur: 'metin', zorunlu: true },
      dersler('dersler', 'Muaf olmak istediğin dersler (karşılığıyla)', 15),
    ],
    ekler: [
      { id: 'transkript', ad: 'Onaylı transkript', zorunlu: true },
      { id: 'ders-icerikleri', ad: 'Ders içerikleri', zorunlu: true, aciklama: 'Önceki kurumun onaylı ders içerikleri.' },
    ],
    onayZinciri: [DANISMAN, { ad: 'Muafiyet ve İntibak Komisyonu', rol: 'birim' }, YK],
    dayanak: `${YONETMELIK}, Md. 9/1-j (mazeretli geç kayıt son gününe kadar); S.Ü. Muafiyet ve İntibak Yönergesi`,
  }),

  // ---------- Kayıt durumu ----------
  tanim({
    id: 'kayit-dondurma', ad: 'Kayıt Dondurma', grup: 'Kayıt durumu',
    ozet: 'Sağlık, askerlik, ekonomik ya da ailevi nedenle bir veya iki yarıyıl ara verme.',
    alanlar: [
      DONEM,
      { id: 'sure', etiket: 'Dondurma süresi', tur: 'secim', zorunlu: true, secenekler: ['1 yarıyıl', '2 yarıyıl'] },
      { id: 'neden', etiket: 'Neden', tur: 'secim', zorunlu: true, secenekler: ['Sağlık', 'Askerlik', 'Ekonomik', 'Ailevi', 'Diğer'] },
      { id: 'aciklama', etiket: 'Açıklama', tur: 'uzunMetin', zorunlu: true },
    ],
    ekler: [{ id: 'mazeret-belgesi', ad: 'Mazeret belgesi', zorunlu: true, aciklama: 'Kâğıt süreçte aslı isteniyordu; taranmış kopya yükle.' }],
    onayZinciri: [DANISMAN, YK],
    dayanak: `${YONETMELIK}, Md. 6/5 (mazeretli geç kayıt süresinin sonuna kadar); Haklı ve Geçerli Mazeretler Yönergesi`,
  }),
  tanim({
    id: 'kayit-silme', ad: 'Kendi İsteğiyle Kayıt Sildirme', grup: 'Kayıt durumu', yontem: 'harici',
    ozet: 'Kayıt sildirme Selçuk\'un Ayrılış (İlişik Kesme) Otomasyonu\'ndan başlatılır.',
    hariciUrl: 'https://ayrilis.selcuk.edu.tr/Login/Login',
    hariciNot: 'Ayrılış sisteminde danışman onayı zaten elektronik. Fakültelerin kâğıt kayıt sildirme dilekçeleri bu sistemle aynı işi görüyor. Karar vermeden önce danışmanınla konuşmak istersen randevu al.',
  }),
  tanim({
    id: 'yatay-gecis-engel', ad: 'Yatay Geçişe Engel Yoktur Yazısı', grup: 'Kayıt durumu',
    ozet: 'Başka bir üniversiteye/programa yatay geçiş başvurusu için kurum yazısı.',
    alanlar: [
      { id: 'hedef', etiket: 'Geçmek istediğin üniversite ve program', tur: 'metin', zorunlu: true },
      { id: 'tur', etiket: 'Geçiş türü', tur: 'secim', zorunlu: true, secenekler: ['Kurumlar arası', 'Kurum içi', 'Ek Madde 1 (merkezi puan)'] },
      GEREKCE,
    ],
    onayZinciri: [DANISMAN, DEKANLIK],
    dayanak: 'Kurumlar Arası Yatay Geçiş Uygulama İlkeleri; başvuru yataygecis.selcuk.edu.tr',
  }),
  tanim({
    id: 'cap-yandal', ad: 'Çift Ana Dal / Yan Dal Başvurusu', grup: 'Kayıt durumu',
    ozet: 'İkinci bir lisans diploması (ÇAP) ya da yan dal sertifikası programına başvuru.',
    alanlar: [
      { id: 'program', etiket: 'Program türü', tur: 'secim', zorunlu: true, secenekler: ['Çift ana dal', 'Yan dal'] },
      { id: 'hedef', etiket: 'Başvurduğun bölüm / program', tur: 'metin', zorunlu: true },
      GEREKCE,
    ],
    ekler: [{ id: 'transkript', ad: 'Transkript', zorunlu: false, aciklama: 'Not durumu OBİS\'ten okunur; yalnızca istenirse ekle.' }],
    onayZinciri: [DANISMAN, { ad: 'ÇAP / Yan Dal Komisyonu', rol: 'birim' }, YK],
    kosul: { ganoEnAz: 2.5, metin: 'Yan dal için GANO en az 2,50; çift ana dal için en az 2,75, tüm dersleri başarmış olmak ve sınıfının ilk %20\'sinde ya da hedef programın taban puanının üstünde olmak gerekir.' },
    dayanak: 'S.Ü. Çift Ana Dal Yönergesi; S.Ü. Yan Dal Yönergesi',
  }),
  tanim({
    id: 'ozel-ogrenci', ad: 'Özel Öğrenci (Başka Üniversitede Ders)', grup: 'Kayıt durumu',
    ozet: 'Bir veya iki yarıyıl başka bir üniversitede özel öğrenci olarak ders alma.',
    alanlar: [
      DONEM,
      { id: 'universite', etiket: 'Ders alacağın üniversite', tur: 'metin', zorunlu: true },
      dersler('dersler', 'Alacağın dersler ve bizdeki karşılıkları', 8),
      GEREKCE,
    ],
    ekler: [{ id: 'ders-icerikleri', ad: 'Karşı üniversitenin ders içerikleri', zorunlu: true }],
    onayZinciri: [DANISMAN, BOLUM, YK],
    dayanak: 'S.Ü. Özel Öğrenci Yönergesi',
  }),
  tanim({
    id: 'yaz-okulu', ad: 'Başka Üniversitede Yaz Okulu', grup: 'Kayıt durumu',
    ozet: 'Selçuk\'ta yaz okulu açılmadığı için başka üniversitenin yaz okulundan ders alma.',
    alanlar: [
      { id: 'universite', etiket: 'Yaz okulunun açıldığı üniversite', tur: 'metin', zorunlu: true },
      dersler('dersler', 'Alacağın dersler ve bizdeki karşılıkları', 4),
    ],
    ekler: [
      { id: 'taban-puan', ad: 'Taban puan belgesi', zorunlu: true, aciklama: 'Karşı programın taban puanı bizimkinden düşük olmamalı.' },
      { id: 'ders-icerikleri', ad: 'Ders içerikleri', zorunlu: true },
    ],
    onayZinciri: [DANISMAN, { ad: 'Bölüm Kurulu', rol: 'birim' }, YK],
    dayanak: 'S.Ü. Yaz Okulu Yönergesi ve Uygulama Esasları',
  }),

  // ---------- Staj ve değişim ----------
  tanim({
    id: 'staj-basvuru', ad: 'Zorunlu Staj Başvurusu', grup: 'Staj ve değişim',
    ozet: 'Staj yerini bildir; kabul belgesini yükle, SGK girişi için bölüme iletilsin.',
    alanlar: [
      { id: 'stajTuru', etiket: 'Staj', tur: 'secim', zorunlu: true, secenekler: ['Staj 1', 'Staj 2', 'İşletmede Mesleki Eğitim'] },
      { id: 'kurum', etiket: 'Kurum / işyeri adı', tur: 'metin', zorunlu: true },
      { id: 'adres', etiket: 'İşyeri adresi', tur: 'uzunMetin', zorunlu: true },
      { id: 'baslangic', etiket: 'Başlangıç tarihi', tur: 'tarih', zorunlu: true },
      { id: 'bitis', etiket: 'Bitiş tarihi', tur: 'tarih', zorunlu: true },
    ],
    ekler: [
      { id: 'kabul', ad: 'Staj kabul belgesi (işyeri onaylı)', zorunlu: true },
      { id: 'sigorta', ad: 'Sigorta / sağlık güvencesi beyanı', zorunlu: false, aciklama: 'Ailenden ya da GSS\'den sağlık güvencen varsa.' },
    ],
    onayZinciri: [DANISMAN, { ad: 'Bölüm Staj Komisyonu', rol: 'birim' }, DEKANLIK],
    sure: { alanId: 'baslangic', gun: 30, yon: 'once', metin: 'Başvuru stajın başlamasından en az 30 gün önce yapılmalı (SGK girişi için).' },
    dayanak: 'Bölüm Staj Yönergesi ve Uygulama Esasları',
  }),
  tanim({
    id: 'degisim-onay', ad: 'Erasmus / Farabi Bölüm Onayı', grup: 'Staj ve değişim',
    ozet: 'Değişim programı için bölüm uygunluk yazısı ve öğrenim anlaşması/protokolü onayı.',
    alanlar: [
      { id: 'program', etiket: 'Program', tur: 'secim', zorunlu: true, secenekler: ['Erasmus+ öğrenim', 'Erasmus+ staj', 'Farabi', 'Mevlana'] },
      { id: 'universite', etiket: 'Gideceğin üniversite', tur: 'metin', zorunlu: true },
      DONEM,
      dersler('dersler', 'Alacağın dersler ve bizdeki karşılıkları', 12),
    ],
    ekler: [{ id: 'anlasma', ad: 'Öğrenim anlaşması / protokol taslağı', zorunlu: true }],
    onayZinciri: [DANISMAN, { ad: 'Bölüm Değişim Koordinatörü', rol: 'birim' }, BOLUM],
    dayanak: `${YONETMELIK}, Md. 9/1-h; hibe sözleşmesi ve taahhütnameler Erasmus/Farabi ofisinde`,
  }),

  // ---------- Ücret ve belge ----------
  tanim({
    id: 'harc-iade', ad: 'Harç / Katkı Payı İadesi', grup: 'Ücret ve belge',
    ozet: 'Fazla ya da yanlış yatırılan katkı payının iadesi.',
    alanlar: [
      { id: 'neden', etiket: 'İade nedeni', tur: 'secim', zorunlu: true, secenekler: ['Fazla ödeme', 'Mükerrer ödeme', '%10 başarı indirimi', 'Kayıt silme / dondurma', 'Diğer'] },
      { id: 'tutar', etiket: 'Tutar (TL)', tur: 'sayi', zorunlu: true },
      { id: 'iban', etiket: 'IBAN (kendi adına)', tur: 'iban', zorunlu: true },
      { id: 'aciklama', etiket: 'Açıklama', tur: 'uzunMetin', zorunlu: false },
    ],
    ekler: [{ id: 'dekont', ad: 'Banka dekontu', zorunlu: true }],
    onayZinciri: [DEKANLIK, { ad: 'Strateji Geliştirme Daire Başkanlığı', rol: 'birim' }],
  }),
  tanim({
    id: 'kayip-diploma', ad: 'Diploma Kaybı (İkinci Nüsha)', grup: 'Ücret ve belge',
    ozet: 'Kaybolan diplomanın yerine ikinci nüsha düzenlenmesi.',
    alanlar: [{ id: 'ilanTarihi', etiket: 'Gazete ilanının tarihi', tur: 'tarih', zorunlu: true }, { id: 'aciklama', etiket: 'Açıklama', tur: 'uzunMetin', zorunlu: false }],
    ekler: [
      { id: 'gazete-ilani', ad: 'Gazete kayıp ilanı', zorunlu: true },
      { id: 'kimlik', ad: 'Kimlik fotokopisi', zorunlu: true },
      { id: 'dekont', ad: 'Ücret dekontu (2.000 TL)', zorunlu: true },
    ],
    onayZinciri: [OGRENCI_ISLERI],
    dayanak: 'S.Ü. Diploma, Diploma Eki ve Diğer Belgelerin Düzenlenmesine İlişkin Yönerge',
  }),
  tanim({
    id: 'mezuniyet-ilisik', ad: 'Mezuniyet / İlişik Kesme', grup: 'Ücret ve belge', yontem: 'harici',
    ozet: 'Mezuniyet ilişiği Ayrılış (İlişik Kesme) Otomasyonu\'ndan başlatılır.',
    hariciUrl: 'https://ayrilis.selcuk.edu.tr/Login/Login',
    hariciNot: 'Bazı fakülteler hâlâ danışman, kütüphane ve laboratuvar imzalı kâğıt form istiyor. Bu otomasyon aynı onayları elektronik topluyor, kâğıt formun tekrar doldurulmaması önerilir.',
  }),
  tanim({
    id: 'belge-talebi', ad: 'Öğrenci Belgesi ve Transkript', grup: 'Ücret ve belge', yontem: 'harici',
    ozet: 'Barkodlu öğrenci belgesi ve transkript e-Devlet\'ten anında alınır.',
    hariciUrl: 'https://www.turkiye.gov.tr/yok-ogrenci-belgesi-sorgulama',
    hariciNot: 'Islak imzalı belge gerekiyorsa (bazı yurt dışı başvuruları) "Genel Amaçlı Dilekçe" ile iste.',
  }),
  tanim({
    id: 'kimlik-karti', ad: 'Öğrenci Kimlik Kartı (Kayıp / Yenileme)', grup: 'Ücret ve belge', yontem: 'harici',
    ozet: 'Kimlik kartı başvurusu merkezî Kimlik Başvuru sisteminden çevrim içi yapılır.',
    hariciUrl: 'https://kimlikbasvuru.selcuk.edu.tr',
    hariciNot: 'Bazı fakültelerin kâğıt "kayıp kimlik dilekçesi" formları bu sistemden sonra gereksiz kaldı.',
  }),

  // ---------- Genel ----------
  tanim({
    // Gizli: talep ve gerekçesi mevcut danışmana gösterilmez (öğrenci danışmandan şikâyetçi olabilir).
    // Son onayda yeni danışman seçilir ve atama kendiliğinden değişir.
    id: 'danisman-degisikligi', ad: 'Danışman Değişikliği', grup: 'Genel', gizli: true,
    ozet: 'Akademik danışmanının değiştirilmesi talebi. Talebin ve gerekçen şu anki danışmanına gösterilmez.',
    alanlar: [{ id: 'talepEdilen', etiket: 'Talep ettiğin danışman (varsa)', tur: 'metin' }, GEREKCE],
    onayZinciri: [BOLUM, DEKANLIK],
    dayanak: 'S.Ü. Öğrenci Danışmanlığı Yönergesi (2025)',
  }),
  tanim({
    id: 'ogrenci-bilgi', ad: 'Öğrenci Bilgi Formu', grup: 'Genel',
    ozet: 'Danışmanının ihtiyaç duyduğu iletişim ve destek bilgileri. Kimlik bilgileri OBİS\'ten gelir.',
    alanlar: [
      { id: 'telefon', etiket: 'Cep telefonu', tur: 'metin', zorunlu: true },
      { id: 'adres', etiket: 'Dönem içi adres', tur: 'uzunMetin', zorunlu: true, ipucu: 'Tebligat kayıtlı adrese yapılır (Yönetmelik Md. 24); değiştiyse Öğrenci İşleri\'ne de bildir.' },
      { id: 'acilKisi', etiket: 'Acil durumda ulaşılacak kişi ve telefonu', tur: 'metin', zorunlu: true },
      { id: 'barinma', etiket: 'Barınma', tur: 'secim', secenekler: ['Aile yanı', 'KYK yurdu', 'Özel yurt', 'Öğrenci evi', 'Diğer'] },
      { id: 'calisma', etiket: 'Çalışıyor musun?', tur: 'secim', secenekler: ['Hayır', 'Yarı zamanlı', 'Tam zamanlı'] },
      { id: 'not', etiket: 'Danışmanının bilmesini istediğin bir durum', tur: 'uzunMetin' },
    ],
    onayZinciri: [{ ad: 'Akademik Danışman (bilgi alındı)', rol: 'danisman' }],
  }),
  tanim({
    id: 'engelli-destek', ad: 'Engelli Öğrenci Destek Talebi', grup: 'Genel', gizli: true,
    ozet: 'Sınav düzenlemesi, akran desteği, işaret dili tercümanı, materyal ya da sesli betimleme.',
    alanlar: [
      { id: 'destek', etiket: 'Destek türü', tur: 'secim', zorunlu: true, secenekler: ['Sınav düzenlemesi', 'Akran desteği', 'İşaret dili tercümanı', 'Kitap / materyal', 'Sesli betimleme', 'Diğer'] },
      dersler('dersler', 'İlgili dersler', 8, false),
      { id: 'aciklama', etiket: 'İhtiyacını anlat', tur: 'uzunMetin', zorunlu: true },
    ],
    ekler: [{ id: 'rapor', ad: 'Engelli sağlık kurulu raporu', zorunlu: false }],
    onayZinciri: [{ ad: 'Engelli Öğrenci Birimi', rol: 'birim' }],
    dayanak: 'Bu başvuru gizlidir; akademik danışman göremez. Ders veren hocalara yalnızca gereken düzenleme bildirilir.',
  }),
  tanim({
    id: 'kismi-zamanli', ad: 'Kısmi Zamanlı Öğrenci Çalışması', grup: 'Genel',
    ozet: 'Üniversite birimlerinde kısmi zamanlı (öğrenci asistanı) çalışma başvurusu.',
    alanlar: [
      { id: 'tercih', etiket: 'Çalışmak istediğin birim', tur: 'metin', zorunlu: true },
      { id: 'gunler', etiket: 'Uygun olduğun gün ve saatler', tur: 'uzunMetin', zorunlu: true },
      { id: 'iban', etiket: 'IBAN (kendi adına)', tur: 'iban', zorunlu: true },
    ],
    onayZinciri: [{ ad: 'Sağlık, Kültür ve Spor Daire Başkanlığı', rol: 'birim' }],
  }),
  tanim({
    id: 'genel-dilekce', ad: 'Genel Amaçlı Dilekçe', grup: 'Genel',
    ozet: 'Listede karşılığı olmayan her resmî talep (isim değişikliği, ıslak imzalı belge vb.).',
    alanlar: [{ id: 'konu', etiket: 'Konu', tur: 'metin', zorunlu: true }, { id: 'metin', etiket: 'Dilekçe metni', tur: 'uzunMetin', zorunlu: true }],
    ekler: [{ id: 'ek', ad: 'Ek belge', zorunlu: false }],
    onayZinciri: [DANISMAN, BOLUM],
  }),
  tanim({
    id: 'istek-oneri', ad: 'İstek, Öneri ve Şikâyet', grup: 'Genel', yontem: 'harici',
    ozet: 'Kurum geneline yönelik istek, öneri ve şikâyetler SİMER\'e iletilir.',
    hariciUrl: 'https://simer.selcuk.edu.tr',
    hariciNot: 'Danışmanlıkla ilgili bir şikâyetin varsa "Öğrenci Hakları" konusunda gizli talep de açabilirsin.',
  }),
];

export const FORM_GRUPLARI = ['Ders ve kayıt', 'Sınav ve not', 'Kayıt durumu', 'Staj ve değişim', 'Ücret ve belge', 'Genel'] as const;
