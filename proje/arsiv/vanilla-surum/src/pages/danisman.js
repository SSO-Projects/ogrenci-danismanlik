// Danışman paneli: üstte göstergeler; sekmelerde talep kuyruğu, randevular ve
// danışan öğrencilerin erken uyarı listesi. Talebe tıklayınca sağdan çekmece açılır;
// yanıt, durum değişikliği ve birime yönlendirme oradan yapılır.

import { html, ciz, $, parametre } from '../core/dom.js';
import { tarih, saat, gunAdi, gunNo, ayKisa, ondalik } from '../core/format.js';
import { api } from '../services/api.js';
import { DURUMLAR, acikMi, slaDurumu, YANIT_SABLONLARI } from '../domain/talep.js';
import { riskHesapla, RISK_DUZEYLERI } from '../domain/risk.js';
import { GORUSME_TURLERI } from '../domain/randevu.js';
import { kabukKur, rolKapisi } from '../components/kabuk.js';
import { ikon } from '../components/ikon.js';
import { cekmeceAc } from '../components/katman.js';
import { rozet, durumRozeti, oncelikRozeti, slaRozeti, bos, iskelet, toast, hataKutusu } from '../components/geri-bildirim.js';
import { zamanCizelgesi, mesajAkisi, yanitFormu, talepBilgiKarti } from '../components/talep-parcalari.js';

const s = {
  sekme: parametre('sekme') ?? 'kuyruk',
  filtre: { durum: 'acik', kategoriId: '', arama: '' },
  kategoriler: [], talepler: [], randevular: [], ogrenciler: [],
};
const katBul = (id) => s.kategoriler.find((k) => k.id === id);

async function baslat() {
  const oturum = await kabukKur('danisman');
  const kok = $('#sayfa');
  if (!rolKapisi(oturum, 'danisman', kok)) return;
  ciz(kok, html`
    <div class="kpi-izgara" id="kpi"></div>
    <div class="kart">
      <div class="sekmeler" role="tablist" id="sekmeler" style="padding-inline:8px"></div>
      <div id="sekme-icerik">${iskelet(6)}</div>
    </div>`);
  try {
    [s.kategoriler] = await Promise.all([api.kategoriler(), veriYukle()]);
  } catch (e) { ciz(kok, hataKutusu(e)); return; }
  olaylar();
  hepsiniCiz();
}

async function veriYukle() {
  [s.talepler, s.randevular, s.ogrenciler] = await Promise.all([
    api.talepListele({ kapsam: 'danisman' }),
    api.randevuListele({ kapsam: 'danisman' }),
    api.danismanOgrencileri(),
  ]);
}

function hepsiniCiz() { kpiCiz(); sekmeleriCiz(); icerikCiz(); }

// ---------- Göstergeler ----------

function kpiCiz() {
  const acik = s.talepler.filter(acikMi);
  const geciken = acik.filter((t) => slaDurumu(t).gecikti).length;
  const haftaSonu = Date.now() + 7 * 86400e3;
  const yaklasan = s.randevular.filter((r) => { const t = new Date(r.bas).getTime(); return t > Date.now() && t < haftaSonu; }).length;
  const riskli = s.ogrenciler.filter((o) => riskHesapla(o).duzey === 'yuksek').length;
  const kpi = (ikonAd, deger, etiket, uyari = false) => html`
    <div class="kart kpi ${uyari ? 'kpi--uyari' : ''}"><span class="ikon-kutu ${uyari ? '' : ''}">${ikon(ikonAd)}</span><div><div class="kpi__deger">${deger}</div><div class="kpi__etiket">${etiket}</div></div></div>`;
  ciz($('#kpi'), html`
    ${kpi('gelen', acik.length, 'Açık talep')}
    ${kpi('saat', geciken, 'Süresi geçen', geciken > 0)}
    ${kpi('takvim', yaklasan, '7 gün içinde randevu')}
    ${kpi('uyari', riskli, 'Yüksek riskli öğrenci', riskli > 0)}`);
}

function sekmeleriCiz() {
  const sekme = (id, ad, sayi) => html`<button class="sekme" role="tab" data-sekme="${id}" aria-selected="${s.sekme === id}">${ad} <span class="sekme__sayi">${sayi}</span></button>`;
  ciz($('#sekmeler'), html`
    ${sekme('kuyruk', 'Talep Kuyruğu', s.talepler.filter(acikMi).length)}
    ${sekme('randevular', 'Randevular', s.randevular.filter((r) => new Date(r.bas) > new Date()).length)}
    ${sekme('izleme', 'Öğrenci İzleme', s.ogrenciler.length)}`);
}

