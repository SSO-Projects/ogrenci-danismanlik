using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Servisler;

// Talep kullanım senaryoları + erişim kuralları:
//  - Öğrenci yalnızca KENDİ taleplerini görür ve yönetir.
//  - Danışman yalnızca KENDİ danışanlarının GİZLİ OLMAYAN taleplerini görür.
// Frontend'in gönderdiği "kapsam" parametresine güvenilmez; kapsam oturumdaki rolden çıkar.
public sealed class TalepServisi(IUygulamaVeritabani db, IAktifKullanici kullanici, Baglam baglam, TimeProvider saat, IOptions<KurumAyarlari> kurum)
{
    private DateTimeOffset Simdi => saat.GetUtcNow();

    // Danışman: asıl, ÇAP/yan dal ya da vekil olduğu (kaydı açık) öğrencilerin GİZLİ OLMAYAN talepleri.
    // Yönetici öğrenci taleplerini görmez: yönetim yetkisi kişisel veriye erişim yetkisi değildir.
    private async Task<IQueryable<Talep>> ErisilebilirTalepler(CancellationToken ct)
    {
        if (kullanici.Rol == Rol.Yonetici) throw new YetkiHatasi("Öğrenci taleplerini yalnızca öğrenci ve danışmanı görür.");
        if (kullanici.Rol == Rol.Ogrenci)
            return db.Talepler.Where(t => t.OgrenciNo == kullanici.OgrenciNo);

        await baglam.Hazirla(ct);
        var danisanlar = baglam.Danisanlarim().Select(o => o.No).ToList();
        return db.Talepler.Where(t => !t.Gizli && danisanlar.Contains(t.OgrenciNo));
    }

    private async Task<Talep> Bul(string id, CancellationToken ct) =>
        await (await ErisilebilirTalepler(ct)).FirstOrDefaultAsync(t => t.Id == id, ct)
        // Başkasının talebi için de 404: talebin var olduğunu bile sızdırmayız.
        ?? throw new BulunamadiHatasi("Talep bulunamadı.");

    public async Task<IReadOnlyList<TalepDto>> Listele(string? durum, string? kategoriId, string? arama, CancellationToken ct)
    {
        var sorgu = (await ErisilebilirTalepler(ct)).AsNoTracking();
        if (durum == "acik") sorgu = sorgu.Where(t => TalepKurallari.AcikDurumlar.Contains(t.Durum));
        else if (durum == "kapali") sorgu = sorgu.Where(t => !TalepKurallari.AcikDurumlar.Contains(t.Durum));
        else if (!string.IsNullOrEmpty(durum))
        {
            if (!EnumMetin.TryCoz<TalepDurumu>(durum, out var d)) throw new IsKuraliHatasi($"Geçersiz durum: {durum}");
            sorgu = sorgu.Where(t => t.Durum == d);
        }
        if (!string.IsNullOrEmpty(kategoriId)) sorgu = sorgu.Where(t => t.KategoriId == kategoriId);

        var liste = await sorgu.OrderByDescending(t => t.Guncelleme).ToListAsync(ct);

        // Türkçe karakterden bağımsız arama (İ/ı, ş/s…) bellekte yapılır: kapsam zaten
        // tek öğrenci ya da tek danışmanın danışanlarıyla sınırlı, liste küçüktür.
        if (!string.IsNullOrWhiteSpace(arama))
        {
            var q = TurkceMetin.Normallestir(arama);
            liste = liste.Where(t => TurkceMetin.Normallestir($"{t.Id} {t.Baslik} {t.OgrenciAd} {t.OgrenciNo}").Contains(q)).ToList();
        }
        return liste.Select(t => t.Dto()).ToList();
    }

    public async Task<TalepDto> Getir(string id, CancellationToken ct) => (await Bul(id, ct)).Dto();

    public async Task<TalepDto> Olustur(TalepOlusturGirdisi g, CancellationToken ct)
    {
        if (kullanici.Rol != Rol.Ogrenci) throw new YetkiHatasi("Talebi yalnızca öğrenci oluşturabilir.");
        var ogrenci = await db.Ogrenciler.FirstOrDefaultAsync(o => o.No == kullanici.OgrenciNo, ct) ?? throw new YetkiHatasi();
        if (ogrenci.KayitKapali) throw new YetkiHatasi("Kaydın kapalı olduğu için yeni talep açılamaz.");
        var kategori = await db.Kategoriler.FirstOrDefaultAsync(k => k.Id == g.KategoriId, ct) ?? throw new IsKuraliHatasi("Geçersiz kategori.");
        var dilim = kurum.Value.Dilim();
        var ekler = await EkleriOku(g.Ekler ?? [], ct);
        var birimAdresi = await db.BirimIletisimleri.AsNoTracking().AnyAsync(x => x.Birim == kategori.Birim, ct);
        await baglam.Hazirla(ct);

        // Talep numarası yıllık sayaçtan alınır. İki öğrenci aynı anda gönderirse biri
        // eşzamanlılık hatası alır ve yeni numarayla yeniden dener.
        for (var deneme = 1; ; deneme++)
        {
            var simdi = Simdi;
            var yil = TimeZoneInfo.ConvertTime(simdi, dilim).Year;
            var sayac = await db.TalepSayaclari.FirstOrDefaultAsync(s => s.Yil == yil, ct);
            if (sayac is null) { sayac = new TalepSayaci { Yil = yil }; db.TalepSayaclari.Add(sayac); }
            sayac.SonSira++;

            var talep = Talep.Olustur(TalepKurallari.TalepNo(yil, sayac.SonSira), ogrenci, kategori, g.Baslik, g.Aciklama,
                g.Oncelik, g.Iletisim, g.Gizli, ekler, simdi, dilim);
            db.Talepler.Add(talep);
            // Gizli talep danışmana değil, ilgili birimin e-posta adresine haber verilir (içeriği yazılmadan).
            if (!talep.Gizli) baglam.DanismanaBildir(ogrenci, "Yeni talep", $"{ogrenci.Ad} ({ogrenci.No}): {talep.Baslik}", "/");
            else if (birimAdresi) BirimeBildir(talep, ogrenci);
            try
            {
                await db.SaveChangesAsync(ct);
                return talep.Dto();
            }
            catch (DbUpdateException) when (deneme < 3)
            {
                db.IzlemeyiTemizle();
                ogrenci = await db.Ogrenciler.FirstAsync(o => o.No == kullanici.OgrenciNo, ct);
                kategori = await db.Kategoriler.FirstAsync(k => k.Id == g.KategoriId, ct);
            }
        }
    }

