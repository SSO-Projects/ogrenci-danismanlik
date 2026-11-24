# Selçuk Üniversitesi: Entegrasyon Noktaları Araştırması (2026-10-01)

**Yöntem:** Herkese açık sayfalara GET isteği attım, `.well-known` metadata'sına ve herkese açık JS/Swagger dosyalarına baktım, DNS sorguları yaptım ve DersKayitKontrol deposunun kodunu okudum. Kimlik doğrulama denemesi, korumalı uçlara istek ya da tarama yapmadım. SÜMOB'un POST uçlarının hiçbirini çağırmadım.

- **[D]** = bu oturumda kendim doğruladım.
- **[K]** = yalnızca ikincil kaynakta geçiyor.
- **[T]** = tahmin.

## Önce en önemli 5 bulgu

1. **DersKayitKontrol OBİS'e API ile değil, tarayıcı otomasyonuyla bağlanıyor [D].** Selenium kullanıyor, sayfaları HTML olarak okuyup ayrıştırıyor.
   - Danışman `obis2.selcuk.edu.tr/Home/PerIndex` adresinde sicil no + şifre + CAPTCHA ile giriyor. CAPTCHA'yı insan yazıyor.
   - Okuduğu sayfalar:
     - `GET /DersOnay/Index`: danışmanın öğrenci listesi (`#dynamic-table`)
     - `GET /DersOnay/ogrenciDersOnay?ogrno=…`: öğrencinin ders seçimi, AKTS, GANO
     - `POST /Personel/OgrenciNot` (gövde: `id=<ogrno>`): transkript HTML parçası
   - Tek yazma işlemi `/DersOnay/KilidiKaldir`. Sebep: OBİS, danışman bir öğrencinin sayfasını açınca o öğrenciyi kilitliyor.
   - Onayın OBİS'e yazıldığı form `/DersOnay/ogrDersleriKaydet`. Araç bunu kullanmıyor.
   - Müfredat ("Okutulacak Dersler" .docx) ve ders programı (.xlsx) OBİS'ten değil, danışmanın elle verdiği belgelerden okunuyor.
   - **Sonuç:** OBİS için yayımlanmış bir API izi yok. Danışman–öğrenci eşlemesi şu an yalnızca OBİS arayüzünde var.
   - Kaynak: https://github.com/metinturgay/DersKayitKontrol (`ders_kayit.py` satır 44–62, 320, 374, 481–496, 607, 694, 766–787)
2. **Merkezi giriş (SSO) standart OpenID Connect ile çalışıyor [D].**
   - `https://sso.selcuk.edu.tr/.well-known/openid-configuration` herkese açık. Yapı Duende IdentityServer'a benziyor (CIBA, DPoP, `/connect/*` uçları, IIS üzerinde). Ürün adı tahmin.
   - Desteklenenler: authorization_code + PKCE (S256), client_credentials, refresh_token, back-channel logout.
   - Ekstra bilgi alanları (scope): `Roles, UnitNames, GSM, RegistrationNumber, Email, EmailUid, OgrenciTipi, PersonelJobrecordtipi, BirimKod, BirimAdi, AltBirimKod, AltBirimAdi`. Ayrıca `api1.*` ve `api2.*` adlı API scope'ları var.
   - Giriş ekranında @selcuk / @ogr / @lisansustu e-posta + şifre + reCAPTCHA ile "E-Devlet Girişi" (`/externalsource/edevletlogin`, iki aşamalı giriş zorunlu) seçenekleri var.
   - SSO'ya bağlı olduğu doğrulanan uygulamalar: `SelbisApp`, `KimlikBasvuruApp`, `EnsbisWebApp`. sosyalsorumluluk'ta `SsoLogin` linki var.
   - **OBİS SSO'ya bağlı değil:** kendi formu ve CAPTCHA'sı var, `/Home/SsoLogin` 404 dönüyor.
