// Sayfa kabuğu: her HTML sayfasında aynı olan üst bar, navbar, mobil menü,
// Hızlı Menü modalı ve footer. Tek yerde tanımlı olduğu için menüye bir
// bağlantı eklemek tüm sayfaları birden günceller.

import { html, ciz, $ } from '../core/dom.js';
import { KURUM, API } from '../config.js';
import { api } from '../services/api.js';
import { ikon, amblem } from './ikon.js';
import { modalAc } from './katman.js';
import { toast } from './geri-bildirim.js';

const MENU = {
  ogrenci: [
    { id: 'anasayfa', ad: 'Ana Sayfa', href: 'index.html', ikon: 'ev' },
    { id: 'talep', ad: 'Talep Oluştur', href: 'talep.html', ikon: 'mesaj' },
    { id: 'taleplerim', ad: 'Taleplerim', href: 'taleplerim.html', ikon: 'gelen' },
    { id: 'randevu', ad: 'Randevu Al', href: 'randevu.html', ikon: 'takvim' },
    { id: 'rehber', ad: 'Rehber & SSS', href: 'rehber.html', ikon: 'kitap' },
  ],
  danisman: [
    { id: 'anasayfa', ad: 'Ana Sayfa', href: 'index.html', ikon: 'ev' },
    { id: 'danisman', ad: 'Danışman Paneli', href: 'danisman.html', ikon: 'izgara' },
    { id: 'rehber', ad: 'Rehber & SSS', href: 'rehber.html', ikon: 'kitap' },
  ],
};

const bas = (oturum, aktif) => {
  const menu = MENU[oturum.rol];
  const link = (m) => html`<a class="nav__link" href="${m.href}" ${m.id === aktif ? html`aria-current="page"` : ''}>${m.ad}</a>`;
  return html`
    <a class="atla" href="#icerik">İçeriğe atla</a>
    <div class="ust-bar">
      <div class="kap">
        <div class="ust-bar__sol">
          <span class="ust-bar__kurum">${KURUM.universite}</span>
          <span class="ust-bar__linkler">
            <a href="rehber.html">Sık Sorulanlar</a>
            <a href="tel:${KURUM.telefon.replace(/\D/g, '')}">${KURUM.telefon}</a>
          </span>
        </div>
        <div class="ust-bar__sag">
          <div class="rol-anahtar" role="group" aria-label="Görünüm">
            <button type="button" data-rol="ogrenci" aria-pressed="${oturum.rol === 'ogrenci'}">Öğrenci</button>
            <button type="button" data-rol="danisman" aria-pressed="${oturum.rol === 'danisman'}">Danışman</button>
          </div>
        </div>
      </div>
    </div>
    <nav class="nav" aria-label="Ana menü">
      <div class="kap">
        <a class="marka" href="index.html">
          ${amblem()}
          <span class="marka__yazi">
            <span class="marka__ust">${KURUM.kisaAd}</span>
            <span class="marka__ad">${KURUM.merkez}</span>
          </span>
        </a>
        <div class="nav__menu">${menu.map(link)}</div>
        <div class="nav__aksiyon">
          <button type="button" class="btn btn--sari" data-hizli-menu>${ikon('izgara')} Hızlı Menü</button>
        </div>
        <button type="button" class="nav__ac" data-mobil-ac aria-label="Menüyü aç" aria-expanded="false">${ikon('menu')}</button>
      </div>
    </nav>
    <div class="mobil-menu" data-acik="false">
      <div class="mobil-menu__perde" data-mobil-kapat></div>
      <div class="mobil-menu__panel" role="dialog" aria-label="Menü">
        <div class="mobil-menu__bas">
          <span class="marka__ad">${KURUM.kisaAd}</span>
          <button type="button" class="kapat" data-mobil-kapat aria-label="Menüyü kapat">${ikon('kapat')}</button>
        </div>
        ${menu.map((m) => html`<a href="${m.href}" ${m.id === aktif ? html`aria-current="page"` : ''}>${ikon(m.ikon)}${m.ad}</a>`)}
        <button type="button" class="btn btn--sari" data-hizli-menu style="margin-top:12px">${ikon('izgara')} Hızlı Menü</button>
      </div>
    </div>`;
};

