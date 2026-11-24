// Talep ekranlarında (öğrenci "Taleplerim" ve danışman çekmecesi) ortak kullanılan parçalar.

import { html } from '../core/dom.js';
import { tarihSaat, gorece } from '../core/format.js';
import { ikon } from './ikon.js';
import { durumRozeti, oncelikRozeti, slaRozeti } from './geri-bildirim.js';

export const talepOzetSatiri = (t, kategori) => html`
  <div class="talep-oge__ust"><span>${t.id}</span><span>${gorece(t.guncelleme)}</span></div>
  <b>${t.baslik}</b>
  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
    ${durumRozeti(t.durum)} ${oncelikRozeti(t.oncelik)}
    <span style="font-size:var(--fs-xs);color:var(--metin-ince)">${kategori?.ad ?? ''}</span>
  </div>`;

export const zamanCizelgesi = (t) => html`
  <div class="zaman">
    ${t.gecmis.map((g) => html`
      <div class="zaman__oge">
        <span class="zaman__nokta" aria-hidden="true"></span>
        <p class="zaman__metin">${g.metin}</p>
        <span class="zaman__alt">${g.yazar} · ${tarihSaat(g.zaman)}</span>
      </div>`)}
  </div>`;

// benYazar: 'ogrenci' | 'danisman' — kendi mesajlarını sağa hizalamak için
export function mesajAkisi(t, benYazar) {
  const ilk = { yazar: 'ogrenci', yazarAd: t.ogrenciAd, zaman: t.olusturma, metin: t.aciklama, ilk: true };
  const liste = [ilk, ...t.mesajlar];
  return html`
    <div class="mesajlar">
      ${liste.map((m) => html`
        <div class="mesaj ${m.yazar === benYazar ? 'mesaj--ben' : 'mesaj--karsi'}">
          <div class="mesaj__ust"><b>${m.yazarAd}</b><span>${tarihSaat(m.zaman)}</span>${m.ilk ? html`<span>· ilk talep</span>` : ''}</div>
          <div class="mesaj__balon">${m.metin}</div>
        </div>`)}
    </div>
    ${t.ekler?.length ? html`<ul class="ek-liste" style="margin-top:14px">${t.ekler.map((e) => html`<li>${ikon('atac')}${e.ad}</li>`)}</ul>` : ''}`;
}

export const yanitFormu = ({ yerTutucu = 'Yanıtını yaz…', ek = '' } = {}) => html`
  <form class="yanit-kutu" data-yanit-form>
    <label class="gizli-metin" for="yanit-metin">Yanıt</label>
    <textarea class="metin-alani" id="yanit-metin" name="metin" placeholder="${yerTutucu}" required maxlength="3000"></textarea>
    <div class="yanit-kutu__alt">
      <div>${ek}</div>
      <button class="btn btn--mavi" type="submit">${ikon('gonder')} Gönder</button>
    </div>
  </form>`;

export const talepBilgiKarti = (t, kategori) => html`
  <div class="kart"><div class="kart__govde">
    <dl style="margin:0;display:grid;gap:12px;font-size:var(--fs-sm)">
      <div><dt style="color:var(--metin-ince);font-size:var(--fs-xs)">Konu</dt><dd style="margin:0;font-weight:600;color:var(--metin)">${kategori?.ad}</dd></div>
      <div><dt style="color:var(--metin-ince);font-size:var(--fs-xs)">Sorumlu birim</dt><dd style="margin:0;font-weight:600;color:var(--metin)">${t.atananBirim}</dd></div>
      <div><dt style="color:var(--metin-ince);font-size:var(--fs-xs)">Yanıt süresi</dt><dd style="margin:0">${slaRozeti(t)}</dd></div>
      <div><dt style="color:var(--metin-ince);font-size:var(--fs-xs)">Oluşturma</dt><dd style="margin:0">${tarihSaat(t.olusturma)}</dd></div>
      ${t.gizli ? html`<div><dd style="margin:0;display:flex;gap:6px;align-items:center;color:var(--mor);font-weight:600">${ikon('kilit')} Gizli talep</dd></div>` : ''}
    </dl>
  </div></div>`;
