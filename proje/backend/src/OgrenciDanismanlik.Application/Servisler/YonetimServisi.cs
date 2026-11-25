using System.Globalization;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Servisler;

// Süper yönetici: öğretim elemanı kaydı, vekâlet, danışman ataması, öğrenci statüsü ve
// ÇAP/yan dal danışmanları. Yönetici öğrencilerin not, görüşme ve başvuru içeriğini görmez.
public sealed class YonetimServisi(IUygulamaVeritabani db, Baglam b)
{
    private static readonly StringComparer Tr = StringComparer.Create(CultureInfo.GetCultureInfo("tr-TR"), false);

    private async Task Hazirla(CancellationToken ct)
    {
        b.YoneticiOlmali();
        await b.Hazirla(ct);
    }

    private HocaDto Dto(Hoca h) => new(h.Id, h.Unvan, h.Ad, h.Soyad, h.Eposta, h.Telefon, h.BirimId, h.BolumId, h.Ofis, h.OfisSaatleri,
        h.Danismanlik, h.BolumBaskani, h.Aktif, h.Vekalet, h.Olusturma, b.DanisanSayisi(h.Id));

    private static HocaBilgisi Bilgi(HocaGirdisi g) => YonetimKurallari.Temizle(new HocaBilgisi(g.Unvan ?? "", g.Ad ?? "", g.Soyad ?? "", g.Eposta ?? "",
        g.Telefon, g.BirimId ?? "", g.BolumId ?? "", g.Ofis ?? "", g.OfisSaatleri ?? [], g.Danismanlik, g.BolumBaskani));

    private static void Uygula(Hoca h, HocaBilgisi g)
    {
        h.Unvan = g.Unvan; h.Ad = g.Ad; h.Soyad = g.Soyad; h.Eposta = g.Eposta; h.Telefon = g.Telefon; h.BirimId = g.BirimId; h.BolumId = g.BolumId;
        h.Ofis = g.Ofis; h.OfisSaatleri = g.OfisSaatleri.ToList(); h.Danismanlik = g.Danismanlik; h.BolumBaskani = g.BolumBaskani;
    }

    // Bölümde en fazla bir aktif bölüm başkanı.
    private string? BaskanCakismasi(HocaBilgisi g, string? kendisi) =>
        b.Hocalar.FirstOrDefault(h => h.Id != kendisi && h.Aktif && h.BolumBaskani && h.BirimId == g.BirimId && h.BolumId == g.BolumId) is { } diger
            ? $"Bu bölümün başkanı zaten {diger.TamAd}. Önce onun başkanlığını kaldır." : null;

    // Birim kataloğu herkese açık (kişisel veri yok).
    public IReadOnlyList<AkademikBirim> Birimler() => b.Katalog.Birimler;

    public async Task<IReadOnlyList<HocaDto>> Hocalar(CancellationToken ct)
    {
        await Hazirla(ct);
        return b.Hocalar.OrderBy(h => h.BolumId, StringComparer.Ordinal).ThenBy(h => h.Soyad, Tr).Select(Dto).ToList();
    }

    public async Task<HocaDto> HocaEkle(HocaGirdisi girdi, CancellationToken ct)
    {
        await Hazirla(ct);
        var g = Bilgi(girdi);
        if (YonetimKurallari.HocaHatasi(g, b.Katalog.Birimler, b.Hocalar.Select(h => h.Eposta)) is { } hata) throw new IsKuraliHatasi(hata);
        if (g.BolumBaskani && BaskanCakismasi(g, null) is { } baskan) throw new IsKuraliHatasi(baskan);
        var h = new Hoca { Id = $"h{Guid.CreateVersion7():N}"[..20], Aktif = true, Olusturma = b.Simdi };
        Uygula(h, g);
        b.HocaEkle(h);
        await db.SaveChangesAsync(ct);
        return Dto(h);
    }

