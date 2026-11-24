// Üst katman bileşenleri: yandan açılan çekmece ve ortalanmış modal.
// Ortak davranış: Esc ile kapanır, perdeye tıklayınca kapanır, açılınca odak
// içeri taşınır, kapanınca açan öğeye geri döner, arka plan kaydırılmaz.

import { html } from '../core/dom.js';
import { ikon } from './ikon.js';

function katmanAc({ tur, baslik, ust = '', icerik, kapaninca }) {
  const onceki = document.activeElement;
  const perde = document.createElement('div');
  perde.className = 'perde';
  const kutu = document.createElement('div');
  kutu.className = tur;
  kutu.setAttribute('role', 'dialog');
  kutu.setAttribute('aria-modal', 'true');
  kutu.setAttribute('aria-labelledby', 'katman-baslik');

  const bas = tur === 'cekmece'
    ? html`<div class="cekmece__bas"><div>${ust}<h2 id="katman-baslik">${baslik}</h2></div><button class="kapat" data-kapat aria-label="Kapat">${ikon('kapat')}</button></div><div class="cekmece__govde" data-govde></div>`
    : html`<div class="modal__bas"><h2 id="katman-baslik">${baslik}</h2><button class="kapat" data-kapat aria-label="Kapat" style="margin-left:auto">${ikon('kapat')}</button></div><div class="modal__govde" data-govde></div>`;
  kutu.innerHTML = String(bas);
  const govde = kutu.querySelector('[data-govde]');
  if (icerik != null) govde.innerHTML = String(icerik);

  document.body.append(perde, kutu);
  document.body.style.overflow = 'hidden';

  const kapat = () => {
    perde.remove(); kutu.remove();
    document.body.style.overflow = '';
    document.removeEventListener('keydown', tus);
    onceki?.focus?.();
    kapaninca?.();
  };
  const tus = (e) => {
    if (e.key === 'Escape') kapat();
    if (e.key === 'Tab') { // odağı katman içinde tut
      const odaklanabilir = [...kutu.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')];
      if (!odaklanabilir.length) return;
      const ilk = odaklanabilir[0], son = odaklanabilir.at(-1);
      if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    }
  };
  document.addEventListener('keydown', tus);
  perde.addEventListener('click', kapat);
  kutu.querySelector('[data-kapat]').addEventListener('click', kapat);
  kutu.querySelector('[data-kapat]').focus();

  return { govde, kapat, kutu };
}

export const cekmeceAc = (secenek) => katmanAc({ ...secenek, tur: 'cekmece' });
export const modalAc = (secenek) => katmanAc({ ...secenek, tur: 'modal' });
