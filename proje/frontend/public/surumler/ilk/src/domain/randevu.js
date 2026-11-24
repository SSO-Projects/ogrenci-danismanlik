// Danışmanın haftalık ofis saatlerinden seçilebilir randevu slotları üretir.

import { isoGun } from '../core/format.js';

// ofisSaatleri: [{ gun: 1 (Pzt) … 5 (Cum), bas: '10:00', bit: '12:00' }]
// dolu: Set<ISO string> — alınmış slotların başlangıç zamanları
export function slotlariUret({ ofisSaatleri, baslangic = new Date(), gunSayisi = 10, sureDk = 20, dolu = new Set() }) {
  const gunler = [];
  const t = new Date(baslangic);
  t.setHours(0, 0, 0, 0);
  const simdi = new Date();

  while (gunler.length < gunSayisi) {
    const hafta = t.getDay();
    if (hafta !== 0 && hafta !== 6) {
      const slotlar = [];
      for (const aralik of ofisSaatleri.filter((o) => o.gun === hafta)) {
        const [bs, bd] = aralik.bas.split(':').map(Number);
        const [ss, sd] = aralik.bit.split(':').map(Number);
        const s = new Date(t); s.setHours(bs, bd, 0, 0);
        const son = new Date(t); son.setHours(ss, sd, 0, 0);
        while (s.getTime() + sureDk * 60000 <= son.getTime()) {
          const iso = s.toISOString();
          if (s > simdi) slotlar.push({ bas: iso, dolu: dolu.has(iso) });
          s.setMinutes(s.getMinutes() + sureDk);
        }
      }
      gunler.push({ tarih: isoGun(t), slotlar });
    }
    t.setDate(t.getDate() + 1);
  }
  return gunler;
}

export const GORUSME_TURLERI = {
  yuzyuze: 'Yüz yüze (ofis)',
  cevrimici: 'Çevrim içi (video)',
};
