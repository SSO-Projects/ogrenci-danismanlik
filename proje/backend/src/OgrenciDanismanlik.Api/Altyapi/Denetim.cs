using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Caching.Memory;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Altyapi;

// KVKK erişim kaydı: danışman ve yöneticinin gördüğü kişisel veri ve yaptığı işlem yazılır. Öğrencinin
// kendi verisine erişimi yazılmaz. Arayüz aynı listeyi sık yenilediği için aynı kişinin aynı OKUMASI
// 10 dakikada bir kez yazılır; değişikliklerin hepsi yazılır.
[AttributeUsage(AttributeTargets.Method)]
public sealed class DenetimAttribute(string islem) : Attribute, IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext c, ActionExecutionDelegate sonraki)
    {
        var sonuc = await sonraki();
        var http = c.HttpContext;
        var kisi = http.RequestServices.GetRequiredService<IAktifKullanici>();
        if (sonuc.Exception is not null && !sonuc.ExceptionHandled) return;
        if (!kisi.GirisYapti || kisi.Rol == Rol.Ogrenci) return;

        var rota = c.RouteData.Values;
        var deger = (sonuc.Result as ObjectResult)?.Value;
        var ogrenciNo = deger switch
        {
            TalepDto t => t.OgrenciNo,
            BasvuruDto b => b.Ogrenci.No,
            GorusmeDto g => g.OgrenciNo,
            OgrenciDto o => o.No,
            _ => null,
        } ?? (rota.TryGetValue("no", out var no) ? no?.ToString() : http.Request.Query["ogrenciNo"].FirstOrDefault());
        var nesne = deger switch { TalepDto t => t.Id, BasvuruDto b => b.No, _ => rota.TryGetValue("id", out var id) ? id?.ToString() : null };
        if (nesne == ogrenciNo) nesne = null;

        var kimlik = kisi.Rol == Rol.Danisman ? kisi.DanismanId! : kisi.YoneticiId!;
        if (HttpMethods.IsGet(http.Request.Method))
        {
            var onbellek = http.RequestServices.GetRequiredService<IMemoryCache>();
            var anahtar = $"denetim:{kimlik}:{islem}:{ogrenciNo}:{nesne}";
            if (onbellek.TryGetValue(anahtar, out _)) return;
            onbellek.Set(anahtar, true, TimeSpan.FromMinutes(10));
        }
        try
        {
            // Ayrı kapsam: asıl işlemin veritabanı bağlamına karışmaz.
            await using var kapsam = http.RequestServices.CreateAsyncScope();
            var db = kapsam.ServiceProvider.GetRequiredService<IUygulamaVeritabani>();
            db.ErisimKayitlari.Add(new ErisimKaydi
            {
                Zaman = http.RequestServices.GetRequiredService<TimeProvider>().GetUtcNow(), KullaniciId = kimlik, KullaniciAd = kisi.Ad,
                KullaniciRol = kisi.Rol == Rol.Danisman ? "danisman" : "yonetici", Islem = islem, OgrenciNo = ogrenciNo, Nesne = nesne, Ip = http.Connection.RemoteIpAddress?.ToString(),
            });
            await db.SaveChangesAsync(CancellationToken.None);
        }
        catch (Exception e)
        {
            http.RequestServices.GetRequiredService<ILogger<DenetimAttribute>>().LogError(e, "Erişim kaydı yazılamadı: {Islem} {Kimlik}", islem, kimlik);
        }
    }
}
