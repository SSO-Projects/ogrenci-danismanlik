// Demo sitesinin karşılama sayfası. Şifre yoktur: "Demoya gir" düğmesi 14 günlük bir çerez
// bırakır. Sayfa, sitenin üniversitenin resmî sitesi olmadığını ve verilerin örnek olduğunu
// girişten önce söyler. Bütün yanıtlar arama motorlarına kapalıdır.

const CEREZ = 'odm_demo_giris';
const GUN = 14;
const KAPI = '/demo-giris';
const basliklar = (ek = {}) => ({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', ...ek });

function sayfa() {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Öğrenci Danışmanlık · Demo girişi</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#122C5C;color:#0E1A2B;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:100%;max-width:400px;background:#fff;border-radius:14px;padding:30px 28px;border-top:5px solid #FFC90D}
small{display:block;font-weight:700;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#1C458B}
h1{font-size:23px;margin:6px 0 10px;line-height:1.2}p{margin:0 0 18px;color:#3A4A5E;font-size:15px}
button:focus-visible{outline:3px solid #FFC90D;outline-offset:2px}
button{width:100%;height:46px;margin-top:12px;border:0;border-radius:9px;background:#1C458B;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.not{margin:18px 0 0;font-size:13px;color:#66768A}
</style></head><body><main>
<small>Demo</small><h1>Öğrenci Danışmanlık</h1>
<p>Geliştirme aşamasındaki bir çalışmanın örnek verili demosu. Şifre gerekmez; içeride öğrenci, danışman ya da yönetici hesabını seçersin.</p>
<form method="post" action="${KAPI}"><button type="submit" autofocus>Demoya gir</button></form>
<p class="not">Bu sayfa Selçuk Üniversitesi'nin resmî sitesi değildir. İçerideki kişiler ve kayıtlar örnektir; gerçek öğrenci verisi yoktur.</p>
</main></body></html>`;
}

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: basliklar({ 'Content-Type': 'text/plain; charset=utf-8' }) });
  const yonlendir = (yer, ek = {}) => new Response(null, { status: 303, headers: basliklar({ Location: yer, ...ek }) });
  const cerez = (deger, sure) => ({ 'Set-Cookie': `${CEREZ}=${deger}; Path=/; Max-Age=${sure}; HttpOnly; Secure; SameSite=Lax` });

  if (url.pathname === '/demo-cikis') return yonlendir(KAPI, cerez('', 0));
  if (url.pathname === KAPI) {
    if (request.method === 'POST') return yonlendir('/', cerez('1', GUN * 86400));
    return new Response(sayfa(), { headers: basliklar({ 'Content-Type': 'text/html; charset=utf-8' }) });
  }
  if (!new RegExp(`(?:^|;\\s*)${CEREZ}=1(?:;|$)`).test(request.headers.get('Cookie') || '')) return yonlendir(KAPI);

  const yanit = await next();
  const y = new Response(yanit.body, yanit);
  y.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return y;
}
