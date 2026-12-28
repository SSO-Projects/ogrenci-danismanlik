using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OgrenciDanismanlik.Application.Servisler;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Tests;

// Canlı kullanım için eklenenler: TekSifre hesap eşleşmesi, öğrenci API'si eşitlemesi, e-posta
// kuyruğu, hatırlatmalar, erişim kayıtları, içerik yönetimi, talep ekleri, güvenlik.
public sealed class NihaiSurumTestleri : IDisposable
{
    private const string Elif = "2023010245";
    private const string Ahmet = "2023010112";

    private sealed class SahteKaynak : IKurumKaynagi
    {
        public KaynakVerisi? Veri { get; set; }
        public Task<KaynakVerisi> Oku(CancellationToken ct) => Veri is { } v ? Task.FromResult(v) : throw new HttpRequestException("ulaşılamıyor");
    }

    private sealed class SahtePosta : IEpostaGonderici
    {
        public List<EpostaIletisi> Giden { get; } = [];
        public bool Bozuk { get; set; }
        public Task Gonder(EpostaIletisi i, CancellationToken ct)
        {
            if (Bozuk) throw new InvalidOperationException("sunucu yok");
            Giden.Add(i);
            return Task.CompletedTask;
        }
    }

    private readonly SahteKaynak _kaynak = new();
    private readonly SahtePosta _posta = new();
    private readonly TestUygulamasi _uyg;
    private readonly HttpClient _http;

    public NihaiSurumTestleri()
    {
        _uyg = new TestUygulamasi(b =>
        {
            b.UseSetting("KurumApi:Adres", "http://kaynak.test");
            b.UseSetting("Eposta:Etkin", "true");
            b.UseSetting("Eposta:SiteAdresi", "https://danismanlik.test/");
            b.ConfigureTestServices(s =>
            {
                s.AddScoped<IKurumKaynagi>(_ => _kaynak);
                s.AddScoped<IEpostaGonderici>(_ => _posta);
            });
        });
        _http = _uyg.CreateClient();
    }

    public void Dispose() { _http.Dispose(); _uyg.Dispose(); }

    private static async Task<JsonElement> Json(HttpResponseMessage y)
    {
        Assert.True(y.IsSuccessStatusCode, $"{(int)y.StatusCode}: {await y.Content.ReadAsStringAsync()}");
        return y.StatusCode == HttpStatusCode.NoContent ? default : await y.Content.ReadFromJsonAsync<JsonElement>();
    }
    private async Task<JsonElement> Getir(string yol) => await Json(await _http.GetAsync("/api/v1" + yol));
    private async Task<JsonElement> Gonder(string yol, object? g = null) => await Json(await _http.PostAsJsonAsync("/api/v1" + yol, g ?? new { }));
    private Task Giris(string rol, string kimlik) => Gonder("/oturum/giris", new { rol, kimlik });

    private async Task<T> Servisle<TS, T>(Func<TS, Task<T>> isi) where TS : notnull
    {
        await using var k = _uyg.Services.CreateAsyncScope();
        return await isi(k.ServiceProvider.GetRequiredService<TS>());
    }
    private Task<T> Db<T>(Func<IUygulamaVeritabani, Task<T>> isi) => Servisle(isi);

    private async Task<string> Yukle(string ad, string tur, byte[] icerik)
    {
        using var form = new MultipartFormDataContent();
        var d = new ByteArrayContent(icerik);
        d.Headers.ContentType = new MediaTypeHeaderValue(tur);
        form.Add(d, "dosya", ad);
        return (await Json(await _http.PostAsync("/api/v1/dosyalar", form))).GetProperty("id").GetString()!;
    }

    private static object Talep(string kategori, object[]? ekler = null, string iletisim = "eposta") => new
    {
        kategoriId = kategori, baslik = "Gizli kalması gereken başlık", aciklama = "Durumumu burada ayrıntısıyla anlatıyorum.",
        oncelik = "normal", iletisim, gizli = false, ekler = ekler ?? [],
    };

    // ---------- TekSifre ----------
    private static TekSifreKisisi Kisi(string sub, string? eposta = null, bool dogrulandi = true, string? no = null, params string[] roller) =>
        new(sub, "Deneme Kişi", eposta, dogrulandi, no, null, roller);
    private Task<EslesmeSonucu> Esle(TekSifreKisisi k) => Servisle<HesapServisi, EslesmeSonucu>(s => s.Eslestir(k, default));

