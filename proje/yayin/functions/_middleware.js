// Demo sitesinin şifre kapısı. Site Selçuk'un resmî logosunu taşıdığı ve logo kullanım onayı
// (OD-15) beklendiği için herkese açık değildir: şifreyi bilen girer. Şifre ve imza sırrı
// Pages gizli değişkenlerindedir (DEMO_SIFRE, OTURUM_SIRRI); kodda ve depoda şifre yoktur.
// Oturum: HMAC imzalı, HttpOnly çerez, 14 gün. Bütün yanıtlar arama motorlarına kapalıdır.

const CEREZ = 'odm_demo';
const GUN = 14;
const KAPI = '/demo-giris';
const enc = new TextEncoder();

async function imza(sir, metin) {
  const anahtar = await crypto.subtle.importKey('raw', enc.encode(sir), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', anahtar, enc.encode(metin));
  return [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function esit(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function oturumGecerli(request, sir) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${CEREZ}=(\\d+)\\.([0-9a-f]{64})`));
  if (!m || Number(m[1]) < Date.now()) return false;
  return esit(m[2], await imza(sir, `oturum:${m[1]}`));
}
const basliklar = (ek = {}) => ({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', ...ek });

function sayfa(hata) {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Öğrenci Danışmanlık · Demo girişi</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#122C5C;color:#0E1A2B;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:100%;max-width:400px;background:#fff;border-radius:14px;padding:30px 28px;border-top:5px solid #FFC90D}
small{display:block;font-weight:700;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#1C458B}
h1{font-size:23px;margin:6px 0 10px;line-height:1.2}p{margin:0 0 18px;color:#3A4A5E;font-size:15px}
label{display:block;font-weight:600;font-size:14px;margin-bottom:6px}
input{width:100%;height:46px;border:1px solid #CBD5E1;border-radius:9px;padding:0 12px;font:inherit}
input:focus-visible,button:focus-visible{outline:3px solid #FFC90D;outline-offset:2px}
button{width:100%;height:46px;margin-top:12px;border:0;border-radius:9px;background:#1C458B;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.hata{background:#FDECEC;color:#8A1F1F;border-radius:8px;padding:9px 12px;font-size:14px;margin-bottom:14px}
.not{margin:18px 0 0;font-size:13px;color:#66768A}
</style></head><body><main>
<small>Demo</small><h1>Öğrenci Danışmanlık</h1>
<p>Geliştirme aşamasındaki bir çalışmanın örnek verili demosu. Görmek için sana verilen şifreyi yaz.</p>
${hata ? '<div class="hata" role="alert">Şifre yanlış. Yeniden dene.</div>' : ''}
<form method="post" action="${KAPI}"><label for="sifre">Şifre</label><input id="sifre" name="sifre" type="password" autocomplete="current-password" required autofocus><button type="submit">Demoya gir</button></form>
<p class="not">Bu sayfa Selçuk Üniversitesi'nin resmî sitesi değildir. İçerideki kişiler ve kayıtlar örnektir; gerçek öğrenci verisi yoktur.</p>
</main></body></html>`;
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (!env.DEMO_SIFRE || !env.OTURUM_SIRRI) return new Response('Demo yapılandırması eksik.', { status: 503, headers: basliklar() });
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: basliklar({ 'Content-Type': 'text/plain; charset=utf-8' }) });

  const html = { 'Content-Type': 'text/html; charset=utf-8' };
  if (url.pathname === '/demo-cikis') {
    return new Response(null, { status: 303, headers: basliklar({ Location: KAPI, 'Set-Cookie': `${CEREZ}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` }) });
  }
  const gecerli = await oturumGecerli(request, env.OTURUM_SIRRI);
  if (url.pathname === KAPI) {
    if (request.method === 'POST') {
      const form = await request.formData().catch(() => null);
      const girilen = String(form?.get('sifre') ?? '');
      // Uzunluk sızmasın diye iki tarafın imzası karşılaştırılır.
      const dogru = esit(await imza(env.OTURUM_SIRRI, `sifre:${girilen}`), await imza(env.OTURUM_SIRRI, `sifre:${env.DEMO_SIFRE}`));
      if (!dogru) return new Response(sayfa(true), { status: 401, headers: basliklar(html) });
      const bitis = Date.now() + GUN * 86400e3;
      const deger = `${bitis}.${await imza(env.OTURUM_SIRRI, `oturum:${bitis}`)}`;
      return new Response(null, { status: 303, headers: basliklar({ Location: '/', 'Set-Cookie': `${CEREZ}=${deger}; Path=/; Max-Age=${GUN * 86400}; HttpOnly; Secure; SameSite=Lax` }) });
    }
    if (gecerli) return new Response(null, { status: 303, headers: basliklar({ Location: '/' }) });
    return new Response(sayfa(false), { headers: basliklar(html) });
  }
  if (!gecerli) return new Response(null, { status: 302, headers: basliklar({ Location: KAPI }) });

  const yanit = await next();
  const y = new Response(yanit.body, yanit);
  y.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return y;
}
