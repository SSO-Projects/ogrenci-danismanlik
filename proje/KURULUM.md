# Kurulum ve işletim

Tek uygulama: .NET API, arayüzü de sunar. Veriler tek SQLite dosyasındadır. **Aynı anda yalnızca bir kopya çalışmalıdır**; arka plan işleri (eşitleme, e-posta, hatırlatma) uygulamanın içindedir.

## Önce gerekenler

| Ne | Kimden | Yoksa ne olur |
|---|---|---|
| Alan adı ve HTTPS sertifikası | BİDB | TekSifre canlı kaydı yapılamaz |
| TekSifre istemci kaydı (`ogrenci-danismanlik`) ve sırrı | TekSifre yöneticisi | Uygulama canlı ortamda açılmaz |
| `DanismanlikYoneticisi` rolü ve verileceği kişi | TekSifre yöneticisi | Yönetici sayfalarına kimse giremez |
| Öğrenci API'sinin canlı adresi ve sunucuya erişim izni | Teknoloji Fakültesi / BİDB | Öğrenci ve danışman kayıtları gelmez |
| SMTP hesabı | BİDB | Bildirimler yalnızca sistemin içinde görünür |

TekSifre'ye bildirilecek adresler (`https://SITE` yerine gerçek adres):
giriş dönüşü `https://SITE/signin-oidc`, çıkış dönüşü `https://SITE/signout-callback-oidc`, back-channel `https://SITE/api/auth/backchannel-logout`.

## Ayarlar

Ayarlar ortam değişkeniyle verilir; liste `ortam.ornek` dosyasında. Sırlar `appsettings.json`'a ve depoya yazılmaz. `Demo__Etkin` canlıda açılamaz: açıksa uygulama başlamaz.

Veritabanını ve oturum anahtarlarını uygulama klasörünün **dışında** tut:

```
ConnectionStrings__Veritabani=Data Source=/var/lib/ogrenci-danismanlik/odm.db
Isletim__AnahtarKlasoru=/var/lib/ogrenci-danismanlik/anahtarlar
```

## Paketleme

`proje/yayin/paketle.sh` → `proje/paket/ogrenci-danismanlik-<tarih>.zip`

### Windows (IIS)
1. .NET 10 Hosting Bundle'ı kur, IIS'i yeniden başlat.
2. Zip'i `C:\inetpub\ogrenci-danismanlik` klasörüne aç. Veriler için `D:\veri\ogrenci-danismanlik` klasörünü oluştur ve uygulama havuzu kimliğine yazma izni ver.
3. Uygulama havuzu: "No Managed Code", Start Mode "AlwaysRunning", Idle Time-out 0, en fazla 1 worker process, Overlapped Recycle kapalı. Sitede Preload Enabled açık. (Havuz uyursa eşitleme ve e-posta da durur.)
4. Ortam değişkenlerini Configuration Editor → `system.webServer/aspNetCore` → `environmentVariables` altında tanımla.
5. HTTPS bağlaması ekle, HTTP'yi HTTPS'e yönlendir.

### Linux
1. ASP.NET Core Runtime 10'u kur, zip'i `/opt/ogrenci-danismanlik` klasörüne aç, ayarları `/etc/ogrenci-danismanlik.env` dosyasına yaz (`chmod 600`).
2. `/etc/systemd/system/ogrenci-danismanlik.service`:

```ini
[Service]
WorkingDirectory=/opt/ogrenci-danismanlik
ExecStart=/usr/bin/dotnet OgrenciDanismanlik.Api.dll
EnvironmentFile=/etc/ogrenci-danismanlik.env
Environment=ASPNETCORE_ENVIRONMENT=Production ASPNETCORE_URLS=http://127.0.0.1:8080
User=danismanlik
StateDirectory=ogrenci-danismanlik
Restart=always
[Install]
WantedBy=multi-user.target
```

3. Önüne HTTPS'i sonlandıran nginx koy: `proxy_set_header Host $host; X-Forwarded-For $proxy_add_x_forwarded_for; X-Forwarded-Proto $scheme;` ve `client_max_body_size 11m;`

### Docker
`canli.env` dosyasını hazırla, `docker compose --env-file canli.env up -d --build`. Vekilin IP'sini `Isletim__GuvenilenVekiller__0` ile bildir; bildirilmezse TekSifre dönüş adresi `http` kurulur ve giriş başarısız olur.

## İlk açılış
1. `https://SITE/saglik` → `Healthy`.
2. `DanismanlikYoneticisi` rolündeki kişi girer. **OBİS eşitleme** sayfasında ilk eşitlemenin sonucuna ve uyarılarına bakar.
3. **İçerik** sayfasında birim e-postalarını girer, duyuru ve soruları gözden geçirir. Gizli konuların birim adresi girilmeden o talepleri kimse görmez.
4. Danışmanlar ilk girişte ofis saatlerini girer; girmeyenden randevu alınamaz.

## Yedek
Çalışırken dosyayı kopyalama; SQLite'ın kendi yedeğini al. Yedek kişisel veri içerir, erişimi sınırlı yerde sakla.

```
sqlite3 /var/lib/ogrenci-danismanlik/odm.db ".backup '/yedek/odm-$(date +%F).db'"
```

Geri yükleme: uygulamayı durdur, `odm.db-wal` ve `odm.db-shm` dosyalarını kaldır, yedeği `odm.db` adıyla koy, başlat.

## Güncelleme
Yedek al → uygulamayı durdur → yeni paketi uygulama klasörünün yerine aç → başlat. Veritabanı şeması açılışta kendiliğinden güncellenir. Geri dönmek için eski paketi **ve** güncelleme öncesi yedeği birlikte koy.

## Sorun giderme

| Belirti | Bak |
|---|---|
| Uygulama açılmıyor | Günlükteki iletide eksik ayarın adı yazar |
| "Kaydın bulunamadı" | Öğrenci numarası ya da danışman e-postası eşitlemeyle gelmiş mi (OBİS eşitleme, Öğretim elemanları) |
| Eşitleme başarısız | OBİS eşitleme sayfasındaki ileti. Kaynak yarım yanıt verirse bilerek hiçbir şey değiştirilmez |
| E-posta gitmiyor | OBİS eşitleme sayfasının altındaki kuyruk durumu ve günlük |
| Girişten sonra adres `http` | Vekil `X-Forwarded-Proto` göndermiyor ya da `GuvenilenVekiller`'de değil |
