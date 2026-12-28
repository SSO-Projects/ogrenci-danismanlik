using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;
using OgrenciDanismanlik.Infrastructure.Veritabani;

namespace OgrenciDanismanlik.Infrastructure.Tohum;

// Gömülü JSON kaynaklarını okur. Hepsi frontend/src'den `npm run katalog:aktar` ile üretilir;
// elle düzenlenmez.
internal static class Kaynak
{
    public static T Oku<T>(string ad)
    {
        var asm = typeof(Kaynak).Assembly;
        using var akis = asm.GetManifestResourceStream($"OgrenciDanismanlik.Infrastructure.Tohum.{ad}")
            ?? throw new InvalidOperationException($"Tohum dosyası bulunamadı: {ad}");
        return JsonSerializer.Deserialize<T>(akis, JsonAyarlari.Secenekler)!;
    }

    public static JsonNode Agac(string ad)
    {
        using var akis = typeof(Kaynak).Assembly.GetManifestResourceStream($"OgrenciDanismanlik.Infrastructure.Tohum.{ad}")
            ?? throw new InvalidOperationException($"Tohum dosyası bulunamadı: {ad}");
        return JsonNode.Parse(akis)!;
    }
}

// Form tanımları ve akademik birimler: kodla birlikte dağıtılır, uygulama boyunca değişmez.
public sealed class SabitKatalog : ISabitKatalog
{
    public IReadOnlyList<FormTanimi> Formlar { get; } = Kaynak.Oku<List<FormTanimi>>("formlar.json");
    public IReadOnlyList<AkademikBirim> Birimler { get; } = Kaynak.Oku<List<AkademikBirim>>("birimler.json");
    public IReadOnlyList<StandartBurs> StandartBurslar { get; } = Kaynak.Oku<List<StandartBurs>>("standart-burslar.json");
    public IReadOnlyList<BursKriteri> VarsayilanBursKriterleri { get; } = Kaynak.Oku<List<BursKriteri>>("burs-kriterleri.json");
    public IReadOnlyList<string> Iller { get; } = Kaynak.Oku<List<string>>("iller.json");
}

// Boş veritabanına ilk veriyi yazar.
//  - Katalog (kategoriler.json, sss.json): üretimde de gerekir.
//  - Demo verisi (demo.json; kurgusal hocalar, öğrenciler, talepler, başvurular…): yalnızca
//    Demo:Etkin=true iken. Frontend'in mock adaptörüyle aynı veridir; tarihler üretim anına göre
//    olduğundan yüklenirken tam hafta katları kadar ileri kaydırılır (gün ve saat korunur). Üretim anına
//    göre geçmişte kalan kayıt aşağı, gelecekte olan yukarı yuvarlanır: demo hangi gün açılırsa açılsın
//    yaklaşan randevu gelecekte, eski talep geçmişte kalır.
public static partial class TohumVerisi
{
    public static async Task KatalogYukle(UygulamaDbContext db, CancellationToken ct = default)
    {
        var kaynak = Kaynak.Oku<List<Kategori>>("kategoriler.json");
        foreach (var k in kaynak)
            for (var i = 0; i < k.Baglantilar.Count; i++) k.Baglantilar[i].Sira = i;

        var mevcut = await db.Kategoriler.ToListAsync(ct);
        if (mevcut.Count == 0)
        {
            db.Kategoriler.AddRange(kaynak);
            db.Sss.AddRange(Kaynak.Oku<List<Sss>>("sss.json"));
        }
        else
        {
            // Eski sürümle kurulmuş veritabanı: yalnızca EKSİK olanı tamamla (bağlantısı hiç
            // olmayan kategoriye bağlantı ekle). Yönetici elle bir şey değiştirdiyse ezilmez.
            foreach (var m in mevcut.Where(m => m.Baglantilar.Count == 0))
                if (kaynak.Find(k => k.Id == m.Id) is { Baglantilar.Count: > 0 } k)
                    m.Baglantilar.AddRange(k.Baglantilar);
        }
        await db.SaveChangesAsync(ct);
    }

    [GeneratedRegex(@"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$")] private static partial Regex ZamanDeseni();
    [GeneratedRegex(@"^\d{4}-\d{2}-\d{2}$")] private static partial Regex GunDeseni();

    private readonly record struct Kayma(DateTimeOffset Uretim, int Gecmis, int Gelecek);

    // JSON ağacındaki her tarih/zaman metnini ileri kaydırır.
    private static void Kaydir(JsonNode? dugum, Kayma gun)
    {
        switch (dugum)
        {
            case JsonObject o:
                foreach (var (ad, deger) in o.ToList())
                {
                    if (deger is JsonValue v && v.TryGetValue<string>(out var s) && Kaydirilmis(s, gun) is { } yeni) o[ad] = yeni;
                    else Kaydir(deger, gun);
                }
                break;
            case JsonArray a:
                for (var i = 0; i < a.Count; i++)
                {
                    if (a[i] is JsonValue v && v.TryGetValue<string>(out var s) && Kaydirilmis(s, gun) is { } yeni) a[i] = yeni;
                    else Kaydir(a[i], gun);
                }
                break;
        }
    }

    private static string? Kaydirilmis(string s, Kayma k)
    {
        if (ZamanDeseni().IsMatch(s) && DateTimeOffset.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.None, out var z))
            return z.AddDays(z > k.Uretim ? k.Gelecek : k.Gecmis).ToString("O", CultureInfo.InvariantCulture);
        if (GunDeseni().IsMatch(s) && DateOnly.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
            return d.AddDays(d > DateOnly.FromDateTime(k.Uretim.UtcDateTime) ? k.Gelecek : k.Gecmis).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        return null;
    }

