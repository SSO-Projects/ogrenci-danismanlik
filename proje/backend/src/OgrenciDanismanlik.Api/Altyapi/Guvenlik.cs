using System.Net;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;

namespace OgrenciDanismanlik.Api.Altyapi;

// Güvenlik başlıkları, hız sınırı, ters vekil ve çerez anahtarları.
public static class GuvenlikKurulumu
{
    // Satır içi stil React'in style özelliği için; yazı tipleri Google Fonts'tan gelir.
    private const string Csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

    public static void AddGuvenlik(this WebApplicationBuilder b)
    {
        b.WebHost.ConfigureKestrel(k => k.AddServerHeader = false);

        // Oturum çerezlerinin anahtarı kalıcı klasörde: yeniden başlatınca kullanıcılar oturumdan düşmez.
        if (!b.Environment.IsDevelopment())
            b.Services.AddDataProtection().SetApplicationName("ogrenci-danismanlik")
                .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(b.Environment.ContentRootPath, b.Configuration["Isletim:AnahtarKlasoru"] ?? "anahtarlar")));

        // Ters vekilin (nginx, IIS) bildirdiği istemci adresi ve https bilgisi. Aynı makinedeki vekile
        // güvenilir; başka makinedeyse adresi Isletim:GuvenilenVekiller'e yazılır.
        b.Services.Configure<ForwardedHeadersOptions>(o =>
        {
            o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            foreach (var adres in b.Configuration.GetSection("Isletim:GuvenilenVekiller").Get<string[]>() ?? [])
                if (adres.Contains('/')) o.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(adres));
                else o.KnownProxies.Add(IPAddress.Parse(adres));
        });

        // Kişi başına (giriş yoksa adres başına; kampüs tek adresten çıkabildiği için geniş) dakikalık sınır.
        b.Services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            o.OnRejected = async (c, ct) => await c.HttpContext.Response.WriteAsJsonAsync(
                new { title = "Çok fazla istek", detail = "Kısa sürede çok fazla işlem yaptın. Bir dakika sonra yeniden dene.", status = 429 }, ct);
            o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
            {
                if (!http.Request.Path.StartsWithSegments("/api") || http.Request.Path.StartsWithSegments("/api/auth")) return RateLimitPartition.GetNoLimiter("");
                var kisi = http.User.Identity?.IsAuthenticated == true ? Kimlik.KisiAnahtari(http.User) : null;
                var yazma = !HttpMethods.IsGet(http.Request.Method);
                var sinir = kisi is null ? 3000 : yazma ? 120 : 900;
                return RateLimitPartition.GetFixedWindowLimiter($"{(yazma ? "y" : "o")}:{kisi ?? http.Connection.RemoteIpAddress?.ToString()}",
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = sinir, Window = TimeSpan.FromMinutes(1) });
            });
        });
        b.Services.AddHsts(o => o.MaxAge = TimeSpan.FromDays(180));
    }

    public static void UseGuvenlikBasliklari(this WebApplication app) => app.Use((http, sonraki) =>
    {
        var h = http.Response.Headers;
        h.ContentSecurityPolicy = Csp;
        h.XContentTypeOptions = "nosniff";
        h.XFrameOptions = "DENY";
        h["Referrer-Policy"] = "strict-origin-when-cross-origin";
        h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
        // Kişisel veri içeren yanıtlar tarayıcı ya da vekil önbelleğinde kalmasın.
        if (http.Request.Path.StartsWithSegments("/api")) h.CacheControl = "no-store";
        return sonraki();
    });
}