function icerikCiz() {
  const alan = $('#sekme-icerik');
  if (s.sekme === 'kuyruk') ciz(alan, kuyruk());
  if (s.sekme === 'randevular') ciz(alan, randevular());
  if (s.sekme === 'izleme') ciz(alan, izleme());
}

// ---------- Talep kuyruğu ----------

function filtrele() {
  const { durum, kategoriId, arama } = s.filtre;
  const q = arama.toLocaleLowerCase('tr');
  return s.talepler
    .filter((t) => (durum === 'acik' ? acikMi(t) : durum === 'tumu' ? true : t.durum === durum))
    .filter((t) => !kategoriId || t.kategoriId === kategoriId)
    .filter((t) => !q || `${t.id} ${t.baslik} ${t.ogrenciAd} ${t.ogrenciNo}`.toLocaleLowerCase('tr').includes(q))
    // Önce açık olanlar, sonra süresi en yakın olan en üstte
    .sort((a, b) => (acikMi(b) - acikMi(a)) || (new Date(a.slaBitis) - new Date(b.slaBitis)));
}

function kuyruk() {
  const liste = filtrele();
  const f = s.filtre;
  return html`
    <div class="arac-cubugu">
      <label class="gizli-metin" for="f-ara">Ara</label>
      <input class="girdi" id="f-ara" data-filtre="arama" type="search" placeholder="Öğrenci, numara veya talep ara…" value="${f.arama}">
      <label class="gizli-metin" for="f-durum">Durum</label>
      <select class="secim" id="f-durum" data-filtre="durum">
        <option value="acik" ${f.durum === 'acik' ? 'selected' : ''}>Açık talepler</option>
        <option value="tumu" ${f.durum === 'tumu' ? 'selected' : ''}>Tümü</option>
        ${Object.entries(DURUMLAR).map(([id, d]) => html`<option value="${id}" ${f.durum === id ? 'selected' : ''}>${d.ad}</option>`)}
      </select>
      <label class="gizli-metin" for="f-kat">Konu</label>
      <select class="secim" id="f-kat" data-filtre="kategoriId">
        <option value="">Tüm konular</option>
        ${s.kategoriler.filter((k) => !k.gizli).map((k) => html`<option value="${k.id}" ${f.kategoriId === k.id ? 'selected' : ''}>${k.ad}</option>`)}
      </select>
    </div>
    ${liste.length ? html`
      <div class="tablo-sar"><table class="tablo">
        <thead><tr><th>Talep</th><th>Öğrenci</th><th>Konu</th><th>Durum</th><th>Yanıt süresi</th></tr></thead>
        <tbody>${liste.map((t) => html`
          <tr data-tikla data-id="${t.id}" tabindex="0" aria-label="${t.id} numaralı talebi aç">
            <td><div class="tablo__ana">${t.baslik}</div><div class="tablo__alt">${t.id} ${oncelikRozeti(t.oncelik)}</div></td>
            <td><div class="tablo__ana">${t.ogrenciAd}</div><div class="tablo__alt">${t.ogrenciNo}</div></td>
            <td>${katBul(t.kategoriId)?.ad}</td>
            <td>${durumRozeti(t.durum)}</td>
            <td>${slaRozeti(t)}</td>
          </tr>`)}
        </tbody>
      </table></div>` : bos({ ikonAd: 'onay', baslik: 'Bu filtrede talep yok', metin: 'Kuyruk temiz görünüyor.' })}
    <div class="gizlilik-notu">${ikon('kilit')} Psikolojik danışmanlık ve öğrenci hakları talepleri gizlilik gereği bu listede görünmez.</div>`;
}

// ---------- Randevular ----------

function randevular() {
  const gelecek = s.randevular.filter((r) => new Date(r.bas) > new Date());
  if (!gelecek.length) return bos({ ikonAd: 'takvim', baslik: 'Yaklaşan randevu yok' });
  const gunler = Object.groupBy ? Object.groupBy(gelecek, (r) => r.bas.slice(0, 10)) : gelecek.reduce((a, r) => ((a[r.bas.slice(0, 10)] ??= []).push(r), a), {});
  return html`<div class="kart__govde">${Object.values(gunler).map((liste) => html`
    <h3 style="font-size:var(--fs-sm);color:var(--metin-soluk);margin:8px 0 4px">${gunAdi(liste[0].bas)}, ${tarih(liste[0].bas)}</h3>
    ${liste.map((r) => html`
      <div class="randevu-oge">
        <div class="tarih-kutu" aria-hidden="true"><span class="tarih-kutu__gun">${gunNo(r.bas)}</span><span class="tarih-kutu__ay">${ayKisa(r.bas)}</span></div>
        <div class="randevu-oge__bilgi">
          <b>${saat(r.bas)} · ${r.ogrenciAd}</b>
          <small>${katBul(r.kategoriId)?.ad ?? 'Genel'} · ${GORUSME_TURLERI[r.tur]}${r.not ? ` · “${r.not}”` : ''}</small>
        </div>
        ${rozet(r.tur === 'cevrimici' ? 'Çevrim içi' : 'Ofis', r.tur === 'cevrimici' ? 'mor' : 'bilgi', 'rozet--duz')}
      </div>`)}`)}</div>`;
}