    private sealed record EkTohum(string Ad, long Boyut, string? Tur);
    private sealed record GecmisTohum(DateTimeOffset Zaman, GecmisTuru Tur, TalepDurumu? Durum, string Metin, string Yazar);
    private sealed record MesajTohum(string Id, DateTimeOffset Zaman, MesajYazari Yazar, string YazarAd, string Metin);
    private sealed record TalepTohum(string Id, string OgrenciNo, string OgrenciAd, string KategoriId, string Baslik, string Aciklama, Oncelik Oncelik,
        TalepDurumu Durum, bool Gizli, IletisimTercihi Iletisim, List<EkTohum> Ekler, string AtananBirim, DateTimeOffset Olusturma,
        DateTimeOffset Guncelleme, DateTimeOffset SlaBitis, List<GecmisTohum> Gecmis, List<MesajTohum> Mesajlar);
    private sealed record RandevuTohum(string Id, string DanismanId, string OgrenciNo, string OgrenciAd, DateTimeOffset Bas, int SureDk,
        string KategoriId, string Not, GorusmeTuru Tur, RandevuDurumu Durum, DateTimeOffset Olusturma);
    private sealed record DersKaydiTohum(DersKaydiDurumu Durum, int Akts);
    private sealed record NotTohum(string Metin, DateTimeOffset Guncelleme, string? Yazan);

    public static async Task DemoYukle(UygulamaDbContext db, TimeZoneInfo dilim, DateTimeOffset simdi, CancellationToken ct = default)
    {
        if (await db.Ogrenciler.AnyAsync(ct) || await db.Hocalar.AnyAsync(ct)) return;

        var agac = Kaynak.Agac("demo.json");
        var uretim = DateTimeOffset.Parse(agac["uretim"]!.GetValue<string>(), CultureInfo.InvariantCulture);
        var hafta = Math.Max(0, (simdi - uretim).TotalDays / 7);
        Kaydir(agac, new Kayma(uretim, (int)Math.Floor(hafta) * 7, (int)Math.Ceiling(hafta) * 7));
        T Bolum<T>(string ad) => agac[ad].Deserialize<T>(JsonAyarlari.Secenekler)!;

        db.Hocalar.AddRange(Bolum<List<Hoca>>("hocalar"));
        db.Yoneticiler.AddRange(Bolum<List<Yonetici>>("yoneticiler"));

        var dersKaydi = Bolum<Dictionary<string, DersKaydiTohum>>("dersKaydi");
        var ogrenciler = Bolum<List<Ogrenci>>("ogrenciler");
        var profiller = Bolum<Dictionary<string, OgrenciProfili>>("profiller");
        var burslar = Bolum<Dictionary<string, List<BursKaydi>>>("burslar");
        foreach (var o in ogrenciler)
        {
            if (dersKaydi.TryGetValue(o.No, out var dk)) { o.DersKaydi = dk.Durum; o.KayitliAkts = dk.Akts; }
            if (profiller.TryGetValue(o.No, out var p)) o.Profil = p;
            if (burslar.TryGetValue(o.No, out var b)) o.Burslar = b;
        }
        db.Ogrenciler.AddRange(ogrenciler);

        foreach (var t in Bolum<List<TalepTohum>>("talepler"))
            db.Talepler.Add(Talep.Geri(t.Id, t.OgrenciNo, t.OgrenciAd, t.KategoriId, t.Baslik, t.Aciklama, t.Oncelik, t.Durum, t.Gizli, t.Iletisim,
                t.AtananBirim, t.Olusturma, t.Guncelleme, t.SlaBitis, t.Ekler.Select(e => new Ek(e.Ad, e.Boyut, e.Tur)),
                t.Gecmis.Select(g => (g.Zaman, g.Tur, g.Durum, g.Metin, g.Yazar)), t.Mesajlar.Select(m => (m.Id, m.Zaman, m.Yazar, m.YazarAd, m.Metin))));

        foreach (var r in Bolum<List<RandevuTohum>>("randevular"))
            db.Randevular.Add(Randevu.Geri(r.Id, r.DanismanId, r.OgrenciNo, r.OgrenciAd, r.Bas, r.SureDk, r.KategoriId, r.Not, r.Tur, r.Durum, r.Olusturma));

        db.Duyurular.AddRange(Bolum<List<Duyuru>>("duyurular"));

        var basvurular = Bolum<List<Basvuru>>("basvurular");
        foreach (var b in basvurular) b.OgrenciNo = b.Ogrenci.No;
        db.Basvurular.AddRange(basvurular);

        db.Dosyalar.AddRange(Bolum<List<Dosya>>("dosyalar"));
        foreach (var (id, icerik) in Bolum<Dictionary<string, string>>("dosyaIcerikleri"))
            db.DosyaIcerikleri.Add(new DosyaIcerigi { DosyaId = id, Icerik = Convert.FromBase64String(icerik) });

        db.Gorusmeler.AddRange(Bolum<List<Gorusme>>("gorusmeler"));
        foreach (var (no, n) in Bolum<Dictionary<string, NotTohum>>("danismanNotlari"))
            db.DanismanNotlari.Add(new DanismanNotu { OgrenciNo = no, Metin = n.Metin, Guncelleme = n.Guncelleme, Yazan = n.Yazan });
        db.Bildirimler.AddRange(Bolum<List<Bildirim>>("bildirimler"));

        var yil = TimeZoneInfo.ConvertTime(simdi, dilim).Year;
        db.TalepSayaclari.Add(new TalepSayaci { Yil = yil, SonSira = agac["sonTalepSira"]!.GetValue<int>() });
        db.Sayaclar.Add(new Sayac { Ad = $"basvuru-{yil}", SonSira = agac["sonBasvuruSira"]!.GetValue<int>() });

        await db.SaveChangesAsync(ct);
    }
}
