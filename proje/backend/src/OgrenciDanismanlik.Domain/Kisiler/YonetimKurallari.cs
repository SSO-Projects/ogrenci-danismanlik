using System.Globalization;
using System.Text.RegularExpressions;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Kisiler;

// Akademik yapı: fakülte/enstitü/yüksekokul listesi selcuk.edu.tr'den alınır (birimler.json).
// Aktif: birim bu sistemde açık mı (şimdilik yalnızca pilot Teknoloji Fakültesi).
public sealed record Bolum(string Id, string Ad, string Url);

public sealed record AkademikBirim(string Id, string Ad, BirimTuru Tur, string Url, IReadOnlyList<Bolum> Bolumler, bool Aktif);

// Öğretim elemanı kaydının yönetici formundan gelen alanları.
public sealed record HocaBilgisi(string Unvan, string Ad, string Soyad, string Eposta, string? Telefon, string BirimId, string BolumId,
    string Ofis, IReadOnlyList<OfisSaati> OfisSaatleri, bool Danismanlik, bool BolumBaskani);

// Yönetim iş kuralları (saf). Frontend'deki src/domain/yonetim.ts ile aynı davranır.
public static partial class YonetimKurallari
{
    private static readonly CultureInfo Tr = CultureInfo.GetCultureInfo("tr-TR");

    public static readonly IReadOnlyList<string> Unvanlar =
        ["Prof. Dr.", "Doç. Dr.", "Dr. Öğr. Üyesi", "Öğr. Gör. Dr.", "Öğr. Gör.", "Arş. Gör. Dr.", "Arş. Gör."];

    public static readonly IReadOnlyDictionary<int, string> GunAdlari = new Dictionary<int, string>
    {
        [1] = "Pazartesi", [2] = "Salı", [3] = "Çarşamba", [4] = "Perşembe", [5] = "Cuma",
    };

    // Bölüm başkanı ve dekanlık rolleri gelene kadar süper yöneticinin işlediği formlar.
    public const string DanismanDegisikligiFormu = "danisman-degisikligi";
    public static readonly IReadOnlyList<string> YoneticiFormlari = [DanismanDegisikligiFormu];
    public const string BolumAdimi = "Bölüm Başkanlığı";

    public static string StatuAdi(OgrenciStatusu s) => s switch
    {
        OgrenciStatusu.Aktif => "Aktif",
        OgrenciStatusu.Hazirlik => "Hazırlık",
        OgrenciStatusu.Dondurmus => "Kayıt dondurmuş",
        OgrenciStatusu.Degisimde => "Değişimde",
        OgrenciStatusu.Mezun => "Mezun",
        OgrenciStatusu.Ayrildi => "Ayrıldı",
        OgrenciStatusu.Ozel => "Özel öğrenci",
        _ => s.ToString(),
    };

    // Kaydı kapanan öğrenciler: danışman listesinde görünmez, yeni başvuru/talep/randevu açamaz.
    public static bool StatuKapaliMi(OgrenciStatusu s) => s is OgrenciStatusu.Mezun or OgrenciStatusu.Ayrildi;

    public static string BolumAdi(IEnumerable<AkademikBirim> birimler, string birimId, string bolumId) =>
        birimler.FirstOrDefault(b => b.Id == birimId)?.Bolumler.FirstOrDefault(b => b.Id == bolumId)?.Ad ?? "";

    // "Dr. Öğr. Üyesi Ayşe Nur Demir" → unvan, ad, soyad. Tanınmayan unvan ada karışmasın diye boş döner.
    public static (string Unvan, string Ad, string Soyad) AdiAyir(string unvanAdSoyad)
    {
        var tam = string.Join(' ', unvanAdSoyad.Split(' ', StringSplitOptions.RemoveEmptyEntries));
        var unvan = Unvanlar.OrderByDescending(u => u.Length).FirstOrDefault(u => tam.StartsWith(u + " ", StringComparison.OrdinalIgnoreCase)) ?? "";
        var ad = tam[unvan.Length..].Trim();
        var son = ad.LastIndexOf(' ');
        return son < 0 ? (unvan, ad, "") : (unvan, ad[..son], ad[(son + 1)..]);
    }

    [GeneratedRegex(@"^([01]\d|2[0-3]):[0-5]\d$")] private static partial Regex SaatDeseni();
    [GeneratedRegex(@"^[^\s@]+@[^\s@]+\.edu\.tr$", RegexOptions.IgnoreCase)] private static partial Regex EpostaDeseni();
    [GeneratedRegex(@"^[\d\s()+-]{7,20}$")] private static partial Regex TelefonDeseni();