    [Fact]
    public async Task TekSifre_ogrenciyi_numarayla_hocayi_dogrulanmis_epostayla_eslestirir()
    {
        var o = await Esle(Kisi("sub-elif", no: Elif, roller: "Ogrenci"));
        Assert.Equal((Rol.Ogrenci, Elif), (o.Giris!.Rol, o.Giris.OgrenciNo));

        var eposta = await Db(db => db.Hocalar.Where(h => h.Id == "d1").Select(h => h.Eposta).FirstAsync());
        Assert.Equal("kayit_yok", (await Esle(Kisi("sub-sahte", eposta, dogrulandi: false, roller: "AkademikPersonel"))).RetKodu);
        Assert.Equal("d1", (await Esle(Kisi("sub-murat", eposta, roller: "AkademikPersonel"))).Giris!.DanismanId);
        // E-posta sonradan değişse de aynı sub aynı kişidir; aynı e-postayla başka hesap giremez.
        Assert.Equal("d1", (await Esle(Kisi("sub-murat", "baska@selcuk.edu.tr", roller: "AkademikPersonel"))).Giris!.DanismanId);
        Assert.Equal("hesap_cakismasi", (await Esle(Kisi("sub-baska", eposta, roller: "AkademikPersonel"))).RetKodu);
        Assert.Equal("hesap_cakismasi", (await Esle(Kisi("sub-baska2", no: Elif, roller: "Ogrenci"))).RetKodu);
    }

    [Fact]
    public async Task TekSifre_kaydi_olmayani_ve_yalniz_sistem_yoneticisini_almaz()
    {
        Assert.Equal("kayit_yok", (await Esle(Kisi("s1", no: "999999999", roller: "Ogrenci"))).RetKodu);
        Assert.Equal("kayit_yok", (await Esle(Kisi("s2", "x@selcuk.edu.tr", roller: "SistemYoneticisi"))).RetKodu);
        Assert.Equal(0, await Db(db => db.Hesaplar.CountAsync()));
    }

    [Fact]
    public async Task Yonetici_rolu_kalkinca_yetki_de_kalkar_iki_gorevli_kisi_gorev_degistirir()
    {
        var eposta = await Db(db => db.Hocalar.Where(h => h.Id == "d1").Select(h => h.Eposta).FirstAsync());
        Assert.Equal(Rol.Danisman, (await Esle(Kisi("m", eposta, true, null, "AkademikPersonel", HesapServisi.YoneticiRolu))).Giris!.Rol);
        var y = await Servisle<HesapServisi, GirisBilgisi>(s => s.GorevDegistir("m", Rol.Yonetici, default));
        Assert.Equal(Rol.Yonetici, y.Rol);
        // Son görev hatırlanır; rol TekSifre'de kaldırılınca yalnızca danışmanlık kalır.
        Assert.Equal(Rol.Yonetici, (await Esle(Kisi("m", eposta, true, null, "AkademikPersonel", HesapServisi.YoneticiRolu))).Giris!.Rol);
        Assert.Equal(Rol.Danisman, (await Esle(Kisi("m", eposta, roller: "AkademikPersonel"))).Giris!.Rol);
        await Assert.ThrowsAsync<YetkiHatasi>(() => Servisle<HesapServisi, GirisBilgisi>(s => s.GorevDegistir("m", Rol.Yonetici, default)));
    }

    [Fact]
    public async Task Pasife_alinan_danismanin_acik_oturumu_duser()
    {
        await Giris("danisman", "d1");
        await Getir("/danisman/ogrenciler");
        await Db(async db => { (await db.Hocalar.FirstAsync(h => h.Id == "d1")).Aktif = false; return await db.SaveChangesAsync(default); });
        Assert.Equal(HttpStatusCode.Unauthorized, (await _http.GetAsync("/api/v1/danisman/ogrenciler")).StatusCode);
    }

    [Theory]
    [InlineData("true", "x")]  // demo açık
    [InlineData("false", "")]  // giriş yolu yok
    public void Canli_ortam_guvensiz_ayarla_acilmaz(string demo, string istemci)
    {
        using var uyg = new TestUygulamasi(b =>
        {
            b.UseEnvironment("Production");
            b.UseSetting("Demo:Etkin", demo);
            b.UseSetting("TekSifre:ClientId", istemci);
            b.UseSetting("TekSifre:ClientSecret", "test");
            b.UseSetting("TekSifre:Authority", "https://teksifre.test");
            b.UseSetting("Isletim:AnahtarKlasoru", Path.Combine(Path.GetTempPath(), "odm-test-anahtar"));
        });
        Assert.Throws<InvalidOperationException>(() => uyg.CreateClient());
    }

