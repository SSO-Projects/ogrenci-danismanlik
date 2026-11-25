using System.Reflection;
using System.Text.Json;

namespace OgrenciDanismanlik.Domain.Takvim;

// Kurum takvimi: hafta sonu ve resmî tatiller iş günü sayılmaz. Talep yanıt süresi (SLA),
// dilekçe son günü ve randevu slotları bunu kullanır. Tatil listesi frontend'deki
// src/domain/takvim.ts'ten `npm run katalog:aktar` ile tatiller.json'a aktarılır (tek kaynak).
public static class IsTakvimi
{
    private static readonly Dictionary<DateOnly, string> Tatiller = Yukle();

    private static Dictionary<DateOnly, string> Yukle()
    {
        using var akis = Assembly.GetExecutingAssembly().GetManifestResourceStream("OgrenciDanismanlik.Domain.Takvim.tatiller.json")
            ?? throw new InvalidOperationException("tatiller.json gömülü kaynak olarak bulunamadı.");
        var ham = JsonSerializer.Deserialize<Dictionary<string, string>>(akis) ?? [];
        return ham.ToDictionary(x => DateOnly.ParseExact(x.Key, "yyyy-MM-dd"), x => x.Value);
    }

    public static string? TatilAdi(DateOnly gun) => Tatiller.GetValueOrDefault(gun);

    public static bool IsGunuMu(DateOnly gun) => gun.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday) && !Tatiller.ContainsKey(gun);

    // Başlangıçtan sonraki N. iş günü.
    public static DateOnly IsGunuEkle(DateOnly baslangic, int gun)
    {
        var t = baslangic;
        while (gun > 0)
        {
            t = t.AddDays(1);
            if (IsGunuMu(t)) gun--;
        }
        return t;
    }

    // Saat korunarak (kurum saat diliminde) N iş günü ileri.
    public static DateTimeOffset IsGunuEkle(DateTimeOffset baslangic, int gun, TimeZoneInfo dilim)
    {
        var yerel = TimeZoneInfo.ConvertTime(baslangic, dilim);
        var hedef = IsGunuEkle(DateOnly.FromDateTime(yerel.DateTime), gun);
        var zaman = hedef.ToDateTime(TimeOnly.FromDateTime(yerel.DateTime), DateTimeKind.Unspecified);
        return new DateTimeOffset(zaman, dilim.GetUtcOffset(zaman));
    }
}