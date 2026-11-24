import { html, ciz, $, hareketAzalt } from '../core/dom.js';
import { gunNo, ayKisa, sayi } from '../core/format.js';
import { api } from '../services/api.js';
import { API, ACIL_HATLAR } from '../config.js';
import { yonlendir } from '../domain/yonlendirme.js';
import { kabukKur, kategoriKarti } from '../components/kabuk.js';
import { ikon } from '../components/ikon.js';
import { rozet } from '../components/geri-bildirim.js';

const ORNEKLER = [
  'Ders kaydında kontenjan doldu',
  'Fizik notuma itiraz etmek istiyorum',
  'Staj için SGK girişi',
  'Sınav kaygısı yaşıyorum',
  'OBS şifremi unuttum',
];

const SLAYTLAR = [
  { ikon: 'takvim', ust: 'Akademik Takvim', baslik: 'Ekle-bırak haftası yaklaşıyor', metin: 'Ders değişikliği için danışman onayı gerekir. Sorun yaşarsan talebini şimdiden aç.', link: 'talep.html?k=ders-kaydi', linkMetin: 'Ders kaydı talebi' },
  { ikon: 'kisi', ust: 'Randevu', baslik: 'Danışmanınla 20 dakikalık görüşme', metin: 'Ofis saatlerinden boş olanı seç; yüz yüze ya da çevrim içi görüş.', link: 'randevu.html', linkMetin: 'Randevu al' },
  { ikon: 'kalp', ust: 'Gizlilik esaslı', baslik: 'Psikolojik destek talebin yalnızca uzmana gider', metin: 'Akademik danışmanın dahil hiç kimse PDR taleplerini göremez.', link: 'talep.html?k=psikolojik', linkMetin: 'Destek iste' },
];

let kategoriler = [];

async function baslat() {
  await kabukKur('anasayfa');
  sliderKur();
  orneklerKur();
  alternatifDinle();
  $('#soru-form').addEventListener('submit', (e) => { e.preventDefault(); sorgula($('#soru').value); });

  const [kat, duyurular, ist] = await Promise.all([api.kategoriler(), api.duyurular(), api.istatistikler()]);
  kategoriler = kat;
  ciz($('#hizli-izgara'), html`${kategoriler.map(kategoriKarti)}`);
  duyurulariCiz(duyurular);
  rakamlariCiz(ist);

  const q = new URLSearchParams(location.search).get('q');
  if (q) { $('#soru').value = q; sorgula(q); }
}

function orneklerKur() {
  const kutu = $('#ornekler');
  kutu.insertAdjacentHTML('beforeend', String(html`${ORNEKLER.map((o) => html`<button type="button" class="ornek">${o}</button>`)}`));
  kutu.addEventListener('click', (e) => {
    const b = e.target.closest('.ornek');
    if (!b) return;
    $('#soru').value = b.textContent;
    sorgula(b.textContent);
  });
}

// ---------- Akıllı yönlendirme ----------

let son = null; // { sonuc, metin } — alternatif seçilince yeniden çizmek için

function sonucPaneliCiz() {
  const { sonuc, metin } = son;
  ciz($('#yonlendirme'), html`<div class="kap">${sonuc.acil ? acilPanel() : ''}${sonuc.sonuclar.length ? sonucCiz(sonuc, metin) : eslesmeYok(metin)}</div>`);
}

function sorgula(metin) {
  const alan = $('#yonlendirme');
  if (!metin.trim()) { $('#soru').focus(); return; }
  son = { sonuc: yonlendir(metin, kategoriler), metin };
  alan.hidden = false;
  sonucPaneliCiz();
  alan.focus({ preventScroll: true });
  alan.scrollIntoView({ behavior: hareketAzalt() ? 'auto' : 'smooth', block: 'start' });
}

function alternatifDinle() {
  $('#yonlendirme').addEventListener('click', (e) => {
    const b = e.target.closest('[data-alternatif]');
    if (!b || !son) return;
    const liste = son.sonuc.sonuclar;
    const secilen = liste.find((s) => s.kategori.id === b.dataset.alternatif);
    son.sonuc = { ...son.sonuc, sonuclar: [secilen, ...liste.filter((s) => s !== secilen)] };
    sonucPaneliCiz();
  });
}

const acilPanel = () => html`
  <div class="acil-panel" role="alert">
    <h2>${ikon('uyari')} Şu an güvende değilsen lütfen beklemeden ara</h2>
    <p>Yazdıkların acil destek gerektirebilecek bir durumu işaret ediyor. Talebin oluşturulsa bile ilk yanıtı beklemek yerine aşağıdaki hatlardan birine hemen ulaşabilirsin. Yalnız değilsin.</p>
    <div class="acil-hatlar">${ACIL_HATLAR.map((h) => html`<a href="tel:${h.numara.replace(/\D/g, '')}">${ikon('telefon')}${h.ad}: ${h.numara}</a>`)}</div>
  </div>`;

