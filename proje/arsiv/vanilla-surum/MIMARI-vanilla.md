# Öğrenci Danışmanlık Otomasyonu — Mimari ve Kararlar

> Bu belge, projede yapılan **her şeyi ve nedenini** anlatır. İlk aşamada yalnızca **arayüz** yazıldı; backend sonraya bırakıldı. Arayüz, backend'e bağlanacağı güne kadar tarayıcıda çalışan sahte bir backend (mock adaptör) ile tam işlevli çalışır.

---

## 1. Amaç

Öğrencinin yaşadığı her sorunu (ders kaydı, not itirazı, staj, burs, psikolojik destek, yurt, belge, teknik arıza…) **tek bir kapıdan** alıp:

1. doğal dilde yazılan sorunu **doğru kategoriye ve birime** yönlendirmek,
2. öğrenciye **ne kadar sürede** yanıt alacağını, **hangi adımları** izleyeceğini ve **hangi belgeleri** hazırlayacağını göstermek,
3. talebi **uçtan uca takip** edilebilir yapmak (durum, zaman çizelgesi, yazışma),
4. danışmana **önceliklendirilmiş bir kuyruk**, randevu takvimi ve **erken uyarı** listesi vermek.

## 2. Görsel dil — neden Selçuk Üniversitesi?

İstek: selcuk.edu.tr'nin renk tonlarını ve kalıplarını kullanmak. Sitenin kendi `selcuk-colors.css` dosyası incelenip palet **birebir** alındı:

| Token | Değer | Selçuk'taki kullanımı → bizdeki kullanımı |
|---|---|---|
| `--sari` | `#ffc90d` | Header çizgisi, vurgu, butonlar → aynı |
| `--mavi` | `#1c458b` | Ana mavi, linkler, başlıklar → aynı |
| `--mavi-koyu` | `#0d2d5e` | Hover, koyu bantlar → sayfa başlıkları, rakamlar bandı |
| `--lacivert` | `#0a1628` | Sarı buton üstündeki metin → aynı + üst bar |
| `--nav` | `#153165` | Ana sayfa navbarı (`#0e1d3f` + `#1c458b` %50 karışım) → navbar |
| `--footer` | `#0f172a` | Footer → aynı |
| Font | Montserrat | → aynı |

Alınan **kalıplar** (sitenin bileşen yapısından):

- **Üst bar + lacivert navbar + 4px sarı alt çizgi** (`su-navbar`)
- **Hızlı Menü** butonu ve ızgaralı modal (`su-fastmenu-modal`) → bizde konu kategorileri
- **Ana slider**: `01 / 03` sayacı, oklar, noktalar (`main-slider-component`)
- **Duyurular**: iki sütun, **gün + ay tarih kutusu** (`announcements-component`)
- **Rakamlarla** bandı (`selcuk-numbers-component`)
- **Koyu footer**: iletişim kartları + alt telif şeridi
- Bölüm başlıklarının altında kısa **sarı çizgi**

**Bilinçli olarak alınmayanlar:**
- **Logo ve kurum adı.** Başka bir kurumun kimliğini taklit etmemek için Selçuk logosu/adı kullanılmadı. Amblem, sarı sekiz köşeli **Selçuklu yıldızı** motifinden üretildi (`src/components/ikon.js → amblem()`). Kurum adı `src/config.js`'teki `KURUM` nesnesinden gelir; gerçek üniversite adı ve logosu tek yerden takılır.
- **Gradient'ler.** Selçuk sarı/mavi gradient kullanıyor; biz düz renk + çok düşük opaklıkta yıldız deseni (`--desen`) kullandık. Daha sade, yazdırmada ve erişilebilirlikte daha öngörülebilir.

## 3. Teknoloji seçimi — neden framework yok?

**Vanilla HTML + CSS + JavaScript (ES modülleri), derleme adımı yok.**

| Gerekçe | Açıklama |
|---|---|
| Backend henüz belirsiz | React/Next seçmek backend'i (Node, SSR) önceden bağlardı. Düz dosyalar herhangi bir backend'in (Django, .NET, Laravel, Node) statik klasörüne kopyalanıp servis edilebilir. |
| Sıfır kurulum | `npm install` yok, bağımlılık güncellemesi yok, güvenlik açığı taşıyan paket yok. |
| Üniversite BT ortamı | Kurumlar çoğunlukla IIS/Apache arkasında statik dosya barındırır; build pipeline istemez. |
| Okunabilirlik | Her dosya ne yaptığını tek başına anlatır; öğrenci projesi olarak incelemesi kolay. |

