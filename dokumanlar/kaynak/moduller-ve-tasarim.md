---
tur: Proje Raporu
baslik: Öğrenci Danışmanlık Otomasyonu: modüller, roller ve tasarım seçenekleri
alt_baslik: Sistemin bugün neleri yaptığı, kimin neyi gördüğü ve arayüz için hazırlanan 20 tasarım. Hangi yönde ilerleyeceğimize sizin önerilerinizle karar vermek istiyorum.
tarih: 2026-10-27
---

# Öğrenci Danışmanlık Otomasyonu: modüller, roller ve tasarım seçenekleri

Öğrencinin dilekçesi, sorusu ve randevusu artık tek bir sistemde; danışmanın bunlarla ilgili işleri de tek bir iş listesinde toplanıyor. Arayüz çalışır durumda ve 32 dijital dilekçe, iki kullanıcı rolü ve dört onay birimiyle baştan sona denenebiliyor.

Arayüz için 20 farklı tasarım hazırladım. Selçuk'a hangisinin uygun olduğuna (ya da hangilerinin birleştirilmesi gerektiğine) sizin önerilerinizle karar vermek istiyorum. Sorularım en sonda.

## Kısaca durum

| Alan | Durum |
|---|---|
| Saha araştırması | 210 form, 20 mevzuat belgesi ve 14 rehber arşivlendi; öğrenciden hâlâ kâğıtla istenen işlemlerin listesi çıkarıldı |
| Arayüz (React + TypeScript) | 17 ekran, çalışıyor; demo hesaplarla denenebilir |
| Sunucu (.NET 10 + veritabanı) | Oturum, konu kataloğu, soru (talep) ve randevu hazır. Dilekçe ve görüşme notları şimdilik yalnızca arayüzde |
| Testler | 68 arayüz testi, 22 sunucu testi |
| Tasarım | 20 tasarım, tek tıkla değiştirilebiliyor |
| Merkezi Giriş ve OBİS bağlantısı | Bekliyor; BİDB ile görüşmek gerekiyor |

Dilekçe ve görüşme notlarında arayüz tarafı tamamlandı, ancak bu kayıtlar henüz sunucuda değil tarayıcıda tutuluyor. Pilot kullanımdan önce sunucu tarafının da yazılması gerekiyor.

## Kullanıcı rolleri

Sistemde öğrenci ve danışman ayrı hesaplarla giriyor; her biri kendi menüsünü ve kendi ana sayfasını görüyor. Kimin hangi rolde olduğu girişten anlaşılıyor, kullanıcı rolünü kendisi seçemiyor.

| Rol | Nasıl girer | Neler yapar | Neleri göremez |
|---|---|---|---|
| **Öğrenci** | Selçuk Merkezi Giriş (demoda hazır hesaplar) | Dilekçe verir, danışmanına soru sorar, randevu alır, işlerinin hangi aşamada olduğunu takip eder, belgelerini görür | Başka öğrencilerin kayıtlarını; danışmanın görüşme notlarını ve kendisi hakkındaki notu |
| **Akademik danışman** | Selçuk Merkezi Giriş | İş kuyruğu, dilekçe onaylama, düzeltmeye iade etme ve reddetme, soru yanıtlama, birime yönlendirme, randevu, görüşme notu, erken uyarı listesi, arşiv ve içe/dışa aktarma | Danışmanı olmadığı öğrencileri; PDR ve öğrenci hakları başvuruları gibi gizli talepleri |
| **Onay birimleri** (Bölüm Başkanlığı, Dekanlık/Müdürlük, Fakülte Yönetim Kurulu, Öğrenci İşleri) | Dilekçelerin onay zincirinde birer adım olarak tanımlı | Danışmandan sonraki onayları verir | Henüz kendilerine ait bir ekran yok |

**Yetki kuralları.** Öğrenci yalnızca kendi kayıtlarını görüyor. Başkasına ait bir kaydın adresi açılmaya çalışılırsa sistem o kaydın var olduğunu bile belli etmiyor. Gizli konulardaki talepler danışmanın kuyruğuna hiç düşmüyor. Oturum kapanınca önceki kullanıcının verisi tarayıcıdan siliniyor.

