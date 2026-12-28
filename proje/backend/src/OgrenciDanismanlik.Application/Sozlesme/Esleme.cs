using OgrenciDanismanlik.Domain.Basvurular;
using OgrenciDanismanlik.Domain.Danismanlik;
using OgrenciDanismanlik.Domain.Isletim;
using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Ortak;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Sozlesme;

// Varlık → DTO eşlemesi. Elle yazıldı (AutoMapper yok): az sayıda tip var ve
// açık eşleme, bir alanın API'ye sızıp sızmadığını kod okurken görmeyi sağlar.
public static class Esleme
{
    public static KategoriDto Dto(this Kategori k, bool? birimBagli = null) =>
        new(k.Id, k.Ad, k.Ikon, k.Birim, k.SlaGun, k.Ozet, k.Anahtar, k.Adimlar, k.Belgeler, k.Gizli, k.SelfServis,
            k.Baglantilar.OrderBy(b => b.Sira).Select(b => new BaglantiDto(b.Ad, b.Url)).ToList(), birimBagli);

    public static SssDto Dto(this Sss s) => new(s.Id, s.KategoriId, s.Soru, s.Cevap);

    public static DuyuruDto Dto(this Duyuru d) => new(d.Id, d.Tur, d.Tarih, d.Baslik, d.Ozet);

    public static OgrenciDto Dto(this Ogrenci o) => new()
    {
        No = o.No, Ad = o.Ad, Bolum = o.Bolum, Sinif = o.Sinif, Gano = o.Gano, Akts = o.Akts, BasarisizDers = o.BasarisizDers,
        DevamsizlikUyari = o.DevamsizlikUyari, SonGorusmeGun = o.SonGorusmeGun, DanismanId = o.DanismanId, Eposta = o.Eposta,
        Statu = o.Statu, ObisDurumu = o.KaynakDurum, EkDanismanlar = o.EkDanismanlar.Count > 0 ? o.EkDanismanlar : null,
    };

    public static TalepDto Dto(this Talep t) =>
        new(t.Id, t.OgrenciNo, t.OgrenciAd, t.KategoriId, t.Baslik, t.Aciklama, t.Oncelik, t.Durum, t.Gizli, t.Iletisim,
            t.Ekler.Select(e => new EkDto(e.Ad, e.Boyut, e.Tur, e.DosyaId)).ToList(),
            t.AtananBirim, t.Olusturma, t.Guncelleme, t.SlaBitis,
            t.Gecmis.OrderBy(g => g.Sira).Select(g => new GecmisKaydiDto(g.Zaman, g.Tur, g.Durum, g.Metin, g.Yazar)).ToList(),
            t.Mesajlar.OrderBy(m => m.Sira).Select(m => new MesajDto(m.Id, m.Zaman, m.Yazar, m.YazarAd, m.Metin)).ToList());

    public static RandevuDto Dto(this Randevu r) =>
        new(r.Id, r.DanismanId, r.OgrenciNo, r.OgrenciAd, r.Bas, r.SureDk, r.KategoriId, r.Not, r.Tur, r.Durum, r.Olusturma);

    public static GorusmeDto Dto(this Gorusme g) =>
        new(g.Id, g.OgrenciNo, g.OgrenciAd, g.Tarih, g.Kanal, g.KategoriId, g.Not, g.Kararlar, g.TakipTarihi, g.TakipTamam, g.Yonlendirme, g.RandevuId, g.Yazan);

    public static DanismanNotuDto Dto(this DanismanNotu n) => new(n.Metin, n.Guncelleme, n.Yazan, n.Oncekiler.Count > 0 ? n.Oncekiler : null);

    public static AtamaKaydiDto Dto(this AtamaKaydi a) =>
        new(a.Id, a.Zaman, a.OgrenciNo, a.OgrenciAd, a.EskiDanismanId, a.EskiDanismanAd, a.YeniDanismanId, a.YeniDanismanAd, a.Neden, a.Aciklama, a.Yapan, a.BasvuruNo);

    public static BildirimDto Dto(this Bildirim b) => new(b.Id, b.Zaman, b.Baslik, b.Metin, b.Baglanti, b.Okundu);

    public static DosyaOzeti Ozet(this Dosya d) => new(d.Id, d.Ad, d.Boyut, d.Tur, d.Sha256, d.Yukleme);

    public static EsitlemeKaydiDto Dto(this EsitlemeKaydi e) => new(e.Id, e.Baslangic, e.Bitis, e.Basarili, e.Tetikleyen, e.Ozet, e.Hata);

    public static YoneticiDto Dto(this Yonetici y) => new(y.Id, y.Ad, y.Gorev);

    public static BasvuruDto Dto(this Basvuru b, KararSifati? sifat) =>
        new(b.No, b.FormId, b.FormAd, b.Ogrenci, b.Degerler, b.Ekler, b.Adimlar, b.Durum, b.Kanal, b.Gizli, b.SonTarih, b.DogrulamaKodu,
            b.Olusturma, b.Guncelleme, b.Gecmis, b.DanismanId, b.Program, sifat is not null, sifat);
}
