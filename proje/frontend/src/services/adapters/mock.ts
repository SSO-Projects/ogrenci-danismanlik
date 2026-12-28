// Sahte backend: tüm veriyi tarayıcının localStorage'ında tutar ve gerçek bir
// API gibi Promise döndürür. .NET API hazır olduğunda VITE_API_MODU=http yapılır;
// hiçbir bileşen değişmez. Bu dosyadaki her fonksiyon aynı zamanda .NET
// uç noktalarının davranış şartnamesidir (MIMARI.md → API sözleşmesi).

import { API } from '@/config';
import { KATEGORILER } from '@/data/kategoriler';
import { SSS } from '@/data/sss';
import { FORMLAR } from '@/data/formlar';
import {
  DEMO_DOSYA_ON_EKI, DERS_KAYDI_TOHUM, EK_OGRENCILER, ornekBursKriterleri, ornekBurslar, ornekDanismanNotlari, ornekGecmisRandevular, ornekGorusmeler, ornekHocalar, ornekPdf,
  ornekProfiller, ornekVeriUret, ornekYoneticiler, type MockBildirim, type MockDosya, type MockDurum, type MockHoca,
} from '@/data/ornekVeri';
import { AKADEMIK_BIRIMLER } from '@/data/akademikBirimler';
import {
  DANISMAN_DEGISIKLIGI_FORMU, STATULER, YONETICI_FORMLARI, bolumAdi, hocaDogrula, hocaGirdisiniTemizle, hocadanDanisman,
  statuKapaliMi, vekaletAktifMi, vekaletHatasi, ofisSaatleriHatasi,
} from '@/domain/yonetim';
import { acikTakipler } from '@/domain/danisman';
import { bursKriterleriHatasi, bursKriterleriniTemizle, bursPuaniHesapla, burslariKur, ozelAlanDoluMu, profilHatasi, profilTemizle } from '@/domain/burs';
import { STANDART_BURSLAR } from '@/data/burs';
import { ACIK_DURUMLAR, DURUMLAR, slaBitisHesapla, talepNoUret } from '@/domain/talep';
import { slotlariUret } from '@/domain/randevu';
import {
  DOSYA_EN_FAZLA, DOSYA_TURLERI, acikBasvuruMu, adimlariKur, aktifAdim, basvuruNoUret, degerleriDogrula, dogrulamaKoduUret,
  eksikEkler, geriCek, kararUygula, oncekiAdimiOnayladiMi, sonTarihHesapla, yenidenGonder,
} from '@/domain/form';
import { normallestir } from '@/core/metin';
import { tarihSaat } from '@/core/format';
import type {
  AtamaKaydi, AtamaNedeni, Duyuru, DuyuruGirdisi, ErisimKaydi, Kategori, KategoriGirdisi, Sss, SssGirdisi, Basvuru, BasvuruKanali, Danisman, DanismanlikApi, DanismanlikIliskisi, FormDegerleri, Gorusme, Hoca,
  KararSifati, Ogrenci, OgrenciBilgileri, Oturum, Rol, Talep,
} from '@/domain/tipler';
import { ApiHatasi } from '../hata';

const ANAHTAR = 'odm:v3';
// Yüklenen dosyaların içeriği yalnızca bellekte tutulur (localStorage birkaç MB ile sınırlı).
// Sayfa yenilenince demo dışı dosyaların içeriği kaybolur; gerçek sistemde .NET diske yazar.
const icerikler = new Map<string, Blob>();
let bellek: MockDurum | null = null; // localStorage kapalıysa (gizli pencere) bellekte çalış

function yaz(d: MockDurum) {
  bellek = d;
  try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch { /* yalnızca bellekte */ }
}

function durum(): MockDurum {
  if (bellek) return bellek;
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null') as MockDurum | null;
    if (d?.surum === 3) {
      if (!d.gorusmeler) { // görüşme kayıtları sonradan eklendi: eski demo verisini tamamla
        d.gorusmeler = ornekGorusmeler();
        d.randevular.push(...ornekGecmisRandevular());
        yaz(d);
      }
      d.danismanNotlari ??= ornekDanismanNotlari();
      if (!d.hocalar) { // yönetim paneli sonradan eklendi: hocaları ve diğer bölümlerin öğrencilerini tamamla
        d.hocalar = ornekHocalar();
        d.yoneticiler = ornekYoneticiler();
        d.ogrenciler.push(...structuredClone(EK_OGRENCILER.filter((e) => !d.ogrenciler.some((o) => o.no === e.no))));
        yaz(d);
      }
      d.atamalar ??= [];
      d.bildirimler ??= [];
      if (!d.bursKriterleri) { // beyan bilgileri ve burslar sonradan eklendi
        d.profiller = ornekProfiller();
        d.burslar = ornekBurslar();
        d.bursKriterleri = ornekBursKriterleri();
        yaz(d);
      }
      return (bellek = d);
    }
  } catch { /* bozuk depo → yeniden üret */ }
  const yeni = ornekVeriUret();
  yaz(yeni);
  return yeni;
}

// Testler için: girişi eşzamanlı aç (render'dan önce) ve giriş durumunu oku.
export function mockOturumAc(rol: Rol, ogrenciNo?: string) {
  const d = durum();
  d.rol = rol;
  d.girisYapti = true;
  if (ogrenciNo) d.aktifOgrenciNo = ogrenciNo;
  if (rol === 'yonetici') d.aktifYoneticiId ??= hocaYoneticisi(d).id;
  yaz(d);
}
export const mockGirisVarMi = () => !!durum().girisYapti;

// Testlerin her seferinde temiz başlaması için
export function mockSifirla() {
  bellek = null;
  icerikler.clear();
  try { localStorage.removeItem(ANAHTAR); } catch { /* yok say */ }
}

const bekle = <T,>(deger: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(deger)), API.mockGecikmeMs));
const hata = (durumKodu: number, mesaj: string) =>
  new Promise<never>((_, red) => setTimeout(() => red(new ApiHatasi(durumKodu, mesaj)), API.mockGecikmeMs));

const aktifOgrenci = (d: MockDurum) => d.ogrenciler.find((o) => o.no === d.aktifOgrenciNo)!;
const talepBul = (d: MockDurum, id: string) => d.talepler.find((x) => x.id === id);
const simdiIso = () => new Date().toISOString();

// ---------- Hocalar ve danışmanlık ilişkisi ----------
const hocalar = (d: MockDurum): MockHoca[] => d.hocalar ?? [];
const hocaBul = (d: MockDurum, id: string | undefined) => hocalar(d).find((x) => x.id === id);
const hocaAdi = (h: MockHoca) => hocadanDanisman(h, AKADEMIK_BIRIMLER).ad;
const hocaBolumu = (h: MockHoca) => bolumAdi(AKADEMIK_BIRIMLER, h.birimId, h.bolumId);
const hocaYoneticisi = (d: MockDurum) => (d.yoneticiler ?? ornekYoneticiler()).find((y) => y.id === d.aktifYoneticiId) ?? (d.yoneticiler ?? ornekYoneticiler())[0]!;
// Danışan sayısı: ana danışmanlık + ÇAP/yan dal danışmanlığı; kaydı kapananlar sayılmaz.
const danisanSayisi = (d: MockDurum, hocaId: string) => d.ogrenciler.filter((o) => !statuKapaliMi(o.statu)
  && (o.danismanId === hocaId || (o.ekDanismanlar ?? []).some((e) => e.danismanId === hocaId))).length;
