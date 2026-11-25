using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Randevular;

public sealed class Randevu
{
    public const int SureDakika = 20;

    public string Id { get; private set; } = "";
    public string DanismanId { get; private set; } = "";
    public string OgrenciNo { get; private set; } = "";
    public string OgrenciAd { get; private set; } = "";
    public DateTimeOffset Bas { get; private set; }
    public int SureDk { get; private set; } = SureDakika;
    public string KategoriId { get; private set; } = "";
    public string Not { get; private set; } = "";
    public GorusmeTuru Tur { get; private set; }
    public RandevuDurumu Durum { get; private set; }
    public DateTimeOffset Olusturma { get; private set; }

    private Randevu() { } // EF Core

    // danismanId: öğrencinin o günkü muhatabı (danışmanı izindeyse vekili).
    public static Randevu Olustur(string danismanId, Ogrenci ogrenci, DateTimeOffset bas, string kategoriId,
        string? not, GorusmeTuru tur, DateTimeOffset simdi)
    {
        if (bas <= simdi) throw new IsKuraliHatasi("Geçmiş bir saate randevu alınamaz.");
        return new Randevu
        {
            Id = $"R{Guid.NewGuid():N}"[..13],
            DanismanId = danismanId,
            OgrenciNo = ogrenci.No,
            OgrenciAd = ogrenci.Ad,
            Bas = bas,
            KategoriId = kategoriId,
            Not = not?.Trim() ?? "",
            Tur = tur,
            Durum = RandevuDurumu.Onaylandi,
            Olusturma = simdi,
        };
    }

    // Kayıtlı veriden (tohum, içe aktarım) aynen geri kurar; kurallardan geçmez.
    public static Randevu Geri(string id, string danismanId, string ogrenciNo, string ogrenciAd, DateTimeOffset bas, int sureDk,
        string kategoriId, string not, GorusmeTuru tur, RandevuDurumu durum, DateTimeOffset olusturma) => new()
    {
        Id = id, DanismanId = danismanId, OgrenciNo = ogrenciNo, OgrenciAd = ogrenciAd, Bas = bas, SureDk = sureDk,
        KategoriId = kategoriId, Not = not, Tur = tur, Durum = durum, Olusturma = olusturma,
    };

    public void Iptal()
    {
        if (Durum == RandevuDurumu.Iptal) throw new IsKuraliHatasi("Randevu zaten iptal edilmiş.");
        Durum = RandevuDurumu.Iptal;
    }
}
