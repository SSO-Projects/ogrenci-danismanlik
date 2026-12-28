using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Servisler;

public sealed record GirisBilgisi(Rol Rol, string Ad, string? OgrenciNo, string? DanismanId, string? YoneticiId);

public sealed class OturumServisi(IUygulamaVeritabani db, Baglam b)
{
    public async Task<OturumDto> Getir(CancellationToken ct)
    {
        await b.Hazirla(ct);
        switch (b.Kullanici.Rol)
        {
            case Rol.Yonetici:
                var y = (b.Yonetici is { Aktif: true } ? b.Yonetici : null) ?? throw new KimlikHatasi("Yönetici hesabı bulunamadı.");
                return new OturumDto(Rol.Yonetici, null, null, y.Dto());
            case Rol.Danisman:
                var ben = b.Ben;
                if (ben is null || !ben.GirisYapabilir) throw new KimlikHatasi("Hesabın pasif ya da bulunamadı.");
                var vekaletler = b.Hocalar.Where(h => h.Vekalet is { } v && v.AktifMi(b.Bugun) && v.VekilId == ben.Id)
                    .Select(h => new VekaletOzetiDto(h.Id, h.TamAd, h.Vekalet!.Bit)).ToList();
                return new OturumDto(Rol.Danisman, null, b.DanismanGorunumu(ben), null, new DanismanGorevleriDto(ben.BolumBaskani, vekaletler));
            default:
                var o = b.BenOgrenci ?? throw new KimlikHatasi("Öğrenci bulunamadı.");
                var vekil = b.AktifVekil(o.DanismanId);
                var asil = b.HocaBul(o.DanismanId);
                VekilDanismanDto? vd = null;
                if (vekil is not null && asil?.Vekalet is { } vk)
                {
                    var g = b.DanismanGorunumu(vekil);
                    vd = new VekilDanismanDto { Id = g.Id, Ad = g.Ad, Bolum = g.Bolum, Ofis = g.Ofis, Eposta = g.Eposta, OfisSaatleri = g.OfisSaatleri, Bit = vk.Bit };
                }
                return new OturumDto(Rol.Ogrenci, o.Dto(), b.OgrenciDanismani(o), null, null, vd);
        }
    }

    // Giriş ekranındaki demo hesaplar. Aktif ve danışmanlık yapan ya da bölüm başkanı olan öğretim elemanları giriş yapar.
    public async Task<GirisSecenekleriDto> Secenekler(string varsayilanOgrenciNo, CancellationToken ct)
    {
        await b.Hazirla(ct);
        var ogrenciler = b.Ogrenciler.OrderBy(o => o.No == varsayilanOgrenciNo ? 0 : 1).ThenBy(o => o.Ad, StringComparer.Create(System.Globalization.CultureInfo.GetCultureInfo("tr-TR"), false))
            .Select(o => new GirisOgrencisiDto(o.No, o.Ad, o.Bolum, o.Sinif)).ToList();
        var danismanlar = b.Hocalar.Where(h => h.GirisYapabilir).OrderBy(h => h.Olusturma).ThenBy(h => h.Id, StringComparer.Ordinal)
            .Select(h => new GirisDanismaniDto(h.Id, h.TamAd, b.HocaBolumu(h), b.DanisanSayisi(h.Id), h.BolumBaskani)).ToList();
        var yoneticiler = await db.Yoneticiler.AsNoTracking().Where(y => y.Aktif).OrderBy(y => y.Id).Select(y => new YoneticiDto(y.Id, y.Ad, y.Gorev)).ToListAsync(ct);
        return new GirisSecenekleriDto(ogrenciler, danismanlar, yoneticiler);
    }

    public async Task<GirisBilgisi> GirisDogrula(Rol rol, string? kimlik, CancellationToken ct)
    {
        kimlik = kimlik?.Trim() ?? "";
        switch (rol)
        {
            case Rol.Ogrenci:
                var o = await db.Ogrenciler.AsNoTracking().FirstOrDefaultAsync(x => x.No == kimlik, ct) ?? throw new KimlikHatasi("Öğrenci bulunamadı.");
                return new GirisBilgisi(rol, o.Ad, o.No, null, null);
            case Rol.Danisman:
                var h = await db.Hocalar.AsNoTracking().FirstOrDefaultAsync(x => x.Id == kimlik, ct);
                if (h is null || !h.GirisYapabilir) throw new KimlikHatasi("Danışman bulunamadı ya da hesabı pasif.");
                return new GirisBilgisi(rol, h.TamAd, null, h.Id, null);
            default:
                var y = await db.Yoneticiler.AsNoTracking().FirstOrDefaultAsync(x => x.Id == kimlik && x.Aktif, ct) ?? throw new KimlikHatasi("Yönetici bulunamadı.");
                return new GirisBilgisi(rol, y.Ad, null, null, y.Id);
        }
    }
}

