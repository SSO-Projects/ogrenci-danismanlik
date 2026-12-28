using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Infrastructure.Veritabani;

public sealed class UygulamaDbContext(DbContextOptions<UygulamaDbContext> secenekler) : DbContext(secenekler), IUygulamaVeritabani
{
    public DbSet<Kategori> Kategoriler => Set<Kategori>();
    public DbSet<Sss> Sss => Set<Sss>();
    public DbSet<Duyuru> Duyurular => Set<Duyuru>();
    public DbSet<Ogrenci> Ogrenciler => Set<Ogrenci>();
    public DbSet<Hoca> Hocalar => Set<Hoca>();
    public DbSet<Yonetici> Yoneticiler => Set<Yonetici>();
    public DbSet<Talep> Talepler => Set<Talep>();
    public DbSet<TalepSayaci> TalepSayaclari => Set<TalepSayaci>();
    public DbSet<Randevu> Randevular => Set<Randevu>();
    public DbSet<Basvuru> Basvurular => Set<Basvuru>();
    public DbSet<Dosya> Dosyalar => Set<Dosya>();
    public DbSet<DosyaIcerigi> DosyaIcerikleri => Set<DosyaIcerigi>();
    public DbSet<Gorusme> Gorusmeler => Set<Gorusme>();
    public DbSet<DanismanNotu> DanismanNotlari => Set<DanismanNotu>();
    public DbSet<AtamaKaydi> AtamaKayitlari => Set<AtamaKaydi>();
    public DbSet<Bildirim> Bildirimler => Set<Bildirim>();
    public DbSet<Sayac> Sayaclar => Set<Sayac>();
    public DbSet<BursKriterSeti> BursKriterSetleri => Set<BursKriterSeti>();

    public DbSet<Hesap> Hesaplar => Set<Hesap>();
    public DbSet<EsitlemeKaydi> EsitlemeKayitlari => Set<EsitlemeKaydi>();
    public DbSet<ErisimKaydi> ErisimKayitlari => Set<ErisimKaydi>();
    public DbSet<GonderilenHatirlatma> GonderilenHatirlatmalar => Set<GonderilenHatirlatma>();
    public DbSet<BirimIletisim> BirimIletisimleri => Set<BirimIletisim>();

    public void IzlemeyiTemizle() => ChangeTracker.Clear();

    protected override void ConfigureConventions(ModelConfigurationBuilder k)
    {
        // SQLite DateTimeOffset'i yerel olarak sıralayamaz/karşılaştıramaz; ikili (long)
        // biçimde saklamak ORDER BY ve >= sorgularını veritabanında çalıştırır.
        // SQL Server/PostgreSQL'e geçilirse bu satır kaldırılabilir (yerel tipleri var).
        k.Properties<DateTimeOffset>().HaveConversion<DateTimeOffsetToBinaryConverter>();

        // Enum'lar sayı değil metin olarak saklanır: veritabanı okunabilir kalır ve
        // enum'a yeni üye eklemek mevcut kayıtların anlamını kaydırmaz.
        k.Properties<TalepDurumu>().HaveConversion<string>().HaveMaxLength(32);
        k.Properties<Oncelik>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<IletisimTercihi>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<GorusmeTuru>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<MesajYazari>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<GecmisTuru>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<DuyuruTuru>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<RandevuDurumu>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<OgrenciStatusu>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<DersKaydiDurumu>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<BasvuruDurumu>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<BasvuruKanali>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<GorusmeKanali>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<Rol>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<EpostaDurumu>().HaveConversion<string>().HaveMaxLength(16);
        k.Properties<AtamaNedeni>().HaveConversion<string>().HaveMaxLength(32);
    }

