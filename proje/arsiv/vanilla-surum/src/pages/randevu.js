// Randevu: danışmanın ofis saatlerinden üretilen 20 dakikalık slotlar.
// Slot seç → konu ve görüşme türü → onay. Alttaki listede mevcut randevular.

import { html, ciz, $, parametre } from '../core/dom.js';
import { tarih, saat, gunAdi, gunNo, ayKisa, tarihSaat } from '../core/format.js';
import { api } from '../services/api.js';
import { GORUSME_TURLERI } from '../domain/randevu.js';
import { kabukKur, rolKapisi } from '../components/kabuk.js';
import { ikon } from '../components/ikon.js';
import { bos, iskelet, toast, hataKutusu } from '../components/geri-bildirim.js';

let kategoriler = [];
let veri = null;       // { danisman, gunler }
let secili = null;     // slot ISO
const onKategori = parametre('k') ?? '';

const basHarfler = (ad) => ad.replace(/^(Prof\.|Doç\.|Dr\.|Öğr\.|Üyesi|\s)+/g, '').split(' ').map((p) => p[0]).slice(0, 2).join('');

async function baslat() {
  const oturum = await kabukKur('randevu');
  const kok = $('#sayfa');
  if (!rolKapisi(oturum, 'ogrenci', kok)) return;
  ciz(kok, iskelet(6));
  try {
    [kategoriler, veri] = await Promise.all([api.kategoriler(), api.randevuSlotlari({ gunSayisi: 10 })]);
  } catch (e) { ciz(kok, hataKutusu(e)); return; }

  const d = veri.danisman;
  ciz(kok, html`
    <div class="iki-sutun">
      <div style="display:flex;flex-direction:column;gap:20px">
        <div class="kart"><div class="kart__govde danisman-kart">
          <span class="avatar" aria-hidden="true">${basHarfler(d.ad)}</span>
          <div>
            <b style="color:var(--metin);display:block">${d.ad}</b>
            <span style="font-size:var(--fs-sm)">${d.bolum} · Akademik Danışman</span>
            <div class="meta" style="margin-top:6px"><span>${ikon('konum')}${d.ofis}</span><span>${ikon('eposta')}${d.eposta}</span></div>
          </div>
        </div></div>
        <div class="kart">
          <div class="kart__bas"><h2>Uygun saatler</h2><span style="font-size:var(--fs-xs);color:var(--metin-ince)">20 dakikalık görüşmeler</span></div>
          <div class="kart__govde"><div class="gun-seritleri" id="gunler"></div></div>
        </div>
      </div>
      <aside class="yapiskan">
        <div class="kart" id="randevu-form-kart"></div>
        <div class="kart">
          <div class="kart__bas"><h3>Randevularım</h3></div>
          <div class="kart__govde" id="randevularim" style="padding-block:4px"></div>
        </div>
      </aside>
    </div>`);

  olaylar();
  gunleriCiz();
  formCiz();
  randevularimCiz();
}

function gunleriCiz() {
  ciz($('#gunler'), html`${veri.gunler.map((g) => html`
    <div class="gun">
      <div class="gun__bas"><b>${gunNo(g.tarih)} ${ayKisa(g.tarih)}</b><span>${gunAdi(g.tarih)}</span></div>
      <div class="gun__slotlar">
        ${g.slotlar.length
          ? g.slotlar.map((s) => html`<button type="button" class="slot" data-slot="${s.bas}" ${s.dolu ? 'disabled' : ''} aria-pressed="${s.bas === secili}" aria-label="${tarih(s.bas)} ${saat(s.bas)}${s.dolu ? ' dolu' : ''}">${saat(s.bas)}</button>`)
          : html`<span class="gun__bos">Ofis saati yok</span>`}
      </div>
    </div>`)}`);
}

