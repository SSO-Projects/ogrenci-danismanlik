// Başvurunun resmî dilekçe görünümü: tek başına açılabilen, yazdırılabilir HTML.
// Aynı çıktı üç yerde kullanılır: ekranda önizleme (iframe), "Yazdır / PDF olarak kaydet"
// ve ZIP paketindeki dilekce.html. Böylece EBYS'ye kâğıt yerine bu belge girilebilir.
// Islak imza ve kaşe yerine onay zinciri (kim, ne zaman, hangi notla) basılır.
// Her kullanıcı değeri kaçışlanır (escape): öğrenci metni HTML olarak yorumlanamaz.

import { KURUM } from '@/config';
import { ADIM_DURUMLARI, BASVURU_DURUMLARI, KANALLAR, degerMetni } from '@/domain/form';
import type { Basvuru, FormTanimi } from '@/domain/tipler';
import { ondalik, tarih, tarihSaat } from './format';

export const kacis = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const satirlar = (s: string) => kacis(s).replace(/\n/g, '<br>');

export function dilekceHtml(b: Basvuru, form: FormTanimi | undefined): string {
  const o = b.ogrenci;
  const alanlar = (form?.alanlar ?? [])
    .filter((a) => b.degerler[a.id] != null && degerMetni(a, b.degerler[a.id]) !== '')
    .map((a) => {
      const v = b.degerler[a.id]!;
      const deger = Array.isArray(v) ? `<ol>${v.map((x) => `<li>${kacis(x)}</li>`).join('')}</ol>` : satirlar(degerMetni(a, v));
      return `<tr><th>${kacis(a.etiket)}</th><td>${deger}</td></tr>`;
    }).join('');
  const ekAdi = (id: string) => form?.ekler.find((e) => e.id === id)?.ad ?? (id === 'dilekce' ? 'Taranmış dilekçe' : 'Ek belge');
  const ekler = b.ekler.length
    ? `<ol>${b.ekler.map((e) => `<li>${kacis(ekAdi(e.ekId))}: ${kacis(e.dosya.ad)} <span class="kucuk">(SHA-256 ${kacis(e.dosya.sha256.slice(0, 16))}…)</span></li>`).join('')}</ol>`
    : '<p>Ek yok.</p>';
  const onaylar = b.adimlar.map((a) => `
    <tr>
      <td>${a.sira + 1}</td>
      <td>${kacis(a.ad)}</td>
      <td>${kacis(ADIM_DURUMLARI[a.durum].ad)}</td>
      <td>${a.karar ? `${kacis(a.karar.yazar)}<br><span class="kucuk">${kacis(tarihSaat(a.karar.zaman))}${a.karar.kararNo ? ` · Karar no: ${kacis(a.karar.kararNo)}` : ''}</span>${a.karar.not ? `<br><i>${kacis(a.karar.not)}</i>` : ''}` : '—'}</td>
    </tr>`).join('');

  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${kacis(b.no)} · ${kacis(b.formAd)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font: 11pt/1.5 'Montserrat', 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; padding: 24px; background: #fff; }
  .ust { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #ffc90d; padding-bottom: 10px; margin-bottom: 18px; }
  .ust b { color: #0d2d5e; font-size: 12pt; letter-spacing: .02em; }
  .no { text-align: right; font-size: 9pt; color: #475569; }
  .no strong { display: block; font-size: 12pt; color: #0d2d5e; }
  h1 { font-size: 14pt; text-align: center; margin: 8px 0 18px; color: #0d2d5e; }
  h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: .05em; color: #475569; margin: 20px 0 6px; }
  p { margin: 0 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; width: 34%; font-weight: 600; }
  .onay th { width: auto; }
  ol { margin: 0; padding-left: 18px; }
  .kucuk { font-size: 8.5pt; color: #64748b; }
  .durum { display: inline-block; padding: 2px 10px; border-radius: 99px; background: #e8eef8; color: #1c458b; font-weight: 700; font-size: 9pt; }
  .alt { margin-top: 24px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 8.5pt; color: #64748b; }
  @media print { body { padding: 0; } }
</style></head>
<body>
  <div class="ust">
    <div><b>T.C. ${kacis(KURUM.universite.toLocaleUpperCase('tr'))}</b><br><span class="kucuk">${kacis(o.bolum)} · ${kacis(KURUM.merkez)}</span></div>
    <div class="no"><strong>${kacis(b.no)}</strong>${kacis(tarih(b.olusturma))}<br><span class="durum">${kacis(BASVURU_DURUMLARI[b.durum].ad)}</span></div>
  </div>
  <h1>${kacis(b.formAd)}</h1>
  <p>${kacis(o.bolum)} bölümü ${o.sinif}. sınıf, ${kacis(o.no)} numaralı öğrencisiyim. Aşağıda bilgilerini verdiğim <b>${kacis(b.formAd)}</b> başvurumun değerlendirilmesini arz ederim.</p>

  <h2>Öğrenci (OBİS kaydından)</h2>
  <table><tbody>
    <tr><th>Ad Soyad</th><td>${kacis(o.ad)}</td></tr>
    <tr><th>Öğrenci No</th><td>${kacis(o.no)}</td></tr>
    <tr><th>Bölüm / Sınıf</th><td>${kacis(o.bolum)} · ${o.sinif}. sınıf</td></tr>
    <tr><th>GANO</th><td>${kacis(ondalik(o.gano))}</td></tr>
    <tr><th>Akademik Danışman</th><td>${kacis(o.danismanAd)}</td></tr>
    <tr><th>E-posta</th><td>${kacis(o.eposta)}</td></tr>
  </tbody></table>

  ${alanlar ? `<h2>Başvuru bilgileri</h2><table><tbody>${alanlar}</tbody></table>` : ''}
  <h2>Ekler</h2>${ekler}
  <h2>Onay zinciri (elektronik onay)</h2>
  <table class="onay"><thead><tr><th>#</th><th>Makam</th><th>Durum</th><th>Karar</th></tr></thead><tbody>${onaylar}</tbody></table>

  <div class="alt">
    Başvuru kanalı: ${kacis(KANALLAR[b.kanal])} · Oluşturma: ${kacis(tarihSaat(b.olusturma))} · Son güncelleme: ${kacis(tarihSaat(b.guncelleme))}<br>
    Doğrulama kodu: <b>${kacis(b.dogrulamaKodu)}</b>. Bu belge ${kacis(KURUM.merkez)} sisteminde elektronik olarak oluşturulmuştur; ıslak imza ve kaşe yerine yukarıdaki onay kayıtları geçerlidir.
    ${form?.dayanak ? `<br>Dayanak: ${kacis(form.dayanak)}` : ''}
  </div>
</body></html>`;
}
