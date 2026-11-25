using System.Text.Json;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Basvurular;

// Başvuru anındaki öğrenci bilgisi (OBİS'ten). Dilekçe sonradan değişmesin diye kopyalanır.
public sealed record OgrenciOzeti(string No, string Ad, string Bolum, int Sinif, decimal Gano, string Eposta, string DanismanAd);

public sealed record DosyaOzeti(string Id, string Ad, long Boyut, string Tur, string Sha256, DateTimeOffset Yukleme);

// EkId: form tanımındaki ek kimliği; kâğıt kayıtta "dilekce".
public sealed record BasvuruEki(string EkId, DosyaOzeti Dosya);

public sealed record OnayKarari(string Yazar, DateTimeOffset Zaman, string Not, string? KararNo = null, string? YazarId = null);

public sealed class OnayAdimi
{
    public int Sira { get; set; }
    public string Ad { get; set; } = "";
    public OnayRolu Rol { get; set; }
    public AdimDurumu Durum { get; set; }
    public OnayKarari? Karar { get; set; }
}

public sealed record BasvuruGecmisi(DateTimeOffset Zaman, string Metin, string Yazar);

// Dijital dilekçe. Onay zinciri bir durum makinesidir; durum yalnızca bu sınıfın metotlarıyla
// değişir ve her değişiklik geçmişe yazılır. Frontend'deki kararUygula/yenidenGonder/geriCek ile aynı.
public sealed class Basvuru
{
    public string No { get; set; } = "";
    public string FormId { get; set; } = "";
    public string FormAd { get; set; } = "";
    public string OgrenciNo { get; set; } = "";
    public OgrenciOzeti Ogrenci { get; set; } = new("", "", "", 0, 0, "", "");
    public Dictionary<string, JsonElement> Degerler { get; set; } = [];
    public List<BasvuruEki> Ekler { get; set; } = [];
    public List<OnayAdimi> Adimlar { get; set; } = [];
    public BasvuruDurumu Durum { get; set; }
    public BasvuruKanali Kanal { get; set; }
    public bool Gizli { get; set; }
    public DateOnly? SonTarih { get; set; }
    public string DogrulamaKodu { get; set; } = "";
    public DateTimeOffset Olusturma { get; set; }
    public DateTimeOffset Guncelleme { get; set; }
    public List<BasvuruGecmisi> Gecmis { get; set; } = [];
    // Danışman adımını işleyecek danışman (programın danışmanı). Danışman değişince açık
    // başvurularda yeni danışmana devredilir. Eski kayıtlarda yoksa öğrencinin ana danışmanıdır.
    public string? DanismanId { get; set; }
    public string? Program { get; set; } // ÇAP/yan dal programı; yoksa ana program

    public bool AcikMi => Durum is BasvuruDurumu.Onayda or BasvuruDurumu.Duzeltme;
    public OnayAdimi? AktifAdim => Adimlar.FirstOrDefault(a => a.Durum is AdimDurumu.Bekliyor or AdimDurumu.Iade);

    public static List<OnayAdimi> AdimlariKur(FormTanimi form) =>
        form.OnayZinciri.Select((a, i) => new OnayAdimi { Sira = i, Ad = a.Ad, Rol = a.Rol, Durum = i == 0 ? AdimDurumu.Bekliyor : AdimDurumu.Sirada }).ToList();

    public static Basvuru Olustur(string no, FormTanimi form, OgrenciOzeti ogrenci, Dictionary<string, JsonElement> degerler, List<BasvuruEki> ekler,
        BasvuruKanali kanal, string? danismanId, string? program, string dogrulamaKodu, DateTimeOffset simdi, string yazar, string gecmisMetni) => new()
    {
        No = no, FormId = form.Id, FormAd = form.Ad, OgrenciNo = ogrenci.No, Ogrenci = ogrenci, Degerler = degerler, Ekler = ekler,
        Adimlar = AdimlariKur(form), Durum = BasvuruDurumu.Onayda, Kanal = kanal, Gizli = form.GizliMi,
        SonTarih = FormKurallari.SonTarihHesapla(form, degerler), DogrulamaKodu = dogrulamaKodu,
        Olusturma = simdi, Guncelleme = simdi, DanismanId = danismanId, Program = program,
        Gecmis = [new(simdi, gecmisMetni, yazar)],
    };

    public void GecmiseYaz(DateTimeOffset zaman, string metin, string yazar) => Gecmis.Add(new(zaman, metin, yazar));

