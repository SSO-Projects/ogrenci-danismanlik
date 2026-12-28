using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Burslar;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Sozlesme;

// API sözleşmesi. Her kayıt, frontend/src/domain/tipler.ts içindeki aynı adlı TypeScript
// tipinin C# karşılığıdır. JSON camelCase yazıldığı için alan adları birebir eşleşir.
// Bir alan eklenirken İKİ dosya birlikte güncellenmelidir.
// Doğrulama nitelikleri kurucu parametresine yazılır ([property: ...] değil): MVC record
// doğrulamasını parametre üzerinden okur, özellikteki niteliği görürse istisna fırlatır.
// Girdi kayıtlarındaki metinler null olabilir (string?): eksik alanın Türkçe iş kuralı
// mesajıyla reddedilmesi için zorunluluğu servis denetler.
// Değer nesneleri (OfisSaati, Vekalet, EkDanisman, OnayAdimi…) Domain'deki kayıtlarla aynıdır.

// ---------- Katalog ----------
public sealed record BaglantiDto(string Ad, string Url);

public sealed record KategoriDto(string Id, string Ad, string Ikon, string Birim, int SlaGun, string Ozet,
    IReadOnlyList<string> Anahtar, IReadOnlyList<string> Adimlar, IReadOnlyList<string> Belgeler, bool Gizli, string? SelfServis,
    IReadOnlyList<BaglantiDto> Baglantilar, bool? BirimBagli = null);

public sealed record SssDto(string Id, string KategoriId, string Soru, string Cevap);

public sealed record DuyuruDto(string Id, DuyuruTuru Tur, DateTimeOffset Tarih, string Baslik, string Ozet);

// ---------- Kişiler & oturum ----------
public record OgrenciDto
{
    public required string No { get; init; }
    public required string Ad { get; init; }
    public required string Bolum { get; init; }
    public int Sinif { get; init; }
    public decimal Gano { get; init; }
    public int Akts { get; init; }
    public int? BasarisizDers { get; init; }
    public int? DevamsizlikUyari { get; init; }
    public int? SonGorusmeGun { get; init; }
    public required string DanismanId { get; init; }
    public required string Eposta { get; init; }
    public OgrenciStatusu Statu { get; init; }
    public string? ObisDurumu { get; init; }
    public IReadOnlyList<EkDanisman>? EkDanismanlar { get; init; }
}

public sealed record DanismanNotuDto(string Metin, DateTimeOffset Guncelleme, string? Yazan = null, IReadOnlyList<EskiNot>? Oncekiler = null);

// ---------- Öğrenci beyan bilgileri ve burslar ----------
public sealed record OgrenciBilgileriDto(OgrenciProfili Profil, IReadOnlyList<BursKaydi> Burslar);

// Riza: özel nitelikli alanlardan (kan grubu, engel, şehit/gazi yakınlığı) biri doluysa zorunlu.
public sealed record ProfilGirdisi(string? DogumYeri, string? AileIli, string? KanGrubu, bool? SehitGaziYakini, EngelDurumu? Engel,
    decimal? HaneGeliri, int? HaneKisi, int? OkuyanKardes, BarinmaDurumu? Barinma, AileDurumu? AileDurumu, bool? Riza);

public sealed record BurslarGirdisi(IReadOnlyList<BursKurallari.BursGirdisi>? Burslar);

public sealed record BursKriterleriDto(IReadOnlyList<BursKriteri> Kriterler, DateTimeOffset? Guncelleme, string? Guncelleyen);

public sealed record BursKriterleriGirdisi(IReadOnlyList<BursKriteri>? Kriterler);

// Bölüm başkanının gördüğü bölüm öğrencisi: yalnız kimlik, sınıf, statü ve danışmanı.
// Akademik durum, talep, başvuru ve not bu listede yoktur.
public sealed record BolumOgrencisiDto(string No, string Ad, string Bolum, int Sinif, OgrenciStatusu Statu, string? DanismanId, string? DanismanAd, string? VekilAd);

public sealed record DanisanOgrenciDto : OgrenciDto
{
    public DanismanlikIliskisi Iliski { get; init; }
    public DateOnly? VekaletBit { get; init; }
    public string? AsilDanismanAd { get; init; }
    public int AcikTalep { get; init; }
    public DersKaydiDurumu? DersKaydi { get; init; }
    public int? KayitliAkts { get; init; }
    public int TakipBekleyen { get; init; }
    public DanismanNotuDto? DanismanNotu { get; init; }
    // Öğrencinin beyanı, bursları ve güncel kriterlerle hesaplanan burs puanı; vekile dönmez.
    public OgrenciProfili? Profil { get; init; }
    public IReadOnlyList<BursKaydi>? Burslar { get; init; }
    public BursPuani? BursPuani { get; init; }
}

public record DanismanDto
{
    public required string Id { get; init; }
    public required string Ad { get; init; }
    public required string Bolum { get; init; }
    public required string Ofis { get; init; }
    public required string Eposta { get; init; }
    public required IReadOnlyList<OfisSaati> OfisSaatleri { get; init; }
}

