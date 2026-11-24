---
tarih: 2026-10-01
proje: ogrenci-danismanlik
etiketler: [selcuk, bidb, api, entegrasyon]
---

# Selçuk Üniversitesi: API envanteri ve tek kaynak haritası

**Amaç:** Bir veri yalnızca bir kez, kendi kaynak sisteminde girilsin. Örneğin danışman ataması OBİS'te yapılır; danışmanlık otomasyonu bu veriyi düzenlemez, yalnızca okur.

**Etiketler:**
- **[D]**: bu oturumda doğrulandı.
- **[K]**: ikincil kaynakta geçiyor.
- **[T]**: tahmin.

**Yöntem:** Yalnızca herkese açık GET istekleri, `.well-known` metadata'sı ve herkese açık Swagger/JS dosyaları kullanıldı. Kimlik doğrulama denemesi yapılmadı.

## 1. Kritik bulgular

1. **OBİS'in yayımlanmış bir API'si yok [D].**
   - OBİS1/2/3, BİDB'nin kendi geliştirdiği ASP.NET MVC uygulamaları. `/api` ve `/swagger` adresleri 404 dönüyor.
   - Danışman Metin Turgay'ın DersKayitKontrol aracı OBİS'e Selenium ile, HTML ayrıştırarak bağlanıyor. Giriş sicil no + şifre + CAPTCHA ile `obis2.selcuk.edu.tr/Home/PerIndex` üzerinden yapılıyor.
   - Aracın kullandığı uçlar:
     - `GET /DersOnay/Index`: danışmanın öğrenci listesi
     - `GET /DersOnay/ogrenciDersOnay?ogrno=`: ders seçimi, AKTS ve GANO
     - `POST /Personel/OgrenciNot` (`id=<ogrno>`): transkript
     - `/DersOnay/KilidiKaldir`: danışman öğrenci sayfasını açınca OBİS o öğrenciyi kilitliyor; bu uç kilidi kaldırıyor
     - Onayın OBİS'e yazıldığı form: `/DersOnay/ogrDersleriKaydet`
   - Kaynak: https://github.com/metinturgay/DersKayitKontrol
   - **Sonuç:** Bu yöntem (scraping) ürün için uygun değil. API, BİDB'den resmî yolla istenmeli.

2. **Merkezi Giriş (SSO) standart OIDC ile çalışıyor [D].**
   - Yapılandırma: https://sso.selcuk.edu.tr/.well-known/openid-configuration. Yapı Duende IdentityServer'a benziyor [T].
   - Desteklenen akışlar: authorization_code + PKCE, client_credentials, refresh_token, back-channel logout.
   - Ek scope'lar: `Roles, UnitNames, GSM, RegistrationNumber, Email, EmailUid, OgrenciTipi, PersonelJobrecordtipi, BirimKod, BirimAdi, AltBirimKod, AltBirimAdi`. Ayrıca `api1.*` ve `api2.*` adlı API scope'ları var.
   - e-Devlet ile giriş bu SSO'nun içinde zaten var.
   - SSO'yu kullanan uygulamalar: SelbisApp, KimlikBasvuruApp, EnsbisWebApp. **OBİS SSO'ya bağlı değil.**
   - **Sonuç:** Bizim sistemin kimlik doğrulaması ve öğrenci/personel profili hazır. Gereken tek şey BİDB'den bir client kaydı.

3. **SÜMOB'un arka ucu `sumob.selcuk.edu.tr` [D].**
   - Swagger herkese açık: `/swagger/index.html`.
   - Uçlar: Cafeteria, Ring, Turnike, PersonalTracking ve **Notification** (`send`, `send-bulk`, `send-topic`, `send-by-tc`, `send-by-email`).
   - Not ve transkript ucu bu Swagger'da yok.
   - **⚠️ Belgede hiçbir güvenlik şeması tanımlı değil.** Test edilmedi. BİDB'ye sorumlu biçimde bildirilmesi önerilir.
   - **Sonuç:** Mobil push bildirim için SÜMOB Notification uçlarına yetkili erişim istenebilir.

4. **Öğrenci kimliğinin ana kaynağı OBİS [D].**
   - OBİS şifresi 5 dakika içinde öğrenci e-postasıyla (ogrposta, Zimbra) eşitleniyor.
   - Microsoft 365 tenant'ı da var (selcuk + ogr aynı tenant'ta), ama posta Zimbra'da. M365 Office ve Teams için kullanılıyor.

