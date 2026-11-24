// Sahte backend: tüm veriyi tarayıcının localStorage'ında tutar ve gerçek bir
// API gibi Promise döndürür. Gerçek backend yazıldığında sayfalar değişmez;
// config.js'te API.mod = 'http' yapılır ve http.js devreye girer.
// Bu dosyadaki her fonksiyon aynı zamanda backend için davranış şartnamesidir.

import { API } from '../../config.js';
import { KATEGORILER } from '../../data/kategoriler.js';
import { SSS } from '../../data/sss.js';
import { ornekVeriUret } from '../../data/ornek-veri.js';
import { ACIK_DURUMLAR, DURUMLAR, slaBitisHesapla, talepNoUret } from '../../domain/talep.js';
import { slotlariUret } from '../../domain/randevu.js';
import { normallestir } from '../../core/metin.js';

const ANAHTAR = 'odm:v1';

function oku() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR));
    if (d?.surum === 1) return d;
  } catch { /* bozuk veya erişilemez depo → yeniden üret */ }
  const yeni = ornekVeriUret();
  yaz(yeni);
  return yeni;
}

let bellek = null; // localStorage kapalıysa (gizli pencere) oturum içinde çalışmaya devam et
function yaz(d) {
  bellek = d;
  try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch { /* yalnızca bellekte */ }
}
const durum = () => bellek ?? (bellek = oku());

const bekle = (deger) => new Promise((r) => setTimeout(() => r(structuredClone(deger)), API.mockGecikmeMs));
const hata = (mesaj) => new Promise((_, red) => setTimeout(() => red(new Error(mesaj)), API.mockGecikmeMs));

const aktifOgrenci = (d) => d.ogrenciler.find((o) => o.no === d.aktifOgrenciNo);

// ---------- Oturum ----------

export function oturum() {
  const d = durum();
  return bekle({ rol: d.rol, ogrenci: aktifOgrenci(d), danisman: d.danisman });
}

export function rolDegistir(rol) {
  const d = durum();
  d.rol = rol === 'danisman' ? 'danisman' : 'ogrenci';
  yaz(d);
  return bekle({ rol: d.rol });
}

// ---------- Katalog ----------

export const kategoriler = () => bekle(KATEGORILER);
export const sss = () => bekle(SSS);
export const duyurular = () => bekle(durum().duyurular);

// ---------- Talepler ----------

// filtre: { kapsam: 'benim' | 'danisman', durum, kategoriId, arama }
export function talepListele(filtre = {}) {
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
  return bekle([...liste].sort((a, b) => new Date(b.guncelleme) - new Date(a.guncelleme)));
}

export function talepGetir(id) {
  const t = durum().talepler.find((x) => x.id === id);
  return t ? bekle(t) : hata('Talep bulunamadı');
}

export function talepOlustur(girdi) {
  const d = durum();
  const kat = KATEGORILER.find((k) => k.id === girdi.kategoriId);
  if (!kat) return hata('Geçersiz kategori');
  if (!girdi.baslik?.trim() || !girdi.aciklama?.trim()) return hata('Başlık ve açıklama zorunludur');

  const ogr = aktifOgrenci(d);
  const simdi = new Date().toISOString();
  d.sonTalepSira += 1;
  const talep = {
    id: talepNoUret(d.sonTalepSira),
    ogrenciNo: ogr.no, ogrenciAd: ogr.ad,
    kategoriId: kat.id,
    baslik: girdi.baslik.trim(), aciklama: girdi.aciklama.trim(),
    oncelik: girdi.oncelik ?? 'normal',
    durum: 'alindi',
    gizli: !!kat.gizli || !!girdi.gizli,
    iletisim: girdi.iletisim ?? 'sistem',
    ekler: girdi.ekler ?? [],
    atananBirim: kat.birim,
    olusturma: simdi, guncelleme: simdi,
    slaBitis: slaBitisHesapla(simdi, kat.slaGun, girdi.oncelik).toISOString(),
    gecmis: [{ zaman: simdi, tur: 'durum', durum: 'alindi', metin: `Talep oluşturuldu ve ${kat.birim} birimine yönlendirildi.`, yazar: 'Sistem' }],
    mesajlar: [],
  };
  d.talepler.unshift(talep);
  yaz(d);
  return bekle(talep);
}

