using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace OgrenciDanismanlik.Tests;

// Süreç senaryoları (arastirma/Surec Senaryolari.md) HTTP üzerinden: süper yönetici, vekâlet,
// bölüm başkanı ve tarafsızlık (D9), ÇAP danışmanı, kaydı kapanan öğrenci, danışman değişince
// işlerin devri, danışman değişikliği başvurusu, dosya erişimi. Frontend'deki
// src/test/surecler.test.tsx ve yonetim.test.tsx ile aynı senaryolar (şartname: mock.ts).
public class SurecTestleri : IDisposable
{
    private const string Merve = "2024030147";  // Makine, danışmanı d3 (aynı zamanda Makine bölüm başkanı)
    private const string Onur = "2023040158";   // Mekatronik, danışmanı d4 (izinde, vekili d3)
    private const string Zeynep = "2023010187"; // Bilgisayar (d1), ÇAP: Elektrik-Elektronik (d2)
    private const string Ahmet = "2023010112";
    private const string Elif = "2023010245";

    private readonly TestUygulamasi _uyg = new();
    private readonly HttpClient _http;

    public SurecTestleri() => _http = _uyg.CreateClient();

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
    private async Task<HttpStatusCode> Durum(Task<HttpResponseMessage> istek) => (await istek).StatusCode;

    private Task Giris(string rol, string kimlik) => Gonder("/api/v1/oturum/giris", new { rol, kimlik });
    private Task Yonetici() => Giris("yonetici", "y1");
    private Task Danisman(string id) => Giris("danisman", id);
    private Task Ogrenci(string no) => Giris("ogrenci", no);

    private static object CakisanDers(string? program = null) => new
    {
        formId = "cakisan-ders", ekler = Array.Empty<object>(), program,
        degerler = new { donem = "2026–2027 Güz", dersler = new[] { "MAK301 Termodinamik", "MAK305 Akışkanlar Mekaniği" }, gerekce = "İki dersin saatleri salı günü çakışıyor." },
    };

