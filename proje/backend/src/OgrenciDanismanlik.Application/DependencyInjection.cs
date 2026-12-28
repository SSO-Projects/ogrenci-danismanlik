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
        s.Configure<KurumApiAyarlari>(yapilandirma.GetSection(KurumApiAyarlari.Bolum));
        s.Configure<EpostaAyarlari>(yapilandirma.GetSection(EpostaAyarlari.Bolum));
        s.Configure<IsletimAyarlari>(yapilandirma.GetSection(IsletimAyarlari.Bolum));
        s.AddSingleton<EsitlemeKilidi>();
        s.AddSingleton(TimeProvider.System); // testlerde sabit saatle değiştirilebilir
        s.AddScoped<Baglam>();
        s.AddScoped<KatalogServisi>();
        s.AddScoped<TalepServisi>();
        s.AddScoped<RandevuServisi>();
        s.AddScoped<OturumServisi>();
        s.AddScoped<BursServisi>();
        s.AddScoped<DanismanServisi>();
        s.AddScoped<IstatistikServisi>();
        s.AddScoped<BasvuruServisi>();
        s.AddScoped<DosyaServisi>();
        s.AddScoped<YonetimServisi>();
        s.AddScoped<BildirimServisi>();
        s.AddScoped<HesapServisi>();
        s.AddScoped<EsitlemeServisi>();
        s.AddScoped<IcerikServisi>();
        s.AddScoped<ErisimKaydiServisi>();
        s.AddScoped<EpostaKuyrugu>();
        s.AddScoped<HatirlatmaServisi>();
        return s;
    }
}