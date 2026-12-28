using System.Text.Json.Serialization;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Kisiler;

// Öğrenci bilgisi üniversitenin öğrenci API'sinden eşitlenir (EsitlemeServisi); burada yalnızca
// danışmanlık için gereken alanlar tutulur. Null olabilen alanları API vermez: bilinmiyorsa
// arayüzde "bilinmiyor" görünür, sıfır ya da varsayılan yazılmaz.
public sealed class Ogrenci
{
    public string No { get; set; } = "";
    public string Ad { get; set; } = "";
    public string Bolum { get; set; } = "";
    public int Sinif { get; set; }
    public decimal Gano { get; set; }
    public int Akts { get; set; }
    public int? BasarisizDers { get; set; }
    public int? DevamsizlikUyari { get; set; }
    public int? SonGorusmeGun { get; set; }
    public string DanismanId { get; set; } = "";
    public string Eposta { get; set; } = "";
    public OgrenciStatusu Statu { get; set; } = OgrenciStatusu.Aktif;
    // Çift ana dal / yan dal: her program için ayrı danışman (Yönerge Md. 6).
    public List<EkDanisman> EkDanismanlar { get; set; } = [];
    // OBİS'ten okunan bu dönemin ders kaydı durumu ve kayıtlı AKTS.
    public DersKaydiDurumu? DersKaydi { get; set; }
    public int? KayitliAkts { get; set; }
    // Kaynağın en son bildirdiği değerler. Eşitleme yalnızca kaynaktaki değer DEĞİŞİNCE uygular;
    // burada onaylanan bir danışman değişikliği OBİS'e işlenene kadar geri alınmaz.
    public string? KaynakDanismanEposta { get; set; }
    public string? KaynakDurum { get; set; } // OBİS'teki öğrenim durumu, olduğu gibi (ör. "OKUYOR")
    // Öğrencinin kendi beyanı ve aldığı burslar. Öğrenci DTO'suna girmez (oturum ve yönetim uçlarına
    // sızmaz); yalnızca öğrencinin kendisine ve asıl/program danışmanına ayrı uçlardan döner.
    public OgrenciProfili? Profil { get; set; }
    public List<BursKaydi> Burslar { get; set; } = [];

    public bool KayitKapali => YonetimKurallari.StatuKapaliMi(Statu);
}

public sealed record EkDanisman(EkProgramTuru Tur, string Program, string DanismanId);

// Haftalık tekrar eden ofis saati. Gun: 1 = Pazartesi … 5 = Cuma (DayOfWeek ile aynı sayılar).
// Saatler "SS:DD" metni olarak tutulur (API sözleşmesiyle aynı); hesapta TimeOnly'ye çevrilir.
public sealed record OfisSaati(int Gun, string Bas, string Bit)
{
    [JsonIgnore] public TimeOnly BasSaat => TimeOnly.ParseExact(Bas, "HH:mm");
    [JsonIgnore] public TimeOnly BitSaat => TimeOnly.ParseExact(Bit, "HH:mm");
}

// İzin ya da görevlendirme süresince danışmanlık vekâleti. Tarihler dahil (kurum takvimiyle).
public sealed record Vekalet(string VekilId, DateOnly Bas, DateOnly Bit, string Neden)
{
    public bool AktifMi(DateOnly bugun) => Bas <= bugun && bugun <= Bit;
}

// Süper yöneticinin kaydettiği öğretim elemanı. Danismanlik: akademik danışmanlık yapar.
// Pasif hoca giriş yapamaz. Bölümde en fazla bir aktif bölüm başkanı olur.
public sealed class Hoca
{
    public string Id { get; set; } = "";
    public string Unvan { get; set; } = "";
    public string Ad { get; set; } = "";
    public string Soyad { get; set; } = "";
    public string Eposta { get; set; } = "";
    public string? Telefon { get; set; }
    public string BirimId { get; set; } = "";
    public string BolumId { get; set; } = "";
    public string Ofis { get; set; } = "";
    public List<OfisSaati> OfisSaatleri { get; set; } = [];
    public bool Danismanlik { get; set; }
    public bool BolumBaskani { get; set; }
    public bool Aktif { get; set; } = true;
    public Vekalet? Vekalet { get; set; }
    public DateTimeOffset Olusturma { get; set; }

    public string TamAd => $"{Unvan} {Ad} {Soyad}".Trim();
    // Giriş: aktif ve (danışmanlık yapan ya da bölüm başkanı)
    public bool GirisYapabilir => Aktif && (Danismanlik || BolumBaskani);
}

public sealed class Yonetici
{
    public string Id { get; set; } = "";
    public string Ad { get; set; } = "";
    public string Gorev { get; set; } = "";
    public string? Eposta { get; set; }
    public bool Aktif { get; set; } = true; // yönetici rolü TekSifre'de kaldırılınca kapanır
}

// TekSifre hesabı ↔ sistemdeki kişi. Eşleşme TekSifre'nin değişmeyen kimliğiyle (sub) yapılır; e-posta
// ve numara yalnızca ilk girişte kişiyi bulmak için kullanılır. Bir hesabın iki görevi olabilir
// (öğretim elemanı + yönetici); SonRol en son hangi görevle çalıştığıdır.
public sealed class Hesap
{
    public string Sub { get; set; } = "";
    public string? OgrenciNo { get; set; }
    public string? HocaId { get; set; }
    public string? YoneticiId { get; set; }
    public Rol SonRol { get; set; }
    public DateTimeOffset SonGiris { get; set; }
}
