// Akıllı yönlendirme: öğrencinin serbest metnini kategori kataloğuyla eşleştirir.
// Saf fonksiyon — React'e, depoya, ağa dokunmaz. Aynı algoritma istenirse
// .NET'te C#'a birebir taşınabilir ya da bir dil modeliyle değiştirilebilir.

import { normallestir, kelimeler } from '@/core/metin';
import type { Kategori } from './tipler';

// Bu ifadeler görülürse sonuçtan bağımsız olarak acil destek paneli açılır.
const ACIL_IFADELER = [
  'intihar', 'kendime zarar', 'kendimi oldur', 'olmek istiyorum', 'yasamak istemiyorum',
  'siddet', 'taciz', 'saldiri', 'istismar', 'tecavuz', 'tehdit ediliyorum',
];

const IVEDI_IFADELER = ['son gun', 'bugun bitiyor', 'yarin bitiyor', 'suresi doluyor', 'acil', 'hemen'];

export type Guven = 'yuksek' | 'orta' | 'dusuk';

export interface Eslesme {
  kategori: Kategori;
  skor: number;
  eslesen: string[];
  guven: Guven;
}

export interface YonlendirmeSonucu {
  acil: boolean;
  ivedi: boolean;
  sonuclar: Eslesme[];
}

function puanla(metinNorm: string, metinKelimeleri: string[], anahtar: string) {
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

export function yonlendir(metin: string, kategoriler: Kategori[]): YonlendirmeSonucu {
  const norm = normallestir(metin);
  const kel = kelimeler(metin);
  if (!norm) return { acil: false, ivedi: false, sonuclar: [] };

  const acil = ACIL_IFADELER.some((i) => norm.includes(i));
  const ivedi = acil || IVEDI_IFADELER.some((i) => norm.includes(i));

  const sonuclar = kategoriler
    .map((kategori) => {
      const eslesen: string[] = [];
      let skor = 0;
      for (const anahtar of kategori.anahtar) {
        const p = puanla(norm, kel, anahtar);
        if (p) { skor += p; eslesen.push(anahtar); }
      }
      if (acil && (kategori.id === 'psikolojik' || kategori.id === 'hak')) skor += 4;
      return { kategori, skor, eslesen };
    })
    .filter((s) => s.skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .slice(0, 4)
    .map((s): Eslesme => ({ ...s, guven: s.skor >= 4 ? 'yuksek' : s.skor >= 2 ? 'orta' : 'dusuk' }));

  return { acil, ivedi, sonuclar };
}