    protected override void OnModelCreating(ModelBuilder m)
    {
        m.Entity<Kategori>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Id).HasMaxLength(64);
            b.Property(x => x.Ad).HasMaxLength(200);
            b.Property(x => x.Birim).HasMaxLength(200);
            b.OwnsMany(x => x.Baglantilar, bg =>
            {
                bg.ToTable("KategoriBaglantilari");
                bg.Property<int>("Id").ValueGeneratedOnAdd();
                bg.HasKey("Id");
                bg.Property(x => x.Ad).HasMaxLength(200);
                bg.Property(x => x.Url).HasMaxLength(500);
            });
        });

        m.Entity<Sss>(b => b.HasKey(x => x.Id));
        m.Entity<Duyuru>(b => b.HasKey(x => x.Id));

        m.Entity<Ogrenci>(b =>
        {
            b.HasKey(x => x.No);
            b.Property(x => x.Gano).HasPrecision(3, 2);
            b.HasIndex(x => x.DanismanId);
            b.Property(x => x.EkDanismanlar).Json();
            b.Property(x => x.Profil).Json();
            b.Property(x => x.Burslar).Json();
        });

        m.Entity<Hoca>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.Eposta).IsUnique();
            b.Property(x => x.OfisSaatleri).Json();
            b.Property(x => x.Vekalet).Json();
        });

        m.Entity<Yonetici>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Aktif).HasDefaultValue(true).HasSentinel(true);
        });

        m.Entity<Talep>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Id).HasMaxLength(20);
            b.Property(x => x.Baslik).HasMaxLength(120);
            b.Property(x => x.Aciklama).HasMaxLength(3000);
            b.HasIndex(x => x.OgrenciNo);
            b.HasIndex(x => new { x.Durum, x.SlaBitis });

            // Geçmiş, mesaj ve ekler talebin parçasıdır (ayrı yaşam döngüleri yok) →
            // sahip olunan (owned) koleksiyonlar; talepten bağımsız sorgulanmazlar.
            b.OwnsMany(x => x.Gecmis, g =>
            {
                g.ToTable("TalepGecmisi");
                g.WithOwner().HasForeignKey("TalepId");
                g.HasKey("TalepId", nameof(GecmisKaydi.Sira));
                g.Property(x => x.Sira).ValueGeneratedNever(); // sırayı varlık verir (0'dan başlar)
                g.Property(x => x.Metin).HasMaxLength(1000);
            });
            b.OwnsMany(x => x.Mesajlar, ms =>
            {
                ms.ToTable("TalepMesajlari");
                ms.WithOwner().HasForeignKey("TalepId");
                ms.HasKey("TalepId", nameof(Mesaj.Id));
                ms.Property(x => x.Id).ValueGeneratedNever();
                ms.Property(x => x.Metin).HasMaxLength(3000);
            });
            b.OwnsMany(x => x.Ekler, e =>
            {
                e.ToTable("TalepEkleri");
                e.Property<int>("Id").ValueGeneratedOnAdd();
                e.HasKey("Id");
            });
        });

        m.Entity<TalepSayaci>(b =>
        {
            b.HasKey(x => x.Yil);
            b.Property(x => x.Yil).ValueGeneratedNever();
            b.Property(x => x.SonSira).IsConcurrencyToken();
        });

        m.Entity<Sayac>(b =>
        {
            b.HasKey(x => x.Ad);
            b.Property(x => x.SonSira).IsConcurrencyToken();
        });

        m.Entity<Randevu>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.OgrenciNo);
            // Bir danışmanın aynı saate iki onaylı randevusu olamaz (eşzamanlı başvuruda son güvence).
            b.HasIndex(x => new { x.DanismanId, x.Bas }).IsUnique().HasFilter("\"Durum\" = 'Onaylandi'");
        });

        // Başvurunun parçaları (öğrenci özeti, değerler, ekler, onay adımları, geçmiş) başvuruyla
        // birlikte okunup yazılır; ayrı sorgulanmazlar → JSON sütunları.
        m.Entity<Basvuru>(b =>
        {
            b.HasKey(x => x.No);
            b.Property(x => x.No).HasMaxLength(20);
            b.HasIndex(x => x.OgrenciNo);
            b.HasIndex(x => x.DanismanId);
            b.HasIndex(x => x.Durum);
            b.Property(x => x.Ogrenci).Json();
            b.Property(x => x.Degerler).Json();
            b.Property(x => x.Ekler).Json();
            b.Property(x => x.Adimlar).Json();
            b.Property(x => x.Gecmis).Json();
        });

        m.Entity<Dosya>(b => b.HasKey(x => x.Id));
        m.Entity<DosyaIcerigi>(b => b.HasKey(x => x.DosyaId));

        m.Entity<Gorusme>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.OgrenciNo);
            b.Property(x => x.Yonlendirme).Json();
        });

        m.Entity<DanismanNotu>(b =>
        {
            b.HasKey(x => x.OgrenciNo);
            b.Property(x => x.Oncekiler).Json();
        });

        m.Entity<BursKriterSeti>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Id).HasMaxLength(16);
            b.Property(x => x.Kriterler).Json();
        });

        m.Entity<AtamaKaydi>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.OgrenciNo);
        });

        m.Entity<Bildirim>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.Alici);
            b.HasIndex(x => x.Eposta);
            b.Property(x => x.Eposta).HasDefaultValue(EpostaDurumu.Yok);
        });

        // Bir öğrenci ya da öğretim elemanı en fazla bir TekSifre hesabına bağlanır.
        m.Entity<Hesap>(b =>
        {
            b.HasKey(x => x.Sub);
            b.Property(x => x.Sub).HasMaxLength(200);
            b.HasIndex(x => x.OgrenciNo).IsUnique();
            b.HasIndex(x => x.HocaId).IsUnique();
            b.HasIndex(x => x.YoneticiId).IsUnique();
        });
        m.Entity<EsitlemeKaydi>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.Baslangic);
            b.Property(x => x.Ozet).Json();
        });
        m.Entity<ErisimKaydi>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.OgrenciNo);
            b.HasIndex(x => x.Zaman);
        });
        m.Entity<GonderilenHatirlatma>(b => b.HasKey(x => x.Anahtar));
        m.Entity<BirimIletisim>(b => b.HasKey(x => x.Birim));
    }
}

// Değer nesnesi → JSON metin sütunu. Karşılaştırıcı JSON metni üzerinden çalışır: liste içindeki
// bir öğe yerinde değişse de EF değişikliği görür; anlık görüntü derin kopyadır.
internal static class JsonKolon
{
    public static PropertyBuilder<T> Json<T>(this PropertyBuilder<T> p)
    {
        var donusturucu = new ValueConverter<T, string>(v => Yaz(v), s => Oku<T>(s));
        var karsilastirici = new ValueComparer<T>((a, b) => Yaz(a) == Yaz(b), v => Yaz(v).GetHashCode(StringComparison.Ordinal), v => Oku<T>(Yaz(v)));
        p.HasConversion(donusturucu, karsilastirici);
        return p;
    }

    private static string Yaz<T>(T v) => JsonSerializer.Serialize(v, JsonAyarlari.Secenekler);
    private static T Oku<T>(string s) => JsonSerializer.Deserialize<T>(s, JsonAyarlari.Secenekler)!;
}