function formCiz() {
  const kart = $('#randevu-form-kart');
  if (!secili) {
    ciz(kart, html`<div class="kart__govde">${bos({ ikonAd: 'takvim', baslik: 'Bir saat seç', metin: 'Soldaki takvimden sana uygun bir saati seçerek başla.' })}</div>`);
    return;
  }
  ciz(kart, html`
    <div class="kart__bas"><h3>Randevu bilgileri</h3></div>
    <form class="kart__govde" id="randevu-form">
      <div class="not-kutu not-kutu--bilgi" style="margin-bottom:16px">${ikon('takvim')}<p><b>${gunAdi(secili)}, ${tarih(secili)}</b><br>${saat(secili)} – ${saat(new Date(new Date(secili).getTime() + 20 * 60000))}</p></div>
      <div class="alan">
        <label for="konu">Görüşme konusu</label>
        <select class="secim" id="konu" name="kategoriId" required>
          <option value="">Seç…</option>
          ${kategoriler.filter((k) => !k.gizli).map((k) => html`<option value="${k.id}" ${k.id === onKategori ? 'selected' : ''}>${k.ad}</option>`)}
        </select>
      </div>
      <div class="alan">
        <span class="alan__etiket" id="tur-etiket">Görüşme türü</span>
        <div class="secenek-grup" role="radiogroup" aria-labelledby="tur-etiket">
          ${Object.entries(GORUSME_TURLERI).map(([id, ad], i) => html`<label class="secenek"><input type="radio" name="tur" value="${id}" ${i === 0 ? 'checked' : ''}><span>${ikon(id === 'yuzyuze' ? 'konum' : 'video')}${ad}</span></label>`)}
        </div>
      </div>
      <div class="alan">
        <label for="not">Not <span style="font-weight:400;color:var(--metin-ince)">(isteğe bağlı)</span></label>
        <textarea class="metin-alani" id="not" name="not" style="min-height:80px" maxlength="500" placeholder="Danışmanın hazırlıklı gelsin diye kısaca yaz."></textarea>
      </div>
      <button class="btn btn--sari btn--blok" type="submit">${ikon('onay')} Randevuyu onayla</button>
    </form>`);
}

async function randevularimCiz() {
  const alan = $('#randevularim');
  const liste = await api.randevuListele({ kapsam: 'benim' });
  const gelecek = liste.filter((r) => new Date(r.bas) > new Date());
  ciz(alan, gelecek.length
    ? html`${gelecek.map((r) => html`
      <div class="randevu-oge">
        <div class="tarih-kutu" aria-hidden="true"><span class="tarih-kutu__gun">${gunNo(r.bas)}</span><span class="tarih-kutu__ay">${ayKisa(r.bas)}</span></div>
        <div class="randevu-oge__bilgi">
          <b>${saat(r.bas)} · ${kategoriler.find((k) => k.id === r.kategoriId)?.ad ?? 'Genel görüşme'}</b>
          <small>${GORUSME_TURLERI[r.tur]}</small>
        </div>
        <button type="button" class="btn btn--tehlike btn--sm" data-iptal="${r.id}" aria-label="${tarihSaat(r.bas)} randevusunu iptal et">İptal</button>
      </div>`)}`
    : html`<p style="font-size:var(--fs-sm);color:var(--metin-ince);padding:12px 0">Yaklaşan randevun yok.</p>`);
}

function olaylar() {
  $('#gunler').addEventListener('click', (e) => {
    const b = e.target.closest('[data-slot]');
    if (!b || b.disabled) return;
    secili = b.dataset.slot;
    gunleriCiz();
    formCiz();
    if (matchMedia('(max-width: 980px)').matches) $('#randevu-form-kart').scrollIntoView({ behavior: 'smooth' });
  });

  $('#randevu-form-kart').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.kategoriId.value) { f.kategoriId.focus(); toast('Görüşme konusunu seç', 'hata'); return; }
    f.querySelector('button[type="submit"]').disabled = true;
    try {
      const r = await api.randevuOlustur({ bas: secili, kategoriId: f.kategoriId.value, tur: f.tur.value, not: f.not.value });
      toast(`Randevun oluşturuldu: ${tarihSaat(r.bas)}`);
      secili = null;
    } catch (err) {
      toast(err.message, 'hata');
    }
    veri = await api.randevuSlotlari({ gunSayisi: 10 });
    gunleriCiz(); formCiz(); randevularimCiz();
  });

  $('#randevularim').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-iptal]');
    if (!b) return;
    b.disabled = true;
    await api.randevuIptal(b.dataset.iptal);
    toast('Randevu iptal edildi');
    veri = await api.randevuSlotlari({ gunSayisi: 10 });
    gunleriCiz(); randevularimCiz();
  });
}

baslat();
