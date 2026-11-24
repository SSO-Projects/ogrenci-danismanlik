using System.Globalization;
using System.Text;
using System.Text.Json;

namespace OgrenciDanismanlik.Application.Ortak;

public static class EnumMetin
{
    // "yanit-bekleniyor" → TalepDurumu.YanitBekleniyor (JSON'daki kebab-case yazımla aynı kural)
    public static bool TryCoz<T>(string? metin, out T deger) where T : struct, Enum
    {
        foreach (var ad in Enum.GetNames<T>())
        {
            if (string.Equals(JsonNamingPolicy.KebabCaseLower.ConvertName(ad), metin, StringComparison.Ordinal))
            {
                deger = Enum.Parse<T>(ad);
                return true;
            }
        }
        deger = default;
        return false;
    }
}

public static class TurkceMetin
{
    private static readonly CultureInfo Tr = CultureInfo.GetCultureInfo("tr-TR");

    // Frontend'deki normallestir() ile aynı: "İtirazımı" → "itirazimi"
    public static string Normallestir(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return "";
        var kucuk = s.ToLower(Tr);
        var sb = new StringBuilder(kucuk.Length);
        foreach (var c in kucuk)
        {
            sb.Append(c switch
            {
                'ç' => 'c', 'ğ' => 'g', 'ı' => 'i', 'ö' => 'o', 'ş' => 's', 'ü' => 'u', 'â' => 'a', 'î' => 'i', 'û' => 'u',
                _ => char.IsLetterOrDigit(c) || c == '-' ? c : ' ',
            });
        }
        return string.Join(' ', sb.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }
}