**Henüz olmayan roller:**

- **Birim yetkilisi.** Bölüm başkanı, FYK raportörü ve öğrenci işleri personeli için onay ekranı.
- **Sistem yöneticisi.** Konuları, SSS'yi, duyuruları ve dilekçe tanımlarını düzenleyen kişi.
- **PDR / gizli talep sorumlusu.** Danışmana düşmeyen gizli taleplerin gideceği kişi.

{{I:giris|Giriş ekranı. Gerçek sistemde tek yol Selçuk Merkezi Giriş; demo sürümde hazır öğrenci ve danışman hesapları var.}}

## Modüller

### Öğrenci modülleri

| Modül | Ne işe yarar |
|---|---|
| Ana sayfa | Üç soruyu cevaplar: senden ne bekleniyor, süreçteki işlerin nerede, yeni bir şey var mı. Danışman kartı, yaklaşan randevu ve akademik takvim de burada |
| Yeni işlem | Tek bir arama kutusu. Öğrenci derdini kendi cümlesiyle yazıyor; sistem ona dilekçe mi vermesi, yoksa danışmana mı sorması gerektiğini söylüyor. Kutu boşken bütün işlemler 14 başlık altında listeleniyor |
| Dijital dilekçe | 32 form. Kimlik, bölüm, sınıf, GANO ve danışman bilgisi sorulmuyor, OBİS'ten geliyor. Belgeler taranarak ekleniyor, yönetmeliğe göre son gün hesaplanıyor, ıslak imzanın yerini onay zinciri alıyor |
| Danışmana soru | 3 adımlı form, 18 konu. Metinden öncelik öneriliyor, KVKK onayı alınıyor; gizli konularda gizlilik ayarı kilitli |
| İşlerim | Dilekçeler ve sorular tek listede: Sıra sende / Süreçte / Sonuçlanan |
| Randevu | Danışmanın ofis saatlerinden boş saatler üretiliyor; aynı saati iki öğrencinin alması engelleniyor |
| Profilim | Kişisel bilgiler ve yüklenen belgeler |
| Rehber ve SSS | Türkçe karakter fark etmeden anında arama |

Her kaydın durumu öğrenciye düz bir cümleyle gösteriliyor: "Düzeltmen gerekiyor", "Bölüm Başkanlığı inceliyor" gibi. Bu cümleyle birlikte, öğrencinin yapması gereken tek bir eylem de yer alıyor. "Onayda" ya da "Yanıt bekleniyor" gibi teknik durum adları öğrenciye hiç gösterilmiyor.

<div class="galeri">{{F:rol-ogrenci-pano|Öğrenci ana sayfası}}{{F:ogr-yeni|Yeni işlem: tek arama kutusu}}{{F:ogr-basvuru|Dijital dilekçe kataloğu}}{{F:ogr-islerim|İşlerim}}</div>

### Danışman modülleri

| Modül | Ne işe yarar |
|---|---|
| İş kuyruğu | Onay bekleyen dilekçeler ve yanıt bekleyen sorular tek listede; son günü en yakın olan en üstte. Dilekçeler toplu onaylanabiliyor. Bir satıra tıklanınca yan panel açılıyor. Sağ sütunda günün randevuları, takip edilecekler ve dikkat isteyen öğrenciler var |
| Öğrencilerim | Danışmanın bütün öğrencileri tek tabloda: sınıf, GANO, AKTS, başarısız ders, devamsızlık, risk puanı, açık işler. CSV olarak indirilebiliyor |
| Öğrenci profili | Bir öğrencinin dilekçeleri, soruları, randevuları ve belgeleri tek sayfada; danışmanın yalnızca kendisinin gördüğü bir not alanı da var |
| Görüşme kayıtları | Kanal, konu, alınan karar, takip tarihi, yönlendirilen birim ve sonucu. Yönergedeki "takip eder, yönlendirir" görevinin kayıt altına alındığı yer |
| Randevular | Günlere göre gruplu randevu listesi |
| Başvuru arşivi | Filtreleme; CSV, JSON ve ekleriyle birlikte ZIP olarak dışa aktarım; toplu içe aktarım; elden ya da e-postayla gelen kâğıt dilekçeyi taranmış haliyle sisteme kaydetme |
| Dilekçe çıktısı | Her başvuru, onay zinciri basılmış ve yazdırılabilir bir resmî dilekçe olarak alınabiliyor. Bu belge kâğıdın yerine EBYS'ye girilebilir |