const hocaCikti = (d: MockDurum, h: MockHoca): Hoca => ({ ...h, bolumBaskani: !!h.bolumBaskani, danisanSayisi: danisanSayisi(d, h.id) });
// Öğrencinin danışmanı hocalar listesinden okunur (yönetici atamayı değiştirince hemen yansır).
function ogrenciDanismani(d: MockDurum, o: Ogrenci): Danisman {
  const h = hocaBul(d, o.danismanId);
  return h ? hocadanDanisman(h, AKADEMIK_BIRIMLER) : d.danisman;
}
// Asıl danışmanın bugün geçerli vekili (varsa).
function aktifVekil(d: MockDurum, asilId: string | undefined) {
  const h = hocaBul(d, asilId);
  return h?.vekalet && vekaletAktifMi(h.vekalet) ? hocaBul(d, h.vekalet.vekilId) : undefined;
}
// Randevu ve onaylar için öğrencinin bugünkü muhatabı: danışmanı izindeyse vekili.
const bugunkuDanisman = (d: MockDurum, o: Ogrenci): Danisman => {
  const v = aktifVekil(d, o.danismanId);
  return v ? hocadanDanisman(v, AKADEMIK_BIRIMLER) : ogrenciDanismani(d, o);
};
// Oturumdaki danışmanın öğrenciyle ilişkisi.
function iliski(d: MockDurum, o: Ogrenci): DanismanlikIliskisi | null {
  const ben = d.danisman.id;
  if (o.danismanId === ben) return 'asil';
  const ek = (o.ekDanismanlar ?? []).find((e) => e.danismanId === ben);
  if (ek) return ek.tur;
  if (aktifVekil(d, o.danismanId)?.id === ben) return 'vekil';
  return null;
}
const ogrenciBul = (d: MockDurum, no: string) => d.ogrenciler.find((o) => o.no === no);
// Bölüm başkanı (öğrencinin bölüm adına göre).
const bolumBaskani = (d: MockDurum, bolum: string) => hocalar(d).find((h) => h.aktif && h.bolumBaskani && hocaBolumu(h) === bolum);
const BOLUM_ADIMI = 'Bölüm Başkanlığı';
// ---------- Bildirimler ----------
// Oturumdaki kişinin bildirim adresi; 'yonetici:*' bütün yöneticilere gider.
const aliciAnahtari = (d: MockDurum) => d.rol === 'danisman' ? `danisman:${d.danisman.id}` : d.rol === 'yonetici' ? `yonetici:${hocaYoneticisi(d).id}` : `ogrenci:${d.aktifOgrenciNo}`;
const benimMi = (d: MockDurum, b: MockBildirim) => b.alici === aliciAnahtari(d) || (d.rol === 'yonetici' && b.alici === 'yonetici:*');
function bildir(d: MockDurum, alici: string, b: Pick<MockBildirim, 'baslik' | 'metin' | 'baglanti'>) {
  d.bildirimler = [{ ...b, alici, id: `B${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, zaman: simdiIso(), okundu: false }, ...(d.bildirimler ?? [])];
}

// Öğrencinin bugünkü muhatabına (danışmanı izindeyse vekiline).
const danismanaBildir = (d: MockDurum, o: Ogrenci, b: Pick<MockBildirim, 'baslik' | 'metin' | 'baglanti'>) => bildir(d, `danisman:${bugunkuDanisman(d, o).id}`, b);
// Gizli talebin başlığı bildirime yazılmaz.
const talepBildir = (d: MockDurum, t: Talep, baslik: string, metin: string) =>
  bildir(d, `ogrenci:${t.ogrenciNo}`, { baslik, metin: `${t.id}${t.gizli ? '' : ` · ${t.baslik}`}: ${metin}`, baglanti: `/talepler/${t.id}` });

// ---------- Katalog: kodla gelen içerik + yöneticinin değişiklikleri ----------
const kategoriler = (d: MockDurum): Kategori[] => KATEGORILER.map((k) => ({ ...k, ...d.kategoriAyarlari?.[k.id], birimBagli: !!d.birimEpostalari?.[k.birim] }));
const sssListesi = (d: MockDurum): Sss[] => d.sss ?? SSS;
const birimListesi = (d: MockDurum) => [...new Set(KATEGORILER.map((k) => k.birim))].map((birim) => ({ birim, ...(d.birimEpostalari?.[birim] ? { eposta: d.birimEpostalari[birim] } : {}) }));
const yeniKimlik = (onek: string) => `${onek}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const duyuruHatasi = (g: DuyuruGirdisi) => (g.baslik.trim().length < 5 ? 'Başlık en az 5 karakter olmalı.' : g.ozet.trim().length < 5 ? 'Duyuru metnini yaz.' : !g.tarih ? 'Tarih seç.' : null);
const sssHatasi = (g: SssGirdisi) => (!KATEGORILER.some((k) => k.id === g.kategoriId) ? 'Konu seç.' : g.soru.trim().length < 5 ? 'Soruyu yaz.' : g.cevap.trim().length < 5 ? 'Cevabı yaz.' : null);
const kategoriHatasi = (g: KategoriGirdisi) => (!(g.slaGun >= 1 && g.slaGun <= 30) ? 'Yanıt süresi 1 ile 30 iş günü arasında olmalı.' : g.ozet.trim().length < 5 ? 'Konunun özetini yaz.' : null);

// ---------- Danışman ataması: tek yol ----------
// Elle atama da danışman değişikliği başvurusunun onayı da buradan geçer: atama değişir,
// geçmişe (denetim kaydı) yazılır, öğrenci + yeni danışman + eski danışman bilgilendirilir.
// Gerekçe yalnızca denetim kaydında durur; öğrenciye ve eski danışmana gönderilmez.
function atamaYap(d: MockDurum, ogrenciler: Ogrenci[], h: MockHoca, s: { neden: AtamaNedeni; aciklama: string; yapan: string; basvuruNo?: string }) {
  const yeni = hocadanDanisman(h, AKADEMIK_BIRIMLER);
  let guncellenen = 0;
  for (const o of ogrenciler) {
    if (o.danismanId === h.id) continue;
    const eski = hocaBul(d, o.danismanId);
    const eskiAd = eski ? hocaAdi(eski) : undefined;
    o.danismanId = h.id;
    guncellenen++;
    // Açık başvuruların ana program danışman adımı yeni danışmana devredilir; verilmiş kararlar
    // eski danışmanın adıyla kalır (A2.10).
    const simdi = simdiIso();
    d.basvurular = d.basvurular.map((b) => {
      if (b.ogrenci.no !== o.no || !acikBasvuruMu(b) || b.program || (b.danismanId ?? eski?.id) !== eski?.id) return b;
      const bekleyen = aktifAdim(b)?.rol === 'danisman';
      return { ...b, danismanId: h.id, guncelleme: simdi, gecmis: [...b.gecmis, { zaman: simdi, yazar: 'Sistem', metin: `Öğrencinin danışmanı değişti; ${bekleyen ? 'danışman onayı' : 'danışman adımı'} ${yeni.ad}'a devredildi.` }] };
    });
    // Eski danışmanla alınmış gelecek randevular iptal edilir (A2.11).
    const iptal = d.randevular.filter((r) => r.ogrenciNo === o.no && r.danismanId === eski?.id && r.durum !== 'iptal' && +new Date(r.bas) > Date.now());
    for (const r of iptal) r.durum = 'iptal';
    const kayit: AtamaKaydi = {
      id: `A${Date.now().toString(36)}${guncellenen}`, zaman: simdiIso(), ogrenciNo: o.no, ogrenciAd: o.ad,
      ...(eski ? { eskiDanismanId: eski.id, eskiDanismanAd: eskiAd } : {}),
      yeniDanismanId: h.id, yeniDanismanAd: yeni.ad, neden: s.neden, aciklama: s.aciklama, yapan: s.yapan,
      ...(s.basvuruNo ? { basvuruNo: s.basvuruNo } : {}),
    };
    d.atamalar = [kayit, ...(d.atamalar ?? [])];
    bildir(d, `ogrenci:${o.no}`, {
      baslik: 'Danışmanın değişti',
      metin: `Yeni akademik danışmanın ${yeni.ad}. Ofis: ${yeni.ofis}.${iptal.length ? ` Eski danışmanınla alınmış ${iptal.length} randevun iptal edildi;` : ''} Randevu sayfasından yeni ofis saatlerini görebilirsin.`,
      baglanti: '/randevu',
    });
    bildir(d, `danisman:${h.id}`, { baslik: 'Yeni danışan', metin: `${o.ad} (${o.no}) danışanlarına eklendi.`, baglanti: `/ogrenci/${o.no}` });
    if (eski) bildir(d, `danisman:${eski.id}`, { baslik: 'Danışmanlık ataması değişti', metin: `${o.ad} (${o.no}) artık başka bir danışmana atandı.` });
  }
  return guncellenen;
}

// Danışman asıl, ÇAP/yan dal ya da vekil olduğu öğrencileri görür; kaydı kapananlar (mezun, ayrıldı) listede yok.
const danisanlarim = (d: MockDurum) => d.ogrenciler.filter((o) => !statuKapaliMi(o.statu) && iliski(d, o));
const danisanimMi = (d: MockDurum, no: string) => danisanlarim(d).some((o) => o.no === no);
// Görüşme notu ve danışman notu: asıl ve program danışmanı; vekil görmez (yalnızca işleri yürütür).
const notErisimi = (d: MockDurum, no: string) => { const o = ogrenciBul(d, no); const i = o && !statuKapaliMi(o.statu) ? iliski(d, o) : null; return !!i && i !== 'vekil'; };

// Öğrencinin beyan bilgileri ve bursları: yalnızca kendisi yazar; asıl ve program danışmanı okur.
const bilgiler = (d: MockDurum, no: string): OgrenciBilgileri => ({ profil: d.profiller?.[no] ?? {}, burslar: d.burslar?.[no] ?? [] });
const kriterler = (d: MockDurum) => d.bursKriterleri ?? ornekBursKriterleri();

// ---------- Başvuru yardımcıları (.NET BasvuruServisi'nin davranış şartnamesi) ----------
const kullaniciKimligi = (d: MockDurum) => (d.rol === 'danisman' ? d.danisman.id : d.rol === 'yonetici' ? hocaYoneticisi(d).id : d.aktifOgrenciNo);
// Sıradaki adımı işleyecek kişiye haber: danışman adımında danışman (izindeyse vekili), bölüm adımında bölüm başkanı.
function siradakineBildir(d: MockDurum, b: Basvuru, baslik: string) {
  const adim = aktifAdim(b);
  if (b.durum !== 'onayda' || !adim || YONETICI_FORMLARI.includes(b.formId)) return;
  const metin = `${b.ogrenci.ad} (${b.ogrenci.no}) · ${b.formAd}: onayın bekleniyor.`;
  const sorumlu = basvuruDanismani(d, b);
  let kisi = aktifVekil(d, sorumlu)?.id ?? sorumlu;
  if (adim.rol !== 'danisman' && adim.ad === BOLUM_ADIMI) {
    const { bb, cakisma } = bolumAdimiDurumu(d, b);
    if (cakisma) { bildir(d, 'yonetici:*', { baslik, metin, baglanti: `/basvurular/${b.no}` }); return; }
    if (bb) kisi = bb.id;
  }
  if (kisi && !(d.rol === 'danisman' && kisi === d.danisman.id)) bildir(d, `danisman:${kisi}`, { baslik, metin, baglanti: `/basvurular/${b.no}` });
}
const kullaniciAdi = (d: MockDurum) => (d.rol === 'danisman' ? d.danisman.ad : d.rol === 'yonetici' ? hocaYoneticisi(d).ad : aktifOgrenci(d).ad);
// Başvurunun danışman adımını işleyecek danışman (eski kayıtlarda öğrencinin ana danışmanı).
const basvuruDanismani = (d: MockDurum, b: Basvuru) => b.danismanId ?? ogrenciBul(d, b.ogrenci.no)?.danismanId;

// Bölüm başkanı adımı bölüm başkanınındır; ama başkan önceki adımı kendisi onayladıysa (aynı
// zamanda danışmansa) ya da danışman değişikliği talebi kendisi hakkındaysa fakülte yöneticisine düşer.
function bolumAdimiDurumu(d: MockDurum, b: Basvuru) {
  const bb = bolumBaskani(d, b.ogrenci.bolum);
  const cakisma = !!bb && (oncekiAdimiOnayladiMi(b, bb.id) || (b.formId === DANISMAN_DEGISIKLIGI_FORMU && basvuruDanismani(d, b) === bb.id));
  return { bb, cakisma };
}

// Oturumdaki kişi sıradaki adıma karar verebilir mi; verebilirse hangi sıfatla.
function kararYetkisi(d: MockDurum, b: Basvuru): { sifat: KararSifati } | null {
  const adim = aktifAdim(b);
  if (b.durum !== 'onayda' || !adim) return null;
  const ben = kullaniciKimligi(d);
  const sorumlu = basvuruDanismani(d, b);
  const sorumluMuyum = d.rol === 'danisman' && (sorumlu === ben || aktifVekil(d, sorumlu)?.id === ben);
  const vekilMiyim = d.rol === 'danisman' && sorumlu !== ben && aktifVekil(d, sorumlu)?.id === ben;
  const yoneticiFormu = YONETICI_FORMLARI.includes(b.formId);
  if (adim.rol === 'danisman') return sorumluMuyum ? { sifat: vekilMiyim ? 'vekil' : 'danisman' } : null;
  if (adim.ad === BOLUM_ADIMI) {
    const { bb, cakisma } = bolumAdimiDurumu(d, b);
    if (bb && !cakisma) return d.rol === 'danisman' && bb.id === ben ? { sifat: 'bolum-baskani' } : null;
    if (d.rol === 'yonetici') return yoneticiFormu || cakisma ? { sifat: 'birim-adina' } : null;
    // Başkan tanımlı değilse geçiş dönemi: danışman birim adına işler (yönetici formları hariç)
    return !bb && !yoneticiFormu && sorumluMuyum ? { sifat: 'birim-adina' } : null;
  }
  // Diğer birim adımları (dekanlık, yönetim kurulu…): birim kullanıcıları gelene kadar
  if (yoneticiFormu) return d.rol === 'yonetici' ? { sifat: 'birim-adina' } : null;
  return sorumluMuyum ? { sifat: 'birim-adina' } : null;
}

// Öğrenci yalnızca kendi başvurularını; danışman danışanlarının GİZLİ OLMAYAN başvurularını ve
// (bölüm başkanıysa) bölüm onayı bekleyenleri görür. Yönetici yalnızca kendi işlediklerini görür:
// danışman değişikliği talepleri ve bölüm başkanıyla çakışan bölüm onayları. Yönetim yetkisi
// kişisel veriye genel erişim yetkisi değildir.
const erisilebilir = (d: MockDurum) => d.basvurular.filter((b) => {
  if (d.rol === 'ogrenci') return b.ogrenci.no === d.aktifOgrenciNo;
  const bolumSirasi = b.durum === 'onayda' && aktifAdim(b)?.ad === BOLUM_ADIMI;
  if (d.rol === 'yonetici') return YONETICI_FORMLARI.includes(b.formId) || (bolumSirasi && bolumAdimiDurumu(d, b).cakisma);
  if (bolumSirasi && kararYetkisi(d, b)?.sifat === 'bolum-baskani') return true;
  return !b.gizli && (danisanimMi(d, b.ogrenci.no) || basvuruDanismani(d, b) === d.danisman.id);
});
const basvuruCikti = (d: MockDurum, b: Basvuru): Basvuru => { const y = kararYetkisi(d, b); return { ...b, kararYetkim: !!y, ...(y ? { kararSifati: y.sifat } : {}) }; };
const basvuruBul = (d: MockDurum, no: string) => erisilebilir(d).find((b) => b.no === no);
const basvuruYaz = (d: MockDurum, yeni: Basvuru) => { d.basvurular = d.basvurular.map((b) => (b.no === yeni.no ? yeni : b)); yaz(d); return bekle(basvuruCikti(d, yeni)); };

function ogrenciOzeti(d: MockDurum, o: Ogrenci) {
  return { no: o.no, ad: o.ad, bolum: o.bolum, sinif: o.sinif, gano: o.gano, eposta: o.eposta, danismanAd: ogrenciDanismani(d, o).ad };
}

function oturumKur(d: MockDurum): Oturum {
  if (d.rol === 'yonetici') return { rol: d.rol, ogrenci: null, yonetici: hocaYoneticisi(d) };
  if (d.rol === 'danisman') {
    const ben = hocaBul(d, d.danisman.id);
    const vekaletler = hocalar(d).filter((h) => h.vekalet && vekaletAktifMi(h.vekalet) && h.vekalet.vekilId === d.danisman.id)
      .map((h) => ({ asilId: h.id, asilAd: hocaAdi(h), bit: h.vekalet!.bit }));
    return { rol: d.rol, ogrenci: null, danisman: d.danisman, gorevler: { bolumBaskani: !!ben?.bolumBaskani, vekaletler } };
  }
  const o = aktifOgrenci(d);
  const v = aktifVekil(d, o.danismanId);
  const asil = hocaBul(d, o.danismanId);
  return {
    rol: d.rol, ogrenci: o, danisman: ogrenciDanismani(d, o),
    ...(v && asil?.vekalet ? { vekilDanisman: { ...hocadanDanisman(v, AKADEMIK_BIRIMLER), bit: asil.vekalet.bit } } : {}),
  };
}

// Bölümde en fazla bir aktif bölüm başkanı.
function baskanCakismasi(d: MockDurum, g: Pick<MockHoca, 'birimId' | 'bolumId'>, kendisi: string | undefined) {
  const diger = hocalar(d).find((h) => h.id !== kendisi && h.aktif && h.bolumBaskani && h.birimId === g.birimId && h.bolumId === g.bolumId);
  return diger ? `Bu bölümün başkanı zaten ${hocaAdi(diger)}. Önce onun başkanlığını kaldır.` : null;
}

const yoneticiDegil = (d: MockDurum) => (d.rol !== 'yonetici' ? hata(403, 'Bu işlem yalnızca süper yöneticiye açık.') : null);

// Formu, değerleri, ekleri ve kanalı birlikte denetler; ilk hatayı döndürür.
function basvuruDenetle(d: MockDurum, formId: string, degerler: FormDegerleri, ekler: { ekId: string; dosyaId: string }[], kanal: BasvuruKanali) {
  const form = FORMLAR.find((f) => f.id === formId);
  if (!form) return { hata: 'Tanımsız form.' } as const;
  if (form.yontem !== 'basvuru') return { hata: `${form.ad} bu sistemden değil, ilgili resmî sistemden yapılır.` } as const;
  const alanHatalari = Object.values(degerleriDogrula(form, degerler ?? {}));
  if (alanHatalari.length) return { hata: alanHatalari[0]! } as const;
  const eksik = eksikEkler(form, ekler.map((e) => e.ekId), kanal);
  if (eksik.length) return { hata: `Eksik belge: ${eksik.join(', ')}.` } as const;
  const sahip = kullaniciKimligi(d);
  const dosyalar: MockDosya[] = [];
  for (const e of ekler) {
    const f = d.dosyalar.find((x) => x.id === e.dosyaId);
    if (!f || f.yukleyen !== sahip) return { hata: 'Eklenen dosya bulunamadı; yeniden yükle.' } as const;
    dosyalar.push(f);
  }
  const ekListe = ekler.map((e, i) => { const { yukleyen: _y, ...dosya } = dosyalar[i]!; void _y; return { ekId: e.ekId, dosya }; });
  return { form, ekListe } as const;
}

async function sha256(blob: Blob) {
  const ozet = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(ozet)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const kaynakApi: DanismanlikApi = {
  // ---------- Oturum ----------
  oturum() {
    const d = durum();
    if (!d.girisYapti) return bekle(null);
    return bekle(oturumKur(d));
  },
  girisAyarlari: () => bekle({ sso: false, demo: true }),
  gorevDegistir: () => hata(403, 'Görev değiştirilemez.'),
  girisSecenekleri() {
    const d = durum();
    return bekle({
      ogrenciler: d.ogrenciler.map((o) => ({ no: o.no, ad: o.ad, bolum: o.bolum, sinif: o.sinif })),
      // Aktif ve danışmanlık yapan ya da bölüm başkanı olan öğretim elemanları giriş yapar.
      danismanlar: hocalar(d).filter((h) => h.aktif && (h.danismanlik || h.bolumBaskani)).map((h) => {
        const dn = hocadanDanisman(h, AKADEMIK_BIRIMLER);
        return { id: h.id, ad: dn.ad, bolum: dn.bolum, danisanSayisi: danisanSayisi(d, h.id), bolumBaskani: !!h.bolumBaskani };
      }),
      yoneticiler: (d.yoneticiler ?? []).map(({ id, ad, gorev }) => ({ id, ad, gorev })),
    });
  },
  giris({ rol, kimlik }) {
    const d = durum();
    if (rol === 'ogrenci') {
      if (!d.ogrenciler.some((o) => o.no === kimlik)) return hata(401, 'Öğrenci bulunamadı.');
      d.aktifOgrenciNo = kimlik;
    } else if (rol === 'danisman') {
      const h = hocalar(d).find((x) => x.id === kimlik);
      if (!h || !h.aktif || !(h.danismanlik || h.bolumBaskani)) return hata(401, 'Danışman bulunamadı ya da hesabı pasif.');
      d.danisman = hocadanDanisman(h, AKADEMIK_BIRIMLER);
    } else {
      if (!(d.yoneticiler ?? []).some((y) => y.id === kimlik)) return hata(401, 'Yönetici bulunamadı.');
      d.aktifYoneticiId = kimlik;
    }
    d.rol = rol;
    d.girisYapti = true;
    yaz(d);
    return bekle(oturumKur(d));
  },
  cikis() {
    const d = durum();
    d.girisYapti = false;
    yaz(d);
    return bekle(undefined);
  },
  rolDegistir(rol) {
    const d = durum();
    d.rol = rol;
    d.girisYapti = true;
    if (rol === 'yonetici') d.aktifYoneticiId ??= hocaYoneticisi(d).id;
    yaz(d);
    return bekle({ rol });
  },

  // ---------- Katalog ----------
  kategoriler: () => bekle(kategoriler(durum())),
  sss: () => bekle(sssListesi(durum())),
  duyurular: () => bekle([...durum().duyurular].sort((a, b) => +new Date(b.tarih) - +new Date(a.tarih))),

  // ---------- Talepler ----------
  talepListele(filtre = {}) {
    const d = durum();
    if (d.rol === 'yonetici') return hata(403, 'Öğrenci taleplerini yalnızca öğrenci ve danışmanı görür.');
    let liste = d.talepler;
    if (filtre.kapsam === 'benim') liste = liste.filter((t) => t.ogrenciNo === d.aktifOgrenciNo);
    // Gizli kategoriler (PDR, öğrenci hakları) akademik danışmanın kuyruğuna düşmez;
    // danışman yalnızca kendi danışanlarının taleplerini görür.
    if (filtre.kapsam === 'danisman') liste = liste.filter((t) => !t.gizli && danisanimMi(d, t.ogrenciNo));
    if (filtre.durum === 'acik') liste = liste.filter((t) => ACIK_DURUMLAR.includes(t.durum));
    else if (filtre.durum === 'kapali') liste = liste.filter((t) => !ACIK_DURUMLAR.includes(t.durum));
    else if (filtre.durum) liste = liste.filter((t) => t.durum === filtre.durum);
    if (filtre.kategoriId) liste = liste.filter((t) => t.kategoriId === filtre.kategoriId);
    if (filtre.arama) {
      const q = normallestir(filtre.arama);
      liste = liste.filter((t) => normallestir(`${t.id} ${t.baslik} ${t.ogrenciAd} ${t.ogrenciNo}`).includes(q));
    }
    return bekle([...liste].sort((a, b) => +new Date(b.guncelleme) - +new Date(a.guncelleme)));
  },

  talepGetir(id) {
    const t = talepBul(durum(), id);
    return t ? bekle(t) : hata(404, 'Talep bulunamadı.');
  },

  talepOlustur(girdi) {
    const d = durum();
    const kat = kategoriler(d).find((k) => k.id === girdi.kategoriId);
    if (!kat) return hata(400, 'Geçersiz kategori.');
    if (!girdi.baslik.trim() || !girdi.aciklama.trim()) return hata(400, 'Başlık ve açıklama zorunludur.');
    const ogr = aktifOgrenci(d);
    if (statuKapaliMi(ogr.statu)) return hata(403, 'Kaydın kapalı olduğu için yeni talep açılamaz.');
    // Ekler önce dosyaYukle ile yüklenir; ad, boyut ve tür dosya kaydından alınır.
    const ekler: Talep['ekler'] = [];
    for (const e of girdi.ekler) {
      const f = d.dosyalar.find((x) => x.id === e.dosyaId && x.yukleyen === ogr.no);
      if (!f) return hata(400, 'Eklenen dosya bulunamadı; yeniden yükle.');
      ekler.push({ ad: f.ad, boyut: f.boyut, tur: f.tur, dosyaId: f.id });
    }
    const simdi = simdiIso();
    d.sonTalepSira += 1;
    const talep: Talep = {
      id: talepNoUret(d.sonTalepSira),
      ogrenciNo: ogr.no, ogrenciAd: ogr.ad,
      kategoriId: kat.id,
      baslik: girdi.baslik.trim(), aciklama: girdi.aciklama.trim(),
      oncelik: girdi.oncelik, durum: 'alindi',
      gizli: !!kat.gizli || girdi.gizli,
      iletisim: girdi.iletisim, ekler,
      atananBirim: kat.birim,
      olusturma: simdi, guncelleme: simdi,
      slaBitis: slaBitisHesapla(simdi, kat.slaGun, girdi.oncelik).toISOString(),
      gecmis: [{ zaman: simdi, tur: 'durum', durum: 'alindi', metin: `Talep oluşturuldu ve ${kat.birim} birimine yönlendirildi.`, yazar: 'Sistem' }],
      mesajlar: [],
    };
    d.talepler.unshift(talep);
    // Gizli talep danışmana değil birimin e-posta adresine haber verilir (içeriği yazılmadan; sahte backend e-posta göndermez).
    if (!talep.gizli) danismanaBildir(d, ogr, { baslik: 'Yeni talep', metin: `${ogr.ad} (${ogr.no}): ${talep.baslik}`, baglanti: '/' });
    yaz(d);
    return bekle(talep);
  },

  talepMesajEkle(id, { metin }) {
    const d = durum();
    const t = talepBul(d, id);
    if (!t) return hata(404, 'Talep bulunamadı.');
    if (!metin.trim()) return hata(400, 'Mesaj boş olamaz.');
    const simdi = simdiIso();
    const danisman = d.rol === 'danisman';
    t.mesajlar.push({
      id: `m${Date.now()}`, zaman: simdi,
      yazar: danisman ? 'danisman' : 'ogrenci',
      yazarAd: danisman ? d.danisman.ad : t.ogrenciAd,
      metin: metin.trim(),
    });
    // Öğrenci yanıt verince talep tekrar danışmanın gündemine döner.
    if (!danisman && t.durum === 'yanit-bekleniyor') {
      t.durum = 'inceleniyor';
      t.gecmis.push({ zaman: simdi, tur: 'durum', durum: 'inceleniyor', metin: 'Öğrenci yanıt verdi.', yazar: t.ogrenciAd });
    }
    t.guncelleme = simdi;
    if (danisman) talepBildir(d, t, 'Danışmanın yanıt yazdı', 'yanıtı görmek için aç.');
    else if (!t.gizli) danismanaBildir(d, aktifOgrenci(d), { baslik: 'Öğrenci yanıt yazdı', metin: `${t.ogrenciAd} (${t.ogrenciNo}) · ${t.baslik}`, baglanti: '/' });
    yaz(d);
    return bekle(t);
  },

  talepDurumGuncelle(id, yeniDurum, not = '') {
    const d = durum();
    const t = talepBul(d, id);
    if (!t) return hata(404, 'Talep bulunamadı.');
    const simdi = simdiIso();
    t.durum = yeniDurum;
    t.gecmis.push({
      zaman: simdi, tur: 'durum', durum: yeniDurum,
      metin: not || `Durum "${DURUMLAR[yeniDurum].ad}" olarak güncellendi.`,
      yazar: d.rol === 'danisman' ? d.danisman.ad : t.ogrenciAd,
    });
    t.guncelleme = simdi;
    if (d.rol === 'danisman') talepBildir(d, t, 'Talebinin durumu değişti', `yeni durum ${DURUMLAR[yeniDurum].ad}.`);
    yaz(d);
    return bekle(t);
  },

  talepYonlendir(id, birim) {
    const d = durum();
    const t = talepBul(d, id);
    if (!t) return hata(404, 'Talep bulunamadı.');
    const simdi = simdiIso();
    t.atananBirim = birim;
    t.durum = 'yonlendirildi';
    t.gecmis.push({ zaman: simdi, tur: 'yonlendirme', durum: 'yonlendirildi', metin: `${birim} birimine yönlendirildi.`, yazar: d.danisman.ad });
    t.guncelleme = simdi;
    talepBildir(d, t, 'Talebin yönlendirildi', `${birim} birimine iletildi.`);
    yaz(d);
    return bekle(t);
  },

  // ---------- Randevular ----------
  // Öğrenci kendi danışmanının ofis saatlerinden randevu alır (danışman izindeyse vekilinin);
  // dolu slotlar o danışmanın randevularıdır.
  randevuSlotlari({ gunSayisi = 10 } = {}) {
    const d = durum();
    const dn = d.rol === 'ogrenci' ? bugunkuDanisman(d, aktifOgrenci(d)) : d.danisman;
    const dolu = new Set(d.randevular.filter((r) => r.durum !== 'iptal' && r.danismanId === dn.id).map((r) => r.bas));
    return bekle({ danisman: dn, gunler: slotlariUret({ ofisSaatleri: dn.ofisSaatleri, gunSayisi, dolu }) });
  },

  randevuOlustur(girdi) {
    const d = durum();
    const ogr = aktifOgrenci(d);
    if (statuKapaliMi(ogr.statu)) return hata(403, 'Kaydın kapalı olduğu için randevu alınamaz.');
    const dn = bugunkuDanisman(d, ogr);
    if (d.randevular.some((r) => r.bas === girdi.bas && r.danismanId === dn.id && r.durum !== 'iptal')) return hata(409, 'Bu saat az önce doldu, lütfen başka bir saat seç.');
    const r = {
      id: `R${Date.now()}`, danismanId: dn.id, ogrenciNo: ogr.no, ogrenciAd: ogr.ad,
      ...girdi, sureDk: 20, durum: 'onaylandi' as const, olusturma: simdiIso(),
    };
    d.randevular.push(r);
    bildir(d, `danisman:${dn.id}`, { baslik: 'Yeni randevu', metin: `${ogr.ad} (${ogr.no}): ${tarihSaat(r.bas)}.`, baglanti: '/randevularim' });
    yaz(d);
    return bekle(r);
  },

  randevuListele({ kapsam = 'benim' } = {}) {
    const d = durum();
    let liste = d.randevular.filter((r) => r.durum !== 'iptal');
    if (kapsam === 'benim') liste = liste.filter((r) => r.ogrenciNo === d.aktifOgrenciNo);
    else liste = liste.filter((r) => r.danismanId === d.danisman.id);
    return bekle(liste.sort((a, b) => +new Date(a.bas) - +new Date(b.bas)));
  },

  randevuIptal(id) {
    const d = durum();
    const r = d.randevular.find((x) => x.id === id);
    if (!r) return hata(404, 'Randevu bulunamadı.');
    r.durum = 'iptal';
    if (+new Date(r.bas) > Date.now()) {
      if (d.rol === 'ogrenci') bildir(d, `danisman:${r.danismanId}`, { baslik: 'Randevu iptal edildi', metin: `${r.ogrenciAd} (${r.ogrenciNo}) ${tarihSaat(r.bas)} randevusunu iptal etti.`, baglanti: '/randevularim' });
      else bildir(d, `ogrenci:${r.ogrenciNo}`, { baslik: 'Randevun iptal edildi', metin: `Danışmanın ${tarihSaat(r.bas)} randevusunu iptal etti. Uygun başka bir saat seçebilirsin.`, baglanti: '/randevu' });
    }
    yaz(d);
    return bekle(r);
  },

  // ---------- Danışman ----------
  // Ders kaydı durumu ve kayıtlı AKTS OBİS'ten okunur; son görüşme, kaydedilen görüşme
  // notlarıyla güncellenir (yeni not girilince "kaç gündür görüşülmedi" sıfırlanır).
  danismanOgrencileri() {
    const d = durum();
    const gorusmeler = d.gorusmeler ?? [];
    return bekle(danisanlarim(d).map((o) => {
      const rol = iliski(d, o)!;
      const notGorur = rol !== 'vekil';
      const benim = notGorur ? gorusmeler.filter((g) => g.ogrenciNo === o.no) : [];
      const son = benim.reduce((m, g) => Math.max(m, +new Date(g.tarih)), 0);
      const sonGun = son ? Math.max(0, Math.floor((Date.now() - son) / 86400e3)) : o.sonGorusmeGun;
      const dk = DERS_KAYDI_TOHUM[o.no] ?? { durum: 'onayli' as const, akts: 30 };
      const asil = hocaBul(d, o.danismanId);
      return {
        ...o,
        iliski: rol,
        ...(rol === 'vekil' && asil?.vekalet ? { vekaletBit: asil.vekalet.bit } : {}),
        ...(rol !== 'asil' && asil ? { asilDanismanAd: hocaAdi(asil) } : {}),
        sonGorusmeGun: sonGun == null ? undefined : Math.min(o.sonGorusmeGun ?? sonGun, sonGun),
        acikTalep: d.talepler.filter((t) => t.ogrenciNo === o.no && ACIK_DURUMLAR.includes(t.durum) && !t.gizli).length,
        dersKaydi: dk.durum,
        kayitliAkts: dk.akts,
        takipBekleyen: acikTakipler(benim).length,
        // Vekil, asıl danışmanın kişisel notlarını görmez.
        ...(notGorur && d.danismanNotlari?.[o.no] ? { danismanNotu: d.danismanNotlari[o.no] } : {}),
        // Beyan bilgileri, burslar ve burs puanı da vekile açılmaz (özel nitelikli veri içerir).
        ...(notGorur ? { ...bilgiler(d, o.no), bursPuani: bursPuaniHesapla(kriterler(d).kriterler, d.profiller?.[o.no], d.burslar?.[o.no], o.gano) } : {}),
      };
    }));
  },

  // Seçilen danışanları görüşmeye çağırır; öğrenci randevuyu kendisi seçer.
  ogrencileriDavetEt({ ogrenciNolar, mesaj = '' }) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Bu işlem danışmana özeldir.');
    const nolar = [...new Set(ogrenciNolar)];
    if (!nolar.length) return hata(400, 'En az bir öğrenci seç.');
    if (nolar.some((no) => !danisanimMi(d, no))) return hata(404, 'Seçilenler arasında danışanın olmayan bir öğrenci var.');
    for (const no of nolar) bildir(d, `ogrenci:${no}`, { baslik: 'Danışmanın seni görüşmeye çağırıyor', metin: `${d.danisman.ad} seninle görüşmek istiyor.${mesaj.trim() ? ` Mesajı: ${mesaj.trim()}` : ''} Ofis saatlerinden sana uyanı seç.`, baglanti: '/randevu' });
    yaz(d);
    return bekle({ gonderilen: nolar.length });
  },

  ofisGuncelle({ ofis, ofisSaatleri }) {
    const d = durum();
    const ben = d.rol === 'danisman' ? hocaBul(d, d.danisman.id) : undefined;
    if (!ben) return hata(403, 'Bu işlem danışmana özeldir.');
    if (ofis.trim().length < 2) return hata(400, 'Ofis bilgisini yaz (blok, oda).');
    const saatler = [...ofisSaatleri].sort((a, b) => a.gun - b.gun || a.bas.localeCompare(b.bas));
    const h = ofisSaatleriHatasi(saatler, ben.danismanlik);
    if (h) return hata(400, h);
    ben.ofis = ofis.trim();
    ben.ofisSaatleri = saatler;
    d.danisman = hocadanDanisman(ben, AKADEMIK_BIRIMLER);
    yaz(d);
    return bekle(d.danisman);
  },

  // Bölüm başkanı bölümündeki bütün öğrencileri ve her birinin danışmanını görür. Yalnız kimlik,
  // sınıf, statü ve danışman döner; kaydı kapananlar listede yoktur. Başkan olmayan danışmana 403.
  bolumOgrencileri() {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Bu işlem danışmana özeldir.');
    const ben = hocaBul(d, d.danisman.id);
    if (!ben?.aktif || !ben.bolumBaskani) return hata(403, 'Bu liste yalnızca bölüm başkanına açık.');
    const bolum = hocaBolumu(ben);
    return bekle(d.ogrenciler
      .filter((o) => o.bolum === bolum && !statuKapaliMi(o.statu))
      .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
      .map((o) => {
        const h = hocaBul(d, o.danismanId);
        const v = aktifVekil(d, o.danismanId);
        return {
          no: o.no, ad: o.ad, bolum: o.bolum, sinif: o.sinif,
          ...(o.statu ? { statu: o.statu } : {}),
          ...(h ? { danismanId: h.id, danismanAd: hocaAdi(h) } : {}),
          ...(v ? { vekilAd: hocaAdi(v) } : {}),
        };
      }));
  },

  // Danışmanın öğrenci hakkındaki kalıcı notu; öğrenciye hiçbir uçta dönmez.
  danismanNotuKaydet(ogrenciNo, metin) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Notu yalnızca danışman tutar.');
    if (!danisanimMi(d, ogrenciNo)) return hata(404, 'Öğrenci bulunamadı.');
    if (!notErisimi(d, ogrenciNo)) return hata(403, 'Vekil danışman, asıl danışmanın notunu düzenleyemez.');
    if (metin.length > 4000) return hata(422, 'Not en fazla 4000 karakter olabilir.');
    d.danismanNotlari ??= {};
    // Notu başka bir danışman yazdıysa (danışman değişti) eski metin yazarının adıyla saklanır;
    // yeni danışman üzerine yazsa da silse de kaybolmaz.
    const eski = d.danismanNotlari[ogrenciNo];
    const yazan = d.danisman.ad;
    const oncekiler = [
      ...(eski && eski.yazan && eski.yazan !== yazan ? [{ metin: eski.metin, guncelleme: eski.guncelleme, yazan: eski.yazan }] : []),
      ...(eski?.oncekiler ?? []),
    ];
    if (!metin.trim() && !oncekiler.length) { delete d.danismanNotlari[ogrenciNo]; yaz(d); return bekle(null); }
    const not = { metin: metin.trim(), guncelleme: new Date().toISOString(), yazan, ...(oncekiler.length ? { oncekiler } : {}) };
    d.danismanNotlari[ogrenciNo] = not;
    yaz(d);
    return bekle(not);
  },

  // Görüşme kayıtları yalnızca danışmana açıktır (öğrenciye 403).
  gorusmeListele({ ogrenciNo } = {}) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Görüşme kayıtlarını yalnızca danışman görür.');
    const liste = (d.gorusmeler ?? []).filter((g) => notErisimi(d, g.ogrenciNo) && (!ogrenciNo || g.ogrenciNo === ogrenciNo));
    return bekle(liste.sort((a, b) => +new Date(b.tarih) - +new Date(a.tarih)));
  },

  gorusmeEkle(g) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Görüşme kaydını yalnızca danışman girer.');
    const o = danisanlarim(d).find((x) => x.no === g.ogrenciNo);
    if (!o) return hata(404, 'Öğrenci bulunamadı.');
    if (!notErisimi(d, o.no)) return hata(403, 'Vekil danışman görüşme kaydı girmez; görüşmeyi talep yazışmasına ekleyebilirsin.');
    if (g.not.trim().length < 5) return hata(422, 'Görüşme notu en az 5 karakter olmalı.');
    const kayit: Gorusme = {
      id: `G-${Date.now().toString(36)}`, ogrenciNo: o.no, ogrenciAd: o.ad, tarih: g.tarih ?? new Date().toISOString(),
      kanal: g.kanal, kategoriId: g.kategoriId, not: g.not.trim(), kararlar: (g.kararlar ?? '').trim(),
      takipTarihi: g.takipTarihi || undefined, randevuId: g.randevuId,
      yonlendirme: g.yonlendirmeBirim ? { birim: g.yonlendirmeBirim, durum: 'bekliyor' } : undefined,
      yazan: d.danisman.ad,
    };
    d.gorusmeler = [kayit, ...(d.gorusmeler ?? [])];
    yaz(d);
    return bekle(kayit);
  },

  gorusmeGuncelle(id, g) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Görüşme kaydını yalnızca danışman günceller.');
    const kayit = (d.gorusmeler ?? []).find((x) => x.id === id);
    if (!kayit || !notErisimi(d, kayit.ogrenciNo)) return hata(404, 'Görüşme kaydı bulunamadı.');
    if (g.takipTamam !== undefined) kayit.takipTamam = g.takipTamam;
    if (g.yonlendirmeSonuc !== undefined && kayit.yonlendirme) kayit.yonlendirme = { ...kayit.yonlendirme, durum: 'sonuclandi', sonuc: g.yonlendirmeSonuc.trim() };
    yaz(d);
    return bekle(kayit);
  },

  // ---------- Öğrencinin beyan bilgileri ve bursları ----------
  bilgilerim() {
    const d = durum();
    if (d.rol !== 'ogrenci') return hata(403, 'Bu bilgiler yalnızca öğrencinin kendisine açık.');
    return bekle(bilgiler(d, d.aktifOgrenciNo));
  },

  profilKaydet(girdi) {
    const d = durum();
    if (d.rol !== 'ogrenci') return hata(403, 'Bilgileri yalnızca öğrencinin kendisi günceller.');
    const g = profilTemizle(girdi);
    const h = profilHatasi(g);
    if (h) return hata(400, h);
    const { riza: _r, ...alanlar } = g; void _r;
    const simdi = simdiIso();
    const onceki = d.profiller?.[d.aktifOgrenciNo];
    d.profiller = { ...d.profiller, [d.aktifOgrenciNo]: { ...alanlar, guncelleme: simdi, ...(ozelAlanDoluMu(alanlar) ? { rizaZamani: onceki?.rizaZamani ?? simdi } : {}) } };
    yaz(d);
    return bekle(bilgiler(d, d.aktifOgrenciNo));
  },

  burslarKaydet(girdiler) {
    const d = durum();
    if (d.rol !== 'ogrenci') return hata(403, 'Bursları yalnızca öğrencinin kendisi günceller.');
    const sonuc = burslariKur(girdiler, STANDART_BURSLAR, (i) => `BR-${Date.now().toString(36)}-${i + 1}`);
    if ('hata' in sonuc) return hata(400, sonuc.hata);
    d.burslar = { ...d.burslar, [d.aktifOgrenciNo]: sonuc.burslar };
    yaz(d);
    return bekle(bilgiler(d, d.aktifOgrenciNo));
  },

  // Kriterler kişisel veri değildir: giriş yapan herkes okur (öğrenci puanlamanın nasıl yapıldığını görür).
  bursKriterleri() {
    const d = durum();
    if (!d.girisYapti) return hata(401, 'Giriş yapılmadı.');
    return bekle(kriterler(d));
  },

  bursKriterleriKaydet(liste) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const h = bursKriterleriHatasi(liste);
    if (h) return hata(400, h);
    d.bursKriterleri = { kriterler: bursKriterleriniTemizle(liste), guncelleme: simdiIso(), guncelleyen: hocaYoneticisi(d).ad };
    yaz(d);
    return bekle(d.bursKriterleri);
  },

  // ---------- İstatistik ----------
  istatistikler() {
    const d = durum();
    const ilkYanitlar = d.talepler
      .map((t) => {
        const ilk = t.gecmis.find((g) => g.yazar !== 'Sistem' && g.yazar !== t.ogrenciAd);
        return ilk ? +new Date(ilk.zaman) - +new Date(t.olusturma) : null;
      })
      .filter((x): x is number => x != null);
    const ort = ilkYanitlar.length ? ilkYanitlar.reduce((a, b) => a + b, 0) / ilkYanitlar.length : 0;
    return bekle({
      toplamTalep: d.talepler.length,
      cozulen: d.talepler.filter((t) => !ACIK_DURUMLAR.includes(t.durum)).length,
      acikTalep: d.talepler.filter((t) => ACIK_DURUMLAR.includes(t.durum)).length,
      ortIlkYanitSaat: Math.round(ort / 3600e3),
      kategoriSayisi: KATEGORILER.length,
      birimSayisi: new Set(KATEGORILER.map((k) => k.birim)).size,
      randevu: d.randevular.filter((r) => r.durum !== 'iptal').length,
    });
  },

  // ---------- Dijital başvurular ----------
  formlar: () => bekle(FORMLAR),

  basvuruListele(filtre = {}) {
    const d = durum();
    let liste = erisilebilir(d);
    if (filtre.ogrenciNo) liste = liste.filter((b) => b.ogrenci.no === filtre.ogrenciNo);
    if (filtre.durum === 'acik') liste = liste.filter(acikBasvuruMu);
    else if (filtre.durum === 'kapali') liste = liste.filter((b) => !acikBasvuruMu(b));
    else if (filtre.durum === 'onayimda') liste = liste.filter((b) => !!kararYetkisi(d, b));
    else if (filtre.durum) liste = liste.filter((b) => b.durum === filtre.durum);
    return bekle([...liste].sort((a, b) => +new Date(b.guncelleme) - +new Date(a.guncelleme)).map((b) => basvuruCikti(d, b)));
  },

  basvuruGetir(no) {
    const d = durum();
    const b = basvuruBul(d, no);
    return b ? bekle(basvuruCikti(d, b)) : hata(404, 'Başvuru bulunamadı.');
  },

  basvuruOlustur(girdi) {
    const d = durum();
    const danisman = d.rol === 'danisman';
    if (d.rol === 'yonetici') return hata(403, 'Yönetici öğrenci adına başvuru açmaz.');
    const kanal: BasvuruKanali = danisman ? (girdi.kanal === 'eposta' ? 'eposta' : 'kagit') : 'sistem';
    const ogrenci = danisman
      ? d.ogrenciler.find((o) => o.no === girdi.ogrenciNo && o.danismanId === d.danisman.id)
      : aktifOgrenci(d);
    if (!ogrenci) return hata(400, 'Öğrenci danışanların arasında bulunamadı.');
    if (statuKapaliMi(ogrenci.statu)) return hata(403, `Öğrencinin kaydı kapalı (${STATULER[ogrenci.statu!].ad}); yeni başvuru açılamaz.`);
    // ÇAP/yan dal programına ait başvuruda danışman adımı o programın danışmanına gider.
    const ek = girdi.program ? (ogrenci.ekDanismanlar ?? []).find((e) => e.program === girdi.program) : undefined;
    if (girdi.program && !ek) return hata(400, 'Bu programda kaydın görünmüyor.');
    const s = basvuruDenetle(d, girdi.formId, girdi.degerler, girdi.ekler, kanal);
    if ('hata' in s) return hata(400, s.hata!);
    const simdi = simdiIso();
    d.sonBasvuruSira += 1;
    const yazar = kullaniciAdi(d);
    const b: Basvuru = {
      no: basvuruNoUret(d.sonBasvuruSira), formId: s.form.id, formAd: s.form.ad, ogrenci: ogrenciOzeti(d, ogrenci),
      degerler: girdi.degerler, ekler: s.ekListe, adimlar: adimlariKur(s.form), durum: 'onayda', kanal, gizli: !!s.form.gizli,
      danismanId: ek?.danismanId ?? ogrenci.danismanId, ...(ek ? { program: ek.program } : {}),
      sonTarih: sonTarihHesapla(s.form, girdi.degerler), dogrulamaKodu: dogrulamaKoduUret(), olusturma: simdi, guncelleme: simdi,
      gecmis: [{ zaman: simdi, yazar, metin: danisman
        ? `Danışman ${kanal === 'eposta' ? 'e-postayla' : 'kâğıtla'} gelen başvuruyu sisteme kaydetti; ${s.form.onayZinciri[0]?.ad} onayına iletildi.`
        : `Başvuru gönderildi; ${s.form.onayZinciri[0]?.ad} onayına iletildi.` }],
    };
    d.basvurular.unshift(b);
    if (b.formId === DANISMAN_DEGISIKLIGI_FORMU) {
      // Bölüm başkanı varsa ve talep onun hakkında değilse ilk adım ona; yönetici her durumda haberdar.
      const { bb, cakisma } = bolumAdimiDurumu(d, b);
      if (bb && !cakisma) bildir(d, `danisman:${bb.id}`, { baslik: 'Danışman değişikliği talebi', metin: `${ogrenci.ad} (${ogrenci.no}) danışman değişikliği istedi; bölüm başkanlığı görüşün bekleniyor.`, baglanti: `/basvurular/${b.no}` });
      bildir(d, 'yonetici:*', { baslik: 'Yeni danışman değişikliği talebi', metin: `${ogrenci.ad} (${ogrenci.no}) danışman değişikliği istedi.`, baglanti: '/danisman-degisikligi' });
    } else if (!danisman) siradakineBildir(d, b, 'Yeni dilekçe');
    yaz(d);
    return bekle(basvuruCikti(d, b));
  },

  basvuruGuncelle(no, girdi) {
    const d = durum();
    if (d.rol !== 'ogrenci') return hata(403, 'Başvuruyu yalnızca sahibi düzeltebilir.');
    const b = basvuruBul(d, no);
    if (!b) return hata(404, 'Başvuru bulunamadı.');
    if (b.durum !== 'duzeltme') return hata(400, 'Yalnızca düzeltmeye iade edilen başvuru güncellenebilir.');
    const s = basvuruDenetle(d, b.formId, girdi.degerler, girdi.ekler, 'sistem');
    if ('hata' in s) return hata(400, s.hata!);
    const guncel = yenidenGonder({ ...b, degerler: girdi.degerler, ekler: s.ekListe, sonTarih: sonTarihHesapla(s.form, girdi.degerler) }, simdiIso(), kullaniciAdi(d));
    siradakineBildir(d, guncel, 'Dilekçe düzeltildi');
    return basvuruYaz(d, guncel);
  },

  basvuruKarar(no, girdi) {
    const d = durum();
    if (d.rol === 'ogrenci') return hata(403, 'Kararı yalnızca yetkili verir.');
    const b = basvuruBul(d, no); // yönetici yalnızca kendi işlediği formları bulur
    if (!b) return hata(404, 'Başvuru bulunamadı.');
    const adim = aktifAdim(b);
    const yetki = kararYetkisi(d, b);
    if (!yetki) {
      if (adim?.ad === BOLUM_ADIMI && bolumAdimiDurumu(d, b).bb) return hata(403, 'Bu adımı bölüm başkanı onaylar.');
      return hata(403, b.durum === 'onayda' ? 'Bu adımda karar yetkin yok.' : 'Yalnızca onay sürecindeki başvuruya karar verilebilir.');
    }
    // Kararı verenin sıfatı geçmişe yazılır: vekil, bölüm başkanı ya da birim adına kaydeden.
    const kaydeden = kullaniciAdi(d);
    const asil = hocaBul(d, basvuruDanismani(d, b));
    const yazar = yetki.sifat === 'vekil' ? `${kaydeden} (vekâleten, ${asil ? hocaAdi(asil) : 'danışman'} yerine)`
      : yetki.sifat === 'bolum-baskani' ? `${adim!.ad} (${kaydeden})`
      : yetki.sifat === 'birim-adina' ? `${adim!.ad} (kaydeden: ${kaydeden})` : kaydeden;
    let sonuc: Basvuru;
    try { sonuc = kararUygula(b, girdi.karar, yazar, girdi.not, simdiIso(), girdi.kararNo?.trim() || undefined, kullaniciKimligi(d)); }
    catch (e) { return hata(400, (e as Error).message); }

    // Danışman değişikliğinin son onayı atamayı değiştirir: yeni danışman zorunlu.
    if (b.formId === DANISMAN_DEGISIKLIGI_FORMU && sonuc.durum === 'onaylandi') {
      const ogr = d.ogrenciler.find((o) => o.no === b.ogrenci.no);
      if (!ogr) return hata(404, 'Öğrenci bulunamadı.');
      const h = hocalar(d).find((x) => x.id === girdi.yeniDanismanId);
      if (!h || !h.aktif || !h.danismanlik) return hata(400, 'Onaylamak için danışmanlık yapan aktif bir öğretim elemanını yeni danışman olarak seç.');
      if (h.id === ogr.danismanId) return hata(400, 'Seçilen öğretim elemanı zaten öğrencinin danışmanı.');
      atamaYap(d, [ogr], h, { neden: 'danisman-degisikligi', aciklama: `${b.no} numaralı danışman değişikliği başvurusu onaylandı.`, yapan: kaydeden, basvuruNo: b.no });
      const yeniAd = hocadanDanisman(h, AKADEMIK_BIRIMLER).ad;
      sonuc = { ...sonuc, gecmis: [...sonuc.gecmis, { zaman: simdiIso(), yazar: 'Sistem', metin: `Yeni danışman: ${yeniAd}. Atama güncellendi.` }] };
    }
    // Kararın gerekçesi bildirime yazılmaz; öğrenci başvurunun sayfasında okur.
    const [baslik, metin] = sonuc.durum === 'onaylandi' ? ['Başvurun onaylandı', 'bütün onaylar tamamlandı.']
      : sonuc.durum === 'reddedildi' ? ['Başvurun reddedildi', 'gerekçesi başvurunun sayfasında.']
      : sonuc.durum === 'duzeltme' ? ['Başvurun düzeltme için geri gönderildi', 'istenen düzeltmeyi yapıp yeniden gönder.']
      : ['Başvurun ilerledi', `${adim!.ad} onayladı; sırada ${aktifAdim(sonuc)?.ad} var.`];
    bildir(d, `ogrenci:${b.ogrenci.no}`, { baslik, metin: `${b.no} · ${b.formAd}: ${metin}`, baglanti: `/basvurular/${b.no}` });
    siradakineBildir(d, sonuc, 'Onayını bekleyen dilekçe');
    return basvuruYaz(d, sonuc);
  },

  basvuruGeriCek(no) {
    const d = durum();
    if (d.rol !== 'ogrenci') return hata(403, 'Başvuruyu yalnızca sahibi geri çekebilir.');
    const b = basvuruBul(d, no);
    if (!b) return hata(404, 'Başvuru bulunamadı.');
    try { return basvuruYaz(d, geriCek(b, simdiIso(), kullaniciAdi(d))); }
    catch (e) { return hata(400, (e as Error).message); }
  },

  basvuruIceAktar(satirlar) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Toplu içe aktarımı yalnızca danışman yapabilir.');
    if (satirlar.length > 500) return hata(400, 'Tek seferde en fazla 500 satır içe aktarılabilir.');
    const eklenen: string[] = [];
    const hatalar: { satir: number; mesaj: string }[] = [];
    satirlar.forEach((r, i) => {
      const ogrenci = d.ogrenciler.find((o) => o.no === r.ogrenciNo && o.danismanId === d.danisman.id);
      if (!ogrenci) { hatalar.push({ satir: i + 1, mesaj: `${r.ogrenciNo}: danışanların arasında böyle bir öğrenci yok.` }); return; }
      const s = basvuruDenetle(d, r.formId, r.degerler, [], 'ice-aktarim');
      if ('hata' in s) { hatalar.push({ satir: i + 1, mesaj: `${r.ogrenciNo}: ${s.hata}` }); return; }
      const simdi = simdiIso();
      d.sonBasvuruSira += 1;
      const b: Basvuru = {
        no: basvuruNoUret(d.sonBasvuruSira), formId: s.form.id, formAd: s.form.ad, ogrenci: ogrenciOzeti(d, ogrenci),
        degerler: r.degerler, ekler: [], adimlar: adimlariKur(s.form), durum: 'onayda', kanal: 'ice-aktarim', gizli: !!s.form.gizli, danismanId: ogrenci.danismanId,
        sonTarih: sonTarihHesapla(s.form, r.degerler), dogrulamaKodu: dogrulamaKoduUret(), olusturma: simdi, guncelleme: simdi,
        gecmis: [{ zaman: simdi, yazar: d.danisman.ad, metin: 'Toplu içe aktarımla sisteme alındı.' }],
      };
      d.basvurular.unshift(b);
      eklenen.push(b.no);
    });
    yaz(d);
    return bekle({ eklenen, hatalar });
  },

  async dosyaYukle(dosya) {
    if (dosya.size > DOSYA_EN_FAZLA) return hata(400, 'Dosya en fazla 10 MB olabilir.');
    if (!DOSYA_TURLERI.includes(dosya.type)) return hata(400, 'Yalnızca PDF, JPG ve PNG yüklenebilir.');
    const d = durum();
    const kayit: MockDosya = {
      id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, ad: dosya.name, boyut: dosya.size, tur: dosya.type,
      sha256: await sha256(dosya), yukleme: simdiIso(), yukleyen: kullaniciKimligi(d),
    };
    icerikler.set(kayit.id, dosya);
    d.dosyalar.push(kayit);
    yaz(d);
    const { yukleyen: _y, ...meta } = kayit;
    void _y;
    return bekle(meta);
  },

  dosyaIndir(id) {
    const d = durum();
    const kayit = d.dosyalar.find((f) => f.id === id);
    const gorur = kayit && (kayit.yukleyen === kullaniciKimligi(d) || erisilebilir(d).some((b) => b.ekler.some((e) => e.dosya.id === id))
      || (d.rol === 'danisman' && d.talepler.some((t) => !t.gizli && danisanimMi(d, t.ogrenciNo) && t.ekler.some((e) => e.dosyaId === id))));
    if (!kayit || !gorur) return hata(404, 'Dosya bulunamadı.');
    const blob = icerikler.get(id) ?? (id.startsWith(DEMO_DOSYA_ON_EKI) ? new Blob([ornekPdf(kayit.ad) as BlobPart], { type: 'application/pdf' }) : null);
    if (!blob) return hata(410, 'Demo modunda yüklenen dosyaların içeriği sayfa yenilenince silinir.');
    return new Promise<Blob>((r) => setTimeout(() => r(blob), API.mockGecikmeMs));
  },

  // ---------- Yönetim (süper yönetici) ----------
  // Birim kataloğu herkese açık (kişisel veri yok); yazma uçları yalnızca yöneticiye.
  birimler: () => bekle(AKADEMIK_BIRIMLER),

  hocaListele() {
    const d = durum();
    return yoneticiDegil(d) ?? bekle(hocalar(d).map((h) => hocaCikti(d, h))
      .sort((a, b) => a.bolumId.localeCompare(b.bolumId) || a.soyad.localeCompare(b.soyad, 'tr')));
  },

  hocaEkle(girdi) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const g = hocaGirdisiniTemizle(girdi);
    const hatalar = Object.values(hocaDogrula(g, AKADEMIK_BIRIMLER, hocalar(d).map((h) => h.eposta)));
    if (hatalar.length) return hata(400, hatalar[0]!);
    const baskan = g.bolumBaskani ? baskanCakismasi(d, g, undefined) : null;
    if (baskan) return hata(400, baskan);
    const h: MockHoca = { ...g, id: `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, aktif: true, olusturma: simdiIso() };
    d.hocalar = [...hocalar(d), h];
    yaz(d);
    return bekle(hocaCikti(d, h));
  },

  hocaGuncelle(id, girdi) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const mevcut = hocalar(d).find((h) => h.id === id);
    if (!mevcut) return hata(404, 'Öğretim elemanı bulunamadı.');
    const g = hocaGirdisiniTemizle(girdi);
    const hatalar = Object.values(hocaDogrula(g, AKADEMIK_BIRIMLER, hocalar(d).filter((h) => h.id !== id).map((h) => h.eposta)));
    if (hatalar.length) return hata(400, hatalar[0]!);
    // Danışanı olan hoca pasife alınamaz ya da danışmanlıktan çıkarılamaz: öğrenciler danışmansız kalmasın.
    const n = danisanSayisi(d, id);
    if (n && (!g.aktif || !g.danismanlik)) return hata(400, `Önce ${n} danışan öğrencisini başka bir danışmana ata.`);
    const baskan = g.bolumBaskani && g.aktif ? baskanCakismasi(d, g, id) : null;
    if (baskan) return hata(400, baskan);
    // Vekâlet: undefined → değişmez, null → kaldırılır.
    if (g.vekalet) {
      const adaylar = hocalar(d).filter((x) => x.aktif && x.danismanlik && x.id !== id).map((x) => x.id);
      const vh = vekaletHatasi(g.vekalet, id, adaylar);
      if (vh) return hata(400, vh);
      if (hocaBul(d, g.vekalet.vekilId)?.vekalet && vekaletAktifMi(hocaBul(d, g.vekalet.vekilId)!.vekalet)) return hata(400, 'Seçilen vekil şu an kendisi izinde.');
    }
    const { vekalet, ...kalan } = g;
    const h: MockHoca = { ...mevcut, ...kalan, id, olusturma: mevcut.olusturma };
    if (vekalet === null) delete h.vekalet;
    else if (vekalet) h.vekalet = { ...vekalet, neden: vekalet.neden.trim() };
    d.hocalar = hocalar(d).map((x) => (x.id === id ? h : x));
    if (d.danisman.id === id) d.danisman = hocadanDanisman(h, AKADEMIK_BIRIMLER);
    // Yeni ya da değişen vekâlette vekil, asıl danışman ve danışanlar bilgilendirilir (A3.1).
    const onceki = mevcut.vekalet;
    if (vekalet && (onceki?.vekilId !== vekalet.vekilId || onceki.bas !== vekalet.bas || onceki.bit !== vekalet.bit)) {
      const vekil = hocaBul(d, vekalet.vekilId)!;
      const asilAd = hocaAdi(h);
      const tarih = (s: string) => s.split('-').reverse().join('.');
      bildir(d, `danisman:${vekil.id}`, { baslik: 'Danışmanlık vekâleti', metin: `${tarih(vekalet.bas)}–${tarih(vekalet.bit)} arasında ${asilAd} yerine danışmanlık vekâleti sana verildi. Onayları sen verirsin; asıl danışmanın notlarını göremezsin.`, baglanti: '/ogrencilerim' });
      bildir(d, `danisman:${id}`, { baslik: 'Vekilin atandı', metin: `${tarih(vekalet.bas)}–${tarih(vekalet.bit)} arasında vekilin ${hocaAdi(vekil)}.` });
      for (const o of d.ogrenciler.filter((x) => x.danismanId === id && !statuKapaliMi(x.statu))) {
        bildir(d, `ogrenci:${o.no}`, { baslik: 'Danışmanın izinde', metin: `${tarih(vekalet.bas)}–${tarih(vekalet.bit)} arasında onay ve randevular için muhatabın ${hocaAdi(vekil)}.`, baglanti: '/randevu' });
      }
    }
    yaz(d);
    return bekle(hocaCikti(d, h));
  },

  // Statü OBİS'ten gelir; pilotta yönetici işler. Kaydı kapanan öğrencinin açık işleri kapanır.
  ogrenciStatusuGuncelle(no, { statu, aciklama }) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const o = ogrenciBul(d, no);
    if (!o) return hata(404, 'Öğrenci bulunamadı.');
    if (!STATULER[statu]) return hata(400, 'Geçersiz statü.');
    if (aciklama.trim().length < 3) return hata(400, 'Statü değişikliğinin gerekçesini ya da karar bilgisini yaz.');
    const eski = o.statu ?? 'aktif';
    if (eski === statu) return bekle(o);
    o.statu = statu;
    const simdi = simdiIso();
    if (statuKapaliMi(statu)) {
      const metin = `Öğrencinin kaydı kapandı (${STATULER[statu].ad}); açık işlem sistem tarafından kapatıldı.`;
      d.basvurular = d.basvurular.map((b) => b.ogrenci.no === no && acikBasvuruMu(b)
        ? { ...b, durum: 'geri-cekildi' as const, guncelleme: simdi, gecmis: [...b.gecmis, { zaman: simdi, yazar: 'Sistem', metin }] } : b);
      for (const t of d.talepler.filter((x) => x.ogrenciNo === no && ACIK_DURUMLAR.includes(x.durum))) {
        t.durum = 'kapandi';
        t.guncelleme = simdi;
        t.gecmis.push({ zaman: simdi, tur: 'durum', durum: 'kapandi', metin, yazar: 'Sistem' });
      }
      for (const r of d.randevular.filter((x) => x.ogrenciNo === no && x.durum !== 'iptal' && +new Date(x.bas) > Date.now())) r.durum = 'iptal';
    }
    const danismanlar = [o.danismanId, ...(o.ekDanismanlar ?? []).map((e) => e.danismanId)];
    for (const id of danismanlar) bildir(d, `danisman:${id}`, { baslik: 'Öğrenci statüsü değişti', metin: `${o.ad} (${o.no}): ${STATULER[eski].ad} → ${STATULER[statu].ad}.` });
    yaz(d);
    return bekle(o);
  },

  // ÇAP / yan dal danışmanları (program başına bir danışman). Değişen her satır geçmişe yazılır.
  ekDanismanlarGuncelle(no, ekler) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const o = ogrenciBul(d, no);
    if (!o) return hata(404, 'Öğrenci bulunamadı.');
    const programlar = new Set<string>();
    for (const e of ekler) {
      const h = hocaBul(d, e.danismanId);
      if (!e.program.trim()) return hata(400, 'Program adını yaz.');
      if (programlar.has(e.program.trim())) return hata(400, `${e.program} iki kez yazılmış.`);
      programlar.add(e.program.trim());
      if (e.tur !== 'cap' && e.tur !== 'yandal') return hata(400, 'Tür çift ana dal ya da yan dal olmalı.');
      if (!h || !h.aktif || !h.danismanlik) return hata(400, `${e.program}: seçilen öğretim elemanı danışmanlık yapmıyor ya da pasif.`);
      if (e.danismanId === o.danismanId) return hata(400, `${e.program}: ana program danışmanı ayrıca program danışmanı olamaz.`);
    }
    const onceki = o.ekDanismanlar ?? [];
    const yeni = ekler.map((e) => ({ ...e, program: e.program.trim() }));
    o.ekDanismanlar = yeni;
    const yapan = hocaYoneticisi(d).ad;
    for (const e of yeni) {
      const eskisi = onceki.find((x) => x.program === e.program);
      if (eskisi?.danismanId === e.danismanId) continue;
      const h = hocaBul(d, e.danismanId)!;
      const eh = hocaBul(d, eskisi?.danismanId);
      d.atamalar = [{
        id: `A${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, zaman: simdiIso(), ogrenciNo: o.no, ogrenciAd: o.ad,
        ...(eh ? { eskiDanismanId: eh.id, eskiDanismanAd: hocaAdi(eh) } : {}),
        yeniDanismanId: h.id, yeniDanismanAd: hocaAdi(h), neden: 'yonetici', yapan,
        aciklama: `${e.tur === 'cap' ? 'Çift ana dal' : 'Yan dal'} danışmanı: ${e.program}`,
      }, ...(d.atamalar ?? [])];
      bildir(d, `danisman:${h.id}`, { baslik: 'Yeni program danışanı', metin: `${o.ad} (${o.no}) için ${e.program} ${e.tur === 'cap' ? 'çift ana dal' : 'yan dal'} danışmanı oldun.`, baglanti: `/ogrenci/${o.no}` });
      bildir(d, `ogrenci:${o.no}`, { baslik: 'Program danışmanın atandı', metin: `${e.program} programı için danışmanın ${hocaAdi(h)}.` });
    }
    yaz(d);
    return bekle(o);
  },

  yonetimOgrencileri() {
    const d = durum();
    return yoneticiDegil(d) ?? bekle([...d.ogrenciler].sort((a, b) => a.bolum.localeCompare(b.bolum, 'tr') || a.ad.localeCompare(b.ad, 'tr')));
  },

  danismanAta({ ogrenciNolar, hocaId, aciklama }) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const h = hocalar(d).find((x) => x.id === hocaId);
    if (!h || !h.aktif || !h.danismanlik) return hata(400, 'Seçilen öğretim elemanı danışmanlık yapmıyor ya da pasif.');
    if (!ogrenciNolar.length) return hata(400, 'En az bir öğrenci seç.');
    if ((aciklama ?? '').trim().length < 5) return hata(400, 'Atamanın gerekçesini yaz (denetim kaydına girer).');
    const bilinmeyen = ogrenciNolar.find((no) => !d.ogrenciler.some((o) => o.no === no));
    if (bilinmeyen) return hata(404, `${bilinmeyen} numaralı öğrenci bulunamadı.`);
    const guncellenen = atamaYap(d, d.ogrenciler.filter((o) => ogrenciNolar.includes(o.no)), h, { neden: 'yonetici', aciklama: aciklama.trim(), yapan: hocaYoneticisi(d).ad });
    yaz(d);
    return bekle({ guncellenen });
  },

  atamaGecmisi({ ogrenciNo } = {}) {
    const d = durum();
    return yoneticiDegil(d) ?? bekle((d.atamalar ?? []).filter((a) => !ogrenciNo || a.ogrenciNo === ogrenciNo));
  },

  // ---------- İçerik (süper yönetici) ----------
  duyuruEkle(g) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const h = duyuruHatasi(g);
    if (h) return hata(400, h);
    const yeni: Duyuru = { ...g, id: yeniKimlik('n'), baslik: g.baslik.trim(), ozet: g.ozet.trim() };
    d.duyurular = [yeni, ...d.duyurular];
    yaz(d);
    return bekle(yeni);
  },
  duyuruGuncelle(id, g) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const h = duyuruHatasi(g);
    if (h) return hata(400, h);
    if (!d.duyurular.some((x) => x.id === id)) return hata(404, 'Duyuru bulunamadı.');
    const yeni: Duyuru = { ...g, id, baslik: g.baslik.trim(), ozet: g.ozet.trim() };
    d.duyurular = d.duyurular.map((x) => (x.id === id ? yeni : x));
    yaz(d);
    return bekle(yeni);
  },
  duyuruSil(id) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    d.duyurular = d.duyurular.filter((x) => x.id !== id);
    yaz(d);
    return bekle(undefined);
  },
  sssEkle(g) {
    const d = durum();
    const h = sssHatasi(g);
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    if (h) return hata(400, h);
    const yeni: Sss = { id: yeniKimlik('s'), kategoriId: g.kategoriId, soru: g.soru.trim(), cevap: g.cevap.trim() };
    d.sss = [...sssListesi(d), yeni];
    yaz(d);
    return bekle(yeni);
  },
  sssGuncelle(id, g) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const h = sssHatasi(g);
    if (h) return hata(400, h);
    if (!sssListesi(d).some((x) => x.id === id)) return hata(404, 'Soru bulunamadı.');
    const yeni: Sss = { id, kategoriId: g.kategoriId, soru: g.soru.trim(), cevap: g.cevap.trim() };
    d.sss = sssListesi(d).map((x) => (x.id === id ? yeni : x));
    yaz(d);
    return bekle(yeni);
  },
  sssSil(id) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    d.sss = sssListesi(d).filter((x) => x.id !== id);
    yaz(d);
    return bekle(undefined);
  },
  kategoriGuncelle(id, g) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const h = kategoriHatasi(g);
    if (h) return hata(400, h);
    if (!KATEGORILER.some((k) => k.id === id)) return hata(404, 'Konu bulunamadı.');
    d.kategoriAyarlari = { ...d.kategoriAyarlari, [id]: { slaGun: g.slaGun, ozet: g.ozet.trim() } };
    yaz(d);
    return bekle(kategoriler(d).find((k) => k.id === id)!);
  },
  birimIletisimleri() {
    const d = durum();
    return yoneticiDegil(d) ?? bekle(birimListesi(d));
  },
  birimIletisimKaydet({ birim, eposta }) {
    const d = durum();
    const yetki = yoneticiDegil(d);
    if (yetki) return yetki;
    const e = (eposta ?? '').trim().toLowerCase();
    if (e && !/^[^\s@]+@([a-z0-9-]+\.)*selcuk\.edu\.tr$/.test(e)) return hata(400, 'Birimin selcuk.edu.tr uzantılı adresini yaz.');
    const { [birim]: _eski, ...kalan } = d.birimEpostalari ?? {};
    void _eski;
    d.birimEpostalari = e ? { ...kalan, [birim]: e } : kalan;
    yaz(d);
    return bekle(birimListesi(d));
  },

  // ---------- Eşitleme ve erişim kayıtları (süper yönetici) ----------
  // Sahte backend'in dış bağlantısı yoktur: eşitleme ve e-posta kapalı görünür.
  esitlemeDurumu() {
    return yoneticiDegil(durum()) ?? bekle({ etkin: false, aralikDakika: 360, calisiyor: false, epostaEtkin: false, epostaBekleyen: 0, epostaBasarisiz: 0, kayitlar: [] });
  },
  esitlemeCalistir() {
    return yoneticiDegil(durum()) ?? hata(400, "Öğrenci API'si bağlı değil.");
  },
  erisimKayitlari({ ogrenciNo, kisi } = {}) {
    const d = durum();
    const q = normallestir(kisi ?? '');
    return yoneticiDegil(d) ?? bekle((d.erisimKayitlari ?? [])
      .filter((x) => (!ogrenciNo?.trim() || x.ogrenciNo === ogrenciNo.trim()) && (!q || normallestir(x.kullaniciAd).includes(q))).slice(0, 300));
  },

  // ---------- Bildirimler ----------
  bildirimler() {
    const d = durum();
    if (!d.girisYapti) return hata(401, 'Giriş yapılmadı.');
    return bekle((d.bildirimler ?? []).filter((b) => benimMi(d, b)).map(({ alici: _a, ...b }) => { void _a; return b; }));
  },

  bildirimleriOku(idler) {
    const d = durum();
    for (const b of d.bildirimler ?? []) if (benimMi(d, b) && (!idler || idler.includes(b.id))) b.okundu = true;
    yaz(d);
    return bekle(undefined);
  },

  // ---------- Geliştirme ----------
  demoSifirla() {
    const d = ornekVeriUret();
    const once = durum();
    d.rol = once.rol;
    d.girisYapti = once.girisYapti;
    d.aktifOgrenciNo = once.aktifOgrenciNo;
    d.aktifYoneticiId = once.aktifYoneticiId;
    yaz(d);
    return bekle(true);
  },
};

