using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Infrastructure.Tohum;
using OgrenciDanismanlik.Infrastructure.Veritabani;

namespace OgrenciDanismanlik.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddAltyapi(this IServiceCollection s, IConfiguration yapilandirma)
    {
        // Geliştirmede SQLite (kurulum gerektirmez, tek dosya). Üretimde SQL Server veya
        // PostgreSQL sağlayıcısına geçmek için yalnızca bu satır ve bağlantı dizesi değişir.
        s.AddDbContext<UygulamaDbContext>(o =>
            o.UseSqlite(yapilandirma.GetConnectionString("Veritabani") ?? "Data Source=odm.db",
                // Talebin geçmiş/mesaj/ek koleksiyonları ayrı sorgularla yüklenir (kartezyen patlama olmasın).
                x => x.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery)));
        s.AddScoped<IUygulamaVeritabani>(sp => sp.GetRequiredService<UygulamaDbContext>());
        s.AddSingleton<ISabitKatalog, SabitKatalog>();
        return s;
    }

    // Uygulama açılırken: bekleyen göçleri (migration) uygula, katalog + (varsa) demo verisini yükle.
    public static async Task VeritabaniniHazirla(this IServiceProvider kok, bool demo, CancellationToken ct = default)
    {
        await using var kapsam = kok.CreateAsyncScope();
        var db = kapsam.ServiceProvider.GetRequiredService<UygulamaDbContext>();
        await db.Database.MigrateAsync(ct);
        await TohumVerisi.KatalogYukle(db, ct);
        if (demo)
        {
            var dilim = kapsam.ServiceProvider.GetRequiredService<IOptions<KurumAyarlari>>().Value.Dilim();
            var saat = kapsam.ServiceProvider.GetRequiredService<TimeProvider>();
            await TohumVerisi.DemoYukle(db, dilim, saat.GetUtcNow(), ct);
        }
    }
}
