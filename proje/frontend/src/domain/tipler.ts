// API sözleşmesinin TypeScript karşılığı. .NET tarafındaki DTO'lar
// (backend/src/OgrenciDanismanlik.Application/Sozlesme/Dtolar.cs)
// bu tiplerle birebir aynı alan adlarını taşır; ASP.NET Core varsayılan olarak
// JSON'u camelCase yazdığı için C#'ta `OgrenciNo` → JSON'da `ogrenciNo` olur.
// Tarihler ISO 8601 metin (C# DateTimeOffset) olarak taşınır.

export type Rol = 'ogrenci' | 'danisman' | 'yonetici';

export type TalepDurumu = 'alindi' | 'inceleniyor' | 'yonlendirildi' | 'yanit-bekleniyor' | 'cozuldu' | 'kapandi';
export type Oncelik = 'normal' | 'yuksek' | 'acil';
export type IletisimTercihi = 'sistem' | 'eposta' | 'telefon';
export type GorusmeTuru = 'yuzyuze' | 'cevrimici';
export type IkonAdi = string;

export interface Baglanti {
  ad: string;
  url: string;
}

export interface Kategori {
  id: string;
  ad: string;
  ikon: IkonAdi;
  birim: string;
  slaGun: number;
  ozet: string;
  anahtar: string[];
  adimlar: string[];
  belgeler: string[];
  gizli?: boolean;
  birimBagli?: boolean; // birimin haber alacağı e-posta adresi tanımlı mı (gizli taleplerde önemli)
  selfServis?: string;
  baglantilar?: Baglanti[]; // konuyla ilgili resmî üniversite sayfaları / sistemleri
}

export interface Sss {
  id: string;
  kategoriId: string;
  soru: string;
  cevap: string;
}

export interface Duyuru {
  id: string;
  tur: 'takvim' | 'duyuru';
  tarih: string;
  baslik: string;
  ozet: string;
}

// Öğrencinin kayıt statüsü (gerçekte OBİS'ten okunur). Yoksa 'aktif' sayılır.
// mezun / ayrildi: danışman listesinden çıkar, açık işleri kapanır, yeni başvuru veremez.
export type OgrenciStatusu = 'aktif' | 'hazirlik' | 'dondurmus' | 'degisimde' | 'mezun' | 'ayrildi' | 'ozel';

// Çift ana dal / yan dal: her program için ayrı danışman (Yönerge Md. 6).
export interface EkDanisman { tur: 'cap' | 'yandal'; program: string; danismanId: string }

export interface Ogrenci {
  no: string;
  ad: string;
  bolum: string;
  sinif: number;
  gano: number;
  akts: number;
  // Öğrenci API'si bu üç alanı vermez; bilinmiyorsa alan yoktur ve ekranda "bilinmiyor" yazar.
  basarisizDers?: number;
  devamsizlikUyari?: number;
  sonGorusmeGun?: number;
  danismanId: string;
  eposta: string;
  statu?: OgrenciStatusu;
  obisDurumu?: string; // OBİS'teki öğrenim durumu, olduğu gibi (ör. "OKUYOR")
  ekDanismanlar?: EkDanisman[];
}

// OBİS'ten okunan bu dönemin ders kaydı durumu (danışman onayı OBİS'te verilir).
export type DersKaydiDurumu = 'onayli' | 'onay-bekliyor' | 'kayit-yok';

// Danışmanın öğrenciyle ilişkisi: asıl danışman, ÇAP/yan dal danışmanı ya da süreli vekil.
// Vekil onay verir, talepleri yanıtlar; görüşme notlarını ve danışman notunu görmez.
export type DanismanlikIliskisi = 'asil' | 'cap' | 'yandal' | 'vekil';

