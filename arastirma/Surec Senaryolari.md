---
tarih: 2026-11-24
proje: ogrenci-danismanlik
etiketler: [senaryo, surec, danismanlik, yonetim, teknoloji-fakultesi]
---

# Danışmanlık sürecinin bütün senaryoları

Bu belge, sistemin karşılaması gereken durumları uçtan uca listeler: danışman değişikliği gibi ilişki değişiklikleri, öğrencinin statü değişiklikleri, dönem takvimi, dilekçe zincirinin kenar durumları, roller, bildirimler ve veri/KVKK.

**İşaretler**
- **[Y]** Dayanağı var: Öğrenci Danışmanlığı Yönergesi (Senato 11.09.2025, 2025-114) ya da Ön Lisans ve Lisans Yönetmeliği. Bkz. `ham-raporlar/1 - Danismanlik Yonergesi ve Sistemler.md`.
- **[Ö]** Öneri: yönergede yazmıyor, tasarım kararı. Hocalarla netleştirilmeli.
- **Durum** sütunu, 24 Kasım 2026 itibarıyla sistemdeki karşılığını gösterir: **Var**, **Kısmen**, **Yok**.

---

## 0. Önce karar verilmesi gereken 6 temel soru

Bu cevaplar aşağıdaki senaryoların yarısını belirliyor.

1. **Danışman atamasının tek kaynağı neresi?** Yönergeye göre atamayı dekan yapar ve öğrenci işleri OBİS'e işler [Y]. Araştırmadaki karar "atama OBİS'te, biz okuruz" idi. Pilotta OBİS API'si yok, bu yüzden atama şimdilik bizim sistemde. **Öneri:** Pilotta sistem tutar ve her değişiklik "OBİS'e işlendi mi?" işaretiyle izlenir. OBİS bağlanınca OBİS kazanır, sistem okur.
2. **Görüşme notları danışmanla mı kalır, öğrenciyle mi gider?** Danışman değişince yeni danışman eski notları görmeli mi? **Öneri:** Kararlar ve takipler devredilir. Serbest not metni varsayılan olarak devredilmez, eski danışman "devret" derse devredilir. Öğrencinin danışmandan şikâyet ettiği durumda hiçbir not devredilmez.
3. **Danışman hakkındaki talebi danışman görür mü?** Bugün "Danışman Değişikliği" başvurusu danışmanın ekranına düşüyor. **Öneri:** Görmemeli. Bu başvuru doğrudan bölüm başkanına gider, danışmana yalnızca sonuç bildirilir.
4. **Yetki fakülte bazlı mı?** Pilot sonrası Tıp'ın yöneticisi Teknoloji'yi görmemeli. **Öneri:** Üç katman olsun: süper yönetici, fakülte yöneticisi, bölüm başkanı.
5. **Danışman başına öğrenci sınırı var mı?** Yönergede yok [Y]. Bölüm sayfalarında fiilen 15–17 öğrenci görünüyor. **Öneri:** Zorunlu sınır koymayalım; bölüm bazında ayarlanabilir bir uyarı eşiği olsun (ör. 40).
6. **Vekil danışman kurumsal bir kavram mı?** Yönergede yok. Uzun izinde ders kaydı onayını birinin vermesi gerekiyor. **Öneri:** Bitiş tarihli vekâlet olsun. Vekil onay verir ama asıl danışmanın notlarını görmez.

---

## A. Danışman–öğrenci ilişkisinin yaşam döngüsü

### A1. İlk atama

