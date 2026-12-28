using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Infrastructure.Tohum;
using OgrenciDanismanlik.Infrastructure.Veritabani;

namespace OgrenciDanismanlik.Tests;

// Uygulamanın tamamını (gerçek Program.cs, EF Core, SQLite, çerez oturumu) bellekte
// ayağa kaldırıp HTTP üzerinden test eder. Her test kendi geçici veritabanını kullanır.
public sealed class TestUygulamasi(Action<IWebHostBuilder>? ek = null) : WebApplicationFactory<Program>
{
    private readonly string _dosya = Path.Combine(Path.GetTempPath(), $"odm-test-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder b)
    {
        b.UseEnvironment("Development");
        b.UseSetting("ConnectionStrings:Veritabani", $"Data Source={_dosya}");
        b.UseSetting("Demo:Etkin", "true");
        b.UseSetting("Isletim:ArkaplanEtkin", "false"); // zamanlanmış işler testte elle çağrılır
        ek?.Invoke(b);
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        Microsoft.Data.Sqlite.SqliteConnection.ClearAllPools();
        try { File.Delete(_dosya); } catch (IOException) { /* test geçici dosyası; önemli değil */ }
    }
}

public class ApiTestleri : IDisposable
{
    private readonly TestUygulamasi _uyg = new();
    private readonly HttpClient _http;

    public ApiTestleri() => _http = _uyg.CreateClient(); // çerezleri otomatik taşır

    public void Dispose()
    {
        _http.Dispose();
        _uyg.Dispose();
        GC.SuppressFinalize(this);
    }

    private async Task<JsonElement> Json(HttpResponseMessage y) => (await y.Content.ReadFromJsonAsync<JsonElement>())!;
    private async Task<JsonElement> Getir(string yol) => await Json(await _http.GetAsync(yol));
    private Task<HttpResponseMessage> Gonder(string yol, object govde) => _http.PostAsJsonAsync(yol, govde);

    private async Task Danisman()
    {
        (await Gonder("/api/v1/oturum/giris", new { rol = "danisman", kimlik = "d1" })).EnsureSuccessStatusCode();
    }

    private async Task Ogrenci(string no = "2023010245")
    {
        (await Gonder("/api/v1/oturum/giris", new { rol = "ogrenci", kimlik = no })).EnsureSuccessStatusCode();
    }

    private static object GecerliTalep(string kategori = "staj") => new
    {
        kategoriId = kategori, baslik = "Staj SGK girişi", aciklama = "Kabul yazım hazır, SGK girişi için ne yapmalıyım?",
        oncelik = "yuksek", iletisim = "sistem", gizli = false, ekler = Array.Empty<object>(),
    };