    // ---------- Eşitleme ----------
    private static KaynakVerisi Kaynak(string danisman = "yeni.hoca@selcuk.edu.tr", string durum = "OKUYOR", int ogrenci = 3) => new(
        [new("Bilgisayar Mühendisliği", "yeni.hoca@selcuk.edu.tr")],
        [new("Dr. Öğr. Üyesi Ayşe Nur Demir", "yeni.hoca@selcuk.edu.tr", "Bilgisayar Mühendisliği", ogrenci), new("Doç. Dr. Can Ak", "can.ak@selcuk.edu.tr", "Bilgisayar Mühendisliği", 0), new("Prof. Dr. Epostasız Hoca", null, "Bilgisayar Mühendisliği", 4)],
        Enumerable.Range(1, ogrenci).Select(i => new KaynakOgrenci($"24100000{i}", "Ali", $"Öğrenci {i}", "Bilgisayar Mühendisliği", 2, 3.10m, 90.0m, durum, danisman)).ToList());

    private Task<Application.Sozlesme.EsitlemeKaydiDto> Esitle() => Servisle<EsitlemeServisi, Application.Sozlesme.EsitlemeKaydiDto>(s => s.Calistir("Test", default));

    [Fact]
    public async Task Esitleme_hocayi_ve_ogrenciyi_ekler_eksik_alanlari_uydurmaz()
    {
        _kaynak.Veri = Kaynak();
        var k = await Esitle();
        Assert.True(k.Basarili, k.Hata);
        Assert.Equal((3, 2), (k.Ozet.YeniOgrenci, k.Ozet.YeniDanisman));
        Assert.Contains(k.Ozet.Uyarilar, u => u.Contains("Epostasız"));

        var h = await Db(db => db.Hocalar.AsNoTracking().FirstAsync(x => x.Eposta == "yeni.hoca@selcuk.edu.tr"));
        Assert.Equal(("Dr. Öğr. Üyesi", "Ayşe Nur", "Demir", true), (h.Unvan, h.Ad, h.Soyad, h.BolumBaskani));
        // Bölümde tek başkan: demo verisindeki başkanlık yeni başkana geçti.
        Assert.Equal(1, await Db(db => db.Hocalar.CountAsync(x => x.BolumBaskani && x.BolumId == h.BolumId)));

        await Giris("danisman", h.Id);
        var o = (await Getir("/danisman/ogrenciler"))[0];
        Assert.False(o.TryGetProperty("basarisizDers", out _));
        Assert.False(o.TryGetProperty("dersKaydi", out _));
        Assert.False(o.TryGetProperty("sonGorusmeGun", out _));
        Assert.Equal("OKUYOR", o.GetProperty("obisDurumu").GetString());

        var tekrar = await Esitle();
        Assert.Equal((0, 0, 0), (tekrar.Ozet.YeniOgrenci, tekrar.Ozet.GuncellenenOgrenci, tekrar.Ozet.DanismaniDegisen));
    }

    [Fact]
    public async Task Esitleme_yerel_atamayi_ezmez_kaynak_degisince_uygular()
    {
        _kaynak.Veri = Kaynak();
        await Esitle();
        await Giris("yonetici", "y1");
        await Gonder("/yonetim/danisman-atama", new { ogrenciNolar = new[] { "241000001" }, hocaId = "d1", aciklama = "Danışman değişikliği" });
        var k = await Esitle();
        Assert.Equal(0, k.Ozet.DanismaniDegisen);
        Assert.Contains(k.Ozet.Uyarilar, u => u.Contains("burada değiştirildi"));
        Assert.Equal("d1", await Db(db => db.Ogrenciler.Where(o => o.No == "241000001").Select(o => o.DanismanId).FirstAsync()));

        _kaynak.Veri = Kaynak("can.ak@selcuk.edu.tr");
        Assert.Equal(3, (await Esitle()).Ozet.DanismaniDegisen);
        Assert.Equal(AtamaNedeni.Obis, await Db(db => db.AtamaKayitlari.Where(a => a.OgrenciNo == "241000001").OrderByDescending(a => a.Zaman).Select(a => a.Neden).FirstAsync()));
    }

