using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using OgrenciDanismanlik.Application.Soyutlamalar;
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
    public DbSet<Danisman> Danismanlar => Set<Danisman>();
    public DbSet<Talep> Talepler => Set<Talep>();
    public DbSet<TalepSayaci> TalepSayaclari => Set<TalepSayaci>();
    public DbSet<Randevu> Randevular => Set<Randevu>();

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
        });

        m.Entity<Danisman>(b =>
        {
            b.HasKey(x => x.Id);
            b.OwnsMany(x => x.OfisSaatleri, o =>
            {
                o.ToTable("OfisSaatleri");
                o.Property<int>("Id").ValueGeneratedOnAdd();
                o.HasKey("Id"); // tek sütunlu anahtar: SQLite'ta otomatik artar
            });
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

        m.Entity<Randevu>(b =>
        {
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.OgrenciNo);
            // Bir danışmanın aynı saate iki onaylı randevusu olamaz (eşzamanlı başvuruda son güvence).
            b.HasIndex(x => new { x.DanismanId, x.Bas }).IsUnique().HasFilter("\"Durum\" = 'Onaylandi'");
        });
    }
}
