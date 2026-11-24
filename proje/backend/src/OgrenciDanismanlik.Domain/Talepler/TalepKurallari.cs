using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Talepler;

// Talebe ilişkin saf kurallar. Frontend'deki src/domain/talep.ts ile aynı davranır;
// "tek doğru kaynak" burasıdır, arayüzdeki kopya yalnızca önizleme içindir.
public static class TalepKurallari
{
    public static readonly IReadOnlyList<TalepDurumu> AcikDurumlar =
        [TalepDurumu.Alindi, TalepDurumu.Inceleniyor, TalepDurumu.Yonlendirildi, TalepDurumu.YanitBekleniyor];

    public static bool AcikMi(TalepDurumu d) => AcikDurumlar.Contains(d);

    public static string TalepNo(int yil, int sira) => $"DNS-{yil}-{sira:D5}";

    // Yanıt süresi: kategorinin SLA'sı kadar İŞ GÜNÜ (kurum saat diliminde hafta sonu atlanır).
    // Yüksek öncelikte yarıya iner (en az 1 gün), Acil'de 4 saattir.
    public static DateTimeOffset SlaBitis(DateTimeOffset olusturma, int slaGun, Oncelik oncelik, TimeZoneInfo saatDilimi)
    {
        if (oncelik == Oncelik.Acil) return olusturma.AddHours(4);
        var gun = oncelik == Oncelik.Yuksek ? Math.Max(1, (int)Math.Ceiling(slaGun / 2.0)) : slaGun;
        var yerel = TimeZoneInfo.ConvertTime(olusturma, saatDilimi);
        while (gun > 0)
        {
            yerel = yerel.AddDays(1);
            if (yerel.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday)) gun--;
        }
        return yerel;
    }
}
