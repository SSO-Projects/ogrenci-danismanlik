// Tarih, süre ve sayı biçimlendirme (Türkçe).

const AYLAR_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

type Zaman = string | number | Date;
const d = (x: Zaman) => (x instanceof Date ? x : new Date(x));
const iki = (n: number) => String(n).padStart(2, '0');

export const tarih = (x: Zaman) => { const t = d(x); return `${t.getDate()} ${AYLAR_KISA[t.getMonth()]} ${t.getFullYear()}`; };
export const saat = (x: Zaman) => { const t = d(x); return `${iki(t.getHours())}:${iki(t.getMinutes())}`; };
export const tarihSaat = (x: Zaman) => `${tarih(x)}, ${saat(x)}`;
export const gunAdi = (x: Zaman) => GUNLER[d(x).getDay()]!;
export const gunNo = (x: Zaman) => iki(d(x).getDate());
export const ayKisa = (x: Zaman) => AYLAR_KISA[d(x).getMonth()]!;
export const isoGun = (x: Zaman) => { const t = d(x); return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`; };

export function gorece(x: Zaman, simdi = new Date()) {
  const fark = (simdi.getTime() - d(x).getTime()) / 1000;
  if (fark < 60) return 'az önce';
  if (fark < 3600) return `${Math.floor(fark / 60)} dk önce`;
  if (fark < 86400) return `${Math.floor(fark / 3600)} saat önce`;
  if (fark < 86400 * 7) return `${Math.floor(fark / 86400)} gün önce`;
  return tarih(x);
}

export function sure(ms: number) {
  const dk = Math.round(Math.abs(ms) / 60000);
  if (dk < 60) return `${dk} dk`;
  const sa = Math.round(dk / 60);
  if (sa < 48) return `${sa} saat`;
  return `${Math.round(sa / 24)} gün`;
}

export const sayi = (n: number) => new Intl.NumberFormat('tr-TR').format(n);
export const ondalik = (n: number, h = 2) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: h, maximumFractionDigits: h }).format(n);
