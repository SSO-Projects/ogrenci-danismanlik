using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Danismanlik;

// Danışmanın tuttuğu görüşme kaydı. Yalnızca asıl ve program danışmanı görür; öğrenciye ve
// vekil danışmana gösterilmez. Danışman değişince yeni danışmana geçer.
public sealed class Gorusme
{
    public string Id { get; set; } = "";
    public string OgrenciNo { get; set; } = "";
    public string OgrenciAd { get; set; } = "";
    public DateTimeOffset Tarih { get; set; }
    public GorusmeKanali Kanal { get; set; }
    public string KategoriId { get; set; } = "";
    public string Not { get; set; } = "";
    public string Kararlar { get; set; } = "";
    public string? TakipTarihi { get; set; } // "YYYY-MM-DD" ya da ISO zaman (arayüz ikisini de okur)
    public bool? TakipTamam { get; set; }
    public Yonlendirme? Yonlendirme { get; set; }
    public string? RandevuId { get; set; }
    public string Yazan { get; set; } = "";

    // Tamamlanmamış takip ve sonucu gelmemiş yönlendirme sayısı (danışan listesindeki "takip" sütunu)
    public int AcikTakipSayisi => (TakipTarihi is not null && TakipTamam != true ? 1 : 0) + (Yonlendirme?.Durum == YonlendirmeDurumu.Bekliyor ? 1 : 0);
}

public sealed record Yonlendirme(string Birim, YonlendirmeDurumu Durum, string? Sonuc = null);

// Danışmanın öğrenci hakkındaki kalıcı notu; öğrenciye hiçbir uçta dönmez.
public sealed class DanismanNotu
{
    public string OgrenciNo { get; set; } = "";
    public string Metin { get; set; } = "";
    public DateTimeOffset Guncelleme { get; set; }
    // Notu son kaydeden danışman. Danışman değişince not yeni danışmana geçer; yeni danışman
    // notu değiştirirse önceki danışmanın metni adıyla Oncekiler'de saklanır (silinmez).
    public string? Yazan { get; set; }
    public List<EskiNot> Oncekiler { get; set; } = [];
}

public sealed record EskiNot(string Metin, DateTimeOffset Guncelleme, string Yazan);

// Danışman atama geçmişi (denetim kaydı). Silinmez, düzenlenmez.
public sealed class AtamaKaydi
{
    public string Id { get; set; } = "";
    public DateTimeOffset Zaman { get; set; }
    public string OgrenciNo { get; set; } = "";
    public string OgrenciAd { get; set; } = "";
    public string? EskiDanismanId { get; set; }
    public string? EskiDanismanAd { get; set; }
    public string YeniDanismanId { get; set; } = "";
    public string YeniDanismanAd { get; set; } = "";
    public AtamaNedeni Neden { get; set; }
    public string Aciklama { get; set; } = "";
    public string Yapan { get; set; } = "";
    public string? BasvuruNo { get; set; }
}

// Uygulama içi bildirim. Alici: "ogrenci:<no>" | "danisman:<hocaId>" | "yonetici:<id>" | "yonetici:*".
public sealed class Bildirim
{
    public string Id { get; set; } = "";
    public string Alici { get; set; } = "";
    public DateTimeOffset Zaman { get; set; }
    public string Baslik { get; set; } = "";
    public string Metin { get; set; } = "";
    public string? Baglanti { get; set; }
    public bool Okundu { get; set; }
    // E-posta kopyası: bildirimle aynı işlemde yazılır, arka plan işi gönderir (bildirim varsa e-posta kaybolmaz).
    public EpostaDurumu Eposta { get; set; }
    public int EpostaDeneme { get; set; }
    public DateTimeOffset? EpostaSonraki { get; set; }
}

// Yüklenen dosya. İçerik ayrı tabloda (listelemede taşınmasın). Dosyayı yalnızca yükleyen
// başvuruya ekleyebilir; görebilenler: yükleyen ve başvuruya erişimi olanlar.
public sealed class Dosya
{
    public string Id { get; set; } = "";
    public string Ad { get; set; } = "";
    public long Boyut { get; set; }
    public string Tur { get; set; } = "";
    public string Sha256 { get; set; } = "";
    public DateTimeOffset Yukleme { get; set; }
    public string Yukleyen { get; set; } = "";
}

public sealed class DosyaIcerigi
{
    public string DosyaId { get; set; } = "";
    public byte[] Icerik { get; set; } = [];
}

// Genel sayaç (ör. "basvuru-2026"): eşzamanlı iki kayıt aynı numarayı almasın diye SonSira
// iyimser eşzamanlılık belirtecidir.
public sealed class Sayac
{
    public string Ad { get; set; } = "";
    public int SonSira { get; set; }
}
