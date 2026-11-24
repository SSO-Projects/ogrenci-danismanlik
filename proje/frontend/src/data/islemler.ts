// Araştırmada bulunan bütün öğrenci işlemleri, öğrencinin derdine göre gruplanmış hâli.
// Kaynak: belgeler/katalog.json (fakülte form arşivleri), arastirma/ Dijital Boşluk Listesi
// ve danışmana sorulan konular (kategoriler.ts). Her işlem öğrenciyi tek bir yere götürür:
//   form   → bu sistemdeki dijital dilekçe (/basvuru/:id)
//   talep  → danışmana soru, konu seçili (/talep?k=…)
//   sayfa  → uygulama içi sayfa (randevu)
//   harici → işlemin zaten dijital yapıldığı resmî sistem
// bugun: işlemin bugün nasıl yürüdüğü (araştırma bulgusu; ihtiyaç analizi belgesinde de kullanılır).

export type IslemHedefi =
  | { tur: 'form'; id: string }
  | { tur: 'talep'; kategori: string }
  | { tur: 'sayfa'; yol: string }
  | { tur: 'harici'; url: string; sistem: string };

export interface Islem {
  ad: string;
  aciklama: string;
  hedef: IslemHedefi;
  bugun: 'kagit' | 'kismi' | 'dijital' | 'sahsen' | 'soru';
}

export interface IslemGrubu {
  id: string;
  ad: string;          // öğrencinin derdi, kendi cümlesiyle
  ornek: string;       // kartta görünen kısa örnekler
  ikon: string;
  islemler: Islem[];
}

const form = (id: string): IslemHedefi => ({ tur: 'form', id });
const talep = (kategori: string): IslemHedefi => ({ tur: 'talep', kategori });