3. **SÜMOB'un arka ucu `sumob.selcuk.edu.tr` [D].** Swagger arayüzü herkese açık (`/swagger/index.html`, şemalar `/swagger/v1.0/swagger.json` ve `/swagger/v1.1/swagger.json`). İletişim kişisi Onur Karagedik (onur.karagedik@selcuk.edu.tr).
   - Uçlar: Cafeteria, Geography/Kambus (ring), Turnike, PersonalTracking ve **Notification** (`send`, `send-bulk`, `send-topic`, `send-by-tc`, `send-by-email`).
   - Not/transkript ucu bu belgede yok. SÜMOB'un not verisini başka bir servisten aldığını tahmin ediyorum [T].
   - Belgede hiçbir güvenlik şeması tanımlı değil. Erişimin gerçekten korumasız olup olmadığını test etmedim. Bunu BİDB'ye sorumlu biçimde bildirmeyi öneririm.
   - Danışmanlık sistemi için anlamı: bildirimleri buradaki `send-by-email` ile push olarak göndermek mümkün olabilir.
4. **OBİS kurum içinde geliştirilmiş, hazır ürün değil [D].**
   - BİDB 2023 İç Değerlendirme Raporu'ndaki "Standart Uygulamalar" listesinde kendi geliştirdikleri 39 sistem var. Bunlar arasında: Öğrenci Bilgi Sistemi, Web Servisler, SÜMYES (Merkezi Yetkilendirme Sistemi), Bologna Ders Bilgi Paketleri, Farabi Değişim Otomasyonu, Engelli Öğrenci Otomasyonu, İlişik Kesme, Mezun Bilgi Sistemi, EBYS, Mobil Uygulama.
   - Altyapı: OBİS1/2/3 ASP.NET MVC, IIS 10.
   - **UBYS/ÜBYS** İzmir Katip Çelebi Üniversitesi'nin geliştirdiği, birçok üniversitenin kullandığı başka bir sistem [K]. Selçuk'ta kullanıldığına dair hiçbir iz bulamadım. Daha önce görülen "UBYS kimlik doğrulama" büyük olasılıkla başka bir üniversiteye ait.
   - Kaynaklar: BİDR PDF (https://webadmin.selcuk.edu.tr/uploads/Contents/bilgi_islem/icerik/54897/…BIDR%202023…pdf), https://ubystanitim.ikcu.edu.tr/S/19152/ubys-nedir
5. **Öğrenci kimliğinin ana kaynağı OBİS [D].**
   - E-posta şifresi OBİS şifresiyle aynı; OBİS'te şifre değişince 5 dakika içinde e-postaya da geçiyor (https://ogrposta.selcuk.edu.tr/public/kullanim_kurallari.html).
   - `ogrposta` Zimbra üzerinde çalışıyor (ZM_* çerezleri). MX kaydı şirket içindeki `ogrmailgateway` sunucusunu gösteriyor.
   - Microsoft 365 ayrıca var: selcuk.edu.tr ve ogr.selcuk.edu.tr aynı tenant'ta (`6bf2c465-3f48-4847-9f0f-f84b83764bd9`), lisansustu ayrı tenant'ta (`c395efac-…`). Posta trafiği M365'te değil; M365 lisans, Office ve Teams için.

## A) Sistem envanteri

| Sistem | Sahibi | Tuttuğu veri | Entegrasyon noktası | Kaynak |
|---|---|---|---|---|
| OBİS (obis1/2/3, obis→obis1'e 302) | BİDB Yazılım ve Otomasyon Şb. | Öğrenci kaydı, danışman ataması, ders kaydı + onay/kilit, transkript, GANO/AKTS, ders kataloğu | **Yayımlanmış API yok [D].** Yalnızca oturum çerezli HTML/AJAX uçları var (yukarıda). `/api` ve `/swagger` 404 dönüyor. BİDR'de "Web Servisler" kalemi var ama kapsamı bilinmiyor [T]. | obis2.selcuk.edu.tr; DersKayitKontrol |
| SSO "Merkezi Giriş Sistemi" | BİDB (2023) | Kimlik, rol, birim, öğrenci no, GSM, e-posta | **OIDC [D]**, client kaydı BİDB'de | sso.selcuk.edu.tr/.well-known/openid-configuration |
| SELBİS | BİDB | Portal, rehber | `/api/rehber?lang=tr` herkese açık JSON (34 rehber, akademik takvim metni dahil) [D]; giriş SSO ile (`SelbisApp`) | selbis.selcuk.edu.tr |
| SÜMOB API | BİDB | Yemekhane, ring, turnike, push bildirim | Swagger herkese açık [D] | sumob.selcuk.edu.tr/swagger |
| ENSBİS / enstitu | BİDB | Lisansüstü öğrenci işleri | SSO client `EnsbisWebApp` [D] | ensbis.selcuk.edu.tr |
| EBYS | Hazır ürün: enVision | Resmî yazışma, dilekçe evrakı | Web arayüzü + "enVision Service Client". Dış sistemden evrak gönderme API'si doğrulanmadı [T] | ebys.selcuk.edu.tr; selbis rehber |
| İYE Staj Otomasyonu | BİDB [T] | Staj başvurusu/onayı | ASP.NET (IIS 8.5), kendi girişi. API izi yok | iye.selcuk.edu.tr |
| Bologna / Ders İçerik | BİDB | Program, ders kodu, AKTS, ders türü, öğrenme çıktıları | Herkese açık HTML (`/tr/Dersler/<program>`, `/tr/partialBirimListele/?id=`) [D]. Ön koşul alanını göremedim | bologna.selcuk.edu.tr, dersicerik.selcuk.edu.tr |
| Kimlik başvuru, yatay geçiş, ayrılış, SİMER, SAKİT | BİDB | İlgili süreçler | KimlikBasvuru SSO'ya bağlı [D]; diğerleri kendi girişleriyle | ilgili alt alan adları |
| Öğrenci e-postası | BİDB | @ogr.selcuk.edu.tr | Zimbra (şirket içi) [D]; M365 tenant'ı mevcut [D] | DNS / getuserrealm |
| Destek (GLPI) | BİDB | Destek talepleri | Kullanıcı arayüzü | destek.selcuk.edu.tr |
| YÖKSİS | YÖK | Ulusal öğrenci kaydı; izin (dondurma), ceza, hazırlık, yerleştirme, yatay geçiş | SOAP, YÖKSİS'te kullanıcı + IP tanımı gerekiyor [K] (ör. `servisler.yok.gov.tr/ws/ogrencibilgitoplamav4?wsdl`) | ab.org.tr/ab16/bildiri/260.pdf; yoksis.uludag.edu.tr |
| e-Devlet Kapısı (giriş) | Türksat / CBDDO | Kimlik doğrulama | OAuth2. Selçuk bunu zaten SSO içinde kullanıyor [D] | sso giriş ekranı |
| KPS (MERNİS) | NVİ | Nüfus ve adres | SOAP, NVİ ile protokol ve KRM kodu gerekiyor (kpsbasvuru.nvi.gov.tr) [K] | icisleri.gov.tr/kimlik-paylasim-sistemi-kps |
| SGK | SGK | Staj sigorta girişi | Üniversite işveren sıfatıyla işe giriş bildirgesi veriyor [K]; web servis yöntemi Selçuk için doğrulanmadı | ilgili üniversite duyuruları |
| EWP / OLA | Avrupa Komisyonu | Learning Agreement, IIA | Açık REST/XML spesifikasyonları (github.com/erasmus-without-paper) [K]; Selçuk'un hangi EWP sağlayıcısını kullandığı bilinmiyor | erasmus-plus.ec.europa.eu |
| Microsoft Graph | Microsoft | Takvim, Teams toplantısı | `OnlineMeetings.ReadWrite.All` + application access policy, tenant yöneticisinin onayı gerekiyor [K] | learn.microsoft.com |
| e-Yazışma / KEP | CBDDO / PTT | Kurumlar arası resmî yazışma | e-Yazışma API (.NET/Java). Selçuk KEP adresi: selcukuniversitesi@hs01.kep.tr [K]. Öğrenci dilekçesinde kurum içi EBYS kullanılır, KEP kurumlar arası içindir | cbddo.gov.tr/sss/e-yazisma; selcuk.edu.tr/Anasayfa/Kvkk |

## B) Hangi veri hangi sistemden gelmeli

| Veri | Yetkili kaynak | Önerilen erişim yolu |
|---|---|---|
| Kimlik doğrulama | SSO (sso.selcuk.edu.tr) | **OIDC authorization code + PKCE.** BİDB'den client kaydı istenir (ör. `DanismanlikApp`). Hazır olanı doğrulandı |
| Öğrenci no, ad, e-posta, GSM, birim, öğrenci tipi, rol | SSO bilgi alanları (kaynağı OBİS ve personel bilgi sistemi [T]) | Girişte SSO'dan otomatik gelen bilgi (Roles, RegistrationNumber, Email, GSM, BirimKod/AltBirimKod, OgrenciTipi) |
| Danışman–öğrenci ataması | OBİS | **API (`api1/api2.read` scope'larıyla client_credentials)** ya da gecelik aktarım. Bizde düzenlenemez, yalnızca okunur |
| Ders kaydı + onay durumu | OBİS | API (dönem içinde sık okuma). **Onayı OBİS'e yazmak ayrı bir yazma talebi;** ilk aşamada derin bağlantıyla OBİS'e yönlendirmek önerilir |
| Transkript, GANO, AKTS | OBİS | API, öğrenci bazında istek anında |
| Müfredat, AKTS, ders türü | OBİS ders kataloğu / Bologna | Kısa vadede Bologna'nın herkese açık sayfaları; kalıcı çözüm için OBİS katalog API'si |
| Ön koşullar | OBİS [T] | API. Herkese açık kaynakta göremedim |
| Akademik takvim | Senato kararı; SELBİS rehberinde metin olarak var | Kısa vadede `/api/rehber` (yalnızca HTML metin); kalıcı çözüm için yapılandırılmış takvim API'si |
| Kayıt dondurma / izin | OBİS (YÖKSİS'e OBİS'ten gidiyor) | OBİS API. YÖKSİS'ten okunmamalı |
| Staj durumu | İYE | API ya da yalnızca link |
| Değişim (Erasmus/Farabi) | Farabi otomasyonu + Erasmus ofisi/EWP sağlayıcısı | İlk aşamada link, sonra OBİS'teki "değişimde" bayrağı |
| Engel durumu | Engelli Öğrenci Otomasyonu | Yalnızca bayrak ve açık rıza ile (özel nitelikli veri); detay paylaşılmamalı |
| E-posta / bildirim | Zimbra SMTP, SÜMOB Notification | BİDB'den SMTP relay; push için SÜMOB `send-by-email` erişimi |
| Toplantı / randevu | M365 tenant'ı | Graph (yönetici onayı) ya da yerel takvim |
| Dilekçe teslimi | EBYS (enVision) | EBYS'ye evrak oluşturma API'si (enVision tedarikçisi ve BİDB üzerinden) ya da ilk aşamada PDF + EBYS'ye yönlendirme |

## C) BİDB'ye API talep listesi (taslak)

**Muhatap:** Yazılım ve Otomasyon Şube Müdürü Fahri Yılmaz (fahriyilmaz@selcuk.edu.tr, 0332 223 25 24) ve Daire Başkanı Kaan Doğan Erdoğan. Bilgiler 2023 tarihli BİDR'den; güncelliği doğrulanmalı. Genel adres: bim@selcuk.edu.tr. Resmî talep Rektörlük üzerinden EBYS yazısıyla yapılmalı.

**Sitede bulamadığım şey:** "web servis / veri paylaşım talep formu". Mevcut formlar: Teknik Servis, e-posta, statik IP ve malzeme talepleri. Bu nedenle talebin resmî yazıyla yapılması gerekiyor.

**Tüm okuma uçları için ortak KVKK dayanağı:** KVKK m.5/2-ç (hukuki yükümlülük: yönetmelikteki danışmanlık görevi) ve m.5/2-e. Veri en aza indirilir: yalnızca kapsamdaki öğrenciler, alan bazında yetkilendirme, erişim kaydı.

**Okuma (R):**
1. `GET /danismanlar/{sicil}/ogrenciler`: ogrNo, ad, program, sınıf, statü. Günde 1 kez + istek anında. Gerekçe: danışman yalnızca kendi öğrencisini görür.
2. `GET /ogrenciler/{no}/ozet`: GANO, toplam/dönem AKTS, yarıyıl, statü (aktif/dondurmuş/izinli/değişimde). İstek anında.
3. `GET /ogrenciler/{no}/transkript`: ders kodu, dönem, harf notu, AKTS, tekrar bilgisi. İstek anında.
4. `GET /ogrenciler/{no}/ders-kaydi?donem=`: seçilen dersler, onay durumu, kilit durumu, maks AKTS. Kayıt döneminde 15 dakikada bir.
5. `GET /programlar/{kod}/mufredat?giris_yili=`: dersler, yarıyıl, AKTS, Z/S, ön koşullar. Haftada 1.
6. `GET /akademik-takvim?yil=`: yapılandırılmış takvim olayları. Günde 1.
7. SSO client kaydı: `DanismanlikApp`, authorization_code + PKCE; scope'lar `openid profile Roles RegistrationNumber Email BirimKod AltBirimKod OgrenciTipi`. Servisten servise erişim için client_credentials ile `api1.read`.
8. Olay bildirimi (webhook) ya da günlük değişiklik akışı: danışman değişikliği, statü değişikliği. Amaç: veriyi ikinci kez kopyalamamak.

**Yazma (W), ayrıca değerlendirilmeli:**
- **W1** `POST /ders-kaydi/{no}/onay` ve `/ret` (danışman kararını OBİS'e yazma). Yüksek risk ve kilit mekanizmasıyla etkileşimi var. İlk aşamada önerilmez; OBİS'e derin link verilir.
- **W2** EBYS'de evrak/dilekçe oluşturma: enVision entegrasyonu gerekir, tedarikçi işi.
- **W3** SÜMOB `Notification/send-by-email` için yetkili erişim (anahtar ya da client).
- **W4** SMTP relay (noreply).

## D) Doğrulanamayanlar

1. OBİS'in arkasında iç web servis/API olup olmadığı: BİDR'de "Web Servisler" kalemi var ama içeriği bilinmiyor. `api1`/`api2` scope'larının hangi API'ye ait olduğu da bilinmiyor.
2. SÜMOB'un not ve transkripti hangi uçtan aldığı (APK'yı indirip incelemedim). Swagger'daki Notification uçlarının gerçekten kimlik doğrulaması isteyip istemediği (test etmedim).
3. SELBİS'teki "39 aktif servis" iddiası: yalnızca giriş sonrası görünüyor, kontrol etmedim.
4. Bologna'da ön koşul alanı olup olmadığı. Program ders listesi herkese açık; tek bir ders detayında ön koşul alanını görmedim.
5. enVision EBYS'nin dış sistemden evrak oluşturmaya izin veren bir API'si olup olmadığı ve sürümü.
6. Selçuk'un EWP/OLA sağlayıcısı (Dashboard mı, ticari ürün mü) ve SGK staj bildiriminin İYE'den otomatik yapılıp yapılmadığı.
7. YÖKSİS'te üniversitenin kendi öğrencisini geri okuyabildiği servislerin kesin listesi. Uludağ'ın YÖK servisleri sayfasında izin, ceza ve hazırlık uçları görünüyor ama resmî YÖK dokümanını görmedim.
8. KYK, ÖSYM ve YÖK Atlas'ın danışmanlık için kullanılabilecek bir servisi: bulamadım. YÖK Atlas'ın resmî API'si yok [T].
9. BİDB yönetici isimlerinin 2026'da hâlâ geçerli olup olmadığı (kaynak 2023 tarihli).
10. Emsal üniversitelerde (OMÜ Akademik Danışmanlık Sistemi, Hacettepe BİLSİS danışman modülü) verinin hangi API'den geldiği. Bu sistemler OBS/ÜBYS'nin kendi modülleri; ayrı bir API kanıtı yok.

**Yerel dosyalar (scratchpad):**
- DersKayitKontrol klonu: `/private/tmp/claude-501/-Users-yerdekalmazer/ed2d89e6-368f-4894-a31d-2734e2080a2a/scratchpad/dkk/`
- SÜMOB Swagger dosyaları: `…/scratchpad/sumob_v1.0.json` ve `sumob_v1.1.json`
- BİDR metni: `…/scratchpad/bidr.txt`