export function talepMesajEkle(id, { metin }) {
  const d = durum();
  const t = d.talepler.find((x) => x.id === id);
  if (!t) return hata('Talep bulunamadı');
  if (!metin?.trim()) return hata('Mesaj boş olamaz');
  const simdi = new Date().toISOString();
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
}

export function talepDurumGuncelle(id, yeniDurum, not = '') {
  const d = durum();
  const t = d.talepler.find((x) => x.id === id);
  if (!t) return hata('Talep bulunamadı');
  if (!DURUMLAR[yeniDurum]) return hata('Geçersiz durum');
  const simdi = new Date().toISOString();
  const yazar = d.rol === 'danisman' ? d.danisman.ad : t.ogrenciAd;
  t.durum = yeniDurum;
  t.gecmis.push({ zaman: simdi, tur: 'durum', durum: yeniDurum, metin: not || `Durum "${DURUMLAR[yeniDurum].ad}" olarak güncellendi.`, yazar });
  t.guncelleme = simdi;
  yaz(d);
  return bekle(t);
}

export function talepYonlendir(id, birim) {
  const d = durum();
  const t = d.talepler.find((x) => x.id === id);
  if (!t) return hata('Talep bulunamadı');
  const simdi = new Date().toISOString();
  t.atananBirim = birim;
  t.durum = 'yonlendirildi';
  t.gecmis.push({ zaman: simdi, tur: 'yonlendirme', durum: 'yonlendirildi', metin: `${birim} birimine yönlendirildi.`, yazar: d.danisman.ad });
  t.guncelleme = simdi;
  yaz(d);
  return bekle(t);
}

// ---------- Randevular ----------

export function randevuSlotlari({ gunSayisi = 10 } = {}) {
  const d = durum();
  const dolu = new Set(d.randevular.filter((r) => r.durum !== 'iptal').map((r) => r.bas));
  return bekle({ danisman: d.danisman, gunler: slotlariUret({ ofisSaatleri: d.danisman.ofisSaatleri, gunSayisi, dolu }) });
}

export function randevuOlustur({ bas, kategoriId, not = '', tur = 'yuzyuze' }) {
  const d = durum();
  if (d.randevular.some((r) => r.bas === bas && r.durum !== 'iptal')) return hata('Bu saat az önce doldu, lütfen başka bir saat seç.');
  const ogr = aktifOgrenci(d);
  const r = {
    id: `R${Date.now()}`, danismanId: d.danisman.id, ogrenciNo: ogr.no, ogrenciAd: ogr.ad,
    bas, sureDk: 20, kategoriId, not, tur, durum: 'onaylandi', olusturma: new Date().toISOString(),
  };
  d.randevular.push(r);
  yaz(d);
  return bekle(r);
}

// kapsam: 'benim' | 'danisman'
export function randevuListele({ kapsam = 'benim' } = {}) {
  const d = durum();
  let liste = d.randevular.filter((r) => r.durum !== 'iptal');
  if (kapsam === 'benim') liste = liste.filter((r) => r.ogrenciNo === d.aktifOgrenciNo);
  return bekle(liste.sort((a, b) => new Date(a.bas) - new Date(b.bas)));
}

export function randevuIptal(id) {
  const d = durum();
  const r = d.randevular.find((x) => x.id === id);
  if (!r) return hata('Randevu bulunamadı');
  r.durum = 'iptal';
  yaz(d);
  return bekle(r);
}

// ---------- Danışman ----------

export function danismanOgrencileri() {
  const d = durum();
  return bekle(d.ogrenciler.map((o) => ({
    ...o,
    acikTalep: d.talepler.filter((t) => t.ogrenciNo === o.no && ACIK_DURUMLAR.includes(t.durum) && !t.gizli).length,
  })));
}

// ---------- İstatistik ----------

export function istatistikler() {
  const d = durum();
  const ilkYanitlar = d.talepler
    .map((t) => {
      const ilk = t.gecmis.find((g) => g.yazar !== 'Sistem' && g.yazar !== t.ogrenciAd);
      return ilk ? new Date(ilk.zaman) - new Date(t.olusturma) : null;
    })
    .filter((x) => x != null);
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
}

// ---------- Geliştirme ----------

export function demoSifirla() {
  const d = ornekVeriUret();
  d.rol = durum().rol;
  yaz(d);
  return bekle(true);
}