function sonucCiz({ sonuclar, ivedi }, metin) {
  const [ana, ...digerleri] = sonuclar;
  const k = ana.kategori;
  const q = encodeURIComponent(metin);
  return html`
    <div class="bolum__bas" style="margin-bottom:20px">
      <div>
        <h2 class="bolum__baslik">Seni şuraya yönlendiriyoruz</h2>
        <p class="bolum__alt">"${metin}" için en uygun konu aşağıda. Yanlışsa alternatiflerden birini seç.</p>
      </div>
    </div>
    <div class="sonuc-ana">
      <article class="sonuc-kart">
        <div class="sonuc-kart__bas">
          <span class="ikon-kutu ikon-kutu--sari">${ikon(k.ikon)}</span>
          <div>
            ${rozet(ana.guven === 'yuksek' ? 'Güçlü eşleşme' : 'Olası eşleşme', ana.guven === 'yuksek' ? 'basari' : 'uyari')}
            ${ivedi ? rozet('Öncelikli işlenecek', 'tehlike') : ''}
            <h2>${k.ad}</h2>
            <div class="meta">
              <span>${ikon('kisiler')}${k.birim}</span>
              <span>${ikon('saat')}En geç ${k.slaGun} iş günü içinde yanıt</span>
              ${k.gizli ? html`<span>${ikon('kilit')}Gizlilik esaslı</span>` : ''}
            </div>
          </div>
        </div>
        ${k.selfServis ? html`<div class="not-kutu not-kutu--sari" style="margin-bottom:16px">${ikon('bilgi')}<p><b>Talep açmadan çözebilirsin:</b> ${k.selfServis}</p></div>` : ''}
        <h3 style="font-size:var(--fs-sm)">İzleyeceğin adımlar</h3>
        <ol class="sirali">${k.adimlar.map((a) => html`<li>${a}</li>`)}</ol>
        ${k.belgeler.length ? html`<h3 style="font-size:var(--fs-sm);margin-top:18px">Hazırlaman gerekenler</h3><ul class="tikli">${k.belgeler.map((b) => html`<li>${ikon('tik')}${b}</li>`)}</ul>` : ''}
        <div class="sonuc-aksiyon">
          <a class="btn btn--mavi" href="talep.html?k=${k.id}&q=${q}">${ikon('mesaj')} Bu konuda talep oluştur</a>
          <a class="btn btn--cizgi" href="randevu.html?k=${k.id}">${ikon('takvim')} Randevu al</a>
          <a class="btn btn--hayalet" href="rehber.html?k=${k.id}">Rehberde oku ${ikon('ok')}</a>
        </div>
      </article>
      <aside>
        <h3 style="font-size:var(--fs-sm);color:var(--metin-soluk)">Başka bir konu olabilir mi?</h3>
        <div class="alternatifler">
          ${digerleri.length ? digerleri.map((s) => html`
            <button type="button" class="alternatif" data-alternatif="${s.kategori.id}">
              <span class="ikon-kutu">${ikon(s.kategori.ikon)}</span>
              <span><b>${s.kategori.ad}</b><small>${s.kategori.birim}</small></span>
            </button>`) : html`<p style="font-size:var(--fs-sm)">Başka güçlü bir eşleşme yok.</p>`}
          <a class="alternatif" href="talep.html?q=${q}">
            <span class="ikon-kutu">${ikon('izgara')}</span>
            <span><b>Konuyu kendim seçeyim</b><small>Tüm kategoriler</small></span>
          </a>
        </div>
      </aside>
    </div>`;
}

const eslesmeYok = (metin) => html`
  <div class="sonuc-kart" style="border-left-color:var(--mavi)">
    <h2 style="font-size:var(--fs-lg)">Bu konuyu otomatik tanıyamadık</h2>
    <p>Sorun değil — talebini genel danışmanlık olarak aç, akademik danışmanın doğru birime yönlendirsin.</p>
    <div class="sonuc-aksiyon">
      <a class="btn btn--mavi" href="talep.html?q=${encodeURIComponent(metin)}">Talep oluştur</a>
      <a class="btn btn--cizgi" href="rehber.html">Rehbere göz at</a>
    </div>
  </div>`;

// ---------- Slider ----------