export interface DanisanOgrenci extends Ogrenci {
  iliski: DanismanlikIliskisi;
  vekaletBit?: string; // iliski = 'vekil' ise vekâletin son günü (YYYY-MM-DD)
  asilDanismanAd?: string; // vekil ya da ÇAP danışmanı için öğrencinin ana danışmanı
  acikTalep: number;
  dersKaydi?: DersKaydiDurumu; // kaynak bildirmiyorsa yok
  kayitliAkts?: number;     // bu dönem kayıtlı AKTS (OBİS)
  takipBekleyen: number;    // tamamlanmamış görüşme takibi ve sonuçlanmamış yönlendirme sayısı
  danismanNotu?: DanismanNotu; // danışmanın öğrenci hakkındaki kalıcı notu (yalnızca danışman görür)
  // Öğrencinin kendi beyanı; asıl ve program danışmanı görür, vekil görmez.
  profil?: OgrenciProfili;
  burslar?: BursKaydi[];
  bursPuani?: BursPuani; // güncel kriterlerle sunucuda hesaplanır
}

// yazan: notu son kaydeden danışman. Danışman değişince not yeni danışmana geçer; yeni danışman
// notu değiştirirse önceki danışmanın yazdığı metin `oncekiler`de adıyla saklanır (silinmez).
export interface DanismanNotu { metin: string; guncelleme: string; yazan?: string; oncekiler?: EskiNot[] }
export interface EskiNot { metin: string; guncelleme: string; yazan: string }

// ---------- Öğrenci bilgileri (beyan) ve burslar ----------
// Bu alanlar OBİS'ten gelmez; öğrenci kendisi yazar. Kan grubu, engel durumu ve şehit/gazi
// yakınlığı özel nitelikli veridir: yalnızca öğrencinin açık rızasıyla kaydedilir.
export type KanGrubu = 'A Rh+' | 'A Rh-' | 'B Rh+' | 'B Rh-' | 'AB Rh+' | 'AB Rh-' | '0 Rh+' | '0 Rh-';
// resmi: sağlık kurulu raporu var. beyan: raporu yok, kendi beyanı.
export type EngelDurumu = 'yok' | 'resmi' | 'beyan';
export type BarinmaDurumu = 'aile' | 'kyk-yurdu' | 'ozel-yurt' | 'ev' | 'diger';
export type AileDurumu = 'birlikte' | 'ayri' | 'biri-vefat' | 'ikisi-vefat';

export interface OgrenciProfili {
  dogumYeri?: string; // il
  aileIli?: string;   // ailenin yaşadığı il
  kanGrubu?: KanGrubu;
  sehitGaziYakini?: boolean;
  engel?: EngelDurumu;
  haneGeliri?: number;   // aylık toplam hane geliri (TL)
  haneKisi?: number;     // hanede yaşayan kişi sayısı
  okuyanKardes?: number; // öğrenim gören kardeş sayısı
  barinma?: BarinmaDurumu;
  aileDurumu?: AileDurumu;
  rizaZamani?: string;   // özel nitelikli alanlar için açık rızanın verildiği an
  guncelleme?: string;
}
// riza: özel nitelikli alanlardan biri doluysa zorunlu.
export type ProfilGirdisi = Omit<OgrenciProfili, 'rizaZamani' | 'guncelleme'> & { riza?: boolean };

// Standart burslar katalogdan seçilir (KYK bursu, öğrenim kredisi…); diğerlerini öğrenci yazar.
export interface StandartBurs { id: string; kurum: string; ad: string; karsiliksiz: boolean }
export interface BursKaydi {
  id: string;
  standartId?: string; // katalogdaki burs; yoksa öğrencinin eklediği
  kurum: string;
  ad: string;
  karsiliksiz: boolean; // false: geri ödemeli (kredi)
  aylikTutar: number;   // TL
}
export interface BursGirdisi { standartId?: string; kurum?: string; ad?: string; karsiliksiz?: boolean; aylikTutar: number }
export interface OgrenciBilgileri { profil: OgrenciProfili; burslar: BursKaydi[] }