    [Fact]
    public async Task Giris_yokken_oturum_401_giris_ve_cikis_calisir()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _http.GetAsync("/api/v1/oturum")).StatusCode);
        var hesaplar = await Getir("/api/v1/oturum/demo-hesaplar");
        Assert.Equal("2023010245", hesaplar.GetProperty("ogrenciler")[0].GetProperty("no").GetString());
        Assert.Equal("d1", hesaplar.GetProperty("danismanlar")[0].GetProperty("id").GetString());

        Assert.Equal(HttpStatusCode.Unauthorized, (await Gonder("/api/v1/oturum/giris", new { rol = "ogrenci", kimlik = "yok" })).StatusCode);
        await Ogrenci("2023010112");
        Assert.Equal("Ahmet Yılmaz", (await Getir("/api/v1/oturum")).GetProperty("ogrenci").GetProperty("ad").GetString());

        Assert.Equal(HttpStatusCode.NoContent, (await _http.PostAsync("/api/v1/oturum/cikis", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _http.GetAsync("/api/v1/oturum")).StatusCode);
    }

    [Fact]
    public async Task Ogrenci_girisi_ve_katalog_gelir()
    {
        await Ogrenci();
        var o = await Getir("/api/v1/oturum");
        Assert.Equal("ogrenci", o.GetProperty("rol").GetString());
        Assert.Equal("Elif Kaya", o.GetProperty("ogrenci").GetProperty("ad").GetString());
        Assert.Equal("10:00", o.GetProperty("danisman").GetProperty("ofisSaatleri")[0].GetProperty("bas").GetString());

        var k = await Getir("/api/v1/kategoriler");
        Assert.Equal(18, k.GetArrayLength());
    }

    [Fact]
    public async Task Enumlar_kebab_case_yazilir()
    {
        await Ogrenci();
        var t = await Getir("/api/v1/talepler/DNS-2026-00041");
        Assert.Equal("yanit-bekleniyor", t.GetProperty("durum").GetString());
    }

    [Fact]
    public async Task Talep_olusturulur_201_ve_location_doner()
    {
        await Ogrenci();
        var y = await Gonder("/api/v1/talepler", GecerliTalep());
        Assert.Equal(HttpStatusCode.Created, y.StatusCode);
        var t = await Json(y);
        Assert.Equal("DNS-2026-00046", t.GetProperty("id").GetString());
        Assert.Equal("/api/v1/talepler/DNS-2026-00046", y.Headers.Location!.AbsolutePath);
        Assert.Equal("Bölüm Staj Komisyonu", t.GetProperty("atananBirim").GetString());
    }

    [Fact]
    public async Task Gecersiz_girdi_turkce_alan_hatalariyla_problemdetails_doner()
    {
        await Ogrenci();
        var y = await Gonder("/api/v1/talepler", new { kategoriId = "staj", baslik = "kıs", aciklama = "kısa" });
        Assert.Equal(HttpStatusCode.BadRequest, y.StatusCode);
        Assert.Equal("application/problem+json", y.Content.Headers.ContentType!.MediaType);
        var p = await Json(y);
        Assert.Equal("Başlık en az 5 karakter olmalı.", p.GetProperty("errors").GetProperty("Baslik")[0].GetString());
    }

    [Fact]
    public async Task Ogrenci_baskasinin_talebini_goremez()
    {
        await Ogrenci();
        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync("/api/v1/talepler/DNS-2026-00043")).StatusCode);
    }

    [Fact]
    public async Task Gizli_talep_danisman_kuyrugunda_gorunmez()
    {
        await Ogrenci();
        var gizli = await Json(await Gonder("/api/v1/talepler", GecerliTalep("psikolojik")));
        var id = gizli.GetProperty("id").GetString();

        await Danisman();
        var kuyruk = await Getir("/api/v1/talepler");
        Assert.DoesNotContain(kuyruk.EnumerateArray(), t => t.GetProperty("id").GetString() == id);
        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync($"/api/v1/talepler/{id}")).StatusCode);
    }

    [Fact]
    public async Task Ayni_slota_ikinci_randevu_409_doner()
    {
        await Ogrenci();
        var slotlar = await Getir("/api/v1/randevular/slotlar?gunSayisi=10");
        var bas = slotlar.GetProperty("gunler").EnumerateArray().SelectMany(g => g.GetProperty("slotlar").EnumerateArray())
            .First(s => !s.GetProperty("dolu").GetBoolean()).GetProperty("bas").GetString();
        var govde = new { bas, kategoriId = "ders-kaydi", tur = "yuzyuze", not = "" };

        Assert.Equal(HttpStatusCode.Created, (await Gonder("/api/v1/randevular", govde)).StatusCode);
        var ikinci = await Gonder("/api/v1/randevular", govde);
        Assert.Equal(HttpStatusCode.Conflict, ikinci.StatusCode);
        Assert.Contains("az önce doldu", (await Json(ikinci)).GetProperty("detail").GetString());
    }

    [Fact]
    public async Task Rol_yetkileri_uygulanir()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _http.GetAsync("/api/v1/talepler")).StatusCode);
        await Ogrenci();
        Assert.Equal(HttpStatusCode.Forbidden, (await _http.GetAsync("/api/v1/danisman/ogrenciler")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Gonder("/api/v1/talepler/DNS-2026-00041/yonlendir", new { birim = "Bölüm Başkanlığı" })).StatusCode);

        await Danisman();
        Assert.Equal(HttpStatusCode.OK, (await _http.GetAsync("/api/v1/danisman/ogrenciler")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Gonder("/api/v1/talepler", GecerliTalep())).StatusCode);
    }

    [Fact]
    public async Task Tanimsiz_api_adresi_json_404_doner()
    {
        var y = await _http.GetAsync("/api/v1/boyle-bir-sey-yok");
        Assert.Equal(HttpStatusCode.NotFound, y.StatusCode);
        Assert.Equal("application/problem+json", y.Content.Headers.ContentType!.MediaType);
    }

    [Fact]
    public async Task Kategoriler_resmi_baglantilari_sirasiyla_doner()
    {
        var k = await Getir("/api/v1/kategoriler");
        var degisim = k.EnumerateArray().First(x => x.GetProperty("id").GetString() == "degisim");
        var baglantilar = degisim.GetProperty("baglantilar").EnumerateArray().Select(b => b.GetProperty("ad").GetString()).ToList();
        Assert.Equal(["Erasmus+", "Farabi Değişim Programı", "Mevlana Değişim Programı", "Uluslararası İlişkiler Koordinatörlüğü"], baglantilar);
        Assert.StartsWith("https://selcuk.edu.tr/", degisim.GetProperty("baglantilar")[0].GetProperty("url").GetString());
    }

    [Fact]
    public async Task Katalog_tohumu_eksik_baglantiyi_tamamlar_elle_degisikligi_ezmez()
    {
        await Getir("/api/v1/kategoriler"); // uygulama ayağa kalksın, tohum yazılsın
        using var kapsam = _uyg.Services.CreateScope();
        var db = kapsam.ServiceProvider.GetRequiredService<UygulamaDbContext>();

        // Eski sürümü taklit et: bir kategorinin bağlantıları yok, diğerinde yönetici özel bağlantı girmiş
        var burs = await db.Kategoriler.FirstAsync(x => x.Id == "burs");
        burs.Baglantilar.Clear();
        var staj = await db.Kategoriler.FirstAsync(x => x.Id == "staj");
        staj.Baglantilar.Clear();
        staj.Baglantilar.Add(new Baglanti { Sira = 0, Ad = "Fakülte staj sayfası", Url = "https://ornek.edu.tr/staj" });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        await TohumVerisi.KatalogYukle(db);
        db.ChangeTracker.Clear();

        Assert.Equal(4, (await db.Kategoriler.FirstAsync(x => x.Id == "burs")).Baglantilar.Count);
        Assert.Equal(["Fakülte staj sayfası"], (await db.Kategoriler.FirstAsync(x => x.Id == "staj")).Baglantilar.Select(b => b.Ad));
    }
}
