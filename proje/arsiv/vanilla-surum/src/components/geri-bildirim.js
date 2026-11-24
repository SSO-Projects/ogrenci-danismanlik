// Toast, rozet, boş durum ve yükleniyor iskeletleri — küçük sunum bileşenleri.

import { html } from '../core/dom.js';
import { ikon } from './ikon.js';
import { DURUMLAR, ONCELIKLER, slaDurumu } from '../domain/talep.js';

export function toast(mesaj, tur = 'bilgi') {
  let kutu = document.querySelector('.toastlar');
  if (!kutu) {
    kutu = document.createElement('div');
    kutu.className = 'toastlar';
    kutu.setAttribute('role', 'status');
    kutu.setAttribute('aria-live', 'polite');
    document.body.append(kutu);
  }
  const el = document.createElement('div');
  el.className = `toast${tur === 'hata' ? ' toast--hata' : ''}`;
  el.innerHTML = String(html`${ikon(tur === 'hata' ? 'uyari' : 'onay')}<span>${mesaj}</span>`);
  kutu.append(el);
  setTimeout(() => el.remove(), 3800);
}

export const rozet = (metin, ton = 'notr', ek = '') => html`<span class="rozet rozet--${ton} ${ek}">${metin}</span>`;
export const durumRozeti = (durum) => rozet(DURUMLAR[durum]?.ad ?? durum, DURUMLAR[durum]?.ton);
export const oncelikRozeti = (o) => (o === 'normal' ? '' : rozet(ONCELIKLER[o].ad, ONCELIKLER[o].ton, 'rozet--duz'));
export function slaRozeti(talep) {
  const s = slaDurumu(talep);
  return html`<span class="rozet rozet--${s.ton} rozet--duz">${ikon('saat')}${s.metin}</span>`;
}

export const bos = ({ ikonAd = 'gelen', baslik, metin = '', aksiyon = '' }) => html`
  <div class="bos">
    <div class="ikon-kutu">${ikon(ikonAd)}</div>
    <h3>${baslik}</h3>
    ${metin ? html`<p>${metin}</p>` : ''}
    ${aksiyon}
  </div>`;

export const iskelet = (satir = 3) => html`
  <div style="padding:20px;display:flex;flex-direction:column;gap:12px" aria-busy="true" aria-label="Yükleniyor">
    ${Array.from({ length: satir }, (_, i) => html`<div class="iskelet" style="width:${90 - i * 15}%"></div>`)}
  </div>`;

export const hataKutusu = (e) => html`
  <div class="not-kutu not-kutu--tehlike" role="alert">${ikon('uyari')}<p>${e?.message ?? 'Beklenmeyen bir hata oluştu.'}</p></div>`;