// Burs değerlendirme kriterleri. Süper yönetici değiştirir; puan her okumada güncel kriterlerle
// hesaplanır. Sayısal alanlarda kademe aralıkla (enAz ≤ değer ≤ enCok), seçmeli alanlarda `deger` ile eşleşir.
export type BursAlani = 'kisi-basi-gelir' | 'gano' | 'okuyan-kardes' | 'barinma' | 'aile-durumu' | 'sehit-gazi-yakini' | 'engel' | 'mevcut-burs';
export interface BursKademesi { etiket: string; puan: number; enAz?: number; enCok?: number; deger?: string }
export interface BursKriteri { id: string; ad: string; alan: BursAlani; aktif: boolean; kademeler: BursKademesi[] }
export interface BursKriterleri { kriterler: BursKriteri[]; guncelleme?: string; guncelleyen?: string }
// puan: 0-100 (toplam / tavan). eksik: bilgisi girilmediği için puanlanamayan kriter adları.
export interface BursPuani { puan: number; toplam: number; tavan: number; eksik: string[]; kalemler: { kriterId: string; ad: string; etiket?: string; puan: number; enCok: number }[] }

// Danışmanın tuttuğu görüşme kaydı. Yalnızca danışman görür; öğrenciye gösterilmez.
export type GorusmeKanali = 'yuz-yuze' | 'cevrimici' | 'telefon' | 'eposta';
export interface Yonlendirme { birim: string; durum: 'bekliyor' | 'sonuclandi'; sonuc?: string }
export interface Gorusme {
  id: string;
  ogrenciNo: string;
  ogrenciAd: string;
  tarih: string;
  kanal: GorusmeKanali;
  kategoriId: string;
  not: string;
  kararlar: string;
  takipTarihi?: string;
  takipTamam?: boolean;
  yonlendirme?: Yonlendirme;
  randevuId?: string;
  yazan: string;
}
export interface GorusmeGirdisi {
  ogrenciNo: string;
  tarih?: string;
  kanal: GorusmeKanali;
  kategoriId: string;
  not: string;
  kararlar?: string;
  takipTarihi?: string;
  yonlendirmeBirim?: string;
  randevuId?: string;
}
export interface GorusmeGuncelleGirdisi { takipTamam?: boolean; yonlendirmeSonuc?: string }

export interface OfisSaati {
  gun: number; // 1 = Pazartesi … 5 = Cuma
  bas: string; // "10:00"
  bit: string;
}

export interface Danisman {
  id: string;
  ad: string;
  bolum: string;
  ofis: string;
  eposta: string;
  ofisSaatleri: OfisSaati[];
}

// ---------- Akademik yapı ve yönetim ----------
// Fakülte/enstitü/yüksekokul listesi selcuk.edu.tr'den alınır (data/akademikBirimler.ts).
// "aktif": birim bu sistemde açık mı (şimdilik yalnızca pilot Teknoloji Fakültesi).
export type BirimTuru = 'fakulte' | 'enstitu' | 'yuksekokul' | 'myo' | 'konservatuvar';

export interface Bolum { id: string; ad: string; url: string }

export interface AkademikBirim {
  id: string;
  ad: string;
  tur: BirimTuru;
  url: string;
  bolumler: Bolum[];
  aktif: boolean;
}

export type Unvan = 'Prof. Dr.' | 'Doç. Dr.' | 'Dr. Öğr. Üyesi' | 'Öğr. Gör. Dr.' | 'Öğr. Gör.' | 'Arş. Gör. Dr.' | 'Arş. Gör.';

// Süper yöneticinin kaydettiği öğretim elemanı. danismanlik: akademik danışmanlık yapar
// (giriş ekranında danışman olarak görünür, öğrenci atanabilir). Pasif hoca giriş yapamaz.
export interface HocaGirdisi {
  unvan: Unvan;
  ad: string;
  soyad: string;
  eposta: string;
  telefon?: string;
  birimId: string;
  bolumId: string;
  ofis: string;
  ofisSaatleri: OfisSaati[];
  danismanlik: boolean;
  bolumBaskani: boolean; // bölümde en fazla bir aktif başkan; "Bölüm Başkanlığı" onay adımlarını işler
}

// İzin ya da görevlendirme süresince danışmanlık vekâleti. Tarihler dahil (YYYY-MM-DD).
export interface Vekalet { vekilId: string; bas: string; bit: string; neden: string }

export interface HocaGuncelleGirdisi extends HocaGirdisi {
  aktif: boolean;
  vekalet?: Vekalet | null; // null: vekâleti kaldır
}

export interface Hoca extends HocaGuncelleGirdisi {
  id: string;
  olusturma: string;
  danisanSayisi: number; // sunucu hesaplar
}

