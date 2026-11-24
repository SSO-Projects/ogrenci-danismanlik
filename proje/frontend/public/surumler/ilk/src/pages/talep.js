// Talep oluşturma sihirbazı: 1) Konu  2) Ayrıntılar  3) Özet ve onay
// Durum tek bir nesnede tutulur; her değişiklikte ilgili adım yeniden çizilir.
// Gönderilmemiş taslak sessionStorage'da saklanır (sekme kapanınca silinir).

import { html, ciz, $, parametre } from '../core/dom.js';
import { tarihSaat } from '../core/format.js';
import { api } from '../services/api.js';
import { yonlendir } from '../domain/yonlendirme.js';
import { ONCELIKLER, oncelikOner, slaBitisHesapla } from '../domain/talep.js';
import { kabukKur, rolKapisi } from '../components/kabuk.js';
import { ikon } from '../components/ikon.js';
import { rozet, toast, hataKutusu, iskelet } from '../components/geri-bildirim.js';

const TASLAK = 'odm:talep-taslak';
const ADIMLAR = ['Konu', 'Ayrıntılar', 'Özet ve onay'];
const ILETISIM = { sistem: 'Yalnızca sistem bildirimi', eposta: 'Kurumsal e-posta', telefon: 'Telefon' };

let kategoriler = [];
let oneri = null;
const d = {
  adim: 1, kategoriId: '', baslik: '', aciklama: '', oncelik: 'normal', oncelikElle: false,
  iletisim: 'sistem', gizli: false, ekler: [], kvkk: false, hatalar: {},
};

const kat = () => kategoriler.find((k) => k.id === d.kategoriId);

function taslakKaydet() {
  try { sessionStorage.setItem(TASLAK, JSON.stringify({ ...d, hatalar: {}, adim: Math.min(d.adim, 3) })); } catch { /* yok say */ }
}
function taslakYukle() {
  try { Object.assign(d, JSON.parse(sessionStorage.getItem(TASLAK)) ?? {}); } catch { /* yok say */ }
}
function taslakSil() { try { sessionStorage.removeItem(TASLAK); } catch { /* yok say */ } }

async function baslat() {
  const oturum = await kabukKur('talep');
  const kok = $('#sayfa');
  if (!rolKapisi(oturum, 'ogrenci', kok)) return;
  ciz(kok, iskelet(5));
  try { kategoriler = await api.kategoriler(); } catch (e) { ciz(kok, hataKutusu(e)); return; }

  taslakYukle();
  const k = parametre('k');
  const q = parametre('q');
  if (k && kategoriler.some((x) => x.id === k)) { d.kategoriId = k; d.adim = q ? 2 : 1; }
  if (q) {
    oneri = yonlendir(q, kategoriler);
    if (!d.aciklama) d.aciklama = q;
    if (!d.kategoriId && oneri.sonuclar[0]?.guven === 'yuksek') d.kategoriId = oneri.sonuclar[0].kategori.id;
    d.oncelik = oncelikOner(oneri);
  }
  ciz(kok, html`<div class="iki-sutun"><div class="kart"><div class="kart__govde" id="form-alani"></div></div><aside class="yapiskan" id="yan"></aside></div>`);
  olaylariBagla();
  formuCiz();
}

// ---------- Çizim ----------

function formuCiz() {
  const alan = $('#form-alani');
  if (d.adim === 'tamam') return;
  const adimlar = html`<ol class="adimlar">${ADIMLAR.map((a, i) => html`<li data-durum="${i + 1 < d.adim ? 'tamam' : i + 1 === d.adim ? 'aktif' : ''}" ${i + 1 === d.adim ? html`aria-current="step"` : ''}><span>${a}</span></li>`)}</ol>`;
  const govde = d.adim === 1 ? adim1() : d.adim === 2 ? adim2() : adim3();
  ciz(alan, html`${adimlar}<form id="talep-form" novalidate>${govde}</form>`);
  yanPanel();
}

const hata = (alan) => (d.hatalar[alan] ? html`<span class="alan__hata" id="${alan}-hata">${d.hatalar[alan]}</span>` : '');

