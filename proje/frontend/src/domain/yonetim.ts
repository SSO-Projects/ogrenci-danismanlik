// Yönetim iş kuralları (saf): öğretim elemanı kaydının doğrulanması, hocanın danışman
// görünümüne çevrilmesi. React, ağ ve depo bilmez; mock adaptörü ve form aynı kuralı kullanır,
// .NET'teki HocaServisi aynı kuralları uygular. Birim listesi parametreyle gelir (domain data/'yı bilmez):
// mock katalogdan, arayüz API'den (useBirimler) verir.

import type { AkademikBirim, Danisman, Hoca, HocaGirdisi, OfisSaati, OgrenciStatusu, Unvan, Vekalet } from './tipler';
import type { Ton } from './talep';

export const STATULER: Record<OgrenciStatusu, { ad: string; ton: Ton; aciklama: string }> = {
  aktif: { ad: 'Aktif', ton: 'basari', aciklama: 'Kayıtlı ve öğrenim görüyor.' },
  hazirlik: { ad: 'Hazırlık', ton: 'bilgi', aciklama: 'Yabancı dil hazırlık sınıfında.' },
  dondurmus: { ad: 'Kayıt dondurmuş', ton: 'notr', aciklama: 'Erken uyarı ve görüşme hatırlatmalarından çıkar.' },
  degisimde: { ad: 'Değişimde', ton: 'mor', aciklama: 'Erasmus, Farabi ya da Mevlana ile başka üniversitede.' },
  mezun: { ad: 'Mezun', ton: 'basari', aciklama: 'Danışman listesinden çıkar; açık işleri kapanır.' },
  ayrildi: { ad: 'Ayrıldı', ton: 'tehlike', aciklama: 'Kaydını sildirdi ya da ilişiği kesildi; açık işleri kapanır.' },
  ozel: { ad: 'Özel öğrenci', ton: 'notr', aciklama: 'Başka üniversiteden ders almak için gelen öğrenci.' },
};
// Kaydı kapanan öğrenciler: danışman listesinde görünmez, yeni başvuru veremez.
export const KAPALI_STATULER: OgrenciStatusu[] = ['mezun', 'ayrildi'];
export const statuKapaliMi = (s?: OgrenciStatusu) => !!s && KAPALI_STATULER.includes(s);
// Risk ve "uzun süredir görüşülmedi" uyarıları yalnızca derse devam edenler için anlamlı.
export const takipEdilirMi = (s?: OgrenciStatusu) => !s || s === 'aktif';

