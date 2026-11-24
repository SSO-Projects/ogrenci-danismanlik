using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Soyutlamalar;

namespace OgrenciDanismanlik.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddUygulama(this IServiceCollection s, IConfiguration yapilandirma)
    {
        s.Configure<KurumAyarlari>(yapilandirma.GetSection(KurumAyarlari.Bolum));
        s.AddSingleton(TimeProvider.System); // testlerde sabit saatle değiştirilebilir
        s.AddScoped<KatalogServisi>();
        s.AddScoped<TalepServisi>();
        s.AddScoped<RandevuServisi>();
        s.AddScoped<OturumServisi>();
        s.AddScoped<DanismanServisi>();
        s.AddScoped<IstatistikServisi>();
        return s;
    }
}
