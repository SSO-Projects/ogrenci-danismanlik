import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// findBy*/waitFor varsayılan 1 sn bekler; testler paralel koşarken yavaş makinelerde yetmiyor.
configure({ asyncUtilTimeout: 4000 });
import { mockSifirla } from '@/services/adapters/mock';
import { tasarimSifirla } from '@/core/tasarim';

// Her testten sonra DOM'u ve sahte veritabanını temizle
afterEach(() => {
  cleanup();
  mockSifirla();
  sessionStorage.clear();
  // Erişilebilirlik tercihleri <html> üzerinde kalır; testler birbirini etkilemesin
  try { localStorage.removeItem('odm:erisilebilirlik'); } catch { /* yok say */ }
  document.documentElement.className = '';
  document.documentElement.removeAttribute('style');
  delete document.documentElement.dataset.a11yKontrast;
  try { localStorage.removeItem('odm:tasarim'); } catch { /* yok say */ }
  tasarimSifirla();
});

// jsdom'da olmayan tarayıcı API'leri
if (!window.matchMedia) {
  window.matchMedia = (q: string) => ({
    matches: false, media: q, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  }) as MediaQueryList;
}
if (!window.IntersectionObserver) {
  window.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} takeRecords() { return []; } root = null; rootMargin = ''; thresholds = []; } as unknown as typeof IntersectionObserver;
}
// Güncel Chrome gibi Promise döndür: efektten yanlışlıkla döndürülürse test patlasın.
window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;
Element.prototype.scrollIntoView = function () { return Promise.resolve() as unknown as void; };
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