export interface Yonetici { id: string; ad: string; gorev: string }

// aciklama: atamanın gerekçesi; denetim kaydına yazılır, öğrenciye ve eski danışmana gösterilmez.
export interface DanismanAtamaGirdisi { ogrenciNolar: string[]; hocaId: string; aciklama: string }

// Danışman atama geçmişi (denetim kaydı). Silinmez, düzenlenmez.
export type AtamaNedeni = 'yonetici' | 'danisman-degisikligi' | 'obis';
export interface AtamaKaydi {
  id: string;
  zaman: string;
  ogrenciNo: string;
  ogrenciAd: string;
  eskiDanismanId?: string;
  eskiDanismanAd?: string;
  yeniDanismanId: string;
  yeniDanismanAd: string;
  neden: AtamaNedeni;
  aciklama: string;
  yapan: string;
  basvuruNo?: string; // neden = 'danisman-degisikligi' ise kaynak başvuru
}

// Uygulama içi bildirim. Gerçek sistemde aynı olay tercih edilen kanaldan (e-posta) da gönderilir.
export interface Bildirim {
  id: string;
  zaman: string;
  baslik: string;
  metin: string;
  baglanti?: string; // uygulama içi yol
  okundu: boolean;
}

// Karar sıfatı: kendi danışanı, vekâleten, bölüm başkanı olarak ya da birim kullanıcıları gelene kadar birim adına.
export type KararSifati = 'danisman' | 'vekil' | 'bolum-baskani' | 'birim-adina';

export interface StatuGirdisi { statu: OgrenciStatusu; aciklama: string }

// Giriş ekranındaki demo hesaplar. Gerçek sistemde giriş Selçuk Merkezi Giriş (SSO) ile yapılır.
export interface GirisSecenekleri {
  ogrenciler: { no: string; ad: string; bolum: string; sinif: number }[];
  danismanlar: { id: string; ad: string; bolum: string; danisanSayisi: number; bolumBaskani?: boolean }[];
  yoneticiler: { id: string; ad: string; gorev: string }[];
}

// Bölüm başkanının gördüğü bölüm öğrencisi: yalnız kimlik, sınıf, statü ve danışmanı.
// Akademik durum, talep, başvuru ve not bu listede yoktur (yetki ≠ kişisel veriye genel erişim).
export interface BolumOgrencisi {
  no: string;
  ad: string;
  bolum: string;
  sinif: number;
  statu?: OgrenciStatusu;
  danismanId?: string; // danışman atanmamışsa yok
  danismanAd?: string;
  vekilAd?: string; // danışmanı izindeyse bugünkü vekili
}

// Danışman oturumunun ek görevleri.
export interface DanismanGorevleri {
  bolumBaskani: boolean;
  vekaletler: { asilId: string; asilAd: string; bit: string }[]; // şu an vekâlet ettiği danışmanlar
}

export interface GirisGirdisi {
  rol: Rol;
  kimlik: string; // öğrenci no, danışman (hoca) kimliği ya da yönetici kimliği
}

export interface Oturum {
  rol: Rol;
  ogrenci?: Ogrenci | null; // yalnızca öğrenci oturumunda
  danisman?: Danisman;      // öğrencide kendi danışmanı, danışmanda kendisi; yöneticide yok
  yonetici?: Yonetici;      // yalnızca yönetici oturumunda
  gorevler?: DanismanGorevleri; // yalnızca danışman oturumunda
  // Öğrencide: danışmanı izindeyse vekili (randevu ve onaylar vekilden yürür)
  vekilDanisman?: Danisman & { bit: string };
  roller?: Rol[];       // hesabın bütün görevleri (birden fazlaysa geçiş düğmesi çıkar)
  cikisAdresi?: string; // doluysa çıkış bu adrese form POST'uyla yapılır (TekSifre oturumu da kapanır)
}

// Giriş ekranında hangi yollar açık? sso: TekSifre, demo: hazır hesaplar (yalnızca geliştirme).
export interface GirisAyarlari { sso: boolean; demo: boolean }

export interface Ek {
  ad: string;
  boyut: number;
  tur?: string;
  dosyaId?: string; // yüklenen dosya; eski örnek taleplerde yok
}

