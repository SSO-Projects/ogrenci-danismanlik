using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Sozlesme;

namespace OgrenciDanismanlik.Api.Controllers;

// Süper yöneticinin içerik ekranı: duyurular, SSS, konuların yanıt süresi, birim adresleri.
[ApiController, Authorize(Roles = Kimlik.YoneticiRolu)]
[Route("api/v1/yonetim")]
public sealed class IcerikController(IcerikServisi icerik) : ControllerBase
{
    [HttpPost("duyurular"), Denetim("Duyuru ekledi")]
    public async Task<ActionResult<DuyuruDto>> DuyuruEkle(DuyuruGirdisi g, CancellationToken ct) => StatusCode(StatusCodes.Status201Created, await icerik.DuyuruEkle(g, ct));

    [HttpPut("duyurular/{id}"), Denetim("Duyuruyu değiştirdi")]
    public Task<DuyuruDto> DuyuruGuncelle(string id, DuyuruGirdisi g, CancellationToken ct) => icerik.DuyuruGuncelle(id, g, ct);

    [HttpDelete("duyurular/{id}"), Denetim("Duyuruyu sildi")]
    public async Task<IActionResult> DuyuruSil(string id, CancellationToken ct) { await icerik.DuyuruSil(id, ct); return NoContent(); }

    [HttpPost("sss"), Denetim("SSS ekledi")]
    public async Task<ActionResult<SssDto>> SssEkle(SssGirdisi g, CancellationToken ct) => StatusCode(StatusCodes.Status201Created, await icerik.SssEkle(g, ct));

    [HttpPut("sss/{id}"), Denetim("SSS değiştirdi")]
    public Task<SssDto> SssGuncelle(string id, SssGirdisi g, CancellationToken ct) => icerik.SssGuncelle(id, g, ct);

    [HttpDelete("sss/{id}"), Denetim("SSS sildi")]
    public async Task<IActionResult> SssSil(string id, CancellationToken ct) { await icerik.SssSil(id, ct); return NoContent(); }

    [HttpPut("kategoriler/{id}"), Denetim("Konu ayarını değiştirdi")]
    public Task<KategoriDto> KategoriGuncelle(string id, KategoriGirdisi g, CancellationToken ct) => icerik.KategoriGuncelle(id, g, ct);

    [HttpGet("birim-iletisim")]
    public Task<IReadOnlyList<BirimIletisimDto>> Birimler(CancellationToken ct) => icerik.Birimler(ct);

    [HttpPut("birim-iletisim"), Denetim("Birim adresini değiştirdi")]
    public Task<IReadOnlyList<BirimIletisimDto>> BirimKaydet(BirimIletisimDto g, CancellationToken ct) => icerik.BirimKaydet(g, ct);
}

// Öğrenci API'si eşitlemesi, e-posta kuyruğu ve erişim kayıtları.
[ApiController, Authorize(Roles = Kimlik.YoneticiRolu)]
[Route("api/v1/yonetim")]
public sealed class IsletimController(EsitlemeServisi esitleme, ErisimKaydiServisi erisim) : ControllerBase
{
    [HttpGet("esitleme")]
    public Task<EsitlemeDurumuDto> Durum(CancellationToken ct) => esitleme.Durum(ct);

    [HttpPost("esitleme"), Denetim("Eşitlemeyi elle başlattı")]
    public Task<EsitlemeKaydiDto> Calistir(CancellationToken ct) => esitleme.ElleCalistir(ct);

    [HttpGet("erisim-kayitlari")]
    public Task<IReadOnlyList<ErisimKaydiDto>> ErisimKayitlari([FromQuery] string? ogrenciNo, [FromQuery] string? kisi, CancellationToken ct) => erisim.Listele(ogrenciNo, kisi, ct);
}
