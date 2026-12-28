using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Talepler;

// Talep bir "zengin varlık"tır: durumu yalnızca kendi metotlarıyla değişir ve her
// değişiklik geçmişe kaydedilir. Dışarıdan `talep.Durum = ...` yazmak mümkün değildir;
// böylece "geçmişe yazmayı unutmak" gibi hatalar yapısal olarak engellenir.
public sealed class Talep
{
    private readonly List<Ek> _ekler = [];
    private readonly List<GecmisKaydi> _gecmis = [];
    private readonly List<Mesaj> _mesajlar = [];

    public string Id { get; private set; } = "";
    public string OgrenciNo { get; private set; } = "";
    public string OgrenciAd { get; private set; } = "";
    public string KategoriId { get; private set; } = "";
    public string Baslik { get; private set; } = "";
    public string Aciklama { get; private set; } = "";
    public Oncelik Oncelik { get; private set; }
    public TalepDurumu Durum { get; private set; }
    public bool Gizli { get; private set; }
    public IletisimTercihi Iletisim { get; private set; }
    public string AtananBirim { get; private set; } = "";
    public DateTimeOffset Olusturma { get; private set; }
    public DateTimeOffset Guncelleme { get; private set; }
    public DateTimeOffset SlaBitis { get; private set; }

    public IReadOnlyList<Ek> Ekler => _ekler;
    public IReadOnlyList<GecmisKaydi> Gecmis => _gecmis;
    public IReadOnlyList<Mesaj> Mesajlar => _mesajlar;

    public bool AcikMi => TalepKurallari.AcikMi(Durum);

    private Talep() { } // EF Core

    public static Talep Olustur(
        string id, Ogrenci ogrenci, Kategori kategori, string baslik, string aciklama,
        Oncelik oncelik, IletisimTercihi iletisim, bool gizliIstendi, IEnumerable<Ek> ekler,
        DateTimeOffset simdi, TimeZoneInfo saatDilimi)
    {
        if (string.IsNullOrWhiteSpace(baslik) || string.IsNullOrWhiteSpace(aciklama))
            throw new IsKuraliHatasi("Başlık ve açıklama zorunludur.");

        var t = new Talep
        {
            Id = id,
            OgrenciNo = ogrenci.No,
            OgrenciAd = ogrenci.Ad,
            KategoriId = kategori.Id,
            Baslik = baslik.Trim(),
            Aciklama = aciklama.Trim(),
            Oncelik = oncelik,
            Durum = TalepDurumu.Alindi,
            // Gizli kategoride öğrenci isteğinden bağımsız olarak talep gizlidir.
            Gizli = kategori.Gizli || gizliIstendi,
            Iletisim = iletisim,
            AtananBirim = kategori.Birim,
            Olusturma = simdi,
            Guncelleme = simdi,
            SlaBitis = TalepKurallari.SlaBitis(simdi, kategori.SlaGun, oncelik, saatDilimi),
        };
        t._ekler.AddRange(ekler);
        t.GecmiseYaz(simdi, GecmisTuru.Durum, TalepDurumu.Alindi, $"Talep oluşturuldu ve {kategori.Birim} birimine yönlendirildi.", "Sistem");
        return t;
    }

    // Kayıtlı veriden (tohum, içe aktarım) aynen geri kurar; kurallardan geçmez.
    public static Talep Geri(string id, string ogrenciNo, string ogrenciAd, string kategoriId, string baslik, string aciklama,
        Oncelik oncelik, TalepDurumu durum, bool gizli, IletisimTercihi iletisim, string atananBirim,
        DateTimeOffset olusturma, DateTimeOffset guncelleme, DateTimeOffset slaBitis,
        IEnumerable<Ek> ekler, IEnumerable<(DateTimeOffset Zaman, GecmisTuru Tur, TalepDurumu? Durum, string Metin, string Yazar)> gecmis,
        IEnumerable<(string Id, DateTimeOffset Zaman, MesajYazari Yazar, string YazarAd, string Metin)> mesajlar)
    {
        var t = new Talep
        {
            Id = id, OgrenciNo = ogrenciNo, OgrenciAd = ogrenciAd, KategoriId = kategoriId, Baslik = baslik, Aciklama = aciklama,
            Oncelik = oncelik, Durum = durum, Gizli = gizli, Iletisim = iletisim, AtananBirim = atananBirim,
            Olusturma = olusturma, Guncelleme = guncelleme, SlaBitis = slaBitis,
        };
        t._ekler.AddRange(ekler);
        foreach (var g in gecmis) t._gecmis.Add(new GecmisKaydi(t._gecmis.Count, g.Zaman, g.Tur, g.Durum, g.Metin, g.Yazar));
        foreach (var m in mesajlar) t._mesajlar.Add(new Mesaj(m.Id, t._mesajlar.Count, m.Zaman, m.Yazar, m.YazarAd, m.Metin));
        return t;
    }