function adim1() {
  const onerilenler = oneri?.sonuclar ?? [];
  return html`
    <h2 style="font-size:var(--fs-lg)">Talebin hangi konuyla ilgili?</h2>
    ${onerilenler.length ? html`
      <div class="oneri-bant">
        <span style="font-size:var(--fs-sm);font-weight:600">${ikon('yildiz')} Yazdığına göre önerimiz:</span>
        ${onerilenler.slice(0, 3).map((s) => html`<button type="button" class="btn btn--sm ${s.kategori.id === d.kategoriId ? 'btn--mavi' : 'btn--cizgi'}" data-kat="${s.kategori.id}">${s.kategori.ad}</button>`)}
      </div>` : ''}
    <fieldset style="border:0;padding:0;margin:0">
      <legend class="gizli-metin">Konu seç</legend>
      <div class="kat-secim">
        ${kategoriler.map((k) => html`
          <div class="kat-secenek">
            <input type="radio" name="kategori" id="k-${k.id}" value="${k.id}" ${k.id === d.kategoriId ? 'checked' : ''}>
            <label for="k-${k.id}">${k.gizli ? html`<span class="kilit" title="Gizlilik esaslı">${ikon('kilit')}</span>` : ''}<span class="ikon-kutu">${ikon(k.ikon)}</span><span>${k.ad}${k.gizli ? html` <span class="gizli-metin">(gizli)</span>` : ''}</span></label>
          </div>`)}
      </div>
    </fieldset>
    ${hata('kategoriId')}
    <div class="form-alt">
      <a class="btn btn--cizgi" href="index.html">Vazgeç</a>
      <button type="submit" class="btn btn--mavi">Devam ${ikon('ok')}</button>
    </div>`;
}

function adim2() {
  const k = kat();
  return html`
    <h2 style="font-size:var(--fs-lg)">Ayrıntıları anlat</h2>
    <div class="alan">
      <label for="baslik">Kısa başlık</label>
      <input class="girdi" id="baslik" name="baslik" maxlength="120" value="${d.baslik}" placeholder="Örn. BİL301 dersinin kontenjanı doldu" aria-invalid="${!!d.hatalar.baslik}" aria-describedby="baslik-hata">
      ${hata('baslik')}
    </div>
    <div class="alan">
      <label for="aciklama">Ne oldu? Ne istiyorsun?</label>
      <textarea class="metin-alani" id="aciklama" name="aciklama" maxlength="3000" placeholder="Durumu, tarihleri ve beklentini yaz. Ders kodu, sınav türü gibi bilgiler süreci hızlandırır." aria-invalid="${!!d.hatalar.aciklama}" aria-describedby="aciklama-ipucu aciklama-hata">${d.aciklama}</textarea>
      <span class="alan__ipucu" id="aciklama-ipucu"><span data-sayac>${d.aciklama.length}</span> / 3000 karakter · en az 20 karakter</span>
      ${hata('aciklama')}
    </div>
    <div class="alan">
      <span class="alan__etiket" id="oncelik-etiket">Öncelik</span>
      <div class="secenek-grup" role="radiogroup" aria-labelledby="oncelik-etiket">
        ${Object.entries(ONCELIKLER).map(([id, o]) => html`<label class="secenek"><input type="radio" name="oncelik" value="${id}" ${d.oncelik === id ? 'checked' : ''}><span>${o.ad}</span></label>`)}
      </div>
      <span class="alan__ipucu" data-oncelik-ipucu>${oncelikIpucu()}</span>
    </div>
    <div class="alan">
      <span class="alan__etiket" id="iletisim-etiket">Sana nasıl ulaşalım?</span>
      <div class="secenek-grup" role="radiogroup" aria-labelledby="iletisim-etiket">
        ${Object.entries(ILETISIM).map(([id, ad]) => html`<label class="secenek"><input type="radio" name="iletisim" value="${id}" ${d.iletisim === id ? 'checked' : ''}><span>${ad}</span></label>`)}
      </div>
    </div>
    <div class="alan">
      <label for="ekler">Belge ekle <span style="font-weight:400;color:var(--metin-ince)">(isteğe bağlı · PDF, JPG, PNG · en fazla 5 dosya)</span></label>
      <input class="girdi" type="file" id="ekler" multiple accept=".pdf,.jpg,.jpeg,.png">
      ${d.ekler.length ? html`<ul class="ek-liste">${d.ekler.map((e, i) => html`<li>${ikon('atac')}${e.ad} <small>(${Math.ceil(e.boyut / 1024)} KB)</small><button type="button" data-ek-sil="${i}">Kaldır</button></li>`)}</ul>` : ''}
    </div>
    <label class="onay" style="margin-bottom:8px">
      <input type="checkbox" name="gizli" ${d.gizli || k?.gizli ? 'checked' : ''} ${k?.gizli ? 'disabled' : ''}>
      <span><b>Gizli talep</b> — yalnızca yetkili birim görsün.${k?.gizli ? ' Bu konu zaten gizlilik esaslıdır.' : ''}</span>
    </label>
    <div class="form-alt">
      <button type="button" class="btn btn--cizgi" data-geri>${ikon('sol')} Geri</button>
      <button type="submit" class="btn btn--mavi">Özeti gör ${ikon('ok')}</button>
    </div>`;
}

