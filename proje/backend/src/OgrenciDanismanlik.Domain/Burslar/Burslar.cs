using System.Text.Json;
using System.Text.Json.Serialization;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Burslar;

// Öğrencinin kendi beyan ettiği bilgiler (OBİS'ten gelmez). Kan grubu, engel durumu ve şehit/gazi
// yakınlığı özel nitelikli veridir: yalnızca açık rızayla kaydedilir (RizaZamani).
// Yalnızca öğrencinin kendisi yazar; asıl ve program danışmanı okur. Vekil, bölüm başkanı ve
// yönetici göremez.
public sealed record OgrenciProfili
{
    public string? DogumYeri { get; init; }
    public string? AileIli { get; init; }
    public string? KanGrubu { get; init; }
    public bool? SehitGaziYakini { get; init; }
    public EngelDurumu? Engel { get; init; }
    public decimal? HaneGeliri { get; init; }
    public int? HaneKisi { get; init; }
    public int? OkuyanKardes { get; init; }
    public BarinmaDurumu? Barinma { get; init; }
    public AileDurumu? AileDurumu { get; init; }
    public DateTimeOffset? RizaZamani { get; init; }
    public DateTimeOffset? Guncelleme { get; init; }

    [JsonIgnore] public bool OzelAlanDolu => KanGrubu is not null || Engel is not null || SehitGaziYakini is not null;
}

// Standart burslar katalogdan gelir (Tohum/standart-burslar.json); diğerlerini öğrenci yazar.
public sealed record StandartBurs(string Id, string Kurum, string Ad, bool Karsiliksiz);

public sealed record BursKaydi(string Id, string? StandartId, string Kurum, string Ad, bool Karsiliksiz, decimal AylikTutar);

// Burs değerlendirme kriteri. Sayısal alanlarda kademe aralıkla (EnAz ≤ değer ≤ EnCok),
// seçmeli alanlarda Deger ile eşleşir; ilk eşleşen kademe geçerlidir.
public sealed record BursKademesi
{
    public string Etiket { get; init; } = "";
    public decimal Puan { get; init; }
    public decimal? EnAz { get; init; }
    public decimal? EnCok { get; init; }
    public string? Deger { get; init; }
}

public sealed record BursKriteri
{
    public string Id { get; init; } = "";
    public string Ad { get; init; } = "";
    public BursAlani Alan { get; init; }
    public bool Aktif { get; init; }
    public List<BursKademesi> Kademeler { get; init; } = [];
}

// Süper yöneticinin kaydettiği güncel kriter seti (tek satır). Yoksa katalogdaki başlangıç değerleri geçerlidir.
public sealed class BursKriterSeti
{
    public const string GuncelId = "guncel";
    public string Id { get; set; } = GuncelId;
    public List<BursKriteri> Kriterler { get; set; } = [];
    public DateTimeOffset Guncelleme { get; set; }
    public string Guncelleyen { get; set; } = "";
}

public sealed record BursKalemi(string KriterId, string Ad, string? Etiket, decimal Puan, decimal EnCok);

// Puan: 0-100 (Toplam / Tavan). Eksik: bilgisi girilmediği için puanlanamayan kriter adları.
public sealed record BursPuani(int Puan, decimal Toplam, decimal Tavan, IReadOnlyList<string> Eksik, IReadOnlyList<BursKalemi> Kalemler);

// Kurallar frontend'deki src/domain/burs.ts ile birebir aynıdır (şartname: mock.ts).
public static class BursKurallari
{
    public const int BursEnFazla = 15;
    public static readonly IReadOnlyList<string> KanGruplari = ["A Rh+", "A Rh-", "B Rh+", "B Rh-", "AB Rh+", "AB Rh-", "0 Rh+", "0 Rh-"];

    private static string Kebap<T>(T deger) where T : struct, Enum => JsonNamingPolicy.KebabCaseLower.ConvertName(deger.ToString());

    // Seçmeli alanların geçerli değerleri; sayısal alanlarda null.
    public static IReadOnlyList<string>? Secenekler(BursAlani alan) => alan switch
    {
        BursAlani.Barinma => Enum.GetValues<BarinmaDurumu>().Select(Kebap).ToList(),
        BursAlani.AileDurumu => Enum.GetValues<AileDurumu>().Select(Kebap).ToList(),
        BursAlani.SehitGaziYakini => ["evet", "hayir"],
        BursAlani.Engel => Enum.GetValues<EngelDurumu>().Select(Kebap).ToList(),
        _ => null,
    };

    public static decimal AylikToplam(IEnumerable<BursKaydi>? burslar, bool yalnizKarsiliksiz = false) =>
        (burslar ?? []).Where(b => !yalnizKarsiliksiz || b.Karsiliksiz).Sum(b => b.AylikTutar);