    [Fact]
    public async Task Esitleme_statuyu_isler_anlami_belirsiz_durumu_degistirmez()
    {
        _kaynak.Veri = Kaynak();
        await Esitle();
        _kaynak.Veri = Kaynak(durum: "KAYIT DONDURMA");
        Assert.Equal(3, (await Esitle()).Ozet.StatusuDegisen);
        _kaynak.Veri = Kaynak(durum: "ÖĞRENCİLİK HAKKI YOK");
        var k = await Esitle();
        Assert.Equal(0, k.Ozet.StatusuDegisen);
        Assert.Contains(k.Ozet.Uyarilar, u => u.Contains("ÖĞRENCİLİK HAKKI YOK"));
        Assert.Equal(OgrenciStatusu.Dondurmus, await Db(db => db.Ogrenciler.Where(o => o.No == "241000001").Select(o => o.Statu).FirstAsync()));
    }

    [Fact]
    public async Task Esitleme_hata_ya_da_yarim_yanitta_hicbir_seyi_degistirmez()
    {
        _kaynak.Veri = Kaynak(ogrenci: 8);
        await Esitle();
        _kaynak.Veri = null; // sunucuya ulaşılamıyor
        Assert.False((await Esitle()).Basarili);
        _kaynak.Veri = Kaynak("can.ak@selcuk.edu.tr", ogrenci: 2); // 8 yerine 2 öğrenci
        var k = await Esitle();
        Assert.False(k.Basarili);
        Assert.Equal(0, await Db(db => db.AtamaKayitlari.CountAsync(a => a.Neden == AtamaNedeni.Obis)));

        await Giris("yonetici", "y1");
        var d = await Getir("/yonetim/esitleme");
        Assert.Equal(3, d.GetProperty("kayitlar").GetArrayLength());
        await Giris("danisman", "d1");
        Assert.Equal(HttpStatusCode.Forbidden, (await _http.GetAsync("/api/v1/yonetim/esitleme")).StatusCode);
    }

    // ---------- E-posta ve hatırlatma ----------
    private Task<int> Postala() => Servisle<EpostaKuyrugu, int>(s => s.Isle(default));

    [Fact]
    public async Task Gizli_talep_danismana_degil_birime_iceriksiz_haber_verilir()
    {
        await Giris("yonetici", "y1");
        var pdr = (await Getir("/kategoriler")).EnumerateArray().First(k => k.TryGetProperty("gizli", out var g) && g.GetBoolean());
        Assert.False(pdr.GetProperty("birimBagli").GetBoolean());
        var birim = pdr.GetProperty("birim").GetString();
        Assert.Equal(HttpStatusCode.BadRequest, (await _http.PutAsJsonAsync("/api/v1/yonetim/birim-iletisim", new { birim, eposta = "x@selcuk.edu.tr.ornek.com" })).StatusCode);
        await Json(await _http.PutAsJsonAsync("/api/v1/yonetim/birim-iletisim", new { birim, eposta = "pdr@selcuk.edu.tr" }));

        await Giris("ogrenci", Elif);
        await Gonder("/talepler", Talep(pdr.GetProperty("id").GetString()!));
        await Postala();
        var ileti = Assert.Single(_posta.Giden);
        Assert.Equal("pdr@selcuk.edu.tr", ileti.Alici);
        Assert.Contains(Elif, ileti.Metin);
        Assert.DoesNotContain("Gizli kalması gereken", ileti.Metin + ileti.Konu);
        Assert.DoesNotContain("ayrıntısıyla", ileti.Metin);
    }

    [Theory]
    [InlineData("eposta", 1)]
    [InlineData("sistem", 0)] // öğrenci yalnızca sistem bildirimi istedi
    public async Task Talep_yaniti_iletisim_tercihine_gore_epostalanir(string tercih, int beklenen)
    {
        await Giris("ogrenci", Elif);
        var id = (await Gonder("/talepler", Talep("staj", iletisim: tercih))).GetProperty("id").GetString();
        await Postala();
        Assert.Single(_posta.Giden); // danışmana
        _posta.Giden.Clear();
        await Giris("danisman", "d1");
        await Gonder($"/talepler/{id}/mesajlar", new { metin = "Belgeni getir." });
        await Postala();
        Assert.Equal(beklenen, _posta.Giden.Count);
        if (beklenen == 1) Assert.Contains($"https://danismanlik.test/talepler/{id}", _posta.Giden[0].Metin);
        await Giris("ogrenci", Elif);
        Assert.Contains((await Getir("/bildirimler")).EnumerateArray(), x => x.GetProperty("baslik").GetString() == "Danışmanın yanıt yazdı");
    }

