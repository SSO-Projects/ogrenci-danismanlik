using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Servisler;

// Aynı anda tek eşitleme (zamanlanmış iş ile yöneticinin düğmesi çakışmasın).
public sealed class EsitlemeKilidi
{
    internal readonly SemaphoreSlim Kilit = new(1, 1);
    public bool Calisiyor => Kilit.CurrentCount == 0;
}

// Öğretim elemanı ve öğrencileri üniversitenin öğrenci API'sinden aktarır. İlkeler:
//  - Önce verinin tamamı okunur, sonra tek işlemde yazılır; okuma yarım kalırsa hiçbir şey değişmez.
//  - Kimse silinmez, kaynakta bulunmayan öğrencinin kaydı kapatılmaz; yalnızca uyarı yazılır.
//  - Danışman ve statü, kaynaktaki değer DEĞİŞTİĞİNDE uygulanır. Burada onaylanan danışman değişikliği
//    OBİS'e işlenene kadar eski değere dönmez.
//  - Kaynağın vermediği bilgiler (ofis saati, ÇAP danışmanı, telefon, beyan) olduğu gibi kalır.
public sealed class EsitlemeServisi(IUygulamaVeritabani db, Baglam b, IKurumKaynagi kaynak, EsitlemeKilidi kilit,
    IOptions<KurumApiAyarlari> ayar, IOptions<EpostaAyarlari> eposta, ILogger<EsitlemeServisi> gunluk)
{
    private const int EnFazlaUyari = 50;

    // OBİS'teki öğrenim durumu → sistemdeki statü. Null: karşılığı kurumca netleşmedi, statü değişmez ve uyarı yazılır.
    private static OgrenciStatusu? StatuCoz(string durum) => TurkceMetin.Normallestir(durum) switch
    {
        "okuyor" or "aktif beklemeli" or "aktif-beklemeli" => OgrenciStatusu.Aktif,
        "kayit dondurma" or "kayit dondurmus" => OgrenciStatusu.Dondurmus,
        "hazirlik" => OgrenciStatusu.Hazirlik,
        "mezun" => OgrenciStatusu.Mezun,
        var d when d.StartsWith("erasmus", StringComparison.Ordinal) || d.StartsWith("farabi", StringComparison.Ordinal) || d.StartsWith("mevlana", StringComparison.Ordinal) => d.Contains("giden", StringComparison.Ordinal) ? OgrenciStatusu.Degisimde : null,
        _ => null,
    };

    public async Task<EsitlemeKaydiDto> Calistir(string tetikleyen, CancellationToken ct)
    {
        if (!ayar.Value.Etkin) throw new IsKuraliHatasi("Öğrenci API'si bağlı değil (KurumApi:Adres).");
        if (!await kilit.Kilit.WaitAsync(0, ct)) throw new CakismaHatasi("Eşitleme şu an çalışıyor; birazdan yeniden dene.");
        try
        {
            var kayit = new EsitlemeKaydi { Id = $"E{Guid.CreateVersion7():N}", Baslangic = b.Simdi, Tetikleyen = tetikleyen };
            try
            {
                var veri = await kaynak.Oku(ct);
                kayit.Ozet = await Uygula(veri, ct);
                kayit.Basarili = true;
            }
            catch (Exception e) when (e is HttpRequestException or IsKuraliHatasi or System.Text.Json.JsonException or DbUpdateException
                                      || (e is TaskCanceledException && !ct.IsCancellationRequested))
            {
                gunluk.LogError(e, "Eşitleme başarısız");
                db.IzlemeyiTemizle(); // yarım değişiklikler yazılmasın
                kayit.Hata = e is IsKuraliHatasi ? e.Message : "Öğrenci API'sinden veri alınamadı. Hiçbir kayıt değiştirilmedi.";
            }
            kayit.Bitis = b.Simdi;
            db.EsitlemeKayitlari.Add(kayit);
            await db.SaveChangesAsync(ct);
            return kayit.Dto();
        }
        finally { kilit.Kilit.Release(); }
    }

    private async Task<EsitlemeOzeti> Uygula(KaynakVerisi v, CancellationToken ct)
    {
        await b.Hazirla(ct);
        var uyarilar = new List<string>();
        int yeniOgrenci = 0, guncellenen = 0, yeniHoca = 0, danismanDegisen = 0, statuDegisen = 0;

        // Yarım yanıt koruması: kaynak birden çok az öğrenci döndürüyorsa uygulama.
        var bilinen = b.Ogrenciler.Count(o => o.KaynakDurum is not null);
        if (v.Ogrenciler.Count == 0 || v.Ogrenciler.Count < bilinen * ayar.Value.EnAzOran)
            throw new IsKuraliHatasi($"Öğrenci API'si {v.Ogrenciler.Count} öğrenci döndürdü, sistemde {bilinen} kayıt var. Eksik yanıt olabileceği için hiçbir kayıt değiştirilmedi.");

        var bolumler = b.Katalog.Birimler.Where(x => x.Aktif).SelectMany(x => x.Bolumler.Select(y => (Birim: x, Bolum: y)))
            .GroupBy(x => TurkceMetin.Normallestir(x.Bolum.Ad)).ToDictionary(g => g.Key, g => g.First());

        // ---------- Öğretim elemanları ----------
        var hocalar = b.Hocalar.ToDictionary(h => h.Eposta.ToLowerInvariant());
        foreach (var k in v.Danismanlar)
        {
            if (string.IsNullOrWhiteSpace(k.Eposta)) { uyarilar.Add($"{k.UnvanAdSoyad}: e-postası yok, {k.OgrenciSayisi} öğrencisi aktarılamadı."); continue; }
            if (!bolumler.TryGetValue(TurkceMetin.Normallestir(k.Bolum), out var bolum)) { uyarilar.Add($"{k.UnvanAdSoyad}: \"{k.Bolum}\" bölümü bu sistemde tanımlı değil."); continue; }
            var eposta = k.Eposta.Trim().ToLowerInvariant();
            var (unvan, ad, soyad) = YonetimKurallari.AdiAyir(k.UnvanAdSoyad);
            if (!hocalar.TryGetValue(eposta, out var h))
            {
                h = new Hoca { Id = $"h{Guid.CreateVersion7():N}", Eposta = eposta, Aktif = true, Danismanlik = true, Olusturma = b.Simdi };
                b.HocaEkle(h);
                hocalar[eposta] = h;
                yeniHoca++;
            }
            if (unvan.Length > 0) h.Unvan = unvan;
            h.Ad = ad; h.Soyad = soyad; h.BirimId = bolum.Birim.Id; h.BolumId = bolum.Bolum.Id;
            if (k.OgrenciSayisi > 0 && !(h.Aktif && h.Danismanlik)) { h.Aktif = true; h.Danismanlik = true; uyarilar.Add($"{h.TamAd}: OBİS'te danışanı olduğu için danışmanlığı yeniden açıldı."); }
        }
        foreach (var k in v.Bolumler)
        {
            if (string.IsNullOrWhiteSpace(k.BaskanEposta) || !bolumler.TryGetValue(TurkceMetin.Normallestir(k.Ad), out var bolum)) continue;
            if (!hocalar.TryGetValue(k.BaskanEposta.Trim().ToLowerInvariant(), out var baskan)) { uyarilar.Add($"{k.Ad}: bölüm başkanı ({k.BaskanEposta}) öğretim elemanları arasında yok."); continue; }
            foreach (var h in b.Hocalar.Where(h => h.BirimId == bolum.Birim.Id && h.BolumId == bolum.Bolum.Id)) h.BolumBaskani = h == baskan;
        }

        // ---------- Öğrenciler ----------
        var gorulen = new HashSet<string>();
        var bilinmeyenDurum = new Dictionary<string, int>();
        foreach (var k in v.Ogrenciler)
        {
            if (!gorulen.Add(k.No)) { uyarilar.Add($"{k.No}: kaynakta birden çok danışmanın listesinde; ilki kullanıldı."); continue; }
            if (!hocalar.TryGetValue(k.DanismanEposta.Trim().ToLowerInvariant(), out var danisman)) continue; // bölümü tanımsız danışman; uyarısı yukarıda
            var statu = StatuCoz(k.Durum);
            if (statu is null) bilinmeyenDurum[k.Durum] = bilinmeyenDurum.GetValueOrDefault(k.Durum) + 1;
            var o = b.OgrenciBul(k.No);
            var ad = $"{k.Ad} {k.Soyad}".Trim();
            var bolum = bolumler.TryGetValue(TurkceMetin.Normallestir(k.Bolum), out var bb) ? bb.Bolum.Ad : k.Bolum;
            if (o is null)
            {
                b.OgrenciEkle(new Ogrenci
                {
                    No = k.No, Ad = ad, Bolum = bolum, Sinif = k.Sinif, Gano = k.Gano ?? 0, Akts = (int)Math.Round(k.Akts ?? 0), Eposta = $"{k.No}@ogr.selcuk.edu.tr",
                    DanismanId = danisman.Id, Statu = statu ?? OgrenciStatusu.Aktif, KaynakDanismanEposta = danisman.Eposta, KaynakDurum = k.Durum,
                });
                yeniOgrenci++;
                continue;
            }
            var gano = k.Gano ?? o.Gano;
            var akts = k.Akts is { } a ? (int)Math.Round(a) : o.Akts;
            if ((o.Ad, o.Bolum, o.Sinif, o.Gano, o.Akts) != (ad, bolum, k.Sinif, gano, akts))
            {
                (o.Ad, o.Bolum, o.Sinif, o.Gano, o.Akts) = (ad, bolum, k.Sinif, gano, akts);
                guncellenen++;
            }
            if (o.KaynakDurum != k.Durum)
            {
                if (statu is { } yeniStatu && yeniStatu != o.Statu) { await b.StatuUygula(o, yeniStatu, ct); statuDegisen++; }
                o.KaynakDurum = k.Durum;
            }
            if (!string.Equals(o.KaynakDanismanEposta, danisman.Eposta, StringComparison.OrdinalIgnoreCase))
            {
                danismanDegisen += await b.AtamaYap([o], danisman, AtamaNedeni.Obis, "Danışman OBİS'te değişti.", "OBİS eşitlemesi", null, ct);
                o.KaynakDanismanEposta = danisman.Eposta;
            }
        }
        foreach (var (durum, n) in bilinmeyenDurum)
            uyarilar.Add($"\"{durum}\" durumundaki {n} öğrencinin statüsü değiştirilmedi; karşılığı belli değil, gerekiyorsa elle işle.");
        var yok = b.Ogrenciler.Count(o => o.KaynakDurum is not null && !o.KayitKapali && !gorulen.Contains(o.No));
        if (yok > 0) uyarilar.Add($"{yok} öğrenci artık kaynakta görünmüyor. Kayıtları kapatılmadı; mezun ya da ayrılmışsa statüsünü elle işle.");
        var farkli = b.Ogrenciler.Count(o => o.KaynakDanismanEposta is { } e && gorulen.Contains(o.No) && b.HocaBul(o.DanismanId)?.Eposta != e);
        if (farkli > 0) uyarilar.Add($"{farkli} öğrencinin danışmanı burada değiştirildi, OBİS'te henüz eski danışman görünüyor.");

        await db.SaveChangesAsync(ct);
        return new EsitlemeOzeti
        {
            Ogrenci = gorulen.Count, Danisman = v.Danismanlar.Count, YeniOgrenci = yeniOgrenci, GuncellenenOgrenci = guncellenen, YeniDanisman = yeniHoca,
            DanismaniDegisen = danismanDegisen, StatusuDegisen = statuDegisen,
            Uyarilar = uyarilar.Count <= EnFazlaUyari ? uyarilar : [.. uyarilar.Take(EnFazlaUyari), $"… ve {uyarilar.Count - EnFazlaUyari} uyarı daha."],
        };
    }

    public async Task<EsitlemeDurumuDto> Durum(CancellationToken ct)
    {
        b.YoneticiOlmali();
        var kayitlar = await db.EsitlemeKayitlari.AsNoTracking().OrderByDescending(e => e.Baslangic).Take(20).ToListAsync(ct);
        return new EsitlemeDurumuDto(ayar.Value.Etkin, ayar.Value.Etkin ? ayar.Value.Adres : null, ayar.Value.AralikDakika, kilit.Calisiyor, eposta.Value.Etkin,
            await db.Bildirimler.CountAsync(x => x.Eposta == EpostaDurumu.Bekliyor, ct), await db.Bildirimler.CountAsync(x => x.Eposta == EpostaDurumu.Basarisiz, ct),
            kayitlar.Select(k => k.Dto()).ToList());
    }

    public async Task<EsitlemeKaydiDto> ElleCalistir(CancellationToken ct)
    {
        b.YoneticiOlmali();
        await b.Hazirla(ct);
        return await Calistir(b.KullaniciAdi, ct);
    }

    // Zamanlanmış iş: son denemenin üzerinden aralık kadar geçtiyse çalışır (başarısızsa 15 dakikada bir dener).
    public async Task GerekiyorsaCalistir(CancellationToken ct)
    {
        if (!ayar.Value.Etkin || kilit.Calisiyor) return;
        var son = await db.EsitlemeKayitlari.AsNoTracking().OrderByDescending(e => e.Baslangic).FirstOrDefaultAsync(ct);
        var bekle = TimeSpan.FromMinutes(son is null ? 0 : son.Basarili ? ayar.Value.AralikDakika : Math.Min(15, ayar.Value.AralikDakika));
        if (son is null || b.Simdi - son.Baslangic >= bekle) await Calistir("Zamanlanmış", ct);
    }
}
