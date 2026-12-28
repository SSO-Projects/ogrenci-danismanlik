using Microsoft.AspNetCore.Authentication;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Soyutlamalar;
using TekSifre.Client.AspNetCore;

namespace OgrenciDanismanlik.Api.Altyapi;

// Giriş yöntemi. TekSifre:ClientId doluysa üniversitenin tek oturum açma sistemi (OpenID Connect)
// kullanılır; değilse yalnızca çerez kurulur ve giriş demo hesaplarıyla yapılır.
public static class GirisKurulumu
{
    public static bool TekSifreEtkin(this IConfiguration k) => !string.IsNullOrWhiteSpace(k["TekSifre:ClientId"]);

    public static void AddGiris(this IServiceCollection s, IConfiguration yapilandirma)
    {
        if (!yapilandirma.TekSifreEtkin())
        {
            s.AddAuthentication(Kimlik.Sema).AddCookie(Kimlik.Sema, o =>
            {
                o.Cookie.Name = "odm.oturum";
                o.Cookie.HttpOnly = true;
                o.Cookie.SameSite = SameSiteMode.Lax;          // başka sitelerden gelen POST'larda çerez gönderilmez
                o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                o.ExpireTimeSpan = TimeSpan.FromHours(8);
                o.SlidingExpiration = true;
                o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
                o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
            });
            s.AddAuthorization();
            return;
        }

        s.AddTekSifre(yapilandirma, o =>
        {
            o.EndpointPrefix = "/api/auth";
            o.ErrorPath = "/giris-yapilamadi"; // arayüzdeki açıklama sayfası; giriş istemez
            o.OnSignedIn = async g =>
            {
                var k = g.User;
                var sonuc = await g.HttpContext.RequestServices.GetRequiredService<HesapServisi>().Eslestir(
                    new TekSifreKisisi(k.Subject, k.DisplayName, k.Email, k.EmailVerified, k.StudentNo, k.Department, k.Roles.ToHashSet()), g.HttpContext.RequestAborted);
                if (sonuc.Giris is not { } giris) { g.Reject(sonuc.Ret!, sonuc.RetKodu!); return; }
                foreach (var c in Kimlik.Claimler(giris)) g.AddClaim(c.Type, c.Value);
            };
            // TekSifre ana ekranındaki rol etiketi. Hiç girmemiş kişi için yanıt verilmez ("bilinmiyor").
            o.OnRoleQuery = async q =>
            {
                var gorevler = await q.Services.GetRequiredService<HesapServisi>().Gorevler(q.Subject, q.CancellationToken);
                if (gorevler is null) return;
                if (gorevler.Count == 0) q.Deny();
                else q.Grant(gorevler.Select(x => x.Rol switch { Domain.Ortak.Rol.Danisman => "Danışman", Domain.Ortak.Rol.Yonetici => "Yönetici", _ => "Öğrenci" }).ToArray());
            };
        });
        s.AddAuthorization();
    }

    public static void UseGiris(this WebApplication app)
    {
        if (app.Configuration.TekSifreEtkin()) { app.UseTekSifre(); app.MapTekSifreEndpoints(); }
        else { app.UseAuthentication(); app.UseAuthorization(); }

        // Çerezdeki görev her istekte veritabanıyla doğrulanır; geçersizse oturum düşer.
        app.Use(async (http, sonraki) =>
        {
            if (http.User.Identity?.IsAuthenticated == true && http.Request.Path.StartsWithSegments("/api") && !http.Request.Path.StartsWithSegments("/api/auth"))
            {
                var sp = http.RequestServices;
                if (!await sp.GetRequiredService<HesapServisi>().GecerliMi(sp.GetRequiredService<IAktifKullanici>(), http.RequestAborted))
                {
                    await http.SignOutAsync(Kimlik.Sema);
                    http.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    return;
                }
            }
            await sonraki();
        });
    }
}