    [Fact]
    public async Task Gonderilemeyen_eposta_kaybolmaz_sonra_yeniden_denenir()
    {
        _posta.Bozuk = true;
        await Giris("ogrenci", Elif);
        await Gonder("/talepler", Talep("staj"));
        Assert.Equal(0, await Postala());
        _posta.Bozuk = false;
        Assert.Equal(0, await Postala()); // bekleme süresi dolmadı
        await Db(async db => { foreach (var x in await db.Bildirimler.Where(x => x.Eposta == EpostaDurumu.Bekliyor).ToListAsync()) x.EpostaSonraki = null; return await db.SaveChangesAsync(default); });
        Assert.Equal(1, await Postala());
        Assert.Equal(0, await Postala()); // ikinci kez gitmez
    }

    [Fact]
    public async Task Hatirlatmalar_bir_kez_gonderilir()
    {
        await Giris("ogrenci", Elif);
        var id = (await Gonder("/talepler", Talep("staj"))).GetProperty("id").GetString()!;
        await Db(db => db.Talepler.Where(t => t.Id == id).ExecuteUpdateAsync(u => u.SetProperty(t => t.SlaBitis, DateTimeOffset.UtcNow.AddHours(-1))));
        Assert.True(await Servisle<HatirlatmaServisi, int>(s => s.Calistir(default)) >= 1);
        Assert.Equal(0, await Servisle<HatirlatmaServisi, int>(s => s.Calistir(default)));
        await Giris("danisman", "d1");
        Assert.Contains((await Getir("/bildirimler")).EnumerateArray(), x => x.GetProperty("baslik").GetString() == "Talebin yanıt süresi geçti");
    }

    // ---------- Danışman ----------
    [Fact]
    public async Task Davet_yalniz_kendi_danisanina_gider_ofis_saati_guncellenir()
    {
        await Giris("danisman", "d1");
        Assert.Equal(HttpStatusCode.NotFound, (await _http.PostAsJsonAsync("/api/v1/danisman/ogrenciler/davet", new { ogrenciNolar = new[] { "2024030147" } })).StatusCode);
        Assert.Equal(1, (await Gonder("/danisman/ogrenciler/davet", new { ogrenciNolar = new[] { Ahmet, Ahmet } })).GetProperty("gonderilen").GetInt32());
        Assert.Equal(HttpStatusCode.BadRequest, (await _http.PutAsJsonAsync("/api/v1/danisman/ofis", new { ofis = "B-214", ofisSaatleri = Array.Empty<object>() })).StatusCode);
        await Json(await _http.PutAsJsonAsync("/api/v1/danisman/ofis", new { ofis = "B-214", ofisSaatleri = new[] { new { gun = 2, bas = "09:00", bit = "11:00" } } }));
        await Giris("ogrenci", Ahmet);
        Assert.Equal("B-214", (await Getir("/oturum")).GetProperty("danisman").GetProperty("ofis").GetString());
        Assert.Contains((await Getir("/bildirimler")).EnumerateArray(), x => x.GetProperty("baslik").GetString() == "Danışmanın seni görüşmeye çağırıyor");
    }