    public async Task<HocaDto> HocaGuncelle(string id, HocaGuncelleGirdisi girdi, CancellationToken ct)
    {
        await Hazirla(ct);
        var h = b.HocaBul(id) ?? throw new BulunamadiHatasi("Öğretim elemanı bulunamadı.");
        var g = Bilgi(girdi);
        if (YonetimKurallari.HocaHatasi(g, b.Katalog.Birimler, b.Hocalar.Where(x => x.Id != id).Select(x => x.Eposta)) is { } hata) throw new IsKuraliHatasi(hata);
        // Danışanı olan hoca pasife alınamaz ya da danışmanlıktan çıkarılamaz: öğrenciler danışmansız kalmasın.
        var n = b.DanisanSayisi(id);
        if (n > 0 && (!girdi.Aktif || !g.Danismanlik)) throw new IsKuraliHatasi($"Önce {n} danışan öğrencisini başka bir danışmana ata.");
        if (g.BolumBaskani && girdi.Aktif && BaskanCakismasi(g, id) is { } baskan) throw new IsKuraliHatasi(baskan);

        // Vekâlet: alan yoksa değişmez, null ise kaldırılır.
        var kaldir = girdi.Vekalet.ValueKind == JsonValueKind.Null;
        Vekalet? vekalet = null;
        if (girdi.Vekalet.ValueKind == JsonValueKind.Object)
        {
            try { vekalet = girdi.Vekalet.Deserialize<Vekalet>(JsonAyarlari.Secenekler); }
            catch (JsonException) { throw new IsKuraliHatasi("Vekâletin başlangıç ve bitiş tarihlerini seç."); }
            if (vekalet is null) throw new IsKuraliHatasi("Vekil danışmanı seç.");
            var adaylar = b.Hocalar.Where(x => x.Aktif && x.Danismanlik && x.Id != id).Select(x => x.Id);
            if (YonetimKurallari.VekaletHatasi(vekalet, id, adaylar) is { } vh) throw new IsKuraliHatasi(vh);
            if (b.HocaBul(vekalet.VekilId)?.Vekalet is { } vv && vv.AktifMi(b.Bugun)) throw new IsKuraliHatasi("Seçilen vekil şu an kendisi izinde.");
            vekalet = vekalet with { Neden = vekalet.Neden.Trim() };
        }

        var onceki = h.Vekalet;
        Uygula(h, g);
        h.Aktif = girdi.Aktif;
        if (kaldir) h.Vekalet = null;
        else if (vekalet is not null) h.Vekalet = vekalet;

        // Yeni ya da değişen vekâlette vekil, asıl danışman ve danışanlar bilgilendirilir (A3.1).
        if (vekalet is not null && (onceki?.VekilId != vekalet.VekilId || onceki.Bas != vekalet.Bas || onceki.Bit != vekalet.Bit))
        {
            var vekil = b.HocaBul(vekalet.VekilId)!;
            string T(DateOnly d) => d.ToString("dd.MM.yyyy", CultureInfo.InvariantCulture);
            var aralik = $"{T(vekalet.Bas)}–{T(vekalet.Bit)}";
            b.Bildir($"danisman:{vekil.Id}", "Danışmanlık vekâleti", $"{aralik} arasında {h.TamAd} yerine danışmanlık vekâleti sana verildi. Onayları sen verirsin; asıl danışmanın notlarını göremezsin.", "/ogrencilerim");
            b.Bildir($"danisman:{id}", "Vekilin atandı", $"{aralik} arasında vekilin {vekil.TamAd}.");
            foreach (var o in b.Ogrenciler.Where(x => x.DanismanId == id && !x.KayitKapali))
                b.Bildir($"ogrenci:{o.No}", "Danışmanın izinde", $"{aralik} arasında onay ve randevular için muhatabın {vekil.TamAd}.", "/randevu");
        }
        await db.SaveChangesAsync(ct);
        return Dto(h);
    }

    public async Task<IReadOnlyList<OgrenciDto>> Ogrenciler(CancellationToken ct)
    {
        await Hazirla(ct);
        return b.Ogrenciler.OrderBy(o => o.Bolum, Tr).ThenBy(o => o.Ad, Tr).Select(o => o.Dto()).ToList();
    }

