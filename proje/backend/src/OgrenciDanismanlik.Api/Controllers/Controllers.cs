using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Controllers;

// Denetleyiciler incedir: yalnızca HTTP'yi servislere bağlar. Kurallar Application'da,
// hatalar HataIsleyici'de ProblemDetails'e çevrilir. [ApiController] geçersiz girdide
// otomatik 400 + ValidationProblemDetails döndürür. Uç listesi frontend'deki
// src/services/adapters/http.ts ile birebir aynıdır.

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

    // Form tanımları ve akademik birimler kişisel veri içermez.
    [HttpGet("formlar")]
    public IReadOnlyList<FormTanimi> Formlar() => katalog.Formlar();

    [HttpGet("birimler")]
    public IReadOnlyList<AkademikBirim> Birimler() => katalog.Birimler();
}

[ApiController, Authorize]
[Route("api/v1/talepler")]
public sealed class TaleplerController(TalepServisi talepler) : ControllerBase
{
    // "kapsam" parametresi kabul edilir ama yok sayılır: kapsamı oturumdaki rol belirler.
    [HttpGet]
    public Task<IReadOnlyList<TalepDto>> Listele([FromQuery] string? durum, [FromQuery] string? kategoriId, [FromQuery] string? arama, CancellationToken ct) =>
        talepler.Listele(durum, kategoriId, arama, ct);

    [HttpGet("{id}"), Denetim("Talebi görüntüledi")]
    public Task<TalepDto> Getir(string id, CancellationToken ct) => talepler.Getir(id, ct);

    [HttpPost, Authorize(Roles = Kimlik.OgrenciRolu)]
    public async Task<ActionResult<TalepDto>> Olustur(TalepOlusturGirdisi girdi, CancellationToken ct)
    {
        var t = await talepler.Olustur(girdi, ct);
        return CreatedAtAction(nameof(Getir), new { id = t.Id }, t);
    }

    [HttpPost("{id}/mesajlar"), Denetim("Talebe yanıt yazdı")]
    public Task<TalepDto> MesajEkle(string id, MesajGirdisi girdi, CancellationToken ct) => talepler.MesajEkle(id, girdi, ct);

    [HttpPatch("{id}/durum"), Denetim("Talebin durumunu değiştirdi")]
    public Task<TalepDto> DurumGuncelle(string id, DurumGirdisi girdi, CancellationToken ct) => talepler.DurumGuncelle(id, girdi, ct);

    [HttpPost("{id}/yonlendir"), Authorize(Roles = Kimlik.DanismanRolu), Denetim("Talebi yönlendirdi")]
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

[ApiController, Authorize]
[Route("api/v1/danisman")]
public sealed class DanismanController(DanismanServisi danisman) : ControllerBase
{
    [HttpGet("ogrenciler"), Denetim("Danışan listesini görüntüledi")]
    public Task<IReadOnlyList<DanisanOgrenciDto>> Ogrenciler(CancellationToken ct) => danisman.Ogrenciler(ct);

    // Yalnız bölüm başkanı: bölümün bütün öğrencileri ve danışmanları (kimlik, sınıf, statü).
    [HttpGet("bolum-ogrencileri"), Denetim("Bölüm öğrencilerini görüntüledi")]
    public Task<IReadOnlyList<BolumOgrencisiDto>> BolumOgrencileri(CancellationToken ct) => danisman.BolumOgrencileri(ct);

    // Boş metin notu siler; yanıt 204 (gövdesiz).
    [HttpPut("ogrenciler/{no}/not"), Denetim("Danışman notunu değiştirdi")]
    public Task<DanismanNotuDto?> NotKaydet(string no, NotGirdisi girdi, CancellationToken ct) => danisman.NotKaydet(no, girdi.Metin, ct);

    [HttpPost("ogrenciler/davet"), Denetim("Öğrencileri görüşmeye çağırdı")]
    public Task<DavetSonucuDto> DavetEt(DavetGirdisi girdi, CancellationToken ct) => danisman.DavetEt(girdi, ct);

    [HttpPut("ofis"), Denetim("Ofis saatlerini değiştirdi")]
    public Task<DanismanDto> OfisGuncelle(OfisGirdisi girdi, CancellationToken ct) => danisman.OfisGuncelle(girdi, ct);