// Öğrencinin danışmanı izindeyse vekili (randevu ve onaylar vekilden yürür)
public sealed record VekilDanismanDto : DanismanDto
{
    public DateOnly Bit { get; init; }
}

public sealed record YoneticiDto(string Id, string Ad, string Gorev);

public sealed record VekaletOzetiDto(string AsilId, string AsilAd, DateOnly Bit);

public sealed record DanismanGorevleriDto(bool BolumBaskani, IReadOnlyList<VekaletOzetiDto> Vekaletler);

public sealed record OturumDto(Rol Rol, OgrenciDto? Ogrenci, DanismanDto? Danisman, YoneticiDto? Yonetici = null,
    DanismanGorevleriDto? Gorevler = null, VekilDanismanDto? VekilDanisman = null)
{
    // Hesabın sahip olduğu görevler (birden fazlaysa arayüz geçiş düğmesi gösterir).
    public IReadOnlyList<Rol>? Roller { get; init; }
    // Doluysa çıkış bu adrese form POST'uyla yapılır (TekSifre oturumu da kapanır).
    public string? CikisAdresi { get; init; }
}

public sealed record GirisAyarlariDto(bool Sso, bool Demo);

public sealed record GirisOgrencisiDto(string No, string Ad, string Bolum, int Sinif);

public sealed record GirisDanismaniDto(string Id, string Ad, string Bolum, int DanisanSayisi, bool BolumBaskani);

public sealed record GirisSecenekleriDto(IReadOnlyList<GirisOgrencisiDto> Ogrenciler, IReadOnlyList<GirisDanismaniDto> Danismanlar, IReadOnlyList<YoneticiDto> Yoneticiler);

public sealed record GirisGirdisi([Required(ErrorMessage = "Rol seçilmeli.")] Rol? Rol, string? Kimlik);

public sealed record RolGirdisi([Required] Rol? Rol);

// ---------- Talepler ----------
public sealed record EkDto(
    [Required, MaxLength(255)] string Ad,
    [Range(0, 10 * 1024 * 1024, ErrorMessage = "Dosya en fazla 10 MB olabilir.")] long Boyut,
    string? Tur,
    string? DosyaId = null);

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

// ---------- Danışman: görüşme kayıtları ve not ----------
public sealed record GorusmeDto(string Id, string OgrenciNo, string OgrenciAd, DateTimeOffset Tarih, GorusmeKanali Kanal, string KategoriId,
    string Not, string Kararlar, string? TakipTarihi, bool? TakipTamam, Yonlendirme? Yonlendirme, string? RandevuId, string Yazan);

public sealed record GorusmeGirdisi(string? OgrenciNo, DateTimeOffset? Tarih, [Required(ErrorMessage = "Görüşme kanalını seç.")] GorusmeKanali? Kanal,
    string? KategoriId, [MaxLength(4000)] string? Not, [MaxLength(2000)] string? Kararlar, string? TakipTarihi, [MaxLength(200)] string? YonlendirmeBirim, string? RandevuId);

public sealed record GorusmeGuncelleGirdisi(bool? TakipTamam, [MaxLength(1000)] string? YonlendirmeSonuc);

public sealed record NotGirdisi(string? Metin);

public sealed record DavetGirdisi(
    [MaxLength(500, ErrorMessage = "Tek seferde en fazla 500 öğrenci çağrılabilir.")] IReadOnlyList<string>? OgrenciNolar,
    [MaxLength(300, ErrorMessage = "Mesaj en fazla 300 karakter olabilir.")] string? Mesaj);

public sealed record DavetSonucuDto(int Gonderilen);

public sealed record OfisGirdisi([MaxLength(200)] string? Ofis, IReadOnlyList<OfisSaati>? OfisSaatleri);

// ---------- İstatistik ----------
public sealed record IstatistiklerDto(int ToplamTalep, int Cozulen, int AcikTalep, int OrtIlkYanitSaat,
    int KategoriSayisi, int BirimSayisi, int Randevu);

// ---------- Dijital başvurular ----------
public sealed record BasvuruDto(string No, string FormId, string FormAd, OgrenciOzeti Ogrenci, IReadOnlyDictionary<string, JsonElement> Degerler,
    IReadOnlyList<BasvuruEki> Ekler, IReadOnlyList<OnayAdimi> Adimlar, BasvuruDurumu Durum, BasvuruKanali Kanal, bool Gizli, DateOnly? SonTarih,
    string DogrulamaKodu, DateTimeOffset Olusturma, DateTimeOffset Guncelleme, IReadOnlyList<BasvuruGecmisi> Gecmis,
    string? DanismanId, string? Program, bool KararYetkim, KararSifati? KararSifati);

public sealed record EkSecimi(string? EkId, string? DosyaId);

public sealed record BasvuruOlusturGirdisi(string? FormId, Dictionary<string, JsonElement>? Degerler, IReadOnlyList<EkSecimi>? Ekler,
    string? OgrenciNo, BasvuruKanali? Kanal, string? Program);

public sealed record BasvuruGuncelleGirdisi(Dictionary<string, JsonElement>? Degerler, IReadOnlyList<EkSecimi>? Ekler);

