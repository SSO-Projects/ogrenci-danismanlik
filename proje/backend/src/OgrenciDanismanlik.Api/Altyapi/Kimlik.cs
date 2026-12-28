using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Altyapi;

// Oturum bilgisini taşıyan claim adları ve roller
public static class Kimlik
{
    public const string Sema = CookieAuthenticationDefaults.AuthenticationScheme;
    public const string RolClaim = "role"; // TekSifre paketinin uygulama rolü claim'iyle aynı ad
    public const string SubClaim = "sub";
    public const string AdClaim = "ad";
    public const string OgrenciNoClaim = "ogrenciNo";
    public const string DanismanIdClaim = "danismanId";
    public const string YoneticiIdClaim = "yoneticiId";

    public const string OgrenciRolu = "ogrenci";
    public const string DanismanRolu = "danisman";
    public const string YoneticiRolu = "yonetici";

    public static string RolAdi(Rol rol) => rol switch { Rol.Danisman => DanismanRolu, Rol.Yonetici => YoneticiRolu, _ => OgrenciRolu };

    public static ClaimsPrincipal Olustur(GirisBilgisi g) => new(new ClaimsIdentity(Claimler(g), Sema, AdClaim, RolClaim));

    // Hız sınırında kişiyi ayıran anahtar
    public static string KisiAnahtari(ClaimsPrincipal k) => $"{k.FindFirstValue(RolClaim)}:{k.FindFirstValue(OgrenciNoClaim) ?? k.FindFirstValue(DanismanIdClaim) ?? k.FindFirstValue(YoneticiIdClaim)}";

    // Aynı oturumda görev değişikliği: göreve ait claim'ler yenilenir, TekSifre bilgileri (sub, sid) kalır.
    public static async Task GorevDegistir(HttpContext http, GirisBilgisi g)
    {
        var oturum = await http.AuthenticateAsync(Sema);
        var eski = (ClaimsIdentity)http.User.Identity!;
        string[] gorev = [RolClaim, AdClaim, OgrenciNoClaim, DanismanIdClaim, YoneticiIdClaim];
        var kimlik = new ClaimsIdentity(eski.Claims.Where(c => !gorev.Contains(c.Type)).Concat(Claimler(g)), eski.AuthenticationType, eski.NameClaimType, eski.RoleClaimType);
        var kullanici = new ClaimsPrincipal(kimlik);
        await http.SignInAsync(Sema, kullanici, oturum.Properties);
        http.User = kullanici;
    }

    public static IReadOnlyList<Claim> Claimler(GirisBilgisi g)
    {
        var claims = new List<Claim> { new(RolClaim, RolAdi(g.Rol)), new(AdClaim, g.Ad) };
        if (g.OgrenciNo is not null) claims.Add(new(OgrenciNoClaim, g.OgrenciNo));
        if (g.DanismanId is not null) claims.Add(new(DanismanIdClaim, g.DanismanId));
        if (g.YoneticiId is not null) claims.Add(new(YoneticiIdClaim, g.YoneticiId));
        return claims;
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
    public Rol Rol => Kullanici?.FindFirstValue(Kimlik.RolClaim) switch
    {
        Kimlik.DanismanRolu => Rol.Danisman,
        Kimlik.YoneticiRolu => Rol.Yonetici,
        _ => Rol.Ogrenci,
    };
    public string Ad => Kullanici?.FindFirstValue(Kimlik.AdClaim) ?? "";
    public string? OgrenciNo => Kullanici?.FindFirstValue(Kimlik.OgrenciNoClaim);
    public string? DanismanId => Kullanici?.FindFirstValue(Kimlik.DanismanIdClaim);
    public string? YoneticiId => Kullanici?.FindFirstValue(Kimlik.YoneticiIdClaim);
    public string? Sub => Kullanici?.FindFirstValue(Kimlik.SubClaim);
}