Bedeli: HTML `<head>` bölümü 6 sayfada tekrarlanır (6 satır). Kabul edildi; header/footer ise JS ile tek yerden üretilir (bkz. §5.4).

## 4. Klasör yapısı

```
ogrenci-danismanlik/
├── index.html            Ana sayfa (hero + akıllı yönlendirme + hızlı menü + duyurular + rakamlar)
├── talep.html            Talep oluşturma sihirbazı (3 adım)
├── taleplerim.html       Öğrencinin talepleri: liste + detay + yazışma
├── randevu.html          Danışman randevusu (slot takvimi)
├── rehber.html           Rehber + SSS (talep açmadan çözüm)
├── danisman.html         Danışman paneli (kuyruk, randevular, erken uyarı)
├── package.json          Yalnızca iki kısayol: `npm run dev`, `npm test` (bağımlılık yok)
├── tests/
│   └── domain.test.mjs   İş kuralı testleri (node:test)
└── src/
    ├── config.js         Kurum bilgileri + API modu (mock/http) — TEK AYAR NOKTASI
    ├── core/             Framework yerine geçen küçük yardımcılar (UI'dan bağımsız)
    │   ├── dom.js        html`` şablonu (otomatik XSS kaçışı), $, ciz, parametre
    │   ├── format.js     Türkçe tarih/saat/sayı biçimleri
    │   └── metin.js      Türkçe normalleştirme (İ/ı, ş/s… eşitleme)
    ├── domain/           SAF iş kuralları — DOM, ağ, depo bilmez
    │   ├── yonlendirme.js  Serbest metin → kategori eşleştirme + acil durum tespiti
    │   ├── talep.js        Durumlar, öncelikler, SLA hesabı, hazır yanıtlar
    │   ├── randevu.js      Ofis saatlerinden slot üretimi
    │   └── risk.js         Öğrenci erken uyarı puanı
    ├── data/             Referans veri (backend gelince API'den gelecek)
    │   ├── kategoriler.js  18 danışmanlık konusu: birim, SLA, adımlar, belgeler, anahtar kelimeler
    │   ├── sss.js          Sık sorulan sorular
    │   └── ornek-veri.js   Mock için demo verisi (kurgusal kişiler)
    ├── services/         Veri erişim katmanı
    │   ├── api.js          Tek giriş kapısı + sözleşme kontrolü
    │   └── adapters/
    │       ├── mock.js     localStorage tabanlı sahte backend (ŞU AN AKTİF)
    │       └── http.js     Gerçek REST istemcisi (backend yazılınca)
    ├── components/       Yeniden kullanılan UI parçaları
    │   ├── kabuk.js        Üst bar, navbar, mobil menü, Hızlı Menü, footer, rol kapısı
    │   ├── ikon.js         Satır içi SVG ikon seti + amblem
    │   ├── katman.js       Çekmece ve modal (odak yönetimi, Esc)
    │   ├── geri-bildirim.js Toast, rozetler, boş durum, iskelet, hata kutusu
    │   └── talep-parcalari.js Zaman çizelgesi, yazışma, yanıt formu, bilgi kartı
    ├── pages/            Her HTML sayfasının denetleyicisi (bileşenleri + servisi birleştirir)
    │   └── anasayfa.js, talep.js, taleplerim.js, randevu.js, rehber.js, danisman.js
    └── styles/
        ├── main.css        Tek giriş (@import sırası önemli)
        ├── tokens.css      Renk, ölçü, gölge, desen — tüm tasarım kararları burada
        ├── base.css        Sıfırlama, tipografi, odak halkası, hareket azaltma
        ├── layout.css      Kapsayıcı, header, navbar, sayfa başlığı, bölümler, footer
        ├── components.css  Buton, kart, rozet, form, sekme, tablo, akordeon, çekmece…
        └── pages.css       Sayfaya özgü düzenler
```

## 5. Katmanlar ve bağımlılık kuralı

```
pages  ──►  components  ──►  core
  │              │
  ├──────────►  domain  ──►  core
  │
  └──────────►  services/api  ──►  adapters (mock | http)  ──►  domain, data
```

**Kural: oklar yalnızca bir yöne gider.**

- `domain/` hiçbir şeyi (DOM, fetch, localStorage) bilmez → Node'da test edilebilir, gerekirse **aynen backend'e taşınabilir** (ör. SLA hesabı sunucuda da aynı olmalı).
- `pages/` asla `data/` veya `adapters/` içe aktarmaz; **yalnızca `services/api.js`** kullanır. Böylece backend'e geçişte sayfa kodu değişmez.
- `components/` sayfa durumu tutmaz; veri alıp HTML döndürür.

