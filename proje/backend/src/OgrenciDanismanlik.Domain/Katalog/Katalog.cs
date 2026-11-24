using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Katalog;

// Danışmanlık konu kataloğu: hangi birim bakar, kaç iş gününde yanıt sözü verilir,
// öğrencinin izleyeceği adımlar, gereken belgeler ve yönlendirme anahtar kelimeleri.
public sealed class Kategori
{
    public string Id { get; set; } = "";
    public int Sira { get; set; }
    public string Ad { get; set; } = "";
    public string Ikon { get; set; } = "";
    public string Birim { get; set; } = "";
    public int SlaGun { get; set; }
    public string Ozet { get; set; } = "";
    public List<string> Anahtar { get; set; } = [];
    public List<string> Adimlar { get; set; } = [];
    public List<string> Belgeler { get; set; } = [];
    // Gizli konular (PDR, öğrenci hakları) akademik danışmana görünmez.
    public bool Gizli { get; set; }
    public string? SelfServis { get; set; }
    // Konuyla ilgili resmî üniversite sayfaları/sistemleri (ör. Burs → SKS, YÖK Bursları)
    public List<Baglanti> Baglantilar { get; set; } = [];
}

public sealed class Baglanti
{
    public int Sira { get; set; }
    public string Ad { get; set; } = "";
    public string Url { get; set; } = "";
}

public sealed class Sss
{
    public string Id { get; set; } = "";
    public int Sira { get; set; }
    public string KategoriId { get; set; } = "";
    public string Soru { get; set; } = "";
    public string Cevap { get; set; } = "";
}

public sealed class Duyuru
{
    public string Id { get; set; } = "";
    public DuyuruTuru Tur { get; set; }
    public DateTimeOffset Tarih { get; set; }
    public string Baslik { get; set; } = "";
    public string Ozet { get; set; } = "";
}
