# Kaldığımız yer (24 Kasım 2026)

Hedef: `arastirma/Surec Senaryolari.md` → H bölümündeki kalan açıkları (5–10) kapatmak, sonra .NET backend.

## Aşama 1: arayüz + mock

**Bitti (testler 86/86 geçiyor, tip kontrolü temiz):**
- Resmî tatil takvimi: `src/domain/takvim.ts`. SLA, dilekçe son günü ve randevu slotları tatilleri atlıyor.
- Veri modeli ve mock (`src/services/adapters/mock.ts`):
  - öğrenci statüsü (`statu`) ve kapanan kayıtta açık işlerin kapanması,
  - vekil danışman (`Hoca.vekalet`; vekil not göremez),
  - bölüm başkanı (`Hoca.bolumBaskani`, `kararYetkisi`, aynı kişinin iki adımı onaylayamaması),
  - ÇAP/yan dal danışmanı (`Ogrenci.ekDanismanlar`, `Basvuru.danismanId/program`),
  - danışman değişince açık dilekçelerin devri ve gelecek randevuların iptali.
- Yeni uçlar: `ogrenciStatusuGuncelle`, `ekDanismanlarGuncelle` (mock, http, kancalar).
- Hoca formu: bölüm başkanı onay kutusu, "İzin ve vekâlet" bölümü; listede rozetler.
- Test süreleri yükseltildi (vite.config `testTimeout`, kurulum.ts `asyncUtilTimeout`).

**Sırada (arayüz):**
1. Yönetici → Danışman ataması: öğrenci satırına çekmece. Statü değiştirme, ÇAP/yan dal danışmanı ekleme ve kaldırma, öğrencinin atama geçmişi. Tabloda statü sütunu.
2. `BasvuruDetay` / `BasvuruCekmeceIcerigi`: karar paneli `b.kararYetkim !== false` ise görünsün (bugün `rol !== 'ogrenci'`).
3. Danışman menüsü: bölüm başkanıysa "Bölüm onayları" sayfası (`basvuruListele({durum:'onayimda'})`). Vekâlet varsa panoda bilgi kutusu (`oturum.gorevler`).
4. Öğrencilerim: `iliski` rozeti (ÇAP, yan dal, vekil), statü rozeti, vekil için not/görüşme düğmelerini gizleme. Risk listesinden `takipEdilirMi` olmayanları çıkarma.
5. Öğrenci tarafı: başvuru formunda program seçimi (`ekDanismanlar` varsa), `oturum.vekilDanisman` bilgi kutusu (pano ve randevu), kapalı statüde yeni işlem kapalı.
6. Giriş ekranı: bölüm başkanı etiketi (`danismanlar[].bolumBaskani`).
7. Yeni testler: vekâlet, bölüm başkanı + D9, ÇAP yönlendirmesi, statü kapanışı, atamada randevu iptali ve dilekçe devri.
8. `MIMARI.md` §16.2 ve senaryo belgesinde durumları güncelle.

## Aşama 2: .NET backend
Mock'taki her uç için .NET karşılığı: formlar, başvurular, dosyalar, görüşmeler, danışman notu, birimler, yönetim (hoca, atama, geçmiş, statü, ek danışman), bildirimler, tatil takvimi (C# SLA). Şartname: `mock.ts`. Bugün `dev:api` ile çalıştırınca "Böyle bir API adresi yok" hatası bundan.

Dışarıda kalan (üniversite erişimi gerekir): OBİS entegrasyonu, Selçuk SSO, gerçek e-posta gönderimi.