### 5.1 Servis katmanı — backend'e geçişin anahtarı

`src/services/api.js`:
- `config.js`'teki `API.mod` değerine göre `mock.js` veya `http.js`'i seçer.
- **Sözleşme listesi** (`SOZLESME`) tutar; seçilen adaptörde bir fonksiyon eksikse uygulama açılışta açık bir hata verir. İki adaptörün ayrışması böyle erkenden yakalanır.
- Tüm fonksiyonlar **Promise döndürür** — mock bile 150 ms yapay gecikmeyle çalışır. Neden: yükleme iskeletleri, çift tıklama koruması ve hata akışları şimdiden gerçekçi test edilir; backend geldiğinde "senkron sanılmış" kod kırılmaz.
- Mock, döndürdüğü nesneleri `structuredClone` ile kopyalar; sayfa yanlışlıkla "veritabanını" değiştiremez (gerçek API'deki davranışın aynısı).

### 5.2 Neden localStorage mock?

- Sayfa yenilense bile oluşturulan talepler, mesajlar, randevular **kalır** → demo gerçek bir sistem gibi gezilebilir.
- Demo verisi tarihleri "şimdi"ye göre üretilir; site hangi gün açılırsa açılsın güncel görünür.
- Footer'daki **"Demo verisini sıfırla"** düğmesi (yalnızca mock modunda görünür) başlangıç verisini yeniden üretir.
- localStorage kapalıysa (gizli pencere) bellekte çalışmaya devam eder.

### 5.3 Güvenli HTML üretimi

`core/dom.js` içindeki `html\`\`` etiketli şablonu, içine giren **her değeri otomatik kaçışlar**. Öğrencinin yazdığı `<script>` bir metin olarak görünür, çalışmaz. Bilinçli HTML (ör. SVG ikon) yalnızca `raw()` ile işaretlenerek girer. Bu, framework kullanmadan React'in varsayılan XSS korumasına eşdeğer davranış sağlar.

İki kural:
- `null`/`undefined` boş yazılır; `true`/`false` ise **"true"/"false" metni** olarak yazılır. Böylece `aria-hidden="${kosul}"` gibi öznitelikler doğru çalışır (ilk sürümde `false` boş yazılıyordu ve slider görünmüyordu — test sırasında yakalandı).
- Koşullu içerik her zaman `kosul ? html\`…\` : ''` kalıbıyla yazılır, `kosul && …` ile değil (aksi halde ekrana "false" yazar).

### 5.4 Kabuk (header/footer) neden JS ile?

Build adımı olmadığı için HTML include yok. Header/footer'ı her sayfaya kopyalamak yerine `components/kabuk.js` üretir: menüye bir bağlantı eklemek **tek satır** değişikliktir. Menü role göre değişir (öğrenci / danışman).

## 6. Sayfalar ve verdikleri kararlar

### Ana sayfa (`index.html`)
- **"Sorununu kendi cümlelerinle yaz"** kutusu: öğrenci hangi birimin neye baktığını bilmek zorunda değil. Sonuç panelinde: kategori, birim, yanıt süresi, adımlar, belgeler + "talep oluştur / randevu al / rehberde oku".
- **Alternatifler**: eşleşme yanlışsa diğer olası konular tek tıkla ana sonuca geçer.
- **Acil durum paneli**: "yaşamak istemiyorum", "taciz", "şiddet" gibi ifadelerde sonuçtan önce 112 ve kampüs hatları gösterilir. Neden: bir form sistemi, hayati bir durumda insanı SLA beklemeye bırakmamalı.
- **Self-servis uyarısı**: belge gibi e-Devlet'ten anında alınabilen işlerde "talep açmadan çözebilirsin" notu → danışman yükünü azaltır.
- **Rakamlar bandı**: sabit/uydurma sayı yerine veriden **anlık hesaplanır** ve mock modunda "Demo verisinden" etiketi taşır.
- Slider `prefers-reduced-motion` açıksa kendiliğinden dönmez; fareyle üzerine gelince/odaklanınca durur.

### Talep oluştur (`talep.html`)
- **3 adımlı sihirbaz** (Konu → Ayrıntılar → Özet): uzun tek form yerine her adımda tek karar.
- Ana sayfadan gelen metin (`?q=`) açıklamaya dolar, konu önerilir; `?k=` ile konu seçili gelir.
- **Öncelik otomatik önerilir** (metinde "son gün", "acil" vb. varsa Yüksek); öğrenci elle değiştirirse öneri bir daha üzerine yazmaz.
- **Gizli konular** (PDR, öğrenci hakları) kilitli gizlilikle gelir.
- Gönderilmemiş form **sessionStorage**'da taslak olarak tutulur; yanlışlıkla sayfa yenilense veri kaybolmaz, sekme kapanınca silinir (kişisel veri kalıcı saklanmaz).
- **KVKK onayı** olmadan gönderilemez.
- Ekler: şimdilik yalnızca dosya adı/boyutu tutulur (5 dosya, 10 MB sınırı). Gerçek yükleme backend'le gelecek.

### Taleplerim (`taleplerim.html`)
- Solda Açık/Sonuçlanan sekmeli liste, sağda detay. Seçim URL'de (`?id=`): bağlantı paylaşılabilir, bildirim e-postasından doğrudan açılabilir.
- **"Senden yanıt bekleniyor"** uyarısı; öğrenci yanıt yazınca talep otomatik olarak "İnceleniyor"a döner (top öğrencide kalıp unutulmasın).
- "Sorunum çözüldü" ile öğrenci talebi kendisi kapatabilir.

### Randevu (`randevu.html`)
- Slotlar danışmanın **ofis saatlerinden üretilir** (`domain/randevu.js`), 20 dakikalık; hafta sonu ve geçmiş saatler yok, dolu olanlar üstü çizili.
- Aynı slota iki kişinin aynı anda basması mock'ta da engellenir ("Bu saat az önce doldu").
- Gizli konular randevu konusu listesinde yok (PDR görüşmesi akademik danışmanla yapılmaz).

### Rehber & SSS (`rehber.html`)
- Her konu için birim, süre, adımlar, belgeler; üstte anlık arama (Türkçe karakter duyarsız).
- Neden: talep açılmadan çözülen her soru, danışmanın gerçek sorunlara ayıracağı zamandır.

### Danışman paneli (`danisman.html`)
- **Göstergeler**: açık talep, süresi geçen, 7 gün içindeki randevu, yüksek riskli öğrenci.
- **Kuyruk sıralaması**: önce açıklar, sonra **süresi en yakın olan en üstte** (en eski değil — SLA'yı kaçırmamak için).
- **Çekmece**: yazışma + hazır yanıt şablonları + "gönderince durumu değiştir" + durum güncelle + birime yönlendir + zaman çizelgesi. Sayfadan çıkmadan tek talebi bitirmek için.
- **Gizlilik**: PDR ve öğrenci hakları talepleri akademik danışmanın kuyruğuna **hiç düşmez** (mock'ta `kapsam: 'danisman'` filtresi; backend'de yetki kontrolü olmalı).
- **Öğrenci İzleme (erken uyarı)**: GANO, başarısız ders, devamsızlık, son görüşmeden geçen gün ve açık talep sayısından risk puanı. Neden: "her sorunu çözmek" sorun büyümeden fark etmeyi de gerektirir. Puan yalnızca yönlendirme amaçlıdır, karar vermez.

### Rol anahtarı
Üst bardaki **Öğrenci / Danışman** anahtarı yalnızca demo içindir; gerçek sistemde rol oturumdan (SSO/OBS) gelir. Sayfa yanlış role açılırsa `rolKapisi()` açıklama gösterir — asıl yetki kontrolü **backend'de** yapılmalıdır.

## 7. Akıllı yönlendirme nasıl çalışır?

`domain/yonlendirme.js`, saf ve deterministik:

1. Metin normalleştirilir (`İtirazımı` → `itirazimi`).
2. Her kategorinin anahtar kelimeleri puanlanır: çok kelimeli ifade tam geçerse +3, kelime eşit ya da **ek almış hali** (`itirazimi` ⊃ `itiraz`) +2, kısmi +1.
3. En yüksek 4 kategori döner; puan ≥4 "güçlü", ≥2 "olası" eşleşme.
4. Acil ifade listesi ayrıca taranır.

Neden kural tabanlı (yapay zekâ değil): açıklanabilir, çevrimdışı çalışır, kişisel veri dışarı gitmez, test edilebilir. Aynı fonksiyon imzasıyla ileride bir dil modeli veya backend servisiyle değiştirilebilir; sayfalar etkilenmez.

## 8. Talep yaşam döngüsü

```
Alındı ─► İnceleniyor ─► Birime Yönlendirildi ─► Çözüldü ─► Kapandı
              │  ▲
              ▼  │ (öğrenci yanıt verince otomatik)
     Öğrenci Yanıtı Bekleniyor
```

**SLA (yanıt süresi)**: kategorinin `slaGun` değeri kadar **iş günü** (hafta sonu atlanır). Yüksek öncelikte yarıya iner, acilde 4 saat. Kalan süre < 24 saatse sarı, geçtiyse kırmızı gösterilir.

## 9. Erişilebilirlik

- Tüm renk kombinasyonları WCAG AA kontrastında (Selçuk'un metin tonları zaten buna göre seçilmiş).
- Sarı **odak halkası** her etkileşimli öğede; "İçeriğe atla" bağlantısı.
- Sekmeler `role="tab"`/`aria-selected`, adımlar `aria-current="step"`, slider `aria-roledescription="carousel"`.
- Modal/çekmece: odak içeride tutulur, Esc kapatır, kapanınca odak açan düğmeye döner.
- Toast'lar `aria-live="polite"`; hata mesajları alanlara `aria-describedby` ile bağlı.
- `prefers-reduced-motion`: animasyonlar ve otomatik slider kapanır.
- Tablo satırları klavyeyle (Enter/Space) açılabilir.

## 10. Duyarlı tasarım

Kırılımlar: 1080px (navbar → hamburger çekmece), 980px (iki sütun → tek sütun), 900px (talep listesi/detay alt alta), 520px (arama kutusu dikey). Tablolar yatay kaydırılır; sayfa hiçbir genişlikte yatay taşmaz.

## 11. Çalıştırma ve test

```bash
npm run dev      # = python3 -m http.server 8890  →  http://localhost:8890
npm test         # = node --test  →  domain iş kuralı testleri
```

**Dosyayı çift tıklayarak (`file://`) açmayın**: tarayıcılar ES modüllerini `file://` üzerinden yüklemez. Herhangi bir statik sunucu yeterlidir.

### Yapılan doğrulama (25 Eylül 2026)

- **Birim testleri**: 10/10 geçti (`npm test`).
- **Uçtan uca tarayıcı testi** (başsız Chrome, DevTools protokolüyle): 6 sayfanın hepsi konsol hatası olmadan açıldı; şu akışlar tıklanarak denendi:
  - ana sayfada yönlendirme ("Fizik final notuma itiraz…" → Not ve Sınav İtirazı), acil ifade → acil panel + PDR, Hızlı Menü modalı + Esc ile kapanma;
  - talep sihirbazı: `?q=` ile konunun önseçilmesi, "yarın son gün" → Yüksek öncelik, boş başlık ve KVKK doğrulama hataları, `<script>` içeren başlığın kaçışlanması, talep numarası üretimi;
  - taleplerim: yeni talebin açılması, yanıt yazma, listeden başka talebe geçme;
  - randevu: slot seçimi, `?k=` ile konunun önseçilmesi, randevu oluşturma;
  - rehber: `?k=staj` ile akordeonun açılması, "transkript" araması;
  - danışman: öğrenci rolünde rol kapısı → rol değişimi, göstergeler, kuyruk, çekmecede hazır yanıt + "gönderince durum değiştir", öğrenci izleme ve randevular sekmeleri;
  - 390px mobil genişlikte 5 sayfada yatay taşma yok, hamburger menü çalışıyor.
- Test sırasında bulunup düzeltilen hatalar: `false` özniteliklerin boş yazılması (slider görünmüyordu), mobilde üst bar bağlantılarının gizlenmemesi, 390px'te hamburger düğmesinin ezilmesi.

Testler (`tests/domain.test.mjs`) şunları doğrular: Türkçe normalleştirme, 8 doğal cümlenin doğru kategoriye gitmesi, acil tespiti, öncelik önerisi, SLA'nın hafta sonunu atlaması, gecikme tespiti, talep numarası biçimi, risk düzeyi, slot üretimi ve dolu slot işaretleme.

## 12. Backend'e geçiş planı

1. Aşağıdaki uç noktaları uygulayın (şartname = `src/services/adapters/mock.js`'teki davranış).
2. `src/config.js` → `API.mod = 'http'`, `API.tabanUrl` ayarlayın.
3. Hiçbir sayfa dosyası değişmez.

### API sözleşmesi

| Fonksiyon | Metot ve yol | Not |
|---|---|---|
| `oturum()` | `GET /oturum` | `{ rol, ogrenci, danisman }` — SSO/OBS'den |
| `rolDegistir(rol)` | `POST /oturum/rol` | Yalnızca demo; üretimde kaldırılabilir |
| `kategoriler()` | `GET /kategoriler` | `data/kategoriler.js` yapısı |
| `sss()` | `GET /sss` | |
| `duyurular()` | `GET /duyurular` | `{ id, tur: 'takvim'\|'duyuru', tarih, baslik, ozet }` |
| `talepListele(filtre)` | `GET /talepler?kapsam=&durum=&kategoriId=&arama=` | `kapsam=danisman` gizli talepleri **sunucuda** dışlamalı |
| `talepGetir(id)` | `GET /talepler/:id` | Sahiplik/yetki kontrolü |
| `talepOlustur(girdi)` | `POST /talepler` | Talep no, SLA, birim **sunucuda** hesaplanır |
| `talepMesajEkle(id, {metin})` | `POST /talepler/:id/mesajlar` | Öğrenci yanıtında `yanit-bekleniyor → inceleniyor` |
| `talepDurumGuncelle(id, durum, not)` | `PATCH /talepler/:id/durum` | Geçmişe kayıt düşülür |
| `talepYonlendir(id, birim)` | `POST /talepler/:id/yonlendir` | |
| `randevuSlotlari({gunSayisi})` | `GET /randevular/slotlar` | `{ danisman, gunler: [{ tarih, slotlar: [{ bas, dolu }] }] }` |
| `randevuOlustur(girdi)` | `POST /randevular` | Çakışmada `409` + mesaj |
| `randevuListele({kapsam})` | `GET /randevular?kapsam=` | |
| `randevuIptal(id)` | `POST /randevular/:id/iptal` | |
| `danismanOgrencileri()` | `GET /danisman/ogrenciler` | GANO/AKTS OBS entegrasyonundan |
| `istatistikler()` | `GET /istatistikler` | |

Hata biçimi: HTTP durum kodu + `{ "mesaj": "Kullanıcıya gösterilecek Türkçe metin" }`. `http.js` bu mesajı doğrudan toast'ta gösterir.

### Backend'de mutlaka yapılması gerekenler (arayüz bunları varsayıyor)
- **Yetkilendirme**: öğrenci yalnızca kendi taleplerini görür; gizli kategoriler yalnızca ilgili birimde.
- **Dosya yükleme**: `ekler` şu an yalnızca üst veri; gerçek yükleme + virüs taraması.
- **Bildirim**: durum değişince e-posta/SMS (öğrencinin `iletisim` tercihine göre); danışmanın "Görüşmeye çağır" düğmesi şu an yalnızca arayüzde onay gösteriyor.
- **SLA zamanlayıcısı**: süre dolmadan önce danışmana/birime hatırlatma, dolunca üst birime eskalasyon.
- **Denetim kaydı ve KVKK**: kim hangi talebi ne zaman gördü; saklama süresi sonunda anonimleştirme.
- **OBS entegrasyonu**: öğrenci bilgileri, GANO, devamsızlık — risk puanı için.

## 13. Özelleştirme rehberi

| Ne değişecek? | Nereden? |
|---|---|
| Üniversite adı, telefon, e-posta, adres | `src/config.js → KURUM` |
| Logo | `src/components/ikon.js → amblem()` |
| Renkler, köşe yuvarlaklığı, gölgeler | `src/styles/tokens.css` |
| Konu ekle/çıkar, birim, SLA, adımlar | `src/data/kategoriler.js` (ikon adları `ikon.js`'te) |
| SSS | `src/data/sss.js` |
| Menü bağlantıları | `src/components/kabuk.js → MENU` |
| Acil hatlar | `src/config.js → ACIL_HATLAR` |
| Risk puanı ağırlıkları | `src/domain/risk.js` |
| Hazır yanıtlar | `src/domain/talep.js → YANIT_SABLONLARI` |

## 14. Adlandırma kuralları

- Kod ve CSS sınıfları **Türkçe** (`talepOlustur`, `.hizli-kart`) — alan dili Türkçe olduğu için kavramlar çeviri kaybı olmadan eşleşir; ASCII tutuldu (`ı→i`) ki her editör ve araç sorunsuz çalışsın.
- CSS: BEM benzeri `blok__oge--degisken`.
- Tüm renkler `tokens.css`'te; bileşen CSS'inde çıplak hex değeri yalnızca durum renk çiftlerinde istisnai olarak bulunur.
