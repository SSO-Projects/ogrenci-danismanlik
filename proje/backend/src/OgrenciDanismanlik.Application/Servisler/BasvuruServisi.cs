using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Application.Sozlesme;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Servisler;

// Dijital dilekçeler: oluşturma (öğrenci; kâğıtla gelenleri danışman), düzeltip yeniden gönderme,
// onay zinciri kararları, geri çekme, toplu içe aktarım. Erişim ve karar yetkisi Baglam'dadır.
public sealed class BasvuruServisi(IUygulamaVeritabani db, Baglam b)
{
    public async Task<IReadOnlyList<BasvuruDto>> Listele(string? durum, string? ogrenciNo, CancellationToken ct)
    {
        await b.Hazirla(ct);
        IEnumerable<Basvuru> liste = await b.ErisilebilirBasvurular(ct);
        if (!string.IsNullOrEmpty(ogrenciNo)) liste = liste.Where(x => x.OgrenciNo == ogrenciNo);
        liste = durum switch
        {
            null or "" => liste,
            "acik" => liste.Where(x => x.AcikMi),
            "kapali" => liste.Where(x => !x.AcikMi),
            "onayimda" => liste.Where(x => b.KararYetkisi(x) is not null),
            _ => Ortak.EnumMetin.TryCoz<BasvuruDurumu>(durum, out var d) ? liste.Where(x => x.Durum == d) : throw new IsKuraliHatasi($"Geçersiz durum: {durum}"),
        };
        return liste.OrderByDescending(x => x.Guncelleme).Select(b.BasvuruDto).ToList();
    }

    public async Task<BasvuruDto> Getir(string no, CancellationToken ct)
    {
        await b.Hazirla(ct);
        return b.BasvuruDto(await b.BasvuruBul(no, ct));
    }

    // Formu, değerleri, ekleri ve kanalı birlikte denetler; ilk hatayı fırlatır.
    private async Task<(FormTanimi Form, List<BasvuruEki> Ekler)> Denetle(string? formId, Dictionary<string, JsonElement> degerler, IReadOnlyList<EkSecimi> ekler, BasvuruKanali kanal, CancellationToken ct)
    {
        var form = b.Katalog.Formlar.FirstOrDefault(f => f.Id == formId) ?? throw new IsKuraliHatasi("Tanımsız form.");
        if (!form.BasvuruMu) throw new IsKuraliHatasi($"{form.Ad} bu sistemden değil, ilgili resmî sistemden yapılır.");
        if (FormKurallari.DegerleriDogrula(form, degerler).Values.FirstOrDefault() is { } alanHatasi) throw new IsKuraliHatasi(alanHatasi);
        var eksik = FormKurallari.EksikEkler(form, ekler.Select(e => e.EkId ?? "").ToList(), kanal);
        if (eksik.Count > 0) throw new IsKuraliHatasi($"Eksik belge: {string.Join(", ", eksik)}.");
        var sahip = b.KullaniciKimligi;
        var idler = ekler.Select(e => e.DosyaId ?? "").ToList();
        var dosyalar = await db.Dosyalar.AsNoTracking().Where(d => idler.Contains(d.Id)).ToDictionaryAsync(d => d.Id, ct);
        var liste = new List<BasvuruEki>();
        foreach (var e in ekler)
        {
            if (!dosyalar.TryGetValue(e.DosyaId ?? "", out var f) || f.Yukleyen != sahip) throw new IsKuraliHatasi("Eklenen dosya bulunamadı; yeniden yükle.");
            liste.Add(new BasvuruEki(e.EkId ?? "", f.Ozet()));
        }
        return (form, liste);
    }

    // Başvuru numarası yıllık sayaçtan; eşzamanlı iki kayıtta biri çakışma alır ve yeniden dener.
    private async Task<Func<string>> NoUretici(CancellationToken ct)
    {
        var yil = b.Yil;
        var ad = $"basvuru-{yil}";
        var sayac = await db.Sayaclar.FirstOrDefaultAsync(s => s.Ad == ad, ct);
        if (sayac is null) { sayac = new Sayac { Ad = ad }; db.Sayaclar.Add(sayac); }
        return () => FormKurallari.BasvuruNo(yil, ++sayac.SonSira);
    }

