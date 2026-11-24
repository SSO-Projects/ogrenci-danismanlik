Arşiv `/Users/yerdekalmazer/belgeler/` altında kuruldu. 260 satırlık katalogda 244 dosya indirildi: 210 form, 20 mevzuat ve 14 rehber. Bunlara ek olarak ÖİDB'nin kayıp diploma sayfasının metni de kaydedildi. 15 bağlantı indirilemedi. Bunların 6'sında aynı belge başka bir bağlantıdan zaten indirilmiş durumda, tamamen eksik kalan belge sayısı 9.

**Birim başına indirilen dosya (form / mevzuat / rehber):**

| Birim | Form | Mevzuat | Rehber |
|---|---:|---:|---:|
| Teknoloji Fakültesi (TF-ÖİŞL-01…17) | 17 | | |
| Teknoloji Fak. Bilgisayar Müh. | 8 | 2 | 5 |
| Teknoloji Fak. EEM | | | 1 |
| Ziraat (ZF-01…27) | 27 | | |
| Edebiyat | 29 | 1 | |
| Akşehir Müh.-Mim. | 17 | | |
| Akşehir İİBF (yan menüdeki 32 form sayfası + duyuru) | 36 | 1 | 5 |
| Tıp (Google Docs docx olarak indi) | 23 | | 1 |
| Sarayönü MYO | 24 | | |
| Fen Fak. (FF.09) | 1 | | |
| Fen Bilimleri Enstitüsü (FBE-40 Danışman Değişikliği) | 1 | | |
| Erasmus | 15 | | 2 |
| Farabi | 8 | | |
| Engelli Öğrenci Birimi | 3 | | |
| SKS | 1 | | |
| ÖİDB | | 15 | |
| mevzuat.gov.tr | | 1 | |

**Danışman alanı:** 59 formun metninde "danışman" geçiyor, 149 formda geçmiyor. 2 formun metni çıkarılamadı (`Öğrenci Toplulukları Formu.docx`, `Rapor Sayfası.docx`), bunlar "belirsiz" işaretli. "Evet" yalnızca kelimenin geçtiğini gösterir; bazı formlarda bu bir imza satırı değil, sadece "Danışmanı" bilgi alanı. Kategori, imza, ek ve süre sütunları da anahtar kelimeyle otomatik dolduruldu, yönlendirme için yeterli ama kesin değil.

**Hiç indirilemeyenler (9):**
- **Engelli Öğrenci Birimi, 5 form:** Akademisyen Bilgilendirme, Etkinlik-Eğitim Değerlendirme, Etkinlik ve Eğitim Katılım, İşaret Dili Tercümanı Talep, Kitap Talep. Hepsi `arsivadmin.selcuk.edu.tr` üzerinde ve sunucu bağlantıyı reddediyor.
- **Erasmus, 4 belge:**
  - Sample Letter of Invitation: arsivadmin.
  - LA Traineeship Guidelines: arsivadmin.
  - Staj Kodları (Kodlar.pdf), 2 bağlantı: biri 404, diğeri arsivadmin.

Sunucu açılınca katalogdaki `kaynak_url` ile yeniden denenebilir.

**Başka bağlantıdan indirildiği için sorun olmayanlar (6):**
- Ek Hibe (2 bağlantı), Feragat ve Yurt dilekçeleri: arsivadmin kopyaları yerine webadmin kopyaları indi.
- Europass CV: eea.europa.eu linki HTML sayfası dönüyor, yerine Selçuk'un kendi kopyası indi.
- Akşehir İİBF menüsündeki Danışmanlık Yönergesi linki 404; ÖİDB kopyası `mevzuat/` altında var.

**Kapsamla ilgili kararlarım:**
- **Kayıp diploma:** ÖİDB sayfasında indirilebilir form yok. Sayfanın metnini (istenen belgeler ve 2000 TL ücret) `rehberler/` altına .md olarak kaydettim.
- **Enstitü:** Fen Bilimleri Enstitüsü'nden yalnızca istenen danışman değişikliği formunu aldım. Aynı sayfadaki diğer 20'yi aşkın lisansüstü formu almadım.
- **Personel formları:** Taranan sayfalardaki personel/idari formları da ("hepsini" talimatı gereği) indirdim, kategorileri `diger`. Örnekler: sınav yoklama tutanağı, ders telafi, izin formu, görev süresi uzatma.
- **ÖİDB mevzuatı:** Lisans öğrencisini doğrudan ilgilendiren 15 yönetmelik, yönerge ve uygulama esasını ekledim. Fakülteye özel yönetmelikler ile lisansüstü mevzuat dışarıda kaldı.

**Nasıl kuruldu:**
- **Kaynak:** Sayfaları curl ile yeniden taradım ve dosyaları baştan indirdim, eski scratchpad indirmelerini kullanmadım.
- **Tekrarlar:** Önce URL normalleştirmesiyle, sonra SHA-256 ile ayıklandı. Örneğin ÖİDB'nin Ön Lisans ve Lisans Yönetmeliği kopyası mevzuat.gov.tr PDF'iyle birebir aynı çıktı ve bir kez kaydedildi.
- **Bozuk yanıtlar:** 0 baytlık ve HTML dönen yanıtlar kaydedilmedi, katalogda `indirilemedi` olarak işaretlendi.
- **Metin:** Taranmış PDF'lerin metni OCR (tesseract, Türkçe) ile çıkarıldı.

Scratchpad dışında başka bir yerde değişiklik yapılmadı.

Dosyalar `/Users/yerdekalmazer/belgeler/` içinde:
- README.md
- katalog.csv
- katalog.json
- formlar/
- mevzuat/
- rehberler/
- metin/