    // ---------- Ekler ----------
    [Fact]
    public async Task Talep_eki_gercek_dosyadir_baskasinin_dosyasi_eklenemez_gizli_ek_danismana_kapali()
    {
        var pdf = "%PDF-1.4 deneme"u8.ToArray();
        await Giris("ogrenci", Ahmet);
        var baskasinin = await Yukle("a.pdf", "application/pdf", pdf);
        await Giris("ogrenci", Elif);
        Assert.Equal(HttpStatusCode.BadRequest, (await _http.PostAsJsonAsync("/api/v1/talepler", Talep("staj", [new { ad = "a.pdf", boyut = 1, dosyaId = baskasinin }]))).StatusCode);
        await Assert.ThrowsAnyAsync<Exception>(() => Yukle("sahte.pdf", "application/pdf", [0x4D, 0x5A, 1, 2]));

        var id = await Yukle("belge.pdf", "application/pdf", pdf);
        var t = await Gonder("/talepler", Talep("staj", [new { ad = "baska-ad.exe", boyut = 1, dosyaId = id }]));
        Assert.Equal("belge.pdf", t.GetProperty("ekler")[0].GetProperty("ad").GetString());
        var pdr = (await Getir("/kategoriler")).EnumerateArray().First(k => k.TryGetProperty("gizli", out var g) && g.GetBoolean()).GetProperty("id").GetString()!;
        var gizliEk = await Yukle("rapor.pdf", "application/pdf", pdf);
        await Gonder("/talepler", Talep(pdr, [new { ad = "rapor.pdf", boyut = 1, dosyaId = gizliEk }]));

        await Giris("danisman", "d1");
        Assert.Equal(HttpStatusCode.OK, (await _http.GetAsync($"/api/v1/dosyalar/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync($"/api/v1/dosyalar/{gizliEk}")).StatusCode);
        await Giris("danisman", "d3");
        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync($"/api/v1/dosyalar/{id}")).StatusCode);
    }

    // ---------- İçerik, denetim, güvenlik ----------
    [Fact]
    public async Task Yonetici_duyuru_sss_ve_konu_yonetir_digerleri_yazamaz()
    {
        await Giris("danisman", "d1");
        var duyuru = new { tur = "duyuru", tarih = DateTimeOffset.UtcNow, baslik = "Bayram tatili", ozet = "Ofisler kapalı." };
        Assert.Equal(HttpStatusCode.Forbidden, (await _http.PostAsJsonAsync("/api/v1/yonetim/duyurular", duyuru)).StatusCode);
        await Giris("yonetici", "y1");
        var id = (await Gonder("/yonetim/duyurular", duyuru)).GetProperty("id").GetString();
        Assert.Contains((await Getir("/duyurular")).EnumerateArray(), x => x.GetProperty("id").GetString() == id);
        Assert.Equal(HttpStatusCode.NoContent, (await _http.DeleteAsync($"/api/v1/yonetim/duyurular/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await _http.PostAsJsonAsync("/api/v1/yonetim/sss", new { kategoriId = "yok", soru = "Soru nedir?", cevap = "Cevap budur." })).StatusCode);
        await Gonder("/yonetim/sss", new { kategoriId = "staj", soru = "Soru nedir?", cevap = "Cevap budur." });
        Assert.Equal(7, (await Json(await _http.PutAsJsonAsync("/api/v1/yonetim/kategoriler/staj", new { slaGun = 7, ozet = "Staj işlemleri" }))).GetProperty("slaGun").GetInt32());
        Assert.Equal(HttpStatusCode.BadRequest, (await _http.PutAsJsonAsync("/api/v1/yonetim/kategoriler/staj", new { slaGun = 0, ozet = "Staj işlemleri" })).StatusCode);
    }

    [Fact]
    public async Task Erisim_kaydi_danismanin_okumasini_yazar_ogrencininkini_yazmaz()
    {
        await Giris("ogrenci", Elif);
        var id = (await Gonder("/talepler", Talep("staj"))).GetProperty("id").GetString();
        await Getir($"/talepler/{id}");
        Assert.Equal(0, await Db(db => db.ErisimKayitlari.CountAsync()));
        await Giris("danisman", "d1");
        await Getir($"/talepler/{id}");
        await Getir($"/talepler/{id}"); // 10 dakika içinde tekrar yazılmaz
        await Giris("yonetici", "y1");
        var k = Assert.Single((await Getir($"/yonetim/erisim-kayitlari?ogrenciNo={Elif}")).EnumerateArray());
        Assert.Equal((id, "danisman"), (k.GetProperty("nesne").GetString(), k.GetProperty("kullaniciRol").GetString()));
    }

    [Fact]
    public async Task Guvenlik_basliklari_ve_saglik()
    {
        var y = await _http.GetAsync("/api/v1/oturum/giris-ayarlari");
        Assert.Equal("nosniff", y.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Contains("frame-ancestors 'none'", y.Headers.GetValues("Content-Security-Policy").Single());
        Assert.True(y.Headers.CacheControl!.NoStore);
        Assert.False((await Json(y)).GetProperty("sso").GetBoolean());
        Assert.Equal(HttpStatusCode.OK, (await _http.GetAsync("/saglik")).StatusCode);
    }

    [Fact]
    public void Unvan_ve_ad_ayrilir()
    {
        Assert.Equal(("Dr. Öğr. Üyesi", "Ayşe Nur", "Demir"), YonetimKurallari.AdiAyir("Dr. Öğr. Üyesi  Ayşe Nur Demir"));
        Assert.Equal(("Arş. Gör. Dr.", "Ali", "Can"), YonetimKurallari.AdiAyir("Arş. Gör. Dr. Ali Can"));
        Assert.Equal(("", "Ali", "Can"), YonetimKurallari.AdiAyir("Ali Can"));
    }
}