<div class="galeri">{{F:dan-pano|İş kuyruğu}}{{F:dan-ogrencilerim|Öğrencilerim ve erken uyarı}}{{F:dan-ogrenci-profil|Öğrenci profili}}{{F:dan-arsiv|Başvuru arşivi}}</div>

### Ortak modüller

- **Akıllı yönlendirme.** Serbest metinden doğru konu ve birim bulunuyor. Kurallara dayalı çalıştığı için açıklanabilir ve kişisel veri dışarı çıkmıyor. "Yaşamak istemiyorum" gibi ifadelerde sonuçtan önce 112 ve kampüs acil hatları gösteriliyor.
- **Erişilebilirlik menüsü.** selcuk.edu.tr'deki menünün karşılığı: sesli okuma, yüksek kontrast, disleksi dostu yazı, yazı boyutu ve aralık ayarları. Arayüz WCAG AA kontrast düzeyine uyuyor.
- **Selçuk bağlantıları.** 44 resmî bağlantı. Öğrencinin işini kendisinin halledebileceği durumlarda doğru sisteme (OBİS, UZEM, SKS, Erasmus) yönlendiriyor.
- **Tasarım seçici.** Sağ altta duruyor; 20 tasarım arasında anında geçiş sağlıyor.

## Dijital dilekçe kataloğu

Fakültelerin 210 kâğıt formu tek tek incelendi ve aynı işi gören formlar birleştirildi; sonuçta 32 dijital tanım ortaya çıktı. Hangi dijital tanımın hangi kâğıt formların yerine geçtiği kayıtlı.

| Grup | Sayı | Örnekler |
|---|:---:|---|
| Ders ve kayıt | 8 | Ders kaydı danışman onayı, ekle-bırak, mazeretli kayıt, üst yarıyıldan ders, bölüm dışından ders |
| Sınav ve not | 5 | Mazeret sınavı, maddi hata itirazı, tek / üç ders sınavı, ek sınav, muafiyet ve intibak |
| Kayıt durumu | 6 | Kayıt dondurma, kayıt sildirme, yatay geçiş yazısı, ÇAP / yan dal, özel öğrenci, başka üniversitede yaz okulu |
| Staj ve değişim | 2 | Zorunlu staj, Erasmus / Farabi bölüm onayı |
| Ücret ve belge | 5 | Harç iadesi, diploma kaybı, ilişik kesme, öğrenci belgesi, kimlik kartı |
| Genel | 6 | Danışman değişikliği, Öğrenci Bilgi Formu, engelli öğrenci desteği, kısmi zamanlı çalışma, genel dilekçe, şikâyet |

Her dilekçe, formuna göre tanımlanmış bir onay zincirinden geçiyor. Bir onay adımı dilekçeyi düzeltmeye iade ederse dilekçe öğrenciye dönüyor; öğrenci düzeltip yeniden gönderdiğinde süreç kaldığı yerden devam ediyor.

