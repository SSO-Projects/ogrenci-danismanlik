using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Sozlesme;

namespace OgrenciDanismanlik.Api.Controllers;

// Denetleyiciler incedir: yalnızca HTTP'yi servislere bağlar. Kurallar Application'da,
// hatalar HataIsleyici'de ProblemDetails'e çevrilir. [ApiController] geçersiz girdide
// otomatik 400 + ValidationProblemDetails döndürür.

[ApiController, AllowAnonymous]
[Route("api/v1")]
public sealed class KatalogController(KatalogServisi katalog, IstatistikServisi istatistik) : ControllerBase
{
    [HttpGet("kategoriler")]
    public Task<IReadOnlyList<KategoriDto>> Kategoriler(CancellationToken ct) => katalog.Kategoriler(ct);

    [HttpGet("sss")]
    public Task<IReadOnlyList<SssDto>> Sss(CancellationToken ct) => katalog.Sss(ct);

    [HttpGet("duyurular")]
    public Task<IReadOnlyList<DuyuruDto>> Duyurular(CancellationToken ct) => katalog.Duyurular(ct);

    // Yalnızca toplam sayılar (kişisel veri yok) → ana sayfada herkese açık
    [HttpGet("istatistikler")]
    public Task<IstatistiklerDto> Istatistikler(CancellationToken ct) => istatistik.Getir(ct);
}

[ApiController, Authorize]
[Route("api/v1/talepler")]
public sealed class TaleplerController(TalepServisi talepler) : ControllerBase
{
    // "kapsam" parametresi kabul edilir ama yok sayılır: kapsamı oturumdaki rol belirler.
    [HttpGet]
    public Task<IReadOnlyList<TalepDto>> Listele([FromQuery] string? durum, [FromQuery] string? kategoriId, [FromQuery] string? arama, CancellationToken ct) =>
        talepler.Listele(durum, kategoriId, arama, ct);

    [HttpGet("{id}")]
    public Task<TalepDto> Getir(string id, CancellationToken ct) => talepler.Getir(id, ct);

    [HttpPost, Authorize(Roles = Kimlik.OgrenciRolu)]
    public async Task<ActionResult<TalepDto>> Olustur(TalepOlusturGirdisi girdi, CancellationToken ct)
    {
        var t = await talepler.Olustur(girdi, ct);
        return CreatedAtAction(nameof(Getir), new { id = t.Id }, t);
    }

    [HttpPost("{id}/mesajlar")]
    public Task<TalepDto> MesajEkle(string id, MesajGirdisi girdi, CancellationToken ct) => talepler.MesajEkle(id, girdi, ct);

    [HttpPatch("{id}/durum")]
    public Task<TalepDto> DurumGuncelle(string id, DurumGirdisi girdi, CancellationToken ct) => talepler.DurumGuncelle(id, girdi, ct);

    [HttpPost("{id}/yonlendir"), Authorize(Roles = Kimlik.DanismanRolu)]
    public Task<TalepDto> Yonlendir(string id, YonlendirGirdisi girdi, CancellationToken ct) => talepler.Yonlendir(id, girdi, ct);
}

[ApiController, Authorize]
[Route("api/v1/randevular")]
public sealed class RandevularController(RandevuServisi randevular) : ControllerBase
{
    [HttpGet("slotlar"), Authorize(Roles = Kimlik.OgrenciRolu)]
    public Task<RandevuSlotlariDto> Slotlar([FromQuery] int gunSayisi = 10, CancellationToken ct = default) => randevular.Slotlar(gunSayisi, ct);

    [HttpPost, Authorize(Roles = Kimlik.OgrenciRolu)]
    public async Task<ActionResult<RandevuDto>> Olustur(RandevuOlusturGirdisi girdi, CancellationToken ct)
    {
        var r = await randevular.Olustur(girdi, ct);
        return StatusCode(StatusCodes.Status201Created, r);
    }

    [HttpGet]
    public Task<IReadOnlyList<RandevuDto>> Listele(CancellationToken ct) => randevular.Listele(ct);

    [HttpPost("{id}/iptal")]
    public Task<RandevuDto> Iptal(string id, CancellationToken ct) => randevular.Iptal(id, ct);
}

[ApiController, Authorize(Roles = Kimlik.DanismanRolu)]
[Route("api/v1/danisman")]
public sealed class DanismanController(DanismanServisi danisman) : ControllerBase
{
    [HttpGet("ogrenciler")]
    public Task<IReadOnlyList<DanisanOgrenciDto>> Ogrenciler(CancellationToken ct) => danisman.Ogrenciler(ct);
}
