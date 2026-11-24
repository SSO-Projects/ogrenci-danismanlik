// Danışmanın haftalık ofis saatlerinden seçilebilir randevu slotları üretir.
// Gerçek sistemde .NET üretir (GET /randevular/slotlar); bu kopya mock içindir.

import { isoGun } from '@/core/format';
import type { GorusmeTuru, OfisSaati, SlotGunu } from './tipler';
import { isGunuMu } from './takvim';

interface SlotSecenek {
  ofisSaatleri: OfisSaati[];
  baslangic?: Date;
  gunSayisi?: number;
  sureDk?: number;
  dolu?: Set<string>;
}

export function slotlariUret({ ofisSaatleri, baslangic = new Date(), gunSayisi = 10, sureDk = 20, dolu = new Set() }: SlotSecenek): SlotGunu[] {
  const gunler: SlotGunu[] = [];
  const t = new Date(baslangic);
  t.setHours(0, 0, 0, 0);
  const simdi = new Date();

  while (gunler.length < gunSayisi) {
    const hafta = t.getDay();
    if (isGunuMu(t)) { // hafta sonu ve resmî tatilde ofis saati yok
      const slotlar: SlotGunu['slotlar'] = [];
      for (const aralik of ofisSaatleri.filter((o) => o.gun === hafta)) {
        const [bs = 0, bd = 0] = aralik.bas.split(':').map(Number);
        const [ss = 0, sd = 0] = aralik.bit.split(':').map(Number);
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

export const GORUSME_TURLERI: Record<GorusmeTuru, string> = {
  yuzyuze: 'Yüz yüze (ofis)',
  cevrimici: 'Çevrim içi (video)',
};