// Danışmanın öğrencileri, öğrenci hakkındaki kalıcı notu ve görüşme kayıtları.
public sealed class DanismanServisi(IUygulamaVeritabani db, Baglam b, BursServisi burs)
{
    private async Task DanismanOlmali(CancellationToken ct, string mesaj = "Bu işlem danışmana özeldir.")
    {
        if (b.Kullanici.Rol != Rol.Danisman) throw new YetkiHatasi(mesaj);
        await b.Hazirla(ct);
    }

    // Bölüm başkanı bölümündeki bütün öğrencileri ve her birinin danışmanını görür. Yalnız kimlik,
    // sınıf, statü ve danışman döner; kaydı kapananlar listede yoktur. Başkan olmayan danışmana 403.
    public async Task<IReadOnlyList<BolumOgrencisiDto>> BolumOgrencileri(CancellationToken ct)
    {
        await DanismanOlmali(ct);
        if (b.Ben is not { Aktif: true, BolumBaskani: true } ben) throw new YetkiHatasi("Bu liste yalnızca bölüm başkanına açık.");
        var bolum = b.HocaBolumu(ben);
        return b.Ogrenciler.Where(o => !o.KayitKapali && o.Bolum == bolum).OrderBy(o => o.Ad, StringComparer.Ordinal)
            .Select(o =>
            {
                var h = b.HocaBul(o.DanismanId);
                return new BolumOgrencisiDto(o.No, o.Ad, o.Bolum, o.Sinif, o.Statu, h?.Id, h?.TamAd, b.AktifVekil(o.DanismanId)?.TamAd);
            }).ToList();
    }

    // Ders kaydı durumu ve kayıtlı AKTS OBİS'ten okunur; son görüşme, kaydedilen görüşme
    // notlarıyla güncellenir (yeni not girilince "kaç gündür görüşülmedi" sıfırlanır).
    public async Task<IReadOnlyList<DanisanOgrenciDto>> Ogrenciler(CancellationToken ct)
    {
        await DanismanOlmali(ct);
        var danisanlar = b.Danisanlarim().OrderBy(o => o.Ad, StringComparer.Ordinal).ToList();
        var nolar = danisanlar.Select(o => o.No).ToList();
        var gorusmeler = await db.Gorusmeler.AsNoTracking().Where(g => nolar.Contains(g.OgrenciNo)).ToListAsync(ct);
        var notlar = await db.DanismanNotlari.AsNoTracking().Where(n => nolar.Contains(n.OgrenciNo)).ToDictionaryAsync(n => n.OgrenciNo, ct);
        // Gizli talepler sayılmaz: danışman sayıdan bile gizli bir başvuru olduğunu çıkaramasın.
        var acik = (await db.Talepler.AsNoTracking()
                .Where(t => nolar.Contains(t.OgrenciNo) && !t.Gizli && TalepKurallari.AcikDurumlar.Contains(t.Durum))
                .Select(t => t.OgrenciNo).ToListAsync(ct))
            .GroupBy(x => x).ToDictionary(g => g.Key, g => g.Count());
        var simdi = b.Simdi;
        var kriterler = (await burs.Kriterler(ct)).Kriterler;

        return danisanlar.Select(o =>
        {
            var iliski = b.Iliski(o)!.Value;
            var notGorur = iliski != DanismanlikIliskisi.Vekil;
            var benim = notGorur ? gorusmeler.Where(g => g.OgrenciNo == o.No).ToList() : [];
            var sonGun = benim.Count > 0 ? Math.Max(0, (int)Math.Floor((simdi - benim.Max(g => g.Tarih)).TotalDays)) : (int?)null;
            var asil = b.HocaBul(o.DanismanId);
            var temel = o.Dto();
            return new DanisanOgrenciDto
            {
                No = temel.No, Ad = temel.Ad, Bolum = temel.Bolum, Sinif = temel.Sinif, Gano = temel.Gano, Akts = temel.Akts,
                BasarisizDers = temel.BasarisizDers, DevamsizlikUyari = temel.DevamsizlikUyari, DanismanId = temel.DanismanId,
                Eposta = temel.Eposta, Statu = temel.Statu, EkDanismanlar = temel.EkDanismanlar,
                SonGorusmeGun = sonGun is { } a && o.SonGorusmeGun is { } c ? Math.Min(a, c) : sonGun ?? o.SonGorusmeGun,
                ObisDurumu = temel.ObisDurumu,
                Iliski = iliski,
                VekaletBit = iliski == DanismanlikIliskisi.Vekil ? asil?.Vekalet?.Bit : null,
                AsilDanismanAd = iliski != DanismanlikIliskisi.Asil ? asil?.TamAd : null,
                AcikTalep = acik.GetValueOrDefault(o.No),
                DersKaydi = o.DersKaydi,
                KayitliAkts = o.KayitliAkts,
                TakipBekleyen = benim.Sum(g => g.AcikTakipSayisi),
                // Vekil, asıl danışmanın kişisel notlarını görmez.
                DanismanNotu = notGorur && notlar.TryGetValue(o.No, out var n) ? n.Dto() : null,
                // Beyan bilgileri, burslar ve burs puanı da vekile açılmaz (özel nitelikli veri içerir).
                Profil = notGorur ? o.Profil ?? new OgrenciProfili() : null,
                Burslar = notGorur ? o.Burslar : null,
                BursPuani = notGorur ? BursKurallari.Hesapla(kriterler, o.Profil, o.Burslar, o.Gano) : null,
            };
        }).ToList();
    }

