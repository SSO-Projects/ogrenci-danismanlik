using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Kisiler;

namespace OgrenciDanismanlik.Application.Servisler;

public sealed class KatalogServisi(IUygulamaVeritabani db, ISabitKatalog sabit)
{
    public async Task<IReadOnlyList<KategoriDto>> Kategoriler(CancellationToken ct) =>
        await BagliBirimlerle(await db.Kategoriler.AsNoTracking().OrderBy(k => k.Sira).ToListAsync(ct), ct);

    // BirimBagli yalnızca gizli konularda anlamlı: birimin adresi yoksa öğrenci doğrudan başvuruya yönlendirilir.
    private async Task<IReadOnlyList<KategoriDto>> BagliBirimlerle(List<Domain.Katalog.Kategori> liste, CancellationToken ct)
    {
        var bagli = (await db.BirimIletisimleri.AsNoTracking().Select(x => x.Birim).ToListAsync(ct)).ToHashSet();
        return liste.Select(k => k.Dto(bagli.Contains(k.Birim))).ToList();
    }

    public async Task<IReadOnlyList<SssDto>> Sss(CancellationToken ct) =>
        (await db.Sss.AsNoTracking().OrderBy(s => s.Sira).ToListAsync(ct)).Select(s => s.Dto()).ToList();

    public async Task<IReadOnlyList<DuyuruDto>> Duyurular(CancellationToken ct) =>
        (await db.Duyurular.AsNoTracking().ToListAsync(ct)).OrderBy(d => d.Tarih).Select(d => d.Dto()).ToList();

    public IReadOnlyList<FormTanimi> Formlar() => sabit.Formlar;

    public IReadOnlyList<AkademikBirim> Birimler() => sabit.Birimler;
}