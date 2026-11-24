# Selçuk Üniversitesi Öğrenci Dilekçe ve Form Arşivi

- **İndirme tarihi:** 2026-10-01
- **Kaynak:** selcuk.edu.tr birim sayfaları (dosyalar `webadmin.selcuk.edu.tr/uploads` altında), Tıp Fakültesi için Google Docs/Drive, yönetmelik için mevzuat.gov.tr
- **Kapsam:** 260 katalog satırı; **244 dosya indirildi** (210 form, 20 mevzuat, 14 rehber/duyuru) ve 1 sayfa metni. 15 bağlantı indirilemedi (aşağıda).

## Klasör düzeni

```
belgeler/
  README.md       bu dosya
  katalog.csv     her dosya için bir satır (UTF-8 BOM, Excel'de doğru açılır)
  katalog.json    aynı veri + birim_slug, tur (form/rehber/mevzuat), ayni_dosyanin_diger_urlleri
  formlar/<birim-slug>/<KOD> <Temiz Ad>.<uzantı>
  mevzuat/        yönetmelik, yönerge, uygulama esasları/ilkeleri
  rehberler/      ders kayıt rehberi, staj rehberi/SSS/akış diyagramı, duyurular, danışman listeleri, akademik takvim
  metin/<birim-slug | mevzuat | rehberler>/<aynı ad>.md   her dosyanın düz metni
```

Birim slug'ları: `teknoloji`, `teknoloji-bilgisayar-muh`, `ziraat`, `edebiyat`, `aksehir-muhendislik-mimarlik`,
`aksehir-iibf`, `tip`, `sarayonu-myo`, `fen-fakultesi`, `fen-bilimleri-enstitusu`, `erasmus`, `farabi`,
`engelli-ogrenci-birimi`, `sks`. Rehber dosyalarının adı birimle başlar (örn. `Bilgisayar Müh - Staj Rehberi.pdf`).

**Dosya adları:** Kod, birimin kendi form kodudur (TF-ÖİŞL-xx, FRMxx, FORMxx, FF.09, FBE-40). Ziraat formlarının
sıra numarası `ZF-xx` olarak yazıldı. Kodu olmayan formlarda yalnızca ad var. Adlardaki sunucu zaman damgaları,
`(23.09.2021)` ve `(1)` gibi ekler temizlendi. Büyük harfli adlar Türkçe kurala göre baş harfleri büyük yazıldı.
Aynı klasörde aynı adı taşıyan ama içeriği farklı iki dosya varsa ikincisine ` (2)` eklendi.

## Birim başına sayılar (indirilen)

| Birim | Form | Mevzuat | Rehber |
|---|---:|---:|---:|
| Teknoloji Fakültesi (TF-ÖİŞL-01…17) | 17 | | |
| Teknoloji Fak. Bilgisayar Müh. (ders kaydı danışman onay + staj) | 8 | 2 | 5 |
| Teknoloji Fak. EEM (ders kayıt rehberi) | | | 1 |
| Ziraat Fakültesi (01…27) | 27 | | |
| Edebiyat Fakültesi (dilekçe örnekleri + formlar) | 29 | 1 | |
| Akşehir Mühendislik ve Mimarlık Fakültesi | 17 | | |
| Akşehir İİBF (yan menüdeki tüm form sayfaları + duyuru) | 36 | 1 | 5 |
| Tıp Fakültesi (Google Docs, docx olarak alındı) | 23 | | 1 |
| Sarayönü MYO | 24 | | |
| Fen Fakültesi (FF.09 Kayıt Dondurma) | 1 | | |
| Fen Bilimleri Enstitüsü (FBE-40 Danışman Değişikliği) | 1 | | |
| Erasmus Koordinatörlüğü | 15 | | 2 |
| Farabi Değişim Programı | 8 | | |
| Engelli Öğrenci Birimi | 3 | | |
| SKS (kısmi zamanlı öğrenci iş başvurusu) | 1 | | |
| Öğrenci İşleri Daire Bşk. (ÖİDB) | | 15 | 1 sayfa metni |
| mevzuat.gov.tr | | 1 | |
| **Toplam** | **210** | **20** | **14 (+1 md)** |

## Katalog sütunları