    [HttpGet("gorusmeler"), Denetim("Görüşme kayıtlarını görüntüledi")]
    public Task<IReadOnlyList<GorusmeDto>> Gorusmeler([FromQuery] string? ogrenciNo, CancellationToken ct) => danisman.Gorusmeler(ogrenciNo, ct);

    [HttpPost("gorusmeler"), Denetim("Görüşme kaydı ekledi")]
    public async Task<ActionResult<GorusmeDto>> GorusmeEkle(GorusmeGirdisi girdi, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await danisman.GorusmeEkle(girdi, ct));

    [HttpPatch("gorusmeler/{id}"), Denetim("Görüşme kaydını güncelledi")]
    public Task<GorusmeDto> GorusmeGuncelle(string id, GorusmeGuncelleGirdisi girdi, CancellationToken ct) => danisman.GorusmeGuncelle(id, girdi, ct);
}

// Öğrencinin kendi beyan bilgileri ve bursları; burs kriterleri (herkes okur, süper yönetici yazar).
[ApiController, Authorize]
[Route("api/v1")]
public sealed class BursController(BursServisi burs) : ControllerBase
{
    [HttpGet("ogrenci/bilgiler")]
    public Task<OgrenciBilgileriDto> Bilgilerim(CancellationToken ct) => burs.Bilgilerim(ct);

    [HttpPut("ogrenci/profil")]
    public Task<OgrenciBilgileriDto> ProfilKaydet(ProfilGirdisi girdi, CancellationToken ct) => burs.ProfilKaydet(girdi, ct);

    [HttpPut("ogrenci/burslar")]
    public Task<OgrenciBilgileriDto> BurslarKaydet(BurslarGirdisi girdi, CancellationToken ct) => burs.BurslarKaydet(girdi.Burslar, ct);

    [HttpGet("burs-kriterleri")]
    public Task<BursKriterleriDto> Kriterler(CancellationToken ct) => burs.Kriterler(ct);

    [HttpPut("yonetim/burs-kriterleri"), Denetim("Burs kriterlerini değiştirdi")]
    public Task<BursKriterleriDto> KriterleriKaydet(BursKriterleriGirdisi girdi, CancellationToken ct) => burs.KriterleriKaydet(girdi.Kriterler, ct);
}

[ApiController, Authorize]
[Route("api/v1/basvurular")]
public sealed class BasvurularController(BasvuruServisi basvurular) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<BasvuruDto>> Listele([FromQuery] string? durum, [FromQuery] string? ogrenciNo, CancellationToken ct) =>
        basvurular.Listele(durum, ogrenciNo, ct);

    [HttpGet("{no}"), Denetim("Başvuruyu görüntüledi")]
    public Task<BasvuruDto> Getir(string no, CancellationToken ct) => basvurular.Getir(no, ct);

    [HttpPost, Denetim("Öğrenci adına başvuru açtı")]
    public async Task<ActionResult<BasvuruDto>> Olustur(BasvuruOlusturGirdisi girdi, CancellationToken ct)
    {
        var b = await basvurular.Olustur(girdi, ct);
        return CreatedAtAction(nameof(Getir), new { no = b.No }, b);
    }

    [HttpPut("{no}")]
    public Task<BasvuruDto> Guncelle(string no, BasvuruGuncelleGirdisi girdi, CancellationToken ct) => basvurular.Guncelle(no, girdi, ct);

    [HttpPost("{no}/karar"), Denetim("Başvuruya karar verdi")]
    public Task<BasvuruDto> Karar(string no, KararGirdisi girdi, CancellationToken ct) => basvurular.Karar(no, girdi, ct);

    [HttpPost("{no}/geri-cek")]
    public Task<BasvuruDto> GeriCek(string no, CancellationToken ct) => basvurular.GeriCek(no, ct);

    [HttpPost("ice-aktar"), Authorize(Roles = Kimlik.DanismanRolu), Denetim("Toplu başvuru aktardı")]
    public Task<IceAktarimSonucuDto> IceAktar(IceAktarimGirdisi girdi, CancellationToken ct) => basvurular.IceAktar(girdi.Satirlar ?? [], ct);
}

