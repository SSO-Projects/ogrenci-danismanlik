// Erken uyarı: danışmanın sorun büyümeden müdahale edebilmesi için
// danışan öğrencileri akademik göstergelere göre puanlar.

export function riskHesapla(o) {
  const nedenler = [];
  let puan = 0;
  if (o.gano < 2) { puan += 3; nedenler.push('GANO 2,00 altında'); }
  else if (o.gano < 2.5) { puan += 1; nedenler.push('GANO 2,50 altında'); }
  if (o.basarisizDers >= 2) { puan += 2; nedenler.push(`${o.basarisizDers} başarısız ders`); }
  if (o.devamsizlikUyari >= 2) { puan += 2; nedenler.push(`${o.devamsizlikUyari} derste devamsızlık sınırı`); }
  if (o.sonGorusmeGun > 90) { puan += 1; nedenler.push(`${o.sonGorusmeGun} gündür görüşülmedi`); }
  if (o.acikTalep >= 2) { puan += 1; nedenler.push(`${o.acikTalep} açık talep`); }

  const duzey = puan >= 4 ? 'yuksek' : puan >= 2 ? 'orta' : 'dusuk';
  return { puan, duzey, nedenler };
}

export const RISK_DUZEYLERI = {
  yuksek: { ad: 'Yüksek', ton: 'tehlike' },
  orta: { ad: 'Orta', ton: 'uyari' },
  dusuk: { ad: 'Düşük', ton: 'basari' },
};