    // Kriterin okuduğu değer; bilgi girilmemişse ikisi de null (kriter puanlanamaz).
    private static (decimal? Sayi, string? Metin) Deger(BursAlani alan, OgrenciProfili? p, IReadOnlyList<BursKaydi>? burslar, decimal gano) => alan switch
    {
        BursAlani.KisiBasiGelir => (p?.HaneGeliri is { } g && p.HaneKisi is > 0 and var k ? g / k : null, null),
        BursAlani.Gano => (gano, null),
        BursAlani.OkuyanKardes => (p?.OkuyanKardes, null),
        BursAlani.Barinma => (null, p?.Barinma is { } x ? Kebap(x) : null),
        BursAlani.AileDurumu => (null, p?.AileDurumu is { } x ? Kebap(x) : null),
        BursAlani.SehitGaziYakini => (null, p?.SehitGaziYakini is { } x ? (x ? "evet" : "hayir") : null),
        BursAlani.Engel => (null, p?.Engel is { } x ? Kebap(x) : null),
        BursAlani.MevcutBurs => (AylikToplam(burslar, true), null),
        _ => (null, null),
    };

    // Her etkin kriterde İLK eşleşen kademenin puanı toplanır; 100 üzerinden puan = toplam / tavan.
    public static BursPuani Hesapla(IEnumerable<BursKriteri> kriterler, OgrenciProfili? profil, IReadOnlyList<BursKaydi>? burslar, decimal gano)
    {
        decimal toplam = 0, tavan = 0;
        var eksik = new List<string>();
        var kalemler = new List<BursKalemi>();
        foreach (var k in kriterler.Where(x => x.Aktif))
        {
            var enCok = k.Kademeler.Count == 0 ? 0 : Math.Max(0, k.Kademeler.Max(x => x.Puan));
            tavan += enCok;
            var (sayi, metin) = Deger(k.Alan, profil, burslar, gano);
            if (sayi is null && metin is null) { eksik.Add(k.Ad); kalemler.Add(new BursKalemi(k.Id, k.Ad, null, 0, enCok)); continue; }
            var kademe = k.Kademeler.FirstOrDefault(x => sayi is { } v
                ? (x.EnAz is null || v >= x.EnAz) && (x.EnCok is null || v <= x.EnCok)
                : x.Deger == metin);
            toplam += kademe?.Puan ?? 0;
            kalemler.Add(new BursKalemi(k.Id, k.Ad, kademe?.Etiket, kademe?.Puan ?? 0, enCok));
        }
        var puan = tavan > 0 ? (int)Math.Round(toplam / tavan * 100, MidpointRounding.AwayFromZero) : 0;
        return new BursPuani(puan, toplam, tavan, eksik, kalemler);
    }

    public static string? KriterHatasi(IReadOnlyList<BursKriteri>? kriterler)
    {
        if (kriterler is null || kriterler.Count == 0) return "En az bir kriter olmalı.";
        if (kriterler.Count > 20) return "En fazla 20 kriter tanımlanabilir.";
        if (!kriterler.Any(k => k.Aktif)) return "En az bir kriter etkin olmalı.";
        var idler = new HashSet<string>();
        foreach (var k in kriterler)
        {
            var ad = (k.Ad ?? "").Trim();
            if (string.IsNullOrEmpty(k.Id) || !idler.Add(k.Id)) return "Kriter kimlikleri boş olamaz ve yinelenemez.";
            if (ad.Length is < 2 or > 80) return "Kriter adı 2 ile 80 karakter arasında olmalı.";
            if (!Enum.IsDefined(k.Alan)) return $"{ad}: geçersiz alan.";
            if (k.Kademeler is null || k.Kademeler.Count == 0) return $"{ad}: en az bir kademe olmalı.";
            if (k.Kademeler.Count > 12) return $"{ad}: en fazla 12 kademe olabilir.";
            var secenekler = Secenekler(k.Alan);
            var degerler = new HashSet<string>();
            foreach (var x in k.Kademeler)
            {
                var etiket = (x.Etiket ?? "").Trim();
                if (etiket.Length is 0 or > 60) return $"{ad}: kademe adını yaz (en çok 60 karakter).";
                if (x.Puan is < 0 or > 1000) return $"{ad} → {etiket}: puan 0 ile 1000 arasında olmalı.";
                if (secenekler is not null)
                {
                    if (x.Deger is null || !secenekler.Contains(x.Deger)) return $"{ad} → {etiket}: geçersiz seçenek.";
                    if (!degerler.Add(x.Deger)) return $"{ad}: aynı seçenek iki kademede kullanılmış.";
                }
                else
                {
                    if (x.EnAz < 0 || x.EnCok < 0) return $"{ad} → {etiket}: sınır değerleri 0 ya da daha büyük sayı olmalı.";
                    if (x.EnAz > x.EnCok) return $"{ad} → {etiket}: alt sınır üst sınırdan büyük olamaz.";
                }
            }
        }
        return null;
    }

