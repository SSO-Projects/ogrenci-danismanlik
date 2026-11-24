using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Soyutlamalar;

// Uygulama katmanının veritabanından beklediği yüzey. Somut DbContext Infrastructure'da;
// servisler yalnızca bu arayüzü bilir. (EF Core'un DbSet tipini kullanmak bilinçli bir
// pragmatizmdir: ayrı bir depo (repository) katmanı bu ölçekte yalnızca tekrar üretirdi.)
public interface IUygulamaVeritabani
{
    DbSet<Kategori> Kategoriler { get; }
    DbSet<Sss> Sss { get; }
    DbSet<Duyuru> Duyurular { get; }
    DbSet<Ogrenci> Ogrenciler { get; }
    DbSet<Danisman> Danismanlar { get; }
    DbSet<Talep> Talepler { get; }
    DbSet<TalepSayaci> TalepSayaclari { get; }
    DbSet<Randevu> Randevular { get; }

    Task<int> SaveChangesAsync(CancellationToken ct = default);

    // Eşzamanlılık çakışmasında yeniden denemeden önce izlenen varlıkları bırakır.
    void IzlemeyiTemizle();
}

// Oturumdaki kullanıcı. API katmanı çerezdeki claim'lerden doldurur.
public interface IAktifKullanici
{
    bool GirisYapti { get; }
    Rol Rol { get; }
    string Ad { get; }
    string? OgrenciNo { get; }
    string? DanismanId { get; }
}

public sealed class KurumAyarlari
{
    public const string Bolum = "Kurum";

    // IANA adı; .NET 6+ Windows'ta da ICU üzerinden çözer.
    public string SaatDilimi { get; set; } = "Europe/Istanbul";

    public TimeZoneInfo Dilim() => TimeZoneInfo.FindSystemTimeZoneById(SaatDilimi);
}
