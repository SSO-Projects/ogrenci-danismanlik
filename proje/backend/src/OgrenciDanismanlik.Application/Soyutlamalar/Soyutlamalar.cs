using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Soyutlamalar;

// Uygulama katmanının veritabanından beklediği yüzey. Somut DbContext Infrastructure'da;
// servisler yalnızca bu arayüzü bilir. (EF Core'un DbSet tipini kullanmak bilinçli bir
// pragmatizmdir: ayrı bir depo (repository) katmanı bu ölçekte yalnızca tekrar üretirdi.)
public interface IUygulamaVeritabani
{
    DbSet<Kategori> Kategoriler { get; }
    DbSet<Sss> Sss { get; }
    DbSet<Duyuru> Duyurular { get; }
    DbSet<Ogrenci> Ogrenciler { get; }
    DbSet<Hoca> Hocalar { get; }
    DbSet<Yonetici> Yoneticiler { get; }
    DbSet<Talep> Talepler { get; }
    DbSet<TalepSayaci> TalepSayaclari { get; }
    DbSet<Randevu> Randevular { get; }
    DbSet<Basvuru> Basvurular { get; }
    DbSet<Dosya> Dosyalar { get; }
    DbSet<DosyaIcerigi> DosyaIcerikleri { get; }
    DbSet<Gorusme> Gorusmeler { get; }
    DbSet<DanismanNotu> DanismanNotlari { get; }
    DbSet<AtamaKaydi> AtamaKayitlari { get; }
    DbSet<Bildirim> Bildirimler { get; }
    DbSet<Sayac> Sayaclar { get; }
    DbSet<BursKriterSeti> BursKriterSetleri { get; }
    DbSet<Hesap> Hesaplar { get; }
    DbSet<EsitlemeKaydi> EsitlemeKayitlari { get; }
    DbSet<ErisimKaydi> ErisimKayitlari { get; }
    DbSet<GonderilenHatirlatma> GonderilenHatirlatmalar { get; }
    DbSet<BirimIletisim> BirimIletisimleri { get; }

    Task<int> SaveChangesAsync(CancellationToken ct = default);

    // Eşzamanlılık çakışmasında yeniden denemeden önce izlenen varlıkları bırakır.
    void IzlemeyiTemizle();
}

// Oturumdaki kullanıcı. API katmanı çerezdeki claim'lerden doldurur.
public interface IAktifKullanici
{
    bool GirisYapti { get; }
    Rol Rol { get; }
    string Ad { get; }
    string? OgrenciNo { get; }
    string? DanismanId { get; }
    string? YoneticiId { get; }
    string? Sub { get; } // TekSifre hesabı; demo girişinde yok
}

// Kod ile birlikte dağıtılan sabit katalog: form tanımları ve akademik birimler
// (frontend/src/data'dan `npm run katalog:aktar` ile aktarılır).
public interface ISabitKatalog
{
    IReadOnlyList<FormTanimi> Formlar { get; }
    IReadOnlyList<AkademikBirim> Birimler { get; }
    IReadOnlyList<StandartBurs> StandartBurslar { get; }
    IReadOnlyList<BursKriteri> VarsayilanBursKriterleri { get; } // süper yönetici değiştirene kadar geçerli
    IReadOnlyList<string> Iller { get; }
}

public sealed class KurumAyarlari
{
    public const string Bolum = "Kurum";

    // IANA adı; .NET 6+ Windows'ta da ICU üzerinden çözer.
    public string SaatDilimi { get; set; } = "Europe/Istanbul";

    public TimeZoneInfo Dilim() => TimeZoneInfo.FindSystemTimeZoneById(SaatDilimi);
}

// ---------- Üniversitenin öğrenci API'si ----------
public sealed record KaynakBolum(string Ad, string? BaskanEposta);
public sealed record KaynakDanisman(string UnvanAdSoyad, string? Eposta, string Bolum, int OgrenciSayisi);
public sealed record KaynakOgrenci(string No, string Ad, string Soyad, string Bolum, int Sinif, decimal? Gano, decimal? Akts, string Durum, string DanismanEposta);
public sealed record KaynakVerisi(IReadOnlyList<KaynakBolum> Bolumler, IReadOnlyList<KaynakDanisman> Danismanlar, IReadOnlyList<KaynakOgrenci> Ogrenciler);

public interface IKurumKaynagi
{
    // Bütün veriyi okur; tek bir istek bile başarısızsa istisna fırlatır (yarım veri uygulanmaz).
    Task<KaynakVerisi> Oku(CancellationToken ct);
}

public sealed class KurumApiAyarlari
{
    public const string Bolum = "KurumApi";
    public string Adres { get; set; } = ""; // boşsa eşitleme kapalı
    public int AralikDakika { get; set; } = 360;
    public int ZamanAsimiSaniye { get; set; } = 30;
    // Canlı API kimlik isterse eklenecek başlıklar (sır: ortam değişkeni KurumApi__Basliklar__Ad).
    public Dictionary<string, string> Basliklar { get; set; } = [];
    // Kaynak kayıtlı öğrencilerin bu orandan azını döndürürse eşitleme uygulanmaz (yarım yanıt koruması).
    public double EnAzOran { get; set; } = 0.5;
    public bool Etkin => !string.IsNullOrWhiteSpace(Adres);
}

// ---------- E-posta ----------
public sealed record EpostaIletisi(string Alici, string Konu, string Metin);

public interface IEpostaGonderici
{
    Task Gonder(EpostaIletisi ileti, CancellationToken ct);
}

public sealed class EpostaAyarlari
{
    public const string Bolum = "Eposta";
    public bool Etkin { get; set; }
    public string Sunucu { get; set; } = "";
    public int Port { get; set; } = 587; // STARTTLS
    public bool Tls { get; set; } = true;
    public string? Kullanici { get; set; }
    public string? Sifre { get; set; } // ortam değişkeni: Eposta__Sifre
    public string Gonderen { get; set; } = "";
    public string GonderenAd { get; set; } = "Öğrenci Danışmanlık Merkezi";
    public string SiteAdresi { get; set; } = ""; // iletideki bağlantıların kökü, ör. https://danismanlik.selcuk.edu.tr
}

// Arka plan işleri ve kayıtların saklanma süreleri.
public sealed class IsletimAyarlari
{
    public const string Bolum = "Isletim";
    public bool ArkaplanEtkin { get; set; } = true;
    public int BildirimSaklamaGun { get; set; } = 365;
    public int ErisimSaklamaGun { get; set; } = 730;
}