export const ISLEM_GRUPLARI: IslemGrubu[] = [
  {
    id: 'ders', ad: 'Derslerimi seçmek, eklemek ya da bırakmak', ornek: 'Ders kaydı, ekle-bırak, üst yarıyıldan ders', ikon: 'kitap',
    islemler: [
      { ad: 'Ders kaydı ve danışman onayı', aciklama: 'Kayıt OBİS\'te; danışman onayı hem OBİS\'te hem yazılı belgeyle verilir.', hedef: form('ders-kaydi-onay'), bugun: 'kismi' },
      { ad: 'Ders ekleme / bırakma', aciklama: 'Ekle-bırak haftasında ya da süre dışında ders değişikliği.', hedef: form('ekle-birak'), bugun: 'kagit' },
      { ad: 'Mazeretli ders kaydı', aciklama: 'Kayıt haftasını mazeretle kaçırdıysan.', hedef: form('mazeretli-kayit'), bugun: 'kagit' },
      { ad: 'Üst yarıyıldan ders alma', aciklama: 'GANO en az 3,00 ise danışman görüşüyle.', hedef: form('ust-yariyil'), bugun: 'kagit' },
      { ad: 'Çakışan ders alma', aciklama: 'Saatleri çakışan iki derse birlikte kayıt.', hedef: form('cakisan-ders'), bugun: 'kagit' },
      { ad: 'Bölüm dışından ders alma', aciklama: 'Başka bölümün dersini seçmeli olarak almak.', hedef: form('bolum-disi-ders'), bugun: 'kagit' },
      { ad: 'Not yükseltmek için ders tekrarı', aciklama: 'Geçtiğin bir dersi notunu yükseltmek için yeniden almak.', hedef: form('not-yukseltme'), bugun: 'kagit' },
      { ad: 'Seçmeli ders değişikliği ya da hangi dersi almalıyım', aciklama: 'Ders seçimi, kontenjan ve ön koşul soruları.', hedef: talep('ders-kaydi'), bugun: 'soru' },
    ],
  },
  {
    id: 'sinav', ad: 'Sınava giremedim, notuma itirazım var', ornek: 'Mazeret sınavı, not itirazı, devamsızlık', ikon: 'pano',
    islemler: [
      { ad: 'Mazeret sınavı', aciklama: 'Rapor ya da mazeretle giremediğin ara sınav için; 5 iş günü içinde.', hedef: form('mazeret-sinavi'), bugun: 'kagit' },
      { ad: 'Sınav sonucuna itiraz (maddi hata)', aciklama: 'İlan edilen notta hesap ya da okuma hatası; 5 iş günü içinde.', hedef: form('not-itirazi'), bugun: 'kagit' },
      { ad: 'Tek ders / üç ders sınavı', aciklama: 'Mezuniyete az ders kaldıysa.', hedef: form('uc-ders'), bugun: 'kagit' },
      { ad: 'Ek sınav (azami süre sonu)', aciklama: 'Azami öğrenim süresi dolduysa ek sınav hakkı.', hedef: form('ek-sinav'), bugun: 'kagit' },
      { ad: 'Devam durumu düzeltme', aciklama: 'Devamsızlık kaydında hata varsa.', hedef: form('devamsizlik-duzeltme'), bugun: 'kagit' },
      { ad: 'Devamsızlık, rapor ve mazeret soruları', aciklama: 'Raporum sayılır mı, devamsızlıktan kalır mıyım?', hedef: talep('devamsizlik'), bugun: 'soru' },
      { ad: 'Not ve sınav hakkında soru', aciklama: 'Sınav kuralları, bütünleme, harf notu.', hedef: talep('not-itiraz'), bugun: 'soru' },
    ],
  },
  {
    id: 'saydirma', ad: 'Başka yerde aldığım dersleri saydırmak', ornek: 'Muafiyet, yaz okulu, özel öğrenci', ikon: 'katman',
    islemler: [
      { ad: 'Ders muafiyeti ve intibak', aciklama: 'Önceki okulunda aldığın derslerin sayılması; ilk 3 hafta içinde.', hedef: form('muafiyet'), bugun: 'kagit' },
      { ad: 'Başka üniversitede yaz okulu', aciklama: 'Selçuk\'ta yaz okulu yok; başka üniversitede alacağın derslerin onayı.', hedef: form('yaz-okulu'), bugun: 'kagit' },
      { ad: 'Özel öğrenci olarak başka üniversitede ders', aciklama: 'Bir dönem başka üniversitede ders alıp saydırmak.', hedef: form('ozel-ogrenci'), bugun: 'kagit' },
      { ad: 'Muafiyet ve intibak soruları', aciklama: 'Hangi dersim sayılır, hangi belgeler gerekir?', hedef: talep('muafiyet'), bugun: 'soru' },
    ],
  },
  {
    id: 'program', ad: 'Bölüm değiştirmek ya da ikinci program', ornek: 'Yatay geçiş, çift ana dal, yan dal', ikon: 'donus',
    islemler: [
      { ad: 'Yatay geçiş başvurusu', aciklama: 'Başvuru üniversitenin yatay geçiş otomasyonunda yapılır.', hedef: { tur: 'harici', url: 'https://yataygecis.selcuk.edu.tr/', sistem: 'Yatay Geçiş Otomasyonu' }, bugun: 'dijital' },
      { ad: 'Yatay geçişe engel yoktur yazısı', aciklama: 'Başka üniversiteye geçerken istenen yazı.', hedef: form('yatay-gecis-engel'), bugun: 'kagit' },
      { ad: 'Çift ana dal / yan dal başvurusu', aciklama: 'GANO koşuluyla ikinci program.', hedef: form('cap-yandal'), bugun: 'kagit' },
      { ad: 'Geçiş ve ikinci program soruları', aciklama: 'Koşullar, kontenjan, ders saydırma.', hedef: talep('gecis'), bugun: 'soru' },
    ],
  },
  {
    id: 'degisim', ad: 'Yurt dışına ya da başka üniversiteye değişim', ornek: 'Erasmus, Farabi, Mevlana', ikon: 'kure',
    islemler: [
      { ad: 'Erasmus / Farabi bölüm onayı', aciklama: 'Gideceğin yerde alacağın derslerin bölümce onayı.', hedef: form('degisim-onay'), bugun: 'kagit' },
      { ad: 'Erasmus öğrenim anlaşması (OLA)', aciklama: 'Öğrenim anlaşması Erasmus sisteminde dijital.', hedef: { tur: 'harici', url: 'https://selcuk.edu.tr/birim/index/5473', sistem: 'Erasmus+ Ofisi' }, bugun: 'dijital' },
      { ad: 'Farabi ve Mevlana başvurusu', aciklama: 'Yurt içi ve yurt dışı değişim başvuruları.', hedef: { tur: 'harici', url: 'https://selcuk.edu.tr/birim/index/5463', sistem: 'Farabi Koordinatörlüğü' }, bugun: 'kismi' },
      { ad: 'Hibe sözleşmesi, taahhütname ve diğer belgeler', aciklama: 'Bugün her sayfası ıslak imzalı; sorularını buradan sor.', hedef: talep('degisim'), bugun: 'kagit' },
    ],
  },
  {
    id: 'staj', ad: 'Staj ve iş hayatı', ornek: 'Zorunlu staj, SGK girişi, kısmi zamanlı çalışma', ikon: 'canta',
    islemler: [
      { ad: 'Zorunlu staj başvurusu', aciklama: 'Staj yeri, tarihler ve kabul yazısı.', hedef: form('staj-basvuru'), bugun: 'kagit' },
      { ad: 'SGK girişi ve staj formları', aciklama: 'Sigorta, devam çizelgesi, staj defteri soruları.', hedef: talep('staj'), bugun: 'kagit' },
      { ad: 'İşletmede mesleki eğitim', aciklama: 'İşletmede eğitim kendi sisteminde yürür.', hedef: { tur: 'harici', url: 'https://iye.selcuk.edu.tr', sistem: 'İşletmede Mesleki Eğitim' }, bugun: 'dijital' },
      { ad: 'Kısmi zamanlı öğrenci çalışması', aciklama: 'Üniversite birimlerinde öğrenci asistanlığı.', hedef: form('kismi-zamanli'), bugun: 'kagit' },
      { ad: 'Kariyer ve iş arama', aciklama: 'CV, iş ilanları, kariyer görüşmesi.', hedef: talep('kariyer'), bugun: 'soru' },
    ],
  },
  {
    id: 'ara', ad: 'Okula ara vermek ya da ayrılmak', ornek: 'Kayıt dondurma, kayıt sildirme', ikon: 'saat',
    islemler: [
      { ad: 'Kayıt dondurma', aciklama: 'Sağlık, askerlik ya da ailevi nedenle bir dönem ara.', hedef: form('kayit-dondurma'), bugun: 'kagit' },
      { ad: 'Kendi isteğiyle kayıt sildirme', aciklama: 'Ayrılış otomasyonunda başlar, belgeler elden teslim edilir.', hedef: form('kayit-silme'), bugun: 'kismi' },
      { ad: 'e-Devlet kaydını sildirme', aciklama: 'Kayıt silindikten sonra e-Devlet\'teki öğrencilik kaydının kapatılması.', hedef: form('kayit-silme'), bugun: 'kagit' },
    ],
  },
  {
    id: 'mezuniyet', ad: 'Mezun olmak', ornek: 'İlişik kesme, mezuniyet durumu, diploma', ikon: 'bayrak',
    islemler: [
      { ad: 'Mezuniyet ve ilişik kesme', aciklama: 'Ayrılış otomasyonunda; bazı fakültelerde kâğıt imza formu da sürüyor.', hedef: form('mezuniyet-ilisik'), bugun: 'kismi' },
      { ad: 'Mezuniyet durumum ve eksik derslerim', aciklama: 'AKTS, zorunlu ders ve GANO kontrolü.', hedef: talep('mezuniyet'), bugun: 'soru' },
      { ad: 'Diploma teslimi', aciklama: 'Diploma şahsen ya da noter vekâletiyle alınır.', hedef: talep('mezuniyet'), bugun: 'sahsen' },
      { ad: 'Diploma kaybı (ikinci nüsha)', aciklama: 'Gazete ilanı ve ücret dekontuyla.', hedef: form('kayip-diploma'), bugun: 'kagit' },
    ],
  },
  {
    id: 'belge', ad: 'Belge ya da kimlik kartı lazım', ornek: 'Öğrenci belgesi, transkript, kimlik kartı', ikon: 'dosya',
    islemler: [
      { ad: 'Öğrenci belgesi ve transkript', aciklama: 'Barkodlu belge e-Devlet\'ten anında alınır.', hedef: form('belge-talebi'), bugun: 'dijital' },
      { ad: 'Öğrenci kimlik kartı (kayıp / yenileme)', aciklama: 'Kimlik başvuru sisteminden.', hedef: form('kimlik-karti'), bugun: 'dijital' },
      { ad: 'Islak imzalı belge ya da vekâletle alma', aciklama: 'e-Devlet belgesinin kabul edilmediği durumlar.', hedef: talep('belge'), bugun: 'kagit' },
    ],
  },
  {
    id: 'para', ad: 'Harç, burs ve ödemeler', ornek: 'Harç iadesi, katkı payı, burslar', ikon: 'cuzdan',
    islemler: [
      { ad: 'Harç / katkı payı iadesi', aciklama: 'Fazla ya da yanlış ödenen tutarın iadesi.', hedef: form('harc-iade'), bugun: 'kagit' },
      { ad: 'Harç ve katkı payı ödeme', aciklama: 'Ödeme sistemi üzerinden.', hedef: { tur: 'harici', url: 'https://odeme.selcuk.edu.tr', sistem: 'Ödeme Sistemi' }, bugun: 'dijital' },
      { ad: 'Burslar ve maddi destek', aciklama: 'KYK, YÖK ve üniversite bursları.', hedef: talep('burs'), bugun: 'soru' },
    ],
  },
  {
    id: 'destek', ad: 'Sağlık, engel ya da psikolojik destek', ornek: 'Engelli öğrenci desteği, PDR, sağlık', ikon: 'kalp',
    islemler: [
      { ad: 'Engelli öğrenci destek talebi', aciklama: 'Sınav düzenlemesi, ders materyali, akran desteği. Gizli tutulur.', hedef: form('engelli-destek'), bugun: 'kagit' },
      { ad: 'Psikolojik danışmanlık', aciklama: 'PDR Merkezi\'ne gizli başvuru; danışmanın görmez.', hedef: talep('psikolojik'), bugun: 'soru' },
      { ad: 'Sağlık ve engelsiz kampüs', aciklama: 'Erişilebilirlik, sağlık hizmetleri.', hedef: talep('saglik'), bugun: 'soru' },
    ],
  },
  {
    id: 'danisman', ad: 'Danışmanımla ilgili', ornek: 'Görüşme, bilgi formu, danışman değişikliği', ikon: 'kisi',
    islemler: [
      { ad: 'Danışmanımla yüz yüze görüşmek', aciklama: 'Ofis saatlerinden randevu al.', hedef: { tur: 'sayfa', yol: '/randevu' }, bugun: 'sahsen' },
      { ad: 'Öğrenci bilgi formu', aciklama: 'Danışmanının istediği iletişim ve durum bilgileri.', hedef: form('ogrenci-bilgi'), bugun: 'kagit' },
      { ad: 'Derslerim kötü gidiyor', aciklama: 'Başarı, ders tekrarı ve çalışma planı.', hedef: talep('akademik'), bugun: 'soru' },
      { ad: 'Danışman değişikliği', aciklama: 'Gerekçeyle bölüme yazılı talep.', hedef: form('danisman-degisikligi'), bugun: 'kagit' },
    ],
  },
  {
    id: 'kampus', ad: 'Kampüs yaşamı ve teknik sorunlar', ornek: 'Yurt, kulüpler, OBİS ve e-posta', ikon: 'ev',
    islemler: [
      { ad: 'Yurt ve barınma', aciklama: 'Yurt başvurusu, barınma desteği.', hedef: talep('barinma'), bugun: 'soru' },
      { ad: 'Kulüpler ve sosyal yaşam', aciklama: 'Öğrenci toplulukları ve etkinlikler.', hedef: talep('sosyal'), bugun: 'soru' },
      { ad: 'OBİS, e-posta ve teknik destek', aciklama: 'Şifre, giriş ve sistem sorunları.', hedef: talep('teknik'), bugun: 'soru' },
    ],
  },
  {
    id: 'diger', ad: 'Başka bir konu ya da şikâyet', ornek: 'Genel dilekçe, öneri, öğrenci hakları', ikon: 'terazi',
    islemler: [
      { ad: 'Genel amaçlı dilekçe', aciklama: 'Listede olmayan resmî talepler (ör. isim değişikliği).', hedef: form('genel-dilekce'), bugun: 'kagit' },
      { ad: 'İstek, öneri ve şikâyet', aciklama: 'SİMER üzerinden kayıtlı başvuru.', hedef: form('istek-oneri'), bugun: 'dijital' },
      { ad: 'Öğrenci hakları', aciklama: 'Hak ihlali bildirimi; gizli tutulur.', hedef: talep('hak'), bugun: 'soru' },
    ],
  },
];

export const ISLEM_SAYISI = ISLEM_GRUPLARI.reduce((t, g) => t + g.islemler.length, 0);
