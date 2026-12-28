using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Servisler;

// Süper yöneticinin yazdığı içerik: duyurular, SSS, konuların yanıt süresi ve birim e-postaları.
public sealed class IcerikServisi(IUygulamaVeritabani db, Baglam b)
{
    private static string Zorunlu(string? s, int enAz, string mesaj) => s?.Trim() is { } m && m.Length >= enAz ? m : throw new IsKuraliHatasi(mesaj);

    private static void Uygula(Duyuru d, DuyuruGirdisi g)
    {
        d.Tur = g.Tur;
        d.Tarih = g.Tarih!.Value;
        d.Baslik = Zorunlu(g.Baslik, 5, "Başlık en az 5 karakter olmalı.");
        d.Ozet = Zorunlu(g.Ozet, 5, "Duyuru metnini yaz.");
    }

    public async Task<DuyuruDto> DuyuruEkle(DuyuruGirdisi g, CancellationToken ct)
    {
        b.YoneticiOlmali();
        var d = new Duyuru { Id = $"n{Guid.CreateVersion7():N}" };
        Uygula(d, g);
        db.Duyurular.Add(d);
        await db.SaveChangesAsync(ct);
        return d.Dto();
    }

    public async Task<DuyuruDto> DuyuruGuncelle(string id, DuyuruGirdisi g, CancellationToken ct)
    {
        b.YoneticiOlmali();
        var d = await db.Duyurular.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Duyuru bulunamadı.");
        Uygula(d, g);
        await db.SaveChangesAsync(ct);
        return d.Dto();
    }

    public async Task DuyuruSil(string id, CancellationToken ct)
    {
        b.YoneticiOlmali();
        db.Duyurular.Remove(await db.Duyurular.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Duyuru bulunamadı."));
        await db.SaveChangesAsync(ct);
    }

    private async Task Uygula(Sss s, SssGirdisi g, CancellationToken ct)
    {
        if (!await db.Kategoriler.AnyAsync(k => k.Id == g.KategoriId, ct)) throw new IsKuraliHatasi("Konu seç.");
        s.KategoriId = g.KategoriId!;
        s.Soru = Zorunlu(g.Soru, 5, "Soruyu yaz.");
        s.Cevap = Zorunlu(g.Cevap, 5, "Cevabı yaz.");
    }

    public async Task<SssDto> SssEkle(SssGirdisi g, CancellationToken ct)
    {
        b.YoneticiOlmali();
        var s = new Sss { Id = $"s{Guid.CreateVersion7():N}", Sira = (await db.Sss.MaxAsync(x => (int?)x.Sira, ct) ?? 0) + 1 };
        await Uygula(s, g, ct);
        db.Sss.Add(s);
        await db.SaveChangesAsync(ct);
        return s.Dto();
    }

    public async Task<SssDto> SssGuncelle(string id, SssGirdisi g, CancellationToken ct)
    {
        b.YoneticiOlmali();
        var s = await db.Sss.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Soru bulunamadı.");
        await Uygula(s, g, ct);
        await db.SaveChangesAsync(ct);
        return s.Dto();
    }

    public async Task SssSil(string id, CancellationToken ct)
    {
        b.YoneticiOlmali();
        db.Sss.Remove(await db.Sss.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Soru bulunamadı."));
        await db.SaveChangesAsync(ct);
    }

    // Yeni süre yalnızca bundan sonra açılan taleplere uygulanır.
    public async Task<KategoriDto> KategoriGuncelle(string id, KategoriGirdisi g, CancellationToken ct)
    {
        b.YoneticiOlmali();
        var k = await db.Kategoriler.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Konu bulunamadı.");
        if (g.SlaGun is < 1 or > 30) throw new IsKuraliHatasi("Yanıt süresi 1 ile 30 iş günü arasında olmalı.");
        k.SlaGun = g.SlaGun;
        k.Ozet = Zorunlu(g.Ozet, 5, "Konunun özetini yaz.");
        await db.SaveChangesAsync(ct);
        return k.Dto(await db.BirimIletisimleri.AnyAsync(x => x.Birim == k.Birim, ct));
    }

    public async Task<IReadOnlyList<BirimIletisimDto>> Birimler(CancellationToken ct)
    {
        b.YoneticiOlmali();
        var adlar = (await db.Kategoriler.AsNoTracking().OrderBy(k => k.Sira).Select(k => k.Birim).ToListAsync(ct)).Distinct();
        var adresler = await db.BirimIletisimleri.AsNoTracking().ToDictionaryAsync(x => x.Birim, x => x.Eposta, ct);
        return adlar.Select(a => new BirimIletisimDto(a, adresler.GetValueOrDefault(a))).ToList();
    }

    // Boş e-posta adresi kaldırır.
    public async Task<IReadOnlyList<BirimIletisimDto>> BirimKaydet(BirimIletisimDto g, CancellationToken ct)
    {
        b.YoneticiOlmali();
        if (!await db.Kategoriler.AnyAsync(k => k.Birim == g.Birim, ct)) throw new IsKuraliHatasi("Tanımsız birim.");
        var eposta = g.Eposta?.Trim().ToLowerInvariant() ?? "";
        var kayit = await db.BirimIletisimleri.FirstOrDefaultAsync(x => x.Birim == g.Birim, ct);
        if (eposta.Length == 0) { if (kayit is not null) db.BirimIletisimleri.Remove(kayit); }
        else
        {
            // Öğrenci bilgisi gideceği için yalnızca üniversitenin kendi adresleri.
            if (!System.Text.RegularExpressions.Regex.IsMatch(eposta, @"^[^\s@]+@([a-z0-9-]+\.)*selcuk\.edu\.tr$")) throw new IsKuraliHatasi("Birimin selcuk.edu.tr uzantılı adresini yaz.");
            if (kayit is null) db.BirimIletisimleri.Add(new BirimIletisim { Birim = g.Birim, Eposta = eposta });
            else kayit.Eposta = eposta;
        }
        await db.SaveChangesAsync(ct);
        return await Birimler(ct);
    }
}

// KVKK erişim kayıtları: yalnızca süper yönetici okur; kayıtlar arayüzden değiştirilemez, silinemez.
public sealed class ErisimKaydiServisi(IUygulamaVeritabani db, Baglam b)
{
    public async Task<IReadOnlyList<ErisimKaydiDto>> Listele(string? ogrenciNo, string? kisi, CancellationToken ct)
    {
        b.YoneticiOlmali();
        var q = db.ErisimKayitlari.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(ogrenciNo)) q = q.Where(x => x.OgrenciNo == ogrenciNo.Trim());
        if (!string.IsNullOrWhiteSpace(kisi)) q = q.Where(x => EF.Functions.Like(x.KullaniciAd, $"%{kisi.Trim()}%"));
        return (await q.OrderByDescending(x => x.Id).Take(300).ToListAsync(ct))
            .Select(x => new ErisimKaydiDto(x.Id.ToString(System.Globalization.CultureInfo.InvariantCulture), x.Zaman, x.KullaniciAd, x.KullaniciRol, x.Islem, x.OgrenciNo, x.Nesne)).ToList();
    }
}