| Sütun | Açıklama |
|---|---|
| birim, kod, ad | Birim adı, form kodu, temizlenmiş ad |
| islem_turu | Normalize kategori: ders_kaydi, ekle_birak, kayit_dondurma, mazeret_sinavi, not_itirazi, muafiyet_intibak, uc_ders_ek_sinav, cift_anadal_yandal, yatay_gecis, yaz_okulu, ozel_ogrenci, harc_iade, staj, erasmus_farabi, kayit_silme_ilisik, mezuniyet_diploma, belge_vekalet, kimlik_karti, engelli, sks, genel_dilekce, mevzuat, diger |
| danisman_imzasi | `evet`: form metninde "danışman" geçiyor (imza alanı, "danışmanı" bilgi alanı veya onay satırı olabilir). `hayır`: geçmiyor. `belirsiz`: metin çıkarılamadı. Rehber ve mevzuat satırlarında `-` |
| diger_imzalar | Metinde geçen onay makamları: Bölüm Başkanı, Anabilim Dalı Başkanı, Dekan, YO/MYO/Enstitü Müdürü, Fakülte Sekreteri, Öğrenci İşleri, Öğretim Elemanı/Ders Sorumlusu, Koordinatör, Staj Komisyonu, Kütüphane, Yönetim Kurulu, İşyeri Yetkilisi |
| ekler | İstenen ek belgeler, anahtar kelimeyle bulundu (rapor, dekont, transkript, ders içerikleri, öğrenci belgesi, kimlik fotokopisi, gazete ilanı, IBAN…). Formda "Ek:" satırı varsa tırnak içinde aynen eklendi |
| sure_kurali | Metinde süre geçen ilk 1–2 cümle ("en geç beş iş günü", "en az 30 gün önce"…) |
| dosya_yolu | `belgeler/` köküne göre yol |
| kaynak_sayfa | Linkin bulunduğu sayfa; aynı dosya birden fazla sayfada varsa ` ; ` ile ayrılmış |
| kaynak_url | Dosyanın orijinal bağlantısı |
| durum | `indirildi` / `indirilemedi-<sebep>` / `sayfa-metni` |
| sha256 | Dosya özeti; tekrarları ayıklamak için kullanıldı |

**Önemli:** Kategori, imza, ek ve süre sütunları anahtar kelimeyle otomatik dolduruldu. Yönlendirme için iyi
bir başlangıç ama kesin bilgi değil. Bir karar vermeden önce `metin/` altındaki düz metne bakın.
Toplam **59 formda "danışman" geçiyor**, 149 formda geçmiyor, 2 formun metni çıkarılamadı
(`Öğrenci Toplulukları Formu.docx`, `Rapor Sayfası.docx`; ikisinde de içerik görsel veya metin kutusu olarak duruyor).

## Tekrarların ayıklanması

1. URL normalleştirme: büyük/küçük `contents`, `//`, yüzde kodlaması ve Unicode NFC farkları tek URL sayıldı.
   Örneğin Erasmus'un iki "Belgeler" sayfası ile Sarayönü'ndeki "tıklayınız"/adlı link çiftleri bu adımda birleşti.
2. İçerik özeti (SHA-256): Farklı URL'den gelen aynı dosya bir kez kaydedildi. Diğer URL'ler JSON'daki
   `ayni_dosyanin_diger_urlleri` alanında duruyor. Örneğin ÖİDB'nin Ön Lisans ve Lisans Yönetmeliği kopyası
   mevzuat.gov.tr PDF'iyle aynı çıktı. Teknoloji TF-ÖİŞL-13 Bilgisayar Müh. duyurusunda da var.
3. 0 baytlık ve HTML dönen yanıtlar kaydedilmedi. Katalogda `indirilemedi` olarak işaretlendi.

## Metin çıkarma

- doc/docx: macOS `textutil`
- pdf: `pdftotext -layout`; metin çıkmayan taranmış PDF'lerde `tesseract -l tur` ile OCR yapıldı (md içinde `[OCR ile çıkarıldı]` yazar)
- xls: `xlrd`; xlsx: sharedStrings

## İndirilemeyenler (15 satır)

