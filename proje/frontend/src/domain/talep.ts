// Talep yaşam döngüsü kuralları: durumlar, öncelikler, SLA hesabı.
// Arayüz metinleri ve renk tonları burada tanımlı ki her ekran aynı dili konuşsun.
// Not: SLA ve talep numarası gerçek sistemde .NET tarafında hesaplanır; buradaki
// kopya mock adaptör ve "tahmini yanıt tarihi" önizlemesi içindir.

import { sure } from '@/core/format';
import type { Oncelik, Talep, TalepDurumu } from './tipler';
import type { YonlendirmeSonucu } from './yonlendirme';

export type Ton = 'bilgi' | 'basari' | 'uyari' | 'turuncu' | 'tehlike' | 'mor' | 'notr' | 'sari';

export const DURUMLAR: Record<TalepDurumu, { ad: string; ton: Ton }> = {
  alindi: { ad: 'Alındı', ton: 'bilgi' },
  inceleniyor: { ad: 'İnceleniyor', ton: 'uyari' },
  yonlendirildi: { ad: 'Birime Yönlendirildi', ton: 'mor' },
  'yanit-bekleniyor': { ad: 'Öğrenci Yanıtı Bekleniyor', ton: 'turuncu' },
  cozuldu: { ad: 'Çözüldü', ton: 'basari' },
  kapandi: { ad: 'Kapandı', ton: 'notr' },
};

export const ACIK_DURUMLAR: TalepDurumu[] = ['alindi', 'inceleniyor', 'yonlendirildi', 'yanit-bekleniyor'];
export const acikMi = (t: Pick<Talep, 'durum'>) => ACIK_DURUMLAR.includes(t.durum);

export const ONCELIKLER: Record<Oncelik, { ad: string; ton: Ton }> = {
  normal: { ad: 'Normal', ton: 'notr' },
  yuksek: { ad: 'Yüksek', ton: 'uyari' },
  acil: { ad: 'Acil', ton: 'tehlike' },
};

// Hafta sonlarını atlayarak iş günü ekler.
function isGunuEkle(baslangic: Date, gun: number) {
  const t = new Date(baslangic);
  let kalan = gun;
  while (kalan > 0) {
    t.setDate(t.getDate() + 1);
    if (t.getDay() !== 0 && t.getDay() !== 6) kalan--;
  }
  return t;
}

export function slaBitisHesapla(olusturma: string | Date, slaGun: number, oncelik: Oncelik) {
  const t = new Date(olusturma);
  if (oncelik === 'acil') return new Date(t.getTime() + 4 * 3600e3);
  const gun = oncelik === 'yuksek' ? Math.max(1, Math.ceil(slaGun / 2)) : slaGun;
  return isGunuEkle(t, gun);
}

export interface SlaDurumu {
  metin: string;
  ton: Ton;
  gecikti: boolean;
}

export function slaDurumu(talep: Pick<Talep, 'durum' | 'slaBitis'>, simdi = new Date()): SlaDurumu {
  if (!acikMi(talep)) return { metin: 'Tamamlandı', ton: 'basari', gecikti: false };
  const kalan = new Date(talep.slaBitis).getTime() - simdi.getTime();
  if (kalan < 0) return { metin: `${sure(kalan)} gecikti`, ton: 'tehlike', gecikti: true };
  if (kalan < 24 * 3600e3) return { metin: `${sure(kalan)} kaldı`, ton: 'uyari', gecikti: false };
  return { metin: `${sure(kalan)} kaldı`, ton: 'notr', gecikti: false };
}

export function oncelikOner(sonuc: YonlendirmeSonucu | null | undefined): Oncelik {
  if (sonuc?.acil) return 'acil';
  if (sonuc?.ivedi) return 'yuksek';
  return 'normal';
}

export const talepNoUret = (sira: number, yil = new Date().getFullYear()) => `DNS-${yil}-${String(sira).padStart(5, '0')}`;

// Danışmanın hızlı yanıt şablonları
export const YANIT_SABLONLARI = [
  { ad: 'Bilgi/belge iste', metin: 'Talebini inceleyebilmem için eksik bilgi/belgeye ihtiyacım var. Lütfen ilgili belgeyi bu talebe ekleyerek yanıt ver.' },
  { ad: 'Randevuya davet', metin: 'Bu konuyu yüz yüze konuşmamız daha sağlıklı olacak. Randevu sayfasından ofis saatlerimden birini seçebilirsin.' },
  { ad: 'Birime iletildi', metin: 'Talebini yetkili birime ilettim. Birim sonucu bu talep üzerinden bildirecek; ek bir işlem yapmana gerek yok.' },
  { ad: 'Çözüldü', metin: 'İşlemin tamamlandı. Başka bir sorun olursa bu talebe yanıt yazabilir veya yeni talep açabilirsin.' },
] as const;
