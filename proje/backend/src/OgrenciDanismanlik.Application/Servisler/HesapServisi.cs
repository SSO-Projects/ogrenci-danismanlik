using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Application.Servisler;

// TekSifre'nin girişte bildirdiği kişi.
public sealed record TekSifreKisisi(string Sub, string AdSoyad, string? Eposta, bool EpostaDogrulandi, string? OgrenciNo, string? Bolum, IReadOnlyCollection<string> Roller);

// Ret doluysa giriş kabul edilmez; kod arayüzdeki "giriş yapılamadı" sayfasında açıklanır.
public sealed record EslesmeSonucu(GirisBilgisi? Giris, string? Ret = null, string? RetKodu = null);

// TekSifre hesabını sistemdeki öğrenci, öğretim elemanı ya da yöneticiyle eşleştirir. Uygulama
// yetkisi TekSifre rolünden değil bu eşleşmeden ve veritabanındaki kayıttan doğar.
public sealed class HesapServisi(IUygulamaVeritabani db, TimeProvider saat, IOptions<KurumApiAyarlari> kurumApi, ISabitKatalog katalog)
{
    public const string YoneticiRolu = "DanismanlikYoneticisi"; // TekSifre'deki uygulama yöneticisi rolü
    public const string BolumBaskaniRolu = "BolumBaskani";      // kurum görevi; bölümü `department` söyler

    public async Task<EslesmeSonucu> Eslestir(TekSifreKisisi k, CancellationToken ct)
    {
        var hesap = await db.Hesaplar.FirstOrDefaultAsync(h => h.Sub == k.Sub, ct);
        var yeni = hesap is null;
        hesap ??= new Hesap { Sub = k.Sub };

        if (hesap.OgrenciNo is null && !string.IsNullOrWhiteSpace(k.OgrenciNo) && k.Roller.Contains("Ogrenci")
            && await db.Ogrenciler.AnyAsync(o => o.No == k.OgrenciNo, ct))
        {
            if (await db.Hesaplar.AnyAsync(h => h.OgrenciNo == k.OgrenciNo && h.Sub != k.Sub, ct)) return Cakisma();
            hesap.OgrenciNo = k.OgrenciNo;
        }

        // Öğretim elemanı ilk girişte yalnızca DOĞRULANMIŞ kurum e-postasıyla bulunur.
        if (hesap.HocaId is null && k.EpostaDogrulandi && !string.IsNullOrWhiteSpace(k.Eposta) && !k.Roller.Contains("Ogrenci"))
        {
            var eposta = k.Eposta.Trim().ToLowerInvariant();
            if (await db.Hocalar.FirstOrDefaultAsync(h => h.Eposta == eposta, ct) is { } bulunan)
            {
                if (await db.Hesaplar.AnyAsync(h => h.HocaId == bulunan.Id && h.Sub != k.Sub, ct)) return Cakisma();
                hesap.HocaId = bulunan.Id;
            }
        }
        await BaskanligiEsitle(hesap, k, ct);
        await YoneticiligiEsitle(hesap, k, ct);

        if (yeni && (hesap.OgrenciNo ?? hesap.HocaId ?? hesap.YoneticiId) is not null) db.Hesaplar.Add(hesap);
        await db.SaveChangesAsync(ct);

        var gorevler = await Gorevler(hesap, ct);
        if (gorevler.Count == 0)
            return hesap.OgrenciNo is not null || hesap.HocaId is not null
                ? new(null, "Hesap bağlı ama kişi pasif ya da danışmanlık görevi yok.", "gorev_yok")
                : new(null, "Kişi sistemde kayıtlı değil.", "kayit_yok");
        var giris = gorevler.FirstOrDefault(g => g.Rol == hesap.SonRol) ?? gorevler[0];
        hesap.SonRol = giris.Rol;
        hesap.SonGiris = saat.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return new(giris);

        static EslesmeSonucu Cakisma() => new(null, "Kişi başka bir TekSifre hesabına bağlı.", "hesap_cakismasi");
    }

