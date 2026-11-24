// Öğrencinin kendi talepleri: solda liste (Açık / Sonuçlanan sekmeleri),
// sağda seçili talebin detayı. Seçim URL'de (?id=) tutulur; bağlantı paylaşılabilir,
// geri tuşu çalışır.

import { html, ciz, $, parametre } from '../core/dom.js';
import { api } from '../services/api.js';
import { acikMi } from '../domain/talep.js';
import { kabukKur, rolKapisi } from '../components/kabuk.js';
import { ikon } from '../components/ikon.js';
import { durumRozeti, oncelikRozeti, bos, iskelet, toast, hataKutusu } from '../components/geri-bildirim.js';
import { talepOzetSatiri, zamanCizelgesi, mesajAkisi, yanitFormu, talepBilgiKarti } from '../components/talep-parcalari.js';

let kategoriler = [];
let talepler = [];
let sekme = 'acik';
let seciliId = parametre('id');

const katBul = (id) => kategoriler.find((k) => k.id === id);

async function baslat() {
  const oturum = await kabukKur('taleplerim');
  const kok = $('#sayfa');
  if (!rolKapisi(oturum, 'ogrenci', kok)) return;
  ciz(kok, html`
    <div class="talep-duzen">
      <div class="kart">
        <div class="sekmeler" role="tablist" id="sekmeler"></div>
        <div class="talep-listesi" id="liste">${iskelet(4)}</div>
      </div>
      <section id="detay" aria-live="polite"></section>
    </div>`);

  try {
    [kategoriler, talepler] = await Promise.all([api.kategoriler(), api.talepListele({ kapsam: 'benim' })]);
  } catch (e) { ciz(kok, hataKutusu(e)); return; }

  const secili = talepler.find((t) => t.id === seciliId);
  if (secili && !acikMi(secili)) sekme = 'kapali';
  if (!secili) seciliId = talepler.find(acikMi)?.id ?? talepler[0]?.id ?? null;

  olaylar();
  listeCiz();
  detayCiz();
}

function listeCiz() {
  const acik = talepler.filter(acikMi);
  const kapali = talepler.filter((t) => !acikMi(t));
  ciz($('#sekmeler'), html`
    <button class="sekme" role="tab" data-sekme="acik" aria-selected="${sekme === 'acik'}">Açık <span class="sekme__sayi">${acik.length}</span></button>
    <button class="sekme" role="tab" data-sekme="kapali" aria-selected="${sekme === 'kapali'}">Sonuçlanan <span class="sekme__sayi">${kapali.length}</span></button>`);

  const liste = sekme === 'acik' ? acik : kapali;
  ciz($('#liste'), liste.length
    ? html`${liste.map((t) => html`<button type="button" class="talep-oge" data-id="${t.id}" aria-current="${t.id === seciliId}">${talepOzetSatiri(t, katBul(t.kategoriId))}</button>`)}`
    : bos({ baslik: sekme === 'acik' ? 'Açık talebin yok' : 'Henüz sonuçlanan talep yok', metin: 'Yeni bir sorun yaşarsan talep oluşturabilirsin.', aksiyon: html`<a class="btn btn--mavi btn--sm" href="talep.html">Talep oluştur</a>` }));
}

async function detayCiz() {
  const alan = $('#detay');
  if (!seciliId) {
    ciz(alan, html`<div class="kart">${bos({ ikonAd: 'mesaj', baslik: 'Henüz talebin yok', metin: 'Talep oluşturduğunda durumunu buradan takip edeceksin.', aksiyon: html`<a class="btn btn--mavi" href="talep.html">İlk talebini oluştur</a>` })}</div>`);
    return;
  }
  ciz(alan, html`<div class="kart">${iskelet(6)}</div>`);
  let t;
  try { t = await api.talepGetir(seciliId); } catch (e) { ciz(alan, hataKutusu(e)); return; }
  const k = katBul(t.kategoriId);
  const yanitBekleniyor = t.durum === 'yanit-bekleniyor';

  ciz(alan, html`
    <div class="kart" style="margin-bottom:20px"><div class="kart__govde">
      <div class="talep-detay-bas">
        <div>
          <span style="font-size:var(--fs-xs);color:var(--metin-ince);font-weight:600">${t.id}</span>
          <h2>${t.baslik}</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">${durumRozeti(t.durum)} ${oncelikRozeti(t.oncelik)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn--cizgi btn--sm" href="randevu.html?k=${t.kategoriId}">${ikon('takvim')} Randevu al</a>
          ${acikMi(t) ? html`<button type="button" class="btn btn--cizgi btn--sm" data-cozuldu>${ikon('onay')} Sorunum çözüldü</button>` : ''}
        </div>
      </div>
      ${yanitBekleniyor ? html`<div class="not-kutu not-kutu--sari" style="margin-top:16px">${ikon('zil')}<p><b>Senden yanıt bekleniyor.</b> Talebin sen yanıt verene kadar beklemede.</p></div>` : ''}
    </div></div>
    <div class="detay-izgara">
      <div class="kart">
        <div class="kart__bas"><h3>Yazışma</h3></div>
        <div class="kart__govde">
          ${mesajAkisi(t, 'ogrenci')}
          ${acikMi(t) ? yanitFormu({ yerTutucu: yanitBekleniyor ? 'İstenen bilgiyi buraya yaz…' : 'Ek bilgi veya soru yaz…' }) : html`<p style="margin-top:16px;font-size:var(--fs-sm);color:var(--metin-ince)">Bu talep sonuçlandı. Sorun devam ediyorsa <a href="talep.html?k=${t.kategoriId}">yeni talep aç</a>.</p>`}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:16px">
        ${talepBilgiKarti(t, k)}
        <div class="kart"><div class="kart__bas"><h3>Süreç</h3></div><div class="kart__govde">${zamanCizelgesi(t)}</div></div>
      </div>
    </div>`);
}

function olaylar() {
  $('#sekmeler').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sekme]');
    if (!b) return;
    sekme = b.dataset.sekme;
    listeCiz();
  });

  $('#liste').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    seciliId = b.dataset.id;
    history.replaceState(null, '', `?id=${encodeURIComponent(seciliId)}`);
    listeCiz();
    detayCiz();
    if (matchMedia('(max-width: 900px)').matches) $('#detay').scrollIntoView({ behavior: 'smooth' });
  });

  $('#detay').addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-yanit-form]');
    if (!form) return;
    e.preventDefault();
    const metin = form.metin.value.trim();
    if (!metin) return;
    form.querySelector('button').disabled = true;
    try {
      await api.talepMesajEkle(seciliId, { metin });
      toast('Yanıtın iletildi');
      await yenile();
    } catch (err) { toast(err.message, 'hata'); form.querySelector('button').disabled = false; }
  });

  $('#detay').addEventListener('click', async (e) => {
    if (!e.target.closest('[data-cozuldu]')) return;
    await api.talepDurumGuncelle(seciliId, 'cozuldu', 'Öğrenci sorununun çözüldüğünü bildirdi.');
    toast('Talebin kapatıldı. Geri bildirimin için teşekkürler!');
    sekme = 'kapali';
    await yenile();
  });
}

async function yenile() {
  talepler = await api.talepListele({ kapsam: 'benim' });
  listeCiz();
  await detayCiz();
}

baslat();
