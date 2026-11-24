// Sahte backend: tüm veriyi tarayıcının localStorage'ında tutar ve gerçek bir
// API gibi Promise döndürür. .NET API hazır olduğunda VITE_API_MODU=http yapılır;
// hiçbir bileşen değişmez. Bu dosyadaki her fonksiyon aynı zamanda .NET
// uç noktalarının davranış şartnamesidir (MIMARI.md → API sözleşmesi).

import { API } from '@/config';
import { KATEGORILER } from '@/data/kategoriler';
import { SSS } from '@/data/sss';
import { FORMLAR } from '@/data/formlar';
import { DEMO_DOSYA_ON_EKI, DERS_KAYDI_TOHUM, ornekDanismanNotlari, ornekGecmisRandevular, ornekGorusmeler, ornekPdf, ornekVeriUret, type MockDosya, type MockDurum } from '@/data/ornekVeri';
import { acikTakipler } from '@/domain/danisman';
import { ACIK_DURUMLAR, DURUMLAR, slaBitisHesapla, talepNoUret } from '@/domain/talep';
import { slotlariUret } from '@/domain/randevu';
import {
  DOSYA_EN_FAZLA, DOSYA_TURLERI, acikBasvuruMu, adimlariKur, aktifAdim, basvuruNoUret, degerleriDogrula, dogrulamaKoduUret,
  eksikEkler, geriCek, kararUygula, sonTarihHesapla, yenidenGonder,
} from '@/domain/form';
import { normallestir } from '@/core/metin';
import type { Basvuru, BasvuruKanali, DanismanlikApi, FormDegerleri, Gorusme, Ogrenci, Talep } from '@/domain/tipler';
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
      return (bellek = d);
    }
  } catch { /* bozuk depo → yeniden üret */ }
  const yeni = ornekVeriUret();
  yaz(yeni);
  return yeni;
}