    // Kaydedilmeden önce: boşlukları kırp, e-postayı küçült, ofis saatlerini sırala.
    public static HocaBilgisi Temizle(HocaBilgisi g) => g with
    {
        Ad = g.Ad.Trim(),
        Soyad = g.Soyad.Trim(),
        Eposta = g.Eposta.Trim().ToLower(Tr),
        Telefon = string.IsNullOrWhiteSpace(g.Telefon) ? null : g.Telefon.Trim(),
        Ofis = g.Ofis.Trim(),
        OfisSaatleri = g.OfisSaatleri.OrderBy(s => s.Gun).ThenBy(s => s.Bas, StringComparer.Ordinal).ToList(),
    };

    // İlk hata (yoksa null). digerEpostalar: aynı e-postanın ikinci kez kaydedilmesini önlemek için.
    public static string? HocaHatasi(HocaBilgisi g, IReadOnlyList<AkademikBirim> birimler, IEnumerable<string> digerEpostalar)
    {
        if (!Unvanlar.Contains(g.Unvan)) return "Unvan seç.";
        if (g.Ad.Trim().Length < 2) return "Adı yaz.";
        if (g.Soyad.Trim().Length < 2) return "Soyadı yaz.";
        var eposta = g.Eposta.Trim().ToLower(Tr);
        if (!EpostaDeseni().IsMatch(eposta)) return "Kurumsal e-posta adresi yaz (… .edu.tr).";
        if (digerEpostalar.Any(e => e.ToLower(Tr) == eposta)) return "Bu e-posta ile kayıtlı bir öğretim elemanı zaten var.";
        if (!string.IsNullOrWhiteSpace(g.Telefon) && !TelefonDeseni().IsMatch(g.Telefon.Trim())) return "Telefonu yalnızca rakamla yaz.";
        var birim = birimler.FirstOrDefault(b => b.Id == g.BirimId);
        if (birim is null) return "Birim seç.";
        if (!birim.Aktif) return $"{birim.Ad} henüz sisteme alınmadı; şimdilik yalnızca pilot fakülteye kayıt yapılır.";
        if (!birim.Bolumler.Any(b => b.Id == g.BolumId)) return "Bölüm seç.";
        if (g.Ofis.Trim().Length < 2) return "Ofis bilgisini yaz (blok, oda).";
        return OfisSaatleriHatasi(g.OfisSaatleri, g.Danismanlik);
    }

    public static string? OfisSaatleriHatasi(IReadOnlyList<OfisSaati> saatler, bool danismanlik)
    {
        if (danismanlik && saatler.Count == 0)
            return "Danışmanlık yapan öğretim elemanı için en az bir ofis saati gir; öğrenciler randevuyu bu saatlerden alır.";
        foreach (var s in saatler)
        {
            if (!GunAdlari.ContainsKey(s.Gun)) return "Ofis saati günü hafta içi olmalı.";
            if (!SaatDeseni().IsMatch(s.Bas) || !SaatDeseni().IsMatch(s.Bit)) return "Ofis saatlerini SS:DD biçiminde yaz.";
            if (string.CompareOrdinal(s.Bas, s.Bit) >= 0) return $"{GunAdlari[s.Gun]}: bitiş saati başlangıçtan sonra olmalı.";
        }
        var sirali = saatler.OrderBy(s => s.Gun).ThenBy(s => s.Bas, StringComparer.Ordinal).ToList();
        for (var i = 1; i < sirali.Count; i++)
            if (sirali[i - 1].Gun == sirali[i].Gun && string.CompareOrdinal(sirali[i].Bas, sirali[i - 1].Bit) < 0)
                return $"{GunAdlari[sirali[i].Gun]}: ofis saatleri çakışıyor.";
        return null;
    }

    // adaylar: aktif ve danışmanlık yapan diğer öğretim elemanlarının kimlikleri.
    public static string? VekaletHatasi(Vekalet v, string asilId, IEnumerable<string> adaylar)
    {
        if (string.IsNullOrWhiteSpace(v.VekilId)) return "Vekil danışmanı seç.";
        if (v.VekilId == asilId) return "Öğretim elemanı kendisine vekil olamaz.";
        if (!adaylar.Contains(v.VekilId)) return "Vekil, danışmanlık yapan aktif bir öğretim elemanı olmalı.";
        if (v.Bit < v.Bas) return "Vekâletin bitişi başlangıcından önce olamaz.";
        if (v.Neden.Trim().Length < 3) return "Vekâletin nedenini yaz (ör. doğum izni, yurt dışı görevlendirme).";
        return null;
    }
}
