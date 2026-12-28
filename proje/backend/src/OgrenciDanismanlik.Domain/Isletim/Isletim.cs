namespace OgrenciDanismanlik.Domain.Isletim;

// Öğrenci API'siyle yapılan bir eşitlemenin sonucu (yönetim ekranında listelenir).
public sealed class EsitlemeKaydi
{
    public string Id { get; set; } = "";
    public DateTimeOffset Baslangic { get; set; }
    public DateTimeOffset Bitis { get; set; }
    public bool Basarili { get; set; }
    public string Tetikleyen { get; set; } = "";
    public EsitlemeOzeti Ozet { get; set; } = new();
    public string? Hata { get; set; }
}

public sealed record EsitlemeOzeti
{
    public int Ogrenci { get; init; }
    public int Danisman { get; init; }
    public int YeniOgrenci { get; init; }
    public int GuncellenenOgrenci { get; init; }
    public int YeniDanisman { get; init; }
    public int DanismaniDegisen { get; init; }
    public int StatusuDegisen { get; init; }
    public IReadOnlyList<string> Uyarilar { get; init; } = [];
}

// KVKK: danışman ve yöneticinin kişisel veriye erişimi ve yaptığı işlemler.
public sealed class ErisimKaydi
{
    public long Id { get; set; }
    public DateTimeOffset Zaman { get; set; }
    public string KullaniciId { get; set; } = "";
    public string KullaniciAd { get; set; } = "";
    public string KullaniciRol { get; set; } = "";
    public string Islem { get; set; } = "";
    public string? OgrenciNo { get; set; }
    public string? Nesne { get; set; } // talep, başvuru, dosya… numarası
    public string? Ip { get; set; }
}

// Aynı hatırlatmanın iki kez gönderilmesini önler (ör. "talep-gecikti:DNS-2026-00041:…").
public sealed class GonderilenHatirlatma
{
    public string Anahtar { get; set; } = "";
    public DateTimeOffset Zaman { get; set; }
}

// Sisteme henüz girmeyen birimin (PDR, Öğrenci Hakları…) talep bildirimlerini aldığı adres.
public sealed class BirimIletisim
{
    public string Birim { get; set; } = "";
    public string Eposta { get; set; } = "";
}