    private async Task Kaydet(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new CakismaHatasi("Aynı anda başka bir kayıt yapıldı; lütfen tekrar dene."); }
    }

    public async Task<BasvuruDto> Olustur(BasvuruOlusturGirdisi g, CancellationToken ct)
    {
        await b.Hazirla(ct);
        var rol = b.Kullanici.Rol;
        if (rol == Rol.Yonetici) throw new YetkiHatasi("Yönetici öğrenci adına başvuru açmaz.");
        var danisman = rol == Rol.Danisman;
        var kanal = danisman ? (g.Kanal == BasvuruKanali.Eposta ? BasvuruKanali.Eposta : BasvuruKanali.Kagit) : BasvuruKanali.Sistem;
        var ogrenci = danisman
            ? b.Ogrenciler.FirstOrDefault(o => o.No == g.OgrenciNo && o.DanismanId == b.Kullanici.DanismanId)
            : b.BenOgrenci;
        if (ogrenci is null) throw new IsKuraliHatasi("Öğrenci danışanların arasında bulunamadı.");
        if (ogrenci.KayitKapali) throw new YetkiHatasi($"Öğrencinin kaydı kapalı ({YonetimKurallari.StatuAdi(ogrenci.Statu)}); yeni başvuru açılamaz.");
        // ÇAP/yan dal programına ait başvuruda danışman adımı o programın danışmanına gider.
        EkDanisman? ek = null;
        if (!string.IsNullOrEmpty(g.Program))
            ek = ogrenci.EkDanismanlar.FirstOrDefault(e => e.Program == g.Program) ?? throw new IsKuraliHatasi("Bu programda kaydın görünmüyor.");
        var degerler = g.Degerler ?? [];
        var (form, ekler) = await Denetle(g.FormId, degerler, g.Ekler ?? [], kanal, ct);
        var no = (await NoUretici(ct))();
        var ilk = form.OnayZinciri.FirstOrDefault()?.Ad;
        var metin = danisman
            ? $"Danışman {(kanal == BasvuruKanali.Eposta ? "e-postayla" : "kâğıtla")} gelen başvuruyu sisteme kaydetti; {ilk} onayına iletildi."
            : $"Başvuru gönderildi; {ilk} onayına iletildi.";
        var basvuru = Basvuru.Olustur(no, form, b.OgrenciOzeti(ogrenci), degerler, ekler, kanal, ek?.DanismanId ?? ogrenci.DanismanId, ek?.Program,
            FormKurallari.DogrulamaKoduUret(), b.Simdi, b.KullaniciAdi, metin);
        db.Basvurular.Add(basvuru);

        if (form.Id == YonetimKurallari.DanismanDegisikligiFormu)
        {
            // Bölüm başkanı varsa ve talep onun hakkında değilse ilk adım ona; yönetici her durumda haberdar.
            var (bb, cakisma) = b.BolumAdimiDurumu(basvuru);
            if (bb is not null && !cakisma)
                b.Bildir($"danisman:{bb.Id}", "Danışman değişikliği talebi", $"{ogrenci.Ad} ({ogrenci.No}) danışman değişikliği istedi; bölüm başkanlığı görüşün bekleniyor.", $"/basvurular/{no}");
            b.Bildir("yonetici:*", "Yeni danışman değişikliği talebi", $"{ogrenci.Ad} ({ogrenci.No}) danışman değişikliği istedi.", "/danisman-degisikligi");
        }
        else if (!danisman) SiradakineBildir(basvuru, "Yeni dilekçe");
        await Kaydet(ct);
        return b.BasvuruDto(basvuru);
    }

    // Sıradaki adımı işleyecek kişiye haber: danışman adımında danışman (izindeyse vekili), bölüm adımında bölüm başkanı.
    private void SiradakineBildir(Basvuru x, string baslik)
    {
        if (x.Durum != BasvuruDurumu.Onayda || x.AktifAdim is not { } adim || YonetimKurallari.YoneticiFormlari.Contains(x.FormId)) return;
        var metin = $"{x.Ogrenci.Ad} ({x.OgrenciNo}) · {x.FormAd}: onayın bekleniyor.";
        var sorumlu = b.BasvuruDanismani(x);
        var kisi = b.AktifVekil(sorumlu)?.Id ?? sorumlu;
        if (adim.Rol != OnayRolu.Danisman && adim.Ad == YonetimKurallari.BolumAdimi && b.BolumAdimiDurumu(x) is { Baskan: { } bb } durum)
        {
            if (durum.Cakisma) { b.Bildir("yonetici:*", baslik, metin, $"/basvurular/{x.No}"); return; }
            kisi = bb.Id;
        }
        if (kisi is not null && kisi != b.Kullanici.DanismanId) b.Bildir($"danisman:{kisi}", baslik, metin, $"/basvurular/{x.No}");
    }

    public async Task<BasvuruDto> Guncelle(string no, BasvuruGuncelleGirdisi g, CancellationToken ct)
    {
        await b.Hazirla(ct);
        if (b.Kullanici.Rol != Rol.Ogrenci) throw new YetkiHatasi("Başvuruyu yalnızca sahibi düzeltebilir.");
        var basvuru = await b.BasvuruBul(no, ct);
        if (basvuru.Durum != BasvuruDurumu.Duzeltme) throw new IsKuraliHatasi("Yalnızca düzeltmeye iade edilen başvuru güncellenebilir.");
        var degerler = g.Degerler ?? [];
        var (form, ekler) = await Denetle(basvuru.FormId, degerler, g.Ekler ?? [], BasvuruKanali.Sistem, ct);
        basvuru.YenidenGonder(form, degerler, ekler, b.Simdi, b.KullaniciAdi);
        SiradakineBildir(basvuru, "Dilekçe düzeltildi");
        await Kaydet(ct);
        return b.BasvuruDto(basvuru);
    }

    public async Task<BasvuruDto> Karar(string no, KararGirdisi g, CancellationToken ct)
    {
        await b.Hazirla(ct);
        if (b.Kullanici.Rol == Rol.Ogrenci) throw new YetkiHatasi("Kararı yalnızca yetkili verir.");
        var basvuru = await b.BasvuruBul(no, ct); // yönetici yalnızca kendi işlediği formları bulur
        var adim = basvuru.AktifAdim;
        var yetki = b.KararYetkisi(basvuru);
        if (yetki is null)
        {
            if (adim?.Ad == YonetimKurallari.BolumAdimi && b.BolumAdimiDurumu(basvuru).Baskan is not null) throw new YetkiHatasi("Bu adımı bölüm başkanı onaylar.");
            throw new YetkiHatasi(basvuru.Durum == BasvuruDurumu.Onayda ? "Bu adımda karar yetkin yok." : "Yalnızca onay sürecindeki başvuruya karar verilebilir.");
        }
        // Kararı verenin sıfatı geçmişe yazılır: vekil, bölüm başkanı ya da birim adına kaydeden.
        var kaydeden = b.KullaniciAdi;
        var asil = b.HocaBul(b.BasvuruDanismani(basvuru));
        var yazar = yetki switch
        {
            KararSifati.Vekil => $"{kaydeden} (vekâleten, {asil?.TamAd ?? "danışman"} yerine)",
            KararSifati.BolumBaskani => $"{adim!.Ad} ({kaydeden})",
            KararSifati.BirimAdina => $"{adim!.Ad} (kaydeden: {kaydeden})",
            _ => kaydeden,
        };
        basvuru.KararUygula(g.Karar!.Value, yazar, g.Not ?? "", b.Simdi, g.KararNo, b.KullaniciKimligi);

        // Danışman değişikliğinin son onayı atamayı değiştirir: yeni danışman zorunlu.
        if (basvuru.FormId == YonetimKurallari.DanismanDegisikligiFormu && basvuru.Durum == BasvuruDurumu.Onaylandi)
        {
            var ogr = b.OgrenciBul(basvuru.OgrenciNo) ?? throw new BulunamadiHatasi("Öğrenci bulunamadı.");
            var h = b.HocaBul(g.YeniDanismanId);
            if (h is null || !h.Aktif || !h.Danismanlik) throw new IsKuraliHatasi("Onaylamak için danışmanlık yapan aktif bir öğretim elemanını yeni danışman olarak seç.");
            if (h.Id == ogr.DanismanId) throw new IsKuraliHatasi("Seçilen öğretim elemanı zaten öğrencinin danışmanı.");
            await b.AtamaYap([ogr], h, AtamaNedeni.DanismanDegisikligi, $"{basvuru.No} numaralı danışman değişikliği başvurusu onaylandı.", kaydeden, basvuru.No, ct);
            basvuru.GecmiseYaz(b.Simdi, $"Yeni danışman: {h.TamAd}. Atama güncellendi.", "Sistem");
        }
        // Kararın gerekçesi e-postaya yazılmaz; öğrenci başvurunun sayfasında okur.
        var (baslik, sonuc) = basvuru.Durum switch
        {
            BasvuruDurumu.Onaylandi => ("Başvurun onaylandı", "bütün onaylar tamamlandı."),
            BasvuruDurumu.Reddedildi => ("Başvurun reddedildi", "gerekçesi başvurunun sayfasında."),
            BasvuruDurumu.Duzeltme => ("Başvurun düzeltme için geri gönderildi", "istenen düzeltmeyi yapıp yeniden gönder."),
            _ => ("Başvurun ilerledi", $"{adim!.Ad} onayladı; sırada {basvuru.AktifAdim?.Ad} var."),
        };
        b.Bildir($"ogrenci:{basvuru.OgrenciNo}", baslik, $"{basvuru.No} · {basvuru.FormAd}: {sonuc}", $"/basvurular/{basvuru.No}");
        SiradakineBildir(basvuru, "Onayını bekleyen dilekçe");
        await Kaydet(ct);
        return b.BasvuruDto(basvuru);
    }

    public async Task<BasvuruDto> GeriCek(string no, CancellationToken ct)
    {
        await b.Hazirla(ct);
        if (b.Kullanici.Rol != Rol.Ogrenci) throw new YetkiHatasi("Başvuruyu yalnızca sahibi geri çekebilir.");
        var basvuru = await b.BasvuruBul(no, ct);
        basvuru.GeriCek(b.Simdi, b.KullaniciAdi);
        await Kaydet(ct);
        return b.BasvuruDto(basvuru);
    }

    // Geçiş döneminde danışmanın elindeki kâğıt kayıtları toplu almak için (dosyalar taşınmaz).
    public async Task<IceAktarimSonucuDto> IceAktar(IReadOnlyList<IceAktarimSatiri> satirlar, CancellationToken ct)
    {
        await b.Hazirla(ct);
        if (b.Kullanici.Rol != Rol.Danisman) throw new YetkiHatasi("Toplu içe aktarımı yalnızca danışman yapabilir.");
        if (satirlar.Count > 500) throw new IsKuraliHatasi("Tek seferde en fazla 500 satır içe aktarılabilir.");
        var eklenen = new List<string>();
        var hatalar = new List<IceAktarimHatasi>();
        var siradaki = await NoUretici(ct);
        for (var i = 0; i < satirlar.Count; i++)
        {
            var r = satirlar[i];
            var ogrenci = b.Ogrenciler.FirstOrDefault(o => o.No == r.OgrenciNo && o.DanismanId == b.Kullanici.DanismanId);
            if (ogrenci is null) { hatalar.Add(new(i + 1, $"{r.OgrenciNo}: danışanların arasında böyle bir öğrenci yok.")); continue; }
            FormTanimi form;
            var degerler = r.Degerler ?? [];
            try { (form, _) = await Denetle(r.FormId, degerler, [], BasvuruKanali.IceAktarim, ct); }
            catch (IsKuraliHatasi e) { hatalar.Add(new(i + 1, $"{r.OgrenciNo}: {e.Message}")); continue; }
            var basvuru = Basvuru.Olustur(siradaki(), form, b.OgrenciOzeti(ogrenci), degerler, [], BasvuruKanali.IceAktarim, ogrenci.DanismanId, null,
                FormKurallari.DogrulamaKoduUret(), b.Simdi, b.KullaniciAdi, "Toplu içe aktarımla sisteme alındı.");
            db.Basvurular.Add(basvuru);
            eklenen.Add(basvuru.No);
        }
        await Kaydet(ct);
        return new IceAktarimSonucuDto(eklenen, hatalar);
    }
}