<figure><svg viewBox="0 0 760 170" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif" font-size="13"><defs><marker id="ok" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#070708"/></marker></defs><rect x="10" y="40" width="120" height="50" rx="8" fill="#f0ede6" stroke="#070708"/><text x="70" y="70" text-anchor="middle">Öğrenci</text><rect x="165" y="40" width="130" height="50" rx="8" fill="#070708"/><text x="230" y="70" text-anchor="middle" fill="#d8b36a" font-weight="600">Danışman</text><rect x="330" y="40" width="130" height="50" rx="8" fill="#f0ede6" stroke="#070708"/><text x="395" y="70" text-anchor="middle">Bölüm Başkanlığı</text><rect x="495" y="40" width="130" height="50" rx="8" fill="#f0ede6" stroke="#070708"/><text x="560" y="64" text-anchor="middle">Fakülte</text><text x="560" y="80" text-anchor="middle">Yönetim Kurulu</text><rect x="660" y="40" width="90" height="50" rx="8" fill="#f0ede6" stroke="#9c7a37"/><text x="705" y="70" text-anchor="middle">Sonuç</text><line x1="130" y1="65" x2="163" y2="65" stroke="#070708" marker-end="url(#ok)"/><line x1="295" y1="65" x2="328" y2="65" stroke="#070708" marker-end="url(#ok)"/><line x1="460" y1="65" x2="493" y2="65" stroke="#070708" marker-end="url(#ok)"/><line x1="625" y1="65" x2="658" y2="65" stroke="#070708" marker-end="url(#ok)"/><path d="M395,90 C395,140 70,140 70,92" fill="none" stroke="#9c7a37" stroke-dasharray="5 4" marker-end="url(#ok)"/><text x="232" y="152" text-anchor="middle" fill="#9c7a37">Düzeltmeye iade: öğrenci düzeltir, kaldığı yerden devam eder</text></svg><figcaption>Örnek onay zinciri (ör. üst yarıyıldan ders alma). Zincir dilekçe türüne göre değişiyor; durumlar: Onayda, Düzeltme, Onaylandı, Reddedildi, Geri çekildi.</figcaption></figure>

## Tasarım kütüphanesi

Tasarımların hepsinde sistem ve sayfalar aynı; değişen yalnızca görünüm. Tasarım, sağ alttaki "Tasarım" düğmesinden anında değiştirilebiliyor ya da adrese `?tasarim=...` eklenerek doğrudan açılabiliyor. Şu an varsayılan tasarım **OBİS**.

Tasarımlar beş farklı menü yerleşimi üzerine kurulu:

| Yerleşim | Görünüm |
|---|---|
| Klasik | Üstte lacivert menü ve sarı çizgi; selcuk.edu.tr'ye en yakın düzen |
| Sol menü | Ekranın solunda sabit bir menü; yönetim paneli hissi verir |
| Yatay sekmeler | Simgeli sekmeler; OBİS kullanan öğrencinin tanıdığı düzen |
| Simge şeridi | Solda dar bir simge şeridi; mobil uygulama hissi verir |
| Hap menü | Üstte ortalanmış, yuvarlak köşeli menü; sade ve ferah |

Ayrıca projenin ilk üç sürümü (25 Eylül, 1 Ekim, 3 Ekim) de karşılaştırma yapılabilsin diye olduğu gibi açılabiliyor.

### Giriş sistemli ilk tasarımlar

| No | Tasarım | Yerleşim | Öne çıkan |
|:---:|---|---|---|
| 1 | Klasik | Klasik | İlk tasarımın üst menüsü ve bandı |
| 2 | Sol menü | Sol menü | Lacivert sol menü |
| 3 | **OBİS** (varsayılan) | Yatay sekmeler | OBİS'teki gibi simgeli sekmeler ve kimlik tablosu |

<div class="galeri">{{F:t-klasik|1. Klasik}}{{F:t-kenar|2. Sol menü}}{{F:t-obis|3. OBİS (varsayılan)}}</div>

### Yeni alternatifler

| No | Tasarım | Yerleşim | Öne çıkan |
|:---:|---|---|---|
| 4 | Sade | Sol menü | Nötr renkler; yoğun ve sessiz, günde saatlerce kullanılacak ekranlar için |
| 5 | Gece | Yatay sekmeler | Koyu tema, lacivert zemin |
| 6 | Modern | Simge şeridi | Yuvarlak kartlar, uygulama hissi |
| 7 | Zarif | Hap menü | Krem zemin, tırnaklı (serifli) başlıklar |
| 8 | Kurumsal | Yatay sekmeler | e-Devlet tadında: köşeli, yoğun, lacivert ve kırmızı |

