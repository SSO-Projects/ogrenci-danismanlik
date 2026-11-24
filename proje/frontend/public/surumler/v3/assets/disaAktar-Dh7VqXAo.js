import{T as e,b as t,w as n,x as r}from"./GeriBildirim-BLJ8cRx6.js";import{c as i,l as a,n as o,o as s,t as c}from"./form-dnm4fZAF.js";import{R as l}from"./index-DMeGw5dy.js";var u=e=>String(e??``).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e]),d=e=>u(e).replace(/\n/g,`<br>`);function f(t,i){let f=t.ogrenci,p=(i?.alanlar??[]).filter(e=>t.degerler[e.id]!=null&&a(e,t.degerler[e.id])!==``).map(e=>{let n=t.degerler[e.id],r=Array.isArray(n)?`<ol>${n.map(e=>`<li>${u(e)}</li>`).join(``)}</ol>`:d(a(e,n));return`<tr><th>${u(e.etiket)}</th><td>${r}</td></tr>`}).join(``),m=e=>i?.ekler.find(t=>t.id===e)?.ad??(e===`dilekce`?`Taranmış dilekçe`:`Ek belge`),h=t.ekler.length?`<ol>${t.ekler.map(e=>`<li>${u(m(e.ekId))}: ${u(e.dosya.ad)} <span class="kucuk">(SHA-256 ${u(e.dosya.sha256.slice(0,16))}…)</span></li>`).join(``)}</ol>`:`<p>Ek yok.</p>`,g=t.adimlar.map(t=>`
    <tr>
      <td>${t.sira+1}</td>
      <td>${u(t.ad)}</td>
      <td>${u(c[t.durum].ad)}</td>
      <td>${t.karar?`${u(t.karar.yazar)}<br><span class="kucuk">${u(e(t.karar.zaman))}${t.karar.kararNo?` · Karar no: ${u(t.karar.kararNo)}`:``}</span>${t.karar.not?`<br><i>${u(t.karar.not)}</i>`:``}`:`—`}</td>
    </tr>`).join(``);return`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${u(t.no)} · ${u(t.formAd)}</title>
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
    <div><b>T.C. ${u(l.universite.toLocaleUpperCase(`tr`))}</b><br><span class="kucuk">${u(f.bolum)} · ${u(l.merkez)}</span></div>
    <div class="no"><strong>${u(t.no)}</strong>${u(n(t.olusturma))}<br><span class="durum">${u(o[t.durum].ad)}</span></div>
  </div>
  <h1>${u(t.formAd)}</h1>
  <p>${u(f.bolum)} bölümü ${f.sinif}. sınıf, ${u(f.no)} numaralı öğrencisiyim. Aşağıda bilgilerini verdiğim <b>${u(t.formAd)}</b> başvurumun değerlendirilmesini arz ederim.</p>

  <h2>Öğrenci (OBİS kaydından)</h2>
  <table><tbody>
    <tr><th>Ad Soyad</th><td>${u(f.ad)}</td></tr>
    <tr><th>Öğrenci No</th><td>${u(f.no)}</td></tr>
    <tr><th>Bölüm / Sınıf</th><td>${u(f.bolum)} · ${f.sinif}. sınıf</td></tr>
    <tr><th>GANO</th><td>${u(r(f.gano))}</td></tr>
    <tr><th>Akademik Danışman</th><td>${u(f.danismanAd)}</td></tr>
    <tr><th>E-posta</th><td>${u(f.eposta)}</td></tr>
  </tbody></table>

  ${p?`<h2>Başvuru bilgileri</h2><table><tbody>${p}</tbody></table>`:``}
  <h2>Ekler</h2>${h}
  <h2>Onay zinciri (elektronik onay)</h2>
  <table class="onay"><thead><tr><th>#</th><th>Makam</th><th>Durum</th><th>Karar</th></tr></thead><tbody>${g}</tbody></table>

  <div class="alt">
    Başvuru kanalı: ${u(s[t.kanal])} · Oluşturma: ${u(e(t.olusturma))} · Son güncelleme: ${u(e(t.guncelleme))}<br>
    Doğrulama kodu: <b>${u(t.dogrulamaKodu)}</b>. Bu belge ${u(l.merkez)} sisteminde elektronik olarak oluşturulmuştur; ıslak imza ve kaşe yerine yukarıdaki onay kayıtları geçerlidir.
    ${i?.dayanak?`<br>Dayanak: ${u(i.dayanak)}`:``}
  </div>
</body></html>`}var p=(()=>{let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let e=0;e<8;e++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function m(e){let t=4294967295;for(let n=0;n<e.length;n++)t=p[(t^e[n])&255]^t>>>8;return(t^4294967295)>>>0}function h(e){return{saat:e.getHours()<<11|e.getMinutes()<<5|Math.floor(e.getSeconds()/2),tarih:Math.max(1980,e.getFullYear())-1980<<9|e.getMonth()+1<<5|e.getDate()}}function g(e){let t=new TextEncoder,n=[],r=[],i=0;for(let a of e){let e=t.encode(a.ad.replace(/^\/+/,``)),o=typeof a.veri==`string`?t.encode(a.veri):a.veri,s=m(o),{saat:c,tarih:l}=h(a.zaman??new Date),u=new DataView(new ArrayBuffer(30));u.setUint32(0,67324752,!0),u.setUint16(4,20,!0),u.setUint16(6,2048,!0),u.setUint16(8,0,!0),u.setUint16(10,c,!0),u.setUint16(12,l,!0),u.setUint32(14,s,!0),u.setUint32(18,o.length,!0),u.setUint32(22,o.length,!0),u.setUint16(26,e.length,!0),u.setUint16(28,0,!0);let d=new DataView(new ArrayBuffer(46));d.setUint32(0,33639248,!0),d.setUint16(4,20,!0),d.setUint16(6,20,!0),d.setUint16(8,2048,!0),d.setUint16(10,0,!0),d.setUint16(12,c,!0),d.setUint16(14,l,!0),d.setUint32(16,s,!0),d.setUint32(20,o.length,!0),d.setUint32(24,o.length,!0),d.setUint16(28,e.length,!0),d.setUint32(42,i,!0),n.push(new Uint8Array(u.buffer),e,o),r.push(new Uint8Array(d.buffer),e),i+=30+e.length+o.length}let a=r.reduce((e,t)=>e+t.length,0),o=new DataView(new ArrayBuffer(22));return o.setUint32(0,101010256,!0),o.setUint16(8,e.length,!0),o.setUint16(10,e.length,!0),o.setUint32(12,a,!0),o.setUint32(16,i,!0),new Blob([...n,...r,new Uint8Array(o.buffer)],{type:`application/zip`})}function _(e){return e.replace(/[\\/:*?"<>|\u0000-\u001f]/g,`_`).replace(/^\.+/,`_`).slice(0,120)||`dosya`}var v=`odm-basvuru-paketi`,y=`﻿`,b=`;`,x=` | `;function S(e,t,n=`text/plain;charset=utf-8`){let r=typeof e==`string`?new Blob([e],{type:n}):e,i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=t,document.body.append(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e3)}var C=(e,n)=>`${e}-${t(new Date)}.${n}`;function w(e){let t=String(e??``),n=/^[=+\-@\t\r]/.test(t)?`'${t}`:t;return/[";\n\r]/.test(n)?`"${n.replace(/"/g,`""`)}"`:n}var T=e=>e.map(w).join(b),E=e=>y+e.map(T).join(`\r
`)+`\r
`;function D(e){let t=e.replace(/^﻿/,``),n=t.split(/\r?\n/,1)[0]??``,r=(n.match(/;/g)?.length??0)>=(n.match(/,/g)?.length??0)?`;`:`,`,i=[],a=[],o=``,s=!1;for(let e=0;e<t.length;e++){let n=t[e];s?n===`"`&&t[e+1]===`"`?(o+=`"`,e++):n===`"`?s=!1:o+=n:n===`"`?s=!0:n===r?(a.push(o),o=``):n===`
`||n===`\r`?(n===`\r`&&t[e+1]===`
`&&e++,a.push(o),o=``,a.some(e=>e!==``)&&i.push(a),a=[]):o+=n}return a.push(o),a.some(e=>e!==``)&&i.push(a),i}function O(e,t){let n=e=>t.find(t=>t.id===e);return E([[`Başvuru No`,`Form`,`Öğrenci No`,`Ad Soyad`,`Bölüm`,`Sınıf`,`Durum`,`Bekleyen makam`,`Kanal`,`Son gün`,`Oluşturma`,`Güncelleme`,`Ek sayısı`,`Bilgiler`,`Doğrulama kodu`],...e.map(e=>{let t=(n(e.formId)?.alanlar??[]).filter(t=>e.degerler[t.id]!=null).map(t=>`${t.etiket}: ${a(t,e.degerler[t.id])}`).join(` · `);return[e.no,e.formAd,e.ogrenci.no,e.ogrenci.ad,e.ogrenci.bolum,e.ogrenci.sinif,o[e.durum].ad,i(e)?.ad??``,s[e.kanal],e.sonTarih??``,e.olusturma,e.guncelleme,e.ekler.length,t,e.dogrulamaKodu]})])}function k(e){return E([[`ogrenciNo`,`formId`,...e.alanlar.map(e=>e.id)],[`(öğrenci numarası)`,e.id,...e.alanlar.map(e=>e.tur===`dersler`?`ders listesi; dersleri "${x.trim()}" ile ayır`:e.tur===`secim`?`şunlardan biri: ${e.secenekler?.join(` / `)}`:e.tur===`tarih`?`YYYY-AA-GG`:e.etiket)]])}var A=e=>JSON.stringify({tur:v,surum:1,olusturma:new Date().toISOString(),basvurular:e},null,2);function j(e,t){let n=e.trim();return n.startsWith(`{`)||n.startsWith(`[`)?M(n):N(e,t)}function M(e){let t;try{t=JSON.parse(e)}catch{return{satirlar:[],hatalar:[{satir:0,mesaj:`Dosya geçerli bir JSON değil.`}]}}let n=Array.isArray(t)?t:t?.basvurular;if(!Array.isArray(n))return{satirlar:[],hatalar:[{satir:0,mesaj:`"${v}" biçiminde bir başvuru paketi bekleniyordu.`}]};let r=[],i=[];return n.forEach((e,t)=>{let n=e.ogrenciNo??e.ogrenci?.no;if(!n||!e.formId||typeof e.degerler!=`object`||e.degerler===null){i.push({satir:t+1,mesaj:`ogrenciNo, formId ve degerler alanları gerekli.`});return}r.push({ogrenciNo:String(n),formId:String(e.formId),degerler:e.degerler})}),{satirlar:r,hatalar:i}}function N(e,t){let n=D(e),r=n[0]?.map(e=>e.trim());if(!r||r[0]!==`ogrenciNo`||r[1]!==`formId`)return{satirlar:[],hatalar:[{satir:1,mesaj:`İlk satır "ogrenciNo;formId;…" başlığıyla başlamalı. Şablonu indirip kullan.`}]};let i=[],a=[];return n.slice(1).forEach((e,n)=>{let o=n+2,[s=``,c=``]=e.map(e=>e.trim());if(s.startsWith(`(`))return;let l=t.find(e=>e.id===c);if(!l){a.push({satir:o,mesaj:`Tanımsız form: "${c}"`});return}let u={};r.slice(2).forEach((t,n)=>{let r=(e[n+2]??``).trim();if(!r)return;let i=l.alanlar.find(e=>e.id===t);u[t]=i?.tur===`dersler`?r.split(`|`).map(e=>e.trim()).filter(Boolean):r}),i.push({ogrenciNo:s,formId:c,degerler:u})}),{satirlar:i,hatalar:a}}async function P(e,t,n){let r=[{ad:`basvurular.json`,veri:A(e)},{ad:`basvurular.csv`,veri:O(e,t)}],i=[];for(let a of e){let o=e.length===1?``:`${a.no}/`;r.push({ad:`${o}dilekce.html`,veri:f(a,t.find(e=>e.id===a.formId))});let s=new Set;for(let e of a.ekler){let t=_(e.dosya.ad);for(let n=2;s.has(t);n++)t=_(e.dosya.ad.replace(/(\.[^.]*)?$/,` (${n})$1`));s.add(t);try{r.push({ad:`${o}ekler/${t}`,veri:new Uint8Array(await(await n(e.dosya.id)).arrayBuffer())})}catch{i.push(`${a.no}: ${e.dosya.ad}`)}}}return i.length&&r.push({ad:`EKSIK_DOSYALAR.txt`,veri:`İndirilemeyen ekler:\n${i.join(`
`)}\n`}),g(r)}export{k as a,C as c,j as i,f as l,O as n,S as o,E as r,A as s,P as t};
//# sourceMappingURL=disaAktar-Dh7VqXAo.js.map