// ---------- Erişim kaydı (KVKK) ----------
// .NET'teki [Denetim] niteliğinin karşılığı: danışman ve yöneticinin gördüğü kişisel veri ve yaptığı
// işlem yazılır; aynı okuma 10 dakikada bir kez, her değişiklik ayrı ayrı.
type Hedef = { ogrenciNo?: string; nesne?: string };
type Denetlenen = { [K in keyof DanismanlikApi]?: { islem: string; okuma?: boolean; hedef?: (sonuc: Awaited<ReturnType<DanismanlikApi[K]>>, ilk: Parameters<DanismanlikApi[K]>[0]) => Hedef } };
const talepHedefi = (t: Talep): Hedef => ({ ogrenciNo: t.ogrenciNo, nesne: t.id });
const basvuruHedefi = (b: Basvuru): Hedef => ({ ogrenciNo: b.ogrenci.no, nesne: b.no });
const DENETIM: Denetlenen = {
  talepGetir: { islem: 'Talebi görüntüledi', okuma: true, hedef: talepHedefi },
  talepMesajEkle: { islem: 'Talebe yanıt yazdı', hedef: talepHedefi },
  talepDurumGuncelle: { islem: 'Talebin durumunu değiştirdi', hedef: talepHedefi },
  talepYonlendir: { islem: 'Talebi yönlendirdi', hedef: talepHedefi },
  danismanOgrencileri: { islem: 'Danışan listesini görüntüledi', okuma: true },
  bolumOgrencileri: { islem: 'Bölüm öğrencilerini görüntüledi', okuma: true },
  ogrencileriDavetEt: { islem: 'Öğrencileri görüşmeye çağırdı' },
  danismanNotuKaydet: { islem: 'Danışman notunu değiştirdi', hedef: (_s, no) => ({ ogrenciNo: no }) },
  gorusmeListele: { islem: 'Görüşme kayıtlarını görüntüledi', okuma: true, hedef: (_s, f) => ({ ogrenciNo: f?.ogrenciNo }) },
  gorusmeEkle: { islem: 'Görüşme kaydı ekledi', hedef: (g) => ({ ogrenciNo: g.ogrenciNo }) },
  gorusmeGuncelle: { islem: 'Görüşme kaydını güncelledi', hedef: (g) => ({ ogrenciNo: g.ogrenciNo }) },
  basvuruGetir: { islem: 'Başvuruyu görüntüledi', okuma: true, hedef: basvuruHedefi },
  basvuruOlustur: { islem: 'Öğrenci adına başvuru açtı', hedef: basvuruHedefi },
  basvuruKarar: { islem: 'Başvuruya karar verdi', hedef: basvuruHedefi },
  basvuruIceAktar: { islem: 'Toplu başvuru aktardı' },
  dosyaIndir: { islem: 'Dosya indirdi', okuma: true, hedef: (_s, id) => ({ nesne: id }) },
  yonetimOgrencileri: { islem: 'Öğrenci listesini görüntüledi', okuma: true },
  danismanAta: { islem: 'Danışman atadı' },
  ogrenciStatusuGuncelle: { islem: 'Öğrenci statüsünü değiştirdi', hedef: (o) => ({ ogrenciNo: o.no }) },
  ekDanismanlarGuncelle: { islem: 'ÇAP/yan dal danışmanını değiştirdi', hedef: (o) => ({ ogrenciNo: o.no }) },
};

