using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Danismanlik;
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
    DbSet<Hoca> Hocalar { get; }
    DbSet<Yonetici> Yoneticiler { get; }
    DbSet<Talep> Talepler { get; }
    DbSet<TalepSayaci> TalepSayaclari { get; }
    DbSet<Randevu> Randevular { get; }
    DbSet<Basvuru> Basvurular { get; }
    DbSet<Dosya> Dosyalar { get; }
    DbSet<DosyaIcerigi> DosyaIcerikleri { get; }
    DbSet<Gorusme> Gorusmeler { get; }
    DbSet<DanismanNotu> DanismanNotlari { get; }
    DbSet<AtamaKaydi> AtamaKayitlari { get; }
    DbSet<Bildirim> Bildirimler { get; }
    DbSet<Sayac> Sayaclar { get; }
    DbSet<BursKriterSeti> BursKriterSetleri { get; }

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
    string? YoneticiId { get; }
}

// Kod ile birlikte dağıtılan sabit katalog: form tanımları ve akademik birimler
// (frontend/src/data'dan `npm run katalog:aktar` ile aktarılır).
public interface ISabitKatalog
{
    IReadOnlyList<FormTanimi> Formlar { get; }
    IReadOnlyList<AkademikBirim> Birimler { get; }
    IReadOnlyList<StandartBurs> StandartBurslar { get; }
    IReadOnlyList<BursKriteri> VarsayilanBursKriterleri { get; } // süper yönetici değiştirene kadar geçerli
    IReadOnlyList<string> Iller { get; }
}

public sealed class KurumAyarlari
{
    public const string Bolum = "Kurum";

    // IANA adı; .NET 6+ Windows'ta da ICU üzerinden çözer.
    public string SaatDilimi { get; set; } = "Europe/Istanbul";

    public TimeZoneInfo Dilim() => TimeZoneInfo.FindSystemTimeZoneById(SaatDilimi);
}