export interface GecmisKaydi {
  zaman: string;
  tur: 'durum' | 'yonlendirme' | 'not';
  durum?: TalepDurumu;
  metin: string;
  yazar: string;
}

export interface Mesaj {
  id: string;
  zaman: string;
  yazar: 'ogrenci' | 'danisman' | 'birim';
  yazarAd: string;
  metin: string;
}

export interface Talep {
  id: string;
  ogrenciNo: string;
  ogrenciAd: string;
  kategoriId: string;
  baslik: string;
  aciklama: string;
  oncelik: Oncelik;
  durum: TalepDurumu;
  gizli: boolean;
  iletisim: IletisimTercihi;
  ekler: Ek[];
  atananBirim: string;
  olusturma: string;
  guncelleme: string;
  slaBitis: string;
  gecmis: GecmisKaydi[];
  mesajlar: Mesaj[];
}

export interface TalepFiltresi {
  kapsam?: 'benim' | 'danisman';
  durum?: TalepDurumu | 'acik' | 'kapali';
  kategoriId?: string;
  arama?: string;
}

export interface TalepOlusturGirdisi {
  kategoriId: string;
  baslik: string;
  aciklama: string;
  oncelik: Oncelik;
  iletisim: IletisimTercihi;
  gizli: boolean;
  ekler: Ek[];
}

export interface Slot {
  bas: string;
  dolu: boolean;
}

export interface SlotGunu {
  tarih: string; // YYYY-MM-DD
  slotlar: Slot[];
}

export interface RandevuSlotlari {
  danisman: Danisman;
  gunler: SlotGunu[];
}

export interface Randevu {
  id: string;
  danismanId: string;
  ogrenciNo: string;
  ogrenciAd: string;
  bas: string;
  sureDk: number;
  kategoriId: string;
  not: string;
  tur: GorusmeTuru;
  durum: 'onaylandi' | 'iptal';
  olusturma: string;
}

export interface RandevuOlusturGirdisi {
  bas: string;
  kategoriId: string;
  not: string;
  tur: GorusmeTuru;
}

export interface Istatistikler {
  toplamTalep: number;
  cozulen: number;
  acikTalep: number;
  ortIlkYanitSaat: number;
  kategoriSayisi: number;
  birimSayisi: number;
  randevu: number;
}

// ---------- Dijital dilekçe ve formlar ----------
// Kâğıtta kalan her resmî işlem (ders ekleme, kayıt dondurma, mazeret sınavı…) bir
// "form tanımı"dır: hangi bilgiler istenir, hangi belgeler eklenir, kimler onaylar,
// süre kuralı nedir ve hangi fakültelerin hangi kâğıt formlarının yerine geçer.

export type FormAlanTuru = 'metin' | 'uzunMetin' | 'tarih' | 'secim' | 'sayi' | 'iban' | 'dersler';

export interface FormAlani {
  id: string;
  etiket: string;
  tur: FormAlanTuru;
  zorunlu?: boolean;
  secenekler?: string[]; // tur = 'secim'
  enFazla?: number;      // tur = 'dersler': en çok satır
  ipucu?: string;
}

export interface FormEki {
  id: string;
  ad: string;
  zorunlu: boolean;
  aciklama?: string;
}

export type OnayRolu = 'danisman' | 'birim';

export interface OnayAdimiTanimi {
  ad: string;
  rol: OnayRolu;
}

// 'sonra': alandaki tarihten itibaren en geç N iş günü içinde başvurulur (not itirazı).
// 'once' : alandaki tarihten en az N takvim günü önce başvurulur (staj).
export interface SureKurali {
  alanId: string;
  gun: number;
  yon: 'sonra' | 'once';
  metin: string;
}

export interface KaynakForm {
  birim: string;
  kod: string;
  ad: string;
  url: string;
  danismanImzasi: boolean;
}

export type FormGrubu = 'Ders ve kayıt' | 'Sınav ve not' | 'Kayıt durumu' | 'Staj ve değişim' | 'Ücret ve belge' | 'Genel';