function erisimYaz(islem: string, okuma: boolean, h: Hedef) {
  const d = durum();
  if (!d.girisYapti || d.rol === 'ogrenci') return;
  const kayit: ErisimKaydi = { id: yeniKimlik('E'), zaman: simdiIso(), kullaniciAd: kullaniciAdi(d), kullaniciRol: d.rol, islem, ...(h.ogrenciNo ? { ogrenciNo: h.ogrenciNo } : {}), ...(h.nesne ? { nesne: h.nesne } : {}) };
  const ayni = (x: ErisimKaydi) => x.kullaniciAd === kayit.kullaniciAd && x.islem === islem && x.ogrenciNo === kayit.ogrenciNo && x.nesne === kayit.nesne && Date.now() - +new Date(x.zaman) < 600e3;
  if (okuma && d.erisimKayitlari?.some(ayni)) return;
  d.erisimKayitlari = [kayit, ...(d.erisimKayitlari ?? [])].slice(0, 500);
  yaz(d);
}

export const mockApi: DanismanlikApi = { ...kaynakApi };
for (const [ad, { islem, okuma = false, hedef }] of Object.entries(DENETIM) as [keyof DanismanlikApi, { islem: string; okuma?: boolean; hedef?: (s: unknown, ilk: unknown) => Hedef }][]) {
  const asil = kaynakApi[ad] as (...a: unknown[]) => Promise<unknown>;
  (mockApi as unknown as Record<string, unknown>)[ad] = async (...a: unknown[]) => {
    const sonuc = await asil(...a);
    erisimYaz(islem, okuma, hedef?.(sonuc, a[0]) ?? {});
    return sonuc;
  };
}
