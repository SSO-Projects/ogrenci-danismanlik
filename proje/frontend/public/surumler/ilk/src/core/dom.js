// Küçük DOM yardımcıları. `html` etiketli şablonu içine giren her değeri
// varsayılan olarak kaçışlar (XSS'e karşı); bilinçli HTML için `raw` kullanılır.

const KACIS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => KACIS[c]);

class Raw {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const raw = (s) => new Raw(String(s));

// null/undefined boş yazılır; true/false ise "true"/"false" olarak yazılır ki
// aria-hidden="${kosul}" gibi öznitelikler doğru çalışsın. Koşullu içerik için
// `kosul ? html`…` : ''` kalıbı kullanılır (`kosul && …` değil).
function bicimle(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.map(bicimle).join('');
  if (v instanceof Raw) return v.s;
  return esc(v);
}

export function html(parcalar, ...degerler) {
  let cikti = '';
  parcalar.forEach((p, i) => {
    cikti += p + (i < degerler.length ? bicimle(degerler[i]) : '');
  });
  return raw(cikti);
}

export const $ = (secici, kok = document) => kok.querySelector(secici);
export const $$ = (secici, kok = document) => [...kok.querySelectorAll(secici)];

export function ciz(el, icerik) {
  el.innerHTML = String(icerik);
  return el;
}

export function parametre(ad) {
  return new URLSearchParams(location.search).get(ad);
}

export const hareketAzalt = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
