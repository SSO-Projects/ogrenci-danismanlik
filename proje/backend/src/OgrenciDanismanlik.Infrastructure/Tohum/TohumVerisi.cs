using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;
using OgrenciDanismanlik.Infrastructure.Veritabani;

namespace OgrenciDanismanlik.Infrastructure.Tohum;

// Boş veritabanına ilk veriyi yazar.
//  - Katalog (kategoriler.json, sss.json): üretimde de gerekir. Frontend'deki
//    src/data/*.ts dosyalarından `npm run katalog:aktar` ile üretilir (elle düzenlenmez).
//  - Demo verisi (kurgusal öğrenci/danışman/talep/randevu): yalnızca Demo:Etkin=true iken.
// Demo talepleri doğrudan tablo satırı olarak değil, Talep varlığının kendi metotlarıyla
// oluşturulur; böylece tohum verisi de iş kurallarından geçer.
public static class TohumVerisi
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static async Task KatalogYukle(UygulamaDbContext db, CancellationToken ct = default)
    {
        var kaynak = Oku<List<Kategori>>("kategoriler.json");
        foreach (var k in kaynak)
            for (var i = 0; i < k.Baglantilar.Count; i++) k.Baglantilar[i].Sira = i;

        var mevcut = await db.Kategoriler.ToListAsync(ct);
        if (mevcut.Count == 0)
        {
            db.Kategoriler.AddRange(kaynak);
            db.Sss.AddRange(Oku<List<Sss>>("sss.json"));
        }
        else
        {
            // Eski sürümle kurulmuş veritabanı: yalnızca EKSİK olanı tamamla (bağlantısı hiç
            // olmayan kategoriye bağlantı ekle). Yönetici elle bir şey değiştirdiyse ezilmez.
            foreach (var m in mevcut.Where(m => m.Baglantilar.Count == 0))
                if (kaynak.Find(k => k.Id == m.Id) is { Baglantilar.Count: > 0 } k)
                    m.Baglantilar.AddRange(k.Baglantilar);
        }
        await db.SaveChangesAsync(ct);
    }

    private static T Oku<T>(string ad)
    {
        var asm = typeof(TohumVerisi).Assembly;
        using var akis = asm.GetManifestResourceStream($"OgrenciDanismanlik.Infrastructure.Tohum.{ad}")
            ?? throw new InvalidOperationException($"Tohum dosyası bulunamadı: {ad}");
        return JsonSerializer.Deserialize<T>(akis, Json)!;
    }

    public static async Task DemoYukle(UygulamaDbContext db, TimeZoneInfo dilim, DateTimeOffset simdi, CancellationToken ct = default)
    {
        if (await db.Ogrenciler.AnyAsync(ct)) return;
        var kategoriler = await db.Kategoriler.ToDictionaryAsync(k => k.Id, ct);

        var danisman = new Danisman
        {
            Id = "d1",
            Ad = "Dr. Öğr. Üyesi Murat Demir",
            Bolum = "Bilgisayar Mühendisliği",
            Ofis = "Mühendislik Fakültesi B Blok, Oda 214",
            Eposta = "murat.demir@universite.edu.tr",
            OfisSaatleri =
            [
                new() { Gun = 1, Bas = new(10, 0), Bit = new(12, 0) },
                new() { Gun = 3, Bas = new(14, 0), Bit = new(16, 20) },
                new() { Gun = 4, Bas = new(9, 20), Bit = new(11, 20) },
            ],
        };
        db.Danismanlar.Add(danisman);

        Ogrenci O(string no, string ad, decimal gano, int akts, int basarisiz, int devamsizlik, int sonGorusme) => new()
        {
            No = no, Ad = ad, Bolum = "Bilgisayar Mühendisliği", Sinif = 3, Gano = gano, Akts = akts,
            BasarisizDers = basarisiz, DevamsizlikUyari = devamsizlik, SonGorusmeGun = sonGorusme,
            DanismanId = danisman.Id, Eposta = $"{Ascii(ad)}@ogr.universite.edu.tr",
        };
        var ogr = new[]
        {
            O("2023010245", "Elif Kaya", 2.84m, 128, 0, 0, 21),
            O("2023010112", "Ahmet Yılmaz", 1.78m, 96, 3, 2, 120),
            O("2023010187", "Zeynep Arslan", 3.41m, 132, 0, 0, 40),
            O("2023010203", "Mehmet Öztürk", 2.21m, 110, 2, 1, 65),
            O("2023010221", "Ayşe Çelik", 2.95m, 126, 0, 1, 15),
            O("2023010256", "Burak Şahin", 1.95m, 102, 1, 3, 95),
            O("2023010270", "Selin Aydın", 3.12m, 130, 0, 0, 200),
            O("2023010284", "Emre Koç", 2.48m, 118, 1, 0, 30),
            O("2023010299", "Deniz Kurt", 2.05m, 108, 2, 2, 50),
            O("2023010305", "Canan Polat", 3.67m, 134, 0, 0, 10),
        }.ToDictionary(o => o.No);
        db.Ogrenciler.AddRange(ogr.Values);

        var yil = TimeZoneInfo.ConvertTime(simdi, dilim).Year;
        DateTimeOffset Once(double saat) => simdi.AddHours(-saat);
        Talep T(int sira, string no, string kat, string baslik, string aciklama, double saatOnce, Oncelik oncelik = Oncelik.Normal) =>
            Talep.Olustur(TalepKurallari.TalepNo(yil, sira), ogr[no], kategoriler[kat], baslik, aciklama, oncelik,
                IletisimTercihi.Sistem, false, [], Once(saatOnce), dilim);
        var d = danisman.Ad;

        var t41 = T(41, "2023010245", "ders-kaydi", "Veri Tabanı Sistemleri dersinin kontenjanı doldu",
            "BİL301 Veri Tabanı Sistemleri dersi zorunlu ama kontenjan dolduğu için seçemiyorum. Bu dönem almazsam staj takvimim kayıyor.", 30);
        t41.DurumGuncelle(TalepDurumu.Inceleniyor, d, "Danışman talebi incelemeye aldı.", Once(26));
        t41.MesajEkle(MesajYazari.Danisman, d, "Kontenjan artırımı için bölüm başkanlığına yazacağım. Staj takviminin bu dersle bağlantısını birkaç cümleyle açıklar mısın? Talebe eklerim.", Once(20));
        t41.DurumGuncelle(TalepDurumu.YanitBekleniyor, d, "Öğrenciden ek bilgi istendi.", Once(20));

        var t38 = T(38, "2023010245", "staj", "Yaz stajı için SGK giriş işlemi",
            "Staj kabul yazımı aldım, 1 Temmuz'da başlıyorum. SGK girişimin yapılması için başka ne yapmam gerekiyor?", 54);
        t38.MesajEkle(MesajYazari.Danisman, d, "Talebini staj komisyonuna ilettim, SGK girişini onlar yapacak.", Once(40));
        t38.Yonlendir("Bölüm Staj Komisyonu", d, Once(40));

        var t22 = T(22, "2023010245", "belge", "İngilizce onaylı transkript",
            "Yaz okulu başvurusu için 2 adet İngilizce onaylı transkripte ihtiyacım var.", 240);
        t22.MesajEkle(MesajYazari.Birim, "Öğrenci İşleri", "İki adet onaylı transkriptin hazır. Kimliğinle bankodan teslim alabilirsin.", Once(200));
        t22.DurumGuncelle(TalepDurumu.Cozuldu, "Öğrenci İşleri", "Belgeler hazırlandı, Öğrenci İşleri bankosundan teslim alınabilir.", Once(200));

        var t44 = T(44, "2023010112", "akademik", "Üç dersten kaldım, bu dönemi nasıl planlamalıyım?",
            "Geçen dönem üç dersten kaldım ve ortalamam 2'nin altına düştü. Bu dönem hangi dersleri almam gerektiğini bilmiyorum.", 5, Oncelik.Yuksek);

        var t36 = T(36, "2023010256", "devamsizlik", "Rapor yükledim ama devamsızlıktan kaldım görünüyor",
            "Mart ayında 10 günlük raporum vardı, OBS'de hâlâ devamsızlıktan kaldı yazıyor.", 90);
        t36.DurumGuncelle(TalepDurumu.Inceleniyor, d, "Danışman talebi incelemeye aldı.", Once(70));

        var t43 = T(43, "2023010299", "not-itiraz", "Fizik II final notuma itiraz",
            "FİZ102 finalinde 3. sorunun puanı toplama eklenmemiş gibi görünüyor.", 20);
        var t45 = T(45, "2023010203", "ders-kaydi", "Üst sınıftan ders alabilir miyim?",
            "Bu dönem ders yüküm az, 4. sınıftan bir seçmeli almak istiyorum.", 2);

        var t30 = T(30, "2023010270", "degisim", "Erasmus öğrenim anlaşması imzası",
            "Öğrenim anlaşmamın bölüm koordinatörü tarafından imzalanması gerekiyor.", 150);
        t30.MesajEkle(MesajYazari.Danisman, d, "Anlaşman imzalandı, Dış İlişkiler Ofisi'ne iletildi.", Once(120));
        t30.DurumGuncelle(TalepDurumu.Cozuldu, d, "Anlaşma imzalandı.", Once(120));

        db.Talepler.AddRange(t41, t38, t22, t44, t36, t43, t45, t30);
        db.TalepSayaclari.Add(new TalepSayaci { Yil = yil, SonSira = 45 });

        // Yaklaşan günlerdeki ilk slotlardan birkaçı dolu olsun
        var slotlar = SlotUretici.Uret(danisman.OfisSaatleri, simdi, dilim, 10, new HashSet<DateTimeOffset>())
            .SelectMany(g => g.Slotlar).ToList();
        (int Idx, string No, string Konu, string Not, GorusmeTuru Tur)[] randevular =
        [
            (1, "2023010112", "akademik", "Ders planlaması", GorusmeTuru.Yuzyuze),
            (3, "2023010245", "ders-kaydi", "Kontenjan sorunu hakkında görüşme", GorusmeTuru.Cevrimici),
            (4, "2023010256", "devamsizlik", "", GorusmeTuru.Yuzyuze),
            (8, "2023010299", "not-itiraz", "", GorusmeTuru.Cevrimici),
        ];
        foreach (var r in randevular.Where(r => r.Idx < slotlar.Count))
            db.Randevular.Add(Randevu.Olustur(danisman, ogr[r.No], slotlar[r.Idx].Bas, r.Konu, r.Not, r.Tur, Once(12)));

        db.Duyurular.AddRange(
            new Duyuru { Id = "n1", Tur = DuyuruTuru.Takvim, Tarih = simdi.AddDays(3), Baslik = "Ekle-bırak haftası başlıyor", Ozet = "Ders ekleme ve bırakma işlemleri danışman onayıyla yapılabilir." },
            new Duyuru { Id = "n2", Tur = DuyuruTuru.Takvim, Tarih = simdi.AddDays(12), Baslik = "Muafiyet başvurularının son günü", Ozet = "Yeni kayıtlı ve yatay geçişle gelen öğrenciler için." },
            new Duyuru { Id = "n3", Tur = DuyuruTuru.Takvim, Tarih = simdi.AddDays(26), Baslik = "Ara sınav haftası", Ozet = "Sınav programı bölüm sayfalarında ilan edilecek." },
            new Duyuru { Id = "n4", Tur = DuyuruTuru.Duyuru, Tarih = Once(30), Baslik = "Danışman ofis saatleri güncellendi", Ozet = "Randevu sayfasından yeni saatleri görebilirsin." },
            new Duyuru { Id = "n5", Tur = DuyuruTuru.Duyuru, Tarih = Once(72), Baslik = "Sınav kaygısı atölyesi — PDR Merkezi", Ozet = "Ücretsiz, ön kayıtlı, 20 kişilik gruplarla." },
            new Duyuru { Id = "n6", Tur = DuyuruTuru.Duyuru, Tarih = Once(120), Baslik = "Kısmi zamanlı çalışma başvuruları açıldı", Ozet = "Başvurular SKS üzerinden dönem sonuna kadar." });

        await db.SaveChangesAsync(ct);
    }

    private static string Ascii(string ad) => new(ad.ToLowerInvariant().Replace(' ', '.')
        .Select(c => c switch { 'ç' => 'c', 'ğ' => 'g', 'ı' => 'i', 'ö' => 'o', 'ş' => 's', 'ü' => 'u', _ => c }).ToArray());
}
