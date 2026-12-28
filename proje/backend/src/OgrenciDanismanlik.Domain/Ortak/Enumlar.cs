namespace OgrenciDanismanlik.Domain.Ortak;

// JSON'da kebab-case küçük harf yazılır (API katmanındaki JsonStringEnumConverter):
// YanitBekleniyor ⇄ "yanit-bekleniyor". Frontend'deki TypeScript birleşim tipleriyle birebir.

public enum Rol { Ogrenci, Danisman, Yonetici }

public enum TalepDurumu { Alindi, Inceleniyor, Yonlendirildi, YanitBekleniyor, Cozuldu, Kapandi }

public enum Oncelik { Normal, Yuksek, Acil }

public enum IletisimTercihi { Sistem, Eposta, Telefon }

public enum GorusmeTuru { Yuzyuze, Cevrimici }

public enum MesajYazari { Ogrenci, Danisman, Birim }

public enum GecmisTuru { Durum, Yonlendirme, Not }

public enum DuyuruTuru { Takvim, Duyuru }

public enum RandevuDurumu { Onaylandi, Iptal }

// ---------- Öğrenci ve danışmanlık ilişkisi ----------
// Kayıt statüsü OBİS'ten okunur. Mezun / Ayrildi: kayıt kapalı (açık işler kapanır, yeni işlem yok).
public enum OgrenciStatusu { Aktif, Hazirlik, Dondurmus, Degisimde, Mezun, Ayrildi, Ozel }

public enum DersKaydiDurumu { Onayli, OnayBekliyor, KayitYok }

public enum DanismanlikIliskisi { Asil, Cap, Yandal, Vekil }

public enum EkProgramTuru { Cap, Yandal }

public enum GorusmeKanali { YuzYuze, Cevrimici, Telefon, Eposta }

public enum YonlendirmeDurumu { Bekliyor, Sonuclandi }

// Obis: danışman OBİS'te değişti, eşitleme aktardı.
public enum AtamaNedeni { Yonetici, DanismanDegisikligi, Obis }

// Uygulama içi bildirimin e-posta kopyası. Yok: e-posta gönderilmeyecek.
public enum EpostaDurumu { Yok, Bekliyor, Gonderildi, Basarisiz }

// ---------- Öğrenci beyan bilgileri ve burs kriterleri ----------
// Resmi: sağlık kurulu raporu var. Beyan: raporu yok, kendi beyanı.
public enum EngelDurumu { Yok, Resmi, Beyan }

public enum BarinmaDurumu { Aile, KykYurdu, OzelYurt, Ev, Diger }

public enum AileDurumu { Birlikte, Ayri, BiriVefat, IkisiVefat }

// Burs kriterinin baktığı bilgi. Barinma, AileDurumu, SehitGaziYakini ve Engel seçmeli, diğerleri sayısaldır.
public enum BursAlani { KisiBasiGelir, Gano, OkuyanKardes, Barinma, AileDurumu, SehitGaziYakini, Engel, MevcutBurs }

public enum BirimTuru { Fakulte, Enstitu, Yuksekokul, Myo, Konservatuvar }

// ---------- Dijital başvurular ----------
public enum BasvuruDurumu { Onayda, Duzeltme, Onaylandi, Reddedildi, GeriCekildi }

public enum AdimDurumu { Sirada, Bekliyor, Onaylandi, Reddedildi, Iade }

public enum BasvuruKanali { Sistem, Kagit, Eposta, IceAktarim }

public enum OnayRolu { Danisman, Birim }

public enum KararTuru { Onayla, Reddet, Iade }

// Kararı verenin sıfatı: kendi danışanı, vekâleten, bölüm başkanı olarak ya da birim adına.
public enum KararSifati { Danisman, Vekil, BolumBaskani, BirimAdina }