// ---------- Öğrenci izleme (erken uyarı) ----------

function izleme() {
  const liste = s.ogrenciler.map((o) => ({ ...o, risk: riskHesapla(o) })).sort((a, b) => b.risk.puan - a.risk.puan);
  return html`
    <div class="tablo-sar"><table class="tablo">
      <thead><tr><th>Öğrenci</th><th>GANO</th><th>AKTS</th><th>Açık talep</th><th>Son görüşme</th><th>Risk</th><th></th></tr></thead>
      <tbody>${liste.map((o) => html`
        <tr>
          <td><div class="tablo__ana">${o.ad}</div><div class="tablo__alt">${o.no} · ${o.sinif}. sınıf</div></td>
          <td style="font-variant-numeric:tabular-nums;${o.gano < 2 ? 'color:var(--tehlike);font-weight:700' : ''}">${ondalik(o.gano)}</td>
          <td>${o.akts}</td>
          <td>${o.acikTalep}</td>
          <td>${o.sonGorusmeGun} gün önce</td>
          <td>${rozet(RISK_DUZEYLERI[o.risk.duzey].ad, RISK_DUZEYLERI[o.risk.duzey].ton)}${o.risk.nedenler.length ? html`<div class="risk-nedenler" style="margin-top:6px">${o.risk.nedenler.map((n) => html`<span>${n}</span>`)}</div>` : ''}</td>
          <td>${o.risk.duzey !== 'dusuk' ? html`<button type="button" class="btn btn--cizgi btn--sm" data-davet="${o.no}" data-ad="${o.ad}">${ikon('eposta')} Görüşmeye çağır</button>` : ''}</td>
        </tr>`)}
      </tbody>
    </table></div>
    <div class="gizlilik-notu">${ikon('bilgi')} Risk puanı GANO, başarısız ders, devamsızlık, son görüşme ve açık talep sayısından hesaplanır; yalnızca yönlendirme amaçlıdır.</div>`;
}

// ---------- Talep çekmecesi ----------

