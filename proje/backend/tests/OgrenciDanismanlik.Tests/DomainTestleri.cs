using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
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
    }

    [Fact]
    public void Sla_yuksek_oncelikte_yariya_iner_acilde_dort_saat()
    {
        Assert.Equal(DayOfWeek.Wednesday, TalepKurallari.SlaBitis(Cuma, 5, Oncelik.Yuksek, Istanbul).DayOfWeek); // 3 iş günü
        Assert.Equal(Cuma.AddHours(4), TalepKurallari.SlaBitis(Cuma, 5, Oncelik.Acil, Istanbul));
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
        var ofis = new[] { new OfisSaati { Gun = 1, Bas = new(10, 0), Bit = new(11, 0) } }; // Pazartesi 10-11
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
    public void Gecmise_randevu_alinamaz() =>
        Assert.Throws<IsKuraliHatasi>(() => Randevu.Olustur(new Danisman { Id = "d1" }, Ogr, Cuma.AddHours(-1), "k", null, GorusmeTuru.Yuzyuze, Cuma));
}