    // Seçilen danışanları görüşmeye çağırır: öğrenci bildirim ve e-posta alır, randevuyu kendisi seçer.
    public async Task<DavetSonucuDto> DavetEt(DavetGirdisi g, CancellationToken ct)
    {
        await DanismanOlmali(ct);
        var nolar = (g.OgrenciNolar ?? []).Distinct().ToList();
        if (nolar.Count == 0) throw new IsKuraliHatasi("En az bir öğrenci seç.");
        if (nolar.Any(no => !b.DanisanimMi(no))) throw new BulunamadiHatasi("Seçilenler arasında danışanın olmayan bir öğrenci var.");
        var mesaj = g.Mesaj?.Trim() ?? "";
        foreach (var no in nolar)
            b.Bildir($"ogrenci:{no}", "Danışmanın seni görüşmeye çağırıyor", $"{b.KullaniciAdi} seninle görüşmek istiyor.{(mesaj.Length > 0 ? $" Mesajı: {mesaj}" : "")} Ofis saatlerinden sana uyanı seç.", "/randevu");
        await db.SaveChangesAsync(ct);
        return new DavetSonucuDto(nolar.Count);
    }

    // Danışman kendi ofisini ve ofis saatlerini günceller (kaynak API bu bilgiyi vermez).
    public async Task<DanismanDto> OfisGuncelle(OfisGirdisi g, CancellationToken ct)
    {
        await DanismanOlmali(ct);
        var ben = b.Ben ?? throw new YetkiHatasi();
        var ofis = g.Ofis?.Trim() ?? "";
        if (ofis.Length < 2) throw new IsKuraliHatasi("Ofis bilgisini yaz (blok, oda).");
        var saatler = (g.OfisSaatleri ?? []).OrderBy(s => s.Gun).ThenBy(s => s.Bas, StringComparer.Ordinal).ToList();
        if (YonetimKurallari.OfisSaatleriHatasi(saatler, ben.Danismanlik) is { } hata) throw new IsKuraliHatasi(hata);
        ben.Ofis = ofis;
        ben.OfisSaatleri = saatler;
        await db.SaveChangesAsync(ct);
        return b.DanismanGorunumu(ben);
    }

    // Danışmanın öğrenci hakkındaki kalıcı notu; öğrenciye hiçbir uçta dönmez. Boş metin notu siler.
    public async Task<DanismanNotuDto?> NotKaydet(string ogrenciNo, string? metin, CancellationToken ct)
    {
        await DanismanOlmali(ct, "Notu yalnızca danışman tutar.");
        if (!b.DanisanimMi(ogrenciNo)) throw new BulunamadiHatasi("Öğrenci bulunamadı.");
        if (!b.NotErisimi(ogrenciNo)) throw new YetkiHatasi("Vekil danışman, asıl danışmanın notunu düzenleyemez.");
        metin ??= "";
        if (metin.Length > 4000) throw new IsKuraliHatasi("Not en fazla 4000 karakter olabilir.");
        var mevcut = await db.DanismanNotlari.FirstOrDefaultAsync(n => n.OgrenciNo == ogrenciNo, ct);
        // Notu başka bir danışman yazdıysa (danışman değişti) eski metin yazarının adıyla saklanır;
        // yeni danışman üzerine yazsa da silse de kaybolmaz.
        var yazan = b.KullaniciAdi;
        var oncekiler = mevcut?.Oncekiler.ToList() ?? [];
        if (mevcut is { Yazan: { Length: > 0 } eskiYazan } && eskiYazan != yazan && mevcut.Metin.Length > 0)
            oncekiler.Insert(0, new EskiNot(mevcut.Metin, mevcut.Guncelleme, eskiYazan));
        if (string.IsNullOrWhiteSpace(metin) && oncekiler.Count == 0)
        {
            if (mevcut is not null) db.DanismanNotlari.Remove(mevcut);
            await db.SaveChangesAsync(ct);
            return null;
        }
        if (mevcut is null) { mevcut = new DanismanNotu { OgrenciNo = ogrenciNo }; db.DanismanNotlari.Add(mevcut); }
        mevcut.Metin = metin.Trim();
        mevcut.Guncelleme = b.Simdi;
        mevcut.Yazan = yazan;
        mevcut.Oncekiler = oncekiler;
        await db.SaveChangesAsync(ct);
        return mevcut.Dto();
    }

