using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Tests;

// Öğrencinin beyan bilgileri, burs kayıtları, değiştirilebilir burs puanlaması ve danışman değişince
// notların devri; HTTP üzerinden. Frontend'deki src/test/burs.test.tsx ile aynı senaryolar.
public class BursTestleri : IDisposable
{
    private const string Ahmet = "2023010112";
    private const string Canan = "2023010305";
    private const string Emre = "2023010284"; // hiç bilgi girmemiş
    private const string Onur = "2023040158"; // danışmanı d4 izinde, vekili d3

    private readonly TestUygulamasi _uyg = new();
    private readonly HttpClient _http;

    public BursTestleri() => _http = _uyg.CreateClient();

    public void Dispose()
    {
        _http.Dispose();
        _uyg.Dispose();
        GC.SuppressFinalize(this);
    }

    private static async Task<JsonElement> Json(HttpResponseMessage y)
    {
        Assert.True(y.IsSuccessStatusCode, $"{(int)y.StatusCode}: {await y.Content.ReadAsStringAsync()}");
        return y.StatusCode == HttpStatusCode.NoContent ? default : await y.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task<JsonElement> Getir(string yol) => await Json(await _http.GetAsync(yol));
    private async Task<JsonElement> Gonder(string yol, object govde) => await Json(await _http.PostAsJsonAsync(yol, govde));
    private async Task<JsonElement> Koy(string yol, object govde) => await Json(await _http.PutAsJsonAsync(yol, govde));
    private async Task<HttpStatusCode> KoyDurum(string yol, object govde) => (await _http.PutAsJsonAsync(yol, govde)).StatusCode;

    private Task Giris(string rol, string kimlik) => Gonder("/api/v1/oturum/giris", new { rol, kimlik });
    private Task Yonetici() => Giris("yonetici", "y1");
    private Task Danisman(string id) => Giris("danisman", id);
    private Task Ogrenci(string no) => Giris("ogrenci", no);

    private static string? Str(JsonElement e, string ad) => e.TryGetProperty(ad, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
    private async Task<JsonElement> Danisan(string no) => (await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray().Single(o => Str(o, "no") == no);

    private static List<BursKriteri> Varsayilan() => new Infrastructure.Tohum.SabitKatalog().VarsayilanBursKriterleri.ToList();

    [Fact]
    public void Burs_puani_ilk_eslesen_kademeyi_toplar_ve_yuz_uzerinden_oranlar()
    {
        var k = Varsayilan();
        Assert.Null(BursKurallari.KriterHatasi(k));
        var profil = new OgrenciProfili { HaneGeliri = 42000, HaneKisi = 4, OkuyanKardes = 1, Barinma = BarinmaDurumu.Aile, AileDurumu = AileDurumu.Birlikte, SehitGaziYakini = false, Engel = EngelDurumu.Yok };
        var p = BursKurallari.Hesapla(k, profil, [], 2.84m);
        Assert.Equal((31m, 100m, 31), (p.Toplam, p.Tavan, p.Puan)); // gelir 10.500 → 12, GANO → 10, 1 kardeş → 4, burs almıyor → 5
        Assert.Empty(p.Eksik);

        var bos = BursKurallari.Hesapla(k, null, null, 3.5m);
        Assert.Equal(25m, bos.Toplam); // sınır değeri (3,50) ilk kademeye düşer: 20 + burs almıyor 5
        Assert.Contains("Kişi başına düşen aylık gelir", bos.Eksik);

        var yalnizGano = k.Select(x => x with { Aktif = x.Id == "basari" }).ToList();
        Assert.Equal((20m, 20m, 100), BursKurallari.Hesapla(yalnizGano, null, [], 3.6m) is var y ? (y.Toplam, y.Tavan, y.Puan) : default);

        Assert.Contains("etkin", BursKurallari.KriterHatasi(k.Select(x => x with { Aktif = false }).ToList()));
        Assert.Contains("geçersiz seçenek", BursKurallari.KriterHatasi([new BursKriteri { Id = "x", Ad = "Barınma", Alan = BursAlani.Barinma, Aktif = true, Kademeler = [new BursKademesi { Etiket = "Uydu", Deger = "uydu", Puan = 5 }] }]));
        Assert.Contains("alt sınır", BursKurallari.KriterHatasi([new BursKriteri { Id = "x", Ad = "GANO", Alan = BursAlani.Gano, Aktif = true, Kademeler = [new BursKademesi { Etiket = "Ters", EnAz = 3, EnCok = 2, Puan = 5 }] }]));
    }

    [Fact]
    public async Task Ogrenci_bilgilerini_ve_burslarini_kendisi_girer_ozel_alanlar_acik_riza_ister()
    {
        await Ogrenci(Emre);
        var ilk = await Getir("/api/v1/ogrenci/bilgiler");
        Assert.Empty(ilk.GetProperty("profil").EnumerateObject());
        Assert.Equal(0, ilk.GetProperty("burslar").GetArrayLength());
        Assert.Equal(HttpStatusCode.BadRequest, await KoyDurum("/api/v1/ogrenci/profil", new { dogumYeri = "Ankara", kanGrubu = "AB Rh+" }));
        Assert.Equal(HttpStatusCode.BadRequest, await KoyDurum("/api/v1/ogrenci/profil", new { dogumYeri = "Atlantis" }));
        var kayit = await Koy("/api/v1/ogrenci/profil", new { dogumYeri = "Ankara", aileIli = "Ankara", kanGrubu = "AB Rh+", haneGeliri = 12000, haneKisi = 4, riza = true });
        Assert.Equal("AB Rh+", Str(kayit.GetProperty("profil"), "kanGrubu"));
        Assert.NotNull(Str(kayit.GetProperty("profil"), "rizaZamani"));

        // Standart burs katalogdan gelir (adı ve türü öğrenci değiştiremez); diğerini öğrenci yazar.
        Assert.Equal(HttpStatusCode.BadRequest, await KoyDurum("/api/v1/ogrenci/burslar", new { burslar = new[] { new { standartId = "yok-boyle", aylikTutar = 100 } } }));
        Assert.Equal(HttpStatusCode.BadRequest, await KoyDurum("/api/v1/ogrenci/burslar", new { burslar = new[] { new { standartId = "kyk-burs", aylikTutar = 3000 }, new { standartId = "kyk-burs", aylikTutar = 3000 } } }));
        var burslar = (await Koy("/api/v1/ogrenci/burslar", new
        {
            burslar = new object[] { new { standartId = "kyk-kredi", aylikTutar = 3000, karsiliksiz = true }, new { kurum = "Konya Sanayi Odası", ad = "Mühendislik Bursu", aylikTutar = 1500 } },
        })).GetProperty("burslar").EnumerateArray().ToList();
        Assert.Equal("KYK Öğrenim Kredisi", Str(burslar[0], "ad"));
        Assert.False(burslar[0].GetProperty("karsiliksiz").GetBoolean());
        Assert.True(burslar[1].GetProperty("karsiliksiz").GetBoolean());
        Assert.False(burslar[1].TryGetProperty("standartId", out _));

        // Danışmanı görür ve burs puanı hesaplanır; başka roller bu uçları kullanamaz.
        await Danisman("d1");
        var emre = await Danisan(Emre);
        Assert.Equal("Ankara", Str(emre.GetProperty("profil"), "dogumYeri"));
        Assert.Equal(2, emre.GetProperty("burslar").GetArrayLength());
        Assert.True(emre.GetProperty("bursPuani").GetProperty("puan").GetInt32() > 0);
        Assert.Equal(HttpStatusCode.Forbidden, (await _http.GetAsync("/api/v1/ogrenci/bilgiler")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, await KoyDurum("/api/v1/ogrenci/profil", new { dogumYeri = "Konya" }));
    }

    [Fact]
    public async Task Beyan_bilgileri_yalnizca_danismana_acilir_vekil_bolum_baskani_ve_yonetici_goremez()
    {
        await Ogrenci(Onur);
        await Koy("/api/v1/ogrenci/profil", new { dogumYeri = "Konya", kanGrubu = "0 Rh+", riza = true });
        await Danisman("d3"); // Onur'a vekâleten bakıyor, aynı zamanda bölüm başkanı
        var onur = await Danisan(Onur);
        Assert.Equal("vekil", Str(onur, "iliski"));
        Assert.False(onur.TryGetProperty("profil", out _));
        Assert.False(onur.TryGetProperty("burslar", out _));
        Assert.False(onur.TryGetProperty("bursPuani", out _));
        Assert.All((await Getir("/api/v1/danisman/bolum-ogrencileri")).EnumerateArray(), o => Assert.False(o.TryGetProperty("profil", out _)));
        await Yonetici();
        Assert.All((await Getir("/api/v1/yonetim/ogrenciler")).EnumerateArray(), o => { Assert.False(o.TryGetProperty("profil", out _)); Assert.False(o.TryGetProperty("burslar", out _)); });
        await Ogrenci(Onur);
        Assert.False((await Getir("/api/v1/oturum")).GetProperty("ogrenci").TryGetProperty("profil", out _));
    }

    [Fact]
    public async Task Burs_kriterlerini_yalnizca_super_yonetici_degistirir_puanlar_yeni_kurala_gore_hesaplanir()
    {
        await Danisman("d1");
        Assert.Equal(80, (await Danisan(Canan)).GetProperty("bursPuani").GetProperty("puan").GetInt32());
        var kriterler = (await Getir("/api/v1/burs-kriterleri")).GetProperty("kriterler").Deserialize<List<BursKriteri>>(Application.Ortak.JsonAyarlari.Secenekler)!;
        Assert.Equal(HttpStatusCode.Forbidden, await KoyDurum("/api/v1/yonetim/burs-kriterleri", new { kriterler }));

        await Yonetici();
        Assert.Equal(HttpStatusCode.BadRequest, await KoyDurum("/api/v1/yonetim/burs-kriterleri", new { kriterler = kriterler.Select(k => k with { Aktif = false }) }));
        // Şehit/gazi yakınlığı 10 → 40 puan, barınma kriteri kapatılır.
        var yeni = kriterler.Select(k => k.Id == "sehit-gazi" ? k with { Kademeler = k.Kademeler.Select(x => x.Deger == "evet" ? x with { Puan = 40 } : x).ToList() }
            : k.Id == "barinma" ? k with { Aktif = false } : k).ToList();
        var yanit = await _http.PutAsync("/api/v1/yonetim/burs-kriterleri", JsonContent.Create(new { kriterler = yeni }, options: Application.Ortak.JsonAyarlari.Secenekler));
        Assert.Equal("Sistem Yöneticisi", Str(await Json(yanit), "guncelleyen"));

        await Danisman("d1");
        var puan = (await Danisan(Canan)).GetProperty("bursPuani");
        Assert.Equal((104m, 120m, 87), (puan.GetProperty("toplam").GetDecimal(), puan.GetProperty("tavan").GetDecimal(), puan.GetProperty("puan").GetInt32()));
    }

    [Fact]
    public async Task Danisman_degisince_notlar_yeni_danismana_gecer_ve_yazanin_adiyla_kalir()
    {
        const string not = "Sabah derslerine yetişemiyor; programı öğleden sonraya alındı.";
        await Danisman("d1");
        await Koy($"/api/v1/danisman/ogrenciler/{Ahmet}/not", new { metin = not });
        await Yonetici();
        await Gonder("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Ahmet }, hocaId = "d2", aciklama = "Danışman değişikliği talebi" });

        await Danisman("d2");
        var devralinan = (await Danisan(Ahmet)).GetProperty("danismanNotu");
        Assert.Equal(not, Str(devralinan, "metin"));
        Assert.Equal("Dr. Öğr. Üyesi Murat Demir", Str(devralinan, "yazan"));
        var gorusmeler = (await Getir($"/api/v1/danisman/gorusmeler?ogrenciNo={Ahmet}")).EnumerateArray().ToList();
        Assert.NotEmpty(gorusmeler);
        Assert.All(gorusmeler, g => Assert.Equal("Dr. Öğr. Üyesi Murat Demir", Str(g, "yazan")));

        // Yeni danışman kendi notunu yazınca eskisi silinmez, yazarının adıyla saklanır.
        var yeni = await Koy($"/api/v1/danisman/ogrenciler/{Ahmet}/not", new { metin = "İlk görüşme yapıldı." });
        Assert.Equal("Doç. Dr. Ayşe Yıldız", Str(yeni, "yazan"));
        var onceki = Assert.Single(yeni.GetProperty("oncekiler").EnumerateArray());
        Assert.Equal((not, "Dr. Öğr. Üyesi Murat Demir"), (Str(onceki, "metin"), Str(onceki, "yazan")));
        var bos = await Koy($"/api/v1/danisman/ogrenciler/{Ahmet}/not", new { metin = "" });
        Assert.Equal(1, bos.GetProperty("oncekiler").GetArrayLength()); // kendi notunu silse de öncekinin notu durur

        await Danisman("d1");
        Assert.DoesNotContain((await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray(), o => Str(o, "no") == Ahmet);
        Assert.Equal(HttpStatusCode.NotFound, await KoyDurum($"/api/v1/danisman/ogrenciler/{Ahmet}/not", new { metin = "x" }));
    }
}