export interface FormTanimi {
  id: string;
  ad: string;
  grup: FormGrubu;
  ozet: string;
  // basvuru: bu sistemden dijital başvuru. harici: işlem zaten başka bir resmî sistemde
  // dijital yapılıyor (OBİS onayı, e-Devlet belgesi); aynı veriyi ikinci kez girdirmeyiz.
  yontem: 'basvuru' | 'harici';
  hariciUrl?: string;
  hariciNot?: string;
  alanlar: FormAlani[];
  ekler: FormEki[];
  onayZinciri: OnayAdimiTanimi[];
  sure?: SureKurali;
  kosul?: { ganoEnAz: number; metin: string };
  dayanak?: string;
  gizli?: boolean;
  kaynakFormlar: KaynakForm[];
}

export type FormDegeri = string | string[];
export type FormDegerleri = Record<string, FormDegeri>;

export interface Dosya {
  id: string;
  ad: string;
  boyut: number;
  tur: string;
  sha256: string;
  yukleme: string;
}

export interface BasvuruEki {
  ekId: string; // form tanımındaki ek kimliği; kâğıt kayıtta 'dilekce'
  dosya: Dosya;
}

export type BasvuruDurumu = 'onayda' | 'duzeltme' | 'onaylandi' | 'reddedildi' | 'geri-cekildi';
export type AdimDurumu = 'sirada' | 'bekliyor' | 'onaylandi' | 'reddedildi' | 'iade';
export type BasvuruKanali = 'sistem' | 'kagit' | 'eposta' | 'ice-aktarim';

export interface OnayKarari {
  yazar: string;
  yazarId?: string; // kararı veren kişinin kimliği: aynı kişinin ardışık iki adımı onaylaması engellenir
  zaman: string;
  not: string;
  kararNo?: string;
}

export interface OnayAdimi {
  sira: number;
  ad: string;
  rol: OnayRolu;
  durum: AdimDurumu;
  karar?: OnayKarari;
}

// Başvuru anındaki öğrenci bilgisi (OBİS'ten). Dilekçe sonradan değişmesin diye kopyalanır.
export interface OgrenciOzeti {
  no: string;
  ad: string;
  bolum: string;
  sinif: number;
  gano: number;
  eposta: string;
  danismanAd: string;
}

export interface BasvuruGecmisi {
  zaman: string;
  metin: string;
  yazar: string;
}

export interface Basvuru {
  no: string;
  formId: string;
  formAd: string;
  ogrenci: OgrenciOzeti;
  degerler: FormDegerleri;
  ekler: BasvuruEki[];
  adimlar: OnayAdimi[];
  durum: BasvuruDurumu;
  kanal: BasvuruKanali;
  gizli: boolean;
  sonTarih?: string;
  dogrulamaKodu: string;
  olusturma: string;
  guncelleme: string;
  gecmis: BasvuruGecmisi[];
  // Danışman adımını işleyecek danışman (programın danışmanı). Danışman değişince açık
  // başvurularda yeni danışmana devredilir. Eski kayıtlarda yoksa öğrencinin ana danışmanıdır.
  danismanId?: string;
  program?: string; // ÇAP/yan dal programı; yoksa ana program
  kararYetkim?: boolean; // sunucu hesaplar: oturumdaki kişi sıradaki adıma karar verebilir mi
  kararSifati?: KararSifati; // karar verebiliyorsa hangi sıfatla
}

export interface BasvuruFiltresi {
  durum?: BasvuruDurumu | 'acik' | 'kapali' | 'onayimda';
  ogrenciNo?: string;
}

export interface BasvuruOlusturGirdisi {
  formId: string;
  degerler: FormDegerleri;
  ekler: { ekId: string; dosyaId: string }[];
  // Yalnızca danışman: kâğıtla ya da e-postayla gelmiş başvuruyu öğrenci adına kaydeder.
  ogrenciNo?: string;
  kanal?: BasvuruKanali;
  program?: string; // ÇAP/yan dal programı adı; boş: ana program
}

export interface BasvuruGuncelleGirdisi {
  degerler: FormDegerleri;
  ekler: { ekId: string; dosyaId: string }[];
}

