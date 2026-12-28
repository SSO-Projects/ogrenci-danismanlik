using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Servisler;

// İstek başına erişim bağlamı: oturumdaki kişi, hocalar ve öğrenciler, danışmanlık ilişkisi,
// vekâlet, bölüm başkanlığı ve karar yetkisi. Kurallar frontend'deki mock adaptörün
// (src/services/adapters/mock.ts) yardımcılarıyla birebir aynıdır; o dosya davranış şartnamesidir.
//
// Pilot ölçeğinde (tek fakülte, birkaç yüz öğrenci) hocalar ve öğrenciler istek başına bir kez
// belleğe alınır ve izlenir; ilişki hesapları bellekte yapılır, değişiklikler SaveChanges ile yazılır.
// Ölçek büyüyünce bu sınıfın sorguları daraltılır, kurallar değişmez.
public sealed class Baglam(IUygulamaVeritabani db, IAktifKullanici kullanici, TimeProvider saat, IOptions<KurumAyarlari> kurum, IOptions<EpostaAyarlari> eposta, ISabitKatalog katalog)
{
    private List<Hoca>? _hocalar;
    private List<Ogrenci>? _ogrenciler;
    private Yonetici? _yonetici;

    public IAktifKullanici Kullanici => kullanici;
    public ISabitKatalog Katalog => katalog;
    public TimeZoneInfo Dilim { get; } = kurum.Value.Dilim();
    public DateTimeOffset Simdi => saat.GetUtcNow();
    public DateOnly Bugun => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(Simdi, Dilim).DateTime);
    public int Yil => TimeZoneInfo.ConvertTime(Simdi, Dilim).Year;

    public IReadOnlyList<Hoca> Hocalar => _hocalar ?? throw new InvalidOperationException("Baglam.Hazirla çağrılmadı.");
    public IReadOnlyList<Ogrenci> Ogrenciler => _ogrenciler ?? throw new InvalidOperationException("Baglam.Hazirla çağrılmadı.");

    public async Task Hazirla(CancellationToken ct)
    {
        _hocalar ??= await db.Hocalar.ToListAsync(ct);
        _ogrenciler ??= await db.Ogrenciler.ToListAsync(ct);
        if (kullanici.Rol == Rol.Yonetici) _yonetici ??= await db.Yoneticiler.FirstOrDefaultAsync(y => y.Id == kullanici.YoneticiId, ct);
    }

    public void HocaEkle(Hoca h)
    {
        db.Hocalar.Add(h);
        _hocalar?.Add(h);
    }

    // Bildirim metinlerindeki tarih: "28 Aralık Pazartesi 10:20" (kurum saatiyle)
    public string TarihSaat(DateTimeOffset z) =>
        TimeZoneInfo.ConvertTime(z, Dilim).ToString("d MMMM dddd HH:mm", System.Globalization.CultureInfo.GetCultureInfo("tr-TR"));

    public void OgrenciEkle(Ogrenci o)
    {
        db.Ogrenciler.Add(o);
        _ogrenciler?.Add(o);
    }

    // ---------- Kişiler ----------
    public Hoca? HocaBul(string? id) => id is null ? null : Hocalar.FirstOrDefault(h => h.Id == id);
    public Ogrenci? OgrenciBul(string? no) => no is null ? null : Ogrenciler.FirstOrDefault(o => o.No == no);
    public string HocaBolumu(Hoca h) => YonetimKurallari.BolumAdi(katalog.Birimler, h.BirimId, h.BolumId);

    public DanismanDto DanismanGorunumu(Hoca h) => new()
    {
        Id = h.Id, Ad = h.TamAd, Bolum = HocaBolumu(h), Ofis = h.Ofis, Eposta = h.Eposta, OfisSaatleri = h.OfisSaatleri,
    };

    // Öğrencinin danışmanı silinmiş/eksikse arayüz yine çalışsın.
    public DanismanDto OgrenciDanismani(Ogrenci o) => HocaBul(o.DanismanId) is { } h ? DanismanGorunumu(h)
        : new DanismanDto { Id = o.DanismanId, Ad = "Atanmamış", Bolum = o.Bolum, Ofis = "", Eposta = "", OfisSaatleri = [] };

    // Danışan sayısı: ana danışmanlık + ÇAP/yan dal danışmanlığı; kaydı kapananlar sayılmaz.
    public int DanisanSayisi(string hocaId) => Ogrenciler.Count(o => !o.KayitKapali && (o.DanismanId == hocaId || o.EkDanismanlar.Any(e => e.DanismanId == hocaId)));

    // Asıl danışmanın bugün geçerli vekili (varsa).
    public Hoca? AktifVekil(string? asilId) => HocaBul(asilId)?.Vekalet is { } v && v.AktifMi(Bugun) ? HocaBul(v.VekilId) : null;

    // Randevu ve onaylar için öğrencinin bugünkü muhatabı: danışmanı izindeyse vekili.
    public Hoca? BugunkuDanisman(Ogrenci o) => AktifVekil(o.DanismanId) ?? HocaBul(o.DanismanId);

    public Hoca? Ben => kullanici.Rol == Rol.Danisman ? HocaBul(kullanici.DanismanId) : null;
    public Yonetici? Yonetici => _yonetici;
    public Ogrenci? BenOgrenci => kullanici.Rol == Rol.Ogrenci ? OgrenciBul(kullanici.OgrenciNo) : null;

    public Ogrenci AktifOgrenci() => BenOgrenci ?? throw new YetkiHatasi("Bu işlem öğrenciye özeldir.");

    public string KullaniciKimligi => kullanici.Rol switch
    {
        Rol.Danisman => kullanici.DanismanId ?? "",
        Rol.Yonetici => kullanici.YoneticiId ?? "",
        _ => kullanici.OgrenciNo ?? "",
    };

    public string KullaniciAdi => kullanici.Rol switch
    {
        Rol.Danisman => Ben?.TamAd ?? kullanici.Ad,
        Rol.Yonetici => _yonetici?.Ad ?? kullanici.Ad,
        _ => BenOgrenci?.Ad ?? kullanici.Ad,
    };

    public void YoneticiOlmali()
    {
        if (kullanici.Rol != Rol.Yonetici) throw new YetkiHatasi("Bu işlem yalnızca süper yöneticiye açık.");
    }

    // ---------- Danışmanlık ilişkisi ----------
    // Oturumdaki danışmanın öğrenciyle ilişkisi: asıl, ÇAP/yan dal danışmanı ya da vekil.
    public DanismanlikIliskisi? Iliski(Ogrenci o)
    {
        if (kullanici.Rol != Rol.Danisman) return null;
        var ben = kullanici.DanismanId;
        if (o.DanismanId == ben) return DanismanlikIliskisi.Asil;
        if (o.EkDanismanlar.FirstOrDefault(e => e.DanismanId == ben) is { } ek) return ek.Tur == EkProgramTuru.Cap ? DanismanlikIliskisi.Cap : DanismanlikIliskisi.Yandal;
        if (AktifVekil(o.DanismanId)?.Id == ben) return DanismanlikIliskisi.Vekil;
        return null;
    }

    // Danışman asıl, ÇAP/yan dal ya da vekil olduğu öğrencileri görür; kaydı kapananlar listede yok.
    public IEnumerable<Ogrenci> Danisanlarim() => Ogrenciler.Where(o => !o.KayitKapali && Iliski(o) is not null);
    public bool DanisanimMi(string no) => OgrenciBul(no) is { KayitKapali: false } o && Iliski(o) is not null;

    // Görüşme notu ve danışman notu: asıl ve program danışmanı; vekil görmez (yalnızca işleri yürütür).
    public bool NotErisimi(string no) => OgrenciBul(no) is { KayitKapali: false } o && Iliski(o) is { } i && i != DanismanlikIliskisi.Vekil;

    // Bölüm başkanı (öğrencinin bölüm adına göre).
    public Hoca? BolumBaskani(string bolum) => Hocalar.FirstOrDefault(h => h.Aktif && h.BolumBaskani && HocaBolumu(h) == bolum);

    public OgrenciOzeti OgrenciOzeti(Ogrenci o) => new(o.No, o.Ad, o.Bolum, o.Sinif, o.Gano, o.Eposta, OgrenciDanismani(o).Ad);

    // ---------- Başvuru erişimi ve karar yetkisi (.NET BasvuruServisi'nin kuralları) ----------
    // Başvurunun danışman adımını işleyecek danışman (eski kayıtlarda öğrencinin ana danışmanı).
    public string? BasvuruDanismani(Basvuru b) => b.DanismanId ?? OgrenciBul(b.OgrenciNo)?.DanismanId;

    // Bölüm başkanı adımı bölüm başkanınındır; ama başkan önceki adımı kendisi onayladıysa (aynı
    // zamanda danışmansa) ya da danışman değişikliği talebi kendisi hakkındaysa fakülte yöneticisine düşer.
    public (Hoca? Baskan, bool Cakisma) BolumAdimiDurumu(Basvuru b)
    {
        var bb = BolumBaskani(b.Ogrenci.Bolum);
        var cakisma = bb is not null && (b.OncekiAdimiOnayladiMi(bb.Id) || (b.FormId == YonetimKurallari.DanismanDegisikligiFormu && BasvuruDanismani(b) == bb.Id));
        return (bb, cakisma);
    }

    // Oturumdaki kişi sıradaki adıma karar verebilir mi; verebilirse hangi sıfatla.
    public KararSifati? KararYetkisi(Basvuru b)
    {
        var adim = b.AktifAdim;
        if (b.Durum != BasvuruDurumu.Onayda || adim is null) return null;
        var ben = KullaniciKimligi;
        var danisman = kullanici.Rol == Rol.Danisman;
        var sorumlu = BasvuruDanismani(b);
        var vekili = AktifVekil(sorumlu)?.Id;
        var sorumluMuyum = danisman && (sorumlu == ben || vekili == ben);
        var vekilMiyim = danisman && sorumlu != ben && vekili == ben;
        var yoneticiFormu = YonetimKurallari.YoneticiFormlari.Contains(b.FormId);
        if (adim.Rol == OnayRolu.Danisman) return sorumluMuyum ? (vekilMiyim ? KararSifati.Vekil : KararSifati.Danisman) : null;
        if (adim.Ad == YonetimKurallari.BolumAdimi)
        {
            var (bb, cakisma) = BolumAdimiDurumu(b);
            if (bb is not null && !cakisma) return danisman && bb.Id == ben ? KararSifati.BolumBaskani : null;
            if (kullanici.Rol == Rol.Yonetici) return yoneticiFormu || cakisma ? KararSifati.BirimAdina : null;
            // Başkan tanımlı değilse geçiş dönemi: danışman birim adına işler (yönetici formları hariç)
            return bb is null && !yoneticiFormu && sorumluMuyum ? KararSifati.BirimAdina : null;
        }
        // Diğer birim adımları (dekanlık, yönetim kurulu…): birim kullanıcıları gelene kadar
        if (yoneticiFormu) return kullanici.Rol == Rol.Yonetici ? KararSifati.BirimAdina : null;
        return sorumluMuyum ? KararSifati.BirimAdina : null;
    }

    // Öğrenci yalnızca kendi başvurularını; danışman danışanlarının GİZLİ OLMAYAN başvurularını ve
    // (bölüm başkanıysa) bölüm onayı bekleyenleri görür. Yönetici yalnızca kendi işlediklerini görür:
    // danışman değişikliği talepleri ve bölüm başkanıyla çakışan bölüm onayları. Yönetim yetkisi
    // kişisel veriye genel erişim yetkisi değildir.
    public bool Erisebilir(Basvuru b)
    {
        if (kullanici.Rol == Rol.Ogrenci) return b.OgrenciNo == kullanici.OgrenciNo;
        var bolumSirasi = b.Durum == BasvuruDurumu.Onayda && b.AktifAdim?.Ad == YonetimKurallari.BolumAdimi;
        if (kullanici.Rol == Rol.Yonetici) return YonetimKurallari.YoneticiFormlari.Contains(b.FormId) || (bolumSirasi && BolumAdimiDurumu(b).Cakisma);
        if (bolumSirasi && KararYetkisi(b) == KararSifati.BolumBaskani) return true;
        return !b.Gizli && (DanisanimMi(b.OgrenciNo) || BasvuruDanismani(b) == kullanici.DanismanId);
    }

    // Veritabanından aday kümeyi daraltır, kesin kuralı bellekte uygular.
    public async Task<List<Basvuru>> ErisilebilirBasvurular(CancellationToken ct, bool izle = false)
    {
        IQueryable<Basvuru> q = izle ? db.Basvurular : db.Basvurular.AsNoTracking();
        if (kullanici.Rol == Rol.Ogrenci) q = q.Where(b => b.OgrenciNo == kullanici.OgrenciNo);
        else if (kullanici.Rol == Rol.Yonetici)
        {
            var formlar = YonetimKurallari.YoneticiFormlari.ToList();
            q = q.Where(b => formlar.Contains(b.FormId) || b.Durum == BasvuruDurumu.Onayda);
        }
        else
        {
            var nolar = Danisanlarim().Select(o => o.No).ToList();
            var ben = kullanici.DanismanId;
            q = q.Where(b => nolar.Contains(b.OgrenciNo) || b.DanismanId == ben || b.Durum == BasvuruDurumu.Onayda);
        }
        return (await q.ToListAsync(ct)).Where(Erisebilir).ToList();
    }

    public async Task<Basvuru> BasvuruBul(string no, CancellationToken ct)
    {
        var b = await db.Basvurular.FirstOrDefaultAsync(x => x.No == no, ct);
        return b is not null && Erisebilir(b) ? b : throw new BulunamadiHatasi("Başvuru bulunamadı.");
    }

    public BasvuruDto BasvuruDto(Basvuru b) => b.Dto(KararYetkisi(b));

    // ---------- Bildirimler ----------
    // Oturumdaki kişinin bildirim adresi; "yonetici:*" bütün yöneticilere gider.
    public string AliciAnahtari => kullanici.Rol switch
    {
        Rol.Danisman => $"danisman:{kullanici.DanismanId}",
        Rol.Yonetici => $"yonetici:{kullanici.YoneticiId}",
        _ => $"ogrenci:{kullanici.OgrenciNo}",
    };

    // E-posta kopyası da istenir (öğrenci "yalnızca sistem bildirimi" dediyse epostaGonder: false).
    // Metinler e-postayla da gittiği için gizli içerik, not ya da gerekçe yazılmaz.
    public void Bildir(string alici, string baslik, string metin, string? baglanti = null, bool epostaGonder = true) =>
        db.Bildirimler.Add(new Bildirim
        {
            Id = $"B{Guid.CreateVersion7():N}", Alici = alici, Zaman = Simdi, Baslik = baslik, Metin = metin, Baglanti = baglanti,
            Eposta = epostaGonder && eposta.Value.Etkin ? EpostaDurumu.Bekliyor : EpostaDurumu.Yok,
        });

    // Öğrencinin bugünkü muhatabına (danışmanı izindeyse vekiline).
    public void DanismanaBildir(Ogrenci o, string baslik, string metin, string? baglanti = null)
    {
        if (BugunkuDanisman(o) is { } h) Bildir($"danisman:{h.Id}", baslik, metin, baglanti);
    }

    // Statü değişikliği: elle ya da eşitlemeyle. Kaydı kapanan öğrencinin açık işleri kapanır.
    public async Task StatuUygula(Ogrenci o, OgrenciStatusu statu, CancellationToken ct)
    {
        var eski = o.Statu;
        if (eski == statu) return;
        o.Statu = statu;
        var simdi = Simdi;
        if (YonetimKurallari.StatuKapaliMi(statu))
        {
            var metin = $"Öğrencinin kaydı kapandı ({YonetimKurallari.StatuAdi(statu)}); açık işlem sistem tarafından kapatıldı.";
            foreach (var x in await db.Basvurular.Where(x => x.OgrenciNo == o.No && (x.Durum == BasvuruDurumu.Onayda || x.Durum == BasvuruDurumu.Duzeltme)).ToListAsync(ct))
                x.SistemceKapat(simdi, metin);
            foreach (var t in (await db.Talepler.Where(t => t.OgrenciNo == o.No).ToListAsync(ct)).Where(t => t.AcikMi))
                t.DurumGuncelle(TalepDurumu.Kapandi, "Sistem", metin, simdi);
            foreach (var r in await db.Randevular.Where(r => r.OgrenciNo == o.No && r.Durum == RandevuDurumu.Onaylandi && r.Bas > simdi).ToListAsync(ct))
                r.Iptal();
        }
        foreach (var id in o.EkDanismanlar.Select(e => e.DanismanId).Prepend(o.DanismanId))
            Bildir($"danisman:{id}", "Öğrenci statüsü değişti", $"{o.Ad} ({o.No}): {YonetimKurallari.StatuAdi(eski)} → {YonetimKurallari.StatuAdi(statu)}.");
    }

    // ---------- Danışman ataması: tek yol ----------
    // Elle atama da danışman değişikliği başvurusunun onayı da buradan geçer: atama değişir, açık
    // başvurular yeni danışmana devredilir, eski danışmanla alınmış gelecek randevular iptal edilir,
    // geçmişe (denetim kaydı) yazılır, öğrenci + yeni danışman + eski danışman bilgilendirilir.
    // Gerekçe yalnızca denetim kaydında durur; öğrenciye ve eski danışmana gönderilmez.
    public async Task<int> AtamaYap(IReadOnlyList<Ogrenci> ogrenciler, Hoca h, AtamaNedeni neden, string aciklama, string yapan, string? basvuruNo, CancellationToken ct)
    {
        var simdi = Simdi;
        var nolar = ogrenciler.Select(o => o.No).ToList();
        var basvurular = await db.Basvurular.Where(b => nolar.Contains(b.OgrenciNo) && (b.Durum == BasvuruDurumu.Onayda || b.Durum == BasvuruDurumu.Duzeltme)).ToListAsync(ct);
        var randevular = await db.Randevular.Where(r => nolar.Contains(r.OgrenciNo) && r.Durum == RandevuDurumu.Onaylandi && r.Bas > simdi).ToListAsync(ct);
        var yeni = DanismanGorunumu(h);
        var guncellenen = 0;
        foreach (var o in ogrenciler)
        {
            if (o.DanismanId == h.Id) continue;
            var eski = HocaBul(o.DanismanId);
            o.DanismanId = h.Id;
            guncellenen++;
            // AcikMi bellekte de denetlenir: aynı istekte az önce sonuçlanan başvuru (danışman değişikliği onayı) devredilmez.
            foreach (var b in basvurular.Where(b => b.OgrenciNo == o.No && b.AcikMi && b.Program is null && (b.DanismanId ?? eski?.Id) == eski?.Id))
                b.DanismanDevret(h.Id, yeni.Ad, simdi);
            var iptal = randevular.Where(r => r.OgrenciNo == o.No && r.DanismanId == eski?.Id).ToList();
            foreach (var r in iptal) r.Iptal();
            db.AtamaKayitlari.Add(new AtamaKaydi
            {
                Id = $"A{Guid.CreateVersion7():N}", Zaman = simdi, OgrenciNo = o.No, OgrenciAd = o.Ad,
                EskiDanismanId = eski?.Id, EskiDanismanAd = eski?.TamAd, YeniDanismanId = h.Id, YeniDanismanAd = yeni.Ad,
                Neden = neden, Aciklama = aciklama, Yapan = yapan, BasvuruNo = basvuruNo,
            });
            var iptalMetni = iptal.Count > 0 ? $" Eski danışmanınla alınmış {iptal.Count} randevun iptal edildi;" : "";
            Bildir($"ogrenci:{o.No}", "Danışmanın değişti", $"Yeni akademik danışmanın {yeni.Ad}.{(yeni.Ofis.Length > 0 ? $" Ofis: {yeni.Ofis}." : "")}{iptalMetni} Randevu sayfasından yeni ofis saatlerini görebilirsin.", "/randevu");
            Bildir($"danisman:{h.Id}", "Yeni danışan", $"{o.Ad} ({o.No}) danışanlarına eklendi.", $"/ogrenci/{o.No}");
            if (eski is not null) Bildir($"danisman:{eski.Id}", "Danışmanlık ataması değişti", $"{o.Ad} ({o.No}) artık başka bir danışmana atandı.");
        }
        return guncellenen;
    }
}