const alt = (oturum) => html`
  <div class="kap footer__ust">
    <div class="footer__marka">
      <a class="marka" href="index.html">${amblem()}<span class="marka__yazi"><span class="marka__ust">${KURUM.kisaAd}</span><span class="marka__ad">${KURUM.merkez}</span></span></a>
      <p>Öğrencinin yaşadığı her sorunu doğru birime, doğru sürede ulaştıran danışmanlık otomasyonu.</p>
    </div>
    <div>
      <h3>Hızlı Erişim</h3>
      <ul>${MENU[oturum.rol].map((m) => html`<li><a href="${m.href}">${m.ad}</a></li>`)}</ul>
    </div>
    <div>
      <h3>Destek Birimleri</h3>
      <ul>
        <li><a href="rehber.html?k=psikolojik">PDR Merkezi</a></li>
        <li><a href="rehber.html?k=kariyer">Kariyer Merkezi</a></li>
        <li><a href="rehber.html?k=saglik">Engelsiz Üniversite</a></li>
        <li><a href="rehber.html?k=degisim">Dış İlişkiler Ofisi</a></li>
      </ul>
    </div>
    <div>
      <h3>İletişim</h3>
      <ul class="footer__iletisim">
        <li>${ikon('konum')}<span>${KURUM.adres}</span></li>
        <li>${ikon('telefon')}<a href="tel:${KURUM.telefon.replace(/\D/g, '')}">${KURUM.telefon}</a></li>
        <li>${ikon('eposta')}<a href="mailto:${KURUM.eposta}">${KURUM.eposta}</a></li>
        <li>${ikon('saat')}<span>${KURUM.calismaSaatleri}</span></li>
      </ul>
    </div>
  </div>
  <div class="footer__alt">
    <div class="kap">
      <span>© ${new Date().getFullYear()} ${KURUM.universite} · ${KURUM.merkez}</span>
      <div class="footer__alt-linkler">
        <a href="#">KVKK Aydınlatma Metni</a>
        <a href="#">Erişilebilirlik</a>
        ${API.mod === 'mock' ? html`<button type="button" data-demo-sifirla>Demo verisini sıfırla</button>` : ''}
      </div>
    </div>
  </div>`;

async function hizliMenuAc() {
  const { govde } = modalAc({ baslik: 'Hızlı Menü — hangi konuda yardım lazım?', icerik: '' });
  const kategoriler = await api.kategoriler();
  ciz(govde, html`<div class="hizli-izgara">${kategoriler.map(kategoriKarti)}</div>`);
}

export const kategoriKarti = (k) => html`
  <a class="hizli-kart" href="talep.html?k=${k.id}">
    <span class="ikon-kutu">${ikon(k.ikon)}</span>
    <span><b>${k.ad}</b><small>${k.birim}</small></span>
    ${k.gizli ? html`<span class="kilit" title="Gizlilik esaslı">${ikon('kilit')}</span>` : ''}
  </a>`;

// Sayfa yalnızca bir role açıksa, diğer role açıklama ve geçiş düğmesi gösterir.
// Asıl yetki kontrolü backend'de yapılmalıdır; bu yalnızca arayüz kolaylığıdır.
export function rolKapisi(oturum, beklenen, el) {
  if (oturum.rol === beklenen) return true;
  const ad = beklenen === 'danisman' ? 'danışman' : 'öğrenci';
  ciz(el, html`<div class="kap sayfa-govde">${bosKutu(ad, beklenen)}</div>`);
  el.querySelector('[data-rol-gec]').addEventListener('click', async () => {
    await api.rolDegistir(beklenen);
    location.reload();
  });
  return false;
}
const bosKutu = (ad, rol) => html`
  <div class="kart"><div class="bos">
    <div class="ikon-kutu">${ikon('kilit')}</div>
    <h3>Bu sayfa ${ad} görünümüne özel</h3>
    <p>Demo sürümünde üst bardaki anahtardan görünümü değiştirebilirsin.</p>
    <button type="button" class="btn btn--mavi" data-rol-gec="${rol}">${ad[0].toLocaleUpperCase('tr') + ad.slice(1)} görünümüne geç</button>
  </div></div>`;

// Her sayfanın ilk çağırdığı fonksiyon. Oturumu döndürür.
export async function kabukKur(aktifSayfa) {
  const oturum = await api.oturum();
  const header = $('#ust');
  const footer = $('#alt');
  ciz(header, bas(oturum, aktifSayfa));
  footer.className = 'footer';
  ciz(footer, alt(oturum));

  const mobil = $('.mobil-menu');
  const acBtn = $('[data-mobil-ac]');
  const mobilDurum = (acik) => { mobil.dataset.acik = acik; acBtn.setAttribute('aria-expanded', acik); };
  acBtn.addEventListener('click', () => mobilDurum(true));
  mobil.querySelectorAll('[data-mobil-kapat]').forEach((b) => b.addEventListener('click', () => mobilDurum(false)));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && mobilDurum(false));

  document.querySelectorAll('[data-hizli-menu]').forEach((b) => b.addEventListener('click', () => { mobilDurum(false); hizliMenuAc(); }));

  header.querySelectorAll('[data-rol]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.rol === oturum.rol) return;
    await api.rolDegistir(b.dataset.rol);
    // Rolün göremeyeceği sayfadaysa uygun sayfaya geç
    const hedef = b.dataset.rol === 'danisman'
      ? (['talep', 'taleplerim', 'randevu'].includes(aktifSayfa) ? 'danisman.html' : location.href)
      : (aktifSayfa === 'danisman' ? 'index.html' : location.href);
    location.href = hedef;
  }));

  $('[data-demo-sifirla]')?.addEventListener('click', async () => {
    await api.demoSifirla();
    toast('Demo verisi yeniden oluşturuldu');
    setTimeout(() => location.reload(), 600);
  });

  return oturum;
}