    public void MesajEkle(MesajYazari yazar, string yazarAd, string metin, DateTimeOffset simdi)
    {
        if (string.IsNullOrWhiteSpace(metin)) throw new IsKuraliHatasi("Mesaj boş olamaz.");
        if (!AcikMi) throw new IsKuraliHatasi("Sonuçlanmış talebe mesaj eklenemez; yeni talep oluştur.");

        _mesajlar.Add(new Mesaj($"m{Guid.NewGuid():N}", _mesajlar.Count, simdi, yazar, yazarAd, metin.Trim()));
        // Öğrenci yanıt verince talep yeniden danışmanın gündemine döner.
        if (yazar == MesajYazari.Ogrenci && Durum == TalepDurumu.YanitBekleniyor)
        {
            Durum = TalepDurumu.Inceleniyor;
            GecmiseYaz(simdi, GecmisTuru.Durum, TalepDurumu.Inceleniyor, "Öğrenci yanıt verdi.", yazarAd);
        }
        Guncelleme = simdi;
    }

    public void DurumGuncelle(TalepDurumu yeni, string yazar, string? not, DateTimeOffset simdi)
    {
        Durum = yeni;
        var metin = string.IsNullOrWhiteSpace(not) ? $"Durum \"{DurumAdi(yeni)}\" olarak güncellendi." : not.Trim();
        GecmiseYaz(simdi, GecmisTuru.Durum, yeni, metin, yazar);
        Guncelleme = simdi;
    }

    public void Yonlendir(string birim, string yazar, DateTimeOffset simdi)
    {
        if (string.IsNullOrWhiteSpace(birim)) throw new IsKuraliHatasi("Birim boş olamaz.");
        AtananBirim = birim;
        Durum = TalepDurumu.Yonlendirildi;
        GecmiseYaz(simdi, GecmisTuru.Yonlendirme, TalepDurumu.Yonlendirildi, $"{birim} birimine yönlendirildi.", yazar);
        Guncelleme = simdi;
    }

    private void GecmiseYaz(DateTimeOffset zaman, GecmisTuru tur, TalepDurumu? durum, string metin, string yazar) =>
        _gecmis.Add(new GecmisKaydi(_gecmis.Count, zaman, tur, durum, metin, yazar));

    public static string DurumAdi(TalepDurumu d) => d switch
    {
        TalepDurumu.Alindi => "Alındı",
        TalepDurumu.Inceleniyor => "İnceleniyor",
        TalepDurumu.Yonlendirildi => "Birime Yönlendirildi",
        TalepDurumu.YanitBekleniyor => "Öğrenci Yanıtı Bekleniyor",
        TalepDurumu.Cozuldu => "Çözüldü",
        TalepDurumu.Kapandi => "Kapandı",
        _ => d.ToString(),
    };
}

// Sira: veritabanı sahip olunan koleksiyonları sırasız döndürür; ekleme sırası bununla korunur.
public sealed record GecmisKaydi(int Sira, DateTimeOffset Zaman, GecmisTuru Tur, TalepDurumu? Durum, string Metin, string Yazar);

public sealed record Mesaj(string Id, int Sira, DateTimeOffset Zaman, MesajYazari Yazar, string YazarAd, string Metin);

// DosyaId: yüklenen dosyanın kimliği (Dosyalar tablosu). Eski demo taleplerinde yoktur.
public sealed record Ek(string Ad, long Boyut, string? Tur, string? DosyaId = null);
