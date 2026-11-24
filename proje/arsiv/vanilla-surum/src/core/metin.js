// Türkçe metin normalleştirme: büyük/küçük harf ve aksan farkını yok eder,
// böylece "Not İtirazı", "not itirazi" ve "NOT ITIRAZI" aynı şeye eşlenir.

const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function normallestir(s) {
  return String(s ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => HARF[c])
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const kelimeler = (s) => normallestir(s).split(/[\s-]+/).filter((k) => k.length > 1);
