using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Servisler;

// Bildirimlerin e-posta kopyalarını gönderir. Gönderilemeyen ileti artan aralıklarla yeniden denenir.
public sealed class EpostaKuyrugu(IUygulamaVeritabani db, IEpostaGonderici gonderici, IOptions<EpostaAyarlari> ayar, TimeProvider saat, ILogger<EpostaKuyrugu> gunluk)
{
    private const int EnFazlaDeneme = 5;

    public async Task<int> Isle(CancellationToken ct)
    {
        if (!ayar.Value.Etkin) return 0;
        var simdi = saat.GetUtcNow();
        var bekleyen = await db.Bildirimler.Where(x => x.Eposta == EpostaDurumu.Bekliyor && (x.EpostaSonraki == null || x.EpostaSonraki <= simdi))
            .OrderBy(x => x.Zaman).Take(25).ToListAsync(ct);
        var gonderilen = 0;
        foreach (var x in bekleyen)
        {
            var adresler = await Adresler(x.Alici, ct);
            if (adresler.Count == 0) { x.Eposta = EpostaDurumu.Yok; await db.SaveChangesAsync(ct); continue; }
            try
            {
                foreach (var adres in adresler) await gonderici.Gonder(new EpostaIletisi(adres, x.Baslik, Metin(x)), ct);
                x.Eposta = EpostaDurumu.Gonderildi;
                gonderilen++;
            }
            catch (Exception e) when (e is not OperationCanceledException)
            {
                x.EpostaDeneme++;
                x.Eposta = x.EpostaDeneme >= EnFazlaDeneme ? EpostaDurumu.Basarisiz : EpostaDurumu.Bekliyor;
                x.EpostaSonraki = simdi.AddMinutes(Math.Pow(4, x.EpostaDeneme)); // 4, 16, 64, 256 dakika
                gunluk.LogWarning(e, "E-posta gönderilemedi: {Bildirim}, deneme {Deneme}", x.Id, x.EpostaDeneme);
            }
            await db.SaveChangesAsync(ct); // tek tek yazılır: yarıda kesilirse gönderilen yeniden gitmez
        }
        return gonderilen;
    }

    private async Task<IReadOnlyList<string>> Adresler(string alici, CancellationToken ct)
    {
        var ayrac = alici.IndexOf(':');
        var (tur, kimlik) = (alici[..ayrac], alici[(ayrac + 1)..]);
        var liste = tur switch
        {
            "ogrenci" => await db.Ogrenciler.Where(o => o.No == kimlik).Select(o => (string?)o.Eposta).ToListAsync(ct),
            "danisman" => await db.Hocalar.Where(h => h.Id == kimlik && h.Aktif).Select(h => (string?)h.Eposta).ToListAsync(ct),
            "yonetici" => await db.Yoneticiler.Where(y => y.Aktif && (kimlik == "*" || y.Id == kimlik)).Select(y => y.Eposta).ToListAsync(ct),
            "birim" => await db.BirimIletisimleri.Where(x => x.Birim == kimlik).Select(x => (string?)x.Eposta).ToListAsync(ct),
            _ => [],
        };
        return liste.Where(x => !string.IsNullOrWhiteSpace(x)).Select(x => x!).ToList();
    }

    private string Metin(Bildirim x)
    {
        var kok = ayar.Value.SiteAdresi.TrimEnd('/');
        var baglanti = kok.Length > 0 && !x.Alici.StartsWith("birim:", StringComparison.Ordinal) ? $"\n\nAyrıntılar: {kok}{x.Baglanti ?? "/"}" : "";
        return $"{x.Metin}{baglanti}\n\nBu ileti {ayar.Value.GonderenAd} tarafından otomatik gönderildi; yanıtlama.";
    }
}

