using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using OgrenciDanismanlik.Application.Soyutlamalar;

namespace OgrenciDanismanlik.Infrastructure.Dis;

// Selçuk Üniversitesi öğrenci API'si (v2.1): /ayarlar → bölümler, /birim/{kod}/danismanlar,
// /danisman/{eposta} → danışmanın öğrencileri. Yalnızca okunur.
public sealed class SelcukApiKaynagi(HttpClient http) : IKurumKaynagi
{
    private const int EszamanliIstek = 4; // kurumun sunucusunu yormadan

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower, NumberHandling = JsonNumberHandling.AllowReadingFromString,
    };

    private sealed record Ayarlar(List<BolumKaydi>? Bolumler);
    private sealed record BolumKaydi(string Birimkod, string Bolum, string? BolumBaskaniEposta);
    private sealed record DanismanListesi(List<DanismanKaydi>? Danismanlar);
    private sealed record DanismanKaydi(string UnvanAdSoyad, string? Eposta, int OgrenciSayisi);
    private sealed record DanismanAyrintisi(List<OgrenciKaydi>? Ogrenciler);
    private sealed record OgrenciKaydi(string OgrenciNo, string? Ad, string? Soyad, string? Bolum, int? Sinif, decimal? Gano, decimal? Akts, string? OgrenimDurumu);

    private async Task<T> Getir<T>(string yol, CancellationToken ct) =>
        await http.GetFromJsonAsync<T>(yol, Json, ct) ?? throw new JsonException($"Boş yanıt: {yol}");

    public async Task<KaynakVerisi> Oku(CancellationToken ct)
    {
        var bolumler = (await Getir<Ayarlar>("ayarlar", ct)).Bolumler ?? throw new JsonException("Bölüm listesi yok.");
        var danismanlar = new List<KaynakDanisman>();
        foreach (var b in bolumler)
        {
            var liste = (await Getir<DanismanListesi>($"birim/{Uri.EscapeDataString(b.Birimkod)}/danismanlar", ct)).Danismanlar ?? throw new JsonException($"Danışman listesi yok: {b.Birimkod}");
            danismanlar.AddRange(liste.Select(d => new KaynakDanisman(d.UnvanAdSoyad, d.Eposta, b.Bolum, d.OgrenciSayisi)));
        }
        // Birden çok bölümde görünen danışmanın öğrencileri bir kez istenir.
        var sorulacak = danismanlar.Where(d => !string.IsNullOrWhiteSpace(d.Eposta)).DistinctBy(d => d.Eposta!.ToLowerInvariant()).ToList();
        var sonuc = new List<KaynakOgrenci>[sorulacak.Count];
        await Parallel.ForAsync(0, sorulacak.Count, new ParallelOptions { MaxDegreeOfParallelism = EszamanliIstek, CancellationToken = ct }, async (i, iptal) =>
        {
            var d = sorulacak[i];
            var a = await Getir<DanismanAyrintisi>($"danisman/{Uri.EscapeDataString(d.Eposta!)}", iptal);
            sonuc[i] = (a.Ogrenciler ?? throw new JsonException($"Öğrenci listesi yok: {d.UnvanAdSoyad}")).Where(o => !string.IsNullOrWhiteSpace(o.OgrenciNo))
                .Select(o => new KaynakOgrenci(o.OgrenciNo.Trim(), o.Ad?.Trim() ?? "", o.Soyad?.Trim() ?? "", o.Bolum ?? d.Bolum, o.Sinif ?? 1, o.Gano, o.Akts, o.OgrenimDurumu?.Trim() ?? "", d.Eposta!)).ToList();
        });
        return new KaynakVerisi(bolumler.Select(b => new KaynakBolum(b.Bolum, b.BolumBaskaniEposta)).ToList(), danismanlar, sonuc.SelectMany(x => x).ToList());
    }
}
