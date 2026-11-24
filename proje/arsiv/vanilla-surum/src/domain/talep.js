// Talep yaşam döngüsü kuralları: durumlar, öncelikler, SLA hesabı.
// Arayüz metinleri ve renk tonları burada tanımlı ki her ekran aynı dili konuşsun.

import { sure } from '../core/format.js';

export const DURUMLAR = {
  alindi: { ad: 'Alındı', ton: 'bilgi' },
  inceleniyor: { ad: 'İnceleniyor', ton: 'uyari' },
  yonlendirildi: { ad: 'Birime Yönlendirildi', ton: 'mor' },
  'yanit-bekleniyor': { ad: 'Öğrenci Yanıtı Bekleniyor', ton: 'turuncu' },
  cozuldu: { ad: 'Çözüldü', ton: 'basari' },
  kapandi: { ad: 'Kapandı', ton: 'notr' },
};

export const ACIK_DURUMLAR = ['alindi', 'inceleniyor', 'yonlendirildi', 'yanit-bekleniyor'];
export const acikMi = (t) => ACIK_DURUMLAR.includes(t.durum);

export const ONCELIKLER = {
  normal: { ad: 'Normal', ton: 'notr' },
  yuksek: { ad: 'Yüksek', ton: 'uyari' },
  acil: { ad: 'Acil', ton: 'tehlike' },
};

// Hafta sonlarını atlayarak iş günü ekler.
function isGunuEkle(baslangic, gun) {
  const t = new Date(baslangic);
  let kalan = gun;
  while (kalan > 0) {
    t.setDate(t.getDate() + 1);
    if (t.getDay() !== 0 && t.getDay() !== 6) kalan--;
  }
  return t;
}

export function slaBitisHesapla(olusturma, slaGun, oncelik) {
  if (oncelik === 'acil') return new Date(new Date(olusturma).getTime() + 4 * 3600e3);
  const gun = oncelik === 'yuksek' ? Math.max(1, Math.ceil(slaGun / 2)) : slaGun;
  return isGunuEkle(olusturma, gun);
}

export function slaDurumu(talep, simdi = new Date()) {
  if (!acikMi(talep)) return { metin: 'Tamamlandı', ton: 'basari', gecikti: false };
  const kalan = new Date(talep.slaBitis) - simdi;
  if (kalan < 0) return { metin: `${sure(kalan)} gecikti`, ton: 'tehlike', gecikti: true, kalan };
  if (kalan < 24 * 3600e3) return { metin: `${sure(kalan)} kaldı`, ton: 'uyari', gecikti: false, kalan };
  return { metin: `${sure(kalan)} kaldı`, ton: 'notr', gecikti: false, kalan };
}

export function oncelikOner(yonlendirmeSonucu) {
  if (yonlendirmeSonucu?.acil) return 'acil';
  if (yonlendirmeSonucu?.ivedi) return 'yuksek';
  return 'normal';
}

export const talepNoUret = (sira, yil = new Date().getFullYear()) => `DNS-${yil}-${String(sira).padStart(5, '0')}`;

// Danışmanın hızlı yanıt şablonları
export const YANIT_SABLONLARI = [
  { ad: 'Bilgi/belge iste', metin: 'Talebini inceleyebilmem için eksik bilgi/belgeye ihtiyacım var. Lütfen ilgili belgeyi bu talebe ekleyerek yanıt ver.' },
  { ad: 'Randevuya davet', metin: 'Bu konuyu yüz yüze konuşmamız daha sağlıklı olacak. Randevu sayfasından ofis saatlerimden birini seçebilirsin.' },
  { ad: 'Birime iletildi', metin: 'Talebini yetkili birime ilettim. Birim sonucu bu talep üzerinden bildirecek; ek bir işlem yapmana gerek yok.' },
  { ad: 'Çözüldü', metin: 'İşlemin tamamlandı. Başka bir sorun olursa bu talebe yanıt yazabilir veya yeni talep açabilirsin.' },
];