| Birim | Belge | Sebep |
|---|---|---|
| Engelli Öğrenci Birimi | Akademisyen Bilgilendirme Formu | arsivadmin.selcuk.edu.tr bağlantıyı reddediyor |
| Engelli Öğrenci Birimi | Etkinlik-Eğitim Değerlendirme Formu | aynı |
| Engelli Öğrenci Birimi | Etkinlik ve Eğitim Katılım Formu | aynı |
| Engelli Öğrenci Birimi | İşaret Dili Tercümanı Talep Formu | aynı |
| Engelli Öğrenci Birimi | Kitap Talep Formu | aynı |
| Erasmus | Sample Letter of Invitation (Internship) | arsivadmin bağlantı yok |
| Erasmus | Learning Agreement for Traineeships Guidelines | arsivadmin bağlantı yok |
| Erasmus | Staj Kodları (Kodlar.pdf), 2 bağlantı | biri 404, diğeri arsivadmin |
| Erasmus | Ek Hibe Talep Formu (2 bağlantı), Feragat Dilekçesi, Yurt Dilekçesi | arsivadmin bağlantı yok, **ama aynı formlar webadmin kopyasından indirildi** |
| Erasmus | Europass CV Template (eea.europa.eu) | HTML sayfa dönüyor, **Selçuk kopyası indirildi** |
| Akşehir İİBF | Öğrenci Danışmanlığı Yönergesi (yan menü linki) | 404, **ÖİDB kopyası `mevzuat/` altında** |

Tamamen eksik kalan belge sayısı 9: Engelli Birimi'nin 5 formu ile Erasmus'un 4 belgesi (davet mektubu örneği, LA traineeship
rehberi ve iki bağlantılı staj kodları). arsivadmin.selcuk.edu.tr tekrar açılınca katalogdaki `kaynak_url` ile yeniden denenebilir.

## Notlar ve kapsam dışı kalanlar

- **Kayıp diploma (ÖİDB):** "İkinci Kez Düzenlenen Diploma" sayfasında indirilebilir form yok. Sayfa metni
  `rehberler/ÖİDB - İkinci Kez Düzenlenen Diploma (Kayıp Diploma Süreci).md` olarak kaydedildi: dilekçe, gazete
  ilanı, kimlik fotokopisi ve 2000 TL dekont isteniyor, başvuru mezun olunan birime yapılıyor. Fakültelerin kendi
  kayıp diploma dilekçeleri `mezuniyet_diploma` kategorisinde.
- **Enstitü:** Fen Bilimleri Enstitüsü "Genel Formlar" sayfasından yalnızca istenen **FBE-40 Danışman Değişikliği**
  formu alındı. Aynı sayfadaki diğer 20'yi aşkın lisansüstü formu (kayıt dondurma, kayıt sildirme, intibak vb.) alınmadı.
- **Personel/idari formlar:** Taranan sayfalarda öğrenci dışı formlar da vardı. "Hepsini indir" talimatı gereği
  bunlar da indirildi ve `diger` kategorisine kondu: Akşehir İİBF'de sınav yoklama tutanağı, sınav evrakı teslim,
  ders telafi, bilimsel etik ve proje öneri; Sarayönü'nde görev süresi uzatma, izin formu, etkinlik talebi ve bina
  kullanım izni; Edebiyat'ta sonuç yazma listeleri, sınav evrakı tutanağı ve okutulacak dersler şablonu.
- **ÖİDB mevzuatı:** Lisans öğrencisini doğrudan ilgilendiren yönetmelik, yönerge ve uygulama esasları alındı.
  Fakülteye özel yönetmelikler (Tıp, Diş, Hukuk, Veteriner vb.), lisansüstü mevzuat, burs ve disiplin alınmadı.
- **Muafiyet ve İntibak Yönergesi:** İki sürümü var ve içerikleri farklı: Edebiyat kopyası (17.08.2026) ile ÖİDB
  kopyası. İkisi de `mevzuat/` altında.
- Tıp Fakültesi'ndeki "Öğretim Elemanlarının Vermiş Oldukları Dersler" Drive dosyası bir liste olduğu için rehberlere kondu.

## Ek dosyalar

- `../arastirma/Selcuk Danismanlik Dijital Bosluk Listesi.md`: kâğıtta kalan 35 işlem ve 12 yapısal boşluk
- `../arastirma/API ve Tek Kaynak Haritasi.md`: BİDB API envanteri, tek kaynak haritası, API talep listesi taslağı