    // Bölüm başkanını öğrenci API'si bildirir. API bağlı değilse kaynak TekSifre'deki rol ve bölümdür.
    private async Task BaskanligiEsitle(Hesap hesap, TekSifreKisisi k, CancellationToken ct)
    {
        if (kurumApi.Value.Etkin || hesap.HocaId is null) return;
        var h = await db.Hocalar.FirstOrDefaultAsync(x => x.Id == hesap.HocaId, ct);
        if (h is null) return;
        var baskan = k.Roller.Contains(BolumBaskaniRolu) && YonetimKurallari.BolumAdi(katalog.Birimler, h.BirimId, h.BolumId) == k.Bolum;
        if (baskan)
            foreach (var diger in await db.Hocalar.Where(x => x.BolumBaskani && x.Id != h.Id && x.BirimId == h.BirimId && x.BolumId == h.BolumId).ToListAsync(ct))
                diger.BolumBaskani = false;
        h.BolumBaskani = baskan;
    }

    // Yönetici rolü TekSifre'den gelir: rol varsa kayıt açılır, rol kaldırıldıysa kayıt kapanır.
    private async Task YoneticiligiEsitle(Hesap hesap, TekSifreKisisi k, CancellationToken ct)
    {
        var y = hesap.YoneticiId is null ? null : await db.Yoneticiler.FirstOrDefaultAsync(x => x.Id == hesap.YoneticiId, ct);
        var yetkili = k.Roller.Contains(YoneticiRolu);
        if (!yetkili) { if (y is not null) y.Aktif = false; return; }
        if (y is null)
        {
            y = new Yonetici { Id = $"y{Guid.CreateVersion7():N}", Gorev = "Danışmanlık yöneticisi" };
            db.Yoneticiler.Add(y);
            hesap.YoneticiId = y.Id;
        }
        y.Ad = k.AdSoyad;
        y.Aktif = true;
        if (k.EpostaDogrulandi) y.Eposta = k.Eposta;
    }

    // Hesabın şu an geçerli görevleri; her çağrıda veritabanından okunur.
    private async Task<List<GirisBilgisi>> Gorevler(Hesap h, CancellationToken ct)
    {
        var l = new List<GirisBilgisi>();
        if (h.HocaId is not null && await db.Hocalar.AsNoTracking().FirstOrDefaultAsync(x => x.Id == h.HocaId, ct) is { GirisYapabilir: true } hoca)
            l.Add(new(Rol.Danisman, hoca.TamAd, null, hoca.Id, null));
        if (h.YoneticiId is not null && await db.Yoneticiler.AsNoTracking().FirstOrDefaultAsync(x => x.Id == h.YoneticiId, ct) is { Aktif: true } y)
            l.Add(new(Rol.Yonetici, y.Ad, null, null, y.Id));
        if (h.OgrenciNo is not null && await db.Ogrenciler.AsNoTracking().FirstOrDefaultAsync(x => x.No == h.OgrenciNo, ct) is { } o)
            l.Add(new(Rol.Ogrenci, o.Ad, o.No, null, null));
        return l;
    }

    // Hiç giriş yapmamış kişi için null (TekSifre ana ekranı "bilinmiyor" gösterir).
    public async Task<IReadOnlyList<GirisBilgisi>?> Gorevler(string sub, CancellationToken ct) =>
        await db.Hesaplar.AsNoTracking().FirstOrDefaultAsync(h => h.Sub == sub, ct) is { } h ? await Gorevler(h, ct) : null;

    // İki görevi olan kişi (öğretim elemanı + yönetici) diğer görevine geçer.
    public async Task<GirisBilgisi> GorevDegistir(string? sub, Rol rol, CancellationToken ct)
    {
        var h = await db.Hesaplar.FirstOrDefaultAsync(x => x.Sub == sub, ct) ?? throw new YetkiHatasi("Görev değiştirilemez.");
        var g = (await Gorevler(h, ct)).FirstOrDefault(x => x.Rol == rol) ?? throw new YetkiHatasi("Bu göreve yetkin yok.");
        h.SonRol = rol;
        await db.SaveChangesAsync(ct);
        return g;
    }

    // Çerezdeki rol her istekte veritabanıyla doğrulanır: yetkisi alınan kişi oturumun bitmesini beklemez.
    public Task<bool> GecerliMi(IAktifKullanici k, CancellationToken ct) => k.Rol switch
    {
        Rol.Danisman => db.Hocalar.AnyAsync(h => h.Id == k.DanismanId && h.Aktif && (h.Danismanlik || h.BolumBaskani), ct),
        Rol.Yonetici => db.Yoneticiler.AnyAsync(y => y.Id == k.YoneticiId && y.Aktif, ct),
        _ => db.Ogrenciler.AnyAsync(o => o.No == k.OgrenciNo, ct),
    };
}
