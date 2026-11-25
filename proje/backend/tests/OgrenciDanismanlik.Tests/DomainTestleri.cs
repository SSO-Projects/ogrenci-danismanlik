using System.Text.Json;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Takvim;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Tests;

// Saf iş kuralı testleri — veritabanı ve HTTP yok.
public class DomainTestleri
{
    private static readonly TimeZoneInfo Istanbul = TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul");
    private static readonly DateTimeOffset Cuma = new(2026, 9, 25, 10, 0, 0, TimeSpan.FromHours(3));

    private static readonly Ogrenci Ogr = new() { No = "1", Ad = "Test Öğrenci", DanismanId = "d1" };
    private static Kategori Kat(bool gizli = false) => new() { Id = "k", Ad = "Konu", Birim = "Birim", SlaGun = 2, Gizli = gizli };

    private static Talep YeniTalep(Kategori? k = null) =>
        Talep.Olustur("DNS-2026-00001", Ogr, k ?? Kat(), "Başlık", "Yeterince uzun bir açıklama metni", Oncelik.Normal,
            IletisimTercihi.Sistem, false, [], Cuma, Istanbul);

    [Fact]
    public void Sla_hafta_sonunu_atlar()
    {
        var bitis = TalepKurallari.SlaBitis(Cuma, 2, Oncelik.Normal, Istanbul);
        Assert.Equal(DayOfWeek.Tuesday, bitis.DayOfWeek);
        Assert.Equal(10, bitis.Hour); // saat korunur
    }

    [Fact]
    public void Sla_yuksek_oncelikte_yariya_iner_acilde_dort_saat()
    {
        Assert.Equal(DayOfWeek.Wednesday, TalepKurallari.SlaBitis(Cuma, 5, Oncelik.Yuksek, Istanbul).DayOfWeek); // 3 iş günü
        Assert.Equal(Cuma.AddHours(4), TalepKurallari.SlaBitis(Cuma, 5, Oncelik.Acil, Istanbul));
    }

    [Fact]
    public void Sla_resmi_tatili_atlar()
    {
        // 28 Ekim 2026 Çarşamba; 29 Ekim Cumhuriyet Bayramı → 1 iş günü sonrası 30 Ekim Cuma
        var carsamba = new DateTimeOffset(2026, 10, 28, 9, 0, 0, TimeSpan.FromHours(3));
        Assert.Equal(new DateTime(2026, 10, 30), TalepKurallari.SlaBitis(carsamba, 1, Oncelik.Normal, Istanbul).Date);
        Assert.Equal("Cumhuriyet Bayramı", IsTakvimi.TatilAdi(new DateOnly(2026, 10, 29)));
        Assert.False(IsTakvimi.IsGunuMu(new DateOnly(2026, 5, 27))); // Kurban Bayramı
    }

    [Fact]
    public void Talep_numarasi_bicimi() => Assert.Equal("DNS-2026-00046", TalepKurallari.TalepNo(2026, 46));

    [Fact]
    public void Yeni_talep_alindi_durumunda_ve_gecmise_yazilmis()
    {
        var t = YeniTalep();
        Assert.Equal(TalepDurumu.Alindi, t.Durum);
        Assert.Single(t.Gecmis);
        Assert.Equal("Birim", t.AtananBirim);
    }

    [Fact]
    public void Gizli_kategoride_talep_her_zaman_gizlidir() => Assert.True(YeniTalep(Kat(gizli: true)).Gizli);

    [Fact]
    public void Ogrenci_yanit_verince_talep_yeniden_incelemeye_doner()
    {
        var t = YeniTalep();
        t.DurumGuncelle(TalepDurumu.YanitBekleniyor, "Danışman", null, Cuma.AddHours(1));
        t.MesajEkle(MesajYazari.Ogrenci, "Test Öğrenci", "İstenen bilgi", Cuma.AddHours(2));
        Assert.Equal(TalepDurumu.Inceleniyor, t.Durum);
        Assert.Equal("Öğrenci yanıt verdi.", t.Gecmis[^1].Metin);
    }

    [Fact]
    public void Danisman_mesaji_durumu_degistirmez()
    {
        var t = YeniTalep();
        t.MesajEkle(MesajYazari.Danisman, "Danışman", "Merhaba", Cuma.AddHours(1));
        Assert.Equal(TalepDurumu.Alindi, t.Durum);
    }

    [Fact]
    public void Sonuclanmis_talebe_mesaj_eklenemez()
    {
        var t = YeniTalep();
        t.DurumGuncelle(TalepDurumu.Cozuldu, "Danışman", null, Cuma.AddHours(1));
        Assert.Throws<IsKuraliHatasi>(() => t.MesajEkle(MesajYazari.Ogrenci, "Ö", "Ek", Cuma.AddHours(2)));
    }