<div class="galeri">{{F:t-sade|4. Sade}}{{F:t-gece|5. Gece}}{{F:t-modern|6. Modern}}{{F:t-zarif|7. Zarif}}{{F:t-kurumsal|8. Kurumsal}}</div>

### Selçuk sistemlerinden

Öğrencinin zaten her gün kullandığı Selçuk sistemlerinin görünümleri. Amaç, yeni sistemin öğrenciye yabancı gelmemesi.

| No | Tasarım | Yerleşim | Öne çıkan |
|:---:|---|---|---|
| 9 | OBİS aslı | Yatay sekmeler | OBİS'in kendisi: açık mavi bant, Verdana yazı tipi, kutulu sekmeler |
| 10 | Bologna | Klasik | Bologna Bilgi Paketi: koyu arduvaz menü, sarı çizgi |
| 11 | Merkezi Giriş | Sol menü | SELBİS ve Merkezi Giriş: açık gri zemin, beyaz menü |
| 12 | UZEM | Klasik | Uzaktan eğitim (Moodle): beyaz üst menü, mavi vurgu |

<div class="galeri">{{F:t-obis-asil|9. OBİS aslı}}{{F:t-bologna|10. Bologna}}{{F:t-selbis|11. Merkezi Giriş}}{{F:t-uzem|12. UZEM}}</div>

### Başka ürünlerden esinlenenler

Öğrencilerin ve akademisyenlerin iyi tanıdığı ürünlerin tasarım dilinden esinlenildi. Bu ürünlerin logo ya da görsellerinden hiçbiri kullanılmadı; yalnızca renk, yerleşim ve biçim yaklaşımı alındı.

| No | Tasarım | Yerleşim | Öne çıkan |
|:---:|---|---|---|
| 13 | Teams | Simge şeridi | Microsoft Teams / Office 365: gri şerit, mor vurgu |
| 14 | GitHub | Yatay sekmeler | Koyu üst bant, turuncu alt çizgi |
| 15 | Notion | Sol menü | Sıcak beyaz zemin, sade menü, büyük başlıklar |
| 16 | Apple | Hap menü | Buzlu cam üst menü, bol boşluk |
| 17 | Google | Simge şeridi | Material 3 / Classroom: yumuşak mavi |
| 18 | Stripe | Sol menü | Panel düzeni, mor vurgu, ince gölgeli kartlar |
| 19 | Oyunsu | Hap menü | Duolingo tadında: kalın kenarlar, yeşil |
| 20 | Gazete | Klasik | Tırnaklı başlıklar, siyah çizgiler, köşesiz |

<div class="galeri">{{F:t-teams|13. Teams}}{{F:t-github|14. GitHub}}{{F:t-notion|15. Notion}}{{F:t-apple|16. Apple}}{{F:t-material|17. Google}}{{F:t-stripe|18. Stripe}}{{F:t-oyunsu|19. Oyunsu}}{{F:t-gazete|20. Gazete}}</div>

### Önerim

Varsayılan tasarımın **OBİS** (3) olarak kalmasını öneriyorum. Öğrenci yeni bir sistem öğrenmek zorunda kalmıyor, OBİS'te alıştığı sekmeleri görüyor. Buna ek olarak kullanıcıya iki seçenek sunulabilir: göz yormayan **Gece** (5) ve daha yoğun bir görünüm isteyen danışmanlar için **Sade** (4). Diğer tasarımlar karşılaştırma için hazırlandı; seçim yapıldıktan sonra kaldırılabilir.

## Bilgi İşlem'den istenecek API'ler

Sistemin gerçek veriyle çalışması için Bilgi İşlem Daire Başkanlığı'ndan (BİDB) iki şey gerekiyor: Merkezi Giriş için bir uygulama kaydı ve OBİS verisini okumak için bir API. Giriş tarafı hazır, OBİS tarafında ise dışarıya açık bir API yok.