| # | Senaryo | Akış ve kurallar | Sistemde gereken | Durum |
|---|---|---|---|---|
| A1.1 | Yeni kayıtlı 1. sınıf (ÖSYM) | Bölüm başkanı önerir, dekan atar, öğrenci işleri OBİS'e işler [Y]. Kayıt haftasında yüzlerce öğrenci gelir. | Toplu atama; "danışmanı atanmamış öğrenci" listesi; bölüm içinde eşit dağıtma önerisi [Ö] | Kısmen (toplu atama var; öneri ve atanmamış listesi panoda sayı olarak var) |
| A1.2 | Hazırlıktan (Yabancı Diller YO) bölüme geçen | Hazırlıkta bölüm danışmanı yok sayılır [Ö]. Hazırlığı geçince 1. sınıf gibi atanır. | Öğrenci statüsü: "hazırlık". Hazırlıktaki öğrenci danışman listelerinde görünmez. | Yok |
| A1.3 | Kurum içi / kurumlar arası yatay geçiş, DGS, Ek Madde 1 ile gelen | Muafiyet ve intibak yapılacağı için danışmanın en çok iş çıkaran öğrencisidir. | Atamada "intibak bekliyor" etiketi; danışmana ilk görüşme hatırlatması [Ö] | Yok |
| A1.4 | Yabancı uyruklu (SÜYÖS) öğrenci | Dil ve oturum izni konularında Uluslararası İlişkiler'e yönlendirme sık olur. | Profilde uyruk/statü bilgisi; hazır yönlendirme birimi | Yok |
| A1.5 | Gelen değişim öğrencisi (Erasmus/Farabi/Mevlana) | **Danışmanı bölüm değişim koordinatörüdür** [Y]. | Hocaya "değişim koordinatörü" görevi; gelen öğrenci otomatik ona atanır | Yok |
| A1.6 | Çift ana dal / yan dal öğrencisi | **Her program için ayrı danışman** [Y]. | Öğrencinin birden çok danışmanı olabilmeli: `{program, danışman}` listesi. Dilekçe hangi programa aitse o danışmana gider. | Yok (model tek danışmanlı) |
| A1.7 | Af kanunuyla geri dönen öğrenci | Eski kaydı ve eski danışmanı olabilir; danışman büyük ihtimalle değişmiştir. | Eski dosyanın arşivden açılması; yeni atama | Yok |
| A1.8 | Danışman sayısı yetersiz | Öncelik öğretim üyeleri ve doktoralı öğretim görevlilerinde, sayı yetmezse araştırma görevlileri [Y]. | Atama listesinde unvana göre sıralama; Arş. Gör. seçilirse "öncelik sırası" uyarısı [Ö] | Kısmen (unvan var, kural yok) |

### A2. Danışman değişikliği

