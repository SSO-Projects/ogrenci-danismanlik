using System.ComponentModel.DataAnnotations;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Sozlesme;

// API sözleşmesi. Her kayıt, frontend/src/domain/tipler.ts içindeki aynı adlı TypeScript
// tipinin C# karşılığıdır. JSON camelCase yazıldığı için alan adları birebir eşleşir.
// Bir alan eklenirken İKİ dosya birlikte güncellenmelidir.
// Doğrulama nitelikleri kurucu parametresine yazılır ([property: ...] değil): MVC record
// doğrulamasını parametre üzerinden okur, özellikteki niteliği görürse istisna fırlatır.

// ---------- Katalog ----------
public sealed record BaglantiDto(string Ad, string Url);

public sealed record KategoriDto(string Id, string Ad, string Ikon, string Birim, int SlaGun, string Ozet,
    IReadOnlyList<string> Anahtar, IReadOnlyList<string> Adimlar, IReadOnlyList<string> Belgeler, bool Gizli, string? SelfServis,
    IReadOnlyList<BaglantiDto> Baglantilar);

public sealed record SssDto(string Id, string KategoriId, string Soru, string Cevap);

public sealed record DuyuruDto(string Id, DuyuruTuru Tur, DateTimeOffset Tarih, string Baslik, string Ozet);

// ---------- Kişiler & oturum ----------
public record OgrenciDto(string No, string Ad, string Bolum, int Sinif, decimal Gano, int Akts, int BasarisizDers,
    int DevamsizlikUyari, int SonGorusmeGun, string DanismanId, string Eposta);

public sealed record DanisanOgrenciDto(string No, string Ad, string Bolum, int Sinif, decimal Gano, int Akts, int BasarisizDers,
    int DevamsizlikUyari, int SonGorusmeGun, string DanismanId, string Eposta, int AcikTalep)
    : OgrenciDto(No, Ad, Bolum, Sinif, Gano, Akts, BasarisizDers, DevamsizlikUyari, SonGorusmeGun, DanismanId, Eposta);

public sealed record OfisSaatiDto(int Gun, string Bas, string Bit);

public sealed record DanismanDto(string Id, string Ad, string Bolum, string Ofis, string Eposta, IReadOnlyList<OfisSaatiDto> OfisSaatleri);

// Danışman oturumunda Ogrenci null'dır.
public sealed record OturumDto(Rol Rol, OgrenciDto? Ogrenci, DanismanDto Danisman);

public sealed record RolGirdisi([Required] Rol? Rol);

// ---------- Talepler ----------
public sealed record EkDto(
    [Required, MaxLength(255)] string Ad,
    [Range(0, 10 * 1024 * 1024, ErrorMessage = "Dosya en fazla 10 MB olabilir.")] long Boyut,
    string? Tur);

public sealed record GecmisKaydiDto(DateTimeOffset Zaman, GecmisTuru Tur, TalepDurumu? Durum, string Metin, string Yazar);

public sealed record MesajDto(string Id, DateTimeOffset Zaman, MesajYazari Yazar, string YazarAd, string Metin);

public sealed record TalepDto(string Id, string OgrenciNo, string OgrenciAd, string KategoriId, string Baslik, string Aciklama,
    Oncelik Oncelik, TalepDurumu Durum, bool Gizli, IletisimTercihi Iletisim, IReadOnlyList<EkDto> Ekler, string AtananBirim,
    DateTimeOffset Olusturma, DateTimeOffset Guncelleme, DateTimeOffset SlaBitis,
    IReadOnlyList<GecmisKaydiDto> Gecmis, IReadOnlyList<MesajDto> Mesajlar);

public sealed record TalepOlusturGirdisi(
    [Required(ErrorMessage = "Konu seçilmeli.")] string KategoriId,
    [Required(ErrorMessage = "Başlık zorunludur."), MinLength(5, ErrorMessage = "Başlık en az 5 karakter olmalı."), MaxLength(120, ErrorMessage = "Başlık en fazla 120 karakter olabilir.")] string Baslik,
    [Required(ErrorMessage = "Açıklama zorunludur."), MinLength(20, ErrorMessage = "Açıklama en az 20 karakter olmalı."), MaxLength(3000, ErrorMessage = "Açıklama en fazla 3000 karakter olabilir.")] string Aciklama,
    Oncelik Oncelik,
    IletisimTercihi Iletisim,
    bool Gizli,
    [MaxLength(5, ErrorMessage = "En fazla 5 dosya eklenebilir.")] IReadOnlyList<EkDto>? Ekler);

public sealed record MesajGirdisi(
    [Required(ErrorMessage = "Mesaj boş olamaz."), MaxLength(3000, ErrorMessage = "Mesaj en fazla 3000 karakter olabilir.")] string Metin);

public sealed record DurumGirdisi([Required(ErrorMessage = "Durum zorunludur.")] TalepDurumu? Durum, [MaxLength(500)] string? Not);

public sealed record YonlendirGirdisi([Required(ErrorMessage = "Birim zorunludur."), MaxLength(200)] string Birim);

// ---------- Randevular ----------
public sealed record SlotDto(DateTimeOffset Bas, bool Dolu);

public sealed record SlotGunuDto(DateOnly Tarih, IReadOnlyList<SlotDto> Slotlar);

public sealed record RandevuSlotlariDto(DanismanDto Danisman, IReadOnlyList<SlotGunuDto> Gunler);

public sealed record RandevuDto(string Id, string DanismanId, string OgrenciNo, string OgrenciAd, DateTimeOffset Bas, int SureDk,
    string KategoriId, string Not, GorusmeTuru Tur, RandevuDurumu Durum, DateTimeOffset Olusturma);

public sealed record RandevuOlusturGirdisi(
    [Required(ErrorMessage = "Saat seçilmeli.")] DateTimeOffset? Bas,
    [Required(ErrorMessage = "Görüşme konusunu seç.")] string KategoriId,
    [MaxLength(500)] string? Not,
    GorusmeTuru Tur);

// ---------- İstatistik ----------
public sealed record IstatistiklerDto(int ToplamTalep, int Cozulen, int AcikTalep, int OrtIlkYanitSaat,
    int KategoriSayisi, int BirimSayisi, int Randevu);