    private static string? Str(JsonElement e, string ad) => e.TryGetProperty(ad, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
    private static bool Yetki(JsonElement b) => b.GetProperty("kararYetkim").GetBoolean();
    private static string? AktifAdim(JsonElement b) => b.GetProperty("adimlar").EnumerateArray().FirstOrDefault(a => Str(a, "durum") is "bekliyor" or "iade") is { ValueKind: JsonValueKind.Object } a ? Str(a, "ad") : null;

    [Fact]
    public async Task Giris_secenekleri_yonetici_ve_bolum_baskanini_gosterir_formlar_ve_birimler_gelir()
    {
        var s = await Getir("/api/v1/oturum/demo-hesaplar");
        Assert.Equal("y1", s.GetProperty("yoneticiler")[0].GetProperty("id").GetString());
        var d3 = s.GetProperty("danismanlar").EnumerateArray().First(d => Str(d, "id") == "d3");
        Assert.True(d3.GetProperty("bolumBaskani").GetBoolean());
        Assert.DoesNotContain(s.GetProperty("danismanlar").EnumerateArray(), d => Str(d, "id") == "d6"); // danışmanlık yapmıyor

        var formlar = await Getir("/api/v1/formlar");
        Assert.Contains(formlar.EnumerateArray(), f => f.GetProperty("alanlar").EnumerateArray().Any(a => Str(a, "tur") == "uzunMetin"));
        var birimler = await Getir("/api/v1/birimler");
        Assert.Equal(["Teknoloji Fakültesi"], birimler.EnumerateArray().Where(b => b.GetProperty("aktif").GetBoolean()).Select(b => Str(b, "ad")));

        await Yonetici();
        var o = await Getir("/api/v1/oturum");
        Assert.Equal("yonetici", Str(o, "rol"));
        Assert.Equal("Sistem Yöneticisi", o.GetProperty("yonetici").GetProperty("ad").GetString());
    }

    [Fact]
    public async Task Yonetim_uclari_yalnizca_yoneticiye_acik_yonetici_ogrenci_verisi_gormez()
    {
        await Danisman("d1");
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.GetAsync("/api/v1/yonetim/hocalar")));
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.PostAsJsonAsync("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Elif }, hocaId = "d2", aciklama = "Yük dengeleme" })));
        await Yonetici();
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.GetAsync("/api/v1/talepler")));
        Assert.Equal(["danisman-degisikligi"], (await Getir("/api/v1/basvurular")).EnumerateArray().Select(b => Str(b, "formId")));
    }

    [Fact]
    public async Task Yeni_hoca_kaydedilir_ogrenci_atanir_yeni_danisman_gorur_eskisi_gormez()
    {
        await Yonetici();
        var hoca = new
        {
            unvan = "Doç. Dr.", ad = "Leyla", soyad = "Karaca", eposta = "leyla.karaca@selcuk.edu.tr", birimId = "teknoloji", bolumId = "bilgisayar",
            ofis = "B Blok 301", ofisSaatleri = new[] { new { gun = 2, bas = "10:00", bit = "12:00" } }, danismanlik = true, bolumBaskani = false,
        };
        var h = await Gonder("/api/v1/yonetim/hocalar", hoca);
        var id = Str(h, "id")!;
        Assert.Equal(0, h.GetProperty("danisanSayisi").GetInt32());
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PostAsJsonAsync("/api/v1/yonetim/hocalar", hoca))); // aynı e-posta
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PostAsJsonAsync("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Elif }, hocaId = id, aciklama = "" })));
        Assert.Equal(1, (await Gonder("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Elif }, hocaId = id, aciklama = "Yük dengeleme" })).GetProperty("guncellenen").GetInt32());
        // Danışanı olan hoca pasife alınamaz
        var pasif = await _http.PutAsJsonAsync($"/api/v1/yonetim/hocalar/{id}", new { hoca.unvan, hoca.ad, hoca.soyad, hoca.eposta, hoca.birimId, hoca.bolumId, hoca.ofis, hoca.ofisSaatleri, hoca.danismanlik, hoca.bolumBaskani, aktif = false });
        Assert.Equal(HttpStatusCode.BadRequest, pasif.StatusCode);

        var gecmis = await Getir($"/api/v1/yonetim/atama-gecmisi?ogrenciNo={Elif}");
        Assert.Equal("yonetici", Str(gecmis[0], "neden"));
        Assert.Equal("Yük dengeleme", Str(gecmis[0], "aciklama"));

        await Danisman(id);
        Assert.Equal([Elif], (await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray().Select(o => Str(o, "no")));
        await Danisman("d1");
        Assert.DoesNotContain((await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray(), o => Str(o, "no") == Elif);
    }

    [Fact]
    public async Task Vekil_danisman_isleri_yurutur_ama_notlara_erisemez()
    {
        await Danisman("d3");
        var o = await Getir("/api/v1/oturum");
        Assert.Equal(["d4"], o.GetProperty("gorevler").GetProperty("vekaletler").EnumerateArray().Select(v => Str(v, "asilId")));
        Assert.True(o.GetProperty("gorevler").GetProperty("bolumBaskani").GetBoolean());
        var onur = (await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray().First(x => Str(x, "no") == Onur);
        Assert.Equal("vekil", Str(onur, "iliski"));
        Assert.Equal("dondurmus", Str(onur, "statu"));
        Assert.False(onur.TryGetProperty("danismanNotu", out _));
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.PutAsJsonAsync($"/api/v1/danisman/ogrenciler/{Onur}/not", new { metin = "Not" })));
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.PostAsJsonAsync("/api/v1/danisman/gorusmeler",
            new { ogrenciNo = Onur, kanal = "yuz-yuze", kategoriId = "akademik", not = "Görüşüldü, plan yapıldı." })));

        await Ogrenci(Onur);
        Assert.Equal("d3", (await Getir("/api/v1/oturum")).GetProperty("vekilDanisman").GetProperty("id").GetString());
        // Randevu vekilin ofis saatlerinden
        Assert.Equal("d3", (await Getir("/api/v1/randevular/slotlar")).GetProperty("danisman").GetProperty("id").GetString());
    }

    [Fact]
    public async Task Bolum_baskani_kendi_onayladigi_dilekcenin_bolum_adimina_bakamaz_adim_yoneticiye_duser()
    {
        await Ogrenci(Merve);
        var no = Str(await Gonder("/api/v1/basvurular", CakisanDers()), "no");
        await Danisman("d3");
        Assert.Equal("danisman", Str(await Getir($"/api/v1/basvurular/{no}"), "kararSifati"));
        var sonra = await Gonder($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "" });
        Assert.Equal("Bölüm Başkanlığı", AktifAdim(sonra));
        Assert.False(Yetki(sonra));
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.PostAsJsonAsync($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "" })));

        await Yonetici();
        Assert.Equal("birim-adina", Str(await Getir($"/api/v1/basvurular/{no}"), "kararSifati"));
        var son = await Gonder($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "", kararNo = "2026/77" });
        Assert.Equal("onaylandi", Str(son, "durum"));
        Assert.StartsWith("Bölüm Başkanlığı (kaydeden: ", Str(son.GetProperty("adimlar")[1].GetProperty("karar"), "yazar"));
    }

    [Fact]
    public async Task Baska_danismanin_onayladigi_dilekce_bolum_baskaninin_listesine_duser()
    {
        await Yonetici();
        await Gonder("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Merve }, hocaId = "d5", aciklama = "Yük dengeleme" });
        await Ogrenci(Merve);
        var no = Str(await Gonder("/api/v1/basvurular", CakisanDers()), "no");
        await Danisman("d5");
        await Gonder($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "Uygun." });

        await Danisman("d3");
        var liste = await Getir("/api/v1/basvurular?durum=onayimda");
        Assert.Equal("bolum-baskani", Str(liste.EnumerateArray().First(b => Str(b, "no") == no), "kararSifati"));
        var son = await Gonder($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "" });
        Assert.Equal("onaylandi", Str(son, "durum"));
        Assert.StartsWith("Bölüm Başkanlığı (", Str(son.GetProperty("adimlar")[1].GetProperty("karar"), "yazar"));
    }

    [Fact]
    public async Task Bolum_baskani_bolumun_butun_ogrencilerini_ve_danismanlarini_gorur_baskasi_goremez()
    {
        // Merve'yi başka bölümden bir danışmana ver: başkanın danışanı değil ama bölümünün öğrencisi.
        await Yonetici();
        await Gonder("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Merve }, hocaId = "d5", aciklama = "Yük dengeleme" });
        await Danisman("d3");
        Assert.DoesNotContain((await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray(), o => Str(o, "no") == Merve);
        var liste = (await Getir("/api/v1/danisman/bolum-ogrencileri")).EnumerateArray().ToList();
        Assert.All(liste, o => Assert.Equal("Makine Mühendisliği", Str(o, "bolum")));
        var merve = liste.Single(o => Str(o, "no") == Merve);
        Assert.Equal("d5", Str(merve, "danismanId"));
        Assert.False(string.IsNullOrEmpty(Str(merve, "danismanAd")));
        // Yalnız kimlik ve danışman: akademik durum ve iletişim bilgisi dönmez.
        Assert.False(merve.TryGetProperty("gano", out _));
        Assert.False(merve.TryGetProperty("eposta", out _));

        await Danisman("d1");
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.GetAsync("/api/v1/danisman/bolum-ogrencileri")));
        await Yonetici();
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.GetAsync("/api/v1/danisman/bolum-ogrencileri")));
        await Ogrenci(Merve);
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.GetAsync("/api/v1/danisman/bolum-ogrencileri")));
    }

    [Fact]
    public async Task Cap_programiyla_ilgili_dilekce_o_programin_danismanina_gider()
    {
        await Ogrenci(Zeynep);
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PostAsJsonAsync("/api/v1/basvurular", CakisanDers("Makine Mühendisliği"))));
        var b = await Gonder("/api/v1/basvurular", CakisanDers("Elektrik-Elektronik Mühendisliği"));
        Assert.Equal("d2", Str(b, "danismanId"));
        var no = Str(b, "no");

        await Danisman("d2");
        Assert.Equal("cap", Str((await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray().First(o => Str(o, "no") == Zeynep), "iliski"));
        Assert.True(Yetki(await Getir($"/api/v1/basvurular/{no}")));
        await Danisman("d1");
        Assert.False(Yetki(await Getir($"/api/v1/basvurular/{no}")));
    }

    [Fact]
    public async Task Kaydi_kapanan_ogrencinin_acik_isleri_kapanir_yeni_basvuru_veremez()
    {
        await Ogrenci(Ahmet);
        var acik = (await Getir("/api/v1/basvurular?durum=acik")).EnumerateArray().Select(b => Str(b, "no")).ToList();
        Assert.NotEmpty(acik);

        await Yonetici();
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PutAsJsonAsync($"/api/v1/yonetim/ogrenciler/{Ahmet}/statu", new { statu = "mezun", aciklama = "" })));
        Assert.Equal("mezun", Str(await Koy($"/api/v1/yonetim/ogrenciler/{Ahmet}/statu", new { statu = "mezun", aciklama = "Mezuniyet kararı 2026/12" }), "statu"));

        await Ogrenci(Ahmet);
        var sonra = await Getir("/api/v1/basvurular");
        foreach (var no in acik) Assert.Equal("geri-cekildi", Str(sonra.EnumerateArray().First(b => Str(b, "no") == no), "durum"));
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.PostAsJsonAsync("/api/v1/basvurular", CakisanDers())));
        Assert.Empty((await Getir("/api/v1/talepler?durum=acik")).EnumerateArray());

        await Danisman("d1");
        Assert.DoesNotContain((await Getir("/api/v1/danisman/ogrenciler")).EnumerateArray(), o => Str(o, "no") == Ahmet);
    }

    [Fact]
    public async Task Danisman_degisince_acik_dilekceler_yeni_danismana_gecer_randevular_iptal_olur()
    {
        await Ogrenci(Elif);
        var gelecek = (await Getir("/api/v1/randevular")).EnumerateArray().Where(r => r.GetProperty("bas").GetDateTimeOffset() > DateTimeOffset.UtcNow).Select(r => Str(r, "id")).ToList();
        Assert.NotEmpty(gelecek);
        var no = Str(await Gonder("/api/v1/basvurular", CakisanDers()), "no");

        await Yonetici();
        await Gonder("/api/v1/yonetim/danisman-atama", new { ogrenciNolar = new[] { Elif }, hocaId = "d2", aciklama = "Danışman yurt dışı görevine gitti" });

        await Ogrenci(Elif);
        var randevular = (await Getir("/api/v1/randevular")).EnumerateArray().Select(r => Str(r, "id")).ToList();
        Assert.DoesNotContain(randevular, gelecek.Contains);
        var bildirim = (await Getir("/api/v1/bildirimler")).EnumerateArray().First(x => Str(x, "baslik") == "Danışmanın değişti");
        Assert.Contains("randevun iptal edildi", Str(bildirim, "metin"));
        Assert.Equal("d2", (await Getir("/api/v1/oturum")).GetProperty("danisman").GetProperty("id").GetString());

        await Danisman("d2");
        var devralinan = await Getir($"/api/v1/basvurular/{no}");
        Assert.Equal("d2", Str(devralinan, "danismanId"));
        Assert.True(Yetki(devralinan));
        await Danisman("d1");
        Assert.Equal(HttpStatusCode.NotFound, await Durum(_http.GetAsync($"/api/v1/basvurular/{no}")));
    }

    [Fact]
    public async Task Danisman_degisikligi_basvurusu_gizlidir_son_onayda_atama_degisir()
    {
        await Danisman("d1");
        Assert.DoesNotContain((await Getir("/api/v1/basvurular")).EnumerateArray(), b => Str(b, "formId") == "danisman-degisikligi");

        await Yonetici();
        var b = (await Getir("/api/v1/basvurular")).EnumerateArray().First();
        var no = Str(b, "no");
        Assert.Equal(Ahmet, b.GetProperty("ogrenci").GetProperty("no").GetString());
        await Gonder($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "" }); // bölüm başkanlığı (başkan yok → yönetici)
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PostAsJsonAsync($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "" })));
        var son = await Gonder($"/api/v1/basvurular/{no}/karar", new { karar = "onayla", not = "", yeniDanismanId = "d2" });
        Assert.Equal("onaylandi", Str(son, "durum"));
        var kayit = (await Getir($"/api/v1/yonetim/atama-gecmisi?ogrenciNo={Ahmet}"))[0];
        Assert.Equal("danisman-degisikligi", Str(kayit, "neden"));
        Assert.Equal(no, Str(kayit, "basvuruNo"));
        Assert.Equal("d2", Str((await Getir("/api/v1/yonetim/ogrenciler")).EnumerateArray().First(o => Str(o, "no") == Ahmet), "danismanId"));

        await Danisman("d1");
        var bildirimler = (await Getir("/api/v1/bildirimler")).EnumerateArray().ToList();
        var degisti = bildirimler.First(x => Str(x, "baslik") == "Danışmanlık ataması değişti");
        Assert.DoesNotContain("ofis saatlerine", Str(degisti, "metin")); // gerekçe eski danışmana gösterilmez
    }

    [Fact]
    public async Task Ek_danisman_ve_vekalet_yonetimden_guncellenir()
    {
        await Yonetici();
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PutAsJsonAsync($"/api/v1/yonetim/ogrenciler/{Elif}/ek-danismanlar",
            new { ekDanismanlar = new[] { new { tur = "yandal", program = "Makine", danismanId = "d1" } } }))); // ana danışmanı olamaz
        var o = await Koy($"/api/v1/yonetim/ogrenciler/{Elif}/ek-danismanlar", new { ekDanismanlar = new[] { new { tur = "yandal", program = "Makine Mühendisliği", danismanId = "d3" } } });
        Assert.Equal("yandal", Str(o.GetProperty("ekDanismanlar")[0], "tur"));

        var hocalar = await Getir("/api/v1/yonetim/hocalar");
        var d1 = hocalar.EnumerateArray().First(h => Str(h, "id") == "d1");
        var bugun = DateOnly.FromDateTime(DateTime.Today);
        var govde = JsonSerializer.Deserialize<Dictionary<string, object?>>(d1.GetRawText())!;
        govde["vekalet"] = new { vekilId = "d2", bas = bugun.ToString("yyyy-MM-dd"), bit = bugun.AddDays(10).ToString("yyyy-MM-dd"), neden = "Yurt dışı görevlendirme" };
        var guncel = await Koy("/api/v1/yonetim/hocalar/d1", govde);
        Assert.Equal("d2", Str(guncel.GetProperty("vekalet"), "vekilId"));
        // vekalet alanı hiç gönderilmezse değişmez, null gönderilirse kaldırılır
        govde.Remove("vekalet");
        Assert.True((await Koy("/api/v1/yonetim/hocalar/d1", govde)).TryGetProperty("vekalet", out _));
        govde["vekalet"] = null;
        Assert.False((await Koy("/api/v1/yonetim/hocalar/d1", govde)).TryGetProperty("vekalet", out _));
    }

    [Fact]
    public async Task Dosya_yuklenir_basvuruya_eklenir_yalnizca_erisimi_olan_indirir()
    {
        await Ogrenci(Elif);
        using var form = new MultipartFormDataContent();
        var pdf = new ByteArrayContent("%PDF-1.4 deneme"u8.ToArray());
        pdf.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form.Add(pdf, "dosya", "rapor.pdf");
        var dosya = await Json(await _http.PostAsync("/api/v1/dosyalar", form));
        var dosyaId = Str(dosya, "id");
        Assert.Equal(64, Str(dosya, "sha256")!.Length);

        using var kotu = new MultipartFormDataContent();
        var exe = new ByteArrayContent([1, 2, 3]);
        exe.Headers.ContentType = new MediaTypeHeaderValue("application/x-msdownload");
        kotu.Add(exe, "dosya", "virus.exe");
        Assert.Equal(HttpStatusCode.BadRequest, (await _http.PostAsync("/api/v1/dosyalar", kotu)).StatusCode);

        var basvuru = new
        {
            formId = "mazeret-sinavi", ekler = new[] { new { ekId = "mazeret-belgesi", dosyaId } },
            degerler = new { dersler = new[] { "BİL305 İşletim Sistemleri" }, mazeretBitis = DateTime.Today.AddDays(-1).ToString("yyyy-MM-dd"), mazeret = "Hastanede yattım; rapor ekte." },
        };
        var b = await Gonder("/api/v1/basvurular", basvuru);
        Assert.Equal("onayda", Str(b, "durum"));
        Assert.True(b.TryGetProperty("sonTarih", out _));

        await Danisman("d1");
        var indir = await _http.GetAsync($"/api/v1/dosyalar/{dosyaId}");
        Assert.Equal(HttpStatusCode.OK, indir.StatusCode);
        Assert.Equal("application/pdf", indir.Content.Headers.ContentType!.MediaType);
        // Demo eki (tohumdaki PDF) de indirilebilir
        Assert.Equal(HttpStatusCode.OK, (await _http.GetAsync("/api/v1/dosyalar/demo-1")).StatusCode);

        await Ogrenci(Ahmet);
        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync($"/api/v1/dosyalar/{dosyaId}")).StatusCode);
    }

    [Fact]
    public async Task Iade_edilen_basvuru_duzeltilip_yeniden_gonderilir_ve_geri_cekilir()
    {
        await Ogrenci(Elif);
        var iade = (await Getir("/api/v1/basvurular?durum=duzeltme")).EnumerateArray().First();
        var no = Str(iade, "no");
        var degerler = JsonSerializer.Deserialize<Dictionary<string, object>>(iade.GetProperty("degerler").GetRawText())!;
        degerler["metin"] = "Yurt dışı yaz okulu için 2 adet İngilizce ıslak imzalı transkript istiyorum.";
        var guncel = await Koy($"/api/v1/basvurular/{no}", new { degerler, ekler = Array.Empty<object>() });
        Assert.Equal("onayda", Str(guncel, "durum"));
        Assert.Equal("geri-cekildi", Str(await Gonder($"/api/v1/basvurular/{no}/geri-cek", new { }), "durum"));
        Assert.Equal(HttpStatusCode.BadRequest, await Durum(_http.PostAsJsonAsync($"/api/v1/basvurular/{no}/geri-cek", new { })));
    }

    [Fact]
    public async Task Gorusme_notu_ve_danisman_notu_yalnizca_danismana_acik()
    {
        await Danisman("d1");
        var g = await Gonder("/api/v1/danisman/gorusmeler", new { ogrenciNo = Elif, kanal = "telefon", kategoriId = "akademik", not = "Ders planı konuşuldu.", yonlendirmeBirim = "Kariyer Planlama Merkezi" });
        Assert.Equal("bekliyor", Str(g.GetProperty("yonlendirme"), "durum"));
        var guncel = await Json(await _http.PatchAsJsonAsync($"/api/v1/danisman/gorusmeler/{Str(g, "id")}", new { yonlendirmeSonuc = "Atölyeye katıldı." }));
        Assert.Equal("sonuclandi", Str(guncel.GetProperty("yonlendirme"), "durum"));
        Assert.Equal("Not", Str(await Koy($"/api/v1/danisman/ogrenciler/{Elif}/not", new { metin = " Not " }), "metin"));
        Assert.Equal(HttpStatusCode.NoContent, (await _http.PutAsJsonAsync($"/api/v1/danisman/ogrenciler/{Elif}/not", new { metin = "" })).StatusCode);

        await Ogrenci(Elif);
        Assert.Equal(HttpStatusCode.Forbidden, await Durum(_http.GetAsync("/api/v1/danisman/gorusmeler")));
    }

    [Fact]
    public async Task Bildirimler_kisiye_ozel_okundu_isaretlenir()
    {
        await Yonetici();
        var liste = await Getir("/api/v1/bildirimler");
        Assert.Contains(liste.EnumerateArray(), b => !b.GetProperty("okundu").GetBoolean());
        Assert.Equal(HttpStatusCode.NoContent, (await _http.PostAsJsonAsync("/api/v1/bildirimler/okundu", new { })).StatusCode);
        Assert.All((await Getir("/api/v1/bildirimler")).EnumerateArray(), b => Assert.True(b.GetProperty("okundu").GetBoolean()));
        await Ogrenci(Elif);
        Assert.DoesNotContain((await Getir("/api/v1/bildirimler")).EnumerateArray(), b => Str(b, "baslik") == "Yeni danışman değişikliği talebi");
    }
}
