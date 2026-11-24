using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Altyapi;

// Oturum bilgisini taşıyan claim adları ve roller
public static class Kimlik
{
    public const string Sema = CookieAuthenticationDefaults.AuthenticationScheme;
    public const string RolClaim = "rol";
    public const string AdClaim = "ad";
    public const string OgrenciNoClaim = "ogrenciNo";
    public const string DanismanIdClaim = "danismanId";

    public const string OgrenciRolu = "ogrenci";
    public const string DanismanRolu = "danisman";

    public static ClaimsPrincipal Olustur(Rol rol, string ad, string? ogrenciNo, string? danismanId)
    {
        var claims = new List<Claim>
        {
            new(RolClaim, rol == Rol.Danisman ? DanismanRolu : OgrenciRolu),
            new(AdClaim, ad),
        };
        if (ogrenciNo is not null) claims.Add(new(OgrenciNoClaim, ogrenciNo));
        if (danismanId is not null) claims.Add(new(DanismanIdClaim, danismanId));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, Sema, AdClaim, RolClaim));
    }

    public static async Task GirisYap(HttpContext http, ClaimsPrincipal kullanici)
    {
        await http.SignInAsync(Sema, kullanici);
        http.User = kullanici; // aynı istek içinde de oturum açılmış sayılsın
    }
}

// IAktifKullanici'nin HTTP karşılığı: çerezdeki claim'leri okur.
public sealed class HttpAktifKullanici(IHttpContextAccessor erisim) : IAktifKullanici
{
    private ClaimsPrincipal? Kullanici => erisim.HttpContext?.User;

    public bool GirisYapti => Kullanici?.Identity?.IsAuthenticated == true;
    public Rol Rol => Kullanici?.FindFirstValue(Kimlik.RolClaim) == Kimlik.DanismanRolu ? Rol.Danisman : Rol.Ogrenci;
    public string Ad => Kullanici?.FindFirstValue(Kimlik.AdClaim) ?? "";
    public string? OgrenciNo => Kullanici?.FindFirstValue(Kimlik.OgrenciNoClaim);
    public string? DanismanId => Kullanici?.FindFirstValue(Kimlik.DanismanIdClaim);
}
