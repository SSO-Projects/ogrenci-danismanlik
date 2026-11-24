using OgrenciDanismanlik.Domain.Katalog;
using OgrenciDanismanlik.Domain.Kisiler;
using OgrenciDanismanlik.Domain.Randevular;
using OgrenciDanismanlik.Domain.Talepler;

namespace OgrenciDanismanlik.Application.Sozlesme;

// Varlık → DTO eşlemesi. Elle yazıldı (AutoMapper yok): az sayıda tip var ve
// açık eşleme, bir alanın API'ye sızıp sızmadığını kod okurken görmeyi sağlar.
public static class Esleme
{
    public static KategoriDto Dto(this Kategori k) =>
        new(k.Id, k.Ad, k.Ikon, k.Birim, k.SlaGun, k.Ozet, k.Anahtar, k.Adimlar, k.Belgeler, k.Gizli, k.SelfServis,
            k.Baglantilar.OrderBy(b => b.Sira).Select(b => new BaglantiDto(b.Ad, b.Url)).ToList());

    public static SssDto Dto(this Sss s) => new(s.Id, s.KategoriId, s.Soru, s.Cevap);

    public static DuyuruDto Dto(this Duyuru d) => new(d.Id, d.Tur, d.Tarih, d.Baslik, d.Ozet);

    public static OgrenciDto Dto(this Ogrenci o) =>
        new(o.No, o.Ad, o.Bolum, o.Sinif, o.Gano, o.Akts, o.BasarisizDers, o.DevamsizlikUyari, o.SonGorusmeGun, o.DanismanId, o.Eposta);

    public static DanisanOgrenciDto DanisanDto(this Ogrenci o, int acikTalep) =>
        new(o.No, o.Ad, o.Bolum, o.Sinif, o.Gano, o.Akts, o.BasarisizDers, o.DevamsizlikUyari, o.SonGorusmeGun, o.DanismanId, o.Eposta, acikTalep);

    public static DanismanDto Dto(this Danisman d) =>
        new(d.Id, d.Ad, d.Bolum, d.Ofis, d.Eposta,
            d.OfisSaatleri.OrderBy(o => o.Gun).ThenBy(o => o.Bas).Select(o => new OfisSaatiDto(o.Gun, o.Bas.ToString("HH:mm"), o.Bit.ToString("HH:mm"))).ToList());

    public static TalepDto Dto(this Talep t) =>
        new(t.Id, t.OgrenciNo, t.OgrenciAd, t.KategoriId, t.Baslik, t.Aciklama, t.Oncelik, t.Durum, t.Gizli, t.Iletisim,
            t.Ekler.Select(e => new EkDto(e.Ad, e.Boyut, e.Tur)).ToList(),
            t.AtananBirim, t.Olusturma, t.Guncelleme, t.SlaBitis,
            t.Gecmis.OrderBy(g => g.Sira).Select(g => new GecmisKaydiDto(g.Zaman, g.Tur, g.Durum, g.Metin, g.Yazar)).ToList(),
            t.Mesajlar.OrderBy(m => m.Sira).Select(m => new MesajDto(m.Id, m.Zaman, m.Yazar, m.YazarAd, m.Metin)).ToList());

    public static RandevuDto Dto(this Randevu r) =>
        new(r.Id, r.DanismanId, r.OgrenciNo, r.OgrenciAd, r.Bas, r.SureDk, r.KategoriId, r.Not, r.Tur, r.Durum, r.Olusturma);
}