// Süresi yaklaşan ve geçen işler, görüşme takipleri ve randevu hatırlatmaları; eski kayıtların temizliği.
public sealed class HatirlatmaServisi(IUygulamaVeritabani db, Baglam b, IOptions<IsletimAyarlari> ayar)
{
    public async Task<int> Calistir(CancellationToken ct)
    {
        await b.Hazirla(ct);
        var simdi = b.Simdi;
        var yarin = simdi.AddDays(1);
        var adaylar = new List<(string Anahtar, Action Bildir)>();

        // Danışmanın yanıtlaması gereken talepler (birime yönlendirilen ve öğrenciden yanıt beklenen sayılmaz; gizli talep danışmana sızmaz)
        var talepler = await db.Talepler.AsNoTracking().Where(t => !t.Gizli && (t.Durum == TalepDurumu.Alindi || t.Durum == TalepDurumu.Inceleniyor) && t.SlaBitis <= yarin).ToListAsync(ct);
        foreach (var t in talepler)
        {
            if (b.OgrenciBul(t.OgrenciNo) is not { } o) continue;
            var gecti = t.SlaBitis <= simdi;
            adaylar.Add(($"talep-{(gecti ? "gecti" : "yaklasti")}:{t.Id}", () => b.DanismanaBildir(o, gecti ? "Talebin yanıt süresi geçti" : "Talebin yanıt süresi doluyor",
                $"{o.Ad} ({o.No}) · {t.Baslik}: süre {(gecti ? "doldu" : "bitiyor")} ({b.TarihSaat(t.SlaBitis)}).", "/")));
        }

        // Son tarihi olan dilekçeler (danışman adımında bekleyenler)
        var sinir = b.Bugun.AddDays(2);
        var basvurular = (await db.Basvurular.AsNoTracking().Where(x => x.Durum == BasvuruDurumu.Onayda && !x.Gizli).ToListAsync(ct))
            .Where(x => x.SonTarih is { } s && s <= sinir && x.AktifAdim?.Rol == OnayRolu.Danisman);
        foreach (var x in basvurular)
        {
            var sorumlu = b.BasvuruDanismani(x);
            var kisi = b.AktifVekil(sorumlu)?.Id ?? sorumlu;
            if (kisi is null) continue;
            adaylar.Add(($"basvuru:{x.No}", () => b.Bildir($"danisman:{kisi}", x.SonTarih < b.Bugun ? "Dilekçenin son tarihi geçti" : "Dilekçenin son tarihi yaklaşıyor",
                $"{x.Ogrenci.Ad} ({x.OgrenciNo}) · {x.FormAd}: son tarih {x.SonTarih:dd.MM.yyyy}, onayın bekleniyor.", $"/basvurular/{x.No}")));
        }

        // Danışmanın kendine koyduğu görüşme takipleri
        foreach (var g in (await db.Gorusmeler.AsNoTracking().Where(g => g.TakipTarihi != null && g.TakipTamam != true).ToListAsync(ct))
            .Where(g => TakipGunu(g.TakipTarihi!) is { } gun && gun <= b.Bugun))
            if (b.OgrenciBul(g.OgrenciNo) is { KayitKapali: false } o)
                adaylar.Add(($"takip:{g.Id}:{g.TakipTarihi}", () => b.Bildir($"danisman:{o.DanismanId}", "Görüşme takibi günü geldi", $"{o.Ad} ({o.No}) ile yaptığın görüşmenin takip günü.", $"/ogrenci/{o.No}/gorusmeler")));

        // 24 saat içindeki randevular: iki tarafa da
        foreach (var r in await db.Randevular.AsNoTracking().Where(r => r.Durum == RandevuDurumu.Onaylandi && r.Bas > simdi && r.Bas <= yarin).ToListAsync(ct))
            adaylar.Add(($"randevu:{r.Id}", () =>
            {
                b.Bildir($"ogrenci:{r.OgrenciNo}", "Randevun yaklaşıyor", $"Danışmanınla görüşmen {b.TarihSaat(r.Bas)}. Gelemeyeceksen iptal et; saat başkasına açılsın.", "/randevu");
                b.Bildir($"danisman:{r.DanismanId}", "Randevu hatırlatması", $"{r.OgrenciAd} ({r.OgrenciNo}): {b.TarihSaat(r.Bas)}.", "/randevularim");
            }));

        var anahtarlar = adaylar.Select(a => a.Anahtar).ToList();
        var gonderilen = (await db.GonderilenHatirlatmalar.AsNoTracking().Where(h => anahtarlar.Contains(h.Anahtar)).Select(h => h.Anahtar).ToListAsync(ct)).ToHashSet();
        var sayi = 0;
        foreach (var (anahtar, bildir) in adaylar)
        {
            if (!gonderilen.Add(anahtar)) continue;
            bildir();
            db.GonderilenHatirlatmalar.Add(new GonderilenHatirlatma { Anahtar = anahtar, Zaman = simdi });
            sayi++;
        }
        await db.SaveChangesAsync(ct);
        return sayi;
    }

    private DateOnly? TakipGunu(string s) =>
        DateOnly.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var g) ? g
        : DateTimeOffset.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var z) ? DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(z, b.Dilim).DateTime) : null;

    // Saklama süresi dolan bildirimler ve erişim kayıtları silinir. Talep, başvuru ve görüşmelere dokunulmaz:
    // onların saklama süresi kurumun arşiv kararıdır.
    public async Task Temizle(CancellationToken ct)
    {
        var bildirim = b.Simdi.AddDays(-ayar.Value.BildirimSaklamaGun);
        var erisim = b.Simdi.AddDays(-ayar.Value.ErisimSaklamaGun);
        await db.Bildirimler.Where(x => x.Zaman < bildirim && x.Eposta != EpostaDurumu.Bekliyor).ExecuteDeleteAsync(ct);
        await db.ErisimKayitlari.Where(x => x.Zaman < erisim).ExecuteDeleteAsync(ct);
    }
}
