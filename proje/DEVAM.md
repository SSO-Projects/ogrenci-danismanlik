# Kaldığımız yer (25 Kasım 2026)

**Durum: Aşama 1 ve Aşama 2 bitti.** Arayüz, mock ve .NET backend aynı kurallarla çalışıyor.
- Frontend: tip kontrolü temiz, 93/93 test (`npm test`).
- Backend: 46/46 test (`dotnet test`; senaryolar `tests/SurecTestleri.cs`).
- `npm run dev:api` + `dotnet run --project src/OgrenciDanismanlik.Api` ile gerçek API'de üç rol de çalışıyor.

Ayrıntılar `MIMARI.md` §16.2–16.3'te; senaryo belgesindeki H listesinin 10 maddesi de kapandı.

Not: Şema yeniden kuruldu (tek göç `Pilot`). Eski `odm.db` varsa silinmeli; uygulama açılışta yenisini demo verisiyle kurar.

## Sırada (isteğe bağlı)
- Arayüzün tarayıcıda gerçek API ile elle gözden geçirilmesi (otomatik testler ve HTTP duman testi geçti).
- Fakülte yöneticisi katmanı (pilot sonrası, bkz. senaryo belgesi temel soru 4).
- Hocalara sorulacak 10 soru (senaryo belgesi) yanıtlandıkça kuralların güncellenmesi.

Dışarıda kalan (üniversite erişimi gerekir): OBİS entegrasyonu, Selçuk SSO, gerçek e-posta gönderimi.