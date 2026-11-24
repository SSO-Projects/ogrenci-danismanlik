// Yönetim iş kuralları (saf): öğretim elemanı kaydının doğrulanması, hocanın danışman
// görünümüne çevrilmesi. React, ağ ve depo bilmez; mock adaptörü ve form aynı kuralı kullanır,
// .NET'teki HocaServisi aynı kuralları uygular. Birim listesi parametreyle gelir (domain data/'yı bilmez):
// mock katalogdan, arayüz API'den (useBirimler) verir.

import type { AkademikBirim, Danisman, Hoca, HocaGirdisi, OfisSaati, Unvan } from './tipler';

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

function ofisSaatleriHatasi(saatler: OfisSaati[], danismanlik: boolean): string | null {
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
