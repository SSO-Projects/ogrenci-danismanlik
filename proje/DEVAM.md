# Kaldığımız yer (25 Aralık 2026)

**Yazılım canlı kuruluma hazır; kurulum üniversiteden gelecek bilgileri bekliyor.** Yapılanlar `MIMARI.md` §17'de, kurulum adımları `KURULUM.md`'de.

## Üniversiteden beklenenler
1. Alan adı, HTTPS ve sunucu.
2. TekSifre canlı kaydı ve `DanismanlikYoneticisi` rolünün kime verileceği.
3. Öğrenci API'sinin canlı erişimi (test API'siyle denendi).
4. SMTP hesabı.
5. "ÖĞRENCİLİK HAKKI YOK" durumunun anlamı.
6. Gizli konuların birim e-posta adresleri.

## Karar bekleyenler
- ÇAP / yan dal bölümü kalsın mı (ayrı otomasyonu var).
- Fakülte yöneticisi katmanı (pilot sonrası).
- Hocalara sorulacak 10 soru yanıtlandıkça kurallar güncellenecek.

## Çalıştırma
Mock: `cd frontend && npm run dev` (:8890). Gerçek API: `dotnet run --project backend/src/OgrenciDanismanlik.Api --launch-profile http` (:5270) + `npm run dev:api` (:5271).
Test: `npm test`, `dotnet test`.