// Testler için: girişi eşzamanlı aç (render'dan önce) ve giriş durumunu oku.
export function mockOturumAc(rol: 'ogrenci' | 'danisman', ogrenciNo?: string) {
  const d = durum();
  d.rol = rol;
  d.girisYapti = true;
  if (ogrenciNo) d.aktifOgrenciNo = ogrenciNo;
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

// ---------- Başvuru yardımcıları (.NET BasvuruServisi'nin davranış şartnamesi) ----------
const kullaniciKimligi = (d: MockDurum) => (d.rol === 'danisman' ? d.danisman.id : d.aktifOgrenciNo);
const kullaniciAdi = (d: MockDurum) => (d.rol === 'danisman' ? d.danisman.ad : aktifOgrenci(d).ad);
// Öğrenci yalnızca kendi başvurularını; danışman danışanlarının GİZLİ OLMAYAN başvurularını görür.
const erisilebilir = (d: MockDurum) => d.rol === 'danisman'
  ? d.basvurular.filter((b) => !b.gizli && d.ogrenciler.some((o) => o.no === b.ogrenci.no && o.danismanId === d.danisman.id))
  : d.basvurular.filter((b) => b.ogrenci.no === d.aktifOgrenciNo);
const basvuruBul = (d: MockDurum, no: string) => erisilebilir(d).find((b) => b.no === no);
const basvuruYaz = (d: MockDurum, yeni: Basvuru) => { d.basvurular = d.basvurular.map((b) => (b.no === yeni.no ? yeni : b)); yaz(d); return bekle(yeni); };

function ogrenciOzeti(d: MockDurum, o: Ogrenci) {
  return { no: o.no, ad: o.ad, bolum: o.bolum, sinif: o.sinif, gano: o.gano, eposta: o.eposta, danismanAd: d.danisman.ad };
}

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

export const mockApi: DanismanlikApi = {
  // ---------- Oturum ----------
  oturum() {
    const d = durum();
    if (!d.girisYapti) return bekle(null);
    return bekle({ rol: d.rol, ogrenci: d.rol === 'ogrenci' ? aktifOgrenci(d) : null, danisman: d.danisman });
  },
  girisSecenekleri() {
    const d = durum();
    return bekle({
      ogrenciler: d.ogrenciler.map((o) => ({ no: o.no, ad: o.ad, bolum: o.bolum, sinif: o.sinif })),
      danismanlar: [{ id: d.danisman.id, ad: d.danisman.ad, bolum: d.danisman.bolum }],
    });
  },
  giris({ rol, kimlik }) {
    const d = durum();
    if (rol === 'ogrenci') {
      if (!d.ogrenciler.some((o) => o.no === kimlik)) return hata(401, 'Öğrenci bulunamadı.');
      d.aktifOgrenciNo = kimlik;
    } else if (kimlik !== d.danisman.id) return hata(401, 'Danışman bulunamadı.');
    d.rol = rol;
    d.girisYapti = true;
    yaz(d);
    return bekle({ rol, ogrenci: rol === 'ogrenci' ? aktifOgrenci(d) : null, danisman: d.danisman });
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
    yaz(d);
    return bekle({ rol });
  },

  // ---------- Katalog ----------
  kategoriler: () => bekle(KATEGORILER),
  sss: () => bekle(SSS),
  duyurular: () => bekle(durum().duyurular),

  // ---------- Talepler ----------
  talepListele(filtre = {}) {
    const d = durum();
    let liste = d.talepler;
    if (filtre.kapsam === 'benim') liste = liste.filter((t) => t.ogrenciNo === d.aktifOgrenciNo);
    // Gizli kategoriler (PDR, öğrenci hakları) akademik danışmanın kuyruğuna düşmez.
    if (filtre.kapsam === 'danisman') liste = liste.filter((t) => !t.gizli);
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
    const kat = KATEGORILER.find((k) => k.id === girdi.kategoriId);
    if (!kat) return hata(400, 'Geçersiz kategori.');
    if (!girdi.baslik.trim() || !girdi.aciklama.trim()) return hata(400, 'Başlık ve açıklama zorunludur.');
    const ogr = aktifOgrenci(d);
    const simdi = simdiIso();
    d.sonTalepSira += 1;
    const talep: Talep = {
      id: talepNoUret(d.sonTalepSira),
      ogrenciNo: ogr.no, ogrenciAd: ogr.ad,
      kategoriId: kat.id,
      baslik: girdi.baslik.trim(), aciklama: girdi.aciklama.trim(),
      oncelik: girdi.oncelik, durum: 'alindi',
      gizli: !!kat.gizli || girdi.gizli,
      iletisim: girdi.iletisim, ekler: girdi.ekler,
      atananBirim: kat.birim,
      olusturma: simdi, guncelleme: simdi,
      slaBitis: slaBitisHesapla(simdi, kat.slaGun, girdi.oncelik).toISOString(),
      gecmis: [{ zaman: simdi, tur: 'durum', durum: 'alindi', metin: `Talep oluşturuldu ve ${kat.birim} birimine yönlendirildi.`, yazar: 'Sistem' }],
      mesajlar: [],
    };
    d.talepler.unshift(talep);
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
    yaz(d);
    return bekle(t);
  },

  // ---------- Randevular ----------
  randevuSlotlari({ gunSayisi = 10 } = {}) {
    const d = durum();
    const dolu = new Set(d.randevular.filter((r) => r.durum !== 'iptal').map((r) => r.bas));
    return bekle({ danisman: d.danisman, gunler: slotlariUret({ ofisSaatleri: d.danisman.ofisSaatleri, gunSayisi, dolu }) });
  },

  randevuOlustur(girdi) {
    const d = durum();
    if (d.randevular.some((r) => r.bas === girdi.bas && r.durum !== 'iptal')) return hata(409, 'Bu saat az önce doldu, lütfen başka bir saat seç.');
    const ogr = aktifOgrenci(d);
    const r = {
      id: `R${Date.now()}`, danismanId: d.danisman.id, ogrenciNo: ogr.no, ogrenciAd: ogr.ad,
      ...girdi, sureDk: 20, durum: 'onaylandi' as const, olusturma: simdiIso(),
    };
    d.randevular.push(r);
    yaz(d);
    return bekle(r);
  },

  randevuListele({ kapsam = 'benim' } = {}) {
    const d = durum();
    let liste = d.randevular.filter((r) => r.durum !== 'iptal');
    if (kapsam === 'benim') liste = liste.filter((r) => r.ogrenciNo === d.aktifOgrenciNo);
    return bekle(liste.sort((a, b) => +new Date(a.bas) - +new Date(b.bas)));
  },

  randevuIptal(id) {
    const d = durum();
    const r = d.randevular.find((x) => x.id === id);
    if (!r) return hata(404, 'Randevu bulunamadı.');
    r.durum = 'iptal';
    yaz(d);
    return bekle(r);
  },

  // ---------- Danışman ----------
  // Ders kaydı durumu ve kayıtlı AKTS OBİS'ten okunur; son görüşme, kaydedilen görüşme
  // notlarıyla güncellenir (yeni not girilince "kaç gündür görüşülmedi" sıfırlanır).
  danismanOgrencileri() {
    const d = durum();
    const gorusmeler = d.gorusmeler ?? [];
    return bekle(d.ogrenciler.map((o) => {
      const benim = gorusmeler.filter((g) => g.ogrenciNo === o.no);
      const son = benim.reduce((m, g) => Math.max(m, +new Date(g.tarih)), 0);
      const sonGun = son ? Math.max(0, Math.floor((Date.now() - son) / 86400e3)) : o.sonGorusmeGun;
      const dk = DERS_KAYDI_TOHUM[o.no] ?? { durum: 'onayli' as const, akts: 30 };
      return {
        ...o,
        sonGorusmeGun: Math.min(o.sonGorusmeGun, sonGun),
        acikTalep: d.talepler.filter((t) => t.ogrenciNo === o.no && ACIK_DURUMLAR.includes(t.durum) && !t.gizli).length,
        dersKaydi: dk.durum,
        kayitliAkts: dk.akts,
        takipBekleyen: acikTakipler(benim).length,
        danismanNotu: d.danismanNotlari?.[o.no],
      };
    }));
  },

  // Danışmanın öğrenci hakkındaki kalıcı notu; öğrenciye hiçbir uçta dönmez.
  danismanNotuKaydet(ogrenciNo, metin) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Notu yalnızca danışman tutar.');
    if (!d.ogrenciler.some((o) => o.no === ogrenciNo)) return hata(404, 'Öğrenci bulunamadı.');
    if (metin.length > 4000) return hata(422, 'Not en fazla 4000 karakter olabilir.');
    d.danismanNotlari ??= {};
    if (!metin.trim()) { delete d.danismanNotlari[ogrenciNo]; yaz(d); return bekle(null); }
    const not = { metin: metin.trim(), guncelleme: new Date().toISOString() };
    d.danismanNotlari[ogrenciNo] = not;
    yaz(d);
    return bekle(not);
  },

  // Görüşme kayıtları yalnızca danışmana açıktır (öğrenciye 403).
  gorusmeListele({ ogrenciNo } = {}) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Görüşme kayıtlarını yalnızca danışman görür.');
    const liste = (d.gorusmeler ?? []).filter((g) => !ogrenciNo || g.ogrenciNo === ogrenciNo);
    return bekle(liste.sort((a, b) => +new Date(b.tarih) - +new Date(a.tarih)));
  },

  gorusmeEkle(g) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Görüşme kaydını yalnızca danışman girer.');
    const o = d.ogrenciler.find((x) => x.no === g.ogrenciNo);
    if (!o) return hata(404, 'Öğrenci bulunamadı.');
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
    if (!kayit) return hata(404, 'Görüşme kaydı bulunamadı.');
    if (g.takipTamam !== undefined) kayit.takipTamam = g.takipTamam;
    if (g.yonlendirmeSonuc !== undefined && kayit.yonlendirme) kayit.yonlendirme = { ...kayit.yonlendirme, durum: 'sonuclandi', sonuc: g.yonlendirmeSonuc.trim() };
    yaz(d);
    return bekle(kayit);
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
    else if (filtre.durum === 'onayimda') liste = liste.filter((b) => b.durum === 'onayda' && aktifAdim(b)?.rol === 'danisman');
    else if (filtre.durum) liste = liste.filter((b) => b.durum === filtre.durum);
    return bekle([...liste].sort((a, b) => +new Date(b.guncelleme) - +new Date(a.guncelleme)));
  },

  basvuruGetir(no) {
    const b = basvuruBul(durum(), no);
    return b ? bekle(b) : hata(404, 'Başvuru bulunamadı.');
  },

  basvuruOlustur(girdi) {
    const d = durum();
    const danisman = d.rol === 'danisman';
    const kanal: BasvuruKanali = danisman ? (girdi.kanal === 'eposta' ? 'eposta' : 'kagit') : 'sistem';
    const ogrenci = danisman
      ? d.ogrenciler.find((o) => o.no === girdi.ogrenciNo && o.danismanId === d.danisman.id)
      : aktifOgrenci(d);
    if (!ogrenci) return hata(400, 'Öğrenci danışanların arasında bulunamadı.');
    const s = basvuruDenetle(d, girdi.formId, girdi.degerler, girdi.ekler, kanal);
    if ('hata' in s) return hata(400, s.hata!);
    const simdi = simdiIso();
    d.sonBasvuruSira += 1;
    const yazar = kullaniciAdi(d);
    const b: Basvuru = {
      no: basvuruNoUret(d.sonBasvuruSira), formId: s.form.id, formAd: s.form.ad, ogrenci: ogrenciOzeti(d, ogrenci),
      degerler: girdi.degerler, ekler: s.ekListe, adimlar: adimlariKur(s.form), durum: 'onayda', kanal, gizli: !!s.form.gizli,
      sonTarih: sonTarihHesapla(s.form, girdi.degerler), dogrulamaKodu: dogrulamaKoduUret(), olusturma: simdi, guncelleme: simdi,
      gecmis: [{ zaman: simdi, yazar, metin: danisman
        ? `Danışman ${kanal === 'eposta' ? 'e-postayla' : 'kâğıtla'} gelen başvuruyu sisteme kaydetti; ${s.form.onayZinciri[0]?.ad} onayına iletildi.`
        : `Başvuru gönderildi; ${s.form.onayZinciri[0]?.ad} onayına iletildi.` }],
    };
    d.basvurular.unshift(b);
    yaz(d);
    return bekle(b);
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
    return basvuruYaz(d, guncel);
  },

  basvuruKarar(no, girdi) {
    const d = durum();
    if (d.rol !== 'danisman') return hata(403, 'Kararı yalnızca yetkili verir.');
    const b = basvuruBul(d, no);
    if (!b) return hata(404, 'Başvuru bulunamadı.');
    const adim = aktifAdim(b);
    // Birim adımlarını (bölüm, yönetim kurulu…) birim kullanıcıları gelene kadar danışman "birim adına" işler.
    const yazar = adim?.rol === 'birim' ? `${adim.ad} (kaydeden: ${d.danisman.ad})` : d.danisman.ad;
    try { return basvuruYaz(d, kararUygula(b, girdi.karar, yazar, girdi.not, simdiIso(), girdi.kararNo?.trim() || undefined)); }
    catch (e) { return hata(400, (e as Error).message); }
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
        degerler: r.degerler, ekler: [], adimlar: adimlariKur(s.form), durum: 'onayda', kanal: 'ice-aktarim', gizli: !!s.form.gizli,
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
    const gorur = kayit && (kayit.yukleyen === kullaniciKimligi(d) || erisilebilir(d).some((b) => b.ekler.some((e) => e.dosya.id === id)));
    if (!kayit || !gorur) return hata(404, 'Dosya bulunamadı.');
    const blob = icerikler.get(id) ?? (id.startsWith(DEMO_DOSYA_ON_EKI) ? new Blob([ornekPdf(kayit.ad) as BlobPart], { type: 'application/pdf' }) : null);
    if (!blob) return hata(410, 'Demo modunda yüklenen dosyaların içeriği sayfa yenilenince silinir.');
    return new Promise<Blob>((r) => setTimeout(() => r(blob), API.mockGecikmeMs));
  },

  // ---------- Geliştirme ----------
  demoSifirla() {
    const d = ornekVeriUret();
    const once = durum();
    d.rol = once.rol;
    d.girisYapti = once.girisYapti;
    d.aktifOgrenciNo = once.aktifOgrenciNo;
    yaz(d);
    return bekle(true);
  },
};