| # | Senaryo | Akış ve kurallar | Sistemde gereken | Durum |
|---|---|---|---|---|
| A2.1 | **Öğrencinin isteğiyle değişiklik** | Öğrenci yazılı talep verir, bölüm başkanlığı uygun bulur, dekanlık onaylar, sonuç OBİS'te ilan edilir [Y]. | Başvuru formu (var); **son onay verilince atamanın kendiliğinden değişmesi**; öğrenciye ve iki danışmana bildirim; atama geçmişine kayıt | Var (24.11.2026): son onayda yeni danışman seçilir, atama değişir, geçmiş ve bildirim oluşur; başvuru danışmandan gizli |
| A2.2 | Öğrenci danışmandan **şikâyetçi** (iletişim sorunu, taciz, ayrımcılık) | Talep danışmana gösterilmemeli. Taciz ve ayrımcılık iddiaları danışmanlık değişikliğinin ötesinde, ilgili kurula ya da birime gider. | "Gizli gerekçe" seçeneği; zincirde danışman adımı olmaz; SİMER ve Öğrenci Hakları yönlendirmesi; görüşme notları devredilmez | Yok |
| A2.3 | Öğrenci belirli bir hocayı istiyor | Formda "talep ettiğin danışman" alanı var. Hocanın yükü doluysa bölüm başkanı başkasını atayabilir. | Bölüm başkanının karar ekranında istenen hocanın danışan sayısı; "istenen" ile "atanan" ayrı kaydedilir | Kısmen (alan var) |
| A2.4 | **Danışmanın isteğiyle** bırakma | Danışman "bu öğrenciyle çalışamıyorum" der. Yönergede tanımlı değil [Ö]. | Danışmanın gerekçeli "danışmanlığı bırakma talebi" → bölüm başkanı; karar gelene kadar danışmanlık sürer | Yok |
| A2.5 | Bölüm başkanının **yük dengelemesi** | Bir hocada 60, diğerinde 10 öğrenci olabilir. | Toplu yeniden dağıtım; danışmanlara bildirim; öğrenciye "danışmanın değişti" bildirimi ve yeni danışmanın ofis saatleri | Kısmen (toplu atama var, bildirim yok) |
| A2.6 | Danışman **kalıcı olarak ayrılıyor**: emeklilik, istifa, başka üniversiteye geçiş | Ayrılış tarihinden önce bütün danışanlar aktarılmalı. | Hocaya "ayrılış tarihi"; tarih yaklaşınca yöneticiye uyarı; danışanı kalmadan pasife alma engeli (var); bekleyen dilekçe ve randevuların devri | Kısmen (pasife alma engeli var) |
| A2.7 | Danışmanın **vefatı** | Ani; öğrencinin açık işleri ortada kalır. | Yöneticinin "acil toplu aktarım" yapması; öğrencilere nazik ve tek seferlik bildirim; eski danışmanın adı geçmiş kayıtlarda kalır | Kısmen (toplu atama var) |
| A2.8 | Danışmanın bölümü değişiyor (ör. Bilgisayar'dan Yazılım'a) | Öğrenciler eski bölümde kalır. | Hocanın bölümü değişince "bölümü uyuşmayan atama" uyarısı (var) ve devir önerisi | Kısmen |
| A2.9 | Öğrencinin bölümü değişiyor (kurum içi yatay geçiş, ÇAP'tan ana dala) | Yeni bölümden yeni danışman atanır. | Bölüm değişince atama "geçersiz" sayılır ve yöneticinin listesine düşer | Kısmen (uyuşmazlık uyarısı var) |
| A2.10 | Değişiklik **dönem ortasında** ve dilekçeler bekliyor | Bekleyen danışman onayları yeni danışmana geçmeli; verilmiş kararlar ve onu veren kişinin adı değişmemeli. | Aktif adımı "danışman" olan başvurular yeni danışmanın kuyruğuna; geçmişe "danışman değişti" satırı | Kısmen: başvurular danışana göre süzüldüğü için yeni danışmana kendiliğinden geçiyor; geçmiş satırı yok |
| A2.11 | Değişiklik varken **gelecek randevu** var | Eski danışmanla alınmış randevu anlamsızlaşır. | Gelecek randevuları iptal edip öğrenciye "yeni danışmanından randevu al" bildirimi | Yok |
| A2.12 | Aynı gün iki kez değişiklik / yanlış atama | Geri alınabilmeli. | Atama geçmişi ve "geri al" | Yok |

### A3. Geçici yokluk ve vekâlet

| # | Senaryo | Akış ve kurallar | Sistemde gereken | Durum |
|---|---|---|---|---|
| A3.1 | Kısa izin (1–2 hafta, konferans) | Danışman değişmez. | Danışmanın "izindeyim" durumu; öğrenciye otomatik bilgi; randevu slotlarının kapanması | Yok |
| A3.2 | Uzun yokluk: doğum izni, yurt dışı görevlendirme, sağlık raporu, askerlik | Ders kaydı onayını birinin vermesi gerekir. | **Bitiş tarihli vekil danışman**: vekil onay verir, notları görmez; bitişte kendiliğinden sona erer (bkz. 0.6) | Yok |
| A3.3 | Ders kaydı haftasında danışman ulaşılamıyor | Öğrenci kaydı onaylanmadan kalır. | Son günden X gün önce onaylanmamış kayıtları bölüm başkanına eskale etme [Ö] | Yok |
| A3.4 | Danışmana idari görev (dekan yardımcısı, bölüm başkanı) | Danışmanlık sürebilir ama aynı kişi iki onay adımında olabilir. | Bkz. D9 (kendi kendine onay) | Yok |
| A3.5 | Danışman hakkında soruşturma / görevden uzaklaştırma | Öğrenci verisine erişim askıya alınmalı. | Hesabın "askıda" durumu: giriş kapalı, danışanlar geçici olarak başka hocaya | Kısmen (pasif var, askı yok) |

---

## B. Öğrencinin statü değişiklikleri

| # | Senaryo | Danışmanlık açısından ne olur | Sistemde gereken | Durum |
|---|---|---|---|---|
| B1 | **Kayıt dondurma** | Danışman değişmez; öğrenci risk ve görüşme hatırlatmalarından çıkar. Dönüşte "dönüş görüşmesi" önerilir [Ö]. | Statü: dondurmuş (OBİS'ten); listede ayrı filtre; dönüş tarihi | Kısmen (form var, statü yok) |
| B2 | Kendi isteğiyle **kayıt sildirme** | Ayrılış sisteminde danışman onayı var [Y]. Danışman ayrılış nedenini görüşmede öğrenebilir; erken uyarının en değerli verisidir. | Başvuru kapanınca öğrenci danışan listesinden çıkar, dosyası arşive geçer; "ayrılış görüşmesi" notu | Kısmen (form var) |
| B3 | **Mezuniyet** | Son sınıfta mezuniyet yeterliliğini danışman değerlendirir [Y]. | Mezuniyet denetim listesi (AKTS, zorunlu dersler, staj); mezun olunca arşiv; mezunun kendi kayıtlarına erişimi | Kısmen (mezuniyet durumu hesaplanıyor, arşiv yok) |
| B4 | **Azami süre** dolan / ek sınav hakkı kullanan | Kritik risk grubu. | Azami süreye 1 yıl kala uyarı; ek sınav formu (var) | Kısmen |
| B5 | GANO 1,50 altına düşen | Kredi limiti 30 AKTS'ye iner [Y]; danışman ders kaydında bunu bilmeli. | Risk listesinde ayrı uyarı; ders kaydı onay ekranında limit kontrolü | Kısmen (risk puanı var) |
| B6 | **Disiplin cezası** (uzaklaştırma) | Ceza süresince işlem kısıtları olur. | Statü: cezalı (yalnızca gerekli kişilere görünür) | Yok |
| B7 | Giden **Erasmus/Farabi** öğrencisi | Danışman kalır, öğrenim anlaşmasını koordinatör imzalar [Y]. Dönüşte intibak gerekir. | Statü: değişimde; dönüş intibak hatırlatması | Kısmen (değişim onay formu var) |
| B8 | **Engelli** öğrenci | Akademisyen Bilgilendirme Formu dersi veren hocaya gider [Y]. Danışman yalnızca öğrenci izin verirse bilmeli. | Gizli başvuru (var); öğrencinin "danışmanım bilsin" onayı | Kısmen |
| B9 | **Çalışan** öğrenci / yarı zamanlı | Ofis saatlerine gelemez. | Çevrimiçi randevu (var); ofis saati dışı talep seçeneği | Kısmen |
| B10 | Öğrencinin **vefatı** | Bütün otomatik bildirimler hemen durmalı. Aileye yanlışlıkla "randevunu kaçırdın" gibi bir mesaj gitmemeli. | Statü: vefat; sistemden bütün iletilerin kesilmesi; danışmana tek bilgilendirme | Yok |
| B11 | **Acil psikolojik durum** (kendine zarar riski) | Form sistemi beklemeye bırakmamalı; 112, kampüs hattı ve PDR gösterilir (var). Danışmanın ne yapacağı protokolü belirsiz. | Danışman için "acil durum" butonu: PDR'ye anında bildirim ve kayıt [Ö] | Kısmen (öğrenci tarafında acil paneli var) |
| B12 | **Özel öğrenci** (başka üniversiteden gelen) | Danışmanı yok; ders seçimi bölüm başkanlığıyla yürür [Ö]. | Statü: özel öğrenci; danışman ataması gerekmiyor | Yok |
| B13 | **Hazırlık** sınıfı | Bkz. A1.2. | Statü: hazırlık | Yok |
| B14 | **Reşit olmayan** öğrenci (17 yaşında başlayan) | Veli iletişimi ve KVKK özel durumu. | Doğum tarihine göre uyarı [Ö] | Yok |

---

## C. Akademik takvim süreçleri

| # | Dönem | Senaryo | Sistemde gereken | Durum |
|---|---|---|---|---|
| C1 | Ders kaydı haftası | Danışman OBİS'te onaylar; ayrıca kâğıt onay formu isteniyor (çifte onay) [Y]. | Kâğıdın yerine geçen dijital onay (var); OBİS'te onaylanmayanların listesi (var: ders kaydı durumu) | Kısmen (OBİS verisi demo) |
| C2 | Ders kaydı son günü | Yüzlerce onay birikir. | Toplu onay (var); son gün hatırlatması; onaylamayan danışmanı bölüm başkanına eskale etme | Kısmen |
| C3 | Ekle-bırak haftası | Danışman onayıyla yapılır [Y]. | Form (var); haftanın açılış ve kapanış tarihleri akademik takvimden | Kısmen (tarihler elle) |
| C4 | Mazeretli kayıt | Danışman OBİS'te müdahale edemez; yönetim kuruluna gider [Y]. | Form (var); onay zinciri yönetim kurulu adımıyla | Var |
| C5 | Ara sınav sonrası | Mazeret sınavı ve not itirazı için 5 iş günü [Y]. | Süre kuralı ve son gün hesabı (var); süre geçince başvuruyu kapatma | Var |
| C6 | Dönem sonu | Başarısız öğrencilerin belirlenmesi; erken uyarı. | Risk listesi (var); "dönem sonu görüşmesi" toplu daveti (arayüzde var, gönderim yok) | Kısmen |
| C7 | Son sınıf başı | Mezuniyet yeterliliği değerlendirmesi [Y]. | Son sınıf öğrencileri için mezuniyet kontrol listesi | Kısmen |
| C8 | Yaz tatili, bayram, resmî tatil | Yanıt sürelerinin (SLA) tatilde işlememesi gerekir. | Kurum tatil takvimi; iş günü hesabında tatil günleri (şimdi yalnızca hafta sonu atlanıyor) | Kısmen |
| C9 | Bölüm başkanının kayıt öncesi toplantısı | Bölüm başkanı kayıt yenilemeden önce danışmanlarla toplanır [Y]. | Bölüm başkanına danışman bazında hazırlık raporu | Yok |
| C10 | Akademik yıl devri | Sınıflar artar, mezunlar çıkar, yeni kayıtlar gelir. | Yıl devri işlemi: sınıf +1, mezun arşivi, atanmamış yeni öğrenciler listesi | Yok |

---

## D. Dilekçe ve onay zincirinin kenar durumları

| # | Senaryo | Doğru davranış | Durum |
|---|---|---|---|
| D1 | Başvuru onaydayken **danışman değişti** | Bekleyen danışman adımı yeni danışmana geçer; verilmiş onay eski danışmanın adıyla kalır. | Kısmen (bkz. A2.10) |
| D2 | Onaycı **pasife alındı** ya da ayrıldı | Bekleyen adım bölüm başkanına ya da yeni danışmana düşer; yönetici uyarılır. | Yok |
| D3 | Onaycı **yanıt vermiyor**, süre doluyor | Süre bitimine 2 iş günü kala hatırlatma, bitince eskalasyon [Ö]. | Yok |
| D4 | İade, düzeltme, yeniden gönderim | Var. Kaç kez iade edildiği görünmeli. | Var |
| D5 | Öğrenci **geri çekiyor** | Yalnızca karar verilmeden önce. | Var |
| D6 | Başvuru sürerken öğrencinin **statüsü değişti** (dondurdu, sildirdi) | Açık başvurular kendiliğinden kapanır, gerekçesi yazılır. | Yok |
| D7 | Aynı işlem için **iki başvuru** | Aynı formdan açık başvuru varken ikincisinde uyarı verilir. | Yok |
| D8 | Kâğıtla ya da e-postayla gelen dilekçe | Danışman öğrenci adına sisteme kaydeder (var); kanal "kâğıt" görünür. | Var |
| D9 | **Kendi kendine onay**: danışman aynı zamanda bölüm başkanı | Aynı kişi ardışık iki adımı onaylayamaz. Ya ikinci adım bölüm başkan yardımcısına gider ya da "aynı kişi" olarak tek onaya iner. Hangisi olacağına fakülte karar verir [Ö]. | Yok |
| D10 | Yönetim kurulu kararı | Karar numarası ve tarihi girilir (var); bir kararla toplu onay. | Kısmen |
| D11 | Danışmanın **göremeyeceği** başvurular | PDR, engelli destek, öğrenci hakları ve danışman şikâyeti. | Kısmen (gizli form var; danışman değişikliği gizli değil) |
| D12 | **Doğrulama kodu** ile çıktı | Kurum dışına verilen onaylı dilekçe çıktısı doğrulanabilmeli. | Var (kod var, doğrulama sayfası yok) |
| D13 | Hatalı karar düzeltme | Onaylanmış bir karar geri alınabilmeli: gerekçe ve iz kaydıyla, yalnızca üst yetkili tarafından. | Yok |

---

## E. Roller, yetki ve yönetim

### E1. Roller

| Rol | Ne yapar | Kapsam | Durum |
|---|---|---|---|
| Öğrenci | Talep, başvuru, randevu | Yalnızca kendisi | Var |
| Danışman | Danışanları, onay, görüşme notu | Kendi danışanları | Var |
| **Vekil danışman** | Onay verir, not görmez | Vekâlet süresince | Yok |
| **Bölüm başkanı** | Atama önerir, danışman değişikliğini uygun bulur, birim adımlarını onaylar | Kendi bölümü | Yok (danışman "birim adına" işliyor) |
| Bölüm sekreteri / öğrenci işleri | Kâğıt evrakı sisteme girer, OBİS'e işler | Fakülte | Yok |
| **Fakülte yöneticisi** (dekanlık) | Atama onayı, hoca kaydı | Kendi fakültesi | Yok |
| Süper yönetici | Birimler, fakülte yöneticileri, sistem ayarları | Üniversite | Var (şimdilik hoca kaydı ve atamayı da yapıyor) |
| Birim kullanıcısı (PDR, Engelli Birimi, SKS, Kariyer, Erasmus koordinatörü, staj komisyonu) | Kendisine yönlendirileni görür ve sonuç girer | Kendi birimi | Yok |
| Değişim koordinatörü | Gelen öğrencinin danışmanı [Y], giden öğrencinin anlaşması | Bölüm | Yok |

### E2. Yönetim senaryoları

| # | Senaryo | Sistemde gereken | Durum |
|---|---|---|---|
| E2.1 | Bir kişinin **birden çok rolü** var (danışman + bölüm başkanı) | Rol seçici ya da birleşik menü; yaptığı her işte hangi rolle yaptığının kaydı | Yok |
| E2.2 | Hoca **iki bölümde** görevli | Birincil bölüm + ek bölümler | Yok |
| E2.3 | Hocanın **adı değişti** (evlilik) | Ad güncellenir; geçmiş kayıtlar o günkü adla kalır | Kısmen (güncelleme var) |
| E2.4 | **Unvan** yükseldi (Arş. Gör. → Dr. Öğr. Üyesi) | Güncelleme; unvan geçmişi gerekmez | Var |
| E2.5 | **Yinelenen hoca kaydı** | E-posta tekilliği (var); SSO kimliği gelince onunla eşleşme | Kısmen |
| E2.6 | Hoca kaydı **silinmek** isteniyor | Silme yok, pasife alma var; KVKK silme talebinde anonimleştirme | Kısmen |
| E2.7 | **Bölüm kapandı, birleşti ya da adı değişti** | Bölüm geçmişi; öğrencilerin ve hocaların toplu taşınması | Yok |
| E2.8 | **Yeni fakülte** sisteme alınıyor (pilot genişlemesi) | Fakülte açma kontrol listesi: bölümleri çek, fakülte yöneticisi ata, hocaları içe aktar (CSV), öğrencileri OBİS'ten al, atamaları yap, formları fakültenin kâğıt formlarıyla eşle | Yok (yalnızca liste var) |
| E2.9 | **Toplu hoca içe aktarımı** (bölüm sayfası ya da personel listesinden) | CSV içe aktarım + satır bazında hata raporu | Yok |
| E2.10 | **Denetim kaydı**: kim, kimi, ne zaman, neden atadı | Atama ve hoca değişikliklerinin silinemez günlüğü | Yok |
| E2.11 | Süper yönetici **öğrenci verisi görmez** | Yönetim yetkisi kişisel veri erişimi değildir | Var |

---

## F. İletişim ve bildirim

| # | Olay | Kime | Kanal | Durum |
|---|---|---|---|---|
| F1 | Danışman atandı ya da değişti | Öğrenci, yeni danışman, eski danışman | Sistem içi + e-posta | Kısmen (sistem içi var, e-posta yok) |
| F2 | Danışman ofis saatlerini değiştirdi | Etkilenen randevusu olan öğrenciler | Sistem içi + e-posta | Yok |
| F3 | Danışman izinde | Mesaj ya da randevu girişiminde öğrenci | Otomatik bilgi | Yok |
| F4 | Başvuru kararı | Öğrenci | Sistem içi + tercih edilen kanal | Kısmen (sistem içi) |
| F5 | Onay bekliyor, süre yaklaşıyor | Onaycı, sonra bölüm başkanı | E-posta özeti | Yok |
| F6 | Toplu görüşme daveti | Seçili öğrenciler | E-posta | Kısmen (arayüz var, gönderim yok) |
| F7 | Acil durum yönlendirmesi | PDR | Anında | Yok |
| F8 | Veli bilgi isterse | — | Reşit öğrencinin verisi veliye verilmez (KVKK); sistemde veli rolü olmamalı [Ö] | Var (veli rolü yok) |

---

## G. Veri, entegrasyon ve KVKK

| # | Senaryo | Gereken | Durum |
|---|---|---|---|
| G1 | OBİS'te danışman değişti, bizde eski kayıt duruyor | Gecelik eşitleme; çakışmada OBİS kazanır; fark raporu | Yok (API yok) |
| G2 | Bizde atama değişti, OBİS'e işlenmedi | "OBİS'e işlenecek" listesi; öğrenci işleri işledi diye işaretler | Yok |
| G3 | Danışman değişince görüşme notlarının devri | Bkz. 0.2 | Yok |
| G4 | Mezun ya da ayrılan öğrencinin verisinin saklanması | Saklama süresi (ör. 10 yıl) sonra anonimleştirme | Yok |
| G5 | Öğrencinin kendi verisini isteme hakkı (KVKK md. 11) | Öğrencinin bütün kayıtlarını dışa aktarabilmesi | Kısmen (belgeler dışa aktarılıyor) |
| G6 | Danışmanın öğrenci listesini dışa aktarması | CSV (var); kimin ne zaman aktardığının kaydı | Kısmen |
| G7 | SSO bağlanınca hocanın hesapla eşleşmesi | Kurumsal e-posta üzerinden eşleşme (e-posta zorunlu ve tekil, var) | Kısmen |

---

## H. Mevcut sistemdeki somut açıklar (öncelik sırasıyla)

1. ~~Danışman Değişikliği başvurusu onaylanınca atama değişmiyor.~~ **Kapatıldı (24.11.2026):** Dekanlık adımında yeni danışman seçilmeden onay verilemiyor. Onayla birlikte atama değişiyor ve başvuru geçmişine "Yeni danışman: …" satırı yazılıyor. (A2.1)
2. ~~Danışman, kendisinin değiştirilmesi talebini görüyor.~~ **Kapatıldı:** Form gizli. Danışman talebi göremiyor, adresle açmaya çalışırsa 404 alıyor. Bölüm Başkanlığı ve Dekanlık rolleri sisteme gelene kadar iki adımı süper yönetici "birim adına" işliyor. Yönetici öğrenci başvurularından yalnızca bunları görüyor. (A2.2, D11)
3. ~~Atama geçmişi ve denetim kaydı yok.~~ **Kapatıldı:** Her atama kim, ne zaman, kimden kime ve neden bilgisiyle kaydediliyor. Yöneticinin elle yaptığı atamada gerekçe zorunlu. Kayıt silinemiyor ve düzenlenemiyor. "Geri al" henüz yok. (A2.12 kısmen, E2.10)
4. ~~Bildirim yok.~~ **Kapatıldı (uygulama içi):** Atamada öğrenciye "danışmanın değişti", yeni danışmana "yeni danışan", eski danışmana yalnızca "başka bir danışmana atandı" bildirimi gidiyor; gerekçe eski danışmana gösterilmiyor. Yeni talepte yöneticiye bildirim gidiyor. E-posta gönderimi .NET tarafında yapılacak. (F1)
5. ~~Çift ana dal / yan dal için tek danışman modeli yetmiyor.~~ **Kapatıldı (25.11.2026):** Yönetici öğrenciye program başına ÇAP/yan dal danışmanı atar. Öğrenci dilekçede programı seçer; danışman adımı o programın danışmanına gider. (A1.6)
6. ~~Vekil danışman yok.~~ **Kapatıldı:** Hocaya bitiş tarihli vekâlet tanımlanır. Vekil onay verir, talepleri yanıtlar, randevular vekilin saatlerinden alınır. Görüşme notlarını ve danışman notunu göremez. (A3.2)
7. ~~Bölüm başkanı rolü yok.~~ **Kapatıldı:** Hoca "bölüm başkanı" olarak işaretlenir (bölümde tek). "Bölüm Başkanlığı" adımlarını o işler. Önceki adımı kendisi onayladıysa adım tarafsızlık için yöneticiye düşer (D9). (E1)
8. ~~Öğrenci statüsü yok.~~ **Kapatıldı:** Statü yönetici tarafından işlenir (OBİS bağlanınca oradan okunacak). Mezun ya da ayrılan öğrencinin açık işleri kapanır, yeni işlem açamaz. Dondurmuş ve değişimdeki öğrenciler risk listesinden çıkar. (B)
9. ~~Danışman değişince gelecek randevular ortada kalıyor.~~ **Kapatıldı:** Eski danışmanla alınmış gelecek randevular iptal edilir ve öğrenciye bildirilir. Açık dilekçeler yeni danışmana devredilir. (A2.10, A2.11)
10. ~~Tatil takvimi yok.~~ **Kapatıldı:** 2026–2027 resmî tatilleri tanımlı. Yanıt süresi, dilekçe son günü ve randevu saatleri tatilleri atlar. Liste her yıl başında genişletilmeli. (C8)

## I. Hocalara sorulacak sorular

1. Danışman değişikliğinde yeni danışman, eski danışmanın görüşme notlarını görmeli mi?
2. Danışman, değiştirilmesini isteyen öğrencinin talebini ve gerekçesini görmeli mi?
3. Danışman aynı zamanda bölüm başkanıysa ikinci onayı kim verir?
4. Uzun izinde vekil danışman uygulaması fiilen var mı? Varsa kim atıyor?
5. Danışman başına kaç öğrenci makul? Bölümlere göre değişir mi?
6. Hazırlık sınıfındaki öğrenciye danışman atanıyor mu?
7. ÇAP/yan dal öğrencisinin ikinci danışmanı kimin onayıyla atanıyor?
8. Atama OBİS'e hangi birim tarafından, ne sıklıkla işleniyor?
9. Ders kaydı onayı son gününde onaylamayan danışman için fiilen ne yapılıyor?
10. Görüşme kayıtları ne kadar süre saklanmalı?
