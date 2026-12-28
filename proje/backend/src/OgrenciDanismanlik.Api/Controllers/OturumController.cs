using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Controllers;

public sealed class DemoAyarlari
{
    public const string Bolum = "Demo";
    public bool Etkin { get; set; }
    public string OgrenciNo { get; set; } = "2023010245";
    public string DanismanId { get; set; } = "d1";
    public string YoneticiId { get; set; } = "y1";
}

// Oturum. Giriş TekSifre ile yapılır (/api/auth/login, /api/auth/logout uçlarını paket sağlar); bu denetleyici
// GET /oturum (giriş yoksa 401 → arayüz giriş ekranını gösterir) ve POST /oturum/gorev sunar.
// Demo modunda (yalnızca geliştirme):
//  - GET /oturum/demo-hesaplar : giriş ekranındaki hazır hesaplar,
//  - POST /oturum/giris        : seçilen öğrenci, danışman ya da yönetici olarak giriş,
//  - POST /oturum/rol          : o rolün varsayılan hesabıyla giriş (testler için).
[ApiController]
[Route("api/v1/oturum")]
public sealed class OturumController(OturumServisi oturum, HesapServisi hesap, IOptions<DemoAyarlari> demo, IConfiguration yapilandirma) : ControllerBase
{
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<OturumDto>> Getir(CancellationToken ct)
    {
        if (User.Identity?.IsAuthenticated != true) return Unauthorized();
        try
        {
            return await OturumGetir(ct);
        }
        catch (KimlikHatasi)
        {
            // Hesap pasife alındı ya da silindi: çerezi düşür, arayüz giriş ekranına dönsün.
            await HttpContext.SignOutAsync(Kimlik.Sema);
            return Unauthorized();
        }
    }

    // TekSifre oturumunda hesabın bütün görevleri ve çıkış adresi de döner.
    private async Task<OturumDto> OturumGetir(CancellationToken ct)
    {
        var o = await oturum.Getir(ct);
        if (User.FindFirst(Kimlik.SubClaim)?.Value is not { } sub) return o;
        return o with { Roller = (await hesap.Gorevler(sub, ct))?.Select(g => g.Rol).ToList(), CikisAdresi = "/api/auth/logout" };
    }

    // Giriş ekranı hangi düğmeleri gösterecek?
    [HttpGet("giris-ayarlari"), AllowAnonymous]
    public GirisAyarlariDto GirisAyarlari() => new(yapilandirma.TekSifreEtkin(), demo.Value.Etkin);

    [HttpPost("gorev"), Authorize]
    public async Task<ActionResult<OturumDto>> GorevDegistir(RolGirdisi girdi, CancellationToken ct)
    {
        await Kimlik.GorevDegistir(HttpContext, await hesap.GorevDegistir(User.FindFirst(Kimlik.SubClaim)?.Value, girdi.Rol!.Value, ct));
        return await OturumGetir(ct);
    }

    [HttpGet("demo-hesaplar"), AllowAnonymous]
    public async Task<ActionResult<GirisSecenekleriDto>> DemoHesaplar(CancellationToken ct)
    {
        if (!demo.Value.Etkin) return NotFound();
        return await oturum.Secenekler(demo.Value.OgrenciNo, ct);
    }

    [HttpPost("giris"), AllowAnonymous]
    public async Task<ActionResult<OturumDto>> Giris(GirisGirdisi girdi, CancellationToken ct)
    {
        if (!demo.Value.Etkin) return NotFound();
        var bilgi = await oturum.GirisDogrula(girdi.Rol!.Value, girdi.Kimlik, ct);
        await Kimlik.GirisYap(HttpContext, Kimlik.Olustur(bilgi));
        return await oturum.Getir(ct);
    }

    [HttpPost("rol"), AllowAnonymous]
    public async Task<ActionResult<object>> RolDegistir(RolGirdisi girdi, CancellationToken ct)
    {
        if (!demo.Value.Etkin) return NotFound();
        var rol = girdi.Rol!.Value;
        var kimlik = rol switch { Rol.Danisman => demo.Value.DanismanId, Rol.Yonetici => demo.Value.YoneticiId, _ => demo.Value.OgrenciNo };
        await Kimlik.GirisYap(HttpContext, Kimlik.Olustur(await oturum.GirisDogrula(rol, kimlik, ct)));
        return new { rol };
    }

    [HttpPost("cikis"), AllowAnonymous]
    public async Task<IActionResult> Cikis()
    {
        await HttpContext.SignOutAsync(Kimlik.Sema);
        return NoContent();
    }
}
