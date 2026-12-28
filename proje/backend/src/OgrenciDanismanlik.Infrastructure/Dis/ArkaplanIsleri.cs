using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Soyutlamalar;

namespace OgrenciDanismanlik.Infrastructure.Dis;

// Dakikada bir uyanır: e-posta kuyruğu, eşitleme (kendi aralığıyla), 10 dakikada bir hatırlatmalar,
// günde bir temizlik. Bir işin hatası diğerlerini durdurmaz.
public sealed class ArkaplanIsleri(IServiceScopeFactory kapsamlar, IOptions<IsletimAyarlari> ayar, ILogger<ArkaplanIsleri> gunluk) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!ayar.Value.ArkaplanEtkin) return;
        using var zamanlayici = new PeriodicTimer(TimeSpan.FromMinutes(1));
        try
        {
            for (var dakika = 0; ; dakika++)
            {
                await Yap<EsitlemeServisi>("eşitleme", (s, c) => s.GerekiyorsaCalistir(c), ct);
                if (dakika % 10 == 0) await Yap<HatirlatmaServisi>("hatırlatma", (s, c) => s.Calistir(c), ct);
                if (dakika % 1440 == 0) await Yap<HatirlatmaServisi>("temizlik", (s, c) => s.Temizle(c), ct);
                await Yap<EpostaKuyrugu>("e-posta", (s, c) => s.Isle(c), ct);
                if (!await zamanlayici.WaitForNextTickAsync(ct)) return;
            }
        }
        catch (OperationCanceledException) { /* uygulama kapanıyor */ }
    }

    private async Task Yap<T>(string ad, Func<T, CancellationToken, Task> isi, CancellationToken ct) where T : notnull
    {
        try
        {
            await using var kapsam = kapsamlar.CreateAsyncScope();
            await isi(kapsam.ServiceProvider.GetRequiredService<T>(), ct);
        }
        catch (Exception e) when (!ct.IsCancellationRequested) { gunluk.LogError(e, "Arka plan işi başarısız: {Is}", ad); }
    }
}