    [Fact]
    public void Slotlar_yalnizca_ofis_saatlerinde_uretilir_ve_dolu_isaretlenir()
    {
        var ofis = new[] { new OfisSaati(1, "10:00", "11:00") }; // Pazartesi 10-11
        var gunler = SlotUretici.Uret(ofis, Cuma, Istanbul, 3, new HashSet<DateTimeOffset>());
        Assert.Equal(new DateOnly(2026, 9, 25), gunler[0].Tarih); // Cuma: ofis saati yok
        Assert.Empty(gunler[0].Slotlar);
        Assert.Equal(3, gunler[1].Slotlar.Count);                    // Pazartesi: 10:00, 10:20, 10:40
        Assert.Equal(TimeSpan.FromHours(3), gunler[1].Slotlar[0].Bas.Offset);

        var dolu = new HashSet<DateTimeOffset> { gunler[1].Slotlar[1].Bas.ToUniversalTime() }; // farklı ofset, aynı an
        var tekrar = SlotUretici.Uret(ofis, Cuma, Istanbul, 2, dolu);
        Assert.Equal([false, true, false], tekrar[1].Slotlar.Select(s => s.Dolu));
    }

    [Fact]
    public void Resmi_tatilde_slot_uretilmez()
    {
        var ofis = new[] { new OfisSaati(4, "10:00", "11:00") }; // Perşembe
        var carsamba = new DateTimeOffset(2026, 10, 28, 9, 0, 0, TimeSpan.FromHours(3));
        var gunler = SlotUretici.Uret(ofis, carsamba, Istanbul, 2, new HashSet<DateTimeOffset>());
        Assert.Equal([new DateOnly(2026, 10, 28), new DateOnly(2026, 10, 30)], gunler.Select(g => g.Tarih)); // 29 Ekim atlanır
    }

    [Fact]
    public void Gecmise_randevu_alinamaz() =>
        Assert.Throws<IsKuraliHatasi>(() => Randevu.Olustur("d1", Ogr, Cuma.AddHours(-1), "k", null, GorusmeTuru.Yuzyuze, Cuma));

    // ---------- Formlar ve başvuru durum makinesi ----------
    private static readonly FormTanimi Form = new("deneme", "Deneme Formu", "Genel", "", "basvuru", null, null,
        [
            new("donem", "Dönem", "secim", true, ["Güz", "Bahar"], null, null),
            new("dersler", "Dersler", "dersler", true, null, 2, null),
            new("tarih", "Sınav tarihi", "tarih", false, null, null, null),
            new("iban", "IBAN", "iban", false, null, null, null),
        ],
        [new("belge", "Belge", true, null)],
        [new("Akademik Danışman", OnayRolu.Danisman), new("Bölüm Başkanlığı", OnayRolu.Birim)],
        new SureKurali("tarih", 5, "sonra", "5 iş günü"), null, null, null, []);

    private static Dictionary<string, JsonElement> Degerler(object o) => JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(JsonSerializer.Serialize(o))!;

    [Fact]
    public void Form_alanlari_dogrulanir()
    {
        Assert.Empty(FormKurallari.DegerleriDogrula(Form, Degerler(new { donem = "Güz", dersler = new[] { "BİL301" } })));
        var h = FormKurallari.DegerleriDogrula(Form, Degerler(new { donem = "Yaz", dersler = new[] { "a", "b", "c" }, tarih = "2026-02-30", iban = "TR00", fazla = "x" }));
        Assert.Equal("Listeden bir seçenek seç.", h["donem"]);
        Assert.Equal("En fazla 2 ders yazılabilir.", h["dersler"]);
        Assert.Equal("Geçerli bir tarih seç.", h["tarih"]);
        Assert.StartsWith("Geçerli bir TR IBAN", h["iban"]);
        Assert.Contains("tanımlı bir alan değil", h["fazla"]);
        Assert.Equal("Dönem zorunludur.", FormKurallari.DegerleriDogrula(Form, Degerler(new { dersler = new[] { "x" } }))["donem"]);
    }

    [Fact]
    public void Iban_mod97_denetlenir()
    {
        Assert.True(FormKurallari.IbanGecerliMi("TR33 0006 1005 1978 6457 8413 26"));
        Assert.False(FormKurallari.IbanGecerliMi("TR33 0006 1005 1978 6457 8413 27"));
    }

    [Fact]
    public void Son_gun_is_gunuyle_hesaplanir_ve_ekler_kanala_gore_aranir()
    {
        // 26 Ekim 2026 Pazartesi + 5 iş günü (29 Ekim tatil) → 3 Kasım Salı
        Assert.Equal(new DateOnly(2026, 11, 3), FormKurallari.SonTarihHesapla(Form, Degerler(new { tarih = "2026-10-26" })));
        Assert.Equal(["Belge"], FormKurallari.EksikEkler(Form, [], BasvuruKanali.Sistem));
        Assert.Equal(["Taranmış dilekçe"], FormKurallari.EksikEkler(Form, ["belge"], BasvuruKanali.Kagit));
        Assert.Empty(FormKurallari.EksikEkler(Form, [], BasvuruKanali.IceAktarim));
    }

