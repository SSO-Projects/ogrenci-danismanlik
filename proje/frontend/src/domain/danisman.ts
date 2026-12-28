// Danışmanın günlük işine yardımcı saf fonksiyonlar: görüşme kanalları, ders kaydı
// durumu etiketleri, mezuniyet denetimi ve açık takiplerin listesi.

import { ganoYok } from './risk';
import type { DanisanOgrenci, DersKaydiDurumu, Gorusme, GorusmeKanali } from './tipler';
import type { Ton } from './talep';

export const GORUSME_KANALLARI: Record<GorusmeKanali, string> = {
  'yuz-yuze': 'Yüz yüze', cevrimici: 'Çevrim içi', telefon: 'Telefon', eposta: 'E-posta',
};

export const DERS_KAYDI: Record<DersKaydiDurumu, { ad: string; ton: Ton }> = {
  onayli: { ad: 'Onaylandı', ton: 'basari' },
  'onay-bekliyor': { ad: 'Onayını bekliyor', ton: 'uyari' },
  'kayit-yok': { ad: 'Kayıt yapmadı', ton: 'tehlike' },
};

// Lisans programı: 240 AKTS, GANO en az 2,00, başarısız ders kalmamış olmalı (Yönetmelik Md. 27).
export const MEZUNIYET_AKTS = 240;
export function mezuniyetDurumu(o: Pick<DanisanOgrenci, 'akts' | 'gano' | 'basarisizDers' | 'sinif'>) {
  const kalan = Math.max(0, MEZUNIYET_AKTS - o.akts);
  const yuzde = Math.min(100, Math.round((o.akts / MEZUNIYET_AKTS) * 100));
  // Beklenen: her yarıyıl 30 AKTS; sınıf başına 60. Öğrenci kaç AKTS geride?
  const beklenen = Math.min(MEZUNIYET_AKTS, (o.sinif - 1) * 60 + 30);
  const geride = Math.max(0, beklenen - o.akts);
  const engeller: string[] = [];
  if (o.gano < 2 && !ganoYok(o)) engeller.push('GANO 2,00 altında');
  if (o.basarisizDers) engeller.push(`${o.basarisizDers} başarısız ders`);
  if (geride >= 30) engeller.push(`Beklenenden ${geride} AKTS geride`);
  return { kalan, yuzde, geride, engeller, yolunda: engeller.length === 0 };
}

export interface Takip {
  gorusme: Gorusme;
  tur: 'takip' | 'yonlendirme';
  tarih?: string;
  gecikti: boolean;
}

// Tamamlanmamış takipler ve sonucu gelmemiş yönlendirmeler; en acil olan üstte.
export function acikTakipler(gorusmeler: Gorusme[], simdi = Date.now()): Takip[] {
  const l: Takip[] = [];
  for (const g of gorusmeler) {
    if (g.takipTarihi && !g.takipTamam) l.push({ gorusme: g, tur: 'takip', tarih: g.takipTarihi, gecikti: +new Date(g.takipTarihi) < simdi });
    if (g.yonlendirme?.durum === 'bekliyor') l.push({ gorusme: g, tur: 'yonlendirme', tarih: g.tarih, gecikti: simdi - +new Date(g.tarih) > 14 * 86400e3 });
  }
  return l.sort((a, b) => Number(b.gecikti) - Number(a.gecikti) || (a.tarih ?? '').localeCompare(b.tarih ?? ''));
}
