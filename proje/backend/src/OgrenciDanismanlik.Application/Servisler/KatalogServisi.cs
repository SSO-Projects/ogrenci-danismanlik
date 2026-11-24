using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;

namespace OgrenciDanismanlik.Application.Servisler;

public sealed class KatalogServisi(IUygulamaVeritabani db)
{
    public async Task<IReadOnlyList<KategoriDto>> Kategoriler(CancellationToken ct) =>
        (await db.Kategoriler.AsNoTracking().OrderBy(k => k.Sira).ToListAsync(ct)).Select(k => k.Dto()).ToList();

    public async Task<IReadOnlyList<SssDto>> Sss(CancellationToken ct) =>
        (await db.Sss.AsNoTracking().OrderBy(s => s.Sira).ToListAsync(ct)).Select(s => s.Dto()).ToList();

    public async Task<IReadOnlyList<DuyuruDto>> Duyurular(CancellationToken ct) =>
        (await db.Duyurular.AsNoTracking().OrderBy(d => d.Tarih).ToListAsync(ct)).Select(d => d.Dto()).ToList();
}