    private static Basvuru YeniBasvuru() => Basvuru.Olustur("BSV-2026-00001", Form, new OgrenciOzeti("1", "Ö", "Bölüm", 3, 2.5m, "o@x.edu.tr", "D"),
        Degerler(new { donem = "Güz", dersler = new[] { "x" } }), [], BasvuruKanali.Sistem, "d1", null, "KOD", Cuma, "Ö", "Başvuru gönderildi.");

    [Fact]
    public void Onay_zinciri_sirayla_ilerler_ayni_kisi_onceki_adimi_onayladiysa_anlasilir()
    {
        var b = YeniBasvuru();
        Assert.Equal("Akademik Danışman", b.AktifAdim!.Ad);
        b.KararUygula(KararTuru.Onayla, "Danışman", "", Cuma.AddHours(1), yazarId: "d1");
        Assert.Equal("Bölüm Başkanlığı", b.AktifAdim!.Ad);
        Assert.True(b.OncekiAdimiOnayladiMi("d1"));
        Assert.False(b.OncekiAdimiOnayladiMi("d3"));
        b.KararUygula(KararTuru.Onayla, "Bölüm", "", Cuma.AddHours(2), "2026/1", "d3");
        Assert.Equal(BasvuruDurumu.Onaylandi, b.Durum);
        Assert.Equal("2026/1", b.Adimlar[1].Karar!.KararNo);
        Assert.Throws<IsKuraliHatasi>(() => b.KararUygula(KararTuru.Onayla, "X", "", Cuma.AddHours(3)));
    }

    [Fact]
    public void Iade_gerekce_ister_duzeltilince_ayni_adim_tekrar_bekler()
    {
        var b = YeniBasvuru();
        Assert.Throws<IsKuraliHatasi>(() => b.KararUygula(KararTuru.Iade, "D", " ", Cuma));
        b.KararUygula(KararTuru.Iade, "D", "Belge eksik", Cuma.AddHours(1));
        Assert.Equal(BasvuruDurumu.Duzeltme, b.Durum);
        b.YenidenGonder(Form, b.Degerler, [], Cuma.AddHours(2), "Ö");
        Assert.Equal(BasvuruDurumu.Onayda, b.Durum);
        Assert.Equal(AdimDurumu.Bekliyor, b.Adimlar[0].Durum);
        Assert.Null(b.Adimlar[0].Karar);
        b.GeriCek(Cuma.AddHours(3), "Ö");
        Assert.Throws<IsKuraliHatasi>(() => b.GeriCek(Cuma.AddHours(4), "Ö"));
    }

    // ---------- Yönetim kuralları ----------
    private static readonly AkademikBirim Pilot = new("teknoloji", "Teknoloji Fakültesi", BirimTuru.Fakulte, "", [new Bolum("bilgisayar", "Bilgisayar Mühendisliği", "")], true);

    private static HocaBilgisi Hoca(string eposta = "leyla.karaca@selcuk.edu.tr", string birim = "teknoloji", params OfisSaati[] saatler) =>
        new("Doç. Dr.", "Leyla", "Karaca", eposta, null, birim, "bilgisayar", "B Blok 301", saatler.Length > 0 ? saatler : [new OfisSaati(2, "10:00", "12:00")], true, false);

    [Fact]
    public void Hoca_dogrulamasi_kurumsal_eposta_pilot_birim_ve_ofis_saati_ister()
    {
        Assert.Null(YonetimKurallari.HocaHatasi(Hoca(), [Pilot], []));
        Assert.StartsWith("Kurumsal", YonetimKurallari.HocaHatasi(Hoca("leyla@gmail.com"), [Pilot], []));
        Assert.Contains("zaten var", YonetimKurallari.HocaHatasi(Hoca(), [Pilot], ["LEYLA.KARACA@selcuk.edu.tr"]));
        Assert.Equal("Birim seç.", YonetimKurallari.HocaHatasi(Hoca(birim: "tip"), [Pilot], []));
        Assert.Contains("çakışıyor", YonetimKurallari.HocaHatasi(Hoca(saatler: [new(1, "10:00", "12:00"), new(1, "11:00", "13:00")]), [Pilot], []));
    }

    [Fact]
    public void Vekalet_kurallari()
    {
        var v = new Vekalet("d3", new DateOnly(2026, 11, 1), new DateOnly(2026, 11, 30), "Doğum izni");
        Assert.True(v.AktifMi(new DateOnly(2026, 11, 30)));
        Assert.False(v.AktifMi(new DateOnly(2026, 12, 1)));
        Assert.Null(YonetimKurallari.VekaletHatasi(v, "d4", ["d3"]));
        Assert.Equal("Öğretim elemanı kendisine vekil olamaz.", YonetimKurallari.VekaletHatasi(v, "d3", ["d3"]));
        Assert.StartsWith("Vekâletin bitişi", YonetimKurallari.VekaletHatasi(v with { Bit = new DateOnly(2026, 10, 1) }, "d4", ["d3"]));
    }
}