Araştırma 1 ve 2 Ekim 2026'da yalnızca herkese açık kaynaklarla yapıldı; hiçbir sisteme giriş yapılmadı.

| Sistem | Bulgu | Bizim için anlamı |
|---|---|---|
| Merkezi Giriş (SSO) | Standart OpenID Connect ile çalışıyor; rol, birim, öğrenci no ve e-posta bilgilerini veriyor. e-Devlet ile giriş de bunun içinde | Yalnızca bir uygulama (istemci) kaydı yeterli |
| OBİS | Yayımlanmış bir API'si yok; `/api` ve `/swagger` adresleri yanıt vermiyor. OBİS Merkezi Giriş'e de bağlı değil | Danışman ataması, ders kaydı ve transkript için API resmî yazıyla istenmeli |
| SÜMOB (mobil uygulama) | Arka ucunda bildirim gönderme uçları var (`send-by-email` vb.) | Mobil bildirim için yetkili erişim istenebilir |
| SELBİS | Rehber ve akademik takvim metni herkese açık JSON olarak alınabiliyor | Kısa vadede takvim buradan okunabilir |
| EBYS (enVision) | Dış sistemden evrak oluşturma API'si doğrulanamadı | Dilekçe ilk aşamada PDF olarak hazırlanıp EBYS'ye personel tarafından girilir |

Bir danışmanın OBİS'e ekran kazıyarak (HTML ayrıştırarak) bağlanan bir aracı var. Bu, ihtiyacın gerçek olduğunu gösteriyor; ancak şifre ve CAPTCHA gerektirdiği ve OBİS her değiştiğinde bozulacağı için ürün için uygun bir yöntem değil.

**İlke:** Bir veri yalnızca kendi kaynak sisteminde girilir. Bu sistem OBİS verisini okur, değiştirmez. Örneğin danışman ataması OBİS'te yapılır, burada ikinci kez girilmez. Bu sistemde yalnızca OBİS'te karşılığı olmayan kayıtlar tutulur: soru, randevu, görüşme notu, yönlendirme ve dilekçe taslağı.

### Okuma talepleri

| # | İstenen | Alanlar | Sıklık | Ne için |
|---|---|---|---|---|
| R0 | Merkezi Giriş istemci kaydı (`DanismanlikApp`) | Giriş akışı authorization code + PKCE; `openid profile Roles RegistrationNumber Email BirimKod AltBirimKod OgrenciTipi`; sunucu için client credentials | Bir kez | Demo hesapların yerine gerçek giriş |
| R1 | `GET /danismanlar/{sicil}/ogrenciler` | Öğrenci no, ad, program, sınıf, statü | Günde 1 ve istek anında | Danışan listesi; kim kimin kaydını görür |
| R2 | `GET /ogrenciler/{no}/ozet` | GANO, toplam ve dönem AKTS, yarıyıl, statü | İstek anında | Profil, erken uyarı, GANO koşulları |
| R3 | `GET /ogrenciler/{no}/transkript` | Ders kodu, dönem, harf notu, AKTS, tekrar bilgisi | İstek anında | Not yükseltme, muafiyet, mezuniyet denetimi |
| R4 | `GET /ogrenciler/{no}/ders-kaydi?donem=` | Dersler, onay durumu, kilit, en fazla AKTS | Kayıt döneminde 15 dakikada bir | Ekle-bırak, çakışan ders |
| R5 | `GET /programlar/{kod}/mufredat?giris_yili=` | Ders, yarıyıl, AKTS, zorunlu/seçmeli, ön koşul | Haftada 1 | Ders seçimi uyarıları |
| R6 | `GET /akademik-takvim?yil=` | Kayıt, ekle-bırak, mazeretli kayıt ve sınav tarihleri | Günde 1 | Son gün hesabı ve hatırlatma |
| R7 | Değişiklik bildirimi (webhook) | Danışman ve statü değişiklikleri (dondurma, izin, değişim) | Olay anında | Listeyi gecelik eşitlemeyi beklemeden güncel tutmak |

Uç adları öneridir; BİDB'nin kendi yapısına göre değişebilir. Önemli olan alanlar ve sıklık.

