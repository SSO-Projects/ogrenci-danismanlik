using System.Globalization;
using System.Numerics;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Takvim;

namespace OgrenciDanismanlik.Domain.Basvurular;

// Dijital form kuralları: alan doğrulama, süre (son gün) hesabı, IBAN denetimi.
// Frontend'deki src/domain/form.ts ile aynı davranır; tek doğru kaynak burasıdır.
public static partial class FormKurallari
{
    public const int MetinEnFazla = 200;
    public const int UzunMetinEnFazla = 3000;
    public const long DosyaEnFazla = 10 * 1024 * 1024;
    public static readonly IReadOnlyList<string> DosyaTurleri = ["application/pdf", "image/jpeg", "image/png"];
    // Kâğıtla/e-postayla gelen başvurunun taranmış asıl dilekçesi bu ek kimliğiyle saklanır.
    public const string KagitDilekceEki = "dilekce";

    [GeneratedRegex(@"^\d{4}-\d{2}-\d{2}$")] private static partial Regex TarihDeseni();
    [GeneratedRegex(@"^\d+([.,]\d{1,2})?$")] private static partial Regex SayiDeseni();
    [GeneratedRegex(@"^TR\d{24}$")] private static partial Regex IbanDeseni();
    [GeneratedRegex(@"\s+")] private static partial Regex Bosluk();

    public static DateOnly? TarihCoz(string? s) =>
        s is not null && TarihDeseni().IsMatch(s) && DateOnly.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var t) ? t : null;

    private static bool BosMu(JsonElement? v) => v is not { } e || e.ValueKind switch
    {
        JsonValueKind.String => string.IsNullOrWhiteSpace(e.GetString()),
        JsonValueKind.Array => e.EnumerateArray().All(x => x.ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(x.GetString())),
        JsonValueKind.Null or JsonValueKind.Undefined => true,
        _ => false,
    };

    public static string? Metin(IReadOnlyDictionary<string, JsonElement> degerler, string id) =>
        degerler.TryGetValue(id, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    // TR IBAN: "TR" + 24 hane, ISO 13616 mod-97 = 1
    public static bool IbanGecerliMi(string ham)
    {
        var s = Bosluk().Replace(ham, "").ToUpperInvariant();
        if (!IbanDeseni().IsMatch(s)) return false;
        var yeniden = s[4..] + s[..4];
        var sayi = string.Concat(yeniden.Select(c => char.IsLetter(c) ? (c - 55).ToString(CultureInfo.InvariantCulture) : c.ToString()));
        return BigInteger.Parse(sayi, CultureInfo.InvariantCulture) % 97 == 1;
    }

    // Alan kimliği → hata metni. Boş sözlük: geçerli.
    public static Dictionary<string, string> DegerleriDogrula(FormTanimi form, IReadOnlyDictionary<string, JsonElement> degerler)
    {
        var h = new Dictionary<string, string>();
        var bilinen = form.Alanlar.Select(a => a.Id).ToHashSet();
        foreach (var id in degerler.Keys.Where(id => !bilinen.Contains(id))) h[id] = $"\"{id}\" bu formda tanımlı bir alan değil.";

        foreach (var a in form.Alanlar)
        {
            JsonElement? v = degerler.TryGetValue(a.Id, out var x) ? x : null;
            if (BosMu(v))
            {
                if (a.Zorunlu == true) h[a.Id] = $"{a.Etiket} zorunludur.";
                continue;
            }
            var e = v!.Value;
            if (a.Tur == "dersler")
            {
                if (e.ValueKind != JsonValueKind.Array || e.EnumerateArray().Any(s => s.ValueKind != JsonValueKind.String)) { h[a.Id] = $"{a.Etiket} bir liste olmalı."; continue; }
                var dolu = e.EnumerateArray().Select(s => s.GetString()!).Where(s => !string.IsNullOrWhiteSpace(s)).ToList();
                if (a.EnFazla is { } en && dolu.Count > en) h[a.Id] = $"En fazla {en} ders yazılabilir.";
                else if (dolu.Any(s => s.Length > MetinEnFazla)) h[a.Id] = $"Her satır en fazla {MetinEnFazla} karakter olabilir.";
                continue;
            }
            if (e.ValueKind != JsonValueKind.String) { h[a.Id] = $"{a.Etiket} tek bir değer olmalı."; continue; }
            var s = e.GetString()!.Trim();
            var hata = a.Tur switch
            {
                "metin" when s.Length > MetinEnFazla => $"En fazla {MetinEnFazla} karakter.",
                "uzunMetin" when s.Length > UzunMetinEnFazla => $"En fazla {UzunMetinEnFazla} karakter.",
                "tarih" when TarihCoz(s) is null => "Geçerli bir tarih seç.",
                "sayi" when !SayiDeseni().IsMatch(s) => "Pozitif bir sayı yaz (ör. 1250,50).",
                "iban" when !IbanGecerliMi(s) => "Geçerli bir TR IBAN yaz (TR ile başlayan 26 karakter).",
                "secim" when a.Secenekler?.Contains(s) != true => "Listeden bir seçenek seç.",
                _ => null,
            };
            if (hata is not null) h[a.Id] = hata;
        }
        return h;
    }

    // Zorunlu ekler yalnızca öğrencinin kendi çevrim içi başvurusunda aranır. Kâğıtla gelen
    // başvuruda taranmış asıl dilekçe yeterlidir; toplu içe aktarımda dosya taşınmaz.
    public static IReadOnlyList<string> EksikEkler(FormTanimi form, IReadOnlyCollection<string> ekIdleri, BasvuruKanali kanal) => kanal switch
    {
        BasvuruKanali.IceAktarim => [],
        BasvuruKanali.Kagit or BasvuruKanali.Eposta => ekIdleri.Contains(KagitDilekceEki) ? [] : ["Taranmış dilekçe"],
        _ => form.Ekler.Where(e => e.Zorunlu && !ekIdleri.Contains(e.Id)).Select(e => e.Ad).ToList(),
    };

    // Son başvuru günü. "sonra": tarihten itibaren N iş günü; "once": tarihten N takvim günü önce.
    public static DateOnly? SonTarihHesapla(FormTanimi form, IReadOnlyDictionary<string, JsonElement> degerler)
    {
        if (form.Sure is not { } k || TarihCoz(Metin(degerler, k.AlanId)) is not { } t) return null;
        return k.Yon == "sonra" ? IsTakvimi.IsGunuEkle(t, k.Gun) : t.AddDays(-k.Gun);
    }

    public static string BasvuruNo(int yil, int sira) => $"BSV-{yil}-{sira:D5}";

    // Basılı/PDF dilekçenin üzerindeki kısa kod; belgeyi sistemde sorgulamak için.
    public static string DogrulamaKoduUret()
    {
        const string harf = "ABCDEFGHJKLMNPRSTUVYZ23456789";
        var b = RandomNumberGenerator.GetBytes(8);
        var kod = string.Concat(b.Select(x => harf[x % harf.Length]));
        return $"{kod[..4]}-{kod[4..]}";
    }
}