    public async Task<AtamaSonucuDto> DanismanAta(DanismanAtamaGirdisi g, CancellationToken ct)
    {
        await Hazirla(ct);
        var h = b.HocaBul(g.HocaId);
        if (h is null || !h.Aktif || !h.Danismanlik) throw new IsKuraliHatasi("Seçilen öğretim elemanı danışmanlık yapmıyor ya da pasif.");
        var nolar = g.OgrenciNolar ?? [];
        if (nolar.Count == 0) throw new IsKuraliHatasi("En az bir öğrenci seç.");
        var aciklama = g.Aciklama?.Trim() ?? "";
        if (aciklama.Length < 5) throw new IsKuraliHatasi("Atamanın gerekçesini yaz (denetim kaydına girer).");
        if (nolar.FirstOrDefault(no => b.OgrenciBul(no) is null) is { } bilinmeyen) throw new BulunamadiHatasi($"{bilinmeyen} numaralı öğrenci bulunamadı.");
        var ogrenciler = b.Ogrenciler.Where(o => nolar.Contains(o.No)).ToList();
        var guncellenen = await b.AtamaYap(ogrenciler, h, AtamaNedeni.Yonetici, aciklama, b.KullaniciAdi, null, ct);
        await db.SaveChangesAsync(ct);
        return new AtamaSonucuDto(guncellenen);
    }

    public async Task<IReadOnlyList<AtamaKaydiDto>> AtamaGecmisi(string? ogrenciNo, CancellationToken ct)
    {
        await Hazirla(ct);
        var q = db.AtamaKayitlari.AsNoTracking();
        if (!string.IsNullOrEmpty(ogrenciNo)) q = q.Where(a => a.OgrenciNo == ogrenciNo);
        return (await q.ToListAsync(ct)).OrderByDescending(a => a.Zaman).ThenByDescending(a => a.Id, StringComparer.Ordinal).Select(a => a.Dto()).ToList();
    }

    // Statü OBİS'ten gelir; pilotta yönetici işler. Kaydı kapanan öğrencinin açık işleri kapanır.
    public async Task<OgrenciDto> StatuGuncelle(string no, StatuGirdisi g, CancellationToken ct)
    {
        await Hazirla(ct);
        var o = b.OgrenciBul(no) ?? throw new BulunamadiHatasi("Öğrenci bulunamadı.");
        var statu = g.Statu!.Value;
        if (!Enum.IsDefined(statu)) throw new IsKuraliHatasi("Geçersiz statü.");
        if ((g.Aciklama?.Trim().Length ?? 0) < 3) throw new IsKuraliHatasi("Statü değişikliğinin gerekçesini ya da karar bilgisini yaz.");
        var eski = o.Statu;
        if (eski == statu) return o.Dto();
        o.Statu = statu;
        var simdi = b.Simdi;
        if (YonetimKurallari.StatuKapaliMi(statu))
        {
            var metin = $"Öğrencinin kaydı kapandı ({YonetimKurallari.StatuAdi(statu)}); açık işlem sistem tarafından kapatıldı.";
            foreach (var x in await db.Basvurular.Where(x => x.OgrenciNo == no && (x.Durum == BasvuruDurumu.Onayda || x.Durum == BasvuruDurumu.Duzeltme)).ToListAsync(ct))
                x.SistemceKapat(simdi, metin);
            foreach (var t in (await db.Talepler.Where(t => t.OgrenciNo == no).ToListAsync(ct)).Where(t => t.AcikMi))
                t.DurumGuncelle(TalepDurumu.Kapandi, "Sistem", metin, simdi);
            foreach (var r in await db.Randevular.Where(r => r.OgrenciNo == no && r.Durum == RandevuDurumu.Onaylandi && r.Bas > simdi).ToListAsync(ct))
                r.Iptal();
        }
        foreach (var id in o.EkDanismanlar.Select(e => e.DanismanId).Prepend(o.DanismanId))
            b.Bildir($"danisman:{id}", "Öğrenci statüsü değişti", $"{o.Ad} ({o.No}): {YonetimKurallari.StatuAdi(eski)} → {YonetimKurallari.StatuAdi(statu)}.");
        await db.SaveChangesAsync(ct);
        return o.Dto();
    }

