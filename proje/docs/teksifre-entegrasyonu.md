# Öğrenci Danışmanlık Merkezi ↔ TekSifre Entegrasyonu

> Durum: Yerel test 9/9 geçti (Son güncelleme: 25.12.2026)
> Yol: C — Baştan kurulum
> Giriş modeli: Yalnızca TekSifre
> Paket: TekSifre.Client.AspNetCore 0.3.0

## 1. Nedir?
Öğrencinin dilekçe verdiği, danışmanına soru sorduğu ve randevu aldığı uygulama. Öğrenciler, akademik personel ve danışmanlık yöneticisi kullanır; kurum dışı kullanıcı yoktur. React 19 + .NET 10 + SQLite.

## 2. Şu anki durum
| Konu | Bugün |
|---|---|
| Giriş | TekSifre (`backend/src/OgrenciDanismanlik.Api/Altyapi/Giris.cs`). Parolasız demo girişi yalnızca geliştirmede; canlıda açıksa uygulama başlamaz (`Program.cs`) |
| Oturum | HttpOnly çerez |
| Roller | Öğrenci, danışman, yönetici (`Application/Servisler/HesapServisi.cs`) |
| Parola işleri | Yok |
| Veri kapsamı | Danışman yalnızca kendi öğrencilerini, öğrenci yalnızca kendini görür (`Application/Servisler/Baglam.cs`) |
| Port | API 5270, arayüz 5271 |

## 3. Uyumluluk özeti
| # | Madde | Durum | Not |
|---|---|---|---|
| 1 | OIDC Code + PKCE | UYUYOR | Paket sağlar |
| 2 | İstemci türü | UYUYOR | Gizli |
| 3 | `sub` ile kullanıcı eşleme | UYUYOR | İlk girişte öğrenci numarası ya da doğrulanmış e-postayla bağlanır, sonra yalnızca `sub` |
| 4 | Çoklu rol | UYUYOR | Birden çok görevi olan kişi görev değiştirir |
| 5 | Uygulama rolleri ↔ TekSifre rolleri | UYUYOR | Ayrı tutulur |
| 6 | Veri kapsamı | KISMEN | `student_no` kullanılır. Bölüm, eşitleme açıkken öğrenci API'sinden gelir |
| 7 | Çıkış + back-channel logout | UYUYOR | Araçla sınandı |
| 8 | Kendi giriş/parola ekranı | UYUYOR | Yok |
| 9 | Kurum dışı kullanıcı | — | Yok |

## 4. Hedef mimari
Tarayıcı → uygulama (`/api/auth/login`) → TekSifre → `/signin-oidc` → oturum çerezi. TekSifre → uygulama: `/api/auth/backchannel-logout`.

## 5. Rol eşlemesi
| Uygulama rolü | Kaynak | Nasıl belirlenir |
|---|---|---|
| Öğrenci | TekSifre `Ogrenci` + sistem kaydı | `student_no` sistemde kayıtlı |
| Danışman | TekSifre `AkademikPersonel` + sistem kaydı | Doğrulanmış e-posta, aktif öğretim elemanı kaydıyla eşleşir. Yönetici, kişiyi hiç girmeden ekleyebilir |
| Bölüm başkanı | Öğrenci API'si; eşitleme kapalıysa TekSifre `BolumBaskani` + `department` | Danışmanın ek yetkisidir |
| Yönetici | TekSifre `DanismanlikYoneticisi` | Rol kalkınca sonraki girişte yetki de kalkar |

Hesap her API isteğinde veritabanından doğrulanır. Yetkisiz kişi `/giris-yapilamadi` sayfasında nedenini görür; sayfa giriş istemez.

**Kitten sapma:** bölüm başkanının kaynağı, eşitleme açıkken TekSifre değil öğrenci API'sidir. İki kaynak çelişirse karar yetkisi kişiler arasında gidip gelirdi.

## 6. Yapılacaklar
- [x] Kod, yerel kayıt dosyası, testler
- [ ] Canlı istemci kaydı ve `DanismanlikYoneticisi` rol başvurusu

## 7. TekSifre kaydı
`teksifre-istemci.json`: `ogrenci-danismanlik`, gizli istemci; izinli roller `Ogrenci`, `AkademikPersonel`, `DanismanlikYoneticisi`; yeni rol `DanismanlikYoneticisi`. Dosyadaki sır yalnızca yerel TekSifre içindir.

Yerelde deneme: TekSifre'yi `--istemci teksifre-istemci.json` ile aç, `backend` klasöründe `dotnet run --project src/OgrenciDanismanlik.Api --launch-profile teksifre`, sonra `node teksifre-dogrula.mjs teksifre-istemci.json`. macOS'ta 5000 portunu AirPlay alıcısı tutuyorsa TekSifre'yi başka portta aç ve `TekSifre__Authority` ile bildir.

## 8. Dikkat edilecekler
- Danışmanın TekSifre'deki e-postası, öğrenci API'sindeki e-postayla aynı ve doğrulanmış olmalı.
- Bir kayıt ilk girişte bir TekSifre hesabına bağlanır; başka hesap aynı kayda giremez (`hesap_cakismasi`).

## 9. Açık kararlar
- [ ] Canlı adres → karar: BİDB
- [ ] `DanismanlikYoneticisi` rolü kime verilecek → karar: Fakülte

## 10. Önerilen sıra
Alan adı → canlı istemci ve rol başvurusu → sırrın sunucuya girilmesi → bir öğrenci, bir danışman ve yöneticiyle deneme → fakülteye duyuru.
