using System.Text.Json;
using System.Text.Json.Serialization;

namespace OgrenciDanismanlik.Application.Ortak;

// API'nin, JSON sütunlarının ve tohum dosyalarının ortak JSON biçimi: camelCase alanlar,
// kebab-case enum'lar ("yanit-bekleniyor"), null alanlar yazılmaz. Frontend tipleriyle birebir.
public static class JsonAyarlari
{
    public static void Uygula(JsonSerializerOptions o)
    {
        o.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        o.PropertyNameCaseInsensitive = true;
        o.NumberHandling = JsonNumberHandling.AllowReadingFromString;
        o.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
        o.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower));
    }

    public static readonly JsonSerializerOptions Secenekler = Olustur();

    private static JsonSerializerOptions Olustur()
    {
        var o = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        Uygula(o);
        return o;
    }
}
