using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Takvim;

namespace OgrenciDanismanlik.Domain.Randevular;

public sealed record Slot(DateTimeOffset Bas, bool Dolu);
public sealed record SlotGunu(DateOnly Tarih, IReadOnlyList<Slot> Slotlar);

// Danışmanın haftalık ofis saatlerinden seçilebilir randevu slotları üretir.
// Saatler KURUM saat diliminde yorumlanır (sunucu nerede çalışırsa çalışsın 10:00 = İstanbul 10:00).
// Hafta sonu ve resmî tatillerde ofis saati yoktur.
public static class SlotUretici
{
    public static IReadOnlyList<SlotGunu> Uret(
        IEnumerable<OfisSaati> ofisSaatleri, DateTimeOffset simdi, TimeZoneInfo saatDilimi,
        int gunSayisi, ISet<DateTimeOffset> dolu, int sureDk = Randevu.SureDakika)
    {
        var saatler = ofisSaatleri.ToList();
        var gunler = new List<SlotGunu>();
        var gun = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(simdi, saatDilimi).DateTime);

        while (gunler.Count < gunSayisi)
        {
            if (IsTakvimi.IsGunuMu(gun))
            {
                var slotlar = new List<Slot>();
                foreach (var aralik in saatler.Where(o => o.Gun == (int)gun.DayOfWeek).OrderBy(o => o.BasSaat))
                {
                    var bit = aralik.BitSaat;
                    for (var s = aralik.BasSaat; s.AddMinutes(sureDk) <= bit && s.AddMinutes(sureDk) > s; s = s.AddMinutes(sureDk))
                    {
                        var bas = YerelZaman(gun, s, saatDilimi);
                        if (bas > simdi) slotlar.Add(new Slot(bas, dolu.Contains(bas)));
                    }
                }
                gunler.Add(new SlotGunu(gun, slotlar));
            }
            gun = gun.AddDays(1);
        }
        return gunler;
    }

    public static DateTimeOffset YerelZaman(DateOnly gun, TimeOnly saat, TimeZoneInfo saatDilimi)
    {
        var yerel = gun.ToDateTime(saat, DateTimeKind.Unspecified);
        return new DateTimeOffset(yerel, saatDilimi.GetUtcOffset(yerel));
    }
}
