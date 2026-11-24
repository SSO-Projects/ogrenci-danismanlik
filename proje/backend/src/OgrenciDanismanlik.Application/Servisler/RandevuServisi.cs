using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;

namespace OgrenciDanismanlik.Application.Servisler;

public sealed class RandevuServisi(IUygulamaVeritabani db, IAktifKullanici kullanici, TimeProvider saat, IOptions<KurumAyarlari> kurum)
{
    private const int EnFazlaGun = 30;

    private async Task<(Ogrenci Ogrenci, Danisman Danisman)> OgrenciVeDanismani(CancellationToken ct)
    {
        if (kullanici.Rol != Rol.Ogrenci) throw new YetkiHatasi("Bu işlem öğrenciye özeldir.");
        var o = await db.Ogrenciler.FirstOrDefaultAsync(x => x.No == kullanici.OgrenciNo, ct) ?? throw new YetkiHatasi();
        var d = await db.Danismanlar.FirstOrDefaultAsync(x => x.Id == o.DanismanId, ct) ?? throw new BulunamadiHatasi("Danışman bulunamadı.");
        return (o, d);
    }

    private async Task<IReadOnlyList<SlotGunu>> SlotlariUret(Danisman d, int gunSayisi, CancellationToken ct)
    {
        var simdi = saat.GetUtcNow();
        var dolu = (await db.Randevular.AsNoTracking()
                .Where(r => r.DanismanId == d.Id && r.Durum == RandevuDurumu.Onaylandi && r.Bas >= simdi)
                .Select(r => r.Bas).ToListAsync(ct))
            .ToHashSet();
        return SlotUretici.Uret(d.OfisSaatleri, simdi, kurum.Value.Dilim(), gunSayisi, dolu);
    }

    public async Task<RandevuSlotlariDto> Slotlar(int gunSayisi, CancellationToken ct)
    {
        var (_, d) = await OgrenciVeDanismani(ct);
        var gunler = await SlotlariUret(d, Math.Clamp(gunSayisi, 1, EnFazlaGun), ct);
        return new RandevuSlotlariDto(d.Dto(), gunler.Select(g => new SlotGunuDto(g.Tarih, g.Slotlar.Select(s => new SlotDto(s.Bas, s.Dolu)).ToList())).ToList());
    }

    public async Task<RandevuDto> Olustur(RandevuOlusturGirdisi g, CancellationToken ct)
    {
        var (o, d) = await OgrenciVeDanismani(ct);
        var bas = g.Bas!.Value;

        // Gizli konular (PDR, haklar) akademik danışmanla randevu konusu olamaz.
        var kategori = await db.Kategoriler.FirstOrDefaultAsync(k => k.Id == g.KategoriId, ct);
        if (kategori is null || kategori.Gizli) throw new IsKuraliHatasi("Geçersiz görüşme konusu.");

        // İstenen saat gerçekten danışmanın ofis saatlerinden üretilen bir slot mu?
        var slot = (await SlotlariUret(d, EnFazlaGun, ct)).SelectMany(x => x.Slotlar).FirstOrDefault(s => s.Bas == bas);
        if (slot is null) throw new IsKuraliHatasi("Seçilen saat danışmanın ofis saatleri içinde değil.");
        if (slot.Dolu) throw new CakismaHatasi("Bu saat az önce doldu, lütfen başka bir saat seç.");

        var r = Randevu.Olustur(d, o, bas, g.KategoriId, g.Not, g.Tur, saat.GetUtcNow());
        db.Randevular.Add(r);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // İki öğrenci aynı slotu aynı anda seçerse veritabanındaki benzersiz indeks ikincisini reddeder.
            throw new CakismaHatasi("Bu saat az önce doldu, lütfen başka bir saat seç.");
        }
        return r.Dto();
    }

    public async Task<IReadOnlyList<RandevuDto>> Listele(CancellationToken ct)
    {
        var sorgu = db.Randevular.AsNoTracking().Where(r => r.Durum == RandevuDurumu.Onaylandi);
        sorgu = kullanici.Rol == Rol.Ogrenci
            ? sorgu.Where(r => r.OgrenciNo == kullanici.OgrenciNo)
            : sorgu.Where(r => r.DanismanId == kullanici.DanismanId);
        return (await sorgu.OrderBy(r => r.Bas).ToListAsync(ct)).Select(r => r.Dto()).ToList();
    }

    public async Task<RandevuDto> Iptal(string id, CancellationToken ct)
    {
        var r = await db.Randevular.FirstOrDefaultAsync(x => x.Id == id, ct);
        var yetkili = r is not null && (kullanici.Rol == Rol.Ogrenci ? r.OgrenciNo == kullanici.OgrenciNo : r.DanismanId == kullanici.DanismanId);
        if (!yetkili) throw new BulunamadiHatasi("Randevu bulunamadı.");
        r!.Iptal();
        await db.SaveChangesAsync(ct);
        return r.Dto();
    }
}
