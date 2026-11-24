// Gerçek backend adaptörü (henüz backend yok). Fonksiyon imzaları mock.js ile
// birebir aynıdır; uç noktalar MIMARI.md → "API sözleşmesi" bölümünde listelenir.
// Backend hazır olduğunda config.js'te API.mod = 'http' yapmak yeterlidir.

import { API } from '../../config.js';

async function istek(yol, { method = 'GET', govde, sorgu } = {}) {
  const url = new URL(API.tabanUrl + yol, location.origin);
  if (sorgu) Object.entries(sorgu).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, v));
  const yanit = await fetch(url, {
    method,
    credentials: 'include', // oturum çerezi (SSO / OBS girişi)
    headers: govde ? { 'Content-Type': 'application/json' } : undefined,
    body: govde ? JSON.stringify(govde) : undefined,
  });
  if (!yanit.ok) {
    const veri = await yanit.json().catch(() => ({}));
    throw new Error(veri.mesaj || `İstek başarısız (${yanit.status})`);
  }
  return yanit.status === 204 ? null : yanit.json();
}

export const oturum = () => istek('/oturum');
export const rolDegistir = (rol) => istek('/oturum/rol', { method: 'POST', govde: { rol } });

export const kategoriler = () => istek('/kategoriler');
export const sss = () => istek('/sss');
export const duyurular = () => istek('/duyurular');

export const talepListele = (filtre = {}) => istek('/talepler', { sorgu: filtre });
export const talepGetir = (id) => istek(`/talepler/${encodeURIComponent(id)}`);
export const talepOlustur = (girdi) => istek('/talepler', { method: 'POST', govde: girdi });
export const talepMesajEkle = (id, govde) => istek(`/talepler/${encodeURIComponent(id)}/mesajlar`, { method: 'POST', govde });
export const talepDurumGuncelle = (id, durum, not) => istek(`/talepler/${encodeURIComponent(id)}/durum`, { method: 'PATCH', govde: { durum, not } });
export const talepYonlendir = (id, birim) => istek(`/talepler/${encodeURIComponent(id)}/yonlendir`, { method: 'POST', govde: { birim } });

export const randevuSlotlari = (secenek = {}) => istek('/randevular/slotlar', { sorgu: secenek });
export const randevuOlustur = (girdi) => istek('/randevular', { method: 'POST', govde: girdi });
export const randevuListele = (secenek = {}) => istek('/randevular', { sorgu: secenek });
export const randevuIptal = (id) => istek(`/randevular/${encodeURIComponent(id)}/iptal`, { method: 'POST' });

export const danismanOgrencileri = () => istek('/danisman/ogrenciler');
export const istatistikler = () => istek('/istatistikler');

export const demoSifirla = () => Promise.resolve(false); // gerçek backend'de yok