export interface KararGirdisi {
  karar: 'onayla' | 'reddet' | 'iade';
  not: string;
  kararNo?: string;
  // Danışman Değişikliği başvurusunun son onayında zorunlu: atanacak yeni danışman (hoca kimliği).
  yeniDanismanId?: string;
}

export interface IceAktarimSatiri {
  ogrenciNo: string;
  formId: string;
  degerler: FormDegerleri;
}

export interface IceAktarimSonucu {
  eklenen: string[];
  hatalar: { satir: number; mesaj: string }[];
}

// ---------- İçerik, eşitleme ve erişim kayıtları (süper yönetici) ----------
export type DuyuruGirdisi = Omit<Duyuru, 'id'>;
export type SssGirdisi = Omit<Sss, 'id'>;
export interface KategoriGirdisi { slaGun: number; ozet: string }
export interface BirimIletisim { birim: string; eposta?: string }

export interface EsitlemeOzeti {
  ogrenci: number; danisman: number; yeniOgrenci: number; guncellenenOgrenci: number;
  yeniDanisman: number; danismaniDegisen: number; statusuDegisen: number; uyarilar: string[];
}
export interface EsitlemeKaydi { id: string; baslangic: string; bitis: string; basarili: boolean; tetikleyen: string; ozet: EsitlemeOzeti; hata?: string }
export interface EsitlemeDurumu {
  etkin: boolean; kaynak?: string; aralikDakika: number; calisiyor: boolean;
  epostaEtkin: boolean; epostaBekleyen: number; epostaBasarisiz: number;
  kayitlar: EsitlemeKaydi[];
}

// KVKK: danışman ve yöneticinin kişisel veriye erişimi ve yaptığı işlemler.
export interface ErisimKaydi { id: string; zaman: string; kullaniciAd: string; kullaniciRol: 'danisman' | 'yonetici'; islem: string; ogrenciNo?: string; nesne?: string }