    // ÇAP / yan dal danışmanları (program başına bir danışman). Değişen her satır geçmişe yazılır.
    public async Task<OgrenciDto> EkDanismanlarGuncelle(string no, IReadOnlyList<EkDanisman> ekler, CancellationToken ct)
    {
        await Hazirla(ct);
        var o = b.OgrenciBul(no) ?? throw new BulunamadiHatasi("Öğrenci bulunamadı.");
        var programlar = new HashSet<string>();
        foreach (var e in ekler)
        {
            var program = e.Program?.Trim() ?? "";
            if (program.Length == 0) throw new IsKuraliHatasi("Program adını yaz.");
            if (!programlar.Add(program)) throw new IsKuraliHatasi($"{e.Program} iki kez yazılmış.");
            if (!Enum.IsDefined(e.Tur)) throw new IsKuraliHatasi("Tür çift ana dal ya da yan dal olmalı.");
            var h = b.HocaBul(e.DanismanId);
            if (h is null || !h.Aktif || !h.Danismanlik) throw new IsKuraliHatasi($"{e.Program}: seçilen öğretim elemanı danışmanlık yapmıyor ya da pasif.");
            if (e.DanismanId == o.DanismanId) throw new IsKuraliHatasi($"{e.Program}: ana program danışmanı ayrıca program danışmanı olamaz.");
        }
        var onceki = o.EkDanismanlar;
        var yeni = ekler.Select(e => e with { Program = e.Program.Trim() }).ToList();
        o.EkDanismanlar = yeni;
        var yapan = b.KullaniciAdi;
        foreach (var e in yeni)
        {
            var eskisi = onceki.FirstOrDefault(x => x.Program == e.Program);
            if (eskisi?.DanismanId == e.DanismanId) continue;
            var h = b.HocaBul(e.DanismanId)!;
            var eh = b.HocaBul(eskisi?.DanismanId);
            var tur = e.Tur == EkProgramTuru.Cap ? "çift ana dal" : "yan dal";
            db.AtamaKayitlari.Add(new Domain.Danismanlik.AtamaKaydi
            {
                Id = $"A{Guid.CreateVersion7():N}", Zaman = b.Simdi, OgrenciNo = o.No, OgrenciAd = o.Ad,
                EskiDanismanId = eh?.Id, EskiDanismanAd = eh?.TamAd, YeniDanismanId = h.Id, YeniDanismanAd = h.TamAd,
                Neden = AtamaNedeni.Yonetici, Yapan = yapan, Aciklama = $"{(e.Tur == EkProgramTuru.Cap ? "Çift ana dal" : "Yan dal")} danışmanı: {e.Program}",
            });
            b.Bildir($"danisman:{h.Id}", "Yeni program danışanı", $"{o.Ad} ({o.No}) için {e.Program} {tur} danışmanı oldun.", $"/ogrenci/{o.No}");
            b.Bildir($"ogrenci:{o.No}", "Program danışmanın atandı", $"{e.Program} programı için danışmanın {h.TamAd}.");
        }
        await db.SaveChangesAsync(ct);
        return o.Dto();
    }
}

// Uygulama içi bildirimler: her rol yalnızca kendi adresine gelenleri görür.
public sealed class BildirimServisi(IUygulamaVeritabani db, Baglam b)
{
    private IQueryable<Domain.Danismanlik.Bildirim> Benimkiler()
    {
        if (!b.Kullanici.GirisYapti) throw new KimlikHatasi("Giriş yapılmadı.");
        var anahtar = b.AliciAnahtari;
        var yonetici = b.Kullanici.Rol == Rol.Yonetici;
        return db.Bildirimler.Where(x => x.Alici == anahtar || (yonetici && x.Alici == "yonetici:*"));
    }

    public async Task<IReadOnlyList<BildirimDto>> Listele(CancellationToken ct) =>
        (await Benimkiler().AsNoTracking().ToListAsync(ct)).OrderByDescending(x => x.Zaman).ThenByDescending(x => x.Id, StringComparer.Ordinal).Take(200).Select(x => x.Dto()).ToList();

    public async Task Oku(IReadOnlyList<string>? idler, CancellationToken ct)
    {
        var q = Benimkiler().Where(x => !x.Okundu);
        if (idler is not null) q = q.Where(x => idler.Contains(x.Id));
        foreach (var x in await q.ToListAsync(ct)) x.Okundu = true;
        await db.SaveChangesAsync(ct);
    }
}
