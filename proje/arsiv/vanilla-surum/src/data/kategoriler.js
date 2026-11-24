// Danışmanlık konu kataloğu. Her kategori: hangi birim bakar, kaç iş gününde
// yanıt sözü verilir (slaGun), öğrencinin izleyeceği adımlar, gereken belgeler
// ve akıllı yönlendirmenin eşleştirdiği anahtar kelimeler.
// Backend geldiğinde bu liste GET /kategoriler'den gelecek; sayfalar bu dosyayı
// doğrudan içe aktarmaz, yalnızca servis katmanı kullanır.

export const KATEGORILER = [
  {
    id: 'ders-kaydi', ad: 'Ders Kaydı ve Ders Seçimi', ikon: 'kitap', birim: 'Akademik Danışman', slaGun: 2,
    ozet: 'Kayıt yenileme, ekle-bırak, kontenjan, ön koşul ve danışman onayı sorunları.',
    anahtar: ['ders kaydi', 'kayit yenileme', 'ekle birak', 'kontenjan', 'on kosul', 'danisman onayi', 'ders secimi', 'kayit', 'ders', 'secmeli', 'akts limit', 'ust siniftan', 'kredi limiti'],
    adimlar: [
      'OBS\'de ders seçimini yapıp "Danışman Onayına Gönder" adımını tamamla.',
      'Kontenjan veya ön koşul hatası alırsan ekran görüntüsüyle talep oluştur.',
      'Danışmanın onay ya da ret kararını gerekçesiyle bu sistemden bildirir.',
      'Ekle-bırak haftasında değişiklik gerekirse aynı talebe yanıt yaz.',
    ],
    belgeler: ['OBS hata ekran görüntüsü', 'Güncel transkript (ön koşul sorunlarında)'],
  },
  {
    id: 'not-itiraz', ad: 'Not ve Sınav İtirazı', ikon: 'pano', birim: 'Bölüm Başkanlığı', slaGun: 5,
    ozet: 'Sınav sonucuna itiraz, maddi hata incelemesi, mazeret ve bütünleme sınavları.',
    anahtar: ['not itiraz', 'itiraz', 'sinav', 'notum', 'maddi hata', 'vize', 'final', 'butunleme', 'mazeret sinavi', 'sinav kagidi', 'harf notu', 'yanlis not', 'sinav cakismasi', 'cakisma'],
    adimlar: [
      'Sonuçların ilanından itibaren yönetmelikteki süre içinde (genellikle 5 iş günü) başvur.',
      'Dersin kodunu, sınav türünü ve itiraz gerekçeni açıkça yaz.',
      'Talep bölüm başkanlığına iletilir; sınav kâğıdı maddi hata yönünden incelenir.',
      'Sonuç yazılı olarak bildirilir; not değişirse OBS güncellenir.',
    ],
    belgeler: ['Dersin kodu ve adı', 'Sınav türü (vize / final / bütünleme)'],
  },
  {
    id: 'devamsizlik', ad: 'Devamsızlık ve Mazeret', ikon: 'takvimX', birim: 'Akademik Danışman', slaGun: 3,
    ozet: 'Devamsızlık sınırı, sağlık raporu, mazeretli izin ve kayıt dondurma.',
    anahtar: ['devamsizlik', 'devam', 'yoklama', 'rapor', 'saglik raporu', 'hastane', 'izin', 'mazeret', 'kayit dondurma', 'dondurmak', 'ara vermek', 'devamsizliktan'],
    adimlar: [
      'Raporunu veya mazeret belgeni başlangıç tarihinden itibaren 5 iş günü içinde yükle.',
      'Etkilenen derslerin listesini talebe ekle.',
      'Uzun süreli mazerette kayıt dondurma seçeneği danışmanınla değerlendirilir.',
    ],
    belgeler: ['Sağlık raporu veya resmî mazeret belgesi', 'Etkilenen derslerin listesi'],
  },
  {
    id: 'muafiyet', ad: 'Muafiyet ve İntibak', ikon: 'katman', birim: 'Fakülte Muafiyet ve İntibak Komisyonu', slaGun: 10,
    ozet: 'Önceden alınan derslerden muafiyet, intibak ve AKTS eşdeğerliği.',
    anahtar: ['muafiyet', 'muaf', 'intibak', 'esdegerlik', 'onceki universite', 'ders sayma', 'denklik', 'akts transfer', 'ingilizce muafiyet', 'hazirlik'],
    adimlar: [
      'Kayıt tarihinden itibaren ilan edilen süre içinde başvur.',
      'Onaylı transkript ve ders içeriklerini yükle.',
      'Komisyon dersleri AKTS ve içerik bakımından karşılaştırır.',
      'Karar yönetim kurulu onayından sonra OBS\'ye işlenir.',
    ],
    belgeler: ['Onaylı transkript', 'Onaylı ders içerikleri'],
  },
  {
    id: 'gecis', ad: 'Yatay Geçiş, ÇAP ve Yandal', ikon: 'donus', birim: 'Öğrenci İşleri Daire Başkanlığı', slaGun: 7,
    ozet: 'Kurum içi/dışı yatay geçiş, dikey geçiş, çift anadal ve yandal başvuruları.',
    anahtar: ['yatay gecis', 'dikey gecis', 'cift anadal', 'cap', 'yandal', 'bolum degistirme', 'bolum degis', 'kurum ici gecis', 'ek madde', 'baska bolum'],
    adimlar: [
      'Akademik takvimdeki başvuru dönemini kontrol et.',
      'Not ortalaması ve başarı sıralaması şartını karşıladığını doğrula.',
      'Başvurunu belgeleriyle birlikte süre içinde tamamla.',
    ],
    belgeler: ['Transkript', 'Başarı sıralaması belgesi', 'Disiplin cezası almadığına dair belge'],
  },
  {
    id: 'staj', ad: 'Staj ve İşyeri Eğitimi', ikon: 'canta', birim: 'Bölüm Staj Komisyonu', slaGun: 5,
    ozet: 'Zorunlu staj başvurusu, SGK girişi, staj defteri ve değerlendirme.',
    anahtar: ['staj', 'zorunlu staj', 'staj defteri', 'sgk', 'sigorta', 'isyeri egitimi', 'staj yeri', 'staj kabul', 'staj formu', 'staj degerlendirme'],
    adimlar: [
      'Staj yerinden kabul yazısını al ve staj başvuru formunu doldur.',
      'Başlamadan en az 15 gün önce komisyona teslim et; SGK girişin yapılır.',
      'Staj bitince defterini ve işyeri değerlendirme formunu teslim et.',
    ],
    belgeler: ['Staj kabul yazısı', 'Staj başvuru formu', 'Staj defteri (bitişte)'],
  },
  {
    id: 'burs', ad: 'Burs, Harç ve Katkı Payı', ikon: 'cuzdan', birim: 'Sağlık, Kültür ve Spor Daire Başkanlığı', slaGun: 5,
    ozet: 'Burs başvuruları, kısmi zamanlı çalışma, harç ödeme ve ücret iadesi.',
    anahtar: ['burs', 'kyk', 'harc', 'katki payi', 'ogrenim ucreti', 'kismi zamanli', 'yemek bursu', 'odeme', 'dekont', 'iade', 'ucret', 'maddi', 'para', 'borc'],
    adimlar: [
      'Hangi burs veya ödeme türüyle ilgili olduğunu belirt.',
      'Ödeme sorunlarında dekontu ekle.',
      'Kısmi zamanlı çalışma ve yemek bursu başvuruları dönem başında açılır.',
    ],
    belgeler: ['Dekont (ödeme sorunlarında)', 'Gelir durumu belgesi (burs başvurularında)'],
  },
  {
    id: 'psikolojik', ad: 'Psikolojik Danışmanlık', ikon: 'kalp', birim: 'Psikolojik Danışmanlık ve Rehberlik Merkezi', slaGun: 2, gizli: true,
    ozet: 'Stres, kaygı, uyum ve kişisel konularda gizlilik esaslı destek.',
    anahtar: ['psikolojik', 'stres', 'kaygi', 'anksiyete', 'depresyon', 'mutsuz', 'yalniz', 'uyuyamiyorum', 'motivasyon', 'sinav kaygisi', 'panik', 'kotu hissediyorum', 'terapi', 'psikolog', 'bunalim', 'aile sorunu', 'yas', 'tukenmis'],
    adimlar: [
      'Görüşmeler gizlidir; talebini yalnızca PDR uzmanları görür.',
      'İlk görüşme için uygun saatini yaz, uzman seninle iletişime geçer.',
      'Acil bir durumdaysan beklemeden 112\'yi ara.',
    ],
    belgeler: [],
  },
  {
    id: 'saglik', ad: 'Sağlık ve Engelsiz Kampüs', ikon: 'kalkan', birim: 'Engelsiz Üniversite Birimi', slaGun: 3,
    ozet: 'Engelli öğrenci hakları, sınav düzenlemeleri, erişilebilirlik ve sağlık hizmetleri.',
    anahtar: ['engelli', 'engel', 'erisilebilirlik', 'sinav duzenlemesi', 'ek sure', 'saglik', 'kronik', 'medikososyal', 'revir', 'ilac', 'tekerlekli', 'gorme', 'isitme'],
    adimlar: [
      'İhtiyacın olan düzenlemeyi (ek süre, ayrı salon, materyal vb.) belirt.',
      'Varsa sağlık kurulu raporunu ekle.',
      'Birim ilgili öğretim elemanlarını dönem boyunca bilgilendirir.',
    ],
    belgeler: ['Sağlık kurulu raporu (varsa)'],
  },
  {
    id: 'barinma', ad: 'Barınma ve Yurt', ikon: 'ev', birim: 'Sağlık, Kültür ve Spor Daire Başkanlığı', slaGun: 5,
    ozet: 'Yurt başvurusu, konaklama sorunları ve barınma desteği.',
    anahtar: ['yurt', 'barinma', 'kira', 'oda', 'konaklama', 'ev arkadasi', 'kyk yurdu', 'kalacak yer', 'ev bulamiyorum'],
    adimlar: [
      'Yaşadığın barınma sorununu ve aciliyetini belirt.',
      'Geçici konaklama ihtiyacında SKS birimi ücretsiz seçenekleri paylaşır.',
    ],
    belgeler: [],
  },
  {
    id: 'kariyer', ad: 'Kariyer ve İş Hayatı', ikon: 'kep', birim: 'Kariyer Planlama Merkezi', slaGun: 5,
    ozet: 'CV ve mülakat hazırlığı, iş/staj ilanları, lisansüstü planlama.',
    anahtar: ['kariyer', 'is', 'cv', 'ozgecmis', 'mulakat', 'is basvurusu', 'mezun sonrasi', 'yuksek lisans', 'sertifika', 'linkedin', 'is ilani', 'part time'],
    adimlar: [
      'Hedefini (iş, staj, lisansüstü) ve alanını yaz.',
      'CV incelemesi istiyorsan dosyanı ekle.',
      'Kariyer uzmanıyla birebir görüşme planlanır.',
    ],
    belgeler: ['Güncel CV (varsa)'],
  },
  {
    id: 'degisim', ad: 'Erasmus ve Değişim', ikon: 'kure', birim: 'Dış İlişkiler Ofisi', slaGun: 7,
    ozet: 'Erasmus+, Farabi, Mevlana başvuruları, öğrenim anlaşması ve hibe.',
    anahtar: ['erasmus', 'farabi', 'mevlana', 'degisim', 'yurt disi', 'learning agreement', 'ogrenim anlasmasi', 'hibe', 'yabanci dil sinavi'],
    adimlar: [
      'Başvuru dönemini ve dil sınavı tarihlerini takip et.',
      'Öğrenim anlaşmanı bölüm koordinatörünle hazırla.',
      'Dönüşte ders tanınması için transkriptini teslim et.',
    ],
    belgeler: ['Öğrenim anlaşması', 'Dil yeterlilik belgesi'],
  },
  {
    id: 'mezuniyet', ad: 'Mezuniyet ve Diploma', ikon: 'bayrak', birim: 'Öğrenci İşleri Daire Başkanlığı', slaGun: 5,
    ozet: 'Mezuniyet şartları, tek ders sınavı, azami süre, ilişik kesme ve diploma.',
    anahtar: ['mezuniyet', 'mezun', 'diploma', 'gano', 'tek ders', 'ilisik kesme', 'ilisik', 'azami sure', 'uzatma', 'gecici mezuniyet'],
    adimlar: [
      'Danışmanınla mezuniyet kontrol listesini (AKTS, zorunlu dersler, GANO) gözden geçir.',
      'Eksik kalan tek ders varsa tek ders sınavı başvurusu yap.',
      'İlişik kesme işlemlerini tamamlayıp diplomanı teslim al.',
    ],
    belgeler: ['İlişik kesme formu'],
  },
  {
    id: 'belge', ad: 'Belge Talepleri', ikon: 'dosya', birim: 'Öğrenci İşleri Daire Başkanlığı', slaGun: 2,
    ozet: 'Öğrenci belgesi, transkript, ders içerikleri ve askerlik belgesi.',
    selfServis: 'Öğrenci belgesi ve transkript e-Devlet üzerinden anında alınabilir. Islak imzalı veya onaylı belge gerekiyorsa talep oluştur.',
    anahtar: ['belge', 'ogrenci belgesi', 'transkript', 'ders icerigi', 'askerlik', 'e devlet', 'edevlet', 'imzali', 'onayli'],
    adimlar: [
      'Önce e-Devlet\'te belgenin anında alınıp alınamadığını kontrol et.',
      'Onaylı belge gerekiyorsa türünü ve kaç adet istediğini yaz.',
      'Belge hazır olunca bildirim alırsın.',
    ],
    belgeler: [],
  },
  {
    id: 'teknik', ad: 'OBS, E-posta ve Teknik Destek', ikon: 'ekran', birim: 'Bilgi İşlem Daire Başkanlığı', slaGun: 1,
    ozet: 'OBS girişi, şifre, kurumsal e-posta, uzaktan eğitim ve kampüs ağı.',
    anahtar: ['obs', 'sifre', 'giris yapamiyorum', 'e posta', 'eposta', 'mail', 'uzem', 'lms', 'wifi', 'eduroam', 'sistem hatasi', 'hata', 'teknik', 'sifremi unuttum', 'acilmiyor'],
    adimlar: [
      'Hata mesajının ekran görüntüsünü al.',
      'Hangi cihaz ve tarayıcıdan denediğini yaz.',
      'Şifre sıfırlama bağlantısı kurumsal e-postana gönderilir.',
    ],
    belgeler: ['Hata ekran görüntüsü'],
  },
  {
    id: 'akademik', ad: 'Akademik Başarı ve Ders Tekrarı', ikon: 'grafik', birim: 'Akademik Danışman', slaGun: 3,
    ozet: 'Düşük ortalama, başarısız dersler, ders tekrarı ve çalışma planı.',
    anahtar: ['basarisiz', 'kaldim', 'ders tekrari', 'alttan', 'gano dusuk', 'ortalama', 'akademik uyari', 'sinamali', 'ders calisma', 'not ortalamasi', 'dusuk not', 'geride kaldim'],
    adimlar: [
      'Zorlandığın dersleri ve nedenlerini yaz.',
      'Danışmanınla birlikte bir dönemlik ders yükü ve çalışma planı oluştur.',
      'Gerekirse akran mentorluk veya ders destek programına yönlendirilirsin.',
    ],
    belgeler: ['Güncel transkript'],
  },
  {
    id: 'hak', ad: 'Öğrenci Hakları ve Şikâyet', ikon: 'terazi', birim: 'Öğrenci Hakları Birimi', slaGun: 3, gizli: true,
    ozet: 'Haksızlık, ayrımcılık, taciz, zorbalık ve disiplin süreçleri — gizlilik esaslı.',
    anahtar: ['sikayet', 'hak', 'haksizlik', 'ayrimcilik', 'taciz', 'mobbing', 'disiplin', 'sorusturma', 'etik', 'zorbalik', 'kotu muamele', 'tehdit'],
    adimlar: [
      'Yaşadığın olayı tarih, yer ve kişilerle birlikte yaz.',
      'Başvurun gizli tutulur; kimliğin yalnızca yetkili birimle paylaşılır.',
      'Birim seni bilgilendirerek süreci başlatır.',
    ],
    belgeler: ['Varsa kanıt (ekran görüntüsü, yazışma)'],
  },
  {
    id: 'sosyal', ad: 'Kulüpler ve Sosyal Yaşam', ikon: 'kisiler', birim: 'Öğrenci Toplulukları Koordinatörlüğü', slaGun: 7,
    ozet: 'Topluluklara katılım, etkinlikler, gönüllülük ve kampüse uyum.',
    anahtar: ['kulup', 'topluluk', 'etkinlik', 'spor', 'sosyal', 'gonullu', 'festival', 'uyum', 'yeni ogrenci', 'oryantasyon', 'arkadas'],
    adimlar: [
      'İlgi alanını yaz, sana uygun topluluklar önerilsin.',
      'Kendi topluluğunu kurmak istiyorsan kuruluş dosyası paylaşılır.',
    ],
    belgeler: [],
  },
];
