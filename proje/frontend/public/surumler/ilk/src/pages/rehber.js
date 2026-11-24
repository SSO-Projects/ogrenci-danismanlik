// Rehber: her konunun sorumlu birimi, adımları, belgeleri + SSS.
// Talep açmadan önce öğrencinin kendi sorununu çözebilmesi için var;
// danışman yükünü azaltan ilk savunma hattı budur.

import { html, ciz, $, parametre } from '../core/dom.js';
import { normallestir } from '../core/metin.js';
import { api } from '../services/api.js';
import { kabukKur } from '../components/kabuk.js';
import { ikon } from '../components/ikon.js';
import { rozet, bos, iskelet, hataKutusu } from '../components/geri-bildirim.js';

let kategoriler = [];
let sss = [];
let oturum;

async function baslat() {
  oturum = await kabukKur('rehber');
  const kok = $('#sayfa');
  ciz(kok, iskelet(6));
  try { [kategoriler, sss] = await Promise.all([api.kategoriler(), api.sss()]); } catch (e) { ciz(kok, hataKutusu(e)); return; }

  ciz(kok, html`
    <div class="rehber-arama" style="margin-bottom:28px">
      <form class="soru-kutu" role="search" id="rehber-form">
        ${ikon('ara')}
        <label for="rehber-ara" class="gizli-metin">Rehberde ara</label>
        <input id="rehber-ara" type="search" placeholder="Konu, birim veya soru ara… (örn. staj, transkript, itiraz)" autocomplete="off">
      </form>
    </div>
    <div class="rehber-izgara">
      <section aria-labelledby="konu-baslik">
        <h2 class="bolum__baslik" id="konu-baslik" style="margin-bottom:20px">Konular</h2>
        <div id="konular"></div>
      </section>
      <aside aria-labelledby="sss-baslik">
        <h2 class="bolum__baslik" id="sss-baslik" style="margin-bottom:20px">Sık Sorulanlar</h2>
        <div id="sss"></div>
        ${oturum.rol === 'ogrenci' ? html`
          <div class="kart" style="margin-top:20px;border-top:4px solid var(--sari)"><div class="kart__govde">
            <h3 style="font-size:var(--fs-md)">Aradığını bulamadın mı?</h3>
            <p style="font-size:var(--fs-sm)">Sorununu yaz, seni doğru birime yönlendirelim.</p>
            <a class="btn btn--mavi btn--blok" href="talep.html">Talep oluştur</a>
          </div></div>` : ''}
      </aside>
    </div>`);

  const acilacak = parametre('k');
  listeleriCiz(acilacak);
  $('#rehber-form').addEventListener('submit', (e) => e.preventDefault());
  $('#rehber-ara').addEventListener('input', (e) => listeleriCiz(null, e.target.value));
  if (acilacak) document.getElementById(`konu-${acilacak}`)?.scrollIntoView({ block: 'start' });
}

function listeleriCiz(acilacak, arama = '') {
  const q = normallestir(arama);
  const eslesir = (metin) => !q || normallestir(metin).includes(q);
  const konular = kategoriler.filter((k) => eslesir(`${k.ad} ${k.birim} ${k.ozet} ${k.anahtar.join(' ')} ${k.adimlar.join(' ')}`));
  const sorular = sss.filter((s) => eslesir(`${s.soru} ${s.cevap}`));

  ciz($('#konular'), konular.length ? html`${konular.map((k) => html`
    <details class="akordeon" id="konu-${k.id}" ${k.id === acilacak || (q && konular.length <= 3) ? 'open' : ''}>
      <summary>
        <span class="ikon-kutu">${ikon(k.ikon)}</span>
        <span><span style="display:block">${k.ad}</span><small style="font-weight:500;color:var(--metin-ince)">${k.birim}</small></span>
        <span class="ok">${ikon('asagi')}</span>
      </summary>
      <div class="akordeon__govde">
        <p>${k.ozet}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px">
          ${rozet(`En geç ${k.slaGun} iş günü`, 'bilgi', 'rozet--duz')}
          ${k.gizli ? rozet('Gizlilik esaslı', 'mor', 'rozet--duz') : ''}
        </div>
        ${k.selfServis ? html`<div class="not-kutu not-kutu--sari" style="margin-bottom:18px">${ikon('bilgi')}<p>${k.selfServis}</p></div>` : ''}
        <div class="rehber-detay">
          <div><h4>Adımlar</h4><ol class="sirali">${k.adimlar.map((a) => html`<li>${a}</li>`)}</ol></div>
          <div><h4>Gerekli belgeler</h4>${k.belgeler.length ? html`<ul class="tikli">${k.belgeler.map((b) => html`<li>${ikon('tik')}${b}</li>`)}</ul>` : html`<p>Belge gerekmez.</p>`}</div>
        </div>
        ${oturum.rol === 'ogrenci' ? html`<div class="sonuc-aksiyon"><a class="btn btn--mavi btn--sm" href="talep.html?k=${k.id}">Bu konuda talep oluştur</a>${!k.gizli ? html`<a class="btn btn--cizgi btn--sm" href="randevu.html?k=${k.id}">Randevu al</a>` : ''}</div>` : ''}
      </div>
    </details>`)}` : html`<div class="kart">${bos({ ikonAd: 'ara', baslik: 'Eşleşen konu yok', metin: 'Farklı bir kelime dene ya da talep oluştur.' })}</div>`);

  ciz($('#sss'), sorular.length ? html`${sorular.map((s) => html`
    <details class="akordeon">
      <summary><span>${s.soru}</span><span class="ok">${ikon('asagi')}</span></summary>
      <div class="akordeon__govde"><p style="margin:0">${s.cevap}</p></div>
    </details>`)}` : html`<p style="font-size:var(--fs-sm);color:var(--metin-ince)">Eşleşen soru yok.</p>`);
}

baslat();