async function talepAc(id) {
  const t0 = s.talepler.find((t) => t.id === id);
  const { govde, kapat, kutu } = cekmeceAc({
    baslik: t0.baslik,
    ust: html`<span style="font-size:var(--fs-xs);color:var(--sari);font-weight:700">${t0.id} · ${t0.ogrenciAd}</span>`,
    icerik: iskelet(6),
  });

  const cekmeceyiCiz = async () => {
    const t = await api.talepGetir(id);
    const birimler = [...new Set(s.kategoriler.map((k) => k.birim))].filter((b) => b !== 'Akademik Danışman');
    ciz(govde, html`
      <div style="display:flex;gap:6px;flex-wrap:wrap">${durumRozeti(t.durum)} ${oncelikRozeti(t.oncelik)} ${slaRozeti(t)}</div>
      <div class="kart">
        <div class="kart__bas"><h3>Yazışma</h3></div>
        <div class="kart__govde">
          ${mesajAkisi(t, 'danisman')}
          ${acikMi(t) ? yanitFormu({
            yerTutucu: 'Öğrenciye yanıt yaz…',
            ek: html`
              <label class="gizli-metin" for="sablon">Hazır yanıt</label>
              <select class="secim" id="sablon" style="min-height:34px;padding:4px 8px;font-size:var(--fs-xs);width:auto">
                <option value="">Hazır yanıt ekle…</option>
                ${YANIT_SABLONLARI.map((y, i) => html`<option value="${i}">${y.ad}</option>`)}
              </select>
              <label class="gizli-metin" for="sonra">Gönderince durum</label>
              <select class="secim" id="sonra" name="sonra" style="min-height:34px;padding:4px 8px;font-size:var(--fs-xs);width:auto">
                <option value="">Durumu değiştirme</option>
                <option value="yanit-bekleniyor">→ Öğrenci yanıtı bekleniyor</option>
                <option value="cozuldu">→ Çözüldü</option>
              </select>`,
          }) : ''}
        </div>
      </div>
      ${acikMi(t) ? html`
        <div class="kart"><div class="kart__bas"><h3>İşlemler</h3></div><div class="kart__govde islem-izgara">
          <form data-durum-form>
            <label class="alan__etiket" for="yeni-durum">Durumu güncelle</label>
            <div style="display:flex;gap:8px;margin-top:6px">
              <select class="secim" id="yeni-durum" name="durum">${Object.entries(DURUMLAR).map(([k, d]) => html`<option value="${k}" ${k === t.durum ? 'selected' : ''}>${d.ad}</option>`)}</select>
              <button class="btn btn--mavi btn--sm" type="submit">Kaydet</button>
            </div>
          </form>
          <form data-yonlendir-form>
            <label class="alan__etiket" for="birim">Birime yönlendir</label>
            <div style="display:flex;gap:8px;margin-top:6px">
              <select class="secim" id="birim" name="birim">${birimler.map((b) => html`<option ${b === t.atananBirim ? 'selected' : ''}>${b}</option>`)}</select>
              <button class="btn btn--cizgi btn--sm" type="submit">${ikon('yonlendir')}</button>
            </div>
          </form>
        </div></div>` : ''}
      ${talepBilgiKarti(t, katBul(t.kategoriId))}
      <div class="kart"><div class="kart__bas"><h3>Süreç</h3></div><div class="kart__govde">${zamanCizelgesi(t)}</div></div>`);
  };

  await cekmeceyiCiz();
  const guncellendi = async (mesaj) => {
    toast(mesaj);
    await veriYukle();
    hepsiniCiz();
    await cekmeceyiCiz();
  };

  kutu.addEventListener('change', (e) => {
    if (e.target.id !== 'sablon' || e.target.value === '') return;
    const alan = kutu.querySelector('#yanit-metin');
    alan.value = (alan.value ? `${alan.value}\n\n` : '') + YANIT_SABLONLARI[e.target.value].metin;
    e.target.value = '';
    alan.focus();
  });

  kutu.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    f.querySelector('button[type="submit"]').disabled = true;
    try {
      if (f.matches('[data-yanit-form]')) {
        if (!f.metin.value.trim()) { f.querySelector('button[type="submit"]').disabled = false; return; }
        await api.talepMesajEkle(id, { metin: f.metin.value });
        if (f.sonra.value) await api.talepDurumGuncelle(id, f.sonra.value);
        await guncellendi('Yanıt gönderildi');
      } else if (f.matches('[data-durum-form]')) {
        await api.talepDurumGuncelle(id, f.durum.value);
        await guncellendi('Durum güncellendi');
      } else if (f.matches('[data-yonlendir-form]')) {
        await api.talepYonlendir(id, f.birim.value);
        await guncellendi(`${f.birim.value} birimine yönlendirildi`);
      }
    } catch (err) {
      toast(err.message, 'hata');
      f.querySelector('button[type="submit"]').disabled = false;
    }
  });

  return kapat;
}

// ---------- Olaylar ----------

function olaylar() {
  $('#sekmeler').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sekme]');
    if (!b) return;
    s.sekme = b.dataset.sekme;
    history.replaceState(null, '', `?sekme=${s.sekme}`);
    sekmeleriCiz();
    icerikCiz();
  });

  const icerik = $('#sekme-icerik');
  icerik.addEventListener('input', (e) => {
    const alan = e.target.dataset.filtre;
    if (!alan) return;
    s.filtre[alan] = e.target.value;
    const imlec = e.target.selectionStart;
    icerikCiz();
    // Arama kutusunda odağı ve imleci koru
    if (alan === 'arama') { const g = $('#f-ara'); g.focus(); g.setSelectionRange(imlec, imlec); }
  });
  icerik.addEventListener('click', (e) => {
    const satir = e.target.closest('tr[data-id]');
    if (satir) talepAc(satir.dataset.id);
    const davet = e.target.closest('[data-davet]');
    if (davet) {
      davet.disabled = true;
      davet.textContent = 'Davet gönderildi';
      toast(`${davet.dataset.ad} görüşmeye davet edildi`);
    }
  });
  icerik.addEventListener('keydown', (e) => {
    const satir = e.target.closest('tr[data-id]');
    if (satir && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); talepAc(satir.dataset.id); }
  });
}

baslat();
