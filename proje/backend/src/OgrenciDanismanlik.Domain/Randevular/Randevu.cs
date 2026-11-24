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

    public static Randevu Olustur(Danisman danisman, Ogrenci ogrenci, DateTimeOffset bas, string kategoriId,
        string? not, GorusmeTuru tur, DateTimeOffset simdi)
    {
        if (bas <= simdi) throw new IsKuraliHatasi("Geçmiş bir saate randevu alınamaz.");
        return new Randevu
        {
            Id = $"R{Guid.NewGuid():N}"[..13],
            DanismanId = danisman.Id,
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

    public void Iptal()
    {
        if (Durum == RandevuDurumu.Iptal) throw new IsKuraliHatasi("Randevu zaten iptal edilmiş.");
        Durum = RandevuDurumu.Iptal;
    }
}