    // Ekler önce /dosyalar ucuna yüklenir; burada dosyanın bu öğrenciye ait olduğu doğrulanır ve
    // ad/boyut/tür istemciden değil dosya kaydından alınır.
    private async Task<List<Ek>> EkleriOku(IReadOnlyList<EkDto> girdiler, CancellationToken ct)
    {
        var idler = girdiler.Select(e => e.DosyaId ?? "").ToList();
        var dosyalar = await db.Dosyalar.AsNoTracking().Where(d => idler.Contains(d.Id) && d.Yukleyen == kullanici.OgrenciNo).ToDictionaryAsync(d => d.Id, ct);
        return idler.Select(id => dosyalar.TryGetValue(id, out var d) ? new Ek(d.Ad, d.Boyut, d.Tur, d.Id)
            : throw new IsKuraliHatasi("Eklenen dosya bulunamadı; yeniden yükle.")).ToList();
    }

    private void BirimeBildir(Talep t, Ogrenci o) =>
        baglam.Bildir($"birim:{t.AtananBirim}", t.Gizli ? $"Gizli talep: {t.Id}" : $"Yönlendirilen talep: {t.Id}",
            $"{t.Id} numaralı talep birimine iletildi. Öğrenci: {o.Ad} ({o.No}), {o.Eposta}. Talebin içeriği gizlilik nedeniyle e-postada yer almaz; öğrenciyle doğrudan iletişime geç.");

    // Öğrenciye haber: "yalnızca sistem bildirimi" seçtiyse e-posta gönderilmez. Gizli talebin başlığı yazılmaz.
    private void OgrenciyeBildir(Talep t, string baslik, string metin) =>
        baglam.Bildir($"ogrenci:{t.OgrenciNo}", baslik, $"{t.Id}{(t.Gizli ? "" : $" · {t.Baslik}")}: {metin}", $"/talepler/{t.Id}", t.Iletisim != IletisimTercihi.Sistem);

    public async Task<TalepDto> MesajEkle(string id, MesajGirdisi g, CancellationToken ct)
    {
        var t = await Bul(id, ct);
        var yazar = kullanici.Rol == Rol.Danisman ? MesajYazari.Danisman : MesajYazari.Ogrenci;
        t.MesajEkle(yazar, kullanici.Ad, g.Metin, Simdi);
        await baglam.Hazirla(ct);
        if (yazar == MesajYazari.Danisman) OgrenciyeBildir(t, "Danışmanın yanıt yazdı", "yanıtı görmek için aç.");
        else if (!t.Gizli && baglam.OgrenciBul(t.OgrenciNo) is { } o) baglam.DanismanaBildir(o, "Öğrenci yanıt yazdı", $"{o.Ad} ({o.No}) · {t.Baslik}", "/");
        await db.SaveChangesAsync(ct);
        return t.Dto();
    }

    public async Task<TalepDto> DurumGuncelle(string id, DurumGirdisi g, CancellationToken ct)
    {
        var t = await Bul(id, ct);
        var durum = g.Durum!.Value;
        // Öğrenci durumu yalnızca "Çözüldü" yapabilir (kendi sorununu kapatmak için).
        if (kullanici.Rol == Rol.Ogrenci && durum != TalepDurumu.Cozuldu)
            throw new YetkiHatasi("Öğrenci talebi yalnızca çözüldü olarak işaretleyebilir.");
        t.DurumGuncelle(durum, kullanici.Ad, g.Not, Simdi);
        if (kullanici.Rol == Rol.Danisman) OgrenciyeBildir(t, "Talebinin durumu değişti", $"yeni durum {Talep.DurumAdi(durum)}.");
        await db.SaveChangesAsync(ct);
        return t.Dto();
    }

    public async Task<TalepDto> Yonlendir(string id, YonlendirGirdisi g, CancellationToken ct)
    {
        if (kullanici.Rol != Rol.Danisman) throw new YetkiHatasi("Talebi yalnızca danışman yönlendirebilir.");
        var t = await Bul(id, ct);
        var birimVar = await db.Kategoriler.AnyAsync(k => k.Birim == g.Birim, ct);
        if (!birimVar) throw new IsKuraliHatasi("Tanımsız birim.");
        t.Yonlendir(g.Birim, kullanici.Ad, Simdi);
        OgrenciyeBildir(t, "Talebin yönlendirildi", $"{g.Birim} birimine iletildi.");
        if (baglam.OgrenciBul(t.OgrenciNo) is { } o && await db.BirimIletisimleri.AsNoTracking().AnyAsync(x => x.Birim == g.Birim, ct)) BirimeBildir(t, o);
        await db.SaveChangesAsync(ct);
        return t.Dto();
    }
}
