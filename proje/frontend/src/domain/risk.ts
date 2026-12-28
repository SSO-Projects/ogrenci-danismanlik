// Erken uyarı: danışmanın sorun büyümeden müdahale edebilmesi için
// danışan öğrencileri akademik göstergelere göre puanlar.

import type { DanisanOgrenci } from './tipler';
import type { Ton } from './talep';

export type RiskDuzeyi = 'yuksek' | 'orta' | 'dusuk';

export interface Risk {
  puan: number;
  duzey: RiskDuzeyi;
  nedenler: string[];
}

type RiskGirdisi = Pick<DanisanOgrenci, 'gano' | 'basarisizDers' | 'devamsizlikUyari' | 'sonGorusmeGun' | 'acikTalep'> & { akts?: number };

// Yeni kayıtlı öğrencinin henüz notu yoktur; OBİS bunu GANO 0 ve AKTS 0 olarak bildirir.
export const ganoYok = (o: { gano: number; akts?: number }) => o.gano === 0 && o.akts === 0;

export function riskHesapla(o: RiskGirdisi): Risk {
  const nedenler: string[] = [];
  let puan = 0;
  if (ganoYok(o)) { /* not oluşmadan başarı riski hesaplanmaz */ }
  else if (o.gano < 2) { puan += 3; nedenler.push('GANO 2,00 altında'); }
  else if (o.gano < 2.5) { puan += 1; nedenler.push('GANO 2,50 altında'); }
  // Kaynağın bildirmediği gösterge puana katılmaz (sıfır sayılmaz, uyarı da üretmez).
  if (o.basarisizDers != null && o.basarisizDers >= 2) { puan += 2; nedenler.push(`${o.basarisizDers} başarısız ders`); }
  if (o.devamsizlikUyari != null && o.devamsizlikUyari >= 2) { puan += 2; nedenler.push(`${o.devamsizlikUyari} derste devamsızlık sınırı`); }
  if (o.sonGorusmeGun != null && o.sonGorusmeGun > 90) { puan += 1; nedenler.push(`${o.sonGorusmeGun} gündür görüşülmedi`); }
  if (o.acikTalep >= 2) { puan += 1; nedenler.push(`${o.acikTalep} açık talep`); }

  const duzey: RiskDuzeyi = puan >= 4 ? 'yuksek' : puan >= 2 ? 'orta' : 'dusuk';
  return { puan, duzey, nedenler };
}

export const RISK_DUZEYLERI: Record<RiskDuzeyi, { ad: string; ton: Ton }> = {
  yuksek: { ad: 'Yüksek', ton: 'tehlike' },
  orta: { ad: 'Orta', ton: 'uyari' },
  dusuk: { ad: 'Düşük', ton: 'basari' },
};