5. **UBYS Selçuk'ta kullanılmıyor.** UBYS İzmir Katip Çelebi Üniversitesi'nin ürünü. Selçuk OBİS dahil 39 sistemini kendisi geliştiriyor; liste BİDB 2023 İç Değerlendirme Raporu'nda (BİDR).

## 2. Sistem envanteri

| Sistem | Tuttuğu veri | Entegrasyon noktası |
|---|---|---|
| OBİS | Kayıt, danışman ataması, ders kaydı + onay/kilit, transkript, GANO/AKTS, katalog | API yok [D]; BİDR'de "Web Servisler" kalemi var, kapsamı bilinmiyor [T] |
| SSO | Kimlik, rol, birim, öğrenci no, GSM, e-posta | OIDC [D] |
| SELBİS | Portal, rehberler, akademik takvim metni | `/api/rehber?lang=tr` herkese açık JSON [D] |
| SÜMOB API | Yemek, ring, turnike, push | Swagger [D] |
| Bologna / dersicerik | Program, ders, AKTS, Z/S, öğrenme çıktıları | Herkese açık HTML [D]; ön koşul görülmedi |
| EBYS (enVision) | Resmî evrak, dilekçe | Dış sistemden evrak oluşturma API'si doğrulanmadı [T] |
| İYE staj | Staj başvuru ve onay | Kendi girişi var, API izi yok |
| Ayrılış, kimlik başvuru, yatay geçiş, SİMER | İlgili süreçler | Kimlik başvuru SSO'ya bağlı; diğerleri kendi girişleriyle |
| YÖKSİS | Ulusal öğrenci kaydı | SOAP, IP + kullanıcı tanımı gerekiyor [K]. **OBİS'ten besleniyor, oradan okunmamalı** |
| KPS (MERNİS) | Nüfus ve adres | NVİ protokolü gerekiyor [K]; gereksiz, SSO yeterli |
| EWP (Erasmus Without Paper) | Öğrenim anlaşması (OLA), kurumlar arası anlaşma (IIA) | Açık spesifikasyon [K]; Selçuk'un sağlayıcısı bilinmiyor |
| Microsoft Graph | Takvim, Teams toplantısı | Tenant yöneticisinin onayı gerekiyor [K] |
| e-Yazışma / KEP | Kurumlar arası yazışma | Öğrenci dilekçesine uygun değil (kurum içi iş EBYS'de) |

## 3. Tek kaynak haritası

| Veri | Yetkili kaynak | Bizde | Erişim yolu |
|---|---|---|---|
| Kimlik doğrulama | SSO | Yalnızca oturum | OIDC authorization code + PKCE |
| Ad, no, e-posta, GSM, birim, öğrenci tipi, rol | SSO bilgi alanları (arkada OBİS ve personel sistemi) | Önbellek, düzenlenemez | Girişte SSO'dan gelen bilgi |
| **Danışman–öğrenci ataması** | **OBİS** | **Salt okunur**; danışman değişikliği OBİS'e derin link | API (client_credentials) + gecelik eşitleme |
| Ders kaydı + onay durumu | OBİS | Salt okunur | API; kayıt döneminde 15 dakikada bir |
| Transkript / GANO / AKTS | OBİS | Salt okunur | API, istek anında |
| Müfredat / AKTS / Z-S | OBİS kataloğu (kısa vadede Bologna) | Önbellek | API, haftada bir |
| Ön koşullar | OBİS [T] | Önbellek | API |
| Akademik takvim / süreler | Senato (SELBİS rehberi) | Önbellek | Kısa vadede rehber API'si, sonra yapılandırılmış takvim API'si |
| Kayıt dondurma / izin / değişim statüsü | OBİS | Salt okunur | API (YÖKSİS'ten değil) |
| Staj durumu | İYE | Yalnızca link | İleride API |
| Engel durumu | Engelli Öğrenci Otomasyonu | Yalnızca bayrak, açık rıza ile | Özel nitelikli veri; detay alınmaz |
| E-posta bildirimi | Zimbra | — | BİDB SMTP relay (noreply) |
| Push bildirim | SÜMOB | — | Notification `send-by-email`, yetkili erişimle |
| Randevu / toplantı | Bizim sistem (kaynak biziz) | **Bizde yazılır** | İsteğe bağlı Teams linki (Graph) |
| Görüşme notu, yönlendirme, takip | **Bizim sistem (kaynak biziz)** | **Bizde yazılır** | — |
| Dilekçe | EBYS | Bizde taslak + durum | İlk aşamada PDF + EBYS'ye yönlendirme; sonra enVision API'si |

**İlke:** Bizim sistemin tek kaynak olduğu veriler yalnızca OBİS'te ve EBYS'de karşılığı olmayan verilerdir: görüşme, not, randevu, yönlendirme, hatırlatma ve dilekçe taslağı. Geri kalan her şey okunur.

## 4. BİDB'ye API talep listesi (taslak)

**Muhatap:**
- Yazılım ve Otomasyon Şube Müdürlüğü: Fahri Yılmaz, fahriyilmaz@selcuk.edu.tr, 0332 223 25 24
- Daire Başkanı: Kaan Doğan Erdoğan
- Genel adres: bim@selcuk.edu.tr

Bu bilgiler 2023 tarihli BİDR'den, güncelliği doğrulanmalı. Sitede web servis talep formu yok; talep Rektörlük üzerinden EBYS yazısıyla yapılır.

**KVKK dayanağı:** m.5/2-ç (yönetmelikteki danışmanlık görevi) ve m.5/2-e. Veri en aza indirilir: yalnızca kapsamdaki öğrenciler, alan bazında yetki, erişim kaydı.

### Okuma (R)

| # | Uç | Alanlar | Sıklık |
|---|---|---|---|
| R0 | SSO client kaydı `DanismanlikApp` | authorization_code + PKCE; scope'lar `openid profile Roles RegistrationNumber Email BirimKod AltBirimKod OgrenciTipi` + servis için client_credentials ile `api1.read` | — |
| R1 | `GET /danismanlar/{sicil}/ogrenciler` | ogrNo, ad, program, sınıf, statü | Günde 1 + istek anında |
| R2 | `GET /ogrenciler/{no}/ozet` | GANO, toplam ve dönem AKTS, yarıyıl, statü | İstek anında |
| R3 | `GET /ogrenciler/{no}/transkript` | ders kodu, dönem, harf notu, AKTS, tekrar bilgisi | İstek anında |
| R4 | `GET /ogrenciler/{no}/ders-kaydi?donem=` | dersler, onay durumu, kilit, maks AKTS | Kayıt döneminde 15 dakikada bir |
| R5 | `GET /programlar/{kod}/mufredat?giris_yili=` | ders, yarıyıl, AKTS, Z/S, ön koşul | Haftada 1 |
| R6 | `GET /akademik-takvim?yil=` | yapılandırılmış olaylar | Günde 1 |
| R7 | Değişiklik akışı / webhook | danışman değişikliği, statü değişikliği | Olay bazlı |

### Yazma (W), ayrıca değerlendirilir

| # | Talep | Not |
|---|---|---|
| W1 | Ders kaydı onayı ve reddinin OBİS'e yazılması | Yüksek risk, OBİS'in kilit mekanizmasına dokunuyor. **İlk aşamada önerilmez**, OBİS'e derin link verilir |
| W2 | EBYS'de dilekçe/evrak oluşturma | enVision tedarikçisiyle yapılacak bir iş |
| W3 | SÜMOB Notification için yetkili erişim | Push bildirim |
| W4 | SMTP relay (noreply) | E-posta bildirimi |

## 5. Doğrulanamayanlar

- OBİS'in arkasında bir iç web servis olup olmadığı; `api1`/`api2` scope'larının neye karşılık geldiği.
- SÜMOB'un not verisini hangi uçtan aldığı; Notification uçlarının gerçekte kimlik doğrulaması isteyip istemediği.
- enVision'ın dış sistemden evrak oluşturma API'si.
- Bologna'da ön koşul alanı.
- Erasmus EWP sağlayıcısı ve İYE'den SGK'ya otomatik bildirim yapılıp yapılmadığı.
- YÖKSİS'te geri okuma servislerinin resmî listesi.
- BİDB yönetici isimlerinin 2026'da hâlâ geçerli olup olmadığı.

## Kaynaklar

- DersKayitKontrol: https://github.com/metinturgay/DersKayitKontrol
- SSO yapılandırması: https://sso.selcuk.edu.tr/.well-known/openid-configuration
- SÜMOB Swagger: https://sumob.selcuk.edu.tr/swagger/index.html (yerel kopyalar `kaynak/sumob_v1.0.json` ve `kaynak/sumob_v1.1.json`)
- SELBİS rehber API'si: https://selbis.selcuk.edu.tr/api/rehber?lang=tr
- BİDB 2023 BİDR (metin kopyası `kaynak/bidr.txt`)
- Öğrenci e-posta kuralları: https://ogrposta.selcuk.edu.tr/public/kullanim_kurallari.html
- UBYS: https://ubystanitim.ikcu.edu.tr/S/19152/ubys-nedir
