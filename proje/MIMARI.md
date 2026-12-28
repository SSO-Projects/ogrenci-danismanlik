# Öğrenci Danışmanlık Otomasyonu — Mimari ve Kararlar

> Bu belge, projede yapılan **her şeyi ve nedenini** anlatır.
> **Durum (25 Eylül 2026):** Arayüz **React + TypeScript**, backend **ASP.NET Core (.NET 10) + EF Core + SQLite** ile yazıldı; ikisi birbirine bağlı ve çalışıyor. Arayüz istenirse hâlâ tarayıcıdaki sahte backend (mock) ile de çalışır (`npm run dev`).
> İlk sürüm düz HTML/CSS/JS idi; React'e geçildi ve eski sürüm `arsiv/vanilla-surum/` klasöründe duruyor (silinebilir).

---

## 1. Amaç

Öğrencinin yaşadığı her sorunu (ders kaydı, not itirazı, staj, burs, psikolojik destek, yurt, belge, teknik arıza…) **tek bir kapıdan** alıp:

1. doğal dilde yazılan sorunu **doğru kategoriye ve birime** yönlendirmek,
2. öğrenciye **ne kadar sürede** yanıt alacağını, **hangi adımları** izleyeceğini ve **hangi belgeleri** hazırlayacağını göstermek,
3. talebi **uçtan uca takip** edilebilir yapmak (durum, zaman çizelgesi, yazışma),
4. danışmana **önceliklendirilmiş bir kuyruk**, randevu takvimi ve **erken uyarı** listesi vermek.

## 2. Klasör yapısı (depo)

```
ogrenci-danismanlik/
├── MIMARI.md          ← bu belge
├── frontend/          ← React arayüzü (§4–§11)
├── backend/           ← ASP.NET Core Web API (§12)
└── arsiv/vanilla-surum/  ← ilk düz HTML sürümü (referans; silinebilir)
```

Neden tek depo, iki klasör: arayüz ve API aynı sözleşmeyi paylaşır; bir değişiklik (ör. yeni alan) tek commit'te iki tarafa da girer. Klasörler bağımsız derlenir ve dağıtılır.

## 3. Görsel dil — neden Selçuk Üniversitesi?

İstek: selcuk.edu.tr'nin renk tonlarını ve kalıplarını kullanmak. Sitenin kendi `selcuk-colors.css` dosyası incelenip palet **birebir** alındı (`frontend/src/styles/tokens.css`):

| Token | Değer | Selçuk'taki kullanımı → bizdeki kullanımı |
|---|---|---|
| `--sari` | `#ffc90d` | Header çizgisi, vurgu, butonlar → aynı |
| `--mavi` | `#1c458b` | Ana mavi, linkler, başlıklar → aynı |
| `--mavi-koyu` | `#0d2d5e` | Hover, koyu bantlar → sayfa başlıkları, rakamlar bandı |
| `--lacivert` | `#0a1628` | Sarı buton üstündeki metin → aynı + üst bar |
| `--nav` | `#153165` | Ana sayfa navbarı (`#0e1d3f` + `#1c458b` %50 karışım) → navbar |
| `--footer` | `#0f172a` | Footer → aynı |
| Font | Montserrat | → aynı |

Alınan **kalıplar**: üst bar + lacivert navbar + 4px sarı alt çizgi; **Hızlı Menü** butonu ve ızgaralı modal; `01 / 03` sayaçlı **slider**; **gün + ay tarih kutulu** iki sütun duyurular; **Rakamlarla** bandı; koyu footer; bölüm başlıklarının altında kısa sarı çizgi.