// Başvuru ekleri. İçerik veritabanında ayrı tabloda tutulur (pilot ölçeği); üretimde nesne
// depolamaya taşınabilir, sözleşme değişmez.
public sealed class DosyaServisi(IUygulamaVeritabani db, Baglam b)
{
    public async Task<DosyaOzeti> Yukle(string ad, string tur, long boyut, Stream icerik, CancellationToken ct)
    {
        if (!b.Kullanici.GirisYapti) throw new KimlikHatasi("Giriş yapılmadı.");
        if (boyut > FormKurallari.DosyaEnFazla) throw new IsKuraliHatasi("Dosya en fazla 10 MB olabilir.");
        if (!FormKurallari.DosyaTurleri.Contains(tur)) throw new IsKuraliHatasi("Yalnızca PDF, JPG ve PNG yüklenebilir.");
        using var bellek = new MemoryStream();
        await icerik.CopyToAsync(bellek, ct);
        var baytlar = bellek.ToArray();
        if (baytlar.LongLength > FormKurallari.DosyaEnFazla) throw new IsKuraliHatasi("Dosya en fazla 10 MB olabilir.");
        if (!ImzaUyuyor(tur, baytlar)) throw new IsKuraliHatasi("Dosya bozuk ya da türü uzantısıyla uyuşmuyor. PDF, JPG ya da PNG yükle.");
        var kayit = new Dosya
        {
            Id = $"f{Guid.CreateVersion7():N}", Ad = Path.GetFileName(ad), Boyut = baytlar.LongLength, Tur = tur,
            Sha256 = Convert.ToHexStringLower(SHA256.HashData(baytlar)), Yukleme = b.Simdi, Yukleyen = b.KullaniciKimligi,
        };
        db.Dosyalar.Add(kayit);
        db.DosyaIcerikleri.Add(new DosyaIcerigi { DosyaId = kayit.Id, Icerik = baytlar });
        await db.SaveChangesAsync(ct);
        return kayit.Ozet();
    }

