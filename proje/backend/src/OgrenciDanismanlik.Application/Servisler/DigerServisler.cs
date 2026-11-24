using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Servisler;

public sealed class OturumServisi(IUygulamaVeritabani db, IAktifKullanici kullanici)
{
    public async Task<OturumDto> Getir(CancellationToken ct)
    {
        if (kullanici.Rol == Rol.Danisman)
        {
            var d = await db.Danismanlar.AsNoTracking().FirstOrDefaultAsync(x => x.Id == kullanici.DanismanId, ct) ?? throw new YetkiHatasi();
            return new OturumDto(Rol.Danisman, null, d.Dto());
        }
        var o = await db.Ogrenciler.AsNoTracking().FirstOrDefaultAsync(x => x.No == kullanici.OgrenciNo, ct) ?? throw new YetkiHatasi();
        var dan = await db.Danismanlar.AsNoTracking().FirstAsync(x => x.Id == o.DanismanId, ct);
        return new OturumDto(Rol.Ogrenci, o.Dto(), dan.Dto());
    }
}

public sealed class DanismanServisi(IUygulamaVeritabani db, IAktifKullanici kullanici)
{
    public async Task<IReadOnlyList<DanisanOgrenciDto>> Ogrenciler(CancellationToken ct)
    {
        if (kullanici.Rol != Rol.Danisman) throw new YetkiHatasi();
        var ogrenciler = await db.Ogrenciler.AsNoTracking().Where(o => o.DanismanId == kullanici.DanismanId).OrderBy(o => o.Ad).ToListAsync(ct);
        var nolar = ogrenciler.Select(o => o.No).ToList();
        // Gizli talepler sayılmaz: danışman sayıdan bile gizli bir başvuru olduğunu çıkaramasın.
        var acik = await db.Talepler.AsNoTracking()
            .Where(t => nolar.Contains(t.OgrenciNo) && !t.Gizli && TalepKurallari.AcikDurumlar.Contains(t.Durum))
            .GroupBy(t => t.OgrenciNo).Select(g => new { No = g.Key, Sayi = g.Count() })
            .ToDictionaryAsync(x => x.No, x => x.Sayi, ct);
        return ogrenciler.Select(o => o.DanisanDto(acik.GetValueOrDefault(o.No))).ToList();
    }
}

// Ana sayfadaki "Rakamlarla Danışmanlık" bandı. Yalnızca toplam sayılar; kişisel veri yok.
public sealed class IstatistikServisi(IUygulamaVeritabani db)
{
    public async Task<IstatistiklerDto> Getir(CancellationToken ct)
    {
        var talepler = await db.Talepler.AsNoTracking().ToListAsync(ct);
        var ilkYanitlar = talepler
            .Select(t => t.Gecmis.OrderBy(g => g.Sira).FirstOrDefault(g => g.Yazar != "Sistem" && g.Yazar != t.OgrenciAd) is { } ilk
                ? (ilk.Zaman - t.Olusturma).TotalHours : (double?)null)
            .Where(x => x is not null).Select(x => x!.Value).ToList();

        var kategoriler = await db.Kategoriler.AsNoTracking().Select(k => k.Birim).ToListAsync(ct);
        return new IstatistiklerDto(
            ToplamTalep: talepler.Count,
            Cozulen: talepler.Count(t => !t.AcikMi),
            AcikTalep: talepler.Count(t => t.AcikMi),
            OrtIlkYanitSaat: ilkYanitlar.Count == 0 ? 0 : (int)Math.Round(ilkYanitlar.Average()),
            KategoriSayisi: kategoriler.Count,
            BirimSayisi: kategoriler.Distinct().Count(),
            Randevu: await db.Randevular.CountAsync(r => r.Durum == RandevuDurumu.Onaylandi, ct));
    }
}
