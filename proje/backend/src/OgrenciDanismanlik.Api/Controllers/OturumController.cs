using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Controllers;

public sealed record DemoGirisGirdisi([System.ComponentModel.DataAnnotations.Required] Rol? Rol, [System.ComponentModel.DataAnnotations.Required] string Kimlik);

public sealed class DemoAyarlari
{
    public const string Bolum = "Demo";
    public bool Etkin { get; set; }
    public string OgrenciNo { get; set; } = "2023010245";
    public string DanismanId { get; set; } = "d1";
}

// Oturum. Gerçek sistemde giriş kurumun SSO'su (OpenID Connect) ile yapılır; bu denetleyici
// GET /oturum (giriş yoksa 401 → arayüz giriş ekranını gösterir) ve POST /oturum/cikis sunar.
// Demo modunda (yalnızca geliştirme), SSO bağlanana kadar:
//  - GET /oturum/demo-hesaplar : giriş ekranındaki hazır hesaplar,
//  - POST /oturum/giris        : seçilen öğrenci ya da danışman olarak giriş,
//  - POST /oturum/rol          : o rolün varsayılan hesabıyla giriş (testler için).
[ApiController]
[Route("api/v1/oturum")]
public sealed class OturumController(OturumServisi oturum, IUygulamaVeritabani db, IOptions<DemoAyarlari> demo) : ControllerBase
{
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<OturumDto>> Getir(CancellationToken ct)
    {
        if (User.Identity?.IsAuthenticated != true) return Unauthorized();
        return await oturum.Getir(ct);
    }

    [HttpGet("demo-hesaplar"), AllowAnonymous]
    public async Task<ActionResult<object>> DemoHesaplar(CancellationToken ct)
    {
        if (!demo.Value.Etkin) return NotFound();
        var ogrenciler = await db.Ogrenciler.AsNoTracking().OrderBy(o => o.No == demo.Value.OgrenciNo ? 0 : 1).ThenBy(o => o.Ad)
            .Select(o => new { o.No, o.Ad, o.Bolum, o.Sinif }).ToListAsync(ct);
        var danismanlar = await db.Danismanlar.AsNoTracking().Select(d => new { d.Id, d.Ad, d.Bolum }).ToListAsync(ct);
        return new { ogrenciler, danismanlar };
    }

    [HttpPost("giris"), AllowAnonymous]
    public async Task<ActionResult<OturumDto>> Giris(DemoGirisGirdisi girdi, CancellationToken ct)
    {
        if (!demo.Value.Etkin) return NotFound();
        var rol = girdi.Rol!.Value;
        if (rol == Rol.Danisman)
        {
            var d = await db.Danismanlar.AsNoTracking().FirstOrDefaultAsync(x => x.Id == girdi.Kimlik, ct);
            if (d is null) return Problem(statusCode: 401, title: "Giriş başarısız", detail: "Danışman bulunamadı.");
            await Kimlik.GirisYap(HttpContext, Kimlik.Olustur(Rol.Danisman, d.Ad, null, d.Id));
        }
        else
        {
            var o = await db.Ogrenciler.AsNoTracking().FirstOrDefaultAsync(x => x.No == girdi.Kimlik, ct);
            if (o is null) return Problem(statusCode: 401, title: "Giriş başarısız", detail: "Öğrenci bulunamadı.");
            await Kimlik.GirisYap(HttpContext, Kimlik.Olustur(Rol.Ogrenci, o.Ad, o.No, null));
        }
        return await oturum.Getir(ct);
    }

    [HttpPost("rol"), AllowAnonymous]
    public async Task<ActionResult<object>> RolDegistir(RolGirdisi girdi, CancellationToken ct)
    {
        if (!demo.Value.Etkin) return NotFound();
        await DemoGiris(girdi.Rol!.Value, ct);
        return new { rol = girdi.Rol };
    }

    [HttpPost("cikis"), AllowAnonymous]
    public async Task<IActionResult> Cikis()
    {
        await HttpContext.SignOutAsync(Kimlik.Sema);
        return NoContent();
    }

    private async Task DemoGiris(Rol rol, CancellationToken ct)
    {
        if (rol == Rol.Danisman)
        {
            var d = await db.Danismanlar.AsNoTracking().FirstAsync(x => x.Id == demo.Value.DanismanId, ct);
            await Kimlik.GirisYap(HttpContext, Kimlik.Olustur(Rol.Danisman, d.Ad, null, d.Id));
        }
        else
        {
            var o = await db.Ogrenciler.AsNoTracking().FirstAsync(x => x.No == demo.Value.OgrenciNo, ct);
            await Kimlik.GirisYap(HttpContext, Kimlik.Olustur(Rol.Ogrenci, o.Ad, o.No, null));
        }
    }
}