    // Talep ekini talebi gören danışman açar; gizli talebin eki danışmana kapalıdır.
    private async Task<bool> TalepEkiniGorur(string dosyaId, CancellationToken ct)
    {
        if (b.Kullanici.Rol != Rol.Danisman) return false;
        var t = await db.Talepler.AsNoTracking().FirstOrDefaultAsync(x => !x.Gizli && x.Ekler.Any(e => e.DosyaId == dosyaId), ct);
        return t is not null && b.DanisanimMi(t.OgrenciNo);
    }

    // Tarayıcının bildirdiği türe güvenilmez: dosyanın ilk baytları da o türde olmalı.
    private static bool ImzaUyuyor(string tur, ReadOnlySpan<byte> b) => tur switch
    {
        "application/pdf" => b[..Math.Min(b.Length, 1024)].IndexOf("%PDF-"u8) >= 0,
        "image/jpeg" => b.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]),
        "image/png" => b.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
        _ => false,
    };

    // Dosyayı yükleyen ve eklendiği başvuruya erişimi olan görür; diğerlerine 404.
    public async Task<DosyaIndirme> Indir(string id, CancellationToken ct)
    {
        await b.Hazirla(ct);
        var kayit = await db.Dosyalar.AsNoTracking().FirstOrDefaultAsync(d => d.Id == id, ct);
        var gorur = kayit is not null && (kayit.Yukleyen == b.KullaniciKimligi
            || (await b.ErisilebilirBasvurular(ct)).Any(x => x.Ekler.Any(e => e.Dosya.Id == id))
            || await TalepEkiniGorur(id, ct));
        if (!gorur) throw new BulunamadiHatasi("Dosya bulunamadı.");
        var icerik = await db.DosyaIcerikleri.AsNoTracking().FirstOrDefaultAsync(d => d.DosyaId == id, ct) ?? throw new BulunamadiHatasi("Dosyanın içeriği bulunamadı.");
        return new DosyaIndirme(kayit!.Ad, kayit.Tur, icerik.Icerik);
    }
}