### Yazma ve altyapı talepleri

| # | Talep | Not |
|---|---|---|
| W1 | Ders kaydı onayının OBİS'e yazılması | OBİS'in öğrenci kilitleme mekanizmasına dokunduğu için ilk aşamada istenmiyor; danışman OBİS'teki ilgili sayfaya yönlendirilir |
| W2 | EBYS'de dilekçe/evrak oluşturma | enVision tedarikçisiyle yapılacak bir iş; ilk aşamada PDF dilekçe |
| W3 | SÜMOB bildirim uçlarına yetkili erişim | Mobil uygulamaya bildirim |
| W4 | E-posta gönderimi için SMTP relay (noreply) | Durum değişikliği ve son gün hatırlatmaları |

**KVKK dayanağı:** m.5/2-ç (yönetmelikteki danışmanlık görevi) ve m.5/2-e. Veri en aza indirilir: yalnızca danışmanın kendi öğrencileri, alan bazında yetki ve her erişimin kaydı.

**Muhatap:** BİDB Yazılım ve Otomasyon Şube Müdürlüğü (bim@selcuk.edu.tr). Bu bilgi 2023 tarihli BİDB İç Değerlendirme Raporu'ndan alındı, güncelliği doğrulanmalı. Sitede web servis talep formu bulunmadığı için talebin Rektörlük üzerinden EBYS yazısıyla yapılması gerekiyor.

## Eksikler ve sıradaki adımlar

1. **Dilekçe ve görüşme kayıtlarının sunucu tarafı.** Arayüz hazır; veritabanı ve uç noktaların yazılması gerekiyor.
2. **Selçuk Merkezi Giriş (SSO).** Demo hesapların yerine geçecek. BİDB'den istemci kaydı (R0) gerekiyor.
3. **OBİS bağlantısı.** Öğrenci bilgileri, GANO ve devamsızlık şu an örnek veriden geliyor. BİDB'den okuma API'si (R1–R7) gerekiyor.
4. **Dosya yükleme.** Şu an ekin yalnızca adı tutuluyor; boyut ve tür kontrolü ile güvenli depolama eklenecek.
5. **Bildirim.** Durum değiştiğinde e-posta gönderilmesi; son gün yaklaşırken hatırlatma.
6. **Birim yetkilisi ve yönetici ekranları.**
7. **KVKK denetim kaydı.** Kimin hangi kaydı ne zaman gördüğünün tutulması; saklama süresi dolunca kayıtların anonimleştirilmesi.
8. **Logo izni.** Resmî logo kullanılıyor; yayına çıkmadan önce Kurumsal İletişim'in onayı gerekiyor.

## Görüşünüzü almak istediklerim

1. **Tasarım.** 20 tasarımdan hangileri Selçuk'a uygun? Seçenekleri ikiye ya da üçe indirmek istiyorum.
2. **Tek tasarım mı, seçenek mi?** Kullanıcı açık ve koyu tema arasında kendisi seçebilsin mi, yoksa herkes tek bir kurumsal görünüm mü görsün?
3. **Birim yetkilileri.** Bölüm başkanlığı, FYK ve öğrenci işleri onaylarını bu sistem üzerinden mi versin, yoksa danışman onayından sonra süreç EBYS'de mi devam etsin?
4. **Pilot kapsamı.** 32 dilekçeden pilot uygulamada hangi beşiyle başlayalım? Pilot için Bilgisayar Mühendisliği uygun olur mu?
5. **BİDB.** Yukarıdaki API talep listesini Rektörlük üzerinden resmî yazıyla mı iletelim, yoksa önce BİDB ile yüz yüze bir görüşme mi yapalım? Bu talebi bölüm üzerinden sizin iletmeniz mümkün mü?
6. **Gizli talepler.** PDR ve öğrenci hakları talepleri kime düşmeli?

Sistemi demo hesaplarla birlikte inceleyebileceğimiz kısa bir görüşme ayarlayabilirsek, bu soruları ekran başında birlikte netleştirmek isterim.