[ApiController, Authorize]
[Route("api/v1/dosyalar")]
public sealed class DosyalarController(DosyaServisi dosyalar) : ControllerBase
{
    [HttpPost, RequestSizeLimit(12 * 1024 * 1024)]
    public async Task<ActionResult<DosyaOzeti>> Yukle(IFormFile? dosya, CancellationToken ct)
    {
        if (dosya is null || dosya.Length == 0) throw new IsKuraliHatasi("Dosya seçilmedi.");
        await using var akis = dosya.OpenReadStream();
        return StatusCode(StatusCodes.Status201Created, await dosyalar.Yukle(dosya.FileName, dosya.ContentType, dosya.Length, akis, ct));
    }

    [HttpGet("{id}"), Denetim("Dosya indirdi")]
    public async Task<IActionResult> Indir(string id, CancellationToken ct)
    {
        var d = await dosyalar.Indir(id, ct);
        return File(d.Icerik, d.Tur, d.Ad);
    }
}

[ApiController]
[Route("api/v1")]
public sealed class YonetimController(YonetimServisi yonetim) : ControllerBase
{

    [HttpGet("yonetim/hocalar"), Authorize(Roles = Kimlik.YoneticiRolu)]
    public Task<IReadOnlyList<HocaDto>> Hocalar(CancellationToken ct) => yonetim.Hocalar(ct);

    [HttpPost("yonetim/hocalar"), Authorize(Roles = Kimlik.YoneticiRolu), Denetim("Öğretim elemanı ekledi")]
    public async Task<ActionResult<HocaDto>> HocaEkle(HocaGirdisi girdi, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await yonetim.HocaEkle(girdi, ct));

    [HttpPut("yonetim/hocalar/{id}"), Authorize(Roles = Kimlik.YoneticiRolu), Denetim("Öğretim elemanını güncelledi")]
    public Task<HocaDto> HocaGuncelle(string id, HocaGuncelleGirdisi girdi, CancellationToken ct) => yonetim.HocaGuncelle(id, girdi, ct);

    [HttpGet("yonetim/ogrenciler"), Authorize(Roles = Kimlik.YoneticiRolu), Denetim("Öğrenci listesini görüntüledi")]
    public Task<IReadOnlyList<OgrenciDto>> Ogrenciler(CancellationToken ct) => yonetim.Ogrenciler(ct);

    [HttpPost("yonetim/danisman-atama"), Authorize(Roles = Kimlik.YoneticiRolu), Denetim("Danışman atadı")]
    public Task<AtamaSonucuDto> DanismanAta(DanismanAtamaGirdisi girdi, CancellationToken ct) => yonetim.DanismanAta(girdi, ct);

    [HttpGet("yonetim/atama-gecmisi"), Authorize(Roles = Kimlik.YoneticiRolu)]
    public Task<IReadOnlyList<AtamaKaydiDto>> AtamaGecmisi([FromQuery] string? ogrenciNo, CancellationToken ct) => yonetim.AtamaGecmisi(ogrenciNo, ct);

    [HttpPut("yonetim/ogrenciler/{no}/statu"), Authorize(Roles = Kimlik.YoneticiRolu), Denetim("Öğrenci statüsünü değiştirdi")]
    public Task<OgrenciDto> StatuGuncelle(string no, StatuGirdisi girdi, CancellationToken ct) => yonetim.StatuGuncelle(no, girdi, ct);

    [HttpPut("yonetim/ogrenciler/{no}/ek-danismanlar"), Authorize(Roles = Kimlik.YoneticiRolu), Denetim("ÇAP/yan dal danışmanını değiştirdi")]
    public Task<OgrenciDto> EkDanismanlar(string no, EkDanismanlarGirdisi girdi, CancellationToken ct) =>
        yonetim.EkDanismanlarGuncelle(no, girdi.EkDanismanlar ?? [], ct);
}

[ApiController, Authorize]
[Route("api/v1/bildirimler")]
public sealed class BildirimlerController(BildirimServisi bildirimler) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<BildirimDto>> Listele(CancellationToken ct) => bildirimler.Listele(ct);

    [HttpPost("okundu")]
    public async Task<IActionResult> Oku(BildirimOkuGirdisi? girdi, CancellationToken ct)
    {
        await bildirimler.Oku(girdi?.Idler, ct);
        return NoContent();
    }
}