// Arayüzün veri kaynağından beklediği her şey. mock ve http adaptörleri bu
// arayüzü uygular; TypeScript eksik ya da yanlış imzalı fonksiyonu derlemede yakalar.
export interface DanismanlikApi {
  oturum(): Promise<Oturum | null>; // null: giriş yapılmamış
  girisAyarlari(): Promise<GirisAyarlari>;
  girisSecenekleri(): Promise<GirisSecenekleri>; // yalnızca demo
  giris(girdi: GirisGirdisi): Promise<Oturum>;
  cikis(): Promise<void>;
  gorevDegistir(rol: Rol): Promise<Oturum>; // aynı kişinin diğer görevi (öğretim elemanı + yönetici)
  rolDegistir(rol: Rol): Promise<{ rol: Rol }>; // yalnızca demo ve testler: o rolün varsayılan hesabıyla giriş
  kategoriler(): Promise<Kategori[]>;
  sss(): Promise<Sss[]>;
  duyurular(): Promise<Duyuru[]>;
  talepListele(filtre?: TalepFiltresi): Promise<Talep[]>;
  talepGetir(id: string): Promise<Talep>;
  talepOlustur(girdi: TalepOlusturGirdisi): Promise<Talep>;
  talepMesajEkle(id: string, govde: { metin: string }): Promise<Talep>;
  talepDurumGuncelle(id: string, durum: TalepDurumu, not?: string): Promise<Talep>;
  talepYonlendir(id: string, birim: string): Promise<Talep>;
  randevuSlotlari(secenek?: { gunSayisi?: number }): Promise<RandevuSlotlari>;
  randevuOlustur(girdi: RandevuOlusturGirdisi): Promise<Randevu>;
  randevuListele(secenek?: { kapsam?: 'benim' | 'danisman' }): Promise<Randevu[]>;
  randevuIptal(id: string): Promise<Randevu>;
  danismanOgrencileri(): Promise<DanisanOgrenci[]>;
  bolumOgrencileri(): Promise<BolumOgrencisi[]>;
  ogrencileriDavetEt(girdi: { ogrenciNolar: string[]; mesaj?: string }): Promise<{ gonderilen: number }>;
  ofisGuncelle(girdi: { ofis: string; ofisSaatleri: OfisSaati[] }): Promise<Danisman>;
  danismanNotuKaydet(ogrenciNo: string, metin: string): Promise<DanismanNotu | null>; // boş metin notu siler
  gorusmeListele(filtre?: { ogrenciNo?: string }): Promise<Gorusme[]>;
  gorusmeEkle(girdi: GorusmeGirdisi): Promise<Gorusme>;
  gorusmeGuncelle(id: string, girdi: GorusmeGuncelleGirdisi): Promise<Gorusme>;
  istatistikler(): Promise<Istatistikler>;
  // Öğrencinin kendi beyan bilgileri ve bursları (yalnızca öğrenci)
  bilgilerim(): Promise<OgrenciBilgileri>;
  profilKaydet(girdi: ProfilGirdisi): Promise<OgrenciBilgileri>;
  burslarKaydet(burslar: BursGirdisi[]): Promise<OgrenciBilgileri>;
  // Burs kriterleri: herkes okur, yalnızca süper yönetici değiştirir
  bursKriterleri(): Promise<BursKriterleri>;
  bursKriterleriKaydet(kriterler: BursKriteri[]): Promise<BursKriterleri>;
  formlar(): Promise<FormTanimi[]>;
  basvuruListele(filtre?: BasvuruFiltresi): Promise<Basvuru[]>;
  basvuruGetir(no: string): Promise<Basvuru>;
  basvuruOlustur(girdi: BasvuruOlusturGirdisi): Promise<Basvuru>;
  basvuruGuncelle(no: string, girdi: BasvuruGuncelleGirdisi): Promise<Basvuru>;
  basvuruKarar(no: string, girdi: KararGirdisi): Promise<Basvuru>;
  basvuruGeriCek(no: string): Promise<Basvuru>;
  basvuruIceAktar(satirlar: IceAktarimSatiri[]): Promise<IceAktarimSonucu>;
  dosyaYukle(dosya: File): Promise<Dosya>;
  dosyaIndir(id: string): Promise<Blob>;
  // Yönetim (yalnızca süper yönetici; birimler herkese açık)
  birimler(): Promise<AkademikBirim[]>;
  hocaListele(): Promise<Hoca[]>;
  hocaEkle(girdi: HocaGirdisi): Promise<Hoca>;
  hocaGuncelle(id: string, girdi: HocaGuncelleGirdisi): Promise<Hoca>;
  yonetimOgrencileri(): Promise<Ogrenci[]>;
  danismanAta(girdi: DanismanAtamaGirdisi): Promise<{ guncellenen: number }>;
  atamaGecmisi(filtre?: { ogrenciNo?: string }): Promise<AtamaKaydi[]>;
  ogrenciStatusuGuncelle(ogrenciNo: string, girdi: StatuGirdisi): Promise<Ogrenci>;
  ekDanismanlarGuncelle(ogrenciNo: string, ekDanismanlar: EkDanisman[]): Promise<Ogrenci>;
  duyuruEkle(girdi: DuyuruGirdisi): Promise<Duyuru>;
  duyuruGuncelle(id: string, girdi: DuyuruGirdisi): Promise<Duyuru>;
  duyuruSil(id: string): Promise<void>;
  sssEkle(girdi: SssGirdisi): Promise<Sss>;
  sssGuncelle(id: string, girdi: SssGirdisi): Promise<Sss>;
  sssSil(id: string): Promise<void>;
  kategoriGuncelle(id: string, girdi: KategoriGirdisi): Promise<Kategori>;
  birimIletisimleri(): Promise<BirimIletisim[]>;
  birimIletisimKaydet(girdi: BirimIletisim): Promise<BirimIletisim[]>; // boş e-posta adresi kaldırır
  esitlemeDurumu(): Promise<EsitlemeDurumu>;
  esitlemeCalistir(): Promise<EsitlemeKaydi>;
  erisimKayitlari(filtre?: { ogrenciNo?: string; kisi?: string }): Promise<ErisimKaydi[]>;
  // Bildirimler (her rol yalnızca kendisininkini görür)
  bildirimler(): Promise<Bildirim[]>;
  bildirimleriOku(idler?: string[]): Promise<void>; // idler yoksa hepsi
  demoSifirla(): Promise<boolean>;
}