function sliderKur() {
  const kok = $('#slider');
  ciz(kok, html`
    <div class="slider__sahne">
      ${SLAYTLAR.map((s, i) => html`
        <div class="slide" role="group" aria-roledescription="slayt" aria-label="${i + 1} / ${SLAYTLAR.length}" aria-hidden="${i !== 0}">
          <span class="slide__ikon ikon-kutu ikon-kutu--sari">${ikon(s.ikon)}</span>
          <span class="slide__ust">${s.ust}</span>
          <h2>${s.baslik}</h2>
          <p>${s.metin}</p>
          <a href="${s.link}" ${i !== 0 ? html`tabindex="-1"` : ''}>${s.linkMetin} ${ikon('ok')}</a>
        </div>`)}
    </div>
    <div class="slider__alt">
      <button type="button" class="slider__ok" data-yon="-1" aria-label="Önceki">${ikon('sol')}</button>
      <span class="slider__sayac" aria-live="polite"><b data-sayac>01</b> <span>/ ${String(SLAYTLAR.length).padStart(2, '0')}</span></span>
      <button type="button" class="slider__ok" data-yon="1" aria-label="Sonraki">${ikon('sag')}</button>
      <div class="slider__noktalar">${SLAYTLAR.map((_, i) => html`<button type="button" data-git="${i}" aria-label="Slayt ${i + 1}" aria-current="${i === 0}"></button>`)}</div>
    </div>`);

  let aktif = 0;
  const git = (i) => {
    aktif = (i + SLAYTLAR.length) % SLAYTLAR.length;
    kok.querySelectorAll('.slide').forEach((s, j) => {
      s.setAttribute('aria-hidden', j !== aktif);
      s.querySelector('a').tabIndex = j === aktif ? 0 : -1;
    });
    kok.querySelectorAll('[data-git]').forEach((b, j) => b.setAttribute('aria-current', j === aktif));
    kok.querySelector('[data-sayac]').textContent = String(aktif + 1).padStart(2, '0');
  };
  kok.addEventListener('click', (e) => {
    const yon = e.target.closest('[data-yon]');
    const hedef = e.target.closest('[data-git]');
    if (yon) git(aktif + Number(yon.dataset.yon));
    if (hedef) git(Number(hedef.dataset.git));
  });

  if (!hareketAzalt()) {
    let dur = false;
    kok.addEventListener('mouseenter', () => { dur = true; });
    kok.addEventListener('mouseleave', () => { dur = false; });
    kok.addEventListener('focusin', () => { dur = true; });
    kok.addEventListener('focusout', () => { dur = false; });
    setInterval(() => !dur && git(aktif + 1), 6000);
  }
}

// ---------- Duyurular & rakamlar ----------

function duyurulariCiz(liste) {
  const sutun = (baslik, ikonAd, ogeler) => html`
    <div class="duyuru-sutun">
      <h3>${ikon(ikonAd)}${baslik}</h3>
      ${ogeler.map((d) => html`
        <article class="duyuru">
          <div class="tarih-kutu" aria-hidden="true"><span class="tarih-kutu__gun">${gunNo(d.tarih)}</span><span class="tarih-kutu__ay">${ayKisa(d.tarih)}</span></div>
          <div><b>${d.baslik}</b><p>${d.ozet}</p></div>
        </article>`)}
    </div>`;
  ciz($('#duyurular'), html`
    ${sutun('Akademik Takvim', 'takvim', liste.filter((d) => d.tur === 'takvim'))}
    ${sutun('Danışmanlık Duyuruları', 'zil', liste.filter((d) => d.tur === 'duyuru'))}`);
}

function rakamlariCiz(ist) {
  const ogeler = [
    { deger: ist.kategoriSayisi, etiket: 'Danışmanlık konusu' },
    { deger: ist.birimSayisi, etiket: 'Yetkili birim' },
    { deger: ist.toplamTalep, etiket: 'Alınan talep' },
    { deger: ist.cozulen, etiket: 'Sonuçlanan talep' },
    { deger: ist.ortIlkYanitSaat, etiket: 'Saat — ortalama ilk yanıt' },
  ];
  $('#rakam-not').textContent = API.mod === 'mock' ? 'Demo verisinden anlık hesaplanır.' : 'Sistem verisinden anlık hesaplanır.';
  ciz($('#rakamlar'), html`${ogeler.map((o) => html`<div class="rakam"><div class="rakam__deger" data-hedef="${o.deger}">${sayi(o.deger)}</div><div class="rakam__etiket">${o.etiket}</div></div>`)}`);

  if (hareketAzalt()) return;
  const gozcu = new IntersectionObserver((girdiler) => {
    if (!girdiler.some((g) => g.isIntersecting)) return;
    gozcu.disconnect();
    document.querySelectorAll('[data-hedef]').forEach((el) => {
      const hedef = Number(el.dataset.hedef);
      const t0 = performance.now();
      const adim = (t) => {
        const p = Math.min(1, (t - t0) / 900);
        el.textContent = sayi(Math.round(hedef * (1 - (1 - p) ** 3)));
        if (p < 1) requestAnimationFrame(adim);
      };
      requestAnimationFrame(adim);
    });
  }, { threshold: 0.4 });
  gozcu.observe($('#rakamlar'));
}

baslat();