**Bilinçli olarak alınmayanlar:**
- **Logo.** 2 Ekim 2026'dan itibaren Selçuk Üniversitesi'nin resmî logosu kullanılıyor (selcuk.edu.tr/assets'ten alındı, `public/logo/`): geniş ekranda yazılı yatay logo, dar ekranda amblem, favicon olarak amblem. Yayına almadan önce Kurumsal İletişim'den kullanım onayı alınmalı.
- **Kurum adı ve iletişim:** "Selçuk Üniversitesi bağlantılarını getir" isteğiyle kurum adı, rektörlük adresi, santral numaraları ve KEP adresi selcuk.edu.tr footer'ından alınıp `src/config.ts → KURUM`'a yazıldı (bkz. §3.1).
- **Gradient'ler.** Düz renk + çok düşük opaklıkta yıldız deseni (`--desen`) kullanıldı.

### 3.1 Selçuk Üniversitesi bağlantıları

Sistem öğrenciyi yalnızca talep açmaya değil, **işini kendisinin halledebileceği resmî sisteme** de yönlendirmeli. Bu yüzden selcuk.edu.tr'nin ana sayfası, "Öğrenci" ve "Servisler" sayfaları ile idari birimler listesi taranıp bağlantılar toplandı; **44 bağlantının hepsi tek tek açılıp HTTP 200 döndüğü doğrulandı** (25 Eylül 2026). Uydurma adres ya da telefon yok: birimlerin doğrudan hattı bilinmediği için eski sürümdeki örnek "PDR telefonu" kaldırıldı, yerine PDR Merkezi'nin resmî sayfası konuldu.

| Nerede | Ne | Kaynak |
|---|---|---|
| Üst bar | OBİS, Öğrenci E-posta, UZEM, Akademik Takvim + selcuk.edu.tr | `config.ts → OGRENCI_SISTEMLERI` |
| Ana sayfa → "Öğrenci Hizmetleri" | 8 sistem kartı (OBİS, e-posta, uzaktan eğitim/sınav, akademik takvim, yemek, kütüphane, ödeme) + yardım kanalları şeridi (Selçuk Destek, SİMER, duyurular, mevzuat, telefon rehberi) | `OGRENCI_SISTEMLERI`, `DESTEK_KANALLARI` |
| Hızlı Menü | Konuların altında "Selçuk Üniversitesi sistemleri" | `OGRENCI_SISTEMLERI` |
| Duyurular | "Tüm öğrenci duyuruları" → resmî duyuru sayfası | `OGRENCI_DUYURULARI_URL` |
| Acil paneli | 112, kampüs santrali, PDR Merkezi sayfası | `ACIL_HATLAR`, `PDR_URL` |
| **Her konu** (yönlendirme sonucu, rehber, talep yan paneli) | Konuya özel resmî bağlantılar — ör. Burs → SKS, YÖK Bursları, Ödeme, Yemek; Erasmus → Erasmus+, Farabi, Mevlana, Uluslararası İlişkiler; Şikâyet → SİMER, Mevzuat; Teknik → Selçuk Destek, e-posta, Eduroam, UZEM | Katalog verisi (`Kategori.baglantilar`) |
| Rehber yan sütunu | "Resmî kanallar" | `DESTEK_KANALLARI` |
| Footer | Öğrenci sistemleri, 7 birim (Öğrenci İşleri, SKS, PDR, Kariyer, Engelli Öğrenci, Uluslararası İlişkiler, Öğrenci Toplulukları), gerçek adres/santral/KEP, SİMER, sosyal medya, KVKK | `config.ts` |

**Kararlar:**
- **Genel sistemler arayüz yapılandırmasında (`config.ts`), konuya özel bağlantılar katalogda (veritabanında).** Genel bağlantılar kurumun sabit altyapısıdır ve her sayfada lazım; konu bağlantıları ise konuyla birlikte yönetilmeli (yeni konu eklenince bağlantısıyla birlikte eklenir, ileride yönetim ekranından düzenlenir).
- **Tüm dış bağlantılar `DisBaglanti` bileşeninden geçer:** yeni sekmede açılır, `rel="noopener noreferrer"` ile açılan sayfa bizim sekmemize erişemez ve gönderen adresi görmez, ekran okuyucuya "(yeni sekmede açılır)" okunur. Tarayıcı testinde sayfadaki 41 dış bağlantının hepsinde `rel` doğru.
- Bağlantılar zamanla değişebilir (özellikle akademik takvim PDF'i her yıl). Adresler tek yerde toplandığı için güncellemesi kolay; yılda bir kontrol önerilir.

## 4. Teknoloji seçimi ve gerekçeleri

| Seçim | Neden |
|---|---|
| **React 19** | Kullanıcının tercihi. Bileşen modeli; formlar, çekmece, sekmeler gibi durumlu arayüzleri düz JS'e göre çok daha az hata ile yazdırır. |
| **TypeScript** (strict) | Backend C#. API sözleşmesi `domain/tipler.ts`'te tiplendi; C# DTO'ları ile alan alan eşleşir. Yanlış alan adı, eksik fonksiyon, `undefined` erişimi derlemede yakalanır (`noUncheckedIndexedAccess` dahil). İleride .NET'in OpenAPI çıktısından tipler otomatik üretilebilir. |
| **Vite** | Hızlı geliştirme sunucusu, `/api` isteklerini .NET'e vekil (proxy) eden yerleşik ayar, statik `dist/` çıktısı — .NET'in `wwwroot`'una doğrudan kopyalanabilir. Next.js seçilmedi: sunucu tarafı render için Node çalıştırmak gerekir, oysa sunucu .NET. |
| **React Router** | Sayfa adresleri (`/taleplerim/DNS-2026-00041`) paylaşılabilir; bildirim e-postasındaki bağlantı doğrudan talebi açar. |
| **TanStack Query** | .NET'ten gelen **sunucu verisi** için: önbellek, yükleniyor/hata durumları, yeniden deneme, bir talep değişince ilgili listelerin otomatik tazelenmesi. Bunu elle `useEffect` + `useState` ile yazmak hem uzun hem hataya açık. |
| **Düz CSS + token'lar** | Selçuk paleti ve bileşen stilleri ilk sürümde zaten yazılmıştı; aynen taşındı. Tailwind/CSS-in-JS eklemek yeniden yazım demekti ve kazanç yoktu. BEM benzeri sınıf adları çakışmayı önlüyor. |
| **Vitest + Testing Library** | Vite ile aynı yapılandırmayı paylaşır; testler kullanıcının gördüğü metin ve rollerle yazılır. |
| Durum kütüphanesi (Redux, Zustand) **yok** | Gerek yok: sunucu verisi TanStack Query'de, form durumu bileşen içinde (`useReducer`), paylaşılan tek istemci durumu toast (Context). |
| UI kütüphanesi (MUI, Ant) **yok** | Kurumsal Selçuk görünümü birebir istenmişti; hazır kütüphanenin görsel dilini ezmek, sıfırdan yazmaktan daha zahmetli olurdu. |

## 5. Frontend klasör yapısı

```
frontend/
├── index.html              Tek HTML (SPA); font ve favicon
├── vite.config.ts          Dev sunucu (8890), /api → .NET proxy, test ayarı
├── tsconfig.json           strict TS, @/ yol takma adı
├── .env.development        VITE_API_MODU=mock (sahte backend)
├── .env.production         VITE_API_MODU=http (gerçek .NET API)
├── public/amblem.svg       Favicon
└── src/
    ├── main.tsx            Kök: QueryClient + Router + Toast sağlayıcıları
    ├── App.tsx             Yönlendirme tablosu (sayfalar tembel yüklenir)
    ├── config.ts           Kurum bilgileri + API modu
    ├── core/               UI'dan bağımsız yardımcılar
    │   ├── format.ts         Türkçe tarih/saat/sayı
    │   └── metin.ts          Türkçe normalleştirme (İ/ı, ş/s…)
    ├── domain/             SAF iş kuralları — React, ağ, depo bilmez
    │   ├── tipler.ts         ★ API SÖZLEŞMESİ: tüm DTO tipleri + DanismanlikApi arayüzü
    │   ├── yonlendirme.ts    Serbest metin → kategori + acil durum tespiti
    │   ├── talep.ts          Durumlar, öncelikler, SLA, hazır yanıtlar
    │   ├── randevu.ts        Ofis saatlerinden slot üretimi
    │   ├── risk.ts           Öğrenci erken uyarı puanı
    │   └── __tests__/        İş kuralı testleri
    ├── data/               Katalog + demo verisi (yalnızca mock kullanır)
    │   ├── kategoriler.ts    18 konu: birim, SLA, adımlar, belgeler, anahtar kelimeler
    │   ├── sss.ts
    │   └── ornekVeri.ts      Kurgusal öğrenciler, talepler, randevular
    ├── services/           Veri erişimi
    │   ├── api.ts            Adaptör seçimi (derleme anında sabit)
    │   ├── hata.ts           ApiHatasi (durum kodu + alan hataları)
    │   └── adapters/
    │       ├── mock.ts       localStorage tabanlı sahte backend  ← geliştirmede aktif
    │       └── http.ts       ASP.NET Core istemcisi (ProblemDetails)  ← üretimde aktif
    ├── hooks/
    │   ├── sorgular.ts       ★ TanStack Query kancaları: bileşenlerin veriye TEK kapısı
    │   └── useHareketAzalt.ts
    ├── components/         Yeniden kullanılan parçalar
    │   ├── Kabuk.tsx         Üst bar, navbar, mobil menü, Hızlı Menü, footer (+ <Outlet/>)
    │   ├── Sayfa.tsx         Sayfa başlık bandı, rol kapısı
    │   ├── Katman.tsx        Modal ve çekmece (<dialog>)
    │   ├── TalepParcalari.tsx Zaman çizelgesi, yazışma, yanıt formu, bilgi kartı
    │   ├── GeriBildirim.tsx  Rozetler, boş durum, iskelet, hata/not kutusu
    │   ├── Toast.tsx         Bildirim Context'i
    │   └── Ikon.tsx          SVG ikon seti + amblem
    ├── pages/              Rota başına bir bileşen
    │   ├── Anasayfa.tsx, TalepOlustur.tsx, Taleplerim.tsx
    │   ├── Randevu.tsx, Rehber.tsx, DanismanPaneli.tsx, Bulunamadi.tsx
    ├── styles/             tokens → base → layout → components → pages (main.css sırası)
    └── test/               Test kurulumu + uçtan uca kullanıcı akışı testleri
```

## 6. Katmanlar ve bağımlılık kuralı

```
pages ──► components ──► core
  │           │
  ├─────────► hooks/sorgular ──► services/api ──► adapters (mock | http)
  │                                                   │
  └─────────► domain ◄────────────────────────────────┘
```

**Oklar tek yöne gider:**
- `domain/` hiçbir şeyi (React, fetch, localStorage) bilmez → saf fonksiyon, doğrudan test edilir; gerekirse aynen C#'a çevrilir (yönlendirme, SLA, risk).
- **Bileşenler `services/`'i doğrudan çağırmaz**; yalnızca `hooks/sorgular.ts`'teki kancaları kullanır. Önbellek anahtarları ve "neyi değiştirince neyi tazele" kararı tek dosyada kalır.
- `data/` yalnızca mock adaptörü tarafından içe aktarılır. Katalog gerçek sistemde **veritabanında** tutulur ve API'den gelir.

### 6.1 Adaptör deseni — .NET'e geçişin anahtarı

`domain/tipler.ts` içindeki `DanismanlikApi` arayüzü, arayüzün backend'den beklediği **18 fonksiyonu** tanımlar. `mock.ts` ve `http.ts` bu arayüzü uygular; TypeScript biri eksik ya da yanlış imzalıysa **derlemeyi durdurur**.

- Geliştirmede `VITE_API_MODU=mock`: veri tarayıcıda, sayfa yenilense de kalır. Footer'daki **"Demo verisini sıfırla"** yalnızca bu modda görünür.
- Üretimde `VITE_API_MODU=http`: istekler .NET'e gider.
- Seçim `import.meta.env` ile yazıldığı için Vite onu derleme anında sabite çevirir; `package.json → "sideEffects"` bildirimiyle birlikte **üretim paketine mock adaptörü, demo verisi ve kategori kataloğu hiç girmez** (doğrulandı: derleme çıktısında demo adları yok).
- Mock bile her çağrıda 150 ms bekler ve nesneleri kopyalayarak döndürür → yükleniyor durumları, çift tıklama koruması ve "önbellekteki nesneyi yanlışlıkla değiştirme" hataları şimdiden gerçekçi sınanır.

### 6.2 Sunucu durumu (TanStack Query)

- Katalog (kategoriler, SSS, oturum) `staleTime: Infinity` — oturum boyunca bir kez çekilir.
- Diğer veriler 30 sn taze sayılır; pencereye dönülünce tazelenir.
- **Mutasyon sonrası tazeleme** merkezi: bir talep değişince talep listeleri + detay + istatistikler + danışan listesindeki "açık talep" sayısı birlikte yenilenir (`useTalepTazele`). Rol değişince tüm önbellek düşer (her rol farklı veri görür).
- **Yeniden deneme politikası:** 4xx hataları (yetki, bulunamadı, doğrulama) tekrar denenmez; yalnızca ağ/5xx hataları 2 kez denenir.

### 6.3 Form durumu

Talep sihirbazı `useReducer` ile tek bir durum nesnesi tutar; doğrulama (`formuDogrula`) saf fonksiyondur. Gönderilmemiş taslak **sessionStorage**'a yazılır: yanlışlıkla sayfa yenilense veri kaybolmaz, sekme kapanınca silinir (kişisel veri kalıcı saklanmaz).

### 6.4 Modal ve çekmece: yerleşik `<dialog>`

`showModal()` odak tuzağı, Esc ile kapanma, arka planı etkileşime kapatma, üst katman ve kapanınca odağın açan düğmeye dönmesini **tarayıcıdan bedava** verir. İlk sürümde bunlar elle yazılmıştı (≈40 satır odak yönetimi); React sürümünde gerek kalmadı.

### 6.5 Güvenlik (XSS)

React metinleri varsayılan olarak kaçışlar; öğrencinin yazdığı `<script>` ekranda metin olarak görünür. `dangerouslySetInnerHTML` yalnızca bir yerde var: `Ikon.tsx`, kaynak kodda sabit duran SVG yolları için — kullanıcı girdisi oraya ulaşamaz.

## 7. Sayfalar ve verdikleri kararlar

| Rota | Kim | Öne çıkan kararlar |
|---|---|---|
| `/` | herkes | Sorununu **kendi cümlesiyle** yazar → kategori, birim, yanıt süresi, adımlar, belgeler. Yanlışsa **alternatifler**. "Yaşamak istemiyorum", "taciz" gibi ifadelerde sonuçtan önce **112 ve kampüs hatları** (form sistemi hayati durumda insanı SLA beklemeye bırakmamalı). e-Devlet'ten alınabilecek işlerde "talep açmadan çözebilirsin" notu. **Rakamlar** uydurma değil, veriden hesaplanır. |
| `/talep` | öğrenci | 3 adımlı sihirbaz. `?q=` metni açıklamaya dolar ve konu önerilir; `?k=` konuyu seçili getirir. **Öncelik metinden önerilir** ("son gün" → Yüksek); öğrenci elle seçerse öneri artık üzerine yazmaz. Gizli konular (PDR, haklar) kilitli gizlilikle gelir. KVKK onayı zorunlu. Hatalı alana otomatik odak. |
| `/taleplerim/:id?` | öğrenci | Seçim URL'de. "Senden yanıt bekleniyor" uyarısı; öğrenci yanıt yazınca talep otomatik "İnceleniyor"a döner. Gönderim başarısız olursa yazılan metin **silinmez**. |
| `/randevu` | öğrenci | Slotlar ofis saatlerinden; dolu olanlar üstü çizili. Aynı slota eşzamanlı başvuruda 409 → "Bu saat az önce doldu" ve slotlar tazelenir. Gizli konular randevu listesinde yok. |
| `/rehber` | herkes | Konu + SSS, Türkçe karakterden bağımsız anlık arama. Talep açmadan çözülen her soru danışmanın zamanıdır. |
| `/danisman` | danışman | Göstergeler; **süresi en yakın talep en üstte** sıralı kuyruk; çekmecede yazışma + hazır yanıt + "gönderince durumu değiştir" + durum/birim işlemleri; **erken uyarı** listesi (GANO, başarısız ders, devamsızlık, son görüşme, açık talep). PDR ve öğrenci hakları talepleri bu kuyruğa **hiç düşmez**. |
| `*` | herkes | 404 sayfası |

**Rol anahtarı** (üst bar, Öğrenci/Danışman) yalnızca demo içindir; gerçek sistemde rol oturumdan gelir. `RolKapisi` bileşeni yanlış role açıklama gösterir — **asıl yetki kontrolü .NET'te** `[Authorize(Roles = ...)]` ile yapılmalıdır.

## 8. Akıllı yönlendirme

`domain/yonlendirme.ts` — saf ve deterministik:
1. Metin normalleştirilir (`İtirazımı` → `itirazimi`).
2. Her kategorinin anahtar kelimeleri puanlanır: çok kelimeli ifade tam geçerse +3; kelime eşit ya da **ek almış hali** (`itirazimi` ⊃ `itiraz`) +2; kısmi +1.
3. En yüksek 4 kategori döner; puan ≥4 "güçlü", ≥2 "olası".
4. Acil ifade listesi ayrıca taranır.

Neden kural tabanlı: açıklanabilir, çevrimdışı çalışır, kişisel veri dışarı gitmez, test edilebilir. Aynı imzayla ileride bir .NET servisi (`POST /yonlendir`) ya da bir dil modeli koyulabilir.

## 9. Talep yaşam döngüsü ve SLA

```
Alındı ─► İnceleniyor ─► Birime Yönlendirildi ─► Çözüldü ─► Kapandı
              │  ▲
              ▼  │ (öğrenci yanıt verince otomatik)
     Öğrenci Yanıtı Bekleniyor
```

Yanıt süresi = kategorinin `slaGun`'ü kadar **iş günü** (hafta sonu atlanır); Yüksek öncelikte yarıya iner, Acil'de 4 saat. Kalan < 24 saat sarı, geçmişse kırmızı. **Gerçek hesap .NET'te yapılmalı**; arayüzdeki kopya yalnızca özet ekranındaki "tahmini" tarih ve mock içindir.

## 10. Erişilebilirlik

WCAG AA kontrast; sarı odak halkası; "İçeriğe atla"; sekmeler `role="tab"`, adımlar `aria-current="step"`, slider `aria-roledescription="carousel"`; modal/çekmece yerleşik `<dialog>`; toast `aria-live`; hata mesajları alanlara `aria-describedby` ile bağlı ve ilk hatalı alana odak; tablo satırları klavyeyle açılır; `prefers-reduced-motion` açıksa otomatik slider ve sayaç animasyonu kapalı; mobil menü kapalıyken DOM'da hiç yok (ekran okuyucu gizli bir "dialog" görmez).

## 11. Çalıştırma, test, doğrulama

### Gereksinimler
- **Node.js** (26 ile denendi) ve **.NET SDK 10** (10.0.401 ile denendi).
- .NET bu makinede `~/.dotnet` altına Microsoft'un resmî `dotnet-install.sh` betiğiyle, **sudo gerektirmeden** kuruldu; `~/.zshrc`'ye `DOTNET_ROOT`, `PATH` ve telemetri kapatma satırları eklendi. Yeni terminalde `dotnet --version` çalışır.

### Üç çalışma biçimi

| Biçim | Komutlar | Adres | Ne zaman |
|---|---|---|---|
| **Yalnız arayüz (mock)** | `cd frontend && npm run dev` | http://localhost:8890 | Tasarım/arayüz işi; backend gerekmez |
| **Arayüz + gerçek API** | `cd backend && dotnet run --project src/OgrenciDanismanlik.Api` <br> `cd frontend && npm run dev:api` | http://localhost:8890 (API :5270) | Günlük geliştirme; Vite `/api`'yi .NET'e vekil eder, CORS yok |
| **Tek sunucu (yayına en yakın)** | `cd frontend && npm run build:backend` <br> `cd backend && dotnet run --project src/OgrenciDanismanlik.Api` | http://localhost:5270 | React derlemesi .NET'in `wwwroot`'undan sunulur |

```bash
# Testler
cd frontend && npm test        # 26 test (Vitest)
cd backend  && dotnet test     # 21 test (xUnit)

# Katalog (konular, SSS, konu bağlantıları) değişince backend tohumunu güncelle
cd frontend && npm run katalog:aktar

# Veritabanını sıfırlamak (demo verisi yeniden yazılır)
rm backend/src/OgrenciDanismanlik.Api/odm.db*
```

### Yapılan doğrulama (25 Eylül 2026)
- **Selçuk bağlantıları adımı:** 44 bağlantı tek tek HTTP 200; frontend 26/26 (resmî bağlantının doğru adrese, yeni sekmede ve `noopener noreferrer` ile açıldığı test eklendi); backend 21/21 (konu bağlantılarının sırasıyla döndüğü ve tohumun eksik bağlantıyı tamamlayıp elle yapılan değişikliği ezmediği testleri eklendi); **yükseltme yolu gerçek veritabanında denendi** — eski şemalı `odm.db` silinmeden API yeniden başlatıldı, göç uygulandı, 18/18 konuya bağlantılar eklendi, mevcut talepler korundu.

Önceki adımlar:
- **Frontend:** tip kontrolü temiz; **25/25 test** (17 iş kuralı + 8 kullanıcı akışı).
- **Backend:** `-warnaserror` ile uyarısız derleme; **19/19 test**:
  - 10 alan (domain) testi: SLA'nın hafta sonunu atlaması, Yüksek/Acil öncelik, talep no, öğrenci yanıtıyla durumun geri dönmesi, danışman mesajının durumu değiştirmemesi, kapalı talebe mesaj yasağı, gizli kategori, slot üretimi (farklı saat dilimi yazımıyla aynı anın "dolu" sayılması dahil), geçmişe randevu yasağı;
  - 9 HTTP entegrasyon testi (gerçek `Program.cs` + EF Core + SQLite + çerez, her test kendi geçici veritabanıyla): demo oturum, kebab-case enum, `201 Created` + `Location`, Türkçe alan hatalı `400 ProblemDetails`, başkasının talebine `404`, gizli talebin danışman kuyruğunda görünmemesi, aynı slota ikinci randevuda `409`, rol yetkileri (`401`/`403`), tanımsız API adresinde JSON `404`.
- **Elle curl ile:** yukarıdakilere ek olarak geçersiz enum → 400, ofis saati dışı randevu → 400, gizli konuya randevu → 400, tanımsız birime yönlendirme → 400, çıkıştan sonra 401.
- **Gerçek tarayıcı, gerçek API'ye karşı** (başsız Chrome): tüm sayfalar, talep oluşturma → takip, randevu, danışman çekmecesi, rol geçişi, mobil; konsol ve API günlüğü hatasız.
- **Tek sunucu:** `/`, `/taleplerim/DNS-…`, `/danisman` → `index.html`; `/api/v1/kategoriler` → JSON; `/api/v1/yok` → `application/problem+json` 404.

### Bulunup düzeltilen hatalar
Frontend aşaması:
1. **Chrome 153'te `window.scrollTo()` Promise döndürüyor.** `useEffect(() => window.scrollTo(0, 0))` bu Promise'i React'e "temizleme fonksiyonu" olarak veriyordu → sayfa geçişlerinde çökme. Efektler gövdeli yazıldı; test ortamı da Promise döndürür, hata geri gelirse 7 test düşüyor (denendi).
2. Mobil menü kapalıyken DOM'da `role="dialog"` olarak duruyordu → yalnızca açıkken render ediliyor.
3. Üretim paketine mock + demo verisi giriyordu → derleme anı sabiti + `sideEffects`.
4. Rakamlar bandı görünür olmadan 0 gösteriyordu.

Backend aşaması:

5. **EF Core sahip olunan koleksiyonlarda anahtar:** ofis saatleri ve eklerde EF'in ürettiği bileşik anahtar SQLite'ta otomatik artmıyordu (`NOT NULL constraint failed`) → tek sütunlu otomatik artan gölge anahtar. Geçmiş kaydında `Sira` alanını EF "veritabanı üretir" sanıp ilk kayıttaki 0'ı göndermiyordu → `ValueGeneratedNever()`.
6. **Record doğrulama nitelikleri:** `[property: Required]` yazımı MVC'de çalışma anı istisnası veriyordu (500) → nitelikler kurucu parametresine taşındı.
7. **Yalnızca gerçek API'nin yakaladığı arayüz hatası:** danışman panelindeyken öğrenciye geçince React Query tüm sorguları yeniliyor, kapanmak üzere olan panel öğrenci çereziyle istek atıp **403** alıyordu. Mock yetki denetlemediği için görünmüyordu. Rol değişiminde artık yalnızca oturum yenilenir, diğerleri "bayat" işaretlenir. Regresyon testi eklendi; eski kodla testin düştüğü doğrulandı (ilk yazımda test hatayı yakalamıyordu — casus sorgu fonksiyonu yakalandıktan sonra kuruluyordu — düzeltildi).

## 12. Backend (.NET) — mimari ve kararlar

### 12.1 Yapı (Clean Architecture)

```
backend/
├── OgrenciDanismanlik.slnx          .NET 10 çözüm dosyası (yeni XML biçimi)
├── Directory.Build.props            Ortak: net10.0, nullable, uyarılar = hata
├── dotnet-tools.json                Yerel araç: dotnet-ef 10.0.12
├── src/
│   ├── OgrenciDanismanlik.Domain/          Hiçbir pakete bağımlı değil
│   │   ├── Ortak/        Enum'lar, alan hataları (IsKurali/Bulunamadi/Cakisma/Yetki)
│   │   ├── Katalog/      Kategori, Sss, Duyuru
│   │   ├── Kisiler/      Ogrenci, Danisman, OfisSaati
│   │   ├── Talepler/     Talep (zengin varlık), TalepKurallari (SLA, no), TalepSayaci
│   │   └── Randevular/   Randevu, SlotUretici
│   ├── OgrenciDanismanlik.Application/     → Domain
│   │   ├── Soyutlamalar/ IUygulamaVeritabani, IAktifKullanici, KurumAyarlari
│   │   ├── Sozlesme/     DTO'lar (= frontend tipler.ts) + elle eşleme
│   │   ├── Servisler/    Talep, Randevu, Katalog, Oturum, Danışman, İstatistik
│   │   └── Ortak/        Kebab-case enum çözücü, Türkçe metin normalleştirme
│   ├── OgrenciDanismanlik.Infrastructure/  → Application
│   │   ├── Veritabani/   UygulamaDbContext + Gocler/ (EF migration)
│   │   └── Tohum/        kategoriler.json, sss.json (gömülü) + demo verisi
│   └── OgrenciDanismanlik.Api/             → Infrastructure
│       ├── Program.cs    Kompozisyon kökü
│       ├── Altyapi/      Kimlik (çerez/claim), HataIsleyici (→ ProblemDetails)
│       └── Controllers/  Oturum, Katalog, Talepler, Randevular, Danışman
└── tests/OgrenciDanismanlik.Tests/  Domain + HTTP entegrasyon testleri
```

**Bağımlılık yönü:** Api → Infrastructure → Application → Domain. Domain hiçbir şey bilmez; Application veritabanını yalnızca `IUygulamaVeritabani` arayüzünden görür; somut EF Core bağlamı Infrastructure'dadır.

### 12.2 Kararlar ve gerekçeleri

| Karar | Neden |
|---|---|
| **.NET 10 LTS** | Uzun süreli destek (Kasım 2028'e kadar). .NET 11 henüz sürüm adayı. |
| **Controllers** (Minimal API değil) | `[ApiController]` doğrulama hatalarını otomatik ProblemDetails'e çevirir; üniversite BT ekiplerinin en tanıdık olduğu yapı. |
| **Zengin alan modeli** | `Talep`'in durumu yalnızca kendi metotlarıyla değişir (`MesajEkle`, `DurumGuncelle`, `Yonlendir`) ve her değişiklik geçmişe yazılır. `talep.Durum = …` yazılamaz; "geçmişe yazmayı unutmak" yapısal olarak imkânsız. Demo verisi bile bu metotlarla üretilir. |
| **Repository katmanı yok** | Application `DbSet`'leri bir arayüz üzerinden kullanır. Bu ölçekte ayrı repository sınıfları yalnızca tekrar üretirdi. |
| **AutoMapper / MediatR yok** | Az sayıda tip var; elle eşleme hangi alanın API'ye çıktığını kodda açıkça gösterir. Servisler doğrudan çağrılır. |
| **EF Core + SQLite** (geliştirme) | Kurulum gerektirmez, tek dosya. Üretimde SQL Server/PostgreSQL için yalnızca `Infrastructure/DependencyInjection.cs`'teki `UseSqlite` satırı ve bağlantı dizesi değişir; göçler yeniden üretilir. |
| **DateTimeOffset → ikili (long)** | SQLite `DateTimeOffset` üzerinde `ORDER BY`/`>=` yapamaz; ikili saklama sorguları veritabanında tutar. |
| **Enum'lar veritabanında metin** | Tablo okunabilir; enum'a üye eklemek eski kayıtların anlamını kaydırmaz. |
| **Talep numarası: yıllık sayaç + iyimser kilit** | `DNS-2026-00046` biçimi insan için okunur. İki öğrenci aynı anda gönderirse biri eşzamanlılık hatası alır ve yeni numarayla 3 kereye kadar yeniden dener. |
| **Randevu çakışması iki katmanda** | Önce servis kontrol eder (409 + anlaşılır mesaj); aynı milisaniyedeki yarışta `(DanismanId, Bas)` üzerindeki **filtreli benzersiz indeks** (yalnızca onaylılar) son güvencedir. |
| **Slot sunucuda doğrulanır** | İstemci herhangi bir saat gönderemez: istenen saat danışmanın ofis saatlerinden üretilen slotlardan biri değilse 400. |
| **Kurum saat dilimi** (`Europe/Istanbul`) | Ofis saati "10:00" sunucu nerede çalışırsa çalışsın İstanbul 10:00'dır; SLA iş günleri de İstanbul takvimine göre sayılır. |
| **`TimeProvider`** | .NET'in yerleşik saat soyutlaması; testlerde saat sabitlenebilir. |
| **Kapsamı sunucu belirler** | Frontend `?kapsam=` gönderse de yok sayılır; öğrenci yalnızca kendi taleplerini, danışman yalnızca kendi danışanlarının **gizli olmayan** taleplerini görür. Başkasının talebi 403 değil **404** döner (varlığı bile sızdırılmaz). Danışanların "açık talep" sayısına gizli talepler dahil edilmez. |
| **Katalog tohumu JSON + derlemeye gömülü** | Tek kaynak `frontend/src/data/*.ts` (mock da onu kullanır); `npm run katalog:aktar` bunu backend'in gömülü JSON'una yazar. JSON elle düzenlenmez. Dağıtımda ayrı dosya taşımaya gerek yok. |
| **Tohum "eksikse tamamla"** | Boş veritabanında katalog bütünüyle yazılır. Dolu (eski sürümle kurulmuş) veritabanında yalnızca eksik olan tamamlanır — ör. bağlantısı olmayan konuya bağlantılar eklenir; yöneticinin elle yaptığı değişiklik ezilmez. Böylece yükseltmede veritabanını silmek gerekmez. |
| **Otomatik göç + tohum açılışta** | Geliştirmede sıfır adım. Üretimde göçlerin ayrı bir adımda (`dotnet ef database update` veya migration bundle) çalıştırılması önerilir. |

### 12.3 Kimlik ve güvenlik
- **Çerez oturumu:** `HttpOnly`, `SameSite=Lax` (başka siteden gelen POST'larda çerez gönderilmez → CSRF'e karşı), `SecurePolicy=SameAsRequest` (HTTPS arkasında Secure), 8 saat kayan süre. API olduğu için giriş sayfasına yönlendirme yerine **401/403** döner.
- **Claim'ler:** `rol` (ogrenci/danisman), `ad`, `ogrenciNo` / `danismanId`. `[Authorize(Roles = "danisman")]` rol claim'ini okur.
- **Demo modu** (`Demo:Etkin`, yalnızca `appsettings.Development.json`'da açık): oturumsuz ziyaretçi `GET /oturum`'da otomatik demo öğrenci olur; `POST /oturum/rol` öğrenci ⇄ danışman geçişi yapar. Üretimde kapalıdır: `/oturum` 401, `/oturum/rol` 404 döner.
- **Gerçek giriş (yapılacak):** kurum SSO'su (OpenID Connect / CAS). Giriş sonrası aynı claim'ler üretilirse başka hiçbir kod değişmez.
- **Hatalar:** tüm hata yanıtları RFC 9457 ProblemDetails; beklenmeyen hatalarda ayrıntı sızdırılmaz, yalnızca günlüğe yazılır.

### 12.4 Sözleşme uyumu

| Konu | Karar |
|---|---|
| JSON alan adları | camelCase (ASP.NET varsayılanı) — C# `OgrenciNo` ⇄ JSON `ogrenciNo` |
| Enum'lar | `JsonStringEnumConverter(KebabCaseLower)` — `YanitBekleniyor` ⇄ `"yanit-bekleniyor"` |
| Null alanlar | Yazılmaz (`WhenWritingNull`); TS'teki isteğe bağlı (`?`) alanlarla uyumlu. Danışman oturumunda `ogrenci` alanı yoktur. |
| Tarihler | `DateTimeOffset`, ISO 8601 (`2026-09-28T10:00:00+03:00`) |
| Doğrulama | Kurucu parametresindeki DataAnnotations; Türkçe mesajlar `errors.{Alan}[]` içinde |
| Kök yol | `/api/v1` |

**Kural:** bir alan eklenirken `backend/.../Sozlesme/Dtolar.cs` ve `frontend/src/domain/tipler.ts` birlikte güncellenir.

### 12.5 Uç noktalar

| Metot ve yol | Yetki | Not |
|---|---|---|
| `GET /oturum` | herkes | Demo modunda otomatik giriş |
| `POST /oturum/rol` | herkes | Yalnızca demo modunda |
| `POST /oturum/cikis` | giriş yapmış | 204 |
| `GET /kategoriler`, `/sss`, `/duyurular`, `/istatistikler` | herkes | Kişisel veri yok; kategoriler `baglantilar: [{ad, url}]` içerir |
| `GET /talepler?durum=&kategoriId=&arama=` | giriş yapmış | Kapsam rolden; `durum`: `acik`, `kapali` veya bir durum adı |
| `GET /talepler/{id}` | giriş yapmış | Erişemediği talep → 404 |
| `POST /talepler` | öğrenci | 201 + `Location`; no, SLA, birim sunucuda |
| `POST /talepler/{id}/mesajlar` | öğrenci/danışman | Öğrenci yanıtında `yanit-bekleniyor → inceleniyor`; kapalı talebe 400 |
| `PATCH /talepler/{id}/durum` | öğrenci (yalnızca `cozuldu`) / danışman | |
| `POST /talepler/{id}/yonlendir` | danışman | Tanımsız birim → 400 |
| `GET /randevular/slotlar?gunSayisi=` | öğrenci | En fazla 30 gün |
| `POST /randevular` | öğrenci | Ofis saati dışı / gizli konu → 400, dolu → 409 |
| `GET /randevular` | giriş yapmış | Öğrenci kendi, danışman kendi randevuları |
| `POST /randevular/{id}/iptal` | sahibi | |
| `GET /danisman/ogrenciler` | danışman | Açık talep sayısı (gizliler hariç); OBİS'ten ders kaydı durumu (`dersKaydi`, `kayitliAkts`); son görüşme günü görüşme kayıtlarıyla güncellenir; `takipBekleyen`; `danismanNotu` |
| `PUT /danisman/ogrenciler/{no}/not` | danışman | Öğrenci hakkındaki kalıcı not; yazanın adıyla saklanır, danışman değişince yeni danışmana geçer (eski metin `oncekiler`de kalır); öğrenciye hiçbir uçta dönmez |
| `GET /ogrenci/bilgiler` · `PUT /ogrenci/profil` · `PUT /ogrenci/burslar` | öğrenci | Öğrencinin beyan bilgileri ve bursları; özel nitelikli alanlar (kan grubu, engel, şehit/gazi yakınlığı) açık rıza ister |
| `GET /burs-kriterleri` | giriş yapan herkes | Güncel burs değerlendirme kriterleri |
| `PUT /yonetim/burs-kriterleri` | süper yönetici | Kriterleri ve puanları değiştirir; puanlar her okumada güncel kriterlerle hesaplanır |
| `GET /danisman/gorusmeler?ogrenciNo=` | danışman | Görüşme kayıtları, yeniden eskiye; öğrenciye 403 (henüz .NET'te yok) |
| `POST /danisman/gorusmeler` | danışman | Görüşme notu: kanal, konu, not, karar, takip tarihi, yönlendirilen birim, bağlı randevu (henüz .NET'te yok) |
| `PATCH /danisman/gorusmeler/{id}` | danışman | `takipTamam` ya da `yonlendirmeSonuc` (henüz .NET'te yok) |
| `GET /saglik` | herkes | Sağlık kontrolü |
| `GET /openapi/v1.json` | geliştirme | OpenAPI belgesi |

### 12.6 Yayın
- `npm run build:backend` React derlemesini `backend/src/OgrenciDanismanlik.Api/wwwroot`'a yazar (git'e girmez, `.gitignore`'da).
- `Program.cs`: `UseStaticFiles` + `MapFallbackToFile("index.html")` → `/taleplerim/DNS-…` gibi adresler doğrudan açılır. Tanımsız `/api/...` adresleri SPA'ya düşmez, JSON 404 döner.
- Tek sunucu, tek alan adı → CORS ve üçüncü taraf çerez sorunu yok. Arayüz ayrı sunulacaksa .NET'te CORS + `SameSite=None; Secure` gerekir.
- Üretimde: `ASPNETCORE_ENVIRONMENT=Production` (demo kapalı), gerçek veritabanı bağlantı dizesi, HTTPS arkasında çalıştırma.

### 12.7 Bilinen sınırlar
- **Ölçek:** kişiler istek başına belleğe alınır, SQLite tek kopya çalışır. Tek fakülte için yeterli; bütün üniversiteye açılırken `Baglam` sorguları daraltılmalı ve sunuculu veritabanına geçilmeli.
- **OBİS'in vermediği alanlar:** başarısız ders, devamsızlık, ders kaydı ve kayıtlı AKTS öğrenci API'sinde yok. "Bilinmiyor" gösterilir, risk puanına katılmaz.
- **Dosyalarda virüs taraması yok.** Tür, boyut ve dosya imzası denetlenir.
- **Risk puanı ve akıllı yönlendirme** bilinçli olarak arayüzde (kişisel veri dışarı çıkmaz).

## 13. Özelleştirme rehberi

| Ne değişecek? | Nereden? |
|---|---|
| Üniversite adı, telefon, e-posta, adres | `frontend/src/config.ts → KURUM` |
| Logo | `frontend/src/components/Ikon.tsx → Amblem`, `frontend/public/amblem.svg` |
| Renkler, köşeler, gölgeler | `frontend/src/styles/tokens.css` |
| Konular, birimler, SLA, adımlar, SSS, konu bağlantıları | `frontend/src/data/kategoriler.ts`, `sss.ts` → `npm run katalog:aktar` (backend tohumu); kurulu sistemde veritabanı |
| Üniversite sistemleri, birimler, destek kanalları, sosyal medya, KVKK | `frontend/src/config.ts` |
| Demo verisi | `backend/.../Infrastructure/Tohum/TohumVerisi.cs` |
| Saat dilimi | `backend/.../Api/appsettings.json → Kurum:SaatDilimi` |
| Veritabanı | `appsettings.json → ConnectionStrings:Veritabani` + `Infrastructure/DependencyInjection.cs` |
| Menü | `frontend/src/components/Kabuk.tsx → MENU` |
| Acil hatlar | `frontend/src/config.ts → ACIL_HATLAR` |
| Risk ağırlıkları | `frontend/src/domain/risk.ts` |
| Hazır yanıtlar | `frontend/src/domain/talep.ts → YANIT_SABLONLARI` |
| Portlar | Arayüz `frontend/vite.config.ts` (mock 8890, gerçek API 5271), API `backend/.../Api/Properties/launchSettings.json` (5270) |

## 14. Kurallar

- Kod, bileşen, sınıf ve CSS adları **Türkçe** (alan dili Türkçe; kavramlar çeviri kaybı olmadan eşleşir); dosya adları ve tanımlayıcılar ASCII.
- Frontend: bileşen dosyaları PascalCase (`TalepOlustur.tsx`), saf modüller camelCase (`yonlendirme.ts`); CSS BEM benzeri, renkler yalnızca `tokens.css`'te; `useEffect` gövdeleri her zaman süslü parantezli; veri zinciri bileşen → `hooks/sorgular.ts` → `services/api.ts`.
- Backend: denetleyiciler ince (iş kuralı yok); iş kuralı varlıkta veya Application servisinde; alan hataları HTTP bilmez, `HataIsleyici` çevirir; uyarılar derlemeyi durdurur (`TreatWarningsAsErrors`).
- Sözleşme değişikliği her zaman iki tarafta birlikte: `Dtolar.cs` ⇄ `tipler.ts`.
- Veritabanı şeması değişince: `dotnet ef migrations add <Ad> -p src/OgrenciDanismanlik.Infrastructure -s src/OgrenciDanismanlik.Api -o Veritabani/Gocler`.


## 14. Erişilebilirlik menüsü (2 Ekim 2026)

selcuk.edu.tr'deki erişilebilirlik menüsünün karşılığı; sol kenardaki sabit düğmeyle açılır (`components/Erisilebilirlik.tsx`, `styles/erisilebilirlik.css`).

| Bölüm | Seçenekler |
|---|---|
| Okuma Yardımcıları | Metni Sesli Oku / Okumayı Durdur (Web Speech API, tr-TR; seçili metin, yoksa sayfa içeriği), Metin Büyüteci, Disleksi Dostu, Görüntü Tanımları, Linkleri / Başlıkları / Düğmeleri Vurgula, Büyütme Düğmeleri, Okunabilir Mod, Büyük İmleç, Medyayı Sessize Al |
| Görsel Ayarlar | Normal, Monokrom, Parlak Yüksek Kontrast, Koyu Yüksek Kontrast |
| Yazı Tipi Ayarları | Yazı boyutu (%80–200), satır aralığı, harf boşluğu, kelime aralığı (%100–200), her biri için "Normal" |

**Kararlar:** Tercihler `<html>` üzerine sınıf (`a11y-*`), `data-a11y-kontrast` ve CSS değişkeni olarak uygulanır; böylece hiçbir sayfa bileşeni değişmez. Tercihler tarayıcıda (`localStorage: odm:erisilebilirlik`) saklanır ve sayfa açılırken ilk boyamadan önce uygulanır. Yüksek kontrast kipleri renk ters çevirme (filter: invert) ile değil, zemin/metin/çizgi renklerini tek renge indirerek yapılır: ters çevirme lacivert alanları açık renge çevirip kontrastı düşürüyordu. Disleksi yazı tipi için harici yazı tipi yüklenmez (OpenDyslexic kuruluysa kullanılır, yoksa Verdana + geniş aralık).

## 15. Giriş ve rol bazlı arayüz (3 Ekim 2026)

**Sorun:** Site tanıtım sitesi gibi kuruluydu (hero, büyük footer, üstte rol anahtarı). Öğrenci için talep, başvuru ve randevu üç ayrı yerdeydi; durumlar teknik etiketlerle ("Öğrenci Yanıtı Bekleniyor", "Onay sürecinde") anlatılıyordu. Danışmanın işi panel sekmeleri, grafikler ve ayrı sayfalar arasında dağılmıştı.

**Karar:** Giriş sonrası uygulama kabuğu (sol menü, altta kullanıcı + çıkış) ve rol başına ayrı ekranlar.

| | Öğrenci | Danışman |
|---|---|---|
| Ana sayfa (`/`) | Pano: senden beklenenler (net cevap kartı + tek eylem), süreçtekiler, danışman kartı, yaklaşan randevu, takvim | İş kuyruğu: onay bekleyen dilekçeler + yanıt bekleyen sorular tek listede, gecikenler ve son günü yakın olanlar üstte; tıklayınca yan panelde karar/yanıt |
| Diğer | İşlerim (dilekçe + soru tek liste: Sıra sende / Süreçte / Sonuçlanan), Yeni işlem (tek arama: dilekçe mi soru mu sistem söyler), Randevular, Profilim (Bilgiler, Belgeler), Rehber | Öğrencilerim, öğrenci profili, Randevular, Başvuru arşivi (içe/dışa aktarım, kâğıt kayıt), Rehber |

- **Net cevap (`domain/durum.ts`):** Her kayıt için başlık ("Düzeltmen gerekiyor", "Bölüm Başkanlığı inceliyor"), ne bekleniyor cümlesi, varsa verilen yanıt/karar alıntısı ve tek eylem. Teknik durum adı öğrenciye gösterilmez.
- **Giriş:** `GET /oturum` giriş yoksa 401 → giriş ekranı. Gerçekte tek yol Selçuk Merkezi Giriş (SSO/OIDC; düğme demo'da kapalı). Demo'da `GET /oturum/demo-hesaplar` + `POST /oturum/giris` ile hazır hesaplardan biri seçilir. Rol anahtarı kaldırıldı; öğrenci ve danışman ayrı hesap.
- **Güvenlik:** Giriş/çıkışta önceki kullanıcının önbellekteki verisi silinir. Çıkışta silme, sayfalar ekrandan kalktıktan sonra yapılır (aksi halde ekrandaki sayfa verisini eski çerezle yeniden isterdi).
- Eski adresler (`/taleplerim/:id`, `/profil/talepler/:id`, `/danisman`) yeni yerlerine yönlenir. Kaldırılanlar: tanıtım ana sayfası, Hızlı Menü, danışman paneli grafikleri ve "Öğrenci İzleme" sekmesi (Öğrencilerim'e taşındı).

## 16. Akademik birimler ve süper yönetici paneli (24 Kasım 2026)

**Kapsam:** Sistem Selçuk Üniversitesi'nin bütün birimlerini tanır, ancak şimdilik yalnızca **Teknoloji Fakültesi'nde (pilot)** açıktır.

- **Birim kataloğu** (`frontend/src/data/akademikBirimler.ts`): selcuk.edu.tr Akademik sayfasından alınan 24 fakülte, 7 enstitü, 5 yüksekokul, 22 meslek yüksekokulu ve 1 konservatuvar; Teknoloji Fakültesi'nin 5 bölümü (Bilgisayar, Elektrik-Elektronik, Makine, Mekatronik, Metalurji ve Malzeme Mühendisliği). Uydurma birim yok. Sitede ayrı bir Mühendislik Fakültesi listelenmiyor; mühendislik bölümleri Teknoloji Fakültesi altında. `aktif: true` yalnızca pilot birimde.
- **Yeni rol `yonetici`** (süper yönetici). Menü: Genel bakış, Öğretim elemanları, Danışman ataması, Akademik birimler. Yönetici öğrenci taleplerini ve başvurularını **görmez** (yönetim yetkisi kişisel veriye erişim yetkisi değildir): talepler 403, başvurular boş liste.
- **Öğretim elemanı (Hoca):** unvan, ad, soyad, kurumsal e-posta (`.edu.tr`, tekil), bölüm, ofis, ofis saatleri, `danismanlik`, `aktif`. Doğrulama `domain/yonetim.ts → hocaDogrula` (form ve mock aynı kural). Kayıt yalnızca aktif (pilot) birime yapılır. **Danışanı olan hoca pasife alınamaz ya da danışmanlıktan çıkarılamaz**; önce öğrencileri aktarılır. Silme yok, pasife alma var (geçmiş kayıtlar korunur).
- **Danışman ataması:** toplu; yalnızca aktif ve danışmanlık yapan hocaya. Bölüm uyuşmazlığı yasak değil, uyarılır.
- **Danışman kapsamı:** danışman artık yalnızca `danismanId`'si kendisi olan öğrencileri, onların taleplerini, başvurularını, görüşmelerini ve kendi randevularını görür. Öğrencinin oturumundaki `danisman` ve randevu ofis saatleri öğrencinin kendi danışmanından gelir. `Oturum.danisman` yönetici oturumunda yoktur (isteğe bağlı alan).
- **Giriş:** demo giriş ekranında üçüncü sekme "Yönetici". Danışman listesi aktif ve danışmanlık yapan hocalardan üretilir.

| Uç | Yetki | Not |
|---|---|---|
| `GET /birimler` | herkes | Kişisel veri yok |
| `GET /yonetim/hocalar` | yönetici | `danisanSayisi` sunucuda hesaplanır |
| `POST /yonetim/hocalar` | yönetici | 400: doğrulama, aynı e-posta, pilot dışı birim |
| `PUT /yonetim/hocalar/{id}` | yönetici | 400: danışanı varken pasife alma / danışmanlıktan çıkarma |
| `GET /yonetim/ogrenciler` | yönetici | Yalnızca kimlik, bölüm, sınıf, danışman |
| `POST /yonetim/danisman-atama` | yönetici | `{ ogrenciNolar, hocaId }` → `{ guncellenen }` |

Bu uçlar .NET'te de var (bkz. §16.3); davranış şartnamesi `services/adapters/mock.ts`.

### 16.1 Danışman değişikliği, atama geçmişi ve bildirimler (24 Kasım 2026)

- **Danışman Değişikliği başvurusu gizli** (`gizli: true`): mevcut danışman talebi ve gerekçesini görmez. Zincir Bölüm Başkanlığı → Dekanlık [Yönerge Md. 6/3-4]; bu roller gelene kadar **süper yönetici birim adına işler** ve öğrenci başvurularından yalnızca bu formu görür (`domain/yonetim.ts → YONETICI_FORMLARI`).
- **Son onay atamayı değiştirir:** `KararGirdisi.yeniDanismanId` son adımda zorunlu (aktif, danışmanlık yapan, mevcut danışmandan farklı). Karar ve atama birlikte uygulanır; atama başarısızsa karar da kaydedilmez.
- **Tek atama yolu** (`mock.ts → atamaYap`): elle atama ve başvuru onayı aynı fonksiyondan geçer → `danismanId` değişir, **atama geçmişine** kayıt düşer (`AtamaKaydi`: eski/yeni danışman, neden, gerekçe, yapan, kaynak başvuru), üç taraf bildirilir.
- **Gerekçe gizliliği:** gerekçe yalnızca denetim kaydında durur. Öğrenciye yeni danışman ve ofis bilgisi, eski danışmana yalnızca "başka bir danışmana atandı" gider.
- **Bildirimler** uygulama içi (`Bildirim`); her rol yalnızca kendisininkini görür; zil 60 sn'de bir tazelenir. Gerçek sistemde aynı olay e-postayla da gönderilir.

| Uç | Yetki | Not |
|---|---|---|
| `POST /yonetim/danisman-atama` | yönetici | `aciklama` zorunlu (≥ 5 karakter) |
| `GET /yonetim/atama-gecmisi?ogrenciNo=` | yönetici | Yeniden eskiye |
| `POST /basvurular/{no}/karar` | danışman / yönetici | Danışman değişikliği son onayında `yeniDanismanId` zorunlu |
| `GET /bildirimler` | giriş yapmış | Yalnızca kendi bildirimleri |
| `POST /bildirimler/okundu` | giriş yapmış | `{ idler? }`; yoksa hepsi |

### 16.2 Vekâlet, bölüm başkanı, ÇAP danışmanı, statü, tatil takvimi (25 Kasım 2026)

- **Vekâlet** (`Hoca.vekalet {vekilId, bas, bit, neden}`, tarihler dahil): vekil onay verir, talepleri yanıtlar; öğrencinin randevuları vekilin ofis saatlerinden alınır. Vekil **görüşme notlarını ve danışman notunu göremez** (403). Oturumda danışmana `gorevler.vekaletler`, öğrenciye `vekilDanisman` gelir. `PUT /yonetim/hocalar/{id}` gövdesinde `vekalet` hiç yoksa değişmez, `null` ise kaldırılır.
- **Bölüm başkanı** (`Hoca.bolumBaskani`, bölümde tek): "Bölüm Başkanlığı" adımlarını o işler. **Tarafsızlık (D9):** başkan önceki adımı kendisi onayladıysa ya da danışman değişikliği talebi kendisi hakkındaysa adım yöneticiye düşer. Başkan yoksa geçiş dönemi kuralı: danışman "birim adına" işler.
- **Karar yetkisi sunucuda hesaplanır:** her başvuruda `kararYetkim` ve `kararSifati` (`danisman | vekil | bolum-baskani | birim-adina`). Arayüz karar panelini ve "sırada" sayılarını buna göre gösterir. `?durum=onayimda` yalnızca karar verilebilenleri döndürür. Kararın yazarı sıfatıyla yazılır, ör. "Bölüm Başkanlığı (kaydeden: …)".
- **ÇAP / yan dal** (`Ogrenci.ekDanismanlar[{tur, program, danismanId}]`, `PUT /yonetim/ogrenciler/{no}/ek-danismanlar`): öğrenci dilekçede `program` seçer, danışman adımı o programın danışmanına gider (`Basvuru.danismanId/program`).
- **Öğrenci statüsü** (`PUT /yonetim/ogrenciler/{no}/statu {statu, aciklama}`): mezun ya da ayrılan öğrencinin açık başvuruları geri çekilir, talepleri kapanır, gelecek randevuları iptal olur. Yeni talep, başvuru ve randevu açamaz; danışman listesinden çıkar. Dondurmuş, değişimde ve hazırlıktaki öğrenciler risk listesine girmez.
- **Atamada devir:** danışman değişince ana programın açık dilekçeleri yeni danışmana devredilir (verilmiş kararlar eski adla kalır). Eski danışmanla alınmış gelecek randevular iptal edilir ve öğrenciye bildirilir.
- **Tatil takvimi** (`domain/takvim.ts`, .NET'te `Domain/Takvim/IsTakvimi`): yanıt süresi, dilekçe son günü ve randevu slotları hafta sonu ile resmî tatilleri atlar.

### 16.3 .NET backend tamamlandı (25 Kasım 2026)

`dev:api` modu artık bütün uçlarla çalışır. `http.ts`'deki her uç .NET'te karşılanır ve mock ile aynı kurallara uyar. Senaryolar `tests/SurecTestleri.cs` dosyasında HTTP üzerinden sınanıyor.

- **Ortak veri, tek kaynak:** `npm run katalog:aktar` (`frontend/scripts/katalog-aktar.mjs`) Vite'ın SSR yükleyicisiyle TS kaynaklarını okur. Ürettiği dosyalar: `Infrastructure/Tohum/{kategoriler,sss,formlar,birimler,demo}.json` ve `Domain/Takvim/tatiller.json`. JSON'lar elle düzenlenmez.
- **Demo tohumu:** mock ile aynı veri. Tarihler yüklenirken tam hafta katlarıyla bugüne kaydırılır (gün ve saat korunur). Demo PDF ekleri gerçek dosya olarak indirilebilir.
- **Katmanlar:** Domain'de `Basvuru` durum makinesi, `FormKurallari`, `YonetimKurallari` ve `IsTakvimi` var. Application'daki `Baglam`, istek başına ilişki, vekâlet, karar yetkisi ve erişim kurallarını tutar (mock'un yardımcılarıyla birebir). Servisler: Basvuru, Dosya, Danisman, Yonetim, Bildirim.
- **Kalıcılık:** SQLite. İç içe değer nesneleri (onay adımları, form değerleri, ofis saatleri, vekâlet, ek danışmanlar) JSON sütunlarında tutulur. Dosya içerikleri ayrı tabloda. Şema tek göç: `Pilot`.
- **Pilot basitleştirmesi:** hocalar ve öğrenciler istek başına belleğe alınır (tek fakülte ölçeği). Büyüyünce `Baglam` sorguları daraltılır, kurallar değişmez.
- OBİS eşitlemesi, TekSifre girişi ve e-posta sonradan eklendi (bkz. §17).

### 16.4 Öğrenci beyan bilgileri, burslar ve burs puanı (27 Kasım 2026)

- **Beyan bilgileri** (`Bilgilerim ve burslarım`, öğrenci): doğum yeri, ailenin ili, hane geliri ve kişi sayısı, öğrenim gören kardeş, barınma, aile durumu; isteğe bağlı kan grubu, engel durumu (raporlu / beyan), şehit-gazi yakınlığı. Son üçü özel nitelikli veridir: açık rıza olmadan kaydedilmez (`rizaZamani`). OBİS'ten gelmez, öğrenci yazar.
- **Kim görür:** yalnızca öğrencinin asıl ve program danışmanı (`GET /danisman/ogrenciler` içinde `profil`, `burslar`, `bursPuani`). Vekil, bölüm başkanı ve süper yönetici göremez; `OgrenciDto`'ya girmez (oturum ve yönetim uçlarına sızmaz).
- **Burslar:** standart burslar katalogdan (`data/burs.ts → STANDART_BURSLAR`; adı, kurumu, karşılıksız/kredi türü sabit), diğerlerini öğrenci kurum ve adıyla yazar. Her kayıtta aylık tutar tutulur.
- **Burs puanı** (`domain/burs.ts` ⇄ `Domain/Burslar/BursKurallari`): her etkin kriterde ilk eşleşen kademenin puanı toplanır, 100 üzerinden toplam/tavan. Kriterler veridir: süper yönetici `Burs kriterleri` sayfasından kriter ekler, kapatır, kademe ve puan değiştirir; kod değişmez. Başlangıç değerleri (`VARSAYILAN_BURS_KRITERLERI`) örnektir.
- **Özellik süzgeci** (`Öğrencilerim`, `domain/ogrenciSuzgeci.ts`): GANO aralığı, doğum yeri, aile ili, kan grubu, şehit/gazi yakını, engel (raporlu / beyan), burs alan-almayan, burs puanı eşiği. Bilgi girmemiş öğrenci o süzgeçte eşleşmez. Excel (CSV) aktarımı süzülen listeyi bu alanlarla birlikte verir.
- **Not devri:** görüşme kayıtları ve danışman notu öğrenciye bağlıdır; danışman değişince yeni danışman görür. Her kayıt yazan danışmanın adını taşır; yeni danışman notu değiştirse de eski danışmanın metni silinmez.
- Göç: `BeyanVeBurs` (Ogrenciler.Profil/Burslar, DanismanNotlari.Yazan/Oncekiler, BursKriterSetleri). Testler: `src/test/burs.test.tsx`, `BursTestleri.cs`.

## 17. Canlı kullanıma hazırlık (25 Aralık 2026)

- **Giriş (TekSifre):** `Api/Altyapi/Giris.cs`, `HesapServisi`. Öğrenci numarayla, danışman doğrulanmış e-postayla bir kez eşleşir; sonrasında kimlik `sub`'dır. Hesap her istekte veritabanından doğrulanır, pasife alınanın açık oturumu düşer. İki görevi olan kişi üst çubuktan görev değiştirir. Ayrıntı `docs/teksifre-entegrasyonu.md`.
- **Eşitleme:** `EsitlemeServisi` + `Dis/SelcukApiKaynagi`. Kaynak yalnızca **değiştiğinde** uygulanır; burada yapılan atama ve statü değişikliği ezilmez, farklılık uyarı olarak yazılır. Kaynak hata verirse ya da öğrenci sayısı belirgin düşerse hiçbir şey değişmez. Kaynakta görünmeyen öğrenci kapatılmaz. "ÖĞRENCİLİK HAKKI YOK" statüyü değiştirmez (anlamı üniversiteye sorulacak).
- **E-posta:** bildirimle aynı işlemde kuyruğa yazılır, arka planda gönderilir, gönderilemezse yeniden denenir. Öğrencinin iletişim tercihine uyar. Gizli taleplerde birime giden ileti içerik taşımaz.
- **Hatırlatma:** yanıt süresi ve dilekçe son günleri için, her olaya bir kez (`GonderilenHatirlatma`).
- **Gizli talepler:** birimin e-postası tanımlı değilse öğrenciye talebin birime ulaşmayacağı açıkça söylenir (`Kategori.birimBagli`).
- **Erişim kaydı (KVKK):** danışman ve yöneticinin öğrenci verisine her erişimi `[Denetim]` ile yazılır; aynı kaydın yeniden okunması 10 dakikada bir. Saklama süreleri `Isletim` ayarlarında.
- **Talep ekleri gerçek dosya:** sahibi, türü ve imzası sunucuda denetlenir. Gizli talebin eki danışmana kapalıdır.
- **Yönetim:** İçerik (duyuru, SSS, yanıt süresi, birim adresi), OBİS eşitleme, Erişim kayıtları sayfaları. Danışman ofis saatini kendisi düzenler ve öğrencisini görüşmeye çağırır.
- **Güvenlik:** CSP ve diğer başlıklar, kişi başına istek sınırı, HSTS, kalıcı oturum anahtarları. Canlıda demo açıksa ya da TekSifre ayarı yoksa uygulama başlamaz.
- **Tasarım:** gerçek sistemde yalnızca OBİS tasarımı; tasarım seçici ve eski sürümler yalnızca demoda.
- **Kurulum:** `KURULUM.md`, `yayin/paketle.sh`, `Dockerfile`, `.github/workflows/test.yml`.