    // Kayda yazılacak biçim: metinler kırpılır, alanla ilgisiz sınır/değer atılır.
    public static List<BursKriteri> Temizle(IEnumerable<BursKriteri> kriterler) => kriterler.Select(k =>
    {
        var secmeli = Secenekler(k.Alan) is not null;
        return new BursKriteri
        {
            Id = k.Id, Ad = k.Ad.Trim(), Alan = k.Alan, Aktif = k.Aktif,
            Kademeler = k.Kademeler.Select(x => secmeli
                ? new BursKademesi { Etiket = x.Etiket.Trim(), Puan = x.Puan, Deger = x.Deger }
                : new BursKademesi { Etiket = x.Etiket.Trim(), Puan = x.Puan, EnAz = x.EnAz, EnCok = x.EnCok }).ToList(),
        };
    }).ToList();

    public static string? ProfilHatasi(OgrenciProfili p, IReadOnlyList<string> iller, bool riza)
    {
        if (p.DogumYeri is not null && !iller.Contains(p.DogumYeri)) return "Doğum yerini listeden seç.";
        if (p.AileIli is not null && !iller.Contains(p.AileIli)) return "Ailenin yaşadığı ili listeden seç.";
        if (p.KanGrubu is not null && !KanGruplari.Contains(p.KanGrubu)) return "Geçersiz kan grubu.";
        if (p.Engel is { } e && !Enum.IsDefined(e)) return "Geçersiz engel durumu.";
        if (p.Barinma is { } b && !Enum.IsDefined(b)) return "Geçersiz barınma bilgisi.";
        if (p.AileDurumu is { } a && !Enum.IsDefined(a)) return "Geçersiz aile durumu.";
        if (p.HaneGeliri is < 0 or > 10_000_000) return "Hane geliri 0 ile 10.000.000 TL arasında olmalı.";
        if (p.HaneKisi is < 1 or > 30) return "Hanedeki kişi sayısı 1 ile 30 arasında olmalı.";
        if (p.OkuyanKardes is < 0 or > 20) return "Öğrenim gören kardeş sayısı 0 ile 20 arasında olmalı.";
        if (p.OzelAlanDolu && !riza) return "Kan grubu, engel durumu ve şehit/gazi yakınlığı bilgisi yalnızca açık rızanla kaydedilir; onay kutusunu işaretle.";
        return null;
    }

    public sealed record BursGirdisi(string? StandartId, string? Kurum, string? Ad, bool? Karsiliksiz, decimal? AylikTutar);

    // Girdiyi kayda çevirir: standart burs katalogdan, diğerleri öğrencinin yazdığından kurulur.
    public static List<BursKaydi> BurslariKur(IReadOnlyList<BursGirdisi> girdiler, IReadOnlyList<StandartBurs> standartlar, Func<int, string> kimlik)
    {
        if (girdiler.Count > BursEnFazla) throw new IsKuraliHatasi($"En fazla {BursEnFazla} burs kaydı girilebilir.");
        var burslar = new List<BursKaydi>();
        for (var i = 0; i < girdiler.Count; i++)
        {
            var g = girdiler[i];
            if (g.AylikTutar is not { } tutar || tutar < 0 || tutar > 1_000_000) throw new IsKuraliHatasi($"{i + 1}. burs: aylık tutar 0 ile 1.000.000 TL arasında olmalı.");
            if (!string.IsNullOrEmpty(g.StandartId))
            {
                var s = standartlar.FirstOrDefault(x => x.Id == g.StandartId) ?? throw new IsKuraliHatasi($"{i + 1}. burs: listede olmayan bir burs seçilmiş.");
                if (burslar.Any(b => b.StandartId == s.Id)) throw new IsKuraliHatasi($"{s.Ad} iki kez eklenmiş.");
                burslar.Add(new BursKaydi(kimlik(i), s.Id, s.Kurum, s.Ad, s.Karsiliksiz, tutar));
            }
            else
            {
                var kurum = (g.Kurum ?? "").Trim();
                var ad = (g.Ad ?? "").Trim();
                if (kurum.Length is < 2 or > 120) throw new IsKuraliHatasi($"{i + 1}. burs: bursu veren kurumu yaz.");
                if (ad.Length is < 2 or > 120) throw new IsKuraliHatasi($"{i + 1}. burs: bursun adını yaz.");
                burslar.Add(new BursKaydi(kimlik(i), null, kurum, ad, g.Karsiliksiz != false, tutar));
            }
        }
        return burslar;
    }
}
