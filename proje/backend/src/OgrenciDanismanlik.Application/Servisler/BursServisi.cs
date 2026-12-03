using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Servisler;

// Öğrencinin beyan bilgileri, burs kayıtları ve burs değerlendirme kriterleri.
//  - Beyan bilgilerini ve bursları yalnızca öğrencinin kendisi okur/yazar (danışman, danışan
//    listesinde görür: DanismanServisi.Ogrenciler).
//  - Kriterleri giriş yapan herkes okur (kişisel veri değil), yalnızca süper yönetici değiştirir.
// Şartname: frontend/src/services/adapters/mock.ts (bilgilerim, profilKaydet, burslarKaydet, bursKriterleri*).
public sealed class BursServisi(IUygulamaVeritabani db, Baglam b)
{
    private static OgrenciBilgileriDto Bilgiler(Domain.Kisiler.Ogrenci o) => new(o.Profil ?? new OgrenciProfili(), o.Burslar);

    private async Task<Domain.Kisiler.Ogrenci> Ogrenci(string mesaj, CancellationToken ct)
    {
        if (b.Kullanici.Rol != Rol.Ogrenci) throw new YetkiHatasi(mesaj);
        await b.Hazirla(ct);
        return b.AktifOgrenci();
    }

    public async Task<OgrenciBilgileriDto> Bilgilerim(CancellationToken ct) =>
        Bilgiler(await Ogrenci("Bu bilgiler yalnızca öğrencinin kendisine açık.", ct));

    // Boş bırakılan alan "belirtilmedi" sayılır. Özel nitelikli alanlardan biri doluysa açık rıza şart.
    public async Task<OgrenciBilgileriDto> ProfilKaydet(ProfilGirdisi g, CancellationToken ct)
    {
        var o = await Ogrenci("Bilgileri yalnızca öğrencinin kendisi günceller.", ct);
        static string? Metin(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
        var p = new OgrenciProfili
        {
            DogumYeri = Metin(g.DogumYeri), AileIli = Metin(g.AileIli), KanGrubu = Metin(g.KanGrubu), SehitGaziYakini = g.SehitGaziYakini,
            Engel = g.Engel, HaneGeliri = g.HaneGeliri, HaneKisi = g.HaneKisi, OkuyanKardes = g.OkuyanKardes, Barinma = g.Barinma, AileDurumu = g.AileDurumu,
        };
        if (BursKurallari.ProfilHatasi(p, b.Katalog.Iller, g.Riza == true) is { } hata) throw new IsKuraliHatasi(hata);
        var simdi = b.Simdi;
        o.Profil = p with { Guncelleme = simdi, RizaZamani = p.OzelAlanDolu ? o.Profil?.RizaZamani ?? simdi : null };
        await db.SaveChangesAsync(ct);
        return Bilgiler(o);
    }

    // Liste bütünüyle değiştirilir. Standart bursun adı, kurumu ve türü katalogdan gelir.
    public async Task<OgrenciBilgileriDto> BurslarKaydet(IReadOnlyList<BursKurallari.BursGirdisi>? girdiler, CancellationToken ct)
    {
        var o = await Ogrenci("Bursları yalnızca öğrencinin kendisi günceller.", ct);
        var on = Guid.CreateVersion7().ToString("N")[..12];
        o.Burslar = BursKurallari.BurslariKur(girdiler ?? [], b.Katalog.StandartBurslar, i => $"BR-{on}-{i + 1}");
        await db.SaveChangesAsync(ct);
        return Bilgiler(o);
    }

    // Süper yönetici hiç değiştirmediyse katalogdaki başlangıç değerleri geçerlidir.
    public async Task<BursKriterleriDto> Kriterler(CancellationToken ct)
    {
        var set = await db.BursKriterSetleri.AsNoTracking().FirstOrDefaultAsync(x => x.Id == BursKriterSeti.GuncelId, ct);
        return set is null ? new BursKriterleriDto(b.Katalog.VarsayilanBursKriterleri, null, null) : new BursKriterleriDto(set.Kriterler, set.Guncelleme, set.Guncelleyen);
    }

    public async Task<BursKriterleriDto> KriterleriKaydet(IReadOnlyList<BursKriteri>? kriterler, CancellationToken ct)
    {
        b.YoneticiOlmali();
        await b.Hazirla(ct);
        if (BursKurallari.KriterHatasi(kriterler) is { } hata) throw new IsKuraliHatasi(hata);
        var set = await db.BursKriterSetleri.FirstOrDefaultAsync(x => x.Id == BursKriterSeti.GuncelId, ct);
        if (set is null) { set = new BursKriterSeti(); db.BursKriterSetleri.Add(set); }
        set.Kriterler = BursKurallari.Temizle(kriterler!);
        set.Guncelleme = b.Simdi;
        set.Guncelleyen = b.KullaniciAdi;
        await db.SaveChangesAsync(ct);
        return new BursKriterleriDto(set.Kriterler, set.Guncelleme, set.Guncelleyen);
    }
}