    // Bir önceki adımı bu kişi mi onayladı? Aynı kişi ardışık iki adımı onaylayamaz (ör. danışman
    // aynı zamanda bölüm başkanıysa bölüm adımı fakülte yöneticisine düşer).
    public bool OncekiAdimiOnayladiMi(string kisiId)
    {
        var i = Adimlar.FindIndex(a => a.Durum == AdimDurumu.Bekliyor);
        return i > 0 && Adimlar[i - 1] is { Durum: AdimDurumu.Onaylandi } onceki && onceki.Karar?.YazarId == kisiId;
    }

    public void KararUygula(KararTuru karar, string yazar, string not, DateTimeOffset zaman, string? kararNo = null, string? yazarId = null)
    {
        if (Durum != BasvuruDurumu.Onayda) throw new IsKuraliHatasi("Yalnızca onay sürecindeki başvuruya karar verilebilir.");
        var i = Adimlar.FindIndex(a => a.Durum == AdimDurumu.Bekliyor);
        if (i < 0) throw new IsKuraliHatasi("Onay bekleyen adım yok.");
        not = not.Trim();
        if (karar != KararTuru.Onayla && not.Length == 0) throw new IsKuraliHatasi("Ret ve iade için gerekçe yazılmalı.");
        var adim = Adimlar[i];
        adim.Karar = new OnayKarari(yazar, zaman, not, string.IsNullOrWhiteSpace(kararNo) ? null : kararNo.Trim(), yazarId);
        string metin;
        switch (karar)
        {
            case KararTuru.Onayla:
                adim.Durum = AdimDurumu.Onaylandi;
                if (i + 1 < Adimlar.Count)
                {
                    Adimlar[i + 1].Durum = AdimDurumu.Bekliyor;
                    metin = $"{adim.Ad} onayladı; {Adimlar[i + 1].Ad} onayına geçti.";
                }
                else
                {
                    Durum = BasvuruDurumu.Onaylandi;
                    metin = $"{adim.Ad} onayladı; başvuru sonuçlandı.";
                }
                break;
            case KararTuru.Reddet:
                adim.Durum = AdimDurumu.Reddedildi;
                Durum = BasvuruDurumu.Reddedildi;
                metin = $"{adim.Ad} reddetti: {not}";
                break;
            default:
                adim.Durum = AdimDurumu.Iade;
                Durum = BasvuruDurumu.Duzeltme;
                metin = $"{adim.Ad} düzeltme için iade etti: {not}";
                break;
        }
        Guncelleme = zaman;
        GecmiseYaz(zaman, metin, yazar);
    }

    // Öğrenci iade edilen başvuruyu düzeltip yeniden gönderir: iade eden adım tekrar onay bekler.
    public void YenidenGonder(FormTanimi form, Dictionary<string, JsonElement> degerler, List<BasvuruEki> ekler, DateTimeOffset zaman, string yazar)
    {
        if (Durum != BasvuruDurumu.Duzeltme) throw new IsKuraliHatasi("Yalnızca düzeltmeye iade edilen başvuru güncellenebilir.");
        Degerler = degerler;
        Ekler = ekler;
        SonTarih = FormKurallari.SonTarihHesapla(form, degerler);
        foreach (var a in Adimlar.Where(a => a.Durum == AdimDurumu.Iade)) { a.Durum = AdimDurumu.Bekliyor; a.Karar = null; }
        Durum = BasvuruDurumu.Onayda;
        Guncelleme = zaman;
        GecmiseYaz(zaman, "Başvuru düzeltilip yeniden gönderildi.", yazar);
    }

    public void GeriCek(DateTimeOffset zaman, string yazar)
    {
        if (!AcikMi) throw new IsKuraliHatasi("Sonuçlanmış başvuru geri çekilemez.");
        Durum = BasvuruDurumu.GeriCekildi;
        Guncelleme = zaman;
        GecmiseYaz(zaman, "Öğrenci başvuruyu geri çekti.", yazar);
    }

    // Kaydı kapanan öğrencinin açık başvurusu sistemce kapatılır.
    public void SistemceKapat(DateTimeOffset zaman, string metin)
    {
        if (!AcikMi) return;
        Durum = BasvuruDurumu.GeriCekildi;
        Guncelleme = zaman;
        GecmiseYaz(zaman, metin, "Sistem");
    }

    // Danışman değişince açık başvurunun danışman adımı yeni danışmana devredilir;
    // verilmiş kararlar eski danışmanın adıyla kalır.
    public void DanismanDevret(string yeniDanismanId, string yeniDanismanAd, DateTimeOffset zaman)
    {
        var bekleyen = AktifAdim?.Rol == OnayRolu.Danisman;
        DanismanId = yeniDanismanId;
        Guncelleme = zaman;
        GecmiseYaz(zaman, $"Öğrencinin danışmanı değişti; {(bekleyen ? "danışman onayı" : "danışman adımı")} {yeniDanismanAd}'a devredildi.", "Sistem");
    }
}
