// Akıllı yönlendirme: öğrencinin serbest metnini kategori kataloğuyla eşleştirir.
// Saf fonksiyon — DOM'a, depoya, ağa dokunmaz. Backend'e taşınması ya da
// ileride bir dil modeliyle değiştirilmesi bu yüzden kolaydır.

import { normallestir, kelimeler } from '../core/metin.js';

// Bu ifadeler görülürse sonuçtan bağımsız olarak acil destek paneli açılır.
const ACIL_IFADELER = [
  'intihar', 'kendime zarar', 'kendimi oldur', 'olmek istiyorum', 'yasamak istemiyorum',
  'siddet', 'taciz', 'saldiri', 'istismar', 'tecavuz', 'tehdit ediliyorum',
];

const ACIL_OLMASA_DA_IVEDI = ['son gun', 'bugun bitiyor', 'yarin bitiyor', 'suresi doluyor', 'acil', 'hemen'];

function puanla(metinNorm, metinKelimeleri, anahtar) {
  const a = normallestir(anahtar);
  if (a.includes(' ')) return metinNorm.includes(a) ? 3 : 0;
  let puan = 0;
  for (const k of metinKelimeleri) {
    if (k === a) puan = Math.max(puan, 2);
    // Türkçe ekleri tolere et: "itirazimi" → "itiraz", "yurtta" → "yurt"
    else if (a.length >= 4 && k.startsWith(a)) puan = Math.max(puan, 2);
    else if (k.length >= 5 && a.startsWith(k)) puan = Math.max(puan, 1);
  }
  return puan;
}

export function yonlendir(metin, kategoriler) {
  const norm = normallestir(metin);
  const kel = kelimeler(metin);
  if (!norm) return { acil: false, ivedi: false, sonuclar: [] };

  const acil = ACIL_IFADELER.some((i) => norm.includes(i));
  const ivedi = acil || ACIL_OLMASA_DA_IVEDI.some((i) => norm.includes(i));

  const sonuclar = kategoriler
    .map((kat) => {
      const eslesen = [];
      let skor = 0;
      for (const anahtar of kat.anahtar) {
        const p = puanla(norm, kel, anahtar);
        if (p) { skor += p; eslesen.push(anahtar); }
      }
      if (acil && (kat.id === 'psikolojik' || kat.id === 'hak')) skor += 4;
      return { kategori: kat, skor, eslesen };
    })
    .filter((s) => s.skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .slice(0, 4)
    .map((s) => ({ ...s, guven: s.skor >= 4 ? 'yuksek' : s.skor >= 2 ? 'orta' : 'dusuk' }));

  return { acil, ivedi, sonuclar };
}