function oncelikIpucu() {
  if (d.oncelik === 'acil') return 'Acil talepler 4 saat içinde ele alınır. Hayati bir tehlike varsa 112\'yi ara.';
  if (d.oncelik === 'yuksek') return 'Yanıt süresi yarıya iner. Süre baskısı olan durumlar için seç.';
  return 'Çoğu talep için uygundur.';
}

function adim3() {
  const k = kat();
  const sla = slaBitisHesapla(new Date(), k.slaGun, d.oncelik);
  return html`
    <h2 style="font-size:var(--fs-lg)">Göndermeden önce kontrol et</h2>
    <table class="ozet-tablo">
      <tr><th>Konu</th><td>${k.ad}</td></tr>
      <tr><th>İletilecek birim</th><td>${k.birim}</td></tr>
      <tr><th>Başlık</th><td>${d.baslik}</td></tr>
      <tr><th>Açıklama</th><td>${d.aciklama}</td></tr>
      <tr><th>Öncelik</th><td>${ONCELIKLER[d.oncelik].ad}</td></tr>
      <tr><th>İletişim</th><td>${ILETISIM[d.iletisim]}</td></tr>
      <tr><th>Ekler</th><td>${d.ekler.length ? d.ekler.map((e) => e.ad).join(', ') : '—'}</td></tr>
      <tr><th>Gizlilik</th><td>${d.gizli || k.gizli ? 'Gizli — yalnızca yetkili birim' : 'Danışman ve yetkili birim'}</td></tr>
      <tr><th>En geç yanıt</th><td>${tarihSaat(sla)}</td></tr>
    </table>
    <label class="onay" style="margin-top:20px">
      <input type="checkbox" name="kvkk" ${d.kvkk ? 'checked' : ''} aria-describedby="kvkk-hata">
      <span>Talebimin çözümü amacıyla kişisel verilerimin yetkili birimlerle paylaşılmasını kabul ediyorum. (<a href="#">KVKK Aydınlatma Metni</a>)</span>
    </label>
    ${hata('kvkk')}
    <div class="form-alt">
      <button type="button" class="btn btn--cizgi" data-geri>${ikon('sol')} Düzenle</button>
      <button type="submit" class="btn btn--sari">${ikon('gonder')} Talebi gönder</button>
    </div>`;
}

function yanPanel() {
  const k = kat();
  const yan = $('#yan');
  if (!k) {
    ciz(yan, html`
      <div class="kart"><div class="kart__govde">
        <h3 style="font-size:var(--fs-md)">İyi bir talep nasıl yazılır?</h3>
        <ul class="tikli">
          <li>${ikon('tik')}Ne olduğunu ve ne istediğini ayrı ayrı yaz.</li>
          <li>${ikon('tik')}Ders kodu, tarih, sınav türü gibi somut bilgileri ekle.</li>
          <li>${ikon('tik')}Varsa ekran görüntüsü veya belgeyi yükle.</li>
        </ul>
      </div></div>`);
    return;
  }
  ciz(yan, html`
    <div class="kart">
      <div class="kart__bas"><h3>${k.ad}</h3>${k.gizli ? rozet('Gizli', 'mor') : ''}</div>
      <div class="kart__govde">
        <div class="meta" style="flex-direction:column;gap:8px;margin-bottom:16px">
          <span>${ikon('kisiler')}${k.birim}</span>
          <span>${ikon('saat')}En geç ${k.slaGun} iş günü içinde yanıt</span>
        </div>
        <p style="font-size:var(--fs-sm)">${k.ozet}</p>
        ${k.belgeler.length ? html`
          <h4 style="font-size:var(--fs-xs);text-transform:uppercase;letter-spacing:.05em;color:var(--metin-ince)">Hazırlaman gerekenler</h4>
          <div style="display:flex;flex-direction:column;gap:8px">${k.belgeler.map((b, i) => html`<label class="onay"><input type="checkbox" id="b-${i}"><span>${b}</span></label>`)}</div>` : ''}
      </div>
    </div>
    ${k.selfServis ? html`<div class="not-kutu not-kutu--sari">${ikon('bilgi')}<p>${k.selfServis}</p></div>` : ''}
    ${k.gizli ? html`<div class="not-kutu not-kutu--bilgi">${ikon('kilit')}<p>Bu talebi akademik danışmanın dahil yalnızca ${k.birim} görür.</p></div>` : ''}`);
}

// ---------- Olaylar ----------