public sealed record KararGirdisi([Required(ErrorMessage = "Kararı seç.")] KararTuru? Karar, [MaxLength(1000)] string? Not, [MaxLength(60)] string? KararNo, string? YeniDanismanId);

public sealed record IceAktarimSatiri(string? OgrenciNo, string? FormId, Dictionary<string, JsonElement>? Degerler);

public sealed record IceAktarimGirdisi(IReadOnlyList<IceAktarimSatiri>? Satirlar);

public sealed record IceAktarimHatasi(int Satir, string Mesaj);

public sealed record IceAktarimSonucuDto(IReadOnlyList<string> Eklenen, IReadOnlyList<IceAktarimHatasi> Hatalar);

public sealed record DosyaIndirme(string Ad, string Tur, byte[] Icerik);

// ---------- Yönetim (süper yönetici) ----------
public record HocaGirdisi
{
    public string? Unvan { get; init; }
    public string? Ad { get; init; }
    public string? Soyad { get; init; }
    public string? Eposta { get; init; }
    public string? Telefon { get; init; }
    public string? BirimId { get; init; }
    public string? BolumId { get; init; }
    public string? Ofis { get; init; }
    public IReadOnlyList<OfisSaati>? OfisSaatleri { get; init; }
    public bool Danismanlik { get; init; }
    public bool BolumBaskani { get; init; }
}

// Vekalet: alan hiç gönderilmezse değişmez, null gönderilirse kaldırılır (JsonElement ikisini ayırır).
public sealed record HocaGuncelleGirdisi : HocaGirdisi
{
    public bool Aktif { get; init; } = true;
    public JsonElement Vekalet { get; init; }
}

public sealed record HocaDto(string Id, string Unvan, string Ad, string Soyad, string Eposta, string? Telefon, string BirimId, string BolumId,
    string Ofis, IReadOnlyList<OfisSaati> OfisSaatleri, bool Danismanlik, bool BolumBaskani, bool Aktif, Vekalet? Vekalet,
    DateTimeOffset Olusturma, int DanisanSayisi);

public sealed record DanismanAtamaGirdisi(IReadOnlyList<string>? OgrenciNolar, string? HocaId, string? Aciklama);

public sealed record AtamaSonucuDto(int Guncellenen);

public sealed record AtamaKaydiDto(string Id, DateTimeOffset Zaman, string OgrenciNo, string OgrenciAd, string? EskiDanismanId, string? EskiDanismanAd,
    string YeniDanismanId, string YeniDanismanAd, AtamaNedeni Neden, string Aciklama, string Yapan, string? BasvuruNo);

public sealed record StatuGirdisi([Required(ErrorMessage = "Statü seçilmeli.")] OgrenciStatusu? Statu, [MaxLength(300)] string? Aciklama);

public sealed record EkDanismanlarGirdisi(IReadOnlyList<EkDanisman>? EkDanismanlar);

// ---------- Bildirimler ----------
public sealed record BildirimDto(string Id, DateTimeOffset Zaman, string Baslik, string Metin, string? Baglanti, bool Okundu);

public sealed record BildirimOkuGirdisi(IReadOnlyList<string>? Idler);

// ---------- İçerik yönetimi (süper yönetici) ----------
public sealed record DuyuruGirdisi(DuyuruTuru Tur, [Required(ErrorMessage = "Tarih seç.")] DateTimeOffset? Tarih,
    [MaxLength(160, ErrorMessage = "Başlık en fazla 160 karakter olabilir.")] string? Baslik, [MaxLength(600, ErrorMessage = "Özet en fazla 600 karakter olabilir.")] string? Ozet);

public sealed record SssGirdisi(string? KategoriId, [MaxLength(300, ErrorMessage = "Soru en fazla 300 karakter olabilir.")] string? Soru,
    [MaxLength(3000, ErrorMessage = "Cevap en fazla 3000 karakter olabilir.")] string? Cevap);

// Kategorinin değiştirilebilen alanları; konu kimliği ve onay kuralları kodla gelir.
public sealed record KategoriGirdisi(int SlaGun, [MaxLength(300, ErrorMessage = "Özet en fazla 300 karakter olabilir.")] string? Ozet);

public sealed record BirimIletisimDto(string Birim, string? Eposta);

// ---------- Eşitleme ve erişim kayıtları (süper yönetici) ----------
public sealed record EsitlemeKaydiDto(string Id, DateTimeOffset Baslangic, DateTimeOffset Bitis, bool Basarili, string Tetikleyen, EsitlemeOzeti Ozet, string? Hata);

public sealed record EsitlemeDurumuDto(bool Etkin, string? Kaynak, int AralikDakika, bool Calisiyor, bool EpostaEtkin, int EpostaBekleyen, int EpostaBasarisiz,
    IReadOnlyList<EsitlemeKaydiDto> Kayitlar);

public sealed record ErisimKaydiDto(string Id, DateTimeOffset Zaman, string KullaniciAd, string KullaniciRol, string Islem, string? OgrenciNo, string? Nesne);