// Vekâlet bugünü kapsıyor mu (tarihler dahil, yerel gün).
export function vekaletAktifMi(v: Vekalet | null | undefined, bugun = new Date()) {
  if (!v) return false;
  const g = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, '0')}-${String(bugun.getDate()).padStart(2, '0')}`;
  return v.bas <= g && g <= v.bit;
}

// Vekâlet doğrulaması. adaylar: aktif ve danışmanlık yapan diğer öğretim elemanlarının kimlikleri.
export function vekaletHatasi(v: Vekalet, asilId: string, adaylar: string[]): string | null {
  if (!v.vekilId) return 'Vekil danışmanı seç.';
  if (v.vekilId === asilId) return 'Öğretim elemanı kendisine vekil olamaz.';
  if (!adaylar.includes(v.vekilId)) return 'Vekil, danışmanlık yapan aktif bir öğretim elemanı olmalı.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.bas) || !/^\d{4}-\d{2}-\d{2}$/.test(v.bit)) return 'Vekâletin başlangıç ve bitiş tarihlerini seç.';
  if (v.bit < v.bas) return 'Vekâletin bitişi başlangıcından önce olamaz.';
  if (v.neden.trim().length < 3) return 'Vekâletin nedenini yaz (ör. doğum izni, yurt dışı görevlendirme).';
  return null;
}

export const bolumAdi = (birimler: AkademikBirim[], birimId: string, bolumId: string) =>
  birimler.find((b) => b.id === birimId)?.bolumler.find((b) => b.id === bolumId)?.ad ?? '';

// Bölüm başkanı ve dekanlık rolleri gelene kadar süper yöneticinin işlediği başvurular.
// Yönetici öğrenci başvurularından yalnızca bunları görür.
export const DANISMAN_DEGISIKLIGI_FORMU = 'danisman-degisikligi';
export const YONETICI_FORMLARI = [DANISMAN_DEGISIKLIGI_FORMU];

export const UNVANLAR: Unvan[] = ['Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör. Dr.', 'Öğr. Gör.', 'Arş. Gör. Dr.', 'Arş. Gör.'];
export const GUN_ADLARI: Record<number, string> = { 1: 'Pazartesi', 2: 'Salı', 3: 'Çarşamba', 4: 'Perşembe', 5: 'Cuma' };

export const hocaTamAd = (h: Pick<HocaGirdisi, 'unvan' | 'ad' | 'soyad'>) => `${h.unvan} ${h.ad} ${h.soyad}`;

// Hoca → danışman görünümü (öğrenci ekranları, randevu, başvuru dilekçesi bunu kullanır).
export function hocadanDanisman(h: Hoca | (HocaGirdisi & { id: string }), birimler: AkademikBirim[]): Danisman {
  return {
    id: h.id,
    ad: hocaTamAd(h),
    bolum: bolumAdi(birimler, h.birimId, h.bolumId),
    ofis: h.ofis,
    eposta: h.eposta,
    ofisSaatleri: h.ofisSaatleri,
  };
}

const SAAT = /^([01]\d|2[0-3]):[0-5]\d$/;
const EPOSTA = /^[^\s@]+@[^\s@]+\.edu\.tr$/i;

export type HocaHatalari = Partial<Record<keyof HocaGirdisi, string>>;

// Alan alan hata döndürür (boşsa geçerli). digerEpostalar: aynı e-postanın ikinci kez
// kaydedilmesini önlemek için diğer hocaların e-postaları (düzenlemede kendisi hariç).
export function hocaDogrula(g: HocaGirdisi, birimler: AkademikBirim[], digerEpostalar: string[] = []): HocaHatalari {
  const h: HocaHatalari = {};
  if (!UNVANLAR.includes(g.unvan)) h.unvan = 'Unvan seç.';
  if (g.ad.trim().length < 2) h.ad = 'Adı yaz.';
  if (g.soyad.trim().length < 2) h.soyad = 'Soyadı yaz.';
  const eposta = g.eposta.trim().toLocaleLowerCase('tr');
  if (!EPOSTA.test(eposta)) h.eposta = 'Kurumsal e-posta adresi yaz (… .edu.tr).';
  else if (digerEpostalar.some((e) => e.toLocaleLowerCase('tr') === eposta)) h.eposta = 'Bu e-posta ile kayıtlı bir öğretim elemanı zaten var.';
  if (g.telefon && !/^[\d\s()+-]{7,20}$/.test(g.telefon.trim())) h.telefon = 'Telefonu yalnızca rakamla yaz.';
  const birim = birimler.find((b) => b.id === g.birimId);
  if (!birim) h.birimId = 'Birim seç.';
  else if (!birim.aktif) h.birimId = `${birim.ad} henüz sisteme alınmadı; şimdilik yalnızca pilot fakülteye kayıt yapılır.`;
  else if (!birim.bolumler.some((b) => b.id === g.bolumId)) h.bolumId = 'Bölüm seç.';
  if (g.ofis.trim().length < 2) h.ofis = 'Ofis bilgisini yaz (blok, oda).';
  const saatHatasi = ofisSaatleriHatasi(g.ofisSaatleri, g.danismanlik);
  if (saatHatasi) h.ofisSaatleri = saatHatasi;
  return h;
}

export function ofisSaatleriHatasi(saatler: OfisSaati[], danismanlik: boolean): string | null {
  if (danismanlik && !saatler.length) return 'Danışmanlık yapan öğretim elemanı için en az bir ofis saati gir; öğrenciler randevuyu bu saatlerden alır.';
  for (const s of saatler) {
    if (!GUN_ADLARI[s.gun]) return 'Ofis saati günü hafta içi olmalı.';
    if (!SAAT.test(s.bas) || !SAAT.test(s.bit)) return 'Ofis saatlerini SS:DD biçiminde yaz.';
    if (s.bas >= s.bit) return `${GUN_ADLARI[s.gun]}: bitiş saati başlangıçtan sonra olmalı.`;
  }
  const gunler = [...saatler].sort((a, b) => a.gun - b.gun || a.bas.localeCompare(b.bas));
  for (let i = 1; i < gunler.length; i++) {
    const o = gunler[i - 1]!, s = gunler[i]!;
    if (o.gun === s.gun && s.bas < o.bit) return `${GUN_ADLARI[s.gun]}: ofis saatleri çakışıyor.`;
  }
  return null;
}

// Kaydedilmeden önce: boşlukları kırp, e-postayı küçült, ofis saatlerini sırala.
export function hocaGirdisiniTemizle<T extends HocaGirdisi>(g: T): T {
  return {
    ...g,
    ad: g.ad.trim(), soyad: g.soyad.trim(), eposta: g.eposta.trim().toLocaleLowerCase('tr'),
    telefon: g.telefon?.trim() || undefined, ofis: g.ofis.trim(),
    ofisSaatleri: [...g.ofisSaatleri].sort((a, b) => a.gun - b.gun || a.bas.localeCompare(b.bas)),
  };
}
