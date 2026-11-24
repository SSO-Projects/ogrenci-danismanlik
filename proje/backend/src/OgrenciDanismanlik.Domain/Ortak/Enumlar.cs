namespace OgrenciDanismanlik.Domain.Ortak;

// JSON'da kebab-case küçük harf yazılır (API katmanındaki JsonStringEnumConverter):
// YanitBekleniyor ⇄ "yanit-bekleniyor". Frontend'deki TypeScript birleşim tipleriyle birebir.

public enum Rol { Ogrenci, Danisman }

public enum TalepDurumu { Alindi, Inceleniyor, Yonlendirildi, YanitBekleniyor, Cozuldu, Kapandi }

public enum Oncelik { Normal, Yuksek, Acil }

public enum IletisimTercihi { Sistem, Eposta, Telefon }

public enum GorusmeTuru { Yuzyuze, Cevrimici }

public enum MesajYazari { Ogrenci, Danisman, Birim }

public enum GecmisTuru { Durum, Yonlendirme, Not }

public enum DuyuruTuru { Takvim, Duyuru }

public enum RandevuDurumu { Onaylandi, Iptal }