function dogrula() {
  const h = {};
  if (d.adim === 1 && !d.kategoriId) h.kategoriId = 'Devam etmek için bir konu seç.';
  if (d.adim === 2) {
    if (d.baslik.trim().length < 5) h.baslik = 'Başlık en az 5 karakter olmalı.';
    if (d.aciklama.trim().length < 20) h.aciklama = 'Durumu biraz daha açıklar mısın? (en az 20 karakter)';
  }
  if (d.adim === 3 && !d.kvkk) h.kvkk = 'Göndermek için onay kutusunu işaretlemelisin.';
  d.hatalar = h;
  return !Object.keys(h).length;
}

function olaylariBagla() {
  const alan = $('#form-alani');

  alan.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'baslik') d.baslik = t.value;
    if (t.name === 'aciklama') {
      d.aciklama = t.value;
      alan.querySelector('[data-sayac]').textContent = t.value.length;
      if (!d.oncelikElle) { // metin değiştikçe önceliği otomatik öner
        const yeni = oncelikOner(yonlendir(t.value, kategoriler));
        if (yeni !== d.oncelik) {
          d.oncelik = yeni;
          alan.querySelector(`input[name="oncelik"][value="${yeni}"]`).checked = true;
          alan.querySelector('[data-oncelik-ipucu]').textContent = oncelikIpucu();
        }
      }
    }
    taslakKaydet();
  });

  alan.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'kategori') { d.kategoriId = t.value; d.hatalar = {}; yanPanel(); }
    if (t.name === 'oncelik') { d.oncelik = t.value; d.oncelikElle = true; alan.querySelector('[data-oncelik-ipucu]').textContent = oncelikIpucu(); }
    if (t.name === 'iletisim') d.iletisim = t.value;
    if (t.name === 'gizli') d.gizli = t.checked;
    if (t.name === 'kvkk') d.kvkk = t.checked;
    if (t.id === 'ekler') {
      // Dosyanın kendisi backend gelince yüklenecek; şimdilik yalnızca üst veri tutulur.
      const yeni = [...t.files].map((f) => ({ ad: f.name, boyut: f.size, tur: f.type }));
      const buyuk = yeni.filter((f) => f.boyut > 10 * 1024 * 1024);
      if (buyuk.length) toast('10 MB üzerindeki dosyalar eklenmedi', 'hata');
      d.ekler = [...d.ekler, ...yeni.filter((f) => f.boyut <= 10 * 1024 * 1024)].slice(0, 5);
      formuCiz();
    }
    taslakKaydet();
  });

  alan.addEventListener('click', (e) => {
    const katBtn = e.target.closest('[data-kat]');
    if (katBtn) { d.kategoriId = katBtn.dataset.kat; formuCiz(); }
    if (e.target.closest('[data-geri]')) { d.adim -= 1; d.hatalar = {}; formuCiz(); alan.scrollIntoView({ block: 'start' }); }
    const sil = e.target.closest('[data-ek-sil]');
    if (sil) { d.ekler.splice(Number(sil.dataset.ekSil), 1); taslakKaydet(); formuCiz(); }
  });

  alan.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!dogrula()) {
      formuCiz();
      alan.querySelector('[aria-invalid="true"], .alan__hata')?.scrollIntoView({ block: 'center' });
      alan.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    if (d.adim < 3) { d.adim += 1; formuCiz(); alan.scrollIntoView({ block: 'start' }); taslakKaydet(); return; }
    await gonder();
  });
}

async function gonder() {
  const btn = $('#talep-form button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Gönderiliyor…';
  try {
    const t = await api.talepOlustur({
      kategoriId: d.kategoriId, baslik: d.baslik, aciklama: d.aciklama,
      oncelik: d.oncelik, iletisim: d.iletisim, gizli: d.gizli, ekler: d.ekler,
    });
    taslakSil();
    d.adim = 'tamam';
    const k = kat();
    ciz($('#sayfa'), html`
      <div class="kart"><div class="basari-ekrani">
        <div class="ikon-kutu ikon-kutu--sari">${ikon('onay')}</div>
        <h2>Talebin alındı</h2>
        <p>Takip numaran:</p>
        <div class="talep-no">${t.id}</div>
        <p style="max-width:52ch;margin-inline:auto">Talebin <b>${k.birim}</b> birimine iletildi. En geç <b>${tarihSaat(t.slaBitis)}</b> tarihine kadar yanıt alacaksın. Her durum değişikliğinde bildirim gönderilir.</p>
        <div class="sonuc-aksiyon" style="justify-content:center">
          <a class="btn btn--mavi" href="taleplerim.html?id=${t.id}">Talebimi takip et</a>
          <a class="btn btn--cizgi" href="randevu.html?k=${k.id}">Danışmanla randevu al</a>
        </div>
      </div></div>`);
    window.scrollTo({ top: 0 });
  } catch (err) {
    toast(err.message, 'hata');
    btn.disabled = false;
    btn.textContent = 'Talebi gönder';
  }
}

baslat();
