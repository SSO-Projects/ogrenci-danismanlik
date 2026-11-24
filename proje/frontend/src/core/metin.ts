// Türkçe metin normalleştirme: büyük/küçük harf ve aksan farkını yok eder,
// böylece "Not İtirazı", "not itirazi" ve "NOT ITIRAZI" aynı şeye eşlenir.

const HARF: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function normallestir(s: string | null | undefined) {
  return String(s ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => HARF[c] ?? c)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const kelimeler = (s: string) => normallestir(s).split(/[\s-]+/).filter((k) => k.length > 1);

export const basHarfler = (ad: string) =>
  ad.replace(/^(Prof\.|Doç\.|Dr\.|Öğr\.|Üyesi|\s)+/g, '').split(' ').map((p) => p[0] ?? '').slice(0, 2).join('');
