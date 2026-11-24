namespace OgrenciDanismanlik.Domain.Kisiler;

// Öğrenci ve danışman bilgisi gerçek sistemde OBS'den eşitlenir;
// burada yalnızca danışmanlık için gereken alanlar tutulur.
public sealed class Ogrenci
{
    public string No { get; set; } = "";
    public string Ad { get; set; } = "";
    public string Bolum { get; set; } = "";
    public int Sinif { get; set; }
    public decimal Gano { get; set; }
    public int Akts { get; set; }
    public int BasarisizDers { get; set; }
    public int DevamsizlikUyari { get; set; }
    public int SonGorusmeGun { get; set; }
    public string DanismanId { get; set; } = "";
    public string Eposta { get; set; } = "";
}

public sealed class Danisman
{
    public string Id { get; set; } = "";
    public string Ad { get; set; } = "";
    public string Bolum { get; set; } = "";
    public string Ofis { get; set; } = "";
    public string Eposta { get; set; } = "";
    public List<OfisSaati> OfisSaatleri { get; set; } = [];
}

// Haftalık tekrar eden ofis saati. Gun: 1 = Pazartesi … 5 = Cuma (DayOfWeek ile aynı sayılar).
public sealed class OfisSaati
{
    public int Gun { get; set; }
    public TimeOnly Bas { get; set; }
    public TimeOnly Bit { get; set; }
}