    // Görüşme kayıtları yalnızca danışmana açıktır (öğrenciye 403); vekil görmez.
    public async Task<IReadOnlyList<GorusmeDto>> Gorusmeler(string? ogrenciNo, CancellationToken ct)
    {
        await DanismanOlmali(ct, "Görüşme kayıtlarını yalnızca danışman görür.");
        var q = db.Gorusmeler.AsNoTracking();
        if (!string.IsNullOrEmpty(ogrenciNo)) q = q.Where(g => g.OgrenciNo == ogrenciNo);
        var liste = await q.ToListAsync(ct);
        return liste.Where(g => b.NotErisimi(g.OgrenciNo)).OrderByDescending(g => g.Tarih).Select(g => g.Dto()).ToList();
    }

    public async Task<GorusmeDto> GorusmeEkle(GorusmeGirdisi g, CancellationToken ct)
    {
        await DanismanOlmali(ct, "Görüşme kaydını yalnızca danışman girer.");
        var o = b.Danisanlarim().FirstOrDefault(x => x.No == g.OgrenciNo) ?? throw new BulunamadiHatasi("Öğrenci bulunamadı.");
        if (!b.NotErisimi(o.No)) throw new YetkiHatasi("Vekil danışman görüşme kaydı girmez; görüşmeyi talep yazışmasına ekleyebilirsin.");
        var not = g.Not?.Trim() ?? "";
        if (not.Length < 5) throw new IsKuraliHatasi("Görüşme notu en az 5 karakter olmalı.");
        if (string.IsNullOrWhiteSpace(g.KategoriId)) throw new IsKuraliHatasi("Görüşme konusunu seç.");
        var kayit = new Gorusme
        {
            Id = $"G-{Guid.CreateVersion7():N}"[..18], OgrenciNo = o.No, OgrenciAd = o.Ad, Tarih = g.Tarih ?? b.Simdi,
            Kanal = g.Kanal ?? GorusmeKanali.YuzYuze, KategoriId = g.KategoriId, Not = not, Kararlar = g.Kararlar?.Trim() ?? "",
            TakipTarihi = string.IsNullOrWhiteSpace(g.TakipTarihi) ? null : g.TakipTarihi, RandevuId = g.RandevuId,
            Yonlendirme = string.IsNullOrWhiteSpace(g.YonlendirmeBirim) ? null : new Yonlendirme(g.YonlendirmeBirim.Trim(), YonlendirmeDurumu.Bekliyor),
            Yazan = b.KullaniciAdi,
        };
        db.Gorusmeler.Add(kayit);
        await db.SaveChangesAsync(ct);
        return kayit.Dto();
    }

    public async Task<GorusmeDto> GorusmeGuncelle(string id, GorusmeGuncelleGirdisi g, CancellationToken ct)
    {
        await DanismanOlmali(ct, "Görüşme kaydını yalnızca danışman günceller.");
        var kayit = await db.Gorusmeler.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (kayit is null || !b.NotErisimi(kayit.OgrenciNo)) throw new BulunamadiHatasi("Görüşme kaydı bulunamadı.");
        if (g.TakipTamam is { } tamam) kayit.TakipTamam = tamam;
        if (g.YonlendirmeSonuc is not null && kayit.Yonlendirme is { } y)
            kayit.Yonlendirme = y with { Durum = YonlendirmeDurumu.Sonuclandi, Sonuc = g.YonlendirmeSonuc.Trim() };
        await db.SaveChangesAsync(ct);
        return kayit.Dto